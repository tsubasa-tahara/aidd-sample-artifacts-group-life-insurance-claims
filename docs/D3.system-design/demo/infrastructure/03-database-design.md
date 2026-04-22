---
id: demo-infrastructure-database-design
title: "データベース設計書（デモ用）"
sidebar_label: "03. データベース設計"
---

> **注記:** 本ドキュメントはデモ展示用の簡易設計。本番設計は `D2.system-requirements/sysope-architecture-blueprint.md` の ADR-OPS-004（バックアップ・リストア）および `security-architecture-blueprint.md` の ADR-SEC-003（データ保護）を参照。

# データベース設計書（デモ用）

RDS MySQL 8.0 のインスタンス、パラメータグループ、バックアップ、暗号化、接続情報管理の設定を記述する。

---

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| インフラ設計 総括 | `./00-overview.md` |
| ネットワーク設計書 | `./01-network-design.md` |
| セキュリティ・IAM 設計書 | `./04-security-iam-design.md` |
| DEMO-ADR-003: MySQL 選定 | `../adr/demo-adr-003-mysql-selection.md` |
| DEMO-ADR-006: AWS 最小構成 | `../adr/demo-adr-006-aws-minimal-infrastructure.md` |
| ER 図（物理データモデル） | `../../er-diagram.md` |

## 参照非機能要件（IPA 非機能要求グレード対応）

| IPA 大項目 | 該当 NFR | 本書での扱い |
|---|---|---|
| A.1 可用性 - 稼働率 | NFR 2.1 システム稼働率 | Single-AZ 構成（デモ用途で許容） |
| A.4 可用性 - 災害対策 | NFR 2.4 災害対策 | DR 未対応（本番で対応） |
| E.2 セキュリティ - データ暗号化 | NFR 4.2 データ暗号化 | 保管時暗号化（AWS 管理キー） |
| A.2 可用性 - 障害復旧 | NFR 2.2 障害復旧 | バックアップ保持 1 日（デモ用途で最小） |
| C.1 運用 - 監視 | NFR 6.1 監視 | 監視・アラーム設計は D6.システム運用レーンの監視設計スロットで扱う |

## 担当 Terraform モジュール

| 対象 | モジュール | 主なリソース |
|---|---|---|
| RDS / Subnet Group / Parameter Group | `infra/modules/rds/` | `aws_db_instance`, `aws_db_subnet_group`, `aws_db_parameter_group` |
| マスターユーザーシークレット | `infra/modules/rds/`（`manage_master_user_password = true` で AWS が自動生成） | Secrets Manager（アプリからの参照は `infra/modules/ecs/` 側） |

---

## RDS インスタンス

| 項目 | 設定値 |
|---|---|
| インスタンス識別子 | `sample-demo-rds-mysql` |
| エンジン | MySQL |
| エンジンバージョン | 8.0 |
| インスタンスクラス | `db.t4g.micro`（tfvars 実装値。§既知の不整合 D1） |
| ストレージ割当 | 20 GB |
| ストレージタイプ | gp3 |
| ストレージ暗号化 | 有効（AWS 管理キー `aws/rds`） |
| DB 名 | `sample_claims` |
| マスターユーザー管理 | `manage_master_user_password = true`（RDS が Secrets Manager に生成・ローテーション） |
| サブネットグループ | `sample-demo-db-subnet-group`（プライベートサブネット A, C） |
| パラメータグループ | `sample-demo-pg-mysql80`（カスタム） |
| セキュリティグループ | `sample-demo-sg-rds` |
| Multi-AZ | 無効 |
| パブリックアクセス | 無効 |
| バックアップ保持 | 1 日 |
| `skip_final_snapshot` | true（デモ用途） |
| `deletion_protection` | 無効（デモ用途。本番は有効） |
| タグ | `Name = sample-demo-rds-mysql`、`AutoStop = true`（EventBridge 停止対象の識別） |

### サイジング根拠

| 項目 | 値 | 根拠 |
|---|---|---|
| インスタンスクラス | `db.t4g.micro`（2 vCPU / 1 GB） | デモ参加者 1〜5 名、データ数百件。CPU クレジット消費を常時監視する前提（§既知の不整合 D1 も参照） |
| ストレージ | 20 GB gp3 | 最小割当。デモデータのみのため十分 |

> DEMO-ADR-006 では `db.t4g.small` を推奨する旨が記載されているが、tfvars 実装は `db.t4g.micro`。いずれを正とするかはプロジェクトメンテナー判断待ち（§既知の不整合 D1）。

---

## パラメータグループ

ファミリ: `mysql8.0`、名前: `sample-demo-pg-mysql80`。

| パラメータ | 値 | 根拠 |
|---|---|---|
| `character_set_server` | `utf8mb4` | 絵文字含む多言語対応 |
| `collation_server` | `utf8mb4_unicode_ci` | ロケール互換性 |

### 本書で記述していないパラメータ（デフォルトのまま）

以下は MySQL 8 のデフォルト値を採用しているが、本番化前に決定が必要。

