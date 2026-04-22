# L1シーケンス図：UC-06 書類確認

## ユースケース概要
査定担当者が提出書類（診断書・証明書等）の内容を確認し、不備があれば団体側に差戻しを行う一連の流れ。

## 関連機能
FN-17, FN-18, FN-19

## シーケンス図

```mermaid
sequenceDiagram
    actor Assessor as 査定担当者
    participant System as 給付金請求手続き<br>サービス
    participant OCR as OCRエンジン
    participant Mail as メール配信<br>サービス

    Assessor->>System: ワークキューから案件を選択
    System-->>Assessor: 書類確認画面を表示

    System->>OCR: 書類画像のOCR読取依頼（非同期）
    OCR-->>System: OCR読取結果（傷病名・入院期間・手術名等）

    System-->>Assessor: 書類画像＋OCR読取結果＋請求入力内容を並列表示
    Note over Assessor,System: OCR結果と請求入力の<br>不一致箇所をハイライト

    Assessor->>System: 書類ごとに確認ステータスを更新

    alt 書類に不備なし
        Assessor->>System: 書類確認完了
        System->>System: 査定処理（FN-21/FN-22）へ遷移
    else 書類に不備あり（不足・記載不備・画像不鮮明等）
        Assessor->>System: 不備内容を入力し差戻し操作
        System->>System: ステータスを「書類差戻し」に更新
        System->>Mail: 書類差戻し通知（団体事務担当向け：DN-42）
        System->>Mail: 書類不備通知（従業員向け：DN-32）
    end
```
