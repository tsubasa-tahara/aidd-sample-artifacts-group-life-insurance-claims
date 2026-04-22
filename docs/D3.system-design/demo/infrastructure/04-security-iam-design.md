---
id: demo-infrastructure-security-iam-design
title: "セキュリティ・IAM 設計書（デモ用）"
sidebar_label: "04. セキュリティ・IAM 設計"
---

> **注記:** 本ドキュメントはデモ展示用の簡易設計。本番設計は `D2.system-requirements/security-architecture-blueprint.md` の ADR-SEC-001〜009 を参照。

# セキュリティ・IAM 設計書（デモ用）

IAM ロールとポリシー、Secrets Manager、暗号化方針、監査ログの扱いを記述する。ネットワーク制御（SG）は `./01-network-design.md`、CI/CD 用 IAM ロールは `./05-cicd-design.md` を参照。

---

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| インフラ設計 総括 | `./00-overview.md` |
| ネットワーク設計書（SG） | `./01-network-design.md` |
| コンピュート設計書 | `./02-compute-design.md` |
| CI/CD 設計書 | `./05-cicd-design.md` |
| DEMO-ADR-006: AWS 最小構成 | `../adr/demo-adr-006-aws-minimal-infrastructure.md` |
| DEMO-ADR-009: 認証簡略化 | `../adr/demo-adr-009-simplified-auth.md` |
| セキュリティ ブループリント（本番） | `../../../D2.system-requirements/security-architecture-blueprint.md` |

## 参照非機能要件（IPA 非機能要求グレード対応）

| IPA 大項目 | 該当 NFR | 本書での扱い |
|---|---|---|
| E.2 セキュリティ - データ暗号化 | NFR 4.2 データ暗号化 | 保管時暗号化（S3 SSE、RDS、Secrets Manager） |
| E.3 セキュリティ - 認証・認可 | NFR 4.3 認証・認可 | サービスロール、最小権限 IAM |
| E.5 セキュリティ - セッション管理 | NFR 4.4 セッション管理 | アプリ層（本書スコープ外、DEMO-ADR-009） |
| E.7 セキュリティ - ネットワークセキュリティ | NFR 4.7 | → 01-network-design.md |
| C.2 運用 - ログ管理 | NFR 6.2 ログ管理 | CloudWatch Logs（アプリログのみ） |

## 担当 Terraform モジュール

| 対象 | モジュール | 主なリソース |
|---|---|---|
| ECS 関連 IAM ロール | `infra/modules/ecs/` | `aws_iam_role` (execution / task)、`aws_iam_role_policy`、`aws_iam_role_policy_attachment` |
| EventBridge / Lambda IAM ロール | `infra/modules/scheduler/` | `aws_iam_role` (eventbridge_scheduler / lambda_scheduler) |
| CI/CD 用 IAM ロール | `infra/modules/cicd/`（orphan） | `aws_iam_openid_connect_provider`、`aws_iam_role`（→ 06） |
| Secrets Manager シークレット | `infra/modules/rds/`（`manage_master_user_password = true`） | RDS が自動生成 |

---

## IAM ロール一覧

| ロール名 | アタッチ先 | 用途 |
|---|---|---|
| `sample-demo-role-ecs-execution` | ECS タスク実行ロール | ECR からのイメージ取得、CloudWatch Logs への書き込み、Secrets Manager からの取得 |
| `sample-demo-role-ecs-task` | ECS タスクロール | アプリが使用する AWS リソースへのアクセス（S3 書類バケット） |
| `sample-demo-role-eventbridge-scheduler` | EventBridge Scheduler | ECS サービスの desired_count 更新、RDS の Start/Stop |
| `sample-demo-role-lambda-scheduler` | Lambda `rds-auto-stop` | RDS の自動再停止、SNS 通知、CloudWatch Logs 書き込み |
| `sample-demo-role-github-actions` | GitHub Actions OIDC | ECR push、ECS Deploy、S3 sync、CloudFront invalidation（→ 06） |

Trust policy（引受元）の一覧。

| ロール | Principal（Service / Federated） |
|---|---|
| `role-ecs-execution` | `ecs-tasks.amazonaws.com` |
| `role-ecs-task` | `ecs-tasks.amazonaws.com` |
| `role-eventbridge-scheduler` | `scheduler.amazonaws.com` |
| `role-lambda-scheduler` | `lambda.amazonaws.com` |
| `role-github-actions` | `token.actions.githubusercontent.com`（Federated、`sub` 条件で `repo:${org/repo}:*` 限定） |

---

## ECS タスク実行ロール（Execution Role）

AWS 管理ポリシー `AmazonECSTaskExecutionRolePolicy` をアタッチし、Secrets Manager 参照をカスタムポリシーで追加。

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "<RDS マスターユーザーシークレット ARN>"
    }
  ]
}
```

- ECR 認証、CloudWatch Logs 書き込みはマネージドポリシー側で網羅。
- Secrets Manager はリソース ARN を RDS シークレットに限定。

---

## ECS タスクロール（Task Role）

アプリケーションが参照する AWS リソースへの権限。デモでは S3 書類バケットのみ。

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::sample-demo-s3-documents/*"
    },
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::sample-demo-s3-documents"
    }
  ]
}
```

---

## EventBridge Scheduler ロール

ECS サービスと RDS の停止・起動を実行する。

| アクション | リソース |
|---|---|
| `ecs:UpdateService` | `arn:aws:ecs:ap-northeast-1:<account>:service/sample-demo-ecs/sample-demo-ecs-api` |
| `rds:StartDBInstance`, `rds:StopDBInstance` | `<RDS インスタンス ARN>` |

---

## Lambda `rds-auto-stop` ロール

RDS の 7 日自動起動イベントを受けて再停止する。

