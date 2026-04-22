---
id: demo-c4model-level2
title: "C4モデル レベル2：コンテナ図（デモ用）"
sidebar_label: "C4モデル L2（デモ用）"
---

> **注記**: 本ドキュメントはデモ展示用の簡易設計です。本番設計はD3を参照してください。

# C4モデル レベル2：コンテナ図（デモ用）

## 概要

本書は、企業保険給付金請求手続きサービスのデモ展示用C4モデル レベル2（Container Diagram）を定義する。
D3本番設計のC4 L2を基に、DEMO-ADR-001〜009の決定に従い、デモに不要なコンテナを削除・統合した最小構成を示す。

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| C4モデル レベル2（本番設計） | D3.system-design/c4model-level2.md |
| DEMO-ADR-001: デモスコープ定義 | D3.system-design/demo/adr/demo-adr-001-demo-scope.md |
| DEMO-ADR-002: Spring Bootモノリス採用 | D3.system-design/demo/adr/demo-adr-002-nestjs-monolith.md |
| DEMO-ADR-003: PostgreSQL 17選定 | D3.system-design/demo/adr/demo-adr-003-mysql-selection.md |
| DEMO-ADR-004: Redis不採用 | D3.system-design/demo/adr/demo-adr-004-no-redis.md |
| DEMO-ADR-005: 外部連携全モック化 | D3.system-design/demo/adr/demo-adr-005-mock-external-integration.md |
| DEMO-ADR-006: デモ用AWS最小構成 | D3.system-design/demo/adr/demo-adr-006-aws-minimal-infrastructure.md |
| DEMO-ADR-009: 認証簡略化 | D3.system-design/demo/adr/demo-adr-009-simplified-auth.md |

---

## 本番設計（D3）との差分サマリ

| コンテナ（D3本番設計） | デモ設計 | 変更理由 |
|---|---|---|
| 従業員向けSPA（React/Next.js） | **統合** → Vue.js 単一SPA | DEMO-ADR-002: 3 SPA → 1 SPA統合 |
| 団体事務担当・管理者向けSPA（React/Next.js） | **統合** → Vue.js 単一SPA | DEMO-ADR-002 |
| 社内向けSPA（React/Next.js） | **統合** → Vue.js 単一SPA | DEMO-ADR-002 |
| API Gateway（Kong / AWS API Gateway） | **削除** → Spring Bootフィルタで代替 | DEMO-ADR-002 |
| バックエンドAPI（モジュラーモノリス） | Spring Boot モノリス（モジュール構成は維持） | DEMO-ADR-002 |
| メッセージキュー（SQS / RabbitMQ） | **削除** → インプロセス非同期処理 | DEMO-ADR-004 |
| 非同期ワーカー群（6種類） | **削除** → Spring Bootモノリス内のイベントハンドラ | DEMO-ADR-004 |
| リレーショナルDB（PostgreSQL） | RDS PostgreSQL 17（db.t4g.small） | DEMO-ADR-003 |
| オブジェクトストレージ（S3） | ローカルファイルシステム or MinIO（単一バケット） | DEMO-ADR-001 |
| インメモリキャッシュ（Redis） | **削除** → アプリ内メモリキャッシュ | DEMO-ADR-004 |
| 外部システム5種（契約管理、査定・支払、OCR、マルウェアスキャン、メール配信） | **全モック** → Spring Bootアプリ内モックサービス | DEMO-ADR-005 |
| 既存公式ホームページ（認証ポータル） | **モック** → デモ用ログイン画面 + JWTモック発行 | DEMO-ADR-009 |

---

## コンテナ図（デモ用）

