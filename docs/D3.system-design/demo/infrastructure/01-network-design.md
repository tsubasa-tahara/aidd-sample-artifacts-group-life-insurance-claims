---
id: demo-infrastructure-network-design
title: "ネットワーク設計書（デモ用）"
sidebar_label: "01. ネットワーク設計"
---

> **注記:** 本ドキュメントはデモ展示用の簡易設計。本番設計は `D2.system-requirements/security-architecture-blueprint.md` の ADR-SEC-004（ネットワークセキュリティ）を参照。

# ネットワーク設計書（デモ用）

デモ環境の AWS VPC、サブネット、ゲートウェイ、ルーティング、セキュリティグループの設定を記述する。

---

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| インフラ設計 総括 | `./00-overview.md` |
| コンピュート設計書 | `./02-compute-design.md` |
| セキュリティ・IAM 設計書 | `./04-security-iam-design.md` |
| DEMO-ADR-006: AWS 最小構成 | `../adr/demo-adr-006-aws-minimal-infrastructure.md` |
| セキュリティ ブループリント（本番） | `../../../D2.system-requirements/security-architecture-blueprint.md` |
| 非機能要件定義書 | `../../../D2.system-requirements/nonfunctional-requirement.md` |

## 参照非機能要件（IPA 非機能要求グレード対応）

| IPA 大項目 | 該当 NFR（D2 非機能要件） | 本書での扱い |
|---|---|---|
| E.1 セキュリティ - ネットワーク制御 | NFR 4.7 ネットワークセキュリティ | SG 設計、最小権限の通信経路 |
| E.4 セキュリティ - システムセキュリティ | NFR 4.1 準拠基準 | パブリック公開面の最小化 |
| A.1 可用性 - 稼働率 | NFR 2.1 システム稼働率 | Multi-AZ Subnet Group（※実配置は Single-AZ） |
| B.3 拡張性 - リソース拡張性 | NFR 3 拡張性 | IP レンジ余裕（/16 採用） |

## 担当 Terraform モジュール

| 対象 | モジュール | 主なリソース |
|---|---|---|
| VPC / Subnet / IGW / NAT / RT | `infra/modules/network/` | `aws_vpc`, `aws_subnet`, `aws_internet_gateway`, `aws_nat_gateway`, `aws_route_table`, `aws_route`, `aws_route_table_association` |
| セキュリティグループ | `infra/modules/network/` | `aws_security_group`, `aws_vpc_security_group_ingress_rule`, `aws_vpc_security_group_egress_rule` |

---

## VPC / サブネット設計

| リソース | CIDR / 設定 | AZ | 用途 |
|---|---|---|---|
| VPC | 10.0.0.0/16 | — | デモ環境全体 |
| パブリックサブネット A | 10.0.1.0/24 | ap-northeast-1a | ALB, NAT Gateway |
| パブリックサブネット C | 10.0.2.0/24 | ap-northeast-1c | ALB（2AZ 必須要件） |
| プライベートサブネット A | 10.0.10.0/24 | ap-northeast-1a | ECS Fargate, RDS |
| プライベートサブネット C | 10.0.20.0/24 | ap-northeast-1c | DB サブネットグループ用（RDS 配置なし） |

DNS サポートおよび DNS ホスト名は有効。パブリックサブネットは `map_public_ip_on_launch = true`。

### ゲートウェイ

| リソース | 配置 | 備考 |
|---|---|---|
| Internet Gateway | VPC アタッチ | パブリックサブネットのインターネットアクセス |
| NAT Gateway | パブリックサブネット A（1 台のみ） | プライベートサブネットの外部通信用。冗長化なし（コスト最適化） |

### ルートテーブル

| ルートテーブル | 対象サブネット | ルート |
|---|---|---|
| public-rt | パブリック A, C | 0.0.0.0/0 → Internet Gateway |
| private-rt | プライベート A, C | 0.0.0.0/0 → NAT Gateway (AZ-a) |

### VPC エンドポイントの採否

| エンドポイント | 採用 | 理由 |
|---|---|---|
| S3 Gateway Endpoint | **不採用** | デモ規模ではコスト差が小さく、NAT GW 経由で十分 |
| ECR / CloudWatch Logs / Secrets Manager Interface Endpoint | **不採用** | 同上。各エンドポイントで月額 ~$7 × 3 の追加コスト回避 |

本番移行時は S3 Gateway Endpoint の採用を推奨する（NAT 通過料金の削減）。

### NACL の採否

| NACL | 採用 | 理由 |
|---|---|---|
| カスタム NACL | **不採用** | デフォルト NACL（全通過）のまま。SG で制御する方針を徹底 |

### 通信経路

