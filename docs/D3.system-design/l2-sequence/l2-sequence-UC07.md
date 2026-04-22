# L2シーケンス図：UC-07 書類再提出

## ユースケース概要
当社からの差戻しを受けて、従業員が書類を修正・追加し、団体事務担当が再承認して当社に再提出する。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC07.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-20

## シーケンス図

```mermaid
sequenceDiagram
    actor Employee as 従業員
    actor CorpStaff as 団体事務担当
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    Employee->>SPA: 差戻し案件の詳細画面にアクセス
    SPA->>API: 差戻し案件の詳細を取得
    API->>DB: 差戻し理由・不備書類リストを取得
    DB-->>API: 差戻しデータ
    API-->>SPA: 差戻し詳細
    SPA-->>Employee: 差戻し理由＋不備書類リストを表示

    Employee->>SPA: 書類差替えアップロード
    SPA->>API: 差替え書類をアップロード
    API->>DB: アップロード書類を保存
    API-->>SPA: アップロード完了
    SPA-->>Employee: アップロード完了を表示

    Employee->>SPA: 再提出操作
    SPA->>API: 請求を再提出
    API->>DB: ステータスを更新（→ PENDING_APPROVAL）
    API-->>SPA: 再提出完了
    SPA-->>Employee: 再提出完了を表示

    Note over CorpStaff,SPA: 以降はUC-04と同じ承認・差戻しフロー

    CorpStaff->>SPA: 再提出案件を承認
    SPA->>API: 再提出案件を承認
    API->>DB: 承認結果を保存・ステータスを更新（→ PENDING_RECEIPT）
    API-->>SPA: 承認完了
    SPA-->>CorpStaff: 承認完了を表示
```
