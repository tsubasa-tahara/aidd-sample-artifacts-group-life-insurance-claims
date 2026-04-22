---
id: demo-adr-005-mock-external-integration
title: "DEMO-ADR-005: 外部連携全モック化"
sidebar_label: "DEMO-ADR-005: 外部連携モック"
---

> **注記**: 本ドキュメントはデモ展示用の簡易設計です。本番設計はD3を参照してください。

# DEMO-ADR-005: 外部連携全モック化

## ステータス
承認済み（デモ用）

## コンテキスト

D2アプリケーションアーキテクチャブループリント（ADR-APP-006, ADR-APP-010）およびD3 C4モデルレベル2では、本システムが以下の5つの外部システムと連携することを定義している:

| # | 外部システム | 連携方式（D2） | 同期/非同期 | 障害時フォールバック（D2） |
|---|---|---|---|---|
| 1 | 契約管理システム | REST API + キャッシュ | 同期 | キャッシュされた契約情報で暫定表示 |
| 2 | 既存査定・支払システム（データ送信） | REST API（キュー経由） | 非同期 | リトライキューに退避 |
| 3 | 既存査定・支払システム（ステータス受信） | Webhook + ポーリング（5分間隔） | 非同期 | 次回ポーリングで再取得 |
| 4 | OCRエンジン | REST API（キュー経由） | 非同期 | OCR結果なしで手動継続 |
| 5 | マルウェアスキャンサービス | REST API（キュー経由） | 非同期 | アップロード一時停止 |
| 6 | メール配信サービス | REST API（キュー経由） | 非同期 | DLQに退避、復旧後再送 |

加えて、認証は既存公式ホームページ（認証ポータル）にSSO連携（OIDC/SAML）で委譲している（ADR-SEC-001）。

デモ環境ではこれらの外部システムが利用できないため、全ての外部連携をアプリケーション内のモックサービスで代替する必要がある。

## 決定

**全ての外部システム連携をNestJSアプリ内のモックサービスで実装する。モックサービスはDI（依存性注入）で差し替え可能に設計し、モック→実連携への切替をコード変更なしで行えるようにする。**

### モック設計の原則

1. **インターフェース分離**: 各外部連携に対してインターフェース（TypeScript abstract class）を定義し、モック実装と実装を差し替え可能にする
2. **DI切替**: NestJSのプロバイダーをモジュール設定で切り替える。環境変数 `MOCK_EXTERNAL=true` でモック/実連携を制御
3. **現実的なレスポンス**: モックは固定値を返すが、データ構造は実APIのレスポンス仕様に準拠する
4. **遅延シミュレーション**: 外部API呼び出しの遅延を模倣し、非同期処理のUXを体験可能にする

### 外部システム別モック方針

#### 1. 既存公式ホームページ（認証ポータル）のモック

D2 ADR-SEC-001では、認証は既存ポータルに委譲し、本システムはOIDC/SAMLトークンの検証のみ行うと定義されている。

| 項目 | D2/D3本番設計 | デモ設計 |
|---|---|---|
| 認証フロー | 既存ポータルでログイン → OIDC/SAMLトークン発行 → 本システムでトークン検証 | ログイン画面をデモアプリ内に用意 → モックJWT発行 → JWT検証 |
| MFA | 既存ポータル側で実施（TOTP/FIDO2） | 省略 |
| トークン形式 | OIDC IDトークン（JWT）+ アクセストークン | 簡易JWT（HS256署名）。ペイロードにuserId, roles, companyIdを含む |
| トークン検証 | 既存ポータルの公開鍵で署名検証、issuer/audience検証 | アプリ内の秘密鍵で署名検証（HS256） |
| セッション管理 | 15分タイムアウト、バックチャネルログアウト対応 | 15分タイムアウト（DBセッション、DEMO-ADR-004参照）。バックチャネルログアウト省略 |

**デモ用ログイン画面の仕様:**

デモ展示で各ロールの画面を即座に切り替えられるよう、以下のテストアカウントをシードデータで用意する:

| ロール | ユーザーID | 氏名（ダミー） | 企業 |
|---|---|---|---|
| 従業員 | employee-001 | 山田太郎 | テスト株式会社 |
| 団体事務担当 | corp-staff-001 | 佐藤花子 | テスト株式会社 |
| 企業管理者 | corp-admin-001 | 鈴木一郎 | テスト株式会社 |
| 査定担当者 | assessor-001 | 田中次郎 | Sample生命（社内） |
| 上級査定担当者 | senior-assessor-001 | 高橋三郎 | Sample生命（社内） |
| 査定管理者（課長） | mgr-section-001 | 伊藤四郎 | Sample生命（社内） |
| 査定管理者（部長） | mgr-dept-001 | 渡辺五郎 | Sample生命（社内） |
| システム管理者 | sys-admin-001 | 中村六郎 | Sample生命（社内） |

#### 2. 契約管理システムのモック

D2 FN-02（契約情報自動取得）で使用。請求入力時に被保険者の契約情報・保障内容を取得する。

