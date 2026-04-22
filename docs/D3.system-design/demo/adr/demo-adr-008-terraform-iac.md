---
id: demo-adr-008-terraform-iac
title: "DEMO-ADR-008: Terraform IaC構成"
sidebar_label: "DEMO-ADR-008: Terraform IaC"
---

> **注記:** 本ドキュメントはデモ展示用の簡易設計です。本番設計はD2のブループリントを参照してください。

# DEMO-ADR-008: Terraform IaC構成

## ステータス
承認済み（デモ用）

## コンテキスト

本番設計（D2: ADR-DEV-002）では、IaCによる環境パリティ（dev/stg/prod/drで同一テンプレート、パラメータのみ差異化）が求められている。IaCツールとしてTerraform / AWS CDK等が候補に挙がっている。

デモ環境では以下が求められる:

- 1コマンドで環境全体を構築・破棄できること
- 本番移行時にモジュール構成を拡張できること
- チーム内で構成を共有・レビューできること
- デモ固有のスケジュール停止（DEMO-ADR-007）もコード管理すること

## 決定

**Terraformを採用し、デモ用に最小限のモジュール構成で管理する。tfstateはS3 + DynamoDBでリモート管理する。**

## モジュール分割方針

### ディレクトリ構成

```
infra/
├── environments/
│   └── demo/
│       ├── main.tf           # モジュール呼び出し
│       ├── variables.tf      # 環境固有変数
│       ├── terraform.tfvars  # 変数値（gitignore対象外）
│       ├── outputs.tf        # 出力値
│       ├── backend.tf        # tfstate設定
│       └── provider.tf       # プロバイダ設定
├── modules/
│   ├── network/              # VPC, サブネット, NAT GW, SG
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── ecs/                  # ECS Cluster, Service, Task Definition, ALB
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── rds/                  # RDS PostgreSQL, サブネットグループ, パラメータグループ
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   ├── frontend/             # S3, CloudFront Distribution
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── outputs.tf
│   └── scheduler/            # EventBridge, Lambda (自動停止)
│       ├── main.tf
│       ├── variables.tf
│       ├── outputs.tf
│       └── lambda/
│           └── rds_auto_stop.py
└── scripts/
    ├── demo-env-start.sh
    └── demo-env-stop.sh
```

### モジュール責務

| モジュール | 管理リソース | 依存先 |
|---|---|---|
| **network** | VPC, パブリック/プライベートサブネット, Internet GW, NAT GW, ルートテーブル, セキュリティグループ | なし |
| **ecs** | ECSクラスター, タスク定義, サービス, ALB, ターゲットグループ, CloudWatch Logs | network |
| **rds** | RDSインスタンス, サブネットグループ, パラメータグループ | network |
| **frontend** | S3バケット, CloudFrontディストリビューション, OAC | なし |
| **scheduler** | EventBridgeスケジュール, Lambda関数, IAMロール, SNSトピック | ecs, rds |

### 本番との差分: モジュール構成

| モジュール | デモ | 本番（追加予定） |
|---|---|---|
| network | VPC + 2層サブネット | + WAF, API Gateway, VPNゲートウェイ |
| ecs | 1サービス（モノリス） | + 複数サービス（API + ワーカー5種）、オートスケーリング |
| rds | Single-AZ | + Multi-AZ, リードレプリカ, DRレプリカ |
| frontend | S3 + CloudFront | + WAF連携 |
| scheduler | EventBridge停止/起動 | 削除（本番では不要） |
| — | — | + elasticache (Redis) |
| — | — | + sqs (メッセージキュー) |
| — | — | + monitoring (CloudWatch, アラート) |
| — | — | + security (KMS, Secrets Manager, ACM) |
| — | — | + dr (DRリージョン構成) |

## tfstate管理

### リモートバックエンド構成

```hcl
# backend.tf
terraform {
  backend "s3" {
    bucket         = "sample-demo-tfstate"
    key            = "demo/terraform.tfstate"
    region         = "ap-northeast-1"
    dynamodb_table = "sample-demo-tfstate-lock"
    encrypt        = true
  }
}
```

| 項目 | 設定 | 理由 |
|---|---|---|
| S3バケット | `sample-demo-tfstate` | tfstate保存。バージョニング有効 |
| DynamoDB | `sample-demo-tfstate-lock` | ステートロック（同時実行防止） |
| 暗号化 | SSE-S3 | tfstateにDBパスワード等が含まれるため |
| リージョン | ap-northeast-1 | リソースと同リージョン |

> **本番との差分:** 本番では環境ごとにtfstateファイルを分離し（`prod/terraform.tfstate`, `stg/terraform.tfstate` 等）、AWSアカウント自体を分離する（マルチアカウント戦略）。デモでは単一アカウント・単一stateファイルで十分。

### tfstateバックエンドの初期構築

tfstateバックエンド自体はTerraformで管理できない（鶏と卵問題）ため、以下のスクリプトで初期作成する。

```bash
# scripts/init-backend.sh
#!/bin/bash
set -euo pipefail

REGION="ap-northeast-1"
BUCKET="sample-demo-tfstate"
TABLE="sample-demo-tfstate-lock"

# S3バケット作成
aws s3api create-bucket \
  --bucket $BUCKET \
  --region $REGION \
  --create-bucket-configuration LocationConstraint=$REGION

aws s3api put-bucket-versioning \
  --bucket $BUCKET \
  --versioning-configuration Status=Enabled

# DynamoDBテーブル作成
aws dynamodb create-table \
  --table-name $TABLE \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION
```

## 命名規則

### リソース命名