```mermaid
C4Container
    title 企業保険給付金請求手続きサービス — コンテナ図（デモ用最小構成）

    Person(employee, "従業員", "給付金請求を入力・書類をアップロードする")
    Person(corpStaff, "団体事務担当", "請求を承認・差戻しする")
    Person(assessor, "査定担当者", "書類確認・査定処理を行う")
    Person(sysAdmin, "システム管理者", "マスタ管理・ユーザー管理を行う")

    System_Boundary(demo, "デモ環境（AWS）") {

        Container_Boundary(cdn, "CloudFront + S3") {
            Container(spa, "Vue.js SPA", "Vue 3 / TypeScript / Pinia", "全チャネル統合SPA。ロール別ルーティングで従業員・団体事務担当・社内画面を切替")
        }

        Container_Boundary(compute, "ECS Fargate (0.5 vCPU / 1 GB)") {
            Container(api, "Spring Boot モノリス", "Spring Boot / Java", "REST API + フィルタ認証/認可 + インプロセス非同期処理。10ドメインモジュールで構成")
        }

        ContainerDb(db, "RDS PostgreSQL 17", "db.t4g.small / Single-AZ / 20GB gp3", "請求データ・承認記録・書類メタデータ・マスタデータ・監査ログ・セッション")
        Container(storage, "ファイルストレージ", "ローカルFS or MinIO", "アップロード書類・帳票PDF（単一バケット）")
    }

    Rel(employee, spa, "HTTPS", "請求入力・書類アップロード・進捗確認")
    Rel(corpStaff, spa, "HTTPS", "請求一覧・承認/差戻し")
    Rel(assessor, spa, "HTTPS", "書類確認・査定処理")
    Rel(sysAdmin, spa, "HTTPS", "マスタ管理・ユーザー管理")

    Rel(spa, api, "HTTPS (REST)", "/api/v1/* — ALB経由")
    Rel(api, db, "TCP/5432", "JPA/Hibernate経由のCRUD")
    Rel(api, storage, "HTTP or FS", "書類・PDF読み書き")

    UpdateRelStyle(spa, api, $offsetY="-10")
    UpdateRelStyle(api, db, $offsetX="-40")
```

---

## コンテナ一覧

### フロントエンド

| コンテナ | 技術 | 説明 | 本番との差分 | 根拠 |
|---|---|---|---|---|
| Vue.js SPA | Vue 3 / TypeScript / Pinia | 全チャネル（従業員・団体事務担当・社内）を統合した単一SPA。ロール別ルーティング（vue-router + NavigationGuard）で画面を切替。CloudFront + S3から配信 | 本番: 3 SPA（React/Next.js）に分離 | DEMO-ADR-002 |

### バックエンド

| コンテナ | 技術 | 説明 | 本番との差分 | 根拠 |
|---|---|---|---|---|
| Spring Boot モノリス | Spring Boot / Java / ECS Fargate (0.5 vCPU / 1 GB) | 10ドメインモジュール構成のモノリスAPI。API Gateway相当の認証/認可/レートリミットはSpring Bootフィルタ・Spring Securityで実装。非同期処理はApplicationEventPublisherによるインプロセスイベント駆動 | 本番: API Gateway（Kong/AWS API GW）+ モジュラーモノリス + SQS/RabbitMQ + 6ワーカー | DEMO-ADR-002, DEMO-ADR-004 |

#### ドメインモジュール構成（本番D3と同一）

| モジュール | 責務 | 主な機能ID | デモでの実装特記 |
|---|---|---|---|
| claim | 請求入力・契約情報取得・バリデーション・書類アップロード | FN-01〜FN-09 | 契約情報取得はモックサービスから固定データを返却 |
| approval | 請求承認/差戻し・自動提出 | FN-10〜FN-13 | フル実装 |
| reception | 請求受付・整合性チェック・ワークキュー振り分け | FN-14〜FN-16 | フル実装 |
| document | 書類確認・OCR読取照合支援・書類不備差戻し | FN-17〜FN-20 | OCR結果はモック固定データ |
| integration | 既存システム連携（データ送信・ステータス受信） | FN-21〜FN-23 | 全モック。成功レスポンスを固定返却 |
| master | マスタ管理（CRUD） | FN-26 | 二重承認ワークフロー省略 |
| notification | システム内通知 | FN-28 | メール送信はログ出力に代替 |
| auth | RBAC認可・JWTモック検証・セッション管理 | FN-24, FN-30 | SSO連携なし。JWTモック発行（HS256） |
| audit | 監査ログ記録 | FN-29 | 簡易ログ（改ざん防止省略） |
| reporting | ダッシュボード・KPIモニタリング | FN-25, FN-27 | 固定データ + 動的データの混合 |

