---
id: demo-adr-004-no-redis
title: "DEMO-ADR-004: Redis不採用"
sidebar_label: "DEMO-ADR-004: Redis不採用"
---

> **注記**: 本ドキュメントはデモ展示用の簡易設計です。本番設計はD3を参照してください。

# DEMO-ADR-004: Redis不採用

## ステータス
承認済み（デモ用）

## コンテキスト

D2アプリケーションアーキテクチャブループリント（ADR-APP-004, ADR-APP-005, ADR-APP-009）およびD3 C4モデルレベル2では、Redisを以下の3つの用途で使用している:

1. **セッション管理**（ADR-APP-004）: SSOトークン検証後のセッションデータをRedisに格納。15分タイムアウト管理
2. **マスタキャッシュ**（ADR-APP-009）: 給付金マスタ・手術倍率マスタ等の頻繁参照データをCache-Asideパターンでキャッシュ。マスタ変更時にキャッシュ無効化
3. **メッセージキュー**（ADR-APP-005）: SQS/RabbitMQ等によるプロデューサー/コンシューマー分離。6種類のワーカー（malware-scan, ocr, notification, pdf, integration, status-polling）

また、D3ではインメモリキャッシュ（Redis）をクラスタ構成で冗長化・スケーリングすることが定義されている。

デモ環境では同時接続ユーザーが10名程度、データ量も限定的であり、Redisを導入する運用コスト（コンテナ追加・接続管理・障害対応）がメリットを上回る。

## 決定

**デモ環境ではRedisを使用せず、セッション管理・キャッシュ・キューの各機能をそれぞれ以下の方式で代替する。**

### 1. セッション管理: PostgreSQL（DBセッションストア）

| 項目 | D2/D3本番設計 | デモ設計 |
|---|---|---|
| ストア | Redis | PostgreSQL `sessions` テーブル |
| 実装方式 | Redis接続 + TTL自動失効 | Spring Data JPA Entity + スケジュールバッチで期限切れセッション削除 |
| セッション有効期間 | 15分（トークン有効期限連動） | 15分（`expires_at` カラムで管理） |
| スケーラビリティ | Redisクラスタで水平スケール | 単一DBインスタンス（デモ規模では十分） |

**テーブル設計:**

```sql
CREATE TABLE ath_sessions (
  id VARCHAR(36) PRIMARY KEY,       -- UUID
  user_id VARCHAR(36) NOT NULL,
  session_data JSON NOT NULL,        -- ユーザー情報・ロール等
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_sessions_user_id (user_id),
  INDEX idx_sessions_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**期限切れセッションの削除:**

NestJS の `@nestjs/schedule` で定期実行（5分間隔）:
```typescript
@Cron('*/5 * * * *')
async cleanExpiredSessions() {
  await this.sessionRepository.delete({
    expiresAt: LessThan(new Date()),
  });
}
```

### 2. マスタキャッシュ: アプリ内メモリキャッシュ

| 項目 | D2/D3本番設計 | デモ設計 |
|---|---|---|
| キャッシュストア | Redis（Cache-Asideパターン） | アプリ内メモリ（NestJS CacheModule + メモリストア） |
| キャッシュ対象 | 給付金マスタ、手術倍率マスタ、ICD-10マスタ、必要書類マスタ | 同左 |
| キャッシュ無効化 | マスタ変更時にRedisキャッシュを明示的に削除 | マスタ変更時にメモリキャッシュを明示的に削除（同一プロセス内） |
| TTL | 設定可能（マスタ種別ごと） | 600秒（10分）。マスタ変更時は即座に無効化 |
| 複数インスタンス間の整合性 | Redis共有で全インスタンスが同一キャッシュを参照 | 不要（単一インスタンス） |

**実装方式:**

```typescript
// NestJS CacheModule（メモリストア）
@Module({
  imports: [
    CacheModule.register({
      ttl: 600, // 10分
      max: 1000, // 最大エントリ数
    }),
  ],
})
export class MasterModule {}
```

**キャッシュ戦略:**

| マスタ種別 | エントリ数（想定） | 参照頻度 | キャッシュ方式 |
|---|---|---|---|
| 給付金種類マスタ | 約20件 | 請求入力時に毎回参照 | 起動時に全件ロード + 変更時リフレッシュ |
| 手術給付倍率マスタ | 約1,000件 | 手術給付金請求入力時にサジェスト検索 | オンデマンドキャッシュ（Cache-Aside） |
| ICD-10マスタ | 約14,000件 | 傷病名入力時にサジェスト検索 | オンデマンドキャッシュ（検索結果単位） |
| 必要書類マスタ | 約50件 | 請求種別選択時に参照 | 起動時に全件ロード + 変更時リフレッシュ |

### 3. メッセージキュー: インプロセス非同期処理

D2 ADR-APP-005では6種類のワーカーをメッセージキュー経由で分離している。デモではこれらをNestJSのインプロセス非同期処理に置き換える。

| ワーカー（D2） | D2/D3本番設計 | デモ設計 |
|---|---|---|
| malware-scan-worker | SQS/RabbitMQ → 独立ワーカー → マルウェアスキャンサービス | インプロセス非同期。モックサービスが即座に「スキャン済み」を返却 |
| ocr-worker | SQS/RabbitMQ → 独立ワーカー → OCRエンジン | インプロセス非同期。モックサービスが固定OCR結果を返却 |
| notification-worker | SQS/RabbitMQ → 独立ワーカー → メール配信サービス | インプロセス非同期。メール送信はログ出力。システム内通知はDB書込み |
| pdf-worker | SQS/RabbitMQ → 独立ワーカー | インプロセス非同期。簡易PDF生成（タイムスタンプ付与なし） |
| integration-worker | SQS/RabbitMQ → 独立ワーカー → 既存査定・支払システム | インプロセス非同期。モックサービスが成功レスポンスを返却 |
| status-polling-worker | SQS/RabbitMQ → 定期ポーリング → 既存システム | NestJS `@Cron` スケジュール。モックサービスが固定ステータスパターンを返却 |

**インプロセス非同期処理の実装方式:**

NestJS の `@nestjs/bull` を使用せず、`EventEmitter2`（`@nestjs/event-emitter`）によるイベント駆動で実装する。

```typescript
// イベント発行（プロデューサー相当）
this.eventEmitter.emit('document.uploaded', { documentId, claimId });

