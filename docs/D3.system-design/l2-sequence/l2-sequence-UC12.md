# L2シーケンス図：UC-12 ダッシュボード・KPIモニタリング

## ユースケース概要
査定管理者が請求受付件数・書類不備率・処理時間等のKPIをダッシュボードで確認する。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC12.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-27

## シーケンス図

```mermaid
sequenceDiagram
    actor Manager as 査定管理者
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    Manager->>SPA: ダッシュボード画面にアクセス
    SPA->>API: KPIデータを取得
    API->>DB: KPI集計クエリを実行
    Note over API,DB: 集計対象：<br>請求受付件数・書類不備率・<br>書類確認所要日数・ステータス別件数・<br>月次受付件数推移
    DB-->>API: 集計結果
    API-->>SPA: KPIダッシュボードデータ
    SPA-->>Manager: KPIダッシュボードを表示
```
