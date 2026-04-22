# L1シーケンス図：UC-10 手続完了

## ユースケース概要
既存査定・支払システムから「支払完了」ステータスを受信し、請求手続きを完了させる一連の流れ。

## シーケンス図

```mermaid
sequenceDiagram
    participant Legacy as 既存査定・支払<br>システム
    participant System as 給付金請求手続き<br>サービス
    participant Contract as 契約管理<br>システム
    participant Mail as メール配信<br>サービス
    actor Employee as 従業員
    actor CorpStaff as 団体事務担当

    Legacy->>System: 「支払完了」ステータスを送信
    System->>System: 受信データを検証

    System->>System: 請求ステータスを「手続完了」に更新
    System->>System: 手続完了を記録（監査ログ）

    System->>Mail: 支払完了通知（従業員向け）
    Mail-->>Employee: メール送信

    System->>Mail: 支払完了通知（団体事務担当向け）
    Mail-->>CorpStaff: メール送信
```
