---
id: demo-infrastructure-cicd-design
title: "CI/CD 設計書（デモ用）"
sidebar_label: "05. CI/CD 設計"
---

> **注記:** 本ドキュメントはデモ展示用の簡易設計。本番の CI/CD 設計は `D2.system-requirements/devops-architecture-blueprint.md` の ADR-DEV-001（CI/CD パイプライン）および ADR-DEV-005（デプロイ戦略）を参照。監視・障害対応・ログ管理など実運用フェーズの設計は D6.システム運用レーンで扱う。

# CI/CD 設計書（デモ用）

GitHub Actions による継続的デプロイのパイプライン、デプロイ戦略、ブランチ戦略、ロールバック手順、関連 IAM、デプロイ運用自動化（EventBridge Scheduler、RDS 自動再停止 Lambda、手動運用スクリプト）を記述する。

---

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| インフラ設計 総括 | `./00-overview.md` |
| コンピュート設計書 | `./02-compute-design.md` |
| データベース設計書 | `./03-database-design.md` |
| セキュリティ・IAM 設計書 | `./04-security-iam-design.md` |
| DEMO-ADR-006: AWS 最小構成 | `../adr/demo-adr-006-aws-minimal-infrastructure.md` |
| DEMO-ADR-007: コスト最適化 | `../adr/demo-adr-007-cost-optimization.md` |
| DevOps ブループリント（本番） | `../../../D2.system-requirements/devops-architecture-blueprint.md` |
| システム運用 ブループリント（本番） | `../../../D2.system-requirements/sysope-architecture-blueprint.md` |

## 参照非機能要件（IPA 非機能要求グレード対応）

| IPA 大項目 | 該当 NFR | 本書での扱い |
|---|---|---|
| C.3 運用 - デプロイ・リリース | NFR 6.3 デプロイ・リリース | GitHub Actions + ECS Rolling Update |
| A.2 可用性 - 障害復旧 | NFR 2.2 障害復旧 | ロールバック手順 |
| E.3 セキュリティ - 認証・認可 | NFR 4.3 認証・認可 | GitHub OIDC + IAM Role（最小権限） |
| E.8 セキュリティ - 脆弱性対策 | NFR 4.8 脆弱性対策 | ECR `scan_on_push` 有効、PR で `terraform validate` / `fmt` |

> 監視・ログ管理（NFR 6.1 / 6.2）など実運用フェーズの設計は D6.システム運用レーンの監視設計スロットで扱う。本書はデプロイに付随する自動化と運用補助スクリプトのみを範囲とする。

## 担当 Terraform モジュール・実装ファイル

| 対象 | 配置 | 備考 |
|---|---|---|
| GitHub OIDC Provider / IAM Role / Policy | `infra/modules/cicd/`（`main.tf`, `variables.tf`, `outputs.tf`） | env/demo から未参照（§既知の不整合 D7） |
| デプロイワークフロー | `.github/workflows/deploy.yml` | main push で実行 |
| PR チェックワークフロー | `.github/workflows/pr-check.yml` | PR で実行 |
| EventBridge Scheduler / RDS 自動再停止 Lambda / SNS | `infra/modules/scheduler/` | `aws_scheduler_schedule`×4、`aws_lambda_function`、`aws_sns_topic`、`aws_cloudwatch_event_rule`、`aws_cloudwatch_event_target` |
| 手動運用スクリプト | `infra/scripts/` | `demo-env-start.sh`、`demo-env-stop.sh`、`init-backend.sh` |

---

## パイプライン全体像

```mermaid
graph TB
    subgraph PR["PR 時 (pr-check.yml)"]
        PR1["Build Frontend<br/>(Docusaurus build)"]
        PR2["Terraform fmt / validate<br/>(infra/ 変更時)"]
    end

    subgraph Deploy["main push 時 (deploy.yml)"]
        D1["Checkout"]
        D2["AWS OIDC AssumeRole"]
        D3A["Docker build/push<br/>linux/arm64<br/>:github.sha と :latest"]
        D3B["Frontend build<br/>(Docusaurus)"]
        D4A["ECS Task Definition<br/>新 Revision 登録"]
        D4B["S3 sync (build/)<br/>cache-control 2 段"]
        D5A["ECS update-service<br/>--force-new-deployment"]
        D5B["CloudFront Invalidation"]
        D6A["wait services-stable"]
    end

    PR1 --> PR2
    D1 --> D2
    D2 --> D3A
    D2 --> D3B
    D3A --> D4A --> D5A --> D6A
    D3B --> D4B --> D5B
```

