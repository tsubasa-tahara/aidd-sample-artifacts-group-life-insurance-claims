# L1シーケンス図：UC-04 給付金請求承認

## ユースケース概要
団体事務担当が従業員からの給付金支払請求の内容を確認し、承認または差戻しを行い、承認した請求を当社に提出する一連の流れ。

## 関連機能
FN-10, FN-11, FN-12, FN-13

## シーケンス図

```mermaid
sequenceDiagram
    actor CorpStaff as 団体事務担当
    participant System as 給付金請求手続き<br>サービス
    participant Mail as メール配信<br>サービス

    CorpStaff->>System: ログイン・承認待ち請求一覧画面にアクセス
    System-->>CorpStaff: 自社従業員の承認待ち請求一覧を表示<br>（要配慮個人情報はマスキング）

    CorpStaff->>System: 請求の詳細を確認
    System-->>CorpStaff: 請求内容・添付書類を表示<br>（傷病名・診断書等はマスキング）

    Note over CorpStaff,System: 団体事務担当の確認範囲：<br>必要書類の揃い・画像の鮮明さ等の形式的確認

    alt 承認する場合
        CorpStaff->>System: 承認操作
        System-->>CorpStaff: 承認完了
        System->>System: 請求を当社に自動提出<br>（ステータス：当社受付待ち）
        System->>Mail: 請求受付完了通知（団体事務担当向け：DN-41）
    else 差戻しする場合
        CorpStaff->>System: 差戻し操作（差戻し理由を入力）
        System-->>CorpStaff: 差戻し完了
        System->>Mail: 差戻し通知（従業員向け：DN-31）
    end
```
