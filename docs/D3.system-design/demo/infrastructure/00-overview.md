---
id: demo-infrastructure-overview
title: "インフラ設計 総括（デモ用）"
sidebar_label: "00. 総括（論理構成図）"
---

> **注記:** 本ドキュメントはデモ展示用の簡易設計。本番設計は D2 のブループリント（`devops-architecture-blueprint.md`、`security-architecture-blueprint.md`、`sysope-architecture-blueprint.md`）を参照。

# インフラ設計 総括（デモ用）

デモ環境のインフラ設計を領域別設計書に分割した構成の総括。全体構成図、各設計書へのリンク、本番設計との差分を収録する。

---

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| DevOps ブループリント（本番） | `D2.system-requirements/devops-architecture-blueprint.md` |
| セキュリティ ブループリント（本番） | `D2.system-requirements/security-architecture-blueprint.md` |
| システム運用 ブループリント（本番） | `D2.system-requirements/sysope-architecture-blueprint.md` |
| 非機能要件定義書 | `D2.system-requirements/nonfunctional-requirement.md` |
| C4 モデル L2（本番） | `D3.system-design/c4model-level2.md` |
| C4 モデル L2（デモ） | `D3.system-design/demo/c4model-level2.md` |
| DEMO-ADR-006: AWS 最小構成 | `D3.system-design/demo/adr/demo-adr-006-aws-minimal-infrastructure.md` |
| DEMO-ADR-007: コスト最適化 | `D3.system-design/demo/adr/demo-adr-007-cost-optimization.md` |
| DEMO-ADR-008: Terraform IaC | `D3.system-design/demo/adr/demo-adr-008-terraform-iac.md` |

## 参照非機能要件（IPA 非機能要求グレード対応カテゴリ）

| IPA 大項目 | 本書での参照範囲 | 詳細記載先 |
|---|---|---|
| A. 可用性 | デモ SLA（営業時間帯のみ）、Single-AZ 構成の許容 | 02, 03 |
| B. 性能・拡張性 | 同時接続 5 名、固定 1 タスク（Auto Scaling 無し） | 02 |
| C. 運用・保守性 | デプロイ、自動停止・起動（CI/CD 側）、監視は D6 側で扱う | 05（CI/CD）、D6 |
| D. 移行性 | 本番移行時の ECS/Terraform 再利用性 | 00, 02 |
| E. セキュリティ | 最小権限 IAM、Secrets Manager、CloudFront OAC | 04 |
| F. システム環境・エコロジー | ARM64 (Graviton) 採用、ap-northeast-1 単一リージョン | 02 |

## 担当 Terraform モジュール

| 領域 | モジュール | 本書での記載深度 |
|---|---|---|
| 総括 | `infra/env/demo/*` | ルートモジュール呼び出し全体像、コスト概要、IaC ステート運用 |
| ネットワーク | `infra/modules/network/` | → 01-network-design.md |
| コンピュート | `infra/modules/ecs/`, `infra/modules/frontend/` | → 02-compute-design.md |
| データベース | `infra/modules/rds/` | → 03-database-design.md |
| セキュリティ・IAM | `infra/modules/ecs/`（IAM 部分）, `infra/modules/scheduler/`（IAM 部分） | → 04-security-iam-design.md |
| CI/CD・デプロイ運用自動化 | `infra/modules/cicd/`, `infra/modules/scheduler/`, `.github/workflows/`, `infra/scripts/` | → 05-cicd-design.md |

---

## 設計書構成（領域別設計書）

日本の SIer 慣行に沿った領域別設計書を主軸とする。補助として IPA 非機能要求グレードで要件側とトレースし、AWS Well-Architected Framework 6 本柱をレビュー観点に用いる。