#### Spring BootフィルタによるAPI Gateway代替

| API Gateway責務（本番D3） | デモでの実装 |
|---|---|
| SSOトークン検証 | Spring Security JWTフィルタ（JWTモック検証 / HS256） |
| RBAC認可 | Spring Security `@PreAuthorize` / `@Secured` |
| レートリミット | Bucket4j / Spring Boot フィルタ |
| APIバージョニング | URI Versioning（`/api/v1/...`） |
| リクエストログ | Spring Boot LoggingFilter |

#### インプロセス非同期処理（メッセージキュー代替）

| 本番ワーカー（D3） | デモでの実装 | トリガー |
|---|---|---|
| malware-scan-worker | `@OnEvent('document.uploaded')` → MockMalwareScanService（0.5秒遅延 → CLEAN返却） | ファイルアップロード完了 |
| ocr-worker | `@OnEvent('document.uploaded')` → MockOcrService（2秒遅延 → 固定OCR結果返却） | 書類登録完了 |
| notification-worker | `@OnEvent('notification.*')` → ログ出力 + DB書込み（ntf_notifications） | 各種イベント発生 |
| pdf-worker | `@OnEvent('reception.completed')` → 簡易PDF生成（タイムスタンプなし） | 請求受付完了 |
| integration-worker | `@OnEvent('document.review.completed')` → MockAssessmentClient（1秒遅延 → 成功返却） | 書類確認完了 |
| status-polling-worker | `@Cron('*/30 * * * * *')` → MockAssessmentClient（固定ステータスパターン順次返却） | 30秒間隔スケジュール |

### データストア

| コンテナ | 技術 | 保存データ | 本番との差分 | 根拠 |
|---|---|---|---|---|
| RDS PostgreSQL 17 | db.t4g.small / Single-AZ / 20GB gp3 | 請求データ・承認記録・書類メタデータ・マスタデータ・監査ログ・セッションデータ | 本番: PostgreSQL（Multi-AZ、スキーマ分離、パーティショニング、アプリ層暗号化）。デモ: テーブルプレフィックスで論理分離。暗号化・パーティショニング省略 | DEMO-ADR-003, DEMO-ADR-004 |
| ファイルストレージ | ローカルFS or MinIO | アップロード書類・帳票PDF | 本番: S3（隔離/正式バケット分離、署名付きURL、SSE-KMS暗号化）。デモ: 単一バケット、暗号化なし | DEMO-ADR-001 |

---

## コンテナ間の主要なデータフロー

### 1. 請求入力〜書類アップロード（UC-01, UC-02, UC-03）

```
従業員 → Vue.js SPA → [HTTPS/REST] → Spring Boot モノリス
                                          ├→ MockContractSystemClient（契約情報取得 → 固定データ返却）
                                          ├→ RDS PostgreSQL（請求データ保存）
                                          └→ ファイルストレージ（書類ファイル保存）
Spring Boot モノリス（インプロセス）:
  @OnEvent('document.uploaded')
    → MockMalwareScanService（0.5秒 → CLEAN）
    → ファイルステータス更新（RDS PostgreSQL）
  @OnEvent('notification.claim.submitted')
    → ログ出力（メール代替）+ ntf_notifications書込み（RDS PostgreSQL）
```

### 2. 企業承認（UC-04）

