# L1シーケンス図：UC-14 権限・アクセス制御管理

## ユースケース概要
システム管理者がユーザー役割の設定・変更を行い、RBACに基づく画面表示・操作制御・データアクセス範囲を管理する一連の流れ。

## 関連機能
FN-24, FN-30

## シーケンス図

```mermaid
sequenceDiagram
    actor SysAdmin as システム管理者
    participant System as 給付金請求手続き<br>サービス

    SysAdmin->>System: ログイン・ユーザー管理画面にアクセス
    System-->>SysAdmin: ユーザー一覧を表示

    opt ユーザー検索
        SysAdmin->>System: 企業コード・ユーザーID・役割でフィルタ
        System-->>SysAdmin: 検索結果を表示
    end

    alt 新規ユーザー登録
        SysAdmin->>System: ユーザー情報入力
        Note over SysAdmin,System: ・ユーザーID<br>・氏名<br>・所属企業（企業側ユーザーの場合）<br>・役割<br>・メールアドレス
        SysAdmin->>System: 役割を割り当て
        Note over SysAdmin,System: 役割：従業員 / 団体事務担当 /<br>企業管理者 / 査定担当者 /<br>上級査定担当者 / 査定管理者（課長）/<br>査定管理者（部長）/ システム管理者
        System->>System: ユーザーを登録
        System->>System: 監査ログに記録（権限付与）
    else 役割変更
        SysAdmin->>System: 対象ユーザーを選択
        System-->>SysAdmin: 現在の役割・権限情報を表示
        SysAdmin->>System: 新しい役割を設定
        System->>System: 役割を更新
        System->>System: 監査ログに記録（権限変更）
        Note over System: 既存セッションがある場合は<br>次回ログイン時に新権限を適用
    else ユーザー無効化
        SysAdmin->>System: 対象ユーザーを選択
        SysAdmin->>System: アカウント無効化操作
        System->>System: アカウントを無効化
        System->>System: アクティブセッションを無効化
        System->>System: 監査ログに記録（権限削除）
    end
```
