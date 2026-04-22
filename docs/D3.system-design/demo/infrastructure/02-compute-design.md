---
id: demo-infrastructure-compute-design
title: "コンピュート設計書（デモ用）"
sidebar_label: "02. コンピュート設計"
---

> **注記:** 本ドキュメントはデモ展示用の簡易設計。本番設計は `D2.system-requirements/application-architecture-blueprint.md` および `devops-architecture-blueprint.md` を参照。

# コンピュート設計書（デモ用）

ECS Fargate（API コンテナ）、ALB、CloudFront、S3、ECR のサイジングと設定値を記述する。デプロイ戦略の選定根拠およびパイプライン詳細は `./05-cicd-design.md` を参照。

---

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| インフラ設計 総括 | `./00-overview.md` |
| ネットワーク設計書 | `./01-network-design.md` |
| CI/CD 設計書 | `./05-cicd-design.md` |
| DEMO-ADR-002: NestJS モノリス | `../adr/demo-adr-002-nestjs-monolith.md` |
| DEMO-ADR-006: AWS 最小構成 | `../adr/demo-adr-006-aws-minimal-infrastructure.md` |
| アプリケーション ブループリント（本番） | `../../../D2.system-requirements/application-architecture-blueprint.md` |

## 参照非機能要件（IPA 非機能要求グレード対応）

| IPA 大項目 | 該当 NFR | 本書での扱い |
|---|---|---|
| B.1 性能 - 応答時間 | NFR 1.1 画面応答時間 | ALB ヘルスチェック、ECS サイジング |
| B.2 性能 - スループット | NFR 1.2 スループット | 同時 5 名前提のサイジング |
| A.1 可用性 - 稼働率 | NFR 2.1 システム稼働率 | 固定 1 タスク（デモ用途で許容） |
| C.3 運用 - デプロイ・リリース | NFR 6.3 デプロイ・リリース | ALB Rolling Update（デフォルト戦略） |
| F.1 システム環境 - 利用技術 | NFR 3 拡張性 | ARM64 (Graviton) 採用 |

## 担当 Terraform モジュール

| 対象 | モジュール | 主なリソース |
|---|---|---|
| ECS / ALB / ECR / CW Logs | `infra/modules/ecs/` | `aws_ecs_cluster`, `aws_ecs_service`, `aws_ecs_task_definition`, `aws_lb`, `aws_lb_target_group`, `aws_lb_listener`, `aws_ecr_repository`, `aws_cloudwatch_log_group` |
| CloudFront / S3 / OAC | `infra/modules/frontend/` | `aws_s3_bucket`, `aws_cloudfront_distribution`, `aws_cloudfront_origin_access_control`, `aws_s3_bucket_policy` |

---

## コンピュート: ECS Fargate

### クラスター / サービス / タスク定義

| 項目 | 設定値 |
|---|---|
| クラスター名 | `sample-demo-ecs` |
| サービス名 | `sample-demo-ecs-api` |
| 起動タイプ | FARGATE |
| タスク定義ファミリ | `sample-demo-ecs-api` |
| ネットワークモード | awsvpc |
| CPU アーキテクチャ | ARM64（Graviton） |
| OS ファミリ | LINUX |
| vCPU（CPU ユニット） | 256 (= 0.25 vCPU)　※ `§既知の不整合 D2` |
| メモリ | 1024 MiB (1 GB) |
| Desired Count | 1（停止時: 0） |
| コンテナポート | 8080 |
| コンテナ名 | `api` |
| イメージ | ECR: `sample-demo-api:latest`（デプロイ時は `:${github.sha}` タグ） |
| ログドライバー | `awslogs` → `/sample/demo/ecs/api`（保持 14 日） |
| タスク実行ロール | `sample-demo-role-ecs-execution`（→ 04-security-iam-design.md） |
| タスクロール | `sample-demo-role-ecs-task`（→ 04-security-iam-design.md） |
| サブネット | プライベートサブネット A |
| セキュリティグループ | `sample-demo-sg-ecs` |
| パブリック IP 割当 | なし |