| 項目 | D2/D3本番設計 | デモ設計 |
|---|---|---|
| 連携方式 | REST API（同期） | アプリ内モックサービス |
| レスポンス | 実契約データ | シードデータに基づく固定レスポンス |
| 障害時フォールバック | キャッシュ暫定表示 | 常時成功（障害シミュレーション不要） |

**モックレスポンスのデータ構造:**

```typescript
interface ContractInfo {
  insuredPersonId: string;
  contracts: {
    contractId: string;
    contractType: 'GROUP_TERM' | 'COMPREHENSIVE_WELFARE' | 'GROUP_CREDIT';
    coverages: {
      death: boolean;
      highDisability: boolean;
      hospitalization: boolean;
      surgery: boolean;
      outpatient: boolean;
    };
    insuranceAmount: number;
    dailyBenefit: number;
    effectiveDate: string;  // 責任開始日
    status: 'ACTIVE' | 'LAPSED' | 'CANCELLED';
  }[];
}
```

シードデータとして、テスト従業員に対して以下の契約パターンを用意する:
- パターンA: 団体定期保険（死亡・入院・手術・通院保障あり）
- パターンB: 総合福祉団体定期保険（死亡・高度障害保障あり）
- パターンC: 複数契約（A + Bの両方に加入）

#### 3. 既存査定・支払システムのモック

D2 FN-21（データ送信）、FN-22（ステータス受信）で使用。

| 項目 | D2/D3本番設計 | デモ設計 |
|---|---|---|
| データ送信（FN-21） | REST API（非同期・キュー経由）で請求データ送信 | モックサービスが1秒遅延後に成功レスポンス返却 |
| ステータス受信（FN-22） | Webhook + ポーリング（5分間隔） | モックサービスが固定ステータスパターンを順次返却 |
| ACL | Anti-Corruption Layerでデータ変換 | モック側でACL変換をスキップ（内部データ構造をそのまま使用） |

**ステータス遷移のモックパターン:**

デモ展示で査定→支払→完了の流れを体験するため、時間経過またはAPI呼び出しで以下のステータスを順次返却する:

| 順序 | ステータス | 遅延（デモ用） | 本番での発生タイミング |
|---|---|---|---|
| 1 | 査定中 | 送信直後 | 請求データ受領後 |
| 2 | 査定完了（全額支払い） | 30秒後 | 査定完了後 |
| 3 | 支払承認済み | 60秒後 | 支払承認後 |
| 4 | 振込処理中 | 90秒後 | 振込バッチ実行後 |
| 5 | 支払完了 | 120秒後 | 振込確認後 |

デモ展示で「不支払い」「減額」パターンも見せたい場合は、特定の請求種別（高度障害等）に対して別パターンを返却する:

| シナリオ | トリガー条件 | ステータス遷移 |
|---|---|---|
| 全額支払い | デフォルト | 査定中 → 全額支払い → 支払完了 |
| 減額支払い | 手術給付金（特定の手術コード） | 査定中 → 減額決定 → 支払完了 |
| 保留 | 通院給付金（通院日数が免責日数以下） | 査定中 → 保留（追加情報要求） |

#### 4. OCRエンジンのモック

D2 FN-18（OCR読取・照合支援）で使用。

| 項目 | D2/D3本番設計 | デモ設計 |
|---|---|---|
| 連携方式 | REST API（非同期・キュー経由） | アプリ内モックサービス（2秒遅延でレスポンス） |
| OCR処理対象 | 診断書・証明書の画像 | 書類種別に応じた固定OCR結果を返却 |
| 応答時間 | 30秒以内（NFR-PE-06） | 2秒（デモ体験のため短縮） |

**固定OCR結果の例（入院証明書）:**

```json
{
  "documentType": "HOSPITALIZATION_CERTIFICATE",
  "confidence": 0.95,
  "extractedData": {
    "patientName": "山田太郎",
    "diseaseName": "急性虫垂炎",
    "icd10Code": "K35",
    "hospitalizationStart": "2026-02-01",
    "hospitalizationEnd": "2026-02-10",
    "surgeryName": "虫垂切除術",
    "surgeryCode": "K718",
    "surgeryDate": "2026-02-02",
    "hospitalName": "東京大学医学部附属病院"
  }
}
```

#### 5. マルウェアスキャンサービスのモック

D2 FN-07（マルウェアスキャン）で使用。

| 項目 | D2/D3本番設計 | デモ設計 |
|---|---|---|
| 連携方式 | REST API（非同期・キュー経由） | アプリ内モックサービス（0.5秒遅延で「安全」を返却） |
| スキャン結果 | CLEAN / INFECTED / ERROR | 常に CLEAN を返却 |
| 後続処理 | CLEAN → 隔離バケット→正式バケットへ移動 | モック → ファイルステータスを「スキャン済み」に更新 |

#### 6. メール配信サービスのモック

D2 FN-28（通知管理）で使用。