| アクション | リソース |
|---|---|
| `rds:StopDBInstance`, `rds:DescribeDBInstances`, `rds:ListTagsForResource` | `<RDS インスタンス ARN>` |
| `sns:Publish` | `arn:aws:sns:ap-northeast-1:<account>:sample-demo-scheduler-notifications` |
| `logs:CreateLogGroup`, `logs:CreateLogStream`, `logs:PutLogEvents` | `arn:aws:logs:ap-northeast-1:<account>:*` |

---

## GitHub Actions OIDC ロール

権限と設計は `./05-cicd-design.md` を参照。概要のみ記載。

| Policy | 付与アクション |
|---|---|
| `policy-gha-ecr-push` | ECR Auth + Push（`ecr:GetAuthorizationToken`、`ecr:PutImage` 等） |
| `policy-gha-ecs-deploy` | ECS Service Update、Task Definition Register/Describe、`iam:PassRole`（execution / task ロールに限定） |
| `policy-gha-s3-frontend` | S3 `PutObject` / `GetObject` / `DeleteObject` / `ListBucket`（frontend バケットに限定） |
| `policy-gha-cf-invalidation` | `cloudfront:CreateInvalidation`（該当 Distribution ARN に限定） |

Trust policy の `sub` 条件で `repo:${org/repo}:*` に制限する。デモでは全ブランチから利用可能。本番ではブランチまたは environment 単位に絞る。

---

## Secrets Manager

| シークレット | 管理方式 | 用途 |
|---|---|---|
| RDS マスターユーザー | RDS の `manage_master_user_password = true` により自動生成・自動ローテーション | ECS タスク実行ロールから `GetSecretValue`、タスク定義の `secrets` で `DATABASE_URL` を注入 |

- カスタムシークレットは現状なし。
- AWS 管理 KMS キー（`aws/secretsmanager`）で暗号化。CMK 化は本番で検討。

---

## 暗号化方針

| 対象 | 方式 | 鍵 |
|---|---|---|
| RDS 保管時 | 有効 | AWS 管理キー `aws/rds` |
| S3 frontend / documents | SSE-S3（AES256） | S3 管理鍵 |
| Secrets Manager | 有効 | AWS 管理キー `aws/secretsmanager` |
| CloudWatch Logs | デフォルト（AWS 管理） | — |
| 転送時（CloudFront） | HTTPS（ACM デフォルト証明書） | — |
| 転送時（ALB〜ECS） | HTTP（§既知の不整合 D3） | — |
| 転送時（ECS〜RDS） | 任意（未強制） | — |

本番では CMK 化、`require_secure_transport = ON`、ALB〜ECS 区間 HTTPS 化を検討。

---

## 監査ログ・セキュリティサービス

| サービス | デモでの採否 | 理由 |
|---|---|---|
| CloudTrail | 未有効化（リージョン既定のまま） | デモ用途。運用アクセスがほぼないためコスト優先 |
| AWS Config | 不採用 | 同上 |
| GuardDuty | 不採用 | 同上 |
| Security Hub | 不採用 | 同上 |
| IAM Access Analyzer | 不採用 | 同上 |
| VPC Flow Logs | 不採用 | デモでは外部通信が限定的 |

本番では ADR-SEC-005（監査ログ・証跡管理）に従い、CloudTrail / Config / GuardDuty / Security Hub を全リージョンで有効化し、ログを別アカウントの S3 に集約する想定。

---

## 本番構成との差分

| 項目 | デモ | 本番（D2） |
|---|---|---|
| IAM ロール粒度 | サービスロール 5 種 | + アプリケーション別ロール、人間用ロール（SSO 前提） |
| 権限境界 | 未設定 | Permission Boundary で開発者ロールを制限 |
| SSO 連携 | なし（ルート直操作想定なし） | IAM Identity Center + IdP 連携 |
| 暗号化 | AWS 管理キー | 顧客管理キー（CMK）＋ 鍵ローテーション管理 |
| 監査サービス | 全無効 | CloudTrail / Config / GuardDuty / Security Hub 全有効 |
| VPC Flow Logs | なし | 全 VPC で有効、S3 に集約 |
| データ保護 | 保管時暗号化のみ | + アプリ層暗号化（AES-256-GCM）、PII マスキング |

---

## AWS Well-Architected セルフレビュー

| 柱 | 現状 | 主な課題 |
|---|---|---|
| 運用上の優秀性 | △ | CloudTrail 未有効化のため操作履歴が残らない |
| セキュリティ | △ | 最小権限は IAM ロール単位で実現。監査サービス未導入がデモ限定の制約 |
| 信頼性 | ○ | Secrets Manager のマネージドローテーション採用 |
| パフォーマンス効率 | ○ | サービスロールで直接 API 呼び出し、追加レイテンシなし |
| コスト最適化 | ◎ | 監査サービス未導入で固定費削減 |
| 持続可能性 | — | 本柱の対象外 |

---

## 既知の不整合（TODO）

| ID | 概要 | 現在の実装 | 設計書側の記述 | 対応方針 |
|---|---|---|---|---|
| D7 | GitHub Actions OIDC ロール | `infra/modules/cicd/` に実装済、ただし `env/demo/main.tf` から未参照 | 元 infra-design では言及なし | 本書および `05-cicd-design.md` で「モジュールは存在するが env/demo から未参照」と明記。結合は別 PR |
| — | CloudTrail / Config / GuardDuty の扱い | 全て未有効化 | 元 infra-design では言及なし | 本書で「意図的に未採用」と明記（本 PR で解消） |
| — | Secrets Manager CMK 化 | AWS 管理キー使用 | 元 infra-design では言及なし | 本書で「AWS 管理キー、本番で CMK 検討」と明記（本 PR で解消） |