```
団体事務担当 → Vue.js SPA → [HTTPS/REST] → Spring Boot モノリス
                                              ├→ RDS PostgreSQL（承認結果保存・ステータス更新）
                                              └→ @OnEvent('notification.approval.*')
                                                   → ログ出力 + ntf_notifications書込み（RDS PostgreSQL）
```

### 3. 請求受付〜書類確認（UC-05, UC-06）

```
Spring Boot モノリス（自動実行）:
  → MockContractSystemClient（整合性チェック用の契約情報取得）
  → RDS PostgreSQL（受付・ワークキュー振り分け）
  → @OnEvent('reception.completed')
      → 簡易PDF生成 → ファイルストレージ保存
  → @OnEvent('notification.reception.*')
      → ログ出力 + ntf_notifications書込み

査定担当者 → Vue.js SPA → [HTTPS/REST] → Spring Boot モノリス
                                            → MockOcrService（2秒 → 固定OCR結果）
                                            → RDS PostgreSQL（書類確認結果保存）
```

### 4. 既存システム連携〜手続完了（UC-08, UC-09, UC-10）

```
Spring Boot モノリス（インプロセス）:
  @OnEvent('document.review.completed')
    → MockAssessmentPaymentClient（1秒 → 成功レスポンス）
    → RDS PostgreSQL（連携結果保存）

  @Cron('*/30 * * * * *')（ステータスポーリング）
    → MockAssessmentPaymentClient（固定ステータスパターン順次返却）
    → RDS PostgreSQL（ステータス更新）
    → @OnEvent('notification.status.*')
        → ログ出力 + ntf_notifications書込み
```

### 5. マスタ管理（UC-13）

```
システム管理者 → Vue.js SPA → [HTTPS/REST] → Spring Boot モノリス
                                                ├→ RDS PostgreSQL（マスタデータ更新）
                                                └→ アプリ内メモリキャッシュ無効化
```

---

## セキュリティ境界（デモ用簡略版）

| 境界 | コンテナ | 保護機能 | 本番との差分 |
|---|---|---|---|
| CDN | CloudFront | HTTPS配信。WAFなし | 本番: WAF（OWASP Core Rule Set、Geo制限、レートリミット） |
| ALB | ALB → Spring Boot モノリス | HTTPS終端。API Gatewayなし | 本番: API Gateway（SSOトークン検証、RBAC、レートリミット一元管理） |
| アプリケーション | Spring Boot モノリス | Spring Security JWTフィルタ（JWTモック検証）、`@PreAuthorize`（RBAC）、Bucket4j（レートリミット） | 本番: SSO連携（OIDC/SAML）、アプリ層暗号化、要配慮個人情報マスキング |
| データ | RDS PostgreSQL / ファイルストレージ | セキュリティグループでECSからのみ接続許可 | 本番: TDE、SSE-KMS暗号化、VPN/専用線 |

---

## 外部システム連携方式（デモ用）

全外部システムをアプリ内モックサービスで代替する。DI（依存性注入）で `MOCK_EXTERNAL=true` 時にモック実装を注入する設計。

| 外部システム（本番） | デモでの代替 | レスポンス | 遅延 | 根拠 |
|---|---|---|---|---|
| 既存公式ホームページ（認証ポータル） | DemoAuthController + JWTモック発行（HS256） | テストユーザーのJWTトークン | 即時 | DEMO-ADR-009 |
| 契約管理システム | MockContractSystemClient | シードデータに基づく固定契約情報 | 即時 | DEMO-ADR-005 |
| 既存査定・支払システム（データ送信） | MockAssessmentPaymentClient | 成功レスポンス | 1秒 | DEMO-ADR-005 |
| 既存査定・支払システム（ステータス受信） | MockAssessmentPaymentClient（Cronポーリング） | 固定ステータスパターン順次返却 | 30秒間隔 | DEMO-ADR-005 |
| OCRエンジン | MockOcrService | 書類種別に応じた固定OCR結果 | 2秒 | DEMO-ADR-005 |
| マルウェアスキャンサービス | MockMalwareScanService | 常にCLEAN | 0.5秒 | DEMO-ADR-005 |
| メール配信サービス | ログ出力 + ntf_notifications書込み | ログ出力（メール内容） | 即時 | DEMO-ADR-005 |