| 項目 | D2/D3本番設計 | デモ設計 |
|---|---|---|
| 連携方式 | REST API（非同期・キュー経由） | ログ出力 + システム内通知テーブル書込み |
| メール送信 | 実際のメール送信 | `console.log` でメール内容を出力。画面上はシステム内通知で確認可能 |
| 通知種別 | メール + システム内通知 | システム内通知のみ（画面の通知ベル） |

**ログ出力例:**

```
[MailMockService] 送信先: yamada-taro@example.com
[MailMockService] テンプレート: DN-30（請求入力完了通知）
[MailMockService] 件名: 【Sample生命】給付金支払請求の入力が完了しました
[MailMockService] 本文: 山田太郎様、請求番号 2026-000123 の入力が完了しました...
```

### モック→実連携切替の設計

全モックサービスをDI（依存性注入）で切替可能にするため、以下のインターフェース設計を採用する。

```typescript
// インターフェース定義
export abstract class ContractSystemClient {
  abstract getContractInfo(insuredPersonId: string): Promise<ContractInfo>;
}

export abstract class AssessmentPaymentSystemClient {
  abstract sendClaimData(claimData: ClaimDataDto): Promise<IntegrationResult>;
  abstract pollStatus(claimId: string): Promise<StatusReception>;
}

export abstract class OcrEngineClient {
  abstract processOcr(documentId: string, fileUrl: string): Promise<OcrResult>;
}

export abstract class MalwareScanClient {
  abstract scan(fileUrl: string): Promise<ScanResult>;
}

export abstract class MailDeliveryClient {
  abstract send(notification: NotificationDto): Promise<DeliveryResult>;
}
```

```typescript
// モジュール設定（環境変数で切替）
@Module({
  providers: [
    {
      provide: ContractSystemClient,
      useClass: process.env.MOCK_EXTERNAL === 'true'
        ? MockContractSystemClient
        : RealContractSystemClient,
    },
    // 他の外部連携も同様
  ],
})
export class IntegrationModule {}
```

### 切替手順（モック→実連携）

| ステップ | 作業内容 | 影響範囲 |
|---|---|---|
| 1 | 実連携クライアントクラス（`RealXxxClient`）を実装 | 新規ファイル追加のみ |
| 2 | 環境変数 `MOCK_EXTERNAL=false` に変更 | `.env` ファイルの変更 |
| 3 | 外部システムの接続情報（URL、APIキー、証明書）を環境変数に設定 | `.env` ファイルの変更 |
| 4 | ACL（Anti-Corruption Layer）の実装 | 実連携クライアント内にデータ変換ロジックを実装 |
| 5 | サーキットブレーカー・リトライの組込み | 共通基盤の実装（ADR-APP-010準拠） |
| 6 | 結合テストの実施 | 外部システムとのE2Eテスト |

## 根拠

- デモ環境で外部システムを準備・維持するコストが高く、外部システムの可用性にデモの成否が左右される
- モックサービスをDI切替可能に設計することで、デモ構築の投資が本番構築時にも活用できる
- インターフェース設計はD2 ADR-APP-010のACLパターンと整合しており、モック→実連携への移行時にACL実装を追加するだけで済む
- 遅延シミュレーションにより、非同期処理のUX（ローディング状態・完了通知）をデモで体験可能

## 影響

- 外部システムの実際の挙動（遅延変動、エラーパターン、データ形式の差異）はデモでは確認できない
- OCRの精度検証、マルウェアスキャンの検知精度、メールの到達性はデモでは評価不可
- モックのレスポンスデータが固定であるため、「実データでの業務フロー検証」はデモでは行えない
- 認証がモックJWTのため、SSO連携のフロー（既存ポータルからのリダイレクト、トークンリフレッシュ、バックチャネルログアウト）はデモでは体験できない

## 本番移行時の考慮事項

| 観点 | デモ→本番で必要な対応 |
|---|---|
| 認証 | モックJWT → 既存ポータルSSO（OIDC/SAML）連携の実装。IDトークンの署名検証（RS256）、issuer/audience検証、リフレッシュトークン管理 |
| 契約管理システム | モック → REST API実連携。ACL実装、キャッシュ戦略（Redis）、障害時フォールバック |
| 既存査定・支払システム | モック → REST API実連携。ACL実装、Webhook受信エンドポイント構築、ポーリングワーカーの本番化 |
| OCRエンジン | モック → REST API実連携。OCR結果の信頼度に基づく処理分岐の実装 |
| マルウェアスキャン | モック → REST API実連携。INFECTED判定時のファイル隔離・ユーザー通知フローの実装 |
| メール配信 | ログ出力 → REST API実連携。テンプレート管理、送信履歴・配信ステータスの管理 |
| mTLS/VPN | 未実装 → 外部連携のネットワークセキュリティ構築（ADR-SEC-004準拠） |
| サーキットブレーカー | 未実装 → 共通基盤として実装（連続エラー閾値、Open/Half-Open/Closed状態管理） |
| 冪等性 | 未実装 → リクエストIDによる重複処理防止（NFR-IF-13） |
