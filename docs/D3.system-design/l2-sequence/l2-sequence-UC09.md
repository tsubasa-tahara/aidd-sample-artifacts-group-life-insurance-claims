# L2シーケンス図：UC-09 既存システムからのステータス受信

## ユースケース概要
既存査定・支払システムから査定結果および支払ステータスを受信し、本システムの請求ステータスを更新する。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC09.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-22, FN-23

## シーケンス図

```mermaid
sequenceDiagram
    participant Legacy as 既存査定・支払システム
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    alt ウェブフック受信（メイン方式）
        Legacy->>API: ステータス変更通知を受信
    else 定期ポーリング（補完方式）
        API->>Legacy: ステータス変更を問い合わせ
        Legacy-->>API: ステータス更新データ
    end

    API->>API: 受信データの検証

    alt 検証成功
        API->>DB: 請求ステータスを更新（既存システムのステータスを内部ステータスへ変換）
        API->>DB: ステータス履歴を記録
        API-->>Legacy: 受信完了
    else 検証失敗
        API->>DB: エラーログに記録
        API-->>Legacy: エラー応答
    end
```
