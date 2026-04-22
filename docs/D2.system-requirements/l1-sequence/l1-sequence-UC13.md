# L1シーケンス図：UC-13 給付金マスタ管理

## ユースケース概要
システム管理者が給付金種類・支払条件・手術給付倍率等をマスタとして登録・変更し、業務責任者と二重承認で確定する一連の流れ。

## 関連機能
FN-26

## シーケンス図

```mermaid
sequenceDiagram
    actor SysAdmin as システム管理者
    actor BizOwner as 業務責任者
    participant System as 給付金請求手続き<br>サービス

    SysAdmin->>System: ログイン・給付金マスタ管理画面にアクセス
    System-->>SysAdmin: マスタ一覧を表示
    Note over SysAdmin,System: マスタ種類：<br>・給付金種類マスタ<br>・支払条件マスタ<br>・手術給付倍率マスタ<br>・ICD-10マスタ<br>・必要書類マスタ

    SysAdmin->>System: 対象マスタを選択
    System-->>SysAdmin: マスタの現在値・変更履歴を表示

    alt 新規登録
        SysAdmin->>System: 新規マスタデータを入力
        SysAdmin->>System: 有効開始日を設定
    else 変更
        SysAdmin->>System: 既存マスタデータを変更
        SysAdmin->>System: 有効開始日を設定
        Note over System: 変更前のデータは<br>履歴として保持
    end

    SysAdmin->>System: 変更内容の確認・申請
    System->>System: ステータスを「承認待ち」に更新
    System->>System: 業務責任者に承認依頼を通知

    BizOwner->>System: 承認待ちマスタ変更を確認
    System-->>BizOwner: 変更内容（変更前後の差分）を表示

    alt 承認
        BizOwner->>System: 承認操作
        System->>System: マスタ変更を確定（有効開始日に適用）
        System->>System: キャッシュを無効化（即時反映）
        System->>System: 変更履歴を記録
    else 差戻し
        BizOwner->>System: 差戻し（差戻し理由入力）
        System->>System: システム管理者に差戻し通知
    end
```