### コンテナ内ヘルスチェック

| 項目 | 設定値 |
|---|---|
| コマンド | `curl -f http://localhost:8080/api/health \|\| exit 1` |
| 間隔 | 30 秒 |
| タイムアウト | 5 秒 |
| リトライ | 3 |
| 起動猶予 | 60 秒 |

### Secrets 参照

| 環境変数 | 参照元 |
|---|---|
| `DATABASE_URL` | Secrets Manager（RDS マスターユーザー管理シークレット） |

シークレット経路の詳細は `./04-security-iam-design.md` を参照。

### Auto Scaling

| 項目 | 設定値 |
|---|---|
| Auto Scaling | **無効（固定 1 タスク）** |
| 理由 | デモ参加者 1〜5 名、同時接続負荷が小さく、コスト最適化のため |

本番では CPU・メモリ・ALB リクエスト数をメトリクスとした Target Tracking Auto Scaling を想定（ADR-DEV-003）。

---

## ロードバランサー: ALB

| 項目 | 設定値 |
|---|---|
| 名前 | `sample-demo-alb` |
| スキーム | internet-facing |
| サブネット | パブリックサブネット A, C |
| セキュリティグループ | `sample-demo-sg-alb` |
| リスナー | **HTTP:80**（HTTPS:443 は ACM 証明書発行後に追加予定。§既知の不整合 D3） |
| ターゲットグループ | `sample-demo-tg-api`（ポート 8080, プロトコル HTTP） |
| ターゲットタイプ | ip（Fargate 必須） |

### ALB ヘルスチェック

| 項目 | 設定値 |
|---|---|
| パス | `/api/health` |
| ポート | traffic-port |
| 間隔 | 30 秒 |
| タイムアウト | 5 秒 |
| 正常閾値 | 2 回 |
| 異常閾値 | 3 回 |
| マッチャー | HTTP 200 |

---

## コンテナレジストリ: ECR

| 項目 | 設定値 |
|---|---|
| リポジトリ名 | `sample-demo-api` |
| イメージタグ変更可否 | MUTABLE |
| `force_delete` | true（デモ用途。本番では false） |
| `scan_on_push` | 有効 |
| ライフサイクル | **未設定**（デモでは手動管理。本番では直近 10 版保持推奨） |

---

## CloudFront

| 項目 | 設定値 |
|---|---|
| ディストリビューション名 | `sample-demo-cf`（コメント） |
| オリジン 1 | S3 `sample-demo-s3-frontend`（OAC 経由） |
| オリジン 2 | ALB `sample-demo-alb`（`/api/*` パス、HTTP プロトコル） |
| デフォルトルートオブジェクト | `index.html` |
| デフォルトキャッシュポリシー（SPA） | CachingOptimized（マネージド） |
| API キャッシュポリシー | CachingDisabled（マネージド） |
| API オリジンリクエストポリシー | AllViewerExceptHostHeader（マネージド） |
| カスタムエラーレスポンス | 403/404 → `/index.html`（SPA ルーティング対応） |
| 価格クラス | PriceClass_200（日本含むアジアをカバーする最小構成） |
| WAF | なし（デモ用途） |
| SSL 証明書 | CloudFront デフォルト証明書（ACM 発行後にカスタムドメインへ切替予定） |
| Geo 制限 | なし |
| ビューワープロトコル | redirect-to-https |

### パスパターンルーティング

| パス | ターゲットオリジン | キャッシュ | 備考 |
|---|---|---|---|
| `/` (default) | S3 (SPA) | 長期キャッシュ | SPA 静的アセット |
| `/api/*` | ALB (API) | キャッシュなし | API リクエスト。全メソッド許可 |

---

## ストレージ: S3

### SPA 配信用バケット

| 項目 | 設定値 |
|---|---|
| バケット名 | `sample-demo-s3-frontend` |
| パブリックアクセス | 全ブロック |
| アクセス制御 | CloudFront OAC 経由のみ（バケットポリシーで `AWS:SourceArn` を CloudFront に限定） |
| バージョニング | 無効 |
| 暗号化 | SSE-S3（AES256） |
| `force_destroy` | true（デモ用途） |

