# L2シーケンス図：UC-13 給付金マスタ管理

## ユースケース概要
システム管理者が給付金種類・支払条件・手術給付倍率等をマスタとして登録・変更し、業務責任者と二重承認で確定する。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC13.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-26

## シーケンス図

```mermaid
sequenceDiagram
    actor SysAdmin as システム管理者
    actor BizMgr as 業務責任者
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    SysAdmin->>SPA: マスタ管理画面にアクセス
    SPA->>API: 給付金種類マスタ一覧を取得
    API->>DB: マスタ一覧を取得
    DB-->>API: マスタレコード一覧
    API-->>SPA: マスタ一覧
    SPA-->>SysAdmin: マスタ一覧を表示

    SysAdmin->>SPA: マスタデータ変更申請（追加・更新・削除）
    SPA->>API: マスタ変更申請を登録
    API->>DB: 変更申請を保存（ステータス: 承認待ち）
    DB-->>API: 申請登録完了
    API-->>SPA: 変更申請受付完了
    SPA-->>SysAdmin: 承認待ち状態を表示

    Note over SysAdmin,BizMgr: 二重承認ワークフロー<br>申請者と第一承認者は別人<br>第一承認者と第二承認者は別人

    SysAdmin->>SPA: 第一承認を実行
    SPA->>API: 第一承認を実行
    API->>DB: ステータスを更新（承認待ち → 第一承認済み）
    DB-->>API: 更新完了
    API-->>SPA: 第一承認完了
    SPA-->>SysAdmin: 第一承認完了を表示

    BizMgr->>SPA: 第二承認を実行
    SPA->>API: 第二承認を実行
    API->>DB: ステータスを更新（第一承認済み → 承認完了）
    API->>DB: マスタデータを反映（追加・更新・論理削除）
    DB-->>API: マスタ変更反映完了
    API-->>SPA: 第二承認完了
    SPA-->>BizMgr: マスタ変更反映完了を表示
```