| # | ドキュメント | 主な対象 |
|---|---|---|
| 00 | 本書（総括） | 全体像、本番差分、設計書間の関係、コスト概要、IaC ステート運用 |
| 01 | ネットワーク設計書 | VPC / Subnet / IGW / NAT / Route Table / SG |
| 02 | コンピュート設計書 | ECS Fargate / ALB / CloudFront / S3 / ECR |
| 03 | データベース設計書 | RDS MySQL / Parameter Group / Subnet Group |
| 04 | セキュリティ・IAM 設計書 | IAM Role/Policy / Secrets Manager / 暗号化 |
| 05 | CI/CD 設計書 | デプロイ戦略 / GitHub Actions / OIDC / ブランチ戦略 / デプロイ運用自動化（EventBridge Scheduler、RDS 自動再停止 Lambda、手動運用スクリプト） |

> 監視・ログ管理・障害対応手順など実運用フェーズの設計は、D3 ではなく D6.システム運用レーンの監視設計・運用手順書・ログ一覧・システム障害復旧手順書スロットで扱う。D3 インフラ領域とは役割を分離する。

分割の採用根拠は `adr/demo-adr-010-classification-standard.md` を参照（別 PR で追加予定）。

---

## 全体構成図

```mermaid
graph TB
    subgraph Internet["インターネット"]
        User["ユーザー<br/>(デモ参加者 1〜5名)"]
    end

    subgraph AWS["AWS ap-northeast-1 (東京リージョン)"]

        subgraph CF["CloudFront"]
            CFDist["CloudFront Distribution<br/>sample-demo-cf<br/>OAC経由でS3アクセス"]
        end

        subgraph S3Zone["S3"]
            S3Front["S3: sample-demo-s3-frontend<br/>Vue SPA 配信用<br/>パブリックアクセス無効"]
            S3Docs["S3: sample-demo-s3-documents<br/>書類アップロード用<br/>署名付きURL経由"]
        end

        subgraph VPCBlock["VPC: sample-demo-vpc (10.0.0.0/16)"]

            subgraph PublicSubnets["パブリックサブネット"]
                subgraph PubA["AZ-a: 10.0.1.0/24"]
                    ALB["ALB: sample-demo-alb<br/>HTTP:80 → ECS:8080<br/>※HTTPS は未構成（§既知の不整合 D3）"]
                    NATGW["NAT Gateway (1台のみ)"]
                end
                subgraph PubC["AZ-c: 10.0.2.0/24"]
                    ALB2["(ALB ノード)"]
                end
            end

            subgraph PrivateSubnets["プライベートサブネット"]
                subgraph PriA["AZ-a: 10.0.10.0/24"]
                    ECS["ECS Fargate<br/>sample-demo-ecs-api<br/>NestJS モノリス"]
                    RDS["RDS MySQL 8.0<br/>sample-demo-rds-mysql<br/>Single-AZ / 20GB gp3"]
                end
                subgraph PriC["AZ-c: 10.0.20.0/24"]
                    RDSSub["(DB サブネットグループ用<br/>RDS配置なし)"]
                end
            end
        end

        subgraph Scheduler["コスト最適化"]
            EB["EventBridge Scheduler<br/>自動停止/起動"]
            Lambda["Lambda: demo-rds-auto-stop<br/>RDS 7日自動起動対策"]
        end

        subgraph Support["管理サービス"]
            ECR["ECR"]
            CWLogs["CloudWatch Logs"]
            SM["Secrets Manager"]
        end

        subgraph CICD["CI/CD"]
            GHA["GitHub Actions<br/>OIDC Federation"]
        end
    end

    User -->|HTTPS| CFDist
    CFDist -->|OAC| S3Front
    CFDist -->|/api/*| ALB
    ALB --> ECS
    ECS --> RDS
    ECS -->|署名付きURL発行| S3Docs
    ECS -->|ログ出力| CWLogs
    ECS -->|イメージ取得| ECR
    ECS -->|DB認証情報取得| SM
    NATGW -.->|外部通信| Internet
    EB -->|停止/起動| ECS
    EB -->|停止/起動| RDS
    Lambda -->|自動再停止| RDS
    GHA -.->|OIDC AssumeRole| ECR
    GHA -.->|OIDC AssumeRole| ECS
    GHA -.->|OIDC AssumeRole| S3Front
```

