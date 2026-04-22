# バッチ一覧（詳細）

## 概要

本書は、企業保険給付金請求手続きサービスにおける非同期処理・バッチ処理の詳細を定義します。
C4モデル レベル2（D3-01）で定義された6種類のワーカーおよび定期実行ジョブの入出力・スケジュール・依存関係・リトライ方針を明確にします。

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| C4モデル レベル2 | D3.system-design/c4model-level2.md |
| 機能要件定義書 | D2.system-requirements/functional-requirement.md |
| 非機能要件定義書 | D2.system-requirements/nonfunctional-requirement.md |
| ER図（物理データモデル） | D3.system-design/er-diagram.md |

---

## 処理方式の分類

| 方式 | 説明 | 適用 |
|---|---|---|
| サービス呼び出し型 | 業務処理の中で同期的に呼び出される | マルウェアスキャン、OCR、通知 |
| @Async 非同期型 | Spring `@Async` で非同期実行 | PDF生成、既存システム連携 |
| @Scheduled 定期実行型 | Spring `@Scheduled(fixedRate)` で定期実行 | ステータスポーリング（60秒間隔） |

---

## ワーカー一覧

### 1. malware-scan-worker（マルウェアスキャンワーカー）

| 項目 | 内容 |
|---|---|
| トリガー | サービスから同期呼び出し（`DocumentService` → `MalwareScanWorker`） |
| 発火元 | バックエンドAPI（document モジュール）- ファイルアップロード完了時 |
| 対応UC | UC-01, UC-02, UC-03, UC-07 |
| 対応機能 | FN-07 |

#### 入出力

| 入力 | 出力 |
|---|---|
| `submitted_document_id`, `file_storage_key`（隔離バケット） | `malware_scan_status` 更新（CLEAN / INFECTED） |

#### 処理フロー

1. `DocumentService.upload()` からの同期呼び出しで起動
2. 2 秒間のシミュレーション待機
3. 95% の確率で CLEAN、5% の確率で INFECTED を返却
4. CLEAN: DB ステータスを CLEAN に更新 → OCR ワーカーを起動
5. INFECTED: DB ステータスを INFECTED に更新

#### 非機能

| 項目 | 値 |
|---|---|
| リトライ | なし（同期処理） |
| タイムアウト | 2 秒（固定シミュレーション） |

---

### 2. ocr-worker（OCR読取ワーカー）

| 項目 | 内容 |
|---|---|
| トリガー | `MalwareScanWorker` からの同期呼び出し（CLEAN 判定後） |
| 発火元 | マルウェアスキャン完了時 |
| 対応UC | UC-06 |
| 対応機能 | FN-18 |

#### 入出力

| 入力 | 出力 |
|---|---|
| `submitted_document_id`, `file_storage_key`（正式バケット） | `document.ocr_results` テーブルへINSERT |

#### 処理フロー

1. `MalwareScanWorker` が CLEAN 判定後に同期呼び出し
2. 請求データから OCR 結果をシミュレーション生成（モック）
3. `ocr_results` テーブルに結果を保存

#### 非機能

| 項目 | 値 |
|---|---|
| リトライ | なし（同期処理） |
| フォールバック | OCR 結果なしでも書類確認は手動継続可能 |

---

### 3. notification-worker（通知ワーカー）

| 項目 | 内容 |
|---|---|
| トリガー | サービスから同期呼び出し（`NotificationTriggerService` → `NotificationWorker`） |
| 発火元 | 各サービス - イベント発生時 |
| 対応UC | UC-15（全UCの通知処理を集約） |
| 対応機能 | FN-28 |

#### 入出力

| 入力 | 出力 |
|---|---|
| `notification_code`, `benefit_claim_id`, `recipient_user_id`, `params` | `notification.notifications` テーブルへINSERT + メール送信 or システム内通知 |

#### 処理フロー

