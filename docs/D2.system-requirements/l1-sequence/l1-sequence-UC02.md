# L1シーケンス図：UC-02 給付金支払請求（死亡保険金）

## ユースケース概要
遺族（受取人）または団体事務担当が、死亡保険金の請求に必要な情報入力・書類提出を行う一連の流れ。

## 関連機能
FN-01, FN-02, FN-03, FN-05, FN-06, FN-07, FN-08, FN-09

## シーケンス図

```mermaid
sequenceDiagram
    actor Employee as 従業員（遺族）<br>または団体事務担当
    participant System as 給付金請求手続き<br>サービス
    participant Contract as 契約管理<br>システム
    participant Malware as マルウェアスキャン<br>サービス
    participant Mail as メール配信<br>サービス

    Employee->>System: ログイン・死亡保険金請求画面にアクセス
    System->>Contract: 被保険者の契約情報取得（REST API）
    Contract-->>System: 契約情報（団体定期/総合福祉団体定期/団体信用生命）
    System-->>Employee: 請求対象の保険種類・保険金額を表示

    Employee->>System: 死亡情報入力（死亡日・死亡原因）
    System-->>Employee: リアルタイムバリデーション結果

    Employee->>System: 受取人情報入力（氏名・続柄・口座情報等）
    Note over Employee,System: 団体定期：遺族が受取人<br>総合福祉団体定期：企業が受取人<br>団体信用生命：金融機関が受取人

    alt 法定相続人が複数
        Employee->>System: 法定相続人数・代表請求情報を入力
    end

    System-->>Employee: 必要書類一覧を表示

    Employee->>System: 死亡診断書・住民票除票・戸籍謄本等をアップロード
    System->>Malware: マルウェアスキャン依頼（非同期）
    Malware-->>System: スキャン結果（安全）

    Employee->>System: 受取人の本人確認書類をアップロード
    System->>Malware: マルウェアスキャン依頼（非同期）
    Malware-->>System: スキャン結果（安全）

    Employee->>System: 請求内容確認・提出
    System-->>Employee: 請求入力完了（団体事務担当承認待ち）

    System->>Mail: 請求入力完了通知（DN-30）
    System->>Mail: 承認依頼通知（団体事務担当向け：DN-40）
```