詳細は各領域別設計書（01〜05）を参照。

---

## Terraform ルートモジュール構成

```mermaid
graph TB
    ENV["infra/env/demo/<br/>backend.tf, main.tf, locals.tf,<br/>providers.tf, terraform.tf, terraform.tfvars, variables.tf"]

    NET["modules/network/"]
    ECS3["modules/ecs/"]
    RDS3["modules/rds/"]
    FE["modules/frontend/"]
    SCHED["modules/scheduler/"]
    CICD["modules/cicd/<br/>※env/demo から未参照<br/>（§既知の不整合 D7）"]

    ENV --> NET
    ENV --> ECS3
    ENV --> RDS3
    ENV --> FE
    ENV --> SCHED
    ENV -.-> CICD

    ECS3 -->|VPC, SG, サブネット| NET
    RDS3 -->|SG, サブネット| NET
    SCHED -->|ECSサービスARN| ECS3
    SCHED -->|RDSインスタンスID| RDS3
```

| モジュール | 主な管理リソース | 依存先 |
|---|---|---|
| network | VPC, サブネット×4, IGW, NAT GW×1, ルートテーブル, SG×3 | なし |
| ecs | ECS Cluster/Service/TaskDef, ALB, TG, Listener, ECR, IAM Role×2, CW Logs | network |
| rds | RDS Instance, Subnet Group, Parameter Group, Secrets Manager | network |
| frontend | S3×2 (frontend/documents), CloudFront, OAC, Bucket Policy | ecs (ALB DNS) |
| scheduler | EventBridge Scheduler×4, Lambda, SNS, IAM Role×2, EB Rule | ecs, rds |
| cicd | GitHub OIDC Provider, IAM Role, Policy×4 | ecs, frontend（参照のみ） |

---

## コスト概要

DEMO-ADR-007 の要約。前提は ap-northeast-1、ECS 最小構成、RDS 最小インスタンス、S3 数 GB、CloudFront PriceClass_200、NAT Gateway 1 台。詳細試算と自動停止スケジュールは `./05-cicd-design.md` を参照。

| パターン | 稼働時間 | 月額目安 | 用途 |
|---|---|---|---|
| 24/7 稼働 | 常時 | ~$61 | 開発期間中の常時利用 |
| 夜間停止 | 平日 12h/日 | ~$32 | 開発＋日中デモ併用 |
| デモ日のみ | 週 2 日 × 8h | ~$12 | デモ展示のみ |

NAT Gateway が固定費（約 $32/月）の大半を占める。

---

## IaC ステート運用

Terraform ステート管理の方針。自動停止・起動や RDS 自動再停止などのデプロイ運用自動化は `./05-cicd-design.md` で扱う。

### 現状

| 項目 | 設定 |
|---|---|
| `backend.tf` | `backend "local" {}` |
| ステートファイル | 各作業者のローカル `infra/env/demo/terraform.tfstate` |

### DEMO-ADR-008 の想定

| 項目 | 設定 |
|---|---|
| S3 バケット | `sample-demo-tfstate`（バージョニング有効、SSE-S3） |
| DynamoDB テーブル | `sample-demo-tfstate-lock`（ステートロック） |
| 暗号化 | `encrypt = true` |

`infra/scripts/init-backend.sh` で S3 と DynamoDB を初期構築し、`backend.tf` を S3 に切り替える想定（現状未実行）。

### Terraform バージョン

| 項目 | 現状 | 社内ガイドライン |
|---|---|---|
| `required_version` | `>= 1.8.0` | 完全一致（例: `= 1.11.4`） |
| AWS Provider | `5.82.2`（完全一致） | 完全一致 |

詳細は末尾「§既知の不整合」（D5 / D8）を参照。

---

## 本番構成との差分サマリ

