# L1シーケンス図：UC-07 書類再提出

## ユースケース概要
当社からの差戻しを受けて、従業員が書類を修正・追加し、団体事務担当が再承認して当社に再提出する一連の流れ。

## 関連機能
FN-06, FN-07, FN-11, FN-20

## シーケンス図

```mermaid
sequenceDiagram
    actor Employee as 団体従業員（被保険者）
    actor CorpStaff as 団体事務担当
    participant System as 給付金請求手続き<br>サービス
    participant Malware as マルウェアスキャン<br>サービス
    participant Mail as メール配信<br>サービス

    Note over Employee,System: DN-32（書類不備通知）受信済み

    Employee->>System: ログイン・差戻し案件を確認
    System-->>Employee: 差戻し理由・不備内容を表示

    Employee->>System: 修正書類をアップロード（追加/差替え）
    System->>Malware: マルウェアスキャン依頼（非同期）
    Malware-->>System: スキャン結果（安全）
    Note over System: 差替え前の書類は履歴として保持

    Employee->>System: 再提出操作
    System-->>Employee: 再提出完了（団体事務担当の再承認待ち）

    System->>Mail: 承認依頼通知（団体事務担当向け：DN-40）

    CorpStaff->>System: 再提出内容を確認
    System-->>CorpStaff: 請求内容・修正書類を表示<br>（要配慮個人情報はマスキング）

    alt 再承認する場合
        CorpStaff->>System: 承認操作
        System->>System: 当社に再提出（自動）
        System->>System: 書類再提出通知（査定担当者向け：DN-51）
    else 再度差戻しする場合
        CorpStaff->>System: 差戻し操作（差戻し理由入力）
        System->>Mail: 差戻し通知（従業員向け：DN-31）
    end
```
