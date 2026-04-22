# L2シーケンス図：UC-04 給付金請求承認

## ユースケース概要
団体事務担当が従業員からの給付金支払請求の内容を確認し、承認または差戻しを行い、承認した請求を当社に提出する。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC04.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-10, FN-11, FN-12, FN-13

## シーケンス図

```mermaid
sequenceDiagram
    actor CorpStaff as 団体事務担当
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    CorpStaff->>SPA: 承認待ち請求一覧画面にアクセス
    SPA->>API: 承認待ち一覧を取得
    API->>DB: 承認待ち請求データを取得
    API-->>SPA: 承認待ち一覧を表示

    CorpStaff->>SPA: 請求詳細を確認
    SPA->>API: 請求詳細を取得
    API->>DB: 請求データ・関連データを取得
    API-->>SPA: 請求詳細を表示

    alt 承認する場合
        CorpStaff->>SPA: 承認操作
        SPA->>API: 承認を実行
        API->>DB: ステータスを更新（PENDING_APPROVAL → PENDING_SUBMISSION）
        API->>DB: ステータスを更新（PENDING_SUBMISSION → RECEIVED）
        API-->>SPA: 承認完了
    else 差戻しする場合
        CorpStaff->>SPA: 差戻し（理由入力）
        SPA->>API: 差戻しを実行
        API->>DB: ステータスを更新（PENDING_APPROVAL → REJECTED）
        API-->>SPA: 差戻し完了
    end
```
