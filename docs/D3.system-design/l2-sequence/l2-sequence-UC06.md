# L2シーケンス図：UC-06 書類確認

## ユースケース概要
査定担当者が提出書類（診断書・証明書等）の内容を確認し、不備があれば差戻しを行う。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC06.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-17, FN-18, FN-19

## シーケンス図

```mermaid
sequenceDiagram
    actor Assessor as 査定担当者
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    Assessor->>SPA: ワークキューから案件を選択
    SPA->>API: 書類一覧を取得
    API->>DB: 書類一覧・請求入力データを取得
    DB-->>API: 書類データ
    API-->>SPA: 書類確認画面データ
    SPA-->>Assessor: 書類画像＋請求入力内容を並列表示

    alt 書類確認OK
        Assessor->>SPA: 確認済みマーク
        SPA->>API: 書類確認結果を登録
        API->>DB: 書類ステータスを確認済みに更新
        API->>DB: 未確認書類の残数チェック

        alt 全書類確認完了
            API->>DB: 請求ステータスを更新（→ DOCUMENT_CHECK）
        end

        API-->>SPA: 確認結果
        SPA-->>Assessor: 確認完了を表示
    else 書類不備あり
        Assessor->>SPA: 不備指摘（不備理由入力）
        SPA->>API: 書類不備を報告
        API->>DB: 書類ステータスを不備に更新・不備理由を保存
        API->>DB: 請求ステータスを書類不備に更新
        API-->>SPA: 差戻し結果
        SPA-->>Assessor: 差戻し完了を表示
    end
```
