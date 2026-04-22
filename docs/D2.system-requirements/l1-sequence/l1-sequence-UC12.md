# L1シーケンス図：UC-12 ダッシュボード・KPIモニタリング

## ユースケース概要
査定管理者が請求受付状況・書類確認進捗をダッシュボードで確認しKPIをモニタリングする一連の流れ。査定・支払に関するステータスは既存査定・支払システムから連携された情報を表示する。

## 関連機能
FN-25

## シーケンス図

```mermaid
sequenceDiagram
    actor Manager as 査定管理者
    participant System as 給付金請求手続き<br>サービス

    Manager->>System: ログイン・ダッシュボード画面にアクセス
    System->>System: KPIデータを集計

    System-->>Manager: ダッシュボードを表示
    Note over Manager,System: 本システム側KPI：<br>・請求受付件数推移（月次/週次）<br>・書類不備率（不備返戻率）<br>・受付処理時間（受付〜書類確認完了）<br>・不備発生状況<br><br>既存システム連携ステータス：<br>・査定進捗状況（既存システムから連携）<br>・支払実績（既存システムから連携）<br>・連携エラー件数

    opt 期間変更
        Manager->>System: 集計期間を変更
        System->>System: 指定期間のKPIを再集計
        System-->>Manager: 更新されたダッシュボードを表示
    end

    opt 滞留案件の確認
        Manager->>System: 滞留案件一覧を選択
        System-->>Manager: 書類確認待ち・不備対応中の案件一覧を表示

        Manager->>System: 特定案件の詳細を確認
        System-->>Manager: 案件詳細・経過日数を表示
    end
```
