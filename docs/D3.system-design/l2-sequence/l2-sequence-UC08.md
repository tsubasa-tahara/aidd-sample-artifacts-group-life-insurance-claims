# L2シーケンス図：UC-08 既存査定・支払システムへの請求データ連携

## ユースケース概要
書類確認完了後、請求データおよび添付書類を既存査定・支払システムに連携する。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC08.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-21, FN-22, FN-23

## シーケンス図

```mermaid
sequenceDiagram
    actor Assessor as 査定担当者
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）
    participant Legacy as 既存査定・支払システム

    Assessor->>SPA: 書類確認完了後、連携操作を実行
    SPA->>API: 既存システムへ連携開始
    API->>DB: 請求データ＋添付書類を取得
    DB-->>API: 請求データ

    API->>Legacy: 請求データを送信

    alt 連携成功
        Legacy-->>API: 受付番号を返却
        API->>DB: ステータスを更新（→ SENT_TO_LEGACY）
        API-->>SPA: 連携完了
        SPA-->>Assessor: 連携完了を表示
    else 連携失敗
        API->>Legacy: リトライ送信（最大3回）

        alt リトライ成功
            Legacy-->>API: 受付番号を返却
            API->>DB: ステータスを更新（→ SENT_TO_LEGACY）
            API-->>SPA: 連携完了
            SPA-->>Assessor: 連携完了を表示
        else リトライ上限到達
            API->>DB: ステータスを連携エラーに更新
            API-->>SPA: エラー情報
            SPA-->>Assessor: エラーアラートを表示
        end
    end
```
