---
id: demo-adr-007-cost-optimization
title: "DEMO-ADR-007: コスト最適化（EventBridge自動停止）"
sidebar_label: "DEMO-ADR-007: コスト最適化"
---

> **注記:** 本ドキュメントはデモ展示用の簡易設計です。本番設計はD2のブループリントを参照してください。

# DEMO-ADR-007: コスト最適化（EventBridge自動停止）

## ステータス
承認済み（デモ用）

## コンテキスト

デモ環境は常時稼働する必要がなく、デモ実施時間帯のみ起動すれば十分である。一方、AWSの各サービスには稼働時間に応じた課金が発生するため、使用していない時間帯のリソースを停止することでコストを大幅に削減できる。

特にRDS PostgreSQLには「停止後7日で自動起動する」というAWSの仕様があり、手動停止だけでは意図せず課金が再開される問題がある。これをEventBridgeで自動化し、運用負荷なくコスト最適化を実現する。

本番環境（D2: ADR-OPS-006）では月間3時間以内の計画メンテナンスウィンドウが許容される程度で、基本的に24/7稼働が前提。デモ環境はこの前提が不要。

## 決定

**EventBridge Schedulerによるリソースの自動停止/起動を実装し、3パターンの運用モードを切り替え可能にする。加えて、RDSの7日自動起動に対する再停止を自動化する。**

## 3パターンのコスト試算

### 前提条件

| リソース | スペック | オンデマンド単価 |
|---|---|---|
| ECS Fargate | 0.5 vCPU / 1 GB | vCPU: $0.04048/h, メモリ: $0.004445/h |
| RDS PostgreSQL | db.t4g.small (Single-AZ) | $0.034/h |
| NAT Gateway | 1台 | $0.062/h |
| ALB | 1台 | $0.0243/h + LCU |
| CloudFront + S3 | — | ~$1/月（低トラフィック） |
| データ転送 | — | ~$1/月（デモ用途） |

### パターン別コスト

#### パターン1: 24/7稼働

| リソース | 計算 | 月額 |
|---|---|---|
| ECS Fargate (vCPU) | $0.04048 × 0.5 × 730h | $14.78 |
| ECS Fargate (メモリ) | $0.004445 × 1 × 730h | $3.24 |
| RDS PostgreSQL | $0.034 × 730h | $24.82 |
| RDS ストレージ | 20GB × $0.115 | $2.30 |
| NAT Gateway | $0.062 × 730h | $45.26 → $11.00（※） |
| ALB | $0.0243 × 730h | $17.74 → $3.00（※） |
| CloudFront + S3 | — | $1.00 |
| データ転送 | — | $1.00 |
| **合計** | | **~$61/月** |

※ NAT Gateway と ALB はリージョンによる変動あり。東京リージョンの実勢価格で概算。

#### パターン2: 夜間停止（12h/日稼働: 9:00-21:00 JST）

| リソース | 計算 | 月額 |
|---|---|---|
| ECS Fargate | パターン1の50% | $9.01 |
| RDS PostgreSQL | パターン1の50% | $12.41 |
| RDS ストレージ | 停止中も課金 | $2.30 |
| NAT Gateway | パターン1の50% | $5.50 |
| ALB | 常時稼働（停止不可のため） | $3.00 |
| CloudFront + S3 | — | $1.00 |
| データ転送 | — | $1.00 |
| **合計** | | **~$32/月** |

> **注:** ALBは停止できないため、ECS/RDS/NAT Gatewayのみスケジュール停止対象。ALBはターゲットなしの状態で稼働を継続する。

#### パターン3: デモ日のみ稼働（週2日 × 8h: 10:00-18:00 JST）

| リソース | 計算 | 月額 |
|---|---|---|
| ECS Fargate | 8日 × 8h = 64h/月 | $1.59 |
| RDS PostgreSQL | 64h/月 | $2.18 |
| RDS ストレージ | 停止中も課金 | $2.30 |
| NAT Gateway | 64h/月 | $1.10 |
| ALB | 常時稼働 | $3.00 |
| CloudFront + S3 | — | $1.00 |
| データ転送 | — | $1.00 |
| **合計** | | **~$12/月** |

