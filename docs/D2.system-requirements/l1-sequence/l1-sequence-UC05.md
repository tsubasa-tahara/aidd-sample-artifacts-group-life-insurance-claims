# L1シーケンス図：UC-05 給付金請求受付

## ユースケース概要
当社の査定担当者が団体側から提出された給付金請求を受け付け、契約情報との整合性チェックを行い、ワークキューに振り分ける一連の流れ。

## 関連機能
FN-14, FN-15, FN-16

## シーケンス図

```mermaid
sequenceDiagram
    actor Assessor as 査定担当者
    participant System as 給付金請求手続き<br>サービス
    participant Contract as 契約管理<br>システム
    participant Mail as メール配信<br>サービス

    Note over System: 団体事務担当の承認により<br>請求データが自動提出される

    System->>System: 請求番号を採番（年度＋連番）
    System->>Contract: 契約情報取得（整合性チェック用）
    Contract-->>System: 契約情報（有効性・保障範囲・責任開始日等）

    System->>System: 受付時整合性チェック実行
    Note over System: チェック項目：<br>・契約有効性<br>・保障範囲<br>・責任開始日<br>・請求期限（3年）<br>・被保険者一致<br>・重複請求

    alt 整合性チェック合格
        System->>System: ステータスを「受付完了」に更新
        System->>Mail: 請求受付完了通知（団体事務担当向け：DN-41）

        System->>System: ワークキュー振り分け
        alt 自動査定条件を全て満たす
            System->>System: 自動査定（FN-21）へ振り分け
        else 死亡/高度障害 or 不正検知該当
            System->>System: 上級査定担当者のキューへ振り分け
        else その他の手動査定案件
            System->>System: 査定担当者のキューへ振り分け
        end

        System->>System: 新規案件通知（査定担当者向け：DN-50）
        Assessor->>System: ワークキューで新規案件を確認
    else 整合性チェック不合格
        System->>System: エラー内容を記録
        System-->>Assessor: 受付エラー案件として通知
    end
```