PR と main push の 2 本構成。PR 側はビルド確認と Terraform 検証のみで、デプロイは行わない。

---

## デプロイ戦略の選定

### 候補比較

| 戦略 | 概要 | 新規環境コスト | ダウンタイム | ロールバック容易性 | デモでの評価 |
|---|---|---|---|---|---|
| Rolling Update | 既存タスクを段階的に新タスクで置換。ALB がドレインを担当 | なし | 数十秒の瞬断可能性（ヘルスチェック次第で 0 にも可） | 前 Revision の Task Definition に切り戻して `update-service` | ◎ 固定 1 タスクでも運用可、追加コストゼロ |
| Blue/Green | 2 つの環境を並行稼働させて ALB を切り替え（CodeDeploy 利用） | 旧環境分の追加リソース（短期間） | ほぼゼロ | リスナー切替で即時戻し | △ デモ規模では過剰。CodeDeploy 設定・追加 TG が必要 |
| Canary | 一部トラフィックのみ新バージョンに振り向けて段階的に比率を上げる | 追加のリスナールール・重み付け TG | ほぼゼロ | 重みを 0% に戻す | × デモの同時ユーザー 1〜5 名では Canary の効果が出ない |

### デモでの採用と根拠

**Rolling Update を採用。**

- 固定 1 タスクで稼働するデモ環境では、タスク置換時に一時的に `minimumHealthyPercent`（デフォルト 100%）と `maximumPercent`（デフォルト 200%）の挙動で 1 タスク追加 → 旧 1 タスクをドレインという流れになる。ALB のヘルスチェックが通ってから旧タスクを停止するため、実質ダウンタイムは発生しない。
- Blue/Green は CodeDeploy の追加セットアップと 2 本目の Target Group が必要になり、デモ規模では投資対効果が低い。
- Canary は同時接続数が少なく、比率配分の効果検証ができない。

### 現実装との対応

`deploy.yml` は `aws ecs update-service --force-new-deployment` を用いる。これは ECS の標準 Rolling Update であり、上記判断と整合する。デプロイ完了は `aws ecs wait services-stable` で検出する。

### 本番移行時の方針

本番では ADR-DEV-005 に従い、Blue/Green（CodeDeploy）を採用する想定。タスク数が増える本番では停止タスクの影響が大きくなり、Blue/Green の即時ロールバック性が有効になる。

---

## パイプライン構成（ワークフロー詳細）

### `deploy.yml`（main push）

対象: `main` ブランチへの push。

| ジョブ | ステップ | 使用アクション / コマンド |
|---|---|---|
| build-and-deploy-api | Checkout / Dockerfile 存在確認 / AWS OIDC ログイン / ECR Login / Buildx / Docker build/push (arm64) / Task Definition 差替え / `update-service` / `wait services-stable` | `aws-actions/configure-aws-credentials@v4`、`aws-actions/amazon-ecr-login@v2`、`docker/setup-buildx-action@v3`、`docker/build-push-action@v6` |
| build-and-deploy-frontend | Checkout / Node.js 20 / pnpm 9 / `pnpm install` / `pnpm build` / AWS OIDC ログイン / S3 sync（アセット長期キャッシュ）/ S3 sync（HTML 即時）/ CloudFront invalidation | `actions/setup-node@v4`、`pnpm/action-setup@v4`、`aws-actions/configure-aws-credentials@v4` |

#### Docker イメージタグ方針

| タグ | 用途 |
|---|---|
| `:${github.sha}` | イミュータブル参照（タスク定義に記録される実体） |
| `:latest` | 補助タグ |

#### Task Definition 更新

1. 現行サービスの `taskDefinition` ARN を `describe-services` で取得。
2. その Task Definition を JSON でダンプし、`jq` で `containerDefinitions[0].image` を `:${github.sha}` に差替え。
3. `register-task-definition` で新 Revision を登録。
4. `update-service --task-definition <new ARN> --force-new-deployment` で切替。
5. `wait services-stable` で安定確認。

#### Frontend S3 sync のキャッシュ制御

| ファイル | `Cache-Control` |
|---|---|
| アセット（JS/CSS/画像等） | `public, max-age=31536000, immutable` |
| `*.html` / `sitemap.xml` / `robots.txt` | `public, max-age=0, must-revalidate` |

