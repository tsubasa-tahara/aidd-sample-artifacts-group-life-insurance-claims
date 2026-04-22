# L1シーケンス図：UC-11 請求進捗管理（企業）

## ユースケース概要
団体事務担当・企業管理者が自社従業員の請求一覧・進捗状況を確認する一連の流れ。

## 関連機能
FN-25, FN-27, FN-13

## シーケンス図

```mermaid
sequenceDiagram
    actor CorpStaff as 団体事務担当<br>／企業管理者
    participant System as 給付金請求手続き<br>サービス

    CorpStaff->>System: ログイン・企業管理画面にアクセス
    System-->>CorpStaff: 自社従業員の請求一覧を表示
    Note over CorpStaff,System: 要配慮個人情報はマスキング表示<br>（傷病名・手術名等は非表示）<br>※査定・支払ステータスは既存査定・支払システムから<br>連携された情報を表示

    opt フィルタリング
        CorpStaff->>System: ステータス・請求種別・期間でフィルタ
        System-->>CorpStaff: フィルタ結果を表示
    end

    CorpStaff->>System: 特定の請求の詳細を選択
    System-->>CorpStaff: 請求詳細・ステータス遷移履歴を表示
    Note over CorpStaff,System: 表示内容：<br>・請求番号・請求日<br>・請求種別・ステータス<br>・ステータス遷移履歴<br>・添付書類数

    opt 企業管理者の場合
        CorpStaff->>System: 月次レポート（DN-60）をダウンロード
        System-->>CorpStaff: 月次請求状況レポートPDF

        CorpStaff->>System: 四半期レポート（DN-61）をダウンロード
        System-->>CorpStaff: 四半期給付金支払報告書PDF
    end
```
