# L2シーケンス図：UC-10 手続完了

## ユースケース概要
支払完了ステータスを受信し、請求手続きを完了する。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC10.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-22, FN-23

## シーケンス図

```mermaid
sequenceDiagram
    participant Legacy as 既存査定・支払システム
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    Legacy->>API: ステータス変更通知を受信（支払完了）
    API->>API: 受信データの検証

    alt 検証成功
        API->>DB: ステータスを更新（→ PAYMENT_COMPLETED）
        API->>DB: ステータス履歴を記録
        API-->>Legacy: 受信完了
    else 検証失敗（重複受信等）
        API-->>Legacy: 受信完了（処理済み）
    end
```
