# L1シーケンス図：UC-08 既存査定・支払システムへの請求データ連携

## ユースケース概要
査定担当者が書類確認完了後、請求データ（請求情報+書類データ）を既存査定・支払システムに連携する一連の流れ。

## シーケンス図

```mermaid
sequenceDiagram
    actor Assessor as 査定担当者
    participant System as 給付金請求手続き<br>サービス
    participant Legacy as 既存査定・支払<br>システム

    Assessor->>System: 書類確認完了後、連携操作を実行
    System->>System: 請求データ（請求情報＋書類データ）を連携用に整形

    System->>Legacy: 請求データ送信（REST API）
    Legacy-->>System: 連携受付結果を返却

    alt 連携成功
        System->>System: ステータスを「既存システム連携済み」に更新
        System-->>Assessor: 連携完了を表示
    else 連携失敗
        System->>System: リトライ実行（最大3回）
        alt リトライ成功
            System->>System: ステータスを「既存システム連携済み」に更新
            System-->>Assessor: 連携完了を表示
        else リトライ失敗
            System->>System: ステータスを「連携エラー」に更新
            System-->>Assessor: エラーアラートを表示
            Note over Assessor,System: 管理者にエラーアラート通知
        end
    end
```
