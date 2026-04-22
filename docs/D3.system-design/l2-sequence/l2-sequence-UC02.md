# L2シーケンス図：UC-02 給付金支払請求（死亡保険金）

## ユースケース概要
遺族（受取人）または団体事務担当が、死亡保険金の請求に必要な情報入力・書類提出を行う。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC02.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-01, FN-02, FN-03, FN-04, FN-05, FN-06, FN-07, FN-08, FN-09

## UC-01との差分

UC-02は基本フローがUC-01と共通です。以下に差分のみ記載します。

| 項目 | UC-01（入院・手術・通院） | UC-02（死亡保険金） |
|---|---|---|
| 請求者 | 被保険者本人 | 遺族 or 団体事務担当 |
| 追加入力 | --- | FN-08: 受取人情報入力 |
| 受取人テーブル | 使用しない（本人受取） | 受取人データを登録 |
| 必要書類 | 診断書・入院証明書等 | 死亡診断書・住民票除票・戸籍謄本等 |
| 振り分け先 | 査定担当者 | 上級査定担当者（自動） |

## シーケンス図

```mermaid
sequenceDiagram
    actor Requester as 遺族 / 団体事務担当
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）

    Requester->>SPA: 請求入力画面にアクセス
    SPA->>API: 被保険者の契約情報を取得
    API-->>SPA: 請求可能な給付金種類を表示

    Requester->>SPA: 請求種別選択・事故情報・死亡情報を入力

    opt 一時保存
        SPA->>API: 下書き保存
        API->>DB: 請求データを保存（ステータス: DRAFT）
        API-->>SPA: 下書き保存完了
    end

    Requester->>SPA: 受取人情報を入力
    SPA->>API: 受取人情報を登録
    API->>DB: 受取人データを保存（種別: 遺族/企業/債権者）
    API-->>SPA: 登録完了

    Requester->>SPA: 必要書類をアップロード（死亡診断書・戸籍謄本等）
    SPA->>API: 書類をアップロード
    API->>DB: 書類メタデータを保存
    API-->>SPA: アップロード完了

    Requester->>SPA: 振込先口座情報を入力
    Requester->>SPA: 請求内容確認・提出
    SPA->>API: 請求を提出
    API->>DB: ステータスを更新（DRAFT → PENDING_APPROVAL）
    API-->>SPA: 請求入力完了画面表示
```
