# L2シーケンス図：UC-01 給付金支払請求（入院・手術・通院）

## ユースケース概要
団体従業員（被保険者）が事故情報・傷病情報を入力し、必要書類をアップロードして入院・手術・通院の給付金支払請求を行う。

## 参照
- L1シーケンス: D2.system-requirements/l1-sequence/l1-sequence-UC01.md
- C4L2: D3.system-design/c4model-level2.md

## 関連機能
FN-01, FN-02, FN-03, FN-04, FN-05, FN-06, FN-07, FN-09

## シーケンス図

```mermaid
sequenceDiagram
    actor Employee as 従業員
    participant SPA as フロントエンド<br>（S3）
    participant API as バックエンド<br>（ECS）
    participant DB as データベース<br>（RDS）
    participant Contract as 契約管理<br>システム

    Employee->>SPA: 請求入力画面にアクセス
    SPA->>API: 契約情報を取得
    API->>Contract: 被保険者の契約情報取得
    Contract-->>API: 契約情報（保険種類・保障内容・保険金額）
    API-->>SPA: 請求可能な給付金種類を表示

    Employee->>SPA: 請求種別選択・事故情報・傷病情報を入力

    opt 一時保存
        SPA->>API: 下書き保存
        API->>DB: 請求データを保存（ステータス: DRAFT）
        API-->>SPA: 下書き保存完了
    end

    Employee->>SPA: 必要書類をアップロード
    SPA->>API: 書類をアップロード
    API->>DB: 書類メタデータを保存
    API-->>SPA: アップロード完了

    Employee->>SPA: 振込先口座情報を入力
    Employee->>SPA: 請求内容確認・提出
    SPA->>API: 請求を提出
    API->>DB: ステータスを更新（DRAFT → PENDING_APPROVAL）
    API-->>SPA: 請求入力完了画面表示
```
