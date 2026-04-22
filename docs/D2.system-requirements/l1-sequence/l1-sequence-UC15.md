# L1シーケンス図：UC-15 通知管理

## ユースケース概要
給付金支払請求から手続完了までの各タイミングで、従業員・団体事務担当・査定担当者に通知を送信する一連の流れ。既存査定・支払システムからのステータス変更も通知トリガーとなる。

## 関連機能
FN-41

## シーケンス図

```mermaid
sequenceDiagram
    participant Legacy as 既存査定・支払<br>システム
    participant System as 給付金請求手続き<br>サービス
    participant Mail as メール配信<br>サービス
    actor Employee as 従業員
    actor CorpStaff as 団体事務担当
    actor Assessor as 査定担当者

    Note over System: 各業務プロセスのイベント発生時に<br>通知処理がトリガーされる

    rect rgb(230, 245, 255)
        Note over System,Employee: 従業員向け通知（本システムイベント）
        System->>Mail: DN-30：請求入力完了通知
        Mail-->>Employee: メール送信
        System->>Mail: DN-31：差戻し通知（団体事務担当からの差戻し）
        Mail-->>Employee: メール送信
        System->>Mail: DN-32：書類不備通知（当社からの差戻し）
        Mail-->>Employee: メール送信
    end

    rect rgb(220, 235, 255)
        Note over Legacy,Employee: 従業員向け通知（既存システム連携）
        Legacy->>System: ステータス変更通知
        System->>Mail: DN-33：支払完了通知
        Mail-->>Employee: メール送信
    end

    rect rgb(255, 245, 230)
        Note over System,CorpStaff: 団体事務担当向け通知（本システムイベント）
        System->>Mail: DN-40：承認依頼通知
        Mail-->>CorpStaff: メール送信
        System->>Mail: DN-41：請求受付完了通知
        Mail-->>CorpStaff: メール送信
        System->>Mail: DN-42：書類差戻し通知
        Mail-->>CorpStaff: メール送信
        System->>Mail: DN-48：督促通知（不備30日経過）
        Mail-->>CorpStaff: メール送信
        System->>Mail: DN-49：請求保留通知（不備60日経過）
        Mail-->>CorpStaff: メール送信
    end

    rect rgb(255, 235, 220)
        Note over Legacy,CorpStaff: 団体事務担当向け通知（既存システム連携）
        Legacy->>System: ステータス変更通知
        System->>Mail: DN-43：支払決定通知（全額）
        Mail-->>CorpStaff: メール送信
        System->>Mail: DN-44：減額支払通知
        Mail-->>CorpStaff: メール送信
        System->>Mail: DN-45：不支払通知
        Mail-->>CorpStaff: メール送信
        System->>Mail: DN-46：振込完了通知
        Mail-->>CorpStaff: メール送信
    end

    rect rgb(230, 255, 230)
        Note over System,Assessor: 査定担当者向け通知
        System->>System: DN-51：書類再提出通知（システム内通知）
        System->>System: DN-53：既存システム連携エラー通知（システム内通知）
        Note over System,Assessor: 査定担当者向けは<br>システム内通知のみ
    end

    Note over System,Mail: 共通仕様：<br>・要配慮個人情報はメール本文に不記載<br>・メール未登録の場合は郵送対応<br>・配信失敗時はリトライ（最大3回）<br>・配信結果をログに記録
```