| パラメータ | 現状 | 本番で検討すべき観点 |
|---|---|---|
| `time_zone` | SYSTEM | JST 固定（`Asia/Tokyo`）の要否 |
| `slow_query_log` | OFF | 有効化とログ保管先の決定 |
| `long_query_time` | 10 | SLO に合わせた閾値調整 |
| `max_connections` | 自動計算 | 同時接続上限の明示（ECS タスク数 × アプリ側プール数との整合） |
| `innodb_buffer_pool_size` | 自動計算 | インスタンスサイズ変更時に要確認 |

---

## サブネットグループ

| 項目 | 設定値 |
|---|---|
| 名前 | `sample-demo-db-subnet-group` |
| 対象サブネット | プライベートサブネット A（10.0.10.0/24）、プライベートサブネット C（10.0.20.0/24） |
| 実配置 AZ | AZ-a のみ（Single-AZ）。AZ-c は DB サブネットグループ要件（2 AZ 以上）を満たすための登録 |

---

## バックアップとスナップショット

| 項目 | 設定値 |
|---|---|
| 自動バックアップ保持期間 | 1 日 |
| `skip_final_snapshot` | true（`terraform destroy` 時にスナップショットを取得しない） |
| PITR（ポイントインタイムリカバリ） | 保持期間 1 日分のみ対応（RDS デフォルト挙動） |
| 手動スナップショット | 運用上必要な場合は手動取得（手順は `./05-cicd-design.md` のデプロイ運用自動化節を参照） |

---

## 暗号化

| 項目 | 設定 |
|---|---|
| 保管時暗号化 | 有効 |
| KMS キー | AWS 管理キー `aws/rds`（CMK ではない） |
| 転送時暗号化 | MySQL クライアント接続の TLS は未強制（デモ用途）。本番では `require_secure_transport = ON` を検討 |

---

## 接続情報管理

| 項目 | 方式 |
|---|---|
| マスターユーザーパスワード | RDS `manage_master_user_password = true` により、RDS が Secrets Manager にシークレットを自動生成し定期ローテーション |
| ECS タスクからの参照 | ECS タスク定義の `secrets` で `DATABASE_URL` を Secrets Manager ARN から注入 |
| IAM DB 認証 | 未採用（デモ用途） |
| 接続文字列の組み立て | アプリケーション側で `host:port/dbname?user=...&password=...` を Secrets Manager の JSON から構築 |

詳細は `04-security-iam-design.md` を参照。

---

## 停止・起動の運用

| 項目 | 方式 |
|---|---|
| 定期停止・起動 | EventBridge Scheduler（`./05-cicd-design.md` のデプロイ運用自動化節） |
| RDS 7 日自動起動対策 | `rds-auto-stop` Lambda による自動再停止（同上） |
| 手動起動・停止 | `infra/scripts/demo-env-start.sh` / `demo-env-stop.sh`（同上） |

---

## 本番構成との差分

| 項目 | デモ | 本番（D2） |
|---|---|---|
| Multi-AZ | 無効 | 有効（自動フェイルオーバー） |
| リードレプリカ | なし | 必要に応じて追加 |
| DR レプリカ | なし | 別リージョンへレプリケーション |
| インスタンスクラス | `db.t4g.micro`（§既知の不整合） | 負荷試験で決定。メモリ最適化系を想定 |
| バックアップ保持 | 1 日 | 35 日（PITR） |
| 削除保護 | 無効 | 有効 |
| 暗号化 | AWS 管理キー | 顧客管理キー（CMK）＋ TDE |
| TLS 接続 | 任意 | 強制（`require_secure_transport = ON`） |
| IAM DB 認証 | なし | 一部運用アクセスに採用を検討 |

---

## AWS Well-Architected セルフレビュー

| 柱 | 現状 | 主な課題 |
|---|---|---|
| 運用上の優秀性 | △ | パラメータグループの設計値が最小限。本番化前に slow_query_log 等の方針決定が必要 |
| セキュリティ | ○ | プライベートサブネット配置、保管時暗号化、マスターパスワード自動ローテーション |
| 信頼性 | △ | Single-AZ、バックアップ保持 1 日。デモ用途で許容 |
| パフォーマンス効率 | △ | t4g 系はバースト型。常時高負荷は不可 |
| コスト最適化 | ◎ | 最小インスタンス、EventBridge での停止運用で月額最小化 |
| 持続可能性 | ○ | Graviton（ARM）採用 |

---

## 既知の不整合（TODO）

| ID | 概要 | 現在の実装 | 設計書側の記述 | 対応方針 |
|---|---|---|---|---|
| D1 | RDS インスタンスクラス | `db.t4g.micro`（tfvars） | 元 infra-design および DEMO-ADR-006 では `db.t4g.small` を推奨 | 本書は実装値を正として記述。`small` に揃える場合は別 PR で tfvars 修正 |
| — | TLS 強制設定 | 未設定 | 元 infra-design では言及なし | 本書で「任意」と明記（本 PR で解消） |
| — | パラメータグループの MySQL8 デフォルト運用 | `character_set_server` / `collation_server` のみ | 元 infra-design では `character_set_server` のみ記載 | 本書で未設定項目を一覧化（本 PR で解消） |