// イベント処理（コンシューマー相当）
@OnEvent('document.uploaded')
async handleDocumentUploaded(payload: DocumentUploadedEvent) {
  await this.mockMalwareScanService.scan(payload.documentId);
  await this.mockOcrService.processOcr(payload.documentId);
}
```

**リトライ方針（デモ簡略版）:**

D2では指数バックオフ（初回1秒、最大30秒、最大3回）を定義しているが、デモではモック連携のため失敗が発生しない。ただし、リトライの枠組みは実装しておき、モック→実連携への切替時に即座にリトライが機能するようにする。

```typescript
// 簡易リトライ（本番では指数バックオフに置き換え）
async executeWithRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
}
```

## 根拠

- デモ環境の同時接続は10名程度であり、Redisによるスケーラビリティ向上の恩恵がない
- Redis導入はDocker Composeのサービス追加・接続設定・障害対応等の運用コストを伴う
- DBセッションストアは同時接続10名程度では性能問題が発生しない（セッションテーブルへのクエリは1ms未満）
- アプリ内メモリキャッシュは単一インスタンスであればRedisと同等の効果を持つ
- インプロセス非同期処理は外部キュー不要でデバッグが容易。モック連携ではワーカーの独立スケーリングが不要

## 影響

- セッションがDBに保存されるため、アプリサーバーを複数台に水平スケールしてもセッション共有が可能（DBが共有ストア）。ただしDB負荷が増加する
- アプリ内メモリキャッシュは、アプリケーション再起動時にクリアされる。デモでは問題ないが、本番では再起動後のキャッシュウォームアップが必要
- インプロセス非同期処理は、アプリケーションプロセスが停止するとキュー内のイベントが消失する（永続化されない）。デモでは許容するが、本番ではメッセージの永続化・DLQが必須
- メッセージキューがないため、非同期処理の負荷がAPIプロセスに直接影響する。デモ規模では問題ないが、本番では処理の分離が必要

## 本番移行時の考慮事項

| 観点 | デモ→本番で必要な対応 |
|---|---|
| セッション管理 | DBセッション → Redis に移行。`express-session` + `connect-redis`（or NestJS session module + Redis store）に差し替え。セッションテーブルは廃止 |
| マスタキャッシュ | メモリキャッシュ → Redis に移行。`@nestjs/cache-manager` の store を `cache-manager-redis-store` に変更。TTL・キャッシュ無効化ロジックはそのまま流用可能 |
| メッセージキュー | EventEmitter → SQS/RabbitMQ + 独立ワーカーに移行。イベント発行のインターフェースを `EventEmitter.emit()` → `SQS.sendMessage()` / `RabbitMQ.publish()` に差し替え。ワーカーは個別プロセスとしてデプロイ |
| DLQ | デモでは未実装。本番ではDead Letter Queueを設定し、処理失敗メッセージの退避・手動リトライ基盤を構築 |
| リトライ | 簡易リトライ → 指数バックオフ（初回1秒、最大30秒、最大3回）に置き換え。サーキットブレーカー（ADR-APP-010）との連携も必要 |
| スケーリング | 単一インスタンス → ワーカー種別ごとに独立スケーリング。キュー深度に応じたオートスケーリング設定 |