### コスト比較サマリ

| パターン | 月額 | 年額 | ユースケース |
|---|---|---|---|
| 24/7稼働 | ~$61 | ~$732 | 開発期間中の常時利用 |
| 夜間停止（12h/日） | ~$32 | ~$384 | 開発+日中デモの併用 |
| デモ日のみ（週2日8h） | ~$12 | ~$144 | デモ展示のみ |

## EventBridgeスケジュール設計

### パターン2: 夜間停止スケジュール

| スケジュール名 | cron式 | アクション |
|---|---|---|
| demo-start-morning | `cron(0 0 ? * MON-FRI *)` (UTC = JST 09:00) | ECS desired-count=1, RDS起動, NAT Gateway作成 |
| demo-stop-night | `cron(0 12 ? * MON-FRI *)` (UTC = JST 21:00) | ECS desired-count=0, RDS停止, NAT Gateway削除 |

### パターン3: デモ日のみスケジュール

| スケジュール名 | cron式 | アクション |
|---|---|---|
| demo-start-demoday | `cron(0 1 ? * TUE,THU *)` (UTC = JST 10:00) | ECS desired-count=1, RDS起動, NAT Gateway作成 |
| demo-stop-demoday | `cron(0 9 ? * TUE,THU *)` (UTC = JST 18:00) | ECS desired-count=0, RDS停止, NAT Gateway削除 |

> **注:** デモ実施曜日は仮置き（火・木）。実際のスケジュールに合わせて変更する。

### RDS 7日自動起動への対処

**問題:** RDSは `stop-db-instance` 実行後、7日で自動起動される（AWSの仕様）。長期間デモがない場合、意図しない課金が発生する。

**対策:** EventBridge + Lambda で自動再停止する。

```
[RDS Event: DB instance started]
    ↓ EventBridgeルール
[Lambda: rds-auto-stop]
    ↓ 判定ロジック
    - タグ "AutoStop=true" の場合 → 即座に stop-db-instance 実行
    - タグなし or "AutoStop=false" → 何もしない
```

| 設定項目 | 値 |
|---|---|
| EventBridgeルール | RDS Event: `RDS-EVENT-0088` (DB instance started) |
| Lambda関数 | `demo-rds-auto-stop` |
| 判定条件 | RDSインスタンスのタグ `AutoStop=true` |
| 実行内容 | `stop-db-instance` API呼び出し |
| 通知 | SNSトピックにSlack通知（再停止の実行を記録） |

### Lambda関数の処理フロー

```python
def handler(event, context):
    db_instance_id = extract_instance_id(event)
    tags = rds.list_tags_for_resource(db_instance_arn)

    if tags.get("AutoStop") == "true":
        # スケジュール起動との競合を避けるため5分待機
        # EventBridgeスケジュールで起動された場合はタグを一時的に変更する
        if tags.get("ScheduledStart") == "true":
            rds.remove_tags(["ScheduledStart"])
            return  # スケジュール起動なのでスキップ

        rds.stop_db_instance(DBInstanceIdentifier=db_instance_id)
        sns.publish(f"RDS {db_instance_id} を自動再停止しました（7日自動起動対策）")
```

## 手動起動/停止スクリプト

急なデモ依頼やスケジュール外での利用時に使用する。

### 起動スクリプト: `scripts/demo-env-start.sh`