CloudFront `create-invalidation` は `/*` を対象とする。

#### 必要なシークレット

| Secret 名 | 用途 |
|---|---|
| `AWS_ROLE_ARN` | GitHub Actions OIDC で引受ける IAM ロールの ARN |
| `AWS_ACCOUNT_ID` | ECR レジストリ URI の組み立てに使用 |
| `CLOUDFRONT_DISTRIBUTION_ID` | CloudFront invalidation 対象 |

### `pr-check.yml`（PR）

対象: `main` 宛ての PR。

| ジョブ | 内容 |
|---|---|
| build-frontend | Node.js 20 + pnpm 9 で `pnpm build`（Docusaurus） |
| terraform-check | `infra/` 変更検知 → `terraform fmt -check`、`terraform init -backend=false`、`terraform validate` |

`terraform fmt` は `infra/` 配下を再帰チェック。`init` は `-backend=false` でバックエンド設定を無視して検証のみ行う。

---

## ブランチ戦略

デモ規模の小さいチームを前提とし、シンプルな構成を採用する。

| ブランチ | 役割 |
|---|---|
| `main` | デプロイ対象。常にデプロイ可能な状態 |
| `feature/*` / `fix/*` / `chore/*` / `docs/*` | 作業ブランチ。PR で `main` へマージ |

- 直 push は行わず PR 経由でマージ。
- PR に対して `pr-check.yml` が自動実行される。
- マージ戦略は Squash を推奨（履歴の簡潔化）。
- 本番では GitFlow / Trunk-Based Development のいずれかを採用予定（ADR-DEV-006 想定）。

---

## 環境プロモーション

デモでは `demo` 1 環境のみ。`main` への push が即デプロイに繋がる。

| 段階 | 環境 | トリガー |
|---|---|---|
| 開発中 | ローカル（`pnpm dev`、`docker compose up`） | 各自 |
| 統合確認 | PR ビルド（デプロイなし） | PR 作成 |
| デモ環境 | AWS demo | `main` への push |

本番では dev / stg / prod / dr の 4 環境で、手動承認ゲートを経て昇格させる（ADR-DEV-002）。

---

## ロールバック手順

### API（ECS）のロールバック

```bash
# 1. 直前の安定 Task Definition Revision を確認
aws ecs describe-services \
  --cluster sample-demo-ecs \
  --services sample-demo-ecs-api \
  --query "services[0].deployments"

# 2. 対象 Revision の ARN を指定して update-service
aws ecs update-service \
  --cluster sample-demo-ecs \
  --service sample-demo-ecs-api \
  --task-definition arn:aws:ecs:ap-northeast-1:<account>:task-definition/sample-demo-ecs-api:<revision>

# 3. 安定確認
aws ecs wait services-stable \
  --cluster sample-demo-ecs \
  --services sample-demo-ecs-api
```

直近の Task Definition Revision には前バージョンのイメージ（`:<前 sha>`）が記録されているため、Revision を戻すだけで前バージョンに切り戻せる。

### Frontend（S3 + CloudFront）のロールバック

- S3 `sample-demo-s3-frontend` はバージョニング無効のため、直前の成果物は残らない。
- ロールバックは「前コミットの内容で再デプロイ」で行う（`git revert` → `main` push）。
- 書類保存バケット `sample-demo-s3-documents` はバージョニング有効のため、データ側は復元可能。

---

## 関連 IAM（GitHub Actions OIDC）

`infra/modules/cicd/` で定義。env/demo からは未参照（§既知の不整合 D7）のため、現行の `deploy.yml` は別途手動で作成した IAM ロールを参照している可能性がある。本 PR の範囲では現状記録にとどめ、結合は別 PR。

| 項目 | 設定 |
|---|---|
| OIDC Provider | `token.actions.githubusercontent.com`（`thumbprint_list = ["6938fd4d98bab03faadb97b34396831e3780aea1"]`） |
| IAM Role | `sample-demo-role-github-actions` |
| Trust 条件 | `sub = repo:${var.github_repo}:*`、`aud = sts.amazonaws.com` |

### アタッチポリシー

