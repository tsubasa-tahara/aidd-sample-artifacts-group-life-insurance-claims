# L2シーケンス図：UC-14 権限・アクセス制御管理

## ユースケース概要
システム管理者がユーザー役割の設定・変更を行い、RBACに基づく画面表示・操作制御・データアクセス範囲を管理する。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC14.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-24, FN-28

## シーケンス図

```mermaid
sequenceDiagram
    actor SysAdmin as システム管理者
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    SysAdmin->>SPA: ユーザー管理画面にアクセス
    SPA->>API: ユーザー一覧を取得（役割情報付き）
    API->>DB: ユーザー一覧を取得
    DB-->>API: ユーザーレコード一覧
    API-->>SPA: ユーザー一覧（役割情報付き）
    SPA-->>SysAdmin: ユーザー一覧を表示

    SysAdmin->>SPA: ユーザー役割を変更
    SPA->>API: 役割変更を実行
    API->>DB: 役割情報を更新
    DB-->>API: 更新完了
    API->>DB: 監査ログを記録（変更前後の役割・操作者・日時）
    DB-->>API: 記録完了
    API-->>SPA: 変更完了
    SPA-->>SysAdmin: 変更完了を表示
```
