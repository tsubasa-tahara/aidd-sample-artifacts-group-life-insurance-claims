# L1シーケンス図：UC-01 給付金支払請求（入院・手術・通院）

## ユースケース概要
団体従業員（被保険者）が事故情報・傷病情報を入力し、必要書類をアップロードして入院・手術・通院の給付金支払請求を行う一連の流れ。

## 関連機能
FN-01, FN-02, FN-03, FN-04, FN-05, FN-06, FN-07, FN-09

## シーケンス図

```mermaid
sequenceDiagram
    actor Employee as 団体従業員（被保険者）
    participant System as 給付金請求手続き<br>サービス
    participant Contract as 契約管理<br>システム
    participant Malware as マルウェアスキャン<br>サービス
    participant Mail as メール配信<br>サービス

    Employee->>System: ログイン・請求入力画面にアクセス
    System->>Contract: 被保険者の契約情報取得（REST API）
    Contract-->>System: 契約情報・保障内容・保険金額
    System-->>Employee: 請求可能な給付金種類を表示

    Employee->>System: 請求種別選択（入院/手術/通院）
    System-->>Employee: 請求種別に応じた入力フォーム表示

    Employee->>System: 事故情報・傷病情報を入力
    System-->>Employee: リアルタイムバリデーション結果

    opt 一時保存
        Employee->>System: 一時保存
        System-->>Employee: 下書き保存完了
    end

    System-->>Employee: 必要書類一覧を自動表示

    Employee->>System: 書類アップロード（診断書・証明書等）
    System->>Malware: マルウェアスキャン依頼（非同期）
    Malware-->>System: スキャン結果（安全）
    System-->>Employee: アップロード完了

    Employee->>System: 本人確認書類をアップロード
    System->>Malware: マルウェアスキャン依頼（非同期）
    Malware-->>System: スキャン結果（安全）

    Employee->>System: 振込先口座情報を入力
    Employee->>System: 請求内容確認・提出
    System-->>Employee: 請求入力完了（団体事務担当承認待ち）

    System->>Mail: 請求入力完了通知（従業員向け：DN-30）
    System->>Mail: 承認依頼通知（団体事務担当向け：DN-40）
```