### 書類保存用バケット

| 項目 | 設定値 |
|---|---|
| バケット名 | `sample-demo-s3-documents` |
| パブリックアクセス | 全ブロック |
| アクセス制御 | ECS タスクロール経由（署名付き URL） |
| バージョニング | **有効** |
| 暗号化 | SSE-S3（AES256） |
| ライフサイクル | 全オブジェクト 90 日後に削除、非現行バージョンは 30 日後に削除 |
| CORS | `PUT/GET` を許可（`allowed_origins=["*"]`。本番ではフロントエンドドメインに限定） |
| `force_destroy` | true（デモ用途） |

---

## デプロイ戦略（サマリ）

選定根拠とパイプライン詳細は `./05-cicd-design.md` に集約する。ここでは要点のみ記載する。

| 項目 | デモでの選定 | 理由 |
|---|---|---|
| デプロイ戦略 | **ECS Rolling Update（ALB 側でドレイン）** | 固定 1 タスク・ダウンタイム許容のデモ用途で最小コスト |
| デプロイトリガー | GitHub Actions (`main` push) | → 05-cicd-design.md |
| ロールバック | 直前のタスク定義 Revision に切り戻し | → 05-cicd-design.md |

---

## 本番構成との差分

| 項目 | デモ | 本番（D2） |
|---|---|---|
| コンテナ構成 | NestJS モノリス 1 コンテナ | API + ワーカー×5（個別コンテナ） |
| CPU アーキテクチャ | ARM64（Graviton） | ARM64（同一） |
| Auto Scaling | なし（固定 1 タスク） | Target Tracking + スケジュール併用 |
| デプロイ戦略 | Rolling Update | Blue/Green（CodeDeploy）を検討中 |
| ALB | 1 台（API 用） | + API Gateway |
| ECR ライフサイクル | なし | 直近 10 版保持 |
| CloudFront | WAF なし | WAF（OWASP CRS、Geo 制限、レートリミット） |

---

## AWS Well-Architected セルフレビュー

| 柱 | 現状 | 主な課題 |
|---|---|---|
| 運用上の優秀性 | △ | `:latest` タグ運用は追跡性が低い。GitHub Actions は `:${github.sha}` でイミュータブル化済 |
| セキュリティ | ○ | プライベートサブネット配置、Secrets Manager 経由で DB 認証情報注入 |
| 信頼性 | △ | 固定 1 タスク、Multi-AZ 運用なし。デモ用途で許容 |
| パフォーマンス効率 | ○ | ARM64、CloudFront キャッシュ、SSE-S3 |
| コスト最適化 | ◎ | t4g 系 ARM / Fargate 最小 / EventBridge 停止で月額最小化 |
| 持続可能性 | ○ | Graviton 採用、最小キャパシティ |

---

## 既知の不整合（TODO）

| ID | 概要 | 現在の実装（tfvars / main.tf） | 設計書の記述（元 infra-design.md） | 対応方針 |
|---|---|---|---|---|
| D2 | ECS vCPU 表記 | `ecs_cpu = 256`（= 0.25 vCPU） | 「0.5 vCPU / 1 GB」 | 本書では実装値 256（0.25 vCPU）を正とし記述。設計意図が 0.5 vCPU なら別 PR で tfvars を 512 に修正 |
| D3 | ALB リスナー | HTTP:80 のみ。HTTPS はコメントアウト | 「HTTPS:443 → ECS:8080」 | 本書ではデモ実装（HTTP:80、CloudFront で HTTPS 終端）を正として記述 |
| — | ECR ライフサイクル | 未設定 | 元 infra-design では言及なし | 本書で「未設定・本番では推奨」と明記（本 PR で解消） |
| — | S3 documents CORS `allowed_origins` | `["*"]` | 元 infra-design では「フロントエンドドメインに限定」と記載 | 本書では実装が `["*"]` である旨を明記。本番化時に限定（別 PR） |