```mermaid
graph LR
    A["ユーザー"] -->|HTTPS 443| B["CloudFront"]
    B -->|HTTPS OAC| C["S3 (SPA)"]
    B -->|HTTP /api/*| D["ALB :80"]
    D -->|HTTP 8080| E["ECS Fargate"]
    E -->|TCP 3306| F["RDS MySQL"]
    E -->|HTTPS 443| G["NAT GW → 外部<br/>(モックのため実質不使用)"]
    E -->|HTTPS 443| H["S3 (書類)"]
    E -->|HTTPS 443| I["ECR / Secrets Manager / CloudWatch"]
```

CloudFront〜ALB 区間が HTTP である点は §既知の不整合 D3 を参照。本番では ALB 側で HTTPS 終端し、必要に応じて mTLS まで延長する想定。

---

## セキュリティグループ一覧

| SG 名 | 対象リソース | インバウンド | アウトバウンド | 備考 |
|---|---|---|---|---|
| `sample-demo-sg-alb` | ALB | TCP 443 ← 0.0.0.0/0<br/>TCP 80 ← 0.0.0.0/0 | TCP 8080 → sg-ecs | CloudFront からのアクセスを受付。本番では CloudFront Prefix List で送信元制限 |
| `sample-demo-sg-ecs` | ECS Fargate | TCP 8080 ← sg-alb | TCP 3306 → sg-rds<br/>TCP 443 → 0.0.0.0/0 | ALB からのみ受付。HTTPS 外部通信を許可（ECR/Secrets Manager/CloudWatch 等） |
| `sample-demo-sg-rds` | RDS MySQL | TCP 3306 ← sg-ecs | なし | ECS からのみ接続許可 |

### 通信フロー図

```mermaid
graph LR
    CF["CloudFront"] -->|443/80| SG_ALB["sg-alb<br/>ALB"]
    SG_ALB -->|8080| SG_ECS["sg-ecs<br/>ECS Fargate"]
    SG_ECS -->|3306| SG_RDS["sg-rds<br/>RDS MySQL"]
    SG_ECS -->|443| EXT["外部<br/>(NAT GW経由)"]
```

### 設計方針

- SG 参照は ID ベース（`referenced_security_group_id`）。CIDR 直指定は ALB の 0.0.0.0/0 のみ。
- ingress / egress は独立リソース（`aws_vpc_security_group_ingress_rule` / `aws_vpc_security_group_egress_rule`）で定義。社内 Terraform ガイドライン §10（スタンドアローンリソース推奨）に準拠。
- egress はホワイトリスト。デフォルトの全許可 egress は定義しない。

---

## 本番構成との差分

| 項目 | デモ | 本番（D2） |
|---|---|---|
| ゾーン分離 | 2 層（Public/Private） | 4 ゾーン分離（DMZ / App / Data / 外部連携） |
| NAT Gateway | 1 台（AZ-a） | AZ ごとに冗長化 |
| WAF | なし | CloudFront + ALB に WAF 適用（OWASP CRS、Geo 制限、レートリミット） |
| NACL | デフォルト（制御なし） | ゾーン間通信を NACL でも多層防御 |
| VPC Endpoint | なし | S3 Gateway + 主要サービス Interface Endpoint 採用 |
| VPN / 専用線 | なし | 本番外部連携先と VPN/Direct Connect で接続 |

---

## AWS Well-Architected セルフレビュー

| 柱 | 現状 | 主な課題 |
|---|---|---|
| 運用上の優秀性 | ○ | SG ルールは Terraform で ID 参照。構成変更が追跡可能 |
| セキュリティ | △ | WAF/NACL なし・NAT 経由外部通信が 0.0.0.0/0 となる点はデモ用途での割り切り |
| 信頼性 | △ | NAT Gateway 1 台のため AZ-a 障害で外部通信が全停止 |
| パフォーマンス効率 | ○ | ALB + Private Subnet 構成で十分 |
| コスト最適化 | ◎ | NAT GW 1 台、VPC Endpoint 無しで固定費削減 |
| 持続可能性 | ○ | 単一リージョン、必要最小サブネット |

---

## 既知の不整合（TODO）

| ID | 概要 | 現在の実装 | 設計書の記述 | 対応方針 |
|---|---|---|---|---|
| D3 | ALB リスナーのプロトコル | HTTP:80 のみ（HTTPS はコメントアウト） | 本書および既存 infra-design では「HTTPS:443」と記述 | ACM 証明書発行後に HTTPS リスナーを有効化。本書では両プロトコル記述で整合 |
| — | パブリックサブネットの `map_public_ip_on_launch` | true | 明記なし | 本書の「VPC / サブネット設計」節に記載（本 PR で解消） |