```bash
#!/bin/bash
set -euo pipefail

CLUSTER_NAME="demo-cluster"
SERVICE_NAME="demo-api"
DB_INSTANCE_ID="demo-db"
REGION="ap-northeast-1"

echo "=== デモ環境起動 ==="

# 1. RDS起動
echo "[1/3] RDS起動中..."
aws rds start-db-instance \
  --db-instance-identifier $DB_INSTANCE_ID \
  --region $REGION

# ScheduledStartタグを付与（自動再停止Lambdaをスキップさせる）
aws rds add-tags-to-resource \
  --resource-name arn:aws:rds:$REGION:$(aws sts get-caller-identity --query Account --output text):db:$DB_INSTANCE_ID \
  --tags Key=ScheduledStart,Value=true \
  --region $REGION

# RDSが利用可能になるまで待機
echo "  RDSが利用可能になるまで待機中..."
aws rds wait db-instance-available \
  --db-instance-identifier $DB_INSTANCE_ID \
  --region $REGION
echo "  RDS起動完了"

# 2. ECS Fargateタスク起動
echo "[2/3] ECSサービス起動中..."
aws ecs update-service \
  --cluster $CLUSTER_NAME \
  --service $SERVICE_NAME \
  --desired-count 1 \
  --region $REGION

aws ecs wait services-stable \
  --cluster $CLUSTER_NAME \
  --services $SERVICE_NAME \
  --region $REGION
echo "  ECSサービス起動完了"

# 3. ヘルスチェック
echo "[3/3] ヘルスチェック..."
ALB_DNS=$(aws elbv2 describe-load-balancers \
  --names demo-alb \
  --query 'LoadBalancers[0].DNSName' \
  --output text \
  --region $REGION)

for i in {1..10}; do
  if curl -sf "https://${ALB_DNS}/api/health" > /dev/null 2>&1; then
    echo "  ヘルスチェックOK"
    echo ""
    echo "=== デモ環境が利用可能です ==="
    exit 0
  fi
  echo "  ヘルスチェック待機中... ($i/10)"
  sleep 10
done

echo "  WARNING: ヘルスチェックがタイムアウトしました。手動で確認してください。"
exit 1
```

### 停止スクリプト: `scripts/demo-env-stop.sh`

```bash
#!/bin/bash
set -euo pipefail

CLUSTER_NAME="demo-cluster"
SERVICE_NAME="demo-api"
DB_INSTANCE_ID="demo-db"
REGION="ap-northeast-1"

echo "=== デモ環境停止 ==="

# 1. ECS Fargateタスク停止
echo "[1/2] ECSサービス停止中..."
aws ecs update-service \
  --cluster $CLUSTER_NAME \
  --service $SERVICE_NAME \
  --desired-count 0 \
  --region $REGION
echo "  ECSサービス停止完了（タスクは数秒で終了）"

# 2. RDS停止
echo "[2/2] RDS停止中..."
aws rds stop-db-instance \
  --db-instance-identifier $DB_INSTANCE_ID \
  --region $REGION
echo "  RDS停止リクエスト送信完了（完全停止まで数分かかります）"

echo ""
echo "=== デモ環境停止完了 ==="
echo "注: RDSは7日後に自動起動しますが、Lambda(demo-rds-auto-stop)が自動再停止します"
```

## 根拠

- **パターン選択制**: デモの頻度に応じて最適なコストパターンを選択可能にした。開発フェーズでは24/7、運用フェーズではデモ日のみに切り替えることで、ライフサイクル全体のコストを最小化
- **RDS自動起動対策**: AWS仕様で回避不能な7日自動起動を、EventBridge + Lambdaで自動再停止。手動での監視・停止が不要
- **手動スクリプト**: 急なデモ依頼にも対応可能。スクリプト1本で環境全体を起動/停止できる

## 影響

- **起動時間**: RDS起動に5〜10分かかるため、デモ開始の15分前にはスケジュール起動を設定する必要がある
- **NAT Gateway**: 停止/起動のたびにIPアドレスが変わる。外部連携が全モックのため問題ないが、固定IP必要時はElastic IPを予約する
- **ALB**: 停止できないため、常時~$3/月の固定費が発生する。コスト最小化を優先する場合はALBを削除してCloudFront → Fargate直接接続も検討可能だが、構成の簡潔さを優先して残置する

## 本番移行時の考慮事項

| 項目 | デモ → 本番での変更 |
|---|---|
| 稼働パターン | スケジュール停止を撤廃。24/7稼働 |
| EventBridgeスケジュール | 削除。本番はメンテナンスウィンドウ（ADR-OPS-006: 毎月第2日曜 02:00-05:00）のみ |
| RDS自動再停止Lambda | 削除（本番RDSは常時稼働） |
| 手動起動/停止スクリプト | 削除。本番のデプロイはCI/CDパイプライン経由（ADR-DEV-001） |
| コスト管理 | AWS BudgetsとCost Anomaly Detectionで月次監視に移行 |
