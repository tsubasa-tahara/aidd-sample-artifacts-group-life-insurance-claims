# L1シーケンス図：UC-03 給付金支払請求（高度障害保険金）

## ユースケース概要
団体従業員（被保険者）または代理人が、高度障害保険金の請求に必要な情報入力・書類提出を行う一連の流れ。

## 関連機能
FN-01, FN-02, FN-03, FN-05, FN-06, FN-07, FN-09

## シーケンス図

```mermaid
sequenceDiagram
    actor Employee as 団体従業員（被保険者）<br>または代理人
    participant System as 給付金請求手続き<br>サービス
    participant Contract as 契約管理<br>システム
    participant Malware as マルウェアスキャン<br>サービス
    participant Mail as メール配信<br>サービス

    Employee->>System: ログイン・高度障害保険金請求画面にアクセス
    System->>Contract: 被保険者の契約情報取得（REST API）
    Contract-->>System: 契約情報・保障内容・保険金額
    System-->>Employee: 請求対象の保険種類・保険金額を表示

    Employee->>System: 高度障害情報入力（障害状態・発生日・原因）
    System-->>Employee: リアルタイムバリデーション結果

    Employee->>System: 振込先口座情報を入力

    System-->>Employee: 必要書類一覧を表示

    Employee->>System: 障害診断書（所定様式）をアップロード
    System->>Malware: マルウェアスキャン依頼（非同期）
    Malware-->>System: スキャン結果（安全）

    Employee->>System: 本人確認書類をアップロード
    System->>Malware: マルウェアスキャン依頼（非同期）
    Malware-->>System: スキャン結果（安全）

    opt 身体障害者手帳交付済みの場合
        Employee->>System: 身体障害者手帳の写しをアップロード
    end

    opt 不慮の事故の場合
        Employee->>System: 事故証明書をアップロード
    end

    Employee->>System: 請求内容確認・提出
    System-->>Employee: 請求入力完了（団体事務担当承認待ち）

    System->>Mail: 請求入力完了通知（DN-30）
    System->>Mail: 承認依頼通知（団体事務担当向け：DN-40）
```