| 項目 | デモ構成 | 本番設計（D2） | 差分の根拠 |
|---|---|---|---|
| VPC | 2層（Public/Private） | 4 ゾーン分離（DMZ/App/Data/外部連携） | DEMO-ADR-006 |
| NAT Gateway | 1 台（AZ-a） | AZ ごとに冗長化 | DEMO-ADR-006 |
| WAF | なし | CloudFront + ALB に WAF 適用 | DEMO-ADR-006 |
| ALB | 1 台（デモ API 用） | + API Gateway | ADR-APP-001 |
| ECS | モノリス 1 コンテナ | API + ワーカー×5（個別コンテナ、AutoScaling） | ADR-DEV-003 |
| RDS | Single-AZ（db.t4g.micro 実装 / 設計書 small） | Multi-AZ + DR レプリカ、TDE 暗号化 | ADR-OPS-004 |
| Redis | なし | ElastiCache（セッション、マスタキャッシュ） | DEMO-ADR-004 |
| SQS | なし | ワーカー連携用メッセージキュー | ADR-APP-003 |
| 認証 | JWT モック (HS256) | OIDC/SAML SSO 連携 (RS256) | DEMO-ADR-009 |
| 外部連携 | 全モック | mTLS/VPN 経由で実システム接続 | DEMO-ADR-005 |
| 監視 | CloudWatch Logs + 最小アラーム | CloudWatch + Datadog + PagerDuty | ADR-OPS-001 |
| 環境数 | demo のみ | dev / stg / prod / dr | ADR-DEV-002 |
| IaC | Terraform 6 モジュール | + elasticache, sqs, monitoring, security, dr モジュール | DEMO-ADR-008 |
| CI/CD | GitHub Actions + OIDC（main push で本番相当） | 環境別承認ゲート、Blue/Green デプロイ | ADR-DEV-005 |
| コスト自動停止 | EventBridge Scheduler | なし（24/7 稼働） | DEMO-ADR-007 |

---

## AWS Well-Architected セルフレビュー（総括）

| 柱 | 現状 | 主な課題／次アクション |
|---|---|---|
| 運用上の優秀性 | △ | 手順書は揃う一方、ドキュメント↔IaC の不整合が残存（§既知の不整合）。CI での整合チェック未導入 |
| セキュリティ | ○ | 最小構成のデモとしては妥当。WAF/GuardDuty/Config/CloudTrail は意図的に未導入（コスト） |
| 信頼性 | △ | Single-AZ・固定 1 タスク・NAT GW 冗長なしはデモ用途では許容。障害時はロールバック手動 |
| パフォーマンス効率 | ○ | ARM64 採用、CloudFront キャッシュ活用、RDS は最小構成 |
| コスト最適化 | ◎ | EventBridge Scheduler + RDS 自動停止 Lambda で月額 $12〜$61 を実現 |
| 持続可能性 | ○ | Graviton (ARM64) 採用、単一リージョン運用 |

---

## 既知の不整合（設計書 ↔ IaC の TODO リスト）

本分割作業はドキュメント記述整備のみを対象とする。IaC とドキュメントの齟齬解消は別 PR で対応。詳細は各設計書末尾の「§既知の不整合」および gap 分析レポート（`output/sample_infra_artifact_gap_2026-04-14.md` §2）を参照。

| ID | 概要 | 記載先 | 優先度 |
|---|---|---|---|
| D1 | RDS インスタンスクラス（設計書 `db.t4g.small` vs 実装 `db.t4g.micro`） | 03 | MUST |
| D2 | ECS vCPU（設計書 0.5 vCPU vs 実装 256 = 0.25 vCPU） | 02 | MUST |
| D3 | ALB リスナー（設計書 HTTPS:443 vs 実装 HTTP:80 のみ） | 02 | MUST |
| D4 | EventBridge スケジュール cron 値 | 05 | MUST |
| D5 | tfstate バックエンド（ADR S3+DDB vs 実装 local） | 00（IaC ステート運用節） | MUST |
| D6 | NAT GW スケジュール制御の図と実装乖離 | 05 | SHOULD |
| D7 | `infra/modules/cicd/` が env/demo から未参照 | 05 | SHOULD |
| D8 | Terraform バージョン指定が範囲指定 | 00（IaC ステート運用節） | COULD |
