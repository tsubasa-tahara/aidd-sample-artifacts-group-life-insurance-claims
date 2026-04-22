# L1シーケンス図：UC-09 既存システムからのステータス受信

## ユースケース概要
既存査定・支払システムから査定結果や支払ステータスの更新を受信し、本システムの請求ステータスを更新する一連の流れ。

## シーケンス図

```mermaid
sequenceDiagram
    participant Legacy as 既存査定・支払<br>システム
    participant System as 給付金請求手続き<br>サービス
    participant Mail as メール配信<br>サービス

    Legacy->>System: ステータス更新通知（Webhook/ポーリング）
    Note over Legacy,System: 受信データ：<br>・査定結果（承認/減額/不支払）<br>・支払ステータス（支払予定/支払完了/振込エラー等）

    System->>System: 受信データのバリデーション

    alt バリデーション成功
        System->>System: 本システムの請求ステータスを更新
        System->>System: 受信履歴を監査ログに記録

        opt ステータス変更に応じた通知トリガー
            System->>Mail: ステータス変更通知を送信
            Note over System,Mail: 通知先：従業員・団体事務担当<br>（ステータスに応じて対象を決定）
        end
    else バリデーション失敗
        System->>System: エラーログに記録
        System->>System: 管理者にアラート通知
    end
```