| ポリシー | 主な権限 | 対象リソース |
|---|---|---|
| `policy-gha-ecr-push` | `ecr:GetAuthorizationToken` 他、Push 系 | `ecr:GetAuthorizationToken` は `*`、Push 系は `ecr_repository_arn` |
| `policy-gha-ecs-deploy` | `ecs:UpdateService` / `DescribeServices` / `RegisterTaskDefinition` 等、`iam:PassRole` | ECS API は `*`、`iam:PassRole` は Execution / Task ロールに限定 |
| `policy-gha-s3-frontend` | S3 `PutObject` / `DeleteObject` / `GetObject` / `ListBucket` | frontend バケット ARN に限定 |
| `policy-gha-cf-invalidation` | `cloudfront:CreateInvalidation` | Distribution ARN に限定 |

ECS API 側の `Resource: "*"` は IAM 仕様上の制約（一部 ECS アクションはリソース指定不可）。`iam:PassRole` は対象ロールに限定して補完している。

---

## デプロイ運用自動化

デプロイ後の継続稼働を支える自動化を本節に集約する。デモ環境のコスト最適化（営業時間外の自動停止）と、AWS 仕様の RDS 7 日自動起動への対処を含む。本格的な実運用フェーズの監視設計は D6.システム運用レーンの監視設計スロットで扱う。

### 自動停止・起動（EventBridge Scheduler）

tfvars の実装値。cron 式は UTC ではなく JST を明示指定する（`schedule_expression_timezone = "Asia/Tokyo"`）。

| スケジュール名 | タイミング（JST） | cron 式 | 対象アクション |
|---|---|---|---|
| `sample-demo-schedule-start` | 平日 12:30 | `cron(30 12 ? * MON-FRI *)` | ECS サービス `desired_count = 1` |
| `sample-demo-schedule-start-rds` | 平日 12:30 | `cron(30 12 ? * MON-FRI *)` | RDS `StartDBInstance` |
| `sample-demo-schedule-stop` | 平日 18:00 | `cron(0 18 ? * MON-FRI *)` | ECS サービス `desired_count = 0` |
| `sample-demo-schedule-stop-rds` | 平日 18:00 | `cron(0 18 ? * MON-FRI *)` | RDS `StopDBInstance` |

土日は起動しない（停止状態で週末をまたぐ）。

EventBridge Scheduler の `aws-sdk` ユニバーサルターゲットを使用し、`ecs:UpdateService` および `rds:StartDBInstance` / `rds:StopDBInstance` を直接呼び出す。Lambda 経由ではない。

```mermaid
graph LR
    EBS1["Scheduler<br/>start (JST 12:30 平日)"] --> ECSUpd["ecs:UpdateService<br/>desired_count=1"]
    EBS2["Scheduler<br/>start-rds (JST 12:30 平日)"] --> RDSStart["rds:StartDBInstance"]
    EBS3["Scheduler<br/>stop (JST 18:00 平日)"] --> ECSUpd2["ecs:UpdateService<br/>desired_count=0"]
    EBS4["Scheduler<br/>stop-rds (JST 18:00 平日)"] --> RDSStop["rds:StopDBInstance"]
```

### RDS 7 日自動起動対策（Lambda）

RDS は停止から 7 日経過すると AWS の仕様で自動起動する。デモ環境では常時停止を維持したいため、起動イベントを EventBridge Rule で捕捉し、Lambda から再停止を呼び出す。

#### EventBridge Rule

| 項目 | 設定 |
|---|---|
| ルール名 | `sample-demo-rule-rds-started` |
| イベントパターン | `source=["aws.rds"]`、`detail-type=["RDS DB Instance Event"]`、`detail.EventCategories=["notification"]`、`detail.Message=["DB instance started"]` |
| ターゲット | Lambda `sample-demo-rds-auto-stop` |

#### Lambda 関数

| 項目 | 設定 |
|---|---|
| 関数名 | `sample-demo-rds-auto-stop` |
| ランタイム | Python 3.12 |
| ハンドラ | `rds_auto_stop.handler` |
| タイムアウト | 60 秒 |
| 環境変数 | `SNS_TOPIC_ARN = <sample-demo-scheduler-notifications>` |
| ソース | `infra/modules/scheduler/lambda/rds_auto_stop.py` |

#### 処理内容

1. EventBridge からの RDS 起動イベントを受信。
2. 対象 RDS インスタンスに `AutoStop=true` タグが付与されていれば再停止を呼び出す。
3. SNS トピックに通知を発行（通知先サブスクリプションは現状未設定）。

### 手動運用スクリプト