1. `NotificationTriggerService.trigger()` から同期呼び出し
2. `notifications` テーブルに PENDING レコードを INSERT
3. 500ms のシミュレーション待機
4. ステータスを SENT に更新（メール送信はモック）

#### 通知コードと処理対応

| 通知コード | 種別 | トリガーイベント | 送信先 |
|---|---|---|---|
| DN-30 | メール | 請求提出完了 | 従業員 |
| DN-31 | メール | 団体事務担当差戻し | 従業員 |
| DN-32 | メール | 書類不備差戻し | 従業員 |
| DN-33 | メール | 査定結果受信 | 従業員 |
| DN-34 | メール | 支払完了 | 従業員 |
| DN-35 | メール | 不支払い | 従業員 |
| DN-40 | メール | 承認依頼 | 団体事務担当 |
| DN-41 | メール | 請求受付完了 | 団体事務担当 |
| DN-42 | メール | 書類不備 | 団体事務担当 |
| DN-43 | メール | 査定結果（全額支払い/減額支払い） | 団体事務担当 |
| DN-44 | メール | 減額支払通知 | 団体事務担当 |
| DN-45 | メール | 不支払通知 | 団体事務担当 |
| DN-46 | メール | 振込完了通知 | 団体事務担当 |
| DN-47 | メール | 振込エラー通知 | 団体事務担当 |
| DN-48 | メール | 督促（30日経過） | 団体事務担当 |
| DN-49 | メール | 請求保留（60日経過） | 団体事務担当 |
| DN-50 | システム内 | 新規案件受付 | 査定担当者 |
| DN-51 | システム内 | 書類再提出完了 | 査定担当者 |
| DN-52 | システム内 | 既存システム連携完了 | 査定担当者 |

#### 非機能

| 項目 | 値 |
|---|---|
| リトライ | なし（同期処理、常に成功） |

---

### 4. pdf-worker（PDF帳票生成ワーカー）

| 項目 | 内容 |
|---|---|
| トリガー | `@Async` で非同期呼び出し（`ApprovalService.approve()` → `PdfWorker.generate()`） |
| 発火元 | 承認処理完了時 |
| 対応UC | UC-05 |
| 対応機能 | FN-14（帳票生成部分） |

#### 入出力

| 入力 | 出力 |
|---|---|
| `benefit_claim_id`, `report_code`（RPT-01〜RPT-04） | PDFファイル → オブジェクトストレージ、`reporting.reports` テーブルへINSERT |

#### 処理フロー

1. `@Async` で非同期実行
2. 請求データを DB から取得
3. PDF 生成をシミュレーション（モック）
4. `reports` テーブルにメタデータを INSERT

#### 帳票種別

| 帳票コード | 帳票名 | 生成タイミング |
|---|---|---|
| RPT-02 | 請求受付票 | 団体事務担当承認・提出時 |

#### 非機能

| 項目 | 値 |
|---|---|
| リトライ | なし |

---

### 5. integration-worker（既存システム連携ワーカー）

| 項目 | 内容 |
|---|---|
| トリガー | `@Async` で非同期呼び出し（`IntegrationService.integrate()` → `IntegrationWorker.send()`） |
| 発火元 | 書類確認完了後の連携操作 |
| 対応UC | UC-08 |
| 対応機能 | FN-21 |

#### 入出力

| 入力 | 出力 |
|---|---|
| `benefit_claim_id` | `integration.legacy_system_integrations` ステータス更新、`claim.benefit_claims` ステータス更新 |

#### 処理フロー

1. `@Async` で非同期実行
2. 請求データ + 関連テーブルを DB から取得
3. 既存査定・支払システムへの送信をシミュレーション（90% 成功、10% 失敗）
4. 成功: ステータスを SENT_TO_LEGACY に更新 + DN-52 通知
5. 失敗: 5 秒待機後にリトライ（最大 3 回）

#### 非機能

