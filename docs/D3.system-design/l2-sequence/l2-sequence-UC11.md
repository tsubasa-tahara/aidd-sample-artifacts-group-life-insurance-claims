# L2シーケンス図：UC-11 請求進捗管理（企業）

## ユースケース概要
団体事務担当・企業管理者が自社従業員の請求一覧・進捗状況を確認する。要配慮個人情報はマスキング処理され、ステータスフィルタ・検索・ソートで絞り込みが可能。企業管理者は集計レポートも利用できる。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC11.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-25

## シーケンス図

```mermaid
sequenceDiagram
    actor CorpStaff as 団体事務担当<br>／企業管理者
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    CorpStaff->>SPA: 企業管理画面にアクセス
    SPA->>API: 企業別請求一覧を取得
    API->>DB: 自社スコープで請求一覧を取得
    Note over API,DB: テナント分離による自社データスコープ制限
    DB-->>API: 請求レコード一覧
    API-->>SPA: 請求一覧（要配慮個人情報はマスキング済み）
    SPA-->>CorpStaff: 請求一覧を表示

    opt フィルタリング・検索
        CorpStaff->>SPA: ステータス・請求種別・期間でフィルタ
        SPA->>API: フィルタ条件付きで請求一覧を取得
        API->>DB: フィルタ条件で請求を検索
        DB-->>API: フィルタ結果
        API-->>SPA: フィルタ結果
        SPA-->>CorpStaff: フィルタ結果を表示
    end

    opt 企業管理者：集計レポート
        CorpStaff->>SPA: 集計レポート表示を要求
        SPA->>API: 集計レポートを取得
        API->>DB: 月次・四半期集計データを取得
        DB-->>API: 集計結果（件数・支払金額）
        API-->>SPA: 集計レポート
        SPA-->>CorpStaff: 集計レポートを表示
    end
```