---

## デプロイ構成

| コンテナ | AWS サービス | スペック | 備考 |
|---|---|---|---|
| Vue.js SPA | S3 + CloudFront | — | 静的ファイル配信。CloudFrontのBehaviorで `/api/*` をALBにルーティング |
| Spring Boot モノリス | ECS Fargate | 0.5 vCPU / 1 GB | タスク定義: 1タスク。desired-count=1 |
| RDS PostgreSQL 17 | RDS | db.t4g.small / Single-AZ / 20GB gp3 | サブネットグループは2 AZ登録（RDS要件） |
| ファイルストレージ | ECSタスク内ローカル or MinIO | — | デモ規模ではEphemeralストレージで十分。永続化が必要な場合はEFS or MinIO |
| ALB | ALB | — | パブリックサブネット（2 AZ）。CloudFrontからの `/api/*` を受付 |

### ネットワーク構成（DEMO-ADR-006準拠）

```
VPC: 10.0.0.0/16
├── パブリックサブネット
│   ├── 10.0.1.0/24 (AZ-a) — ALB
│   └── 10.0.2.0/24 (AZ-c) — ALB
├── プライベートサブネット
│   ├── 10.0.10.0/24 (AZ-a) — ECS Fargate, RDS
│   └── 10.0.20.0/24 (AZ-c) — （RDSサブネットグループ用）
└── NAT Gateway: 1台（AZ-a）
```

---

## 本番設計（D3）のコンテナ図との比較

```mermaid
graph LR
    subgraph "本番（D3）: 12コンテナ"
        D3_SPA1["従業員向けSPA<br/>React/Next.js"]
        D3_SPA2["団体事務担当SPA<br/>React/Next.js"]
        D3_SPA3["社内向けSPA<br/>React/Next.js"]
        D3_GW["API Gateway<br/>Kong/AWS API GW"]
        D3_API["バックエンドAPI<br/>モジュラーモノリス"]
        D3_MQ["メッセージキュー<br/>SQS/RabbitMQ"]
        D3_WORKER["非同期ワーカー群<br/>6種類"]
        D3_PG["PostgreSQL"]
        D3_S3["S3<br/>隔離+正式バケット"]
        D3_REDIS["Redis<br/>セッション+キャッシュ"]
    end

    subgraph "デモ（D4）: 4コンテナ"
        D4_SPA["Vue.js SPA<br/>統合SPA"]
        D4_API["Spring Boot モノリス<br/>API+非同期処理+モック"]
        D4_PG["RDS PostgreSQL 17"]
        D4_FS["ファイルストレージ"]
    end

    D3_SPA1 -.->|統合| D4_SPA
    D3_SPA2 -.->|統合| D4_SPA
    D3_SPA3 -.->|統合| D4_SPA
    D3_GW -.->|内蔵| D4_API
    D3_API -.->|簡略化| D4_API
    D3_MQ -.->|内蔵| D4_API
    D3_WORKER -.->|内蔵| D4_API
    D3_PG -.->|同一DB| D4_PG
    D3_S3 -.->|簡略化| D4_FS
    D3_REDIS -.->|削除| D4_API

    style D4_SPA fill:#4CAF50,color:#fff
    style D4_API fill:#2196F3,color:#fff
    style D4_PG fill:#FF9800,color:#fff
    style D4_FS fill:#9C27B0,color:#fff
```

**削減効果**: 本番12コンテナ → デモ4コンテナ。運用コスト・構築工数を大幅に削減しつつ、UC-01〜UC-15の全業務フローをカバー。
