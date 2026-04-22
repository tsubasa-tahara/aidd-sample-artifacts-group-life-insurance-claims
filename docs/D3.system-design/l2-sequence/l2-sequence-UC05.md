# L2シーケンス図：UC-05 給付金請求受付

## ユースケース概要
団体側から提出された給付金請求を受付け、契約情報との整合性チェックを行い、査定担当者のワークキューに振り分ける。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC05.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-14, FN-15, FN-16

## シーケンス図

```mermaid
sequenceDiagram
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）
    participant Contract as 契約管理<br>システム

    API->>DB: 請求番号を採番（年度＋連番）

    API->>Contract: 被保険者の契約情報を取得
    Contract-->>API: 契約情報（有効性・保障範囲・責任開始日）

    API->>DB: 受付時整合性チェック用データを取得

    Note over API,DB: チェック項目：<br>1. 契約有効性（失効・解約でない）<br>2. 保障範囲（請求種別が保障対象）<br>3. 責任開始日（事故日が責任開始日以降）<br>4. 請求期限（3年以内）<br>5. 被保険者一致<br>6. 重複請求チェック

    alt 整合性チェック合格
        API->>DB: ステータスを更新（RECEIVED → DOCUMENT_CHECK）
        API->>DB: ワークキュー振り分け結果を保存
    else 整合性チェック不合格
        API->>DB: エラー内容を記録
    end
```