| スクリプト | 用途 | 備考 |
|---|---|---|
| `infra/scripts/demo-env-start.sh` | デモ日の手動起動。ECS タスクと RDS を起動し、ヘルスチェックが通るまで待機 | 自動再停止を避けるために `ScheduledStart` タグを付与 |
| `infra/scripts/demo-env-stop.sh` | 手動停止 | — |
| `infra/scripts/init-backend.sh` | tfstate バックエンド（S3 + DynamoDB）の初期構築 | 現状の `backend.tf` は `local` のため未実行（`./00-overview.md` IaC ステート運用節を参照） |

実行手順の詳細は DEMO-ADR-007 を参照。

---

## 本番構成との差分

| 項目 | デモ | 本番（D2） |
|---|---|---|
| 環境数 | demo 1 環境 | dev / stg / prod / dr の 4 環境 |
| デプロイ戦略 | Rolling Update | Blue/Green（CodeDeploy） |
| 承認ゲート | なし（main push で即デプロイ） | 環境別の手動承認（GitHub Environments） |
| 静的解析 | `terraform fmt` / `validate` のみ | + `tflint`、`trivy --severity CRITICAL,HIGH`（社内ガイドライン §23） |
| 脆弱性スキャン | ECR `scan_on_push` のみ | + コンテナ起動時スキャン、依存パッケージスキャン |
| デプロイ承認者 | 不要 | 本番はプロジェクトメンテナー承認 |
| 通知 | なし | Slack 通知、PagerDuty 連携 |
| ブランチ戦略 | PR → main マージで即デプロイ | GitFlow ベース |
| 自動停止・起動 | EventBridge Scheduler | なし（24/7 稼働） |
| 監視・障害対応 | D6 側で扱う | D6 側で扱う |

---

## AWS Well-Architected セルフレビュー

| 柱 | 現状 | 主な課題 |
|---|---|---|
| 運用上の優秀性 | ○ | OIDC による鍵レス運用、`wait services-stable` で確実に完了確認 |
| セキュリティ | ○ | 最小権限 IAM。OIDC の `sub` 条件がリポジトリ全体 `:*` のため、ブランチ / environment 単位への絞り込みは本番化時の課題 |
| 信頼性 | △ | Rolling Update 中の失敗時は手動ロールバック。CodeDeploy 未採用。RDS 7 日自動起動への自動再停止のみ対応 |
| パフォーマンス効率 | ○ | Buildx GHA キャッシュ活用（`cache-from: type=gha`） |
| コスト最適化 | ◎ | OIDC でシークレット管理コストゼロ、EventBridge による自動停止 |
| 持続可能性 | ○ | 不要な時間帯はリソース停止 |

---

## 既知の不整合（TODO）

| ID | 概要 | 現在の状態 | 設計書側の記述 | 対応方針 |
|---|---|---|---|---|
| D4 | EventBridge スケジュール時刻 | 平日 JST 12:30 起動 / 18:00 停止 | 元 infra-design では「JST 09:00 or 10:00 起動、21:00 or 18:00 停止」 | 本書は tfvars 実装値を正として記述（本 PR で解消） |
| D6 | NAT Gateway スケジュール制御 | Terraform に該当リソースなし | 元 infra-design の Mermaid 図では NAT GW を EventBridge で削除・作成する記述 | 本書の図からは NAT GW の自動制御を除外（本 PR で解消）。NAT GW は常時稼働、コスト試算にも計上済 |
| D7 | `infra/modules/cicd/` が env/demo から未参照 | モジュール実装済、`env/demo/main.tf` に `module "cicd"` の呼び出しなし | 元 infra-design / ADR では言及なし | 本書で現状を明記（本 PR で解消）。結合 or 退避の判断は別 PR |
| — | 静的解析（`tflint` / `trivy`） | 未導入 | 社内 Terraform ガイドライン §23 は導入を要求 | 本書で「未導入、本番化で追加」と明記（本 PR で解消）。導入は別 PR |
| — | OIDC `sub` 条件の粒度 | `repo:${org/repo}:*`（全ブランチ） | 元 infra-design / ADR では言及なし | 本書で現状記述。ブランチ / environment 単位の絞り込みは別 PR |
| — | PR ワークフロー `terraform fmt` の実行パス | `infra/env/demo` をワークディレクトリに `-recursive ../../infra/` を指定 | 元 infra-design では言及なし | 本書で挙動を明記（本 PR で解消）。必要なら別 PR でリファクタ |
| — | SNS 通知先サブスクリプション | 未設定 | 元 infra-design では言及なし | 本書で「通知先未設定」と明記（本 PR で解消）。Slack / メール連携は別 PR |
