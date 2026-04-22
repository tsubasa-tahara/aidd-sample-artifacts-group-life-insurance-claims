---
sidebar_position: 2
---

# テストスクリプト配置一覧

本プロジェクトのテストスクリプトの配置場所・ファイル構成・実行方法をテストレベル別に示す。

## UT（ユニットテスト）

| 項目 | 内容 |
|---|---|
| 言語・フレームワーク | Java / JUnit 5 + Mockito |
| 配置場所 | `app/server/src/test/java/jp/co/samplelife/insurance/claims/unit/` |
| ファイル数 | 43 ファイル / 259 メソッド |
| 実行方法 | `cd app/server && ./gradlew test --tests "*.unit.*"` |

### ファイル構成

```
app/server/src/test/java/jp/co/samplelife/insurance/claims/
├── unit/
│   ├── TestSecurity.java                          # テスト用認証ヘルパー
│   ├── common/enums/
│   │   └── ClaimStatusTest.java                   # ステータス列挙型
│   ├── controller/                                # 全14コントローラーの UT（90メソッド）
│   │   ├── HealthControllerTest.java              # ヘルスチェック
│   │   ├── ClaimControllerTest.java               # 請求 CRUD
│   │   ├── ApprovalControllerTest.java            # 承認・差戻し
│   │   ├── AuthControllerTest.java                # 認証（session/identify/login）
│   │   ├── DocumentControllerTest.java            # 書類アップロード・審査
│   │   ├── UserControllerTest.java                # ユーザー管理
│   │   ├── MasterControllerTest.java              # マスタ管理・変更承認
│   │   ├── WorkQueueControllerTest.java           # ワークキュー操作
│   │   ├── BeneficiaryControllerTest.java         # 受取人管理
│   │   ├── AuditControllerTest.java               # 監査ログ検索
│   │   ├── CorporateControllerTest.java           # 法人向け請求・レポート
│   │   ├── DashboardControllerTest.java           # KPI ダッシュボード
│   │   ├── IntegrationControllerTest.java         # 基幹連携・Webhook
│   │   └── NotificationControllerTest.java        # 通知一覧・既読
│   ├── security/
│   │   └── SecurityUtilsTest.java                 # 認証コンテキスト取得
│   ├── service/                                   # 全15サービスの UT
│   │   ├── ApprovalServiceTest.java               # 承認サービス
│   │   ├── AuditLoggerServiceTest.java            # 監査ログ記録
│   │   ├── BeneficiaryServiceTest.java            # 受取人サービス
│   │   ├── ClaimNumberGeneratorTest.java          # 請求番号採番
│   │   ├── ClaimServiceTest.java                  # 請求サービス
│   │   ├── ClaimStatusServiceTest.java            # ステータス遷移
│   │   ├── ClaimStatusServiceMoreTest.java        # ステータス遷移（追加）
│   │   ├── ClaimStatusTransitionFullTest.java     # 全遷移パス網羅
│   │   ├── ClaimValidationServiceTest.java        # バリデーション
│   │   ├── ClaimValidationServiceMoreTest.java    # バリデーション（追加）
│   │   ├── ContractInfoServiceTest.java           # 契約情報取得
│   │   ├── DocumentServiceTest.java               # 書類サービス
│   │   ├── IntegrationServiceTest.java            # 基幹連携サービス
│   │   ├── MasterServiceTest.java                 # マスタ管理サービス
│   │   ├── NotificationTriggerServiceTest.java    # 通知トリガー
│   │   ├── PiiMaskingServiceTest.java             # PII マスキング
│   │   ├── PiiMaskingServiceMoreTest.java         # PII マスキング（追加）
│   │   ├── UserServiceTest.java                   # ユーザーサービス
│   │   └── WorkQueueServiceTest.java              # ワークキューサービス
│   └── worker/                                    # 全6ワーカーの UT
│       ├── IntegrationWorkerTest.java             # 基幹システム連携
│       ├── MalwareScanWorkerTest.java             # マルウェアスキャン
│       ├── NotificationWorkerTest.java            # 通知送信
│       ├── OcrWorkerTest.java                     # OCR 処理
│       ├── PdfWorkerTest.java                     # PDF 生成
│       └── StatusPollingWorkerTest.java           # ステータスポーリング
└── ClaimsApplicationTests.java                    # アプリケーション起動確認
```

## ITa（内部結合テスト）

| 項目 | 内容 |
|---|---|
| 言語・フレームワーク | Java / Spring Boot Test + TestRestTemplate + 実 PostgreSQL |
| 配置場所 | `app/server/src/test/java/jp/co/samplelife/insurance/claims/integration/ita/` |
| ファイル数 | 1 ファイル / 42 メソッド |
| 実行方法 | `cd app/server && ./gradlew test --tests "*IT*"` |
| 前提条件 | PostgreSQL が起動中であること（`cd app && docker compose up -d postgres`） |

### ファイル構成

```
app/server/src/test/java/jp/co/samplelife/insurance/claims/
└── integration/
    └── ita/
        └── ClaimsApiIT.java       # 全 API エンドポイントの結合テスト
```

### 検証範囲

- 認証（MockAuthFilter 経由の X-User-Id ヘッダ検証）
- RBAC（8 ロール × 主要エンドポイントの許可/拒否）
- PII マスキング（CORP_STAFF vs ASSESSOR の応答差分）
- セッション・通知・ユーザー管理・法人レポート等の機能テスト

## ITb（外部結合テスト）

| 項目 | 内容 |
|---|---|
| 言語・フレームワーク | Node.js / Playwright（chromium）+ fetch API |
| 配置場所 | `app/test/itb/` |
| ファイル数 | 2 ファイル |
| 前提条件 | フロントエンド（:5173）+ バックエンド（:3001）が起動中 |

### ファイル構成

```
app/test/itb/
├── console-audit.mjs     # 27 ページのコンソールエラー・ネットワークエラー監査
└── itb-smoke.mjs          # API 直叩き + ブラウザ操作のスモークテスト（40 ケース）
```

### 実行方法

```bash
# コンソール監査（27 ページ巡回）
cd app && node test/itb/console-audit.mjs

# スモークテスト（API + UI）
cd app && node test/itb/itb-smoke.mjs
```

## ST（システムテスト — API）

| 項目 | 内容 |
|---|---|
| 言語・フレームワーク | Node.js / fetch API |
| 配置場所 | `app/test/st/` |
| ファイル数 | 1 ファイル / 87 ケース |
| 前提条件 | バックエンド（:3001）が起動中 |

### ファイル構成

```
app/test/st/
└── round1b-system-test.mjs    # API 契約の網羅的検証（認証・RBAC・バリデーション・PII・機能）
```

### 実行方法

```bash
cd app && node test/st/round1b-system-test.mjs
```

## 全テスト一括実行

```bash
# 1. バックエンド + DB 起動
cd app && docker compose up -d

# 2. UT + ITa
cd app/server && ./gradlew test

# 3. フロントエンド起動（別ターミナル）
cd app && pnpm dev &

# 4. ST
cd app && node test/st/round1b-system-test.mjs

# 5. ITb
cd app && node test/itb/console-audit.mjs
cd app && node test/itb/itb-smoke.mjs
```