```
{project}-{env}-{resource}-{qualifier}
```

| セグメント | 値 | 例 |
|---|---|---|
| project | `sample` | — |
| env | `demo` | 本番では `prod`, `stg`, `dev` |
| resource | リソース種別 | `vpc`, `ecs`, `rds`, `alb`, `sg`, `s3`, `cf` |
| qualifier | 修飾子（任意） | `api`, `public`, `private`, `postgres` |

### 命名例

| リソース | 名前 |
|---|---|
| VPC | `sample-demo-vpc` |
| パブリックサブネット | `sample-demo-subnet-public-a`, `sample-demo-subnet-public-c` |
| プライベートサブネット | `sample-demo-subnet-private-a`, `sample-demo-subnet-private-c` |
| ECSクラスター | `sample-demo-ecs` |
| ECSサービス | `sample-demo-ecs-api` |
| ALB | `sample-demo-alb` |
| RDS | `sample-demo-rds-postgres` |
| S3（フロントエンド） | `sample-demo-s3-frontend` |
| S3（tfstate） | `sample-demo-tfstate` |
| CloudFront | `sample-demo-cf` |
| セキュリティグループ | `sample-demo-sg-alb`, `sample-demo-sg-ecs`, `sample-demo-sg-rds` |
| IAMロール | `sample-demo-role-ecs-task`, `sample-demo-role-lambda-scheduler` |
| CloudWatch Logsグループ | `/sample/demo/ecs/api` |

### Terraformリソース命名（HCL内）

```hcl
# ローカル名はスネークケース、意味が明確な短い名前
resource "aws_vpc" "main" { ... }
resource "aws_subnet" "public_a" { ... }
resource "aws_ecs_cluster" "main" { ... }
resource "aws_db_instance" "postgres" { ... }
```

### タグ規則

全リソースに以下のタグを付与する:

| タグキー | 値 | 用途 |
|---|---|---|
| `Project` | `sample` | コスト配分 |
| `Environment` | `demo` | 環境識別 |
| `ManagedBy` | `terraform` | IaC管理であることの明示 |
| `AutoStop` | `true` / `false` | スケジュール停止対象の判定（DEMO-ADR-007） |

```hcl
# modules共通: default_tags
provider "aws" {
  region = "ap-northeast-1"

  default_tags {
    tags = {
      Project     = "sample"
      Environment = "demo"
      ManagedBy   = "terraform"
    }
  }
}
```

## デモ環境のデプロイフロー

```
1. tfstateバックエンド初期化（初回のみ）
   $ ./scripts/init-backend.sh

2. Terraform初期化
   $ cd infra/environments/demo
   $ terraform init

3. 環境構築
   $ terraform plan
   $ terraform apply

4. フロントエンドデプロイ（ビルド成果物をS3にアップ）
   $ aws s3 sync ./dist s3://sample-demo-s3-frontend --delete
   $ aws cloudfront create-invalidation --distribution-id $CF_ID --paths "/*"

5. バックエンドデプロイ（ECRにイメージプッシュ → ECSサービス更新）
   $ docker build -t sample-demo-api .
   $ docker tag sample-demo-api:latest $ECR_URI:latest
   $ docker push $ECR_URI:latest
   $ aws ecs update-service --cluster sample-demo-ecs --service sample-demo-ecs-api --force-new-deployment

6. 環境破棄（不要になったら）
   $ terraform destroy
```

> **本番との差分:** 本番ではCI/CDパイプライン（ADR-DEV-001）経由でデプロイし、手動の `terraform apply` は行わない。GitOps（ADR-DEV-002）により、インフラ変更はPR経由でレビュー・承認後に適用する。

## 根拠

- **Terraform選定**: HCLの宣言的記法により、インフラ構成が読みやすい。AWSに限定されないマルチクラウド対応も将来の選択肢として残る。CDKはプログラマブルで柔軟だが、デモ用途ではシンプルさを優先
- **モジュール分割**: 5モジュール（network, ecs, rds, frontend, scheduler）はデモの最小構成。本番移行時にモジュールを追加するだけで拡張可能
- **リモートstate**: ローカルstateだと複数人での作業やCI/CDでの利用が困難。S3 + DynamoDBはAWS標準のベストプラクティス

## 影響

- **学習コスト**: Terraform未経験のメンバーにはHCL記法の習得が必要
- **state管理**: tfstateファイルの破損・紛失はインフラ管理の喪失に直結するため、S3バージョニングを必ず有効にする
- **シークレット**: RDSパスワード等のシークレットはtfstateに平文で保存される。tfstateバケットのアクセス制御を厳密にすること

## 本番移行時の考慮事項

| 項目 | デモ → 本番での変更 |
|---|---|
| ディレクトリ構成 | `environments/demo/` に加えて `environments/dev/`, `environments/stg/`, `environments/prod/` を追加。同一modules/を参照 |
| モジュール追加 | elasticache, sqs, monitoring, security, drモジュールを追加 |
| schedulerモジュール | 削除（本番では不要） |
| tfstate | 環境ごとにstateファイルを分離。AWSアカウントも分離（マルチアカウント） |
| シークレット管理 | terraform.tfvarsでの直接指定 → AWS Secrets Manager + data source参照に変更（ADR-DEV-002） |
| CI/CD連携 | 手動apply → GitHub Actions等でplan/applyを自動化。PRベースのGitOps |
| stateロック | DynamoDB（現状同一） → 環境ごとに別テーブル |
| プロバイダバージョン | `.terraform.lock.hcl` で固定。本番ではバージョンアップにPRレビュー必須 |