| 項目 | 値 |
|---|---|
| リトライ | 最大 3 回（固定 5 秒間隔） |
| 成功率 | 90%（モックシミュレーション） |

---

### 6. status-polling-worker（ステータスポーリングワーカー）

| 項目 | 内容 |
|---|---|
| トリガー | `@Scheduled(fixedRate = 60000)`（60 秒間隔） |
| 発火元 | Spring Boot 起動時から自動実行 |
| 対応UC | UC-09, UC-10 |
| 対応機能 | FN-22 |

#### 入出力

| 入力 | 出力 |
|---|---|
| 既存システムからのステータス変更リスト | `integration.assessment_results` INSERT、`claim.benefit_claims` ステータス更新、通知発行 |

#### 処理フロー

1. `SENT_TO_LEGACY` ステータスの請求を検索
2. ステータスを `ASSESSMENT_IN_PROGRESS` に遷移
3. `ASSESSMENT_IN_PROGRESS` の請求を検索
4. ステータスを `PAYMENT_APPROVED` に遷移
5. 各遷移時に `assessment_results` テーブルに結果を記録
6. 通知を発行（DN-34, DN-46）

#### ステータスマッピング

| 既存システムステータス | 本システムステータス | 通知コード |
|---|---|---|
| 全額支払い / 減額支払い | PAYMENT_APPROVED | DN-33, DN-43 |
| 不支払い | PAYMENT_REJECTED | DN-35, DN-45 |
| 支払保留 | PAYMENT_ON_HOLD | — |
| 支払承認済み | （表示用に記録のみ） | — |
| 振込処理中 | （表示用に記録のみ） | — |
| 支払完了 | PAYMENT_COMPLETED | DN-34, DN-46 |
| 振込エラー | TRANSFER_ERROR | DN-47 |

#### 非機能

| 項目 | 値 | 根拠 |
|---|---|---|
| 実行間隔 | 60 秒（`fixedRate = 60000`） |
| 初期遅延 | 30 秒（`initialDelay = 30000`） |
| Webhookとの関係 | Webhookの補完。Webhook受信済みの変更はスキップ | — |

---

## 未実装の定期バッチジョブ

以下のバッチジョブは設計段階で定義されているが、現時点では未実装である。

| # | バッチ名 | トリガー | 対応機能 | 概要 |
|---|---|---|---|---|
| 7 | 督促通知バッチ | 日次 09:00 JST | FN-28 (DN-48) | 書類差戻し後 30 日経過の請求に督促通知 |
| 8 | 請求保留バッチ | 日次 09:00 JST | FN-28 (DN-49) | 書類差戻し後 60 日経過の請求を保留に |
| 9 | 月次レポート生成 | 月次 毎月 1 日 | FN-25 (RPT-03) | 前月の請求状況レポート PDF |
| 10 | 四半期レポート生成 | 四半期 | FN-25 (RPT-04) | 四半期給付金支払報告書 PDF |

---

## ワーカー依存関係図

```mermaid
graph TD
    Upload[ファイルアップロード] --> MalwareScan[malware-scan-worker]
    MalwareScan -->|CLEAN| OcrProcess[ocr-worker]
    MalwareScan -->|INFECTED| Alert[アラート通知]

    Submit[請求提出] --> Notification[notification-worker]
    Approve[企業承認] --> Reception[受付処理]
    Reception --> PdfGen[pdf-worker]
    Reception --> Notification

    DocCheck[書類確認完了] --> Integration[integration-worker]
    Integration --> Notification

    Polling[status-polling-worker] --> StatusUpdate[ステータス更新]
    Webhook[Webhook受信] --> StatusUpdate
    StatusUpdate --> Notification

    DailyBatch[日次バッチ] --> Reminder[督促通知]
    DailyBatch --> Hold[請求保留]
    Reminder --> Notification
    Hold --> Notification

    MonthlyBatch[月次バッチ] --> PdfGen
    QuarterlyBatch[四半期バッチ] --> PdfGen
```
