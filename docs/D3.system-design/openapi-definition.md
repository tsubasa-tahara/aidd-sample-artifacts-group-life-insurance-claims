# OpenAPI定義書

## 概要

本書は、企業保険給付金請求手続きサービスのREST API仕様をOpenAPI 3.0形式で定義します。
L2シーケンス図（UC-01〜UC-15）で識別された全APIエンドポイントを網羅し、ER図（物理データモデル）に基づくリクエスト/レスポンススキーマを定義します。

:::note 実装スタック

本API仕様は言語非依存ですが、サーバーサイド実装は **Java 25 + Spring Boot 3.5** を採用します。
データアクセスは **Spring Data JPA + Hibernate**、エラーレスポンスは Spring の `ProblemDetail`（RFC 7807）を使用してレスポンスを生成します。
詳細なコーディング規約は `D3.system-design/demo/coding-guideline.md` を参照してください。

:::

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| C4モデル レベル2 | D3.system-design/c4model-level2.md |
| ER図（物理データモデル） | D3.system-design/er-diagram.md |
| L2シーケンス図 | D3.system-design/l2-sequence/*.md |
| 機能要件定義書 | D2.system-requirements/functional-requirement.md |
| アプリケーション・アーキテクチャBP | D2.system-requirements/application-architecture-blueprint.md |
| セキュリティ・アーキテクチャBP | D2.system-requirements/security-architecture-blueprint.md |

## D1要件トレーサビリティ

D1プロダクト要件（F-*）と D3設計（FN-*・画面・APIエンドポイント）の対応を以下に示します。

| D1 要件ID | D1 要件名 | D3 FN-* | D3 画面 | D3 APIエンドポイント |
|---|---|---|---|---|
| F-01-01 | 事故情報入力 | FN-01 | SCR-02 | POST /claims |
| F-01-02 | 契約情報取得 | FN-02 | SCR-02 | GET /claims/new |
| F-01-03 | 入力バリデーション | FN-03 | SCR-02 | POST /claims/\{id\}/submit |
| F-01-04 | 一時保存・再開 | FN-04 | SCR-02 | POST /claims, PUT /claims/\{id\} |
| F-01-05 | 必要書類判定・アップロード | FN-05, FN-06 | SCR-03 | GET /master/document-requirements |
| F-01-06 | 受取人情報入力（死亡保険金） | FN-01 | SCR-02 | POST /claims |
| F-01-07 | マルウェアスキャン | FN-07 | - | （内部処理） |
| F-02-01 | 承認待ち一覧 | FN-10 | SCR-10 | GET /approvals/pending |
| F-02-02 | 承認・差戻し | FN-11 | SCR-11 | POST /approvals/\{claimId\}/approve, POST /approvals/\{claimId\}/reject |
| F-02-03 | 自動提出 | FN-12 | - | （承認後自動処理） |
| F-02-04 | 差戻し通知 | FN-28 | - | （notification-worker: DN-31） |
| F-02-05 | 要配慮個人情報マスキング | FN-13 | SCR-10, SCR-11 | GET /claims/\{id\} |
| F-03-01 | 請求受付・採番・通知 | FN-14 | SCR-20 | （自動処理: DN-41, DN-50） |
| F-03-02 | 受付時整合性チェック | FN-15 | - | （自動処理） |
| F-03-03 | ワークキュー振り分け | FN-16 | SCR-20 | GET /work-queue |
| F-04-01 | 書類確認 | FN-17 | SCR-21 | GET /claims/\{id\}/documents |
| F-04-02 | OCR読取照合 | FN-18 | SCR-21 | （未実装） |
| F-04-03 | 書類差戻し・通知 | FN-19 | SCR-21 | POST /claims/\{id\}/documents/reject |
| F-04-04 | 書類再提出 | FN-20 | SCR-03 | （書類再提出フロー） |
| F-05-01 | 既存システムデータ連携 | FN-21 | SCR-22 | POST /claims/\{id\}/integrate |
| F-05-02 | 査定結果受信 | FN-22 | - | POST /webhooks/assessment-status |
| F-05-03 | 支払ステータス受信 | FN-22 | - | POST /webhooks/assessment-status |
| F-05-04 | 連携状況管理 | FN-21 | SCR-22 | GET /claims/\{id\}/integration-status |
| F-05-05 | 査定結果履歴 | FN-22, FN-29 | SCR-33 | GET /audit |
| F-06-01 | 支払完了通知 | FN-23, FN-28 | - | （notification-worker: DN-34, DN-46） |
| F-06-02 | 査定結果通知 | FN-23, FN-28 | - | （notification-worker: DN-33, DN-43〜45） |
| F-06-03 | 手続完了処理 | FN-22 | - | （status-polling-worker） |
| F-06-04 | 振込エラー通知 | FN-23, FN-28 | - | （notification-worker: DN-47） |
| F-07-01 | RBAC | FN-24, FN-30 | SCR-30 | GET /session, GET /users, PUT /users/\{id\}/roles |
| F-07-02 | KPIダッシュボード | FN-25 | SCR-31 | GET /dashboard/kpi |
| F-07-03 | 給付金マスタ管理 | FN-26 | SCR-32 | GET /master/benefit-types, POST /master/benefit-types/changes |
| F-07-04 | 企業管理画面 | FN-27 | SCR-12 | GET /corporate/claims, GET /corporate/reports/summary |

---

## 設計方針

| 項目 | 方針 | 根拠 |
|---|---|---|
| API形式 | RESTful API | ADR-APP-003 |
| バージョニング | URLパスによるバージョニング（`/api/v1/...`） | ADR-APP-003 |
| ページネーション | オフセットベースページネーション（page/limit） | ADR-APP-004 |
| エラーレスポンス | RFC 7807 (Problem Details for HTTP APIs) | ADR-APP-003 |
| 認証方式 | OIDC/SAML SSOトークン（Bearer Token） | ADR-SEC-001 |
| 認可方式 | RBAC（API Gatewayで一次検証、バックエンドで詳細検証） | ADR-SEC-002 |
| データ暗号化 | 要配慮個人情報はアプリケーション層で暗号化/復号 | ADR-SEC-003 |

---

## OpenAPI定義

```yaml
openapi: 3.0.3
info:
  title: 企業保険給付金請求手続きサービス API
  description: |
    Sample生命保険株式会社が提供する企業保険給付金請求手続きサービスのREST API仕様。

    全APIレスポンスは ApiResponse<T> ラッパー ({data: T, meta: {...}}) で返却される。

    ## 概要
    本APIは、団体保険の給付金請求に関わる以下のドメインの機能を提供します。

    - **claim**: 給付金請求の入力・一時保存・提出（FN-01〜FN-09）
    - **approval**: 団体事務担当による請求承認・差戻し（FN-10〜FN-13）
    - **document**: 提出書類の管理・OCR読取・書類確認（FN-17〜FN-20）
    - **integration**: 既存査定・支払システムとのデータ連携（FN-21〜FN-23）
    - **master**: 給付金種類・必要書類等のマスタ管理（FN-26）
    - **auth**: ユーザー・権限管理（FN-24, FN-30）
    - **reporting**: ダッシュボード・KPI・企業レポート（FN-25, FN-27）
    - **webhook**: 既存査定・支払システムからのステータス受信（FN-22）
    - **notification**: 通知管理（FN-28）

    ## 認証方式
    既存ポータル（Sample生命公式ホームページ）からのSSO連携により認証します。
    OIDC/SAMLトークンをBearerトークンとしてAuthorizationヘッダに付与してください。

    ## ページネーション
    一覧取得APIはオフセットベースページネーションを採用しています。
    `page`（0始まり、デフォルト0）と `limit`（デフォルト20）パラメータで取得範囲を指定してください。

    ## エラーレスポンス
    RFC 7807 (Problem Details for HTTP APIs) 形式で返却します。
  version: 1.0.0
  contact:
    name: 企業保険給付金請求手続きサービス 開発チーム

servers:
  - url: https://api.example.com/api/v1
    description: 本番環境
  - url: https://api.staging.example.com/api/v1
    description: ステージング環境
  - url: http://localhost:8080/api/v1
    description: ローカル開発環境

tags:
  - name: claim
    description: |
      給付金請求管理（claimモジュール）。
      従業員による請求入力・一時保存・提出、請求詳細取得、請求一覧取得を提供する。
      対応UC: UC-01, UC-02, UC-03
  - name: approval
    description: |
      請求承認管理（approvalモジュール）。
      団体事務担当による承認待ち一覧取得、承認・差戻し操作を提供する。
      対応UC: UC-04
  - name: document
    description: |
      書類管理（documentモジュール）。
      書類アップロード（署名付きURL発行）、書類一覧取得、OCR結果取得、
      書類確認・差戻し操作を提供する。
      対応UC: UC-01, UC-06, UC-07
  - name: integration
    description: |
      既存システム連携（integrationモジュール）。
      既存査定・支払システムへの請求データ連携、連携状況確認を提供する。
      対応UC: UC-08
  - name: master
    description: |
      マスタ管理（masterモジュール）。
      給付金種類マスタ、必要書類マスタ、手術給付倍率マスタ、ICD-10マスタの
      照会・登録・変更・承認を提供する。
      対応UC: UC-13
  - name: auth
    description: |
      認証・認可管理（authモジュール）。
      ユーザー一覧取得、役割変更、セッション管理を提供する。
      対応UC: UC-14
  - name: reporting
    description: |
      レポーティング（reportingモジュール）。
      企業向け請求一覧・集計レポート、社内向けダッシュボード・KPIを提供する。
      対応UC: UC-11, UC-12
  - name: webhook
    description: |
      Webhook受信（integrationモジュール）。
      既存査定・支払システムからの査定結果・支払ステータスを受信する。
      対応UC: UC-09, UC-10
  - name: notification
    description: |
      通知管理（notificationモジュール）。
      通知一覧取得、未読件数取得、既読更新を提供する。
      対応UC: UC-15

# ===========================================================================
# セキュリティ定義
# ===========================================================================
security:
  - BearerAuth: []

components:
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
      description: |
        既存ポータルからSSO連携で発行されたOIDC/SAMLトークン。
        API Gatewayでトークン検証・RBAC認可を実施後、
        バックエンドAPIに認証済みコンテキスト（ユーザーID・役割・企業ID）を転送する。

    WebhookApiKey:
      type: apiKey
      in: header
      name: X-API-Key
      description: |
        既存査定・支払システムからのWebhook認証用APIキー。
        クライアント証明書検証と併用する。

  # =========================================================================
  # 共通パラメータ
  # =========================================================================
  parameters:
    ClaimIdPath:
      name: id
      in: path
      required: true
      description: 給付金請求ID
      schema:
        type: integer
        format: int64

    DocumentIdPath:
      name: docId
      in: path
      required: true
      description: 提出書類ID
      schema:
        type: integer
        format: int64

    UserIdPath:
      name: id
      in: path
      required: true
      description: ユーザーID
      schema:
        type: integer
        format: int64

    ChangeIdPath:
      name: id
      in: path
      required: true
      description: マスタ変更申請ID
      schema:
        type: integer
        format: int64

    PageQuery:
      name: page
      in: query
      required: false
      description: |
        ページ番号（0始まり）。
        未指定の場合は 0（先頭ページ）。
      schema:
        type: integer
        minimum: 0
        default: 0

    LimitQuery:
      name: limit
      in: query
      required: false
      description: 1ページあたりの取得件数（デフォルト: 20、最大: 100）
      schema:
        type: integer
        minimum: 1
        maximum: 100
        default: 20

    StatusFilterQuery:
      name: status
      in: query
      required: false
      description: ステータスによるフィルタリング
      schema:
        type: string

  # =========================================================================
  # 共通レスポンススキーマ
  # =========================================================================
  schemas:
    # --- ページネーション ---
    PaginationMeta:
      type: object
      description: オフセットベースページネーション情報
      properties:
        page:
          type: integer
          description: 現在のページ番号（0始まり）
          example: 0
        limit:
          type: integer
          description: 1ページあたりの件数
          example: 20
        total_count:
          type: integer
          format: int64
          description: 条件に合致する全件数
          example: 245
        has_more:
          type: boolean
          description: 次ページが存在するかどうか
          example: true
      required:
        - page
        - limit
        - total_count
        - has_more

    # --- RFC 7807 エラー ---
    ProblemDetail:
      type: object
      description: RFC 7807 Problem Details for HTTP APIs
      properties:
        type:
          type: string
          format: uri
          description: エラー種別を識別するURI
          example: "https://api.example.com/problems/validation-error"
        title:
          type: string
          description: エラーの概要
          example: "バリデーションエラー"
        status:
          type: integer
          description: HTTPステータスコード
          example: 422
        detail:
          type: string
          description: エラーの詳細説明
          example: "入力内容に不備があります。"
        instance:
          type: string
          format: uri
          description: エラーが発生したリクエストを識別するURI
          example: "/api/v1/claims/123"
        errors:
          type: array
          description: フィールド単位のバリデーションエラー（422の場合）
          items:
            $ref: '#/components/schemas/FieldError'
      required:
        - type
        - title
        - status

    FieldError:
      type: object
      properties:
        field:
          type: string
          description: エラーのあるフィールド名
          example: "accident_date"
        message:
          type: string
          description: エラーメッセージ
          example: "事故日は保険の責任開始日以降の日付を入力してください"
        code:
          type: string
          description: エラーコード
          example: "INVALID_DATE_RANGE"
      required:
        - field
        - message

    # =======================================================================
    # claim ドメイン
    # =======================================================================
    ClaimNewResponse:
      type: object
      description: 請求入力画面初期化レスポンス（契約情報＋請求可能給付金種類）
      properties:
        contract:
          $ref: '#/components/schemas/ContractInfo'
        available_benefit_types:
          type: array
          items:
            $ref: '#/components/schemas/BenefitTypeSummary'
      required:
        - contract
        - available_benefit_types

    ContractInfo:
      type: object
      description: 契約管理システムから取得した契約情報
      properties:
        external_contract_id:
          type: string
          description: 契約管理システム上の契約ID
          example: "CTR-2025-001234"
        insurance_type:
          type: string
          enum:
            - GROUP_TERM
            - COMPREHENSIVE_WELFARE
            - GROUP_CREDIT
          description: 保険種類
        coverage:
          type: object
          description: 保障内容
          properties:
            hospitalization:
              type: boolean
            surgery:
              type: boolean
            outpatient:
              type: boolean
            death:
              type: boolean
            high_disability:
              type: boolean
        insurance_amount:
          type: number
          description: 保険金額
          example: 10000000
        daily_benefit_amount:
          type: number
          description: 給付日額
          example: 5000
        effective_date:
          type: string
          format: date
          description: 責任開始日
          example: "2024-04-01"
        is_valid:
          type: boolean
          description: 契約有効性
          example: true
      required:
        - external_contract_id
        - insurance_type
        - coverage
        - is_valid

    BenefitTypeSummary:
      type: object
      description: 給付金種類サマリ
      properties:
        id:
          type: integer
          format: int64
        benefit_code:
          type: string
          example: "BT-HOSP-01"
        benefit_name:
          type: string
          example: "入院給付金"
        claim_type:
          type: string
          enum:
            - HOSPITALIZATION
            - SURGERY
            - OUTPATIENT
            - DEATH
            - HIGH_DISABILITY
        payment_event:
          type: string
          description: 支払事由の説明
      required:
        - id
        - benefit_code
        - benefit_name
        - claim_type

    CreateClaimRequest:
      type: object
      description: 給付金請求作成リクエスト（下書き保存 / 提出）
      properties:
        benefit_type_id:
          type: integer
          format: int64
          description: 給付金種類マスタID
        claim_type:
          type: string
          enum:
            - HOSPITALIZATION
            - SURGERY
            - OUTPATIENT
            - DEATH
            - HIGH_DISABILITY
          description: 請求種別
        status:
          type: string
          enum:
            - DRAFT
          description: 下書き保存の場合 DRAFT を指定
          default: DRAFT
        accident_info:
          $ref: '#/components/schemas/AccidentInfoInput'
        beneficiary:
          $ref: '#/components/schemas/BeneficiaryInput'
        bank_account:
          $ref: '#/components/schemas/BankAccountInput'
        external_contract_id:
          type: string
          description: 契約管理システム上の契約ID
      required:
        - benefit_type_id
        - claim_type

    AccidentInfoInput:
      type: object
      description: 事故情報入力
      properties:
        accident_date:
          type: string
          format: date
          description: 事故日（発生日）。過去日のみ、責任開始日以降。
          example: "2026-01-15"
        accident_cause_type:
          type: string
          enum:
            - ILLNESS
            - ACCIDENT
          description: 事故原因種別
        accident_cause_detail:
          type: string
          description: 事故原因詳細
          maxLength: 2000
        disease_name:
          type: string
          description: 傷病名
          maxLength: 500
        icd10_code:
          type: string
          description: ICD-10コード
          maxLength: 10
          example: "K35.0"
        surgery_name:
          type: string
          description: 手術名（手術給付金請求時必須）
          maxLength: 500
        surgery_code:
          type: string
          description: Kコード（手術コード）
          maxLength: 20
        surgery_date:
          type: string
          format: date
          description: 手術日
        hospitalization_start_date:
          type: string
          format: date
          description: 入院開始日（入院給付金請求時必須）
        hospitalization_end_date:
          type: string
          format: date
          description: 入院終了日
        is_continuing_hospitalization:
          type: boolean
          description: 継続入院フラグ
          default: false
        outpatient_start_date:
          type: string
          format: date
          description: 通院開始日（通院給付金請求時必須）
        outpatient_end_date:
          type: string
          format: date
          description: 通院終了日
        outpatient_days:
          type: integer
          minimum: 1
          description: 通院実日数
        death_date:
          type: string
          format: date
          description: 死亡日（死亡保険金請求時必須）
        death_cause:
          type: string
          description: 死亡原因
          maxLength: 2000
      required:
        - accident_date
        - accident_cause_type

    BeneficiaryInput:
      type: object
      description: 受取人情報入力（死亡保険金請求時必須）
      properties:
        beneficiary_type:
          type: string
          enum:
            - SELF
            - FAMILY
            - CORPORATE
            - CREDITOR
          description: 受取人種別
        name:
          type: string
          description: 受取人氏名
          maxLength: 200
        relationship:
          type: string
          description: 被保険者との続柄
          maxLength: 50
        address:
          type: string
          description: 住所
          maxLength: 500
        phone_number:
          type: string
          description: 電話番号
          maxLength: 20
        bank_account:
          $ref: '#/components/schemas/BankAccountInput'
      required:
        - beneficiary_type
        - name

    BankAccountInput:
      type: object
      description: 振込先口座情報
      properties:
        bank_code:
          type: string
          description: 金融機関コード
          maxLength: 4
          example: "0001"
        branch_code:
          type: string
          description: 支店コード
          maxLength: 3
          example: "001"
        account_type:
          type: string
          enum:
            - ORDINARY
            - CURRENT
          description: 口座種別
        account_number:
          type: string
          description: 口座番号（7桁数字）
          pattern: "^[0-9]{7}$"
          example: "1234567"
        account_holder_name:
          type: string
          description: 口座名義
          maxLength: 200
      required:
        - bank_code
        - branch_code
        - account_type
        - account_number
        - account_holder_name

    BenefitClaimResponse:
      type: object
      description: 給付金請求レスポンス
      properties:
        id:
          type: integer
          format: int64
        claim_number:
          type: string
          description: 請求番号（受付後に採番）
          example: "2026-000001"
        user_id:
          type: integer
          format: int64
        corporate_client_id:
          type: integer
          format: int64
        benefit_type:
          $ref: '#/components/schemas/BenefitTypeSummary'
        claim_type:
          type: string
          enum:
            - HOSPITALIZATION
            - SURGERY
            - OUTPATIENT
            - DEATH
            - HIGH_DISABILITY
        status:
          type: string
          description: 請求ステータス
          enum:
            - DRAFT
            - PENDING_APPROVAL
            - REJECTED
            - PENDING_SUBMISSION
            - RECEIVED
            - DOCUMENT_CHECK
            - DOCUMENT_REJECTED
            - SENT_TO_LEGACY
            - ASSESSMENT_IN_PROGRESS
            - PAYMENT_APPROVED
            - PAYMENT_COMPLETED
            - PAYMENT_REJECTED
            - PAYMENT_ON_HOLD
            - TRANSFER_ERROR
            - CLAIM_ON_HOLD
        accident_info:
          $ref: '#/components/schemas/AccidentInfoResponse'
        beneficiary:
          $ref: '#/components/schemas/BeneficiaryResponse'
        bank_account:
          $ref: '#/components/schemas/BankAccountResponse'
        documents:
          type: array
          items:
            $ref: '#/components/schemas/SubmittedDocumentSummary'
        status_history:
          type: array
          items:
            $ref: '#/components/schemas/ClaimStatusHistoryEntry'
        version:
          type: integer
          description: 楽観的排他制御用バージョン
        created_at:
          type: string
          format: date-time
        updated_at:
          type: string
          format: date-time
      required:
        - id
        - claim_type
        - status
        - created_at
        - updated_at

    AccidentInfoResponse:
      type: object
      description: 事故情報レスポンス
      properties:
        id:
          type: integer
          format: int64
        accident_date:
          type: string
          format: date
        accident_cause_type:
          type: string
          enum: [ILLNESS, ACCIDENT]
        accident_cause_detail:
          type: string
        disease_name:
          type: string
          description: 傷病名（要配慮個人情報。権限に応じてマスキング）
        icd10_code:
          type: string
        surgery_name:
          type: string
          description: 手術名（要配慮個人情報。権限に応じてマスキング）
        surgery_code:
          type: string
        surgery_date:
          type: string
          format: date
        hospitalization_start_date:
          type: string
          format: date
        hospitalization_end_date:
          type: string
          format: date
        is_continuing_hospitalization:
          type: boolean
        outpatient_start_date:
          type: string
          format: date
        outpatient_end_date:
          type: string
          format: date
        outpatient_days:
          type: integer
        death_date:
          type: string
          format: date
        death_cause:
          type: string

    BeneficiaryResponse:
      type: object
      description: 受取人情報レスポンス
      properties:
        id:
          type: integer
          format: int64
        beneficiary_type:
          type: string
          enum: [SELF, FAMILY, CORPORATE, CREDITOR]
        name:
          type: string
        relationship:
          type: string
        address:
          type: string
        phone_number:
          type: string
        bank_account:
          $ref: '#/components/schemas/BankAccountResponse'

    BankAccountResponse:
      type: object
      description: 口座情報レスポンス（マスキング済み）
      properties:
        bank_code:
          type: string
          description: 金融機関コード
          example: "0001"
        branch_code:
          type: string
          example: "001"
        account_type:
          type: string
          enum: [ORDINARY, CURRENT]
        account_number_masked:
          type: string
          description: 口座番号（下4桁以外マスキング）
          example: "***4567"
        account_holder_name:
          type: string

    ClaimListResponse:
      type: object
      description: 給付金請求一覧レスポンス
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/ClaimListItem'
        pagination:
          $ref: '#/components/schemas/PaginationMeta'
      required:
        - items
        - pagination

    ClaimListItem:
      type: object
      description: 給付金請求一覧項目
      properties:
        id:
          type: integer
          format: int64
        claim_number:
          type: string
        claim_type:
          type: string
          enum:
            - HOSPITALIZATION
            - SURGERY
            - OUTPATIENT
            - DEATH
            - HIGH_DISABILITY
        status:
          type: string
        benefit_type_name:
          type: string
        accident_date:
          type: string
          format: date
        disease_name:
          type: string
          description: 傷病名（権限に応じてマスキング。団体事務担当にはマスキング済みで返却。NFR-SE-52）
        created_at:
          type: string
          format: date-time
        updated_at:
          type: string
          format: date-time
      required:
        - id
        - claim_type
        - status
        - created_at

    ClaimStatusHistoryEntry:
      type: object
      description: ステータス履歴エントリ
      properties:
        id:
          type: integer
          format: int64
        previous_status:
          type: string
          nullable: true
        new_status:
          type: string
        changed_by:
          type: integer
          format: int64
          nullable: true
          description: 変更者のuser_id（システム自動変更はnull）
        change_reason:
          type: string
          nullable: true
        created_at:
          type: string
          format: date-time

    SubmitClaimResponse:
      type: object
      description: 請求提出レスポンス
      properties:
        id:
          type: integer
          format: int64
        claim_number:
          type: string
          nullable: true
        status:
          type: string
          example: "PENDING_APPROVAL"
        submitted_at:
          type: string
          format: date-time
      required:
        - id
        - status
        - submitted_at

    # =======================================================================
    # document ドメイン
    # =======================================================================
    UploadUrlRequest:
      type: object
      description: 署名付きURLリクエスト
      properties:
        document_category:
          type: string
          enum:
            - MEDICAL_CERT
            - HOSPITALIZATION_CERT
            - SURGERY_CERT
            - DEATH_CERT
            - ACCIDENT_CERT
            - ID_DOCUMENT
            - OTHER
          description: 書類カテゴリ
        file_name:
          type: string
          description: アップロードファイル名
          example: "diagnosis_certificate.pdf"
        mime_type:
          type: string
          description: MIMEタイプ
          enum:
            - image/jpeg
            - image/png
            - application/pdf
          example: "application/pdf"
        file_size:
          type: integer
          format: int64
          description: ファイルサイズ（バイト）。最大10MB。
          maximum: 10485760
      required:
        - document_category
        - file_name
        - mime_type
        - file_size

    UploadUrlResponse:
      type: object
      description: 署名付きURLレスポンス
      properties:
        document_id:
          type: integer
          format: int64
          description: 登録された書類ID
        upload_url:
          type: string
          format: uri
          description: 署名付きアップロードURL（隔離バケット宛）。有効期限15分。
        expires_at:
          type: string
          format: date-time
          description: 署名付きURLの有効期限
      required:
        - document_id
        - upload_url
        - expires_at

    DocumentUploadedNotification:
      type: object
      description: アップロード完了通知リクエスト
      properties:
        file_size:
          type: integer
          format: int64
          description: 実際にアップロードされたファイルサイズ
      required:
        - file_size

    SubmittedDocumentSummary:
      type: object
      description: 提出書類サマリ
      properties:
        id:
          type: integer
          format: int64
        document_category:
          type: string
          enum:
            - MEDICAL_CERT
            - HOSPITALIZATION_CERT
            - SURGERY_CERT
            - DEATH_CERT
            - ACCIDENT_CERT
            - ID_DOCUMENT
            - OTHER
        file_name:
          type: string
        file_size:
          type: integer
          format: int64
        mime_type:
          type: string
        malware_scan_status:
          type: string
          enum: [PENDING, CLEAN, INFECTED]
        review_status:
          type: string
          enum: [UNREVIEWED, REVIEWED, DEFICIENT]
        is_replaced:
          type: boolean
        created_at:
          type: string
          format: date-time

    SubmittedDocumentDetail:
      type: object
      description: 提出書類詳細レスポンス（閲覧URL付き）
      properties:
        id:
          type: integer
          format: int64
        document_category:
          type: string
        file_name:
          type: string
        file_size:
          type: integer
          format: int64
        mime_type:
          type: string
        malware_scan_status:
          type: string
        review_status:
          type: string
        view_url:
          type: string
          format: uri
          description: 書類閲覧用署名付きURL。有効期限30分。
        view_url_expires_at:
          type: string
          format: date-time
        ocr_status:
          type: string
          enum: [PENDING, COMPLETED, FAILED]
          description: OCR処理状況
        review_result:
          $ref: '#/components/schemas/DocumentReviewResult'
        created_at:
          type: string
          format: date-time

    DocumentListResponse:
      type: object
      description: 書類一覧レスポンス
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/SubmittedDocumentDetail'
      required:
        - items

    OcrResultResponse:
      type: object
      description: OCR読取結果レスポンス
      properties:
        id:
          type: integer
          format: int64
        submitted_document_id:
          type: integer
          format: int64
        ocr_status:
          type: string
          enum: [PENDING, COMPLETED, FAILED]
        extracted_disease_name:
          type: string
          nullable: true
          description: OCR抽出傷病名
        extracted_hospitalization_start:
          type: string
          format: date
          nullable: true
        extracted_hospitalization_end:
          type: string
          format: date
          nullable: true
        extracted_surgery_name:
          type: string
          nullable: true
        match_result:
          type: object
          description: |
            請求入力内容との照合結果。
            項目ごとに match/mismatch/unverifiable を返却。
          additionalProperties:
            type: object
            properties:
              status:
                type: string
                enum: [MATCH, MISMATCH, UNVERIFIABLE]
              input_value:
                type: string
              ocr_value:
                type: string
        processed_at:
          type: string
          format: date-time
          nullable: true

    DocumentReviewRequest:
      type: object
      description: 書類確認結果登録リクエスト
      properties:
        review_status:
          type: string
          enum:
            - CONFIRMED
            - DEFICIENT
          description: 確認結果
        review_comment:
          type: string
          description: 確認コメント
          maxLength: 2000
      required:
        - review_status

    DocumentReviewResult:
      type: object
      description: 書類確認結果
      properties:
        review_status:
          type: string
          enum: [CONFIRMED, DEFICIENT]
        reviewer_id:
          type: integer
          format: int64
        review_comment:
          type: string
        reviewed_at:
          type: string
          format: date-time

    DocumentRejectRequest:
      type: object
      description: 書類差戻しリクエスト
      properties:
        rejection_reason:
          type: string
          description: 差戻し理由（不足書類・記載不備・画像不鮮明等）
          maxLength: 2000
        deficient_document_ids:
          type: array
          items:
            type: integer
            format: int64
          description: 不備のある書類IDの配列
      required:
        - rejection_reason

    # =======================================================================
    # approval ドメイン
    # =======================================================================
    ApprovalPendingListResponse:
      type: object
      description: 承認待ち請求一覧レスポンス
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/ClaimListItem'
        pagination:
          $ref: '#/components/schemas/PaginationMeta'
      required:
        - items
        - pagination

    ApprovalActionRequest:
      type: object
      description: 承認アクションリクエスト（承認時はbodyなし、差戻し時は理由必須）
      properties:
        rejection_reason:
          type: string
          description: 差戻し理由（差戻し時のみ必須）
          maxLength: 2000

    ApprovalResultResponse:
      type: object
      description: 承認/差戻し結果レスポンス
      properties:
        id:
          type: integer
          format: int64
          description: 承認記録ID
        benefit_claim_id:
          type: integer
          format: int64
        approval_result:
          type: string
          enum: [APPROVED, REJECTED]
        new_claim_status:
          type: string
          description: 承認後の請求ステータス
        approved_at:
          type: string
          format: date-time
      required:
        - id
        - benefit_claim_id
        - approval_result
        - new_claim_status
        - approved_at

    # =======================================================================
    # integration ドメイン
    # =======================================================================
    IntegrationStartResponse:
      type: object
      description: 既存システム連携開始レスポンス
      properties:
        integration_id:
          type: integer
          format: int64
        benefit_claim_id:
          type: integer
          format: int64
        integration_status:
          type: string
          enum: [PENDING, IN_PROGRESS, COMPLETED, FAILED]
        started_at:
          type: string
          format: date-time
      required:
        - integration_id
        - benefit_claim_id
        - integration_status

    IntegrationStatusResponse:
      type: object
      description: 連携状況レスポンス
      properties:
        integration_id:
          type: integer
          format: int64
        benefit_claim_id:
          type: integer
          format: int64
        integration_status:
          type: string
          enum: [PENDING, IN_PROGRESS, COMPLETED, FAILED]
        retry_count:
          type: integer
        max_retries:
          type: integer
        last_error_message:
          type: string
          nullable: true
        sent_at:
          type: string
          format: date-time
          nullable: true
        completed_at:
          type: string
          format: date-time
          nullable: true

    # =======================================================================
    # webhook ドメイン
    # =======================================================================
    AssessmentStatusWebhookRequest:
      type: object
      description: |
        既存査定・支払システムからの査定結果/支払ステータスWebhookリクエスト。
        署名検証と冪等性チェック（external_reference_id）を実施する。
      properties:
        external_reference_id:
          type: string
          description: 既存システム側のトランザクションID（冪等性キー）
          example: "LEGACY-TXN-2026-00001"
        claim_number:
          type: string
          description: 請求番号
          example: "2026-000001"
        received_status:
          type: string
          enum:
            - FULL_PAYMENT
            - REDUCED_PAYMENT
            - REJECTED
            - ON_HOLD
            - PAYMENT_APPROVED
            - TRANSFER_IN_PROGRESS
            - PAYMENT_COMPLETED
            - TRANSFER_ERROR
          description: 査定結果/支払ステータス
        payment_amount:
          type: number
          format: decimal
          nullable: true
          description: 支払金額
          example: 150000.00
        payment_date:
          type: string
          format: date
          nullable: true
          description: 支払日（振込日）
        assessment_comment:
          type: string
          nullable: true
          description: 査定コメント（不支払理由・減額理由等）
        timestamp:
          type: string
          format: date-time
          description: 既存システム側でのイベント発生日時
      required:
        - external_reference_id
        - claim_number
        - received_status
        - timestamp

    WebhookAckResponse:
      type: object
      description: Webhook受信応答
      properties:
        received:
          type: boolean
          example: true
        external_reference_id:
          type: string
        processed:
          type: boolean
          description: 実際に処理されたか（冪等性で重複の場合はfalse）
      required:
        - received
        - external_reference_id
        - processed

    # =======================================================================
    # master ドメイン
    # =======================================================================
    BenefitTypeMaster:
      type: object
      description: 給付金種類マスタ
      properties:
        id:
          type: integer
          format: int64
        benefit_code:
          type: string
          example: "BT-HOSP-01"
        benefit_name:
          type: string
          example: "入院給付金"
        insurance_type:
          type: string
          enum: [GROUP_TERM, COMPREHENSIVE_WELFARE, GROUP_CREDIT]
        claim_type:
          type: string
          enum: [HOSPITALIZATION, SURGERY, OUTPATIENT, DEATH, HIGH_DISABILITY]
        payment_event:
          type: string
        payment_formula:
          type: string
        deductible_days:
          type: integer
          nullable: true
        max_payment_days:
          type: integer
          nullable: true
        effective_from:
          type: string
          format: date
        effective_to:
          type: string
          format: date
          nullable: true
        version:
          type: integer
        created_at:
          type: string
          format: date-time
        updated_at:
          type: string
          format: date-time

    BenefitTypeMasterListResponse:
      type: object
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/BenefitTypeMaster'
        pagination:
          $ref: '#/components/schemas/PaginationMeta'
      required:
        - items
        - pagination

    MasterChangeRequest:
      type: object
      description: マスタ変更申請リクエスト
      properties:
        target_table:
          type: string
          description: 対象テーブル名
          example: "benefit_type_master"
        target_record_id:
          type: integer
          format: int64
          description: 対象レコードID（INSERT時は0）
        change_type:
          type: string
          enum: [INSERT, UPDATE, DELETE]
          description: 変更種別
        change_payload:
          type: object
          description: 変更内容のJSON
          additionalProperties: true
      required:
        - target_table
        - change_type
        - change_payload

    MasterChangeApproval:
      type: object
      description: マスタ変更承認レコード
      properties:
        id:
          type: integer
          format: int64
        target_table:
          type: string
        target_record_id:
          type: integer
          format: int64
        change_type:
          type: string
          enum: [INSERT, UPDATE, DELETE]
        change_payload:
          type: object
          additionalProperties: true
        requested_by:
          type: integer
          format: int64
        first_approved_by:
          type: integer
          format: int64
          nullable: true
        second_approved_by:
          type: integer
          format: int64
          nullable: true
        approval_status:
          type: string
          enum: [PENDING, FIRST_APPROVED, APPROVED, REJECTED]
        rejected_reason:
          type: string
          nullable: true
        created_at:
          type: string
          format: date-time
        updated_at:
          type: string
          format: date-time

    RequiredDocumentMaster:
      type: object
      description: 必要書類マスタ
      properties:
        id:
          type: integer
          format: int64
        claim_type:
          type: string
        document_category:
          type: string
        document_name:
          type: string
        is_required:
          type: boolean
        condition_description:
          type: string
          nullable: true

    RequiredDocumentListResponse:
      type: object
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/RequiredDocumentMaster'
      required:
        - items

    SurgeryRateMaster:
      type: object
      description: 手術給付倍率マスタ
      properties:
        id:
          type: integer
          format: int64
        surgery_code:
          type: string
          description: Kコード
        surgery_name:
          type: string
        rate_multiplier:
          type: integer
          description: 給付倍率（10/20/40）
        effective_from:
          type: string
          format: date
        effective_to:
          type: string
          format: date
          nullable: true

    Icd10Entry:
      type: object
      description: ICD-10マスタエントリ
      properties:
        icd10_code:
          type: string
          example: "K35.0"
        disease_name_ja:
          type: string
          example: "急性虫垂炎"
        disease_name_en:
          type: string
          nullable: true
          example: "Acute appendicitis"
        category:
          type: string
          nullable: true

    Icd10SearchResponse:
      type: object
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/Icd10Entry'
      required:
        - items

    # =======================================================================
    # auth ドメイン
    # =======================================================================
    UserResponse:
      type: object
      description: ユーザー情報レスポンス
      properties:
        id:
          type: integer
          format: int64
        external_user_id:
          type: string
        corporate_client_id:
          type: integer
          format: int64
          nullable: true
        display_name:
          type: string
        email:
          type: string
          format: email
        is_active:
          type: boolean
        roles:
          type: array
          items:
            $ref: '#/components/schemas/RoleResponse'
        last_login_at:
          type: string
          format: date-time
          nullable: true
        created_at:
          type: string
          format: date-time

    RoleResponse:
      type: object
      description: 役割情報
      properties:
        id:
          type: integer
          format: int64
        role_code:
          type: string
          enum:
            - EMPLOYEE
            - CORP_STAFF
            - CORP_ADMIN
            - ASSESSOR
            - SENIOR_ASSESSOR
            - ASSESSOR_MGR_SECTION
            - ASSESSOR_MGR_DEPT
            - SYS_ADMIN
        role_name:
          type: string

    UserListResponse:
      type: object
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/UserResponse'
        pagination:
          $ref: '#/components/schemas/PaginationMeta'
      required:
        - items
        - pagination

    UpdateUserRolesRequest:
      type: object
      description: ユーザー役割変更リクエスト
      properties:
        role_ids:
          type: array
          items:
            type: integer
            format: int64
          description: 新しい役割IDの配列
      required:
        - role_ids

    SessionInfoResponse:
      type: object
      description: セッション情報レスポンス
      properties:
        user:
          $ref: '#/components/schemas/UserResponse'
        permissions:
          type: array
          items:
            type: string
          description: 現在のセッションで有効な権限一覧
        session_expires_at:
          type: string
          format: date-time
          description: セッション有効期限

    # =======================================================================
    # reporting ドメイン
    # =======================================================================
    CorporateClaimListResponse:
      type: object
      description: 企業向け請求一覧レスポンス（要配慮個人情報マスキング済み）
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/ClaimListItem'
        pagination:
          $ref: '#/components/schemas/PaginationMeta'
      required:
        - items
        - pagination

    CorporateReportSummary:
      type: object
      description: 企業向け集計レポート
      properties:
        period:
          type: string
          description: 集計期間の表示名
          example: "2026年Q1"
        period_start:
          type: string
          format: date
        period_end:
          type: string
          format: date
        total_claims:
          type: integer
          description: 総請求件数
        status_breakdown:
          type: object
          description: ステータス別件数
          additionalProperties:
            type: integer
        total_payment_amount:
          type: number
          format: decimal
          description: 支払総額
          example: 2500000.00
        monthly_trend:
          type: array
          items:
            type: object
            properties:
              month:
                type: string
                example: "2026-01"
              claims_count:
                type: integer
              payment_amount:
                type: number
                format: decimal

    DashboardKpiResponse:
      type: object
      description: ダッシュボードKPIレスポンス
      properties:
        reception:
          type: object
          description: 受付件数
          properties:
            today:
              type: integer
            this_month:
              type: integer
            this_fiscal_year:
              type: integer
        document_deficiency_rate:
          type: object
          description: 書類不備率
          properties:
            rate:
              type: number
              format: float
              description: 不備率（0.0〜1.0）
              example: 0.15
            deficient_count:
              type: integer
            total_checked_count:
              type: integer
        processing_time:
          type: object
          description: 書類確認所要日数
          properties:
            average_days:
              type: number
              format: float
            median_days:
              type: number
              format: float
        status_distribution:
          type: object
          description: ステータス別件数分布
          additionalProperties:
            type: integer
        cached_at:
          type: string
          format: date-time
          description: キャッシュ取得時刻（TTL=5分）

    # =======================================================================
    # notification ドメイン
    # =======================================================================
    NotificationListResponse:
      type: object
      description: 通知一覧レスポンス
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/NotificationEntry'
        pagination:
          $ref: '#/components/schemas/PaginationMeta'
        unread_count:
          type: integer
          description: 未読通知件数
      required:
        - items
        - pagination
        - unread_count

    NotificationEntry:
      type: object
      description: 通知エントリ
      properties:
        id:
          type: integer
          format: int64
        benefit_claim_id:
          type: integer
          format: int64
          nullable: true
        notification_code:
          type: string
          description: 通知コード（DN-30, DN-40等）
          example: "DN-30"
        notification_type:
          type: string
          enum: [EMAIL, IN_APP]
        subject:
          type: string
          nullable: true
        is_read:
          type: boolean
          description: 既読フラグ（システム内通知の場合）
        send_status:
          type: string
          enum: [PENDING, SENT, FAILED, RETRY]
        sent_at:
          type: string
          format: date-time
          nullable: true
        created_at:
          type: string
          format: date-time

    UnreadCountResponse:
      type: object
      properties:
        unread_count:
          type: integer
      required:
        - unread_count

    # =======================================================================
    # reception ドメイン（ワークキュー）
    # =======================================================================
    WorkQueueListResponse:
      type: object
      description: ワークキュー一覧レスポンス
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/WorkQueueItem'
        pagination:
          $ref: '#/components/schemas/PaginationMeta'
      required:
        - items
        - pagination

    WorkQueueItem:
      type: object
      description: ワークキュー項目
      properties:
        id:
          type: integer
          format: int64
        benefit_claim_id:
          type: integer
          format: int64
        claim_number:
          type: string
        claim_type:
          type: string
          enum: [HOSPITALIZATION, SURGERY, OUTPATIENT, DEATH, HIGH_DISABILITY]
        status:
          type: string
          description: 請求ステータス
        priority:
          type: string
          enum: [HIGH, MEDIUM, LOW]
          description: 優先度
        assignee_id:
          type: integer
          format: int64
          nullable: true
          description: 担当査定者のuser_id
        assignee_name:
          type: string
          nullable: true
          description: 担当査定者名
        received_at:
          type: string
          format: date-time
          description: 受付日時
        created_at:
          type: string
          format: date-time
      required:
        - id
        - benefit_claim_id
        - claim_type
        - status
        - received_at

    # =======================================================================
    # audit ドメイン（監査ログ検索）
    # =======================================================================
    AuditLogListResponse:
      type: object
      description: 監査ログ一覧レスポンス
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/AuditLogEntry'
        pagination:
          $ref: '#/components/schemas/PaginationMeta'
      required:
        - items
        - pagination

    AuditLogEntry:
      type: object
      description: 監査ログエントリ
      properties:
        id:
          type: integer
          format: int64
        user_id:
          type: integer
          format: int64
          nullable: true
          description: 操作者のuser_id（システム自動処理はnull）
        user_name:
          type: string
          nullable: true
        operation_type:
          type: string
          description: 操作種別
          example: "UPDATE"
        target_table:
          type: string
          description: 対象テーブル名
          example: "claim.benefit_claims"
        target_record_id:
          type: integer
          format: int64
          description: 対象レコードID
        target_claim_number:
          type: string
          nullable: true
          description: 対象請求番号（請求関連操作の場合）
        change_detail:
          type: object
          description: 変更前後の値（PIIフィールドはハッシュ化済み）
          additionalProperties: true
        ip_address:
          type: string
          nullable: true
        created_at:
          type: string
          format: date-time
      required:
        - id
        - operation_type
        - target_table
        - target_record_id
        - created_at

    # =======================================================================
    # reporting - 帳票
    # =======================================================================
    ReportResponse:
      type: object
      description: 帳票レスポンス
      properties:
        id:
          type: integer
          format: int64
        report_code:
          type: string
          description: 帳票コード（RPT-01〜RPT-04）
        report_name:
          type: string
        download_url:
          type: string
          format: uri
          description: PDF ダウンロード用署名付きURL
        download_url_expires_at:
          type: string
          format: date-time
        generated_at:
          type: string
          format: date-time

  # =========================================================================
  # 共通エラーレスポンス
  # =========================================================================
  responses:
    BadRequest:
      description: |
        400 Bad Request - リクエストの構文が不正
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetail'
          example:
            type: "https://api.example.com/problems/bad-request"
            title: "不正なリクエスト"
            status: 400
            detail: "リクエストボディのJSON形式が不正です。"

    Unauthorized:
      description: |
        401 Unauthorized - 認証が必要、またはトークンが無効/期限切れ
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetail'
          example:
            type: "https://api.example.com/problems/unauthorized"
            title: "認証エラー"
            status: 401
            detail: "SSOトークンが無効または期限切れです。再度ログインしてください。"

    Forbidden:
      description: |
        403 Forbidden - 認証済みだが権限不足
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetail'
          example:
            type: "https://api.example.com/problems/forbidden"
            title: "アクセス拒否"
            status: 403
            detail: "この操作を実行する権限がありません。"

    NotFound:
      description: |
        404 Not Found - 指定されたリソースが存在しない
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetail'
          example:
            type: "https://api.example.com/problems/not-found"
            title: "リソースが見つかりません"
            status: 404
            detail: "指定された請求ID 12345 は存在しません。"

    Conflict:
      description: |
        409 Conflict - 楽観的排他制御による競合
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetail'
          example:
            type: "https://api.example.com/problems/conflict"
            title: "更新競合"
            status: 409
            detail: "他のユーザーによりデータが更新されています。最新データを取得してから再度操作してください。"

    UnprocessableEntity:
      description: |
        422 Unprocessable Entity - バリデーションエラー
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetail'
          example:
            type: "https://api.example.com/problems/validation-error"
            title: "バリデーションエラー"
            status: 422
            detail: "入力内容に不備があります。"
            errors:
              - field: "accident_date"
                message: "事故日は保険の責任開始日以降の日付を入力してください"
                code: "INVALID_DATE_RANGE"
              - field: "hospitalization_end_date"
                message: "入院終了日は入院開始日以降の日付を入力してください"
                code: "INVALID_DATE_RANGE"

    InternalServerError:
      description: |
        500 Internal Server Error - サーバー内部エラー
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetail'
          example:
            type: "https://api.example.com/problems/internal-error"
            title: "サーバーエラー"
            status: 500
            detail: "サーバーで予期しないエラーが発生しました。しばらくしてから再度お試しください。"

# =============================================================================
# パス定義
# =============================================================================
paths:
  # ===========================================================================
  # claim モジュール
  # ===========================================================================

  /claims/new:
    get:
      tags: [claim]
      summary: 請求入力画面初期化
      operationId: getClaimInitData
      description: |
        契約管理システムから被保険者の契約情報を取得し、
        請求可能な給付金種類一覧と共に返却する。（FN-01, FN-02）

        L2シーケンス: UC-01 `GET /api/v1/claims/new`
      responses:
        '200':
          description: 契約情報と請求可能給付金種類
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ClaimNewResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /claims:
    post:
      tags: [claim]
      summary: 給付金請求作成（下書き保存）
      operationId: createClaim
      description: |
        給付金請求を新規作成する。status=DRAFTで一時保存。（FN-01, FN-04）

        L2シーケンス: UC-01 `POST /api/v1/claims`（status=DRAFT）
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateClaimRequest'
      responses:
        '201':
          description: 請求作成完了
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/BenefitClaimResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

    get:
      tags: [claim]
      summary: 自分の請求一覧取得
      operationId: listMyClaims
      description: |
        ログイン中の従業員自身の給付金請求一覧を取得する。
        下書き含む。オフセットベースページネーション。
      parameters:
        - $ref: '#/components/parameters/PageQuery'
        - $ref: '#/components/parameters/LimitQuery'
        - $ref: '#/components/parameters/StatusFilterQuery'
      responses:
        '200':
          description: 請求一覧
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ClaimListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /claims/\{id\}:
    get:
      tags: [claim]
      summary: 請求詳細取得
      operationId: getClaimDetail
      description: |
        給付金請求の詳細を取得する。
        権限に応じて要配慮個人情報のマスキングを適用する（NFR-SE-52）。（FN-10, FN-13）

        L2シーケンス: UC-04 `GET /api/v1/claims/\{id\}`
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '200':
          description: 請求詳細（書類閲覧URL付き）
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/BenefitClaimResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

    put:
      tags: [claim]
      summary: 請求内容更新
      operationId: updateClaim
      description: |
        下書き状態の請求内容を更新する（FN-04）。
        楽観的排他制御のため、リクエストbodyにversionを含める必要がある。
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              allOf:
                - $ref: '#/components/schemas/CreateClaimRequest'
                - type: object
                  properties:
                    version:
                      type: integer
                      description: 楽観的排他制御用バージョン
                  required:
                    - version
      responses:
        '200':
          description: 更新完了
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/BenefitClaimResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /claims/\{id\}/submit:
    post:
      tags: [claim]
      summary: 請求提出
      operationId: submitClaim
      description: |
        下書き状態の請求を提出する。
        サーバーサイドバリデーション（全項目）を実施し、
        ステータスをPENDING_APPROVALに遷移させる。
        DN-30（請求入力完了通知）・DN-40（承認依頼通知）を送信する。（FN-01, FN-03）

        L2シーケンス: UC-01 `POST /api/v1/claims/\{id\}/submit`
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '200':
          description: 提出完了
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/SubmitClaimResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /claims/\{id\}/status-history:
    get:
      tags: [claim]
      summary: 請求ステータス履歴取得
      operationId: getClaimStatusHistory
      description: |
        給付金請求のステータス遷移履歴を取得する。
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '200':
          description: ステータス履歴
          content:
            application/json:
              schema:
                type: object
                properties:
                  items:
                    type: array
                    items:
                      $ref: '#/components/schemas/ClaimStatusHistoryEntry'
                required:
                  - items
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # document モジュール
  # ===========================================================================

  /claims/\{id\}/documents:
    get:
      tags: [document]
      summary: 書類一覧取得
      operationId: listClaimDocuments
      description: |
        請求に紐づく提出書類一覧を取得する。
        各書類に対する閲覧用署名付きURLを含む。
        権限に応じて診断書等の要配慮書類は非表示。（FN-17）

        L2シーケンス: UC-06 `GET /api/v1/claims/\{id\}/documents`
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '200':
          description: 書類一覧（閲覧URL付き）
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/DocumentListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /claims/\{id\}/documents/\{docId\}/review:
    post:
      tags: [document]
      summary: 書類確認結果登録
      operationId: reviewDocument
      description: |
        査定担当者が書類の確認結果（CONFIRMED/DEFICIENT）を登録する。
        全書類の確認が完了した場合、請求ステータスを更新する。（FN-17）

        L2シーケンス: UC-06 `POST /api/v1/claims/\{id\}/documents/\{docId\}/review`
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
        - $ref: '#/components/parameters/DocumentIdPath'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/DocumentReviewRequest'
      responses:
        '200':
          description: 確認結果登録完了
          content:
            application/json:
              schema:
                type: object
                properties:
                  review_result:
                    $ref: '#/components/schemas/DocumentReviewResult'
                  all_documents_reviewed:
                    type: boolean
                    description: 全書類の確認が完了したか
                  new_claim_status:
                    type: string
                    nullable: true
                    description: 全書類確認完了時の新しい請求ステータス
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /claims/\{id\}/documents/reject:
    post:
      tags: [document]
      summary: 書類差戻し
      operationId: rejectDocuments
      description: |
        書類不備時に差戻しを行う。
        請求ステータスをDOCUMENT_REJECTEDに更新し、
        DN-32（書類不備通知/従業員向け）・DN-42（書類不備通知/団体事務担当向け）を送信する。（FN-19）

        L2シーケンス: UC-06 `POST /api/v1/claims/\{id\}/documents/reject`
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/DocumentRejectRequest'
      responses:
        '200':
          description: 差戻し完了
          content:
            application/json:
              schema:
                type: object
                properties:
                  rejection_id:
                    type: integer
                    format: int64
                  new_claim_status:
                    type: string
                    example: "DOCUMENT_REJECTED"
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # approval モジュール
  # ===========================================================================

  /approvals/pending:
    get:
      tags: [approval]
      summary: 承認待ち請求一覧取得
      operationId: listPendingApprovals
      description: |
        団体事務担当が承認待ちの請求一覧を取得する。
        RBAC: corporate_client_idによる自社データスコープ制限。
        要配慮個人情報はマスキング済み（NFR-SE-52）。（FN-10, FN-13）

        L2シーケンス: UC-04 `GET /api/v1/approvals/pending`
      parameters:
        - $ref: '#/components/parameters/PageQuery'
        - $ref: '#/components/parameters/LimitQuery'
      responses:
        '200':
          description: 承認待ち一覧（傷病名等マスキング済み）
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApprovalPendingListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /approvals/\{claimId\}/approve:
    post:
      tags: [approval]
      summary: 請求承認
      operationId: approveClaim
      description: |
        団体事務担当が請求を承認する。
        ステータスをPENDING_SUBMISSIONに遷移させ、
        DN-41（承認完了・受付待ち通知）を送信する。（FN-11）

        L2シーケンス: UC-04 `POST /api/v1/approvals/\{claimId\}/approve`
      parameters:
        - name: claimId
          in: path
          required: true
          description: 給付金請求ID
          schema:
            type: integer
            format: int64
      responses:
        '200':
          description: 承認完了
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApprovalResultResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /approvals/\{claimId\}/reject:
    post:
      tags: [approval]
      summary: 請求差戻し
      operationId: rejectClaim
      description: |
        団体事務担当が請求を差戻しする。
        ステータスをREJECTEDに遷移させ、
        DN-31（差戻し通知/従業員向け）を送信する。（FN-11）

        L2シーケンス: UC-04 `POST /api/v1/approvals/\{claimId\}/reject`
      parameters:
        - name: claimId
          in: path
          required: true
          description: 給付金請求ID
          schema:
            type: integer
            format: int64
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ApprovalActionRequest'
      responses:
        '200':
          description: 差戻し完了
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApprovalResultResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # integration モジュール
  # ===========================================================================

  /claims/\{id\}/integrate:
    post:
      tags: [integration]
      summary: 既存システム連携開始
      operationId: startLegacyIntegration
      description: |
        書類確認完了後、請求データおよび添付書類を既存査定・支払システムに連携する。
        連携依頼メッセージをキューに発行し、非同期で処理する。（FN-21）

        L2シーケンス: UC-08 `POST /api/v1/claims/\{id\}/integrate`
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '202':
          description: 連携処理受付完了（非同期処理開始）
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/IntegrationStartResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /claims/\{id\}/integration-status:
    get:
      tags: [integration]
      summary: 連携状況取得
      operationId: getIntegrationStatus
      description: |
        既存システムとの連携処理状況を取得する。
        リトライ回数・エラー情報を含む。
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '200':
          description: 連携状況
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/IntegrationStatusResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # webhook（既存システムからの受信）
  # ===========================================================================

  /webhooks/assessment-status:
    post:
      tags: [webhook]
      summary: 査定結果/支払ステータス受信
      operationId: receiveAssessmentStatus
      description: |
        既存査定・支払システムから査定結果（全額支払い・減額支払い・不支払い・支払保留）
        および支払ステータス（振込処理中・支払完了・振込エラー）を受信する。（FN-22, FN-23）

        以下の処理を実施する:
        1. ペイロード署名検証
        2. 冪等性チェック（external_reference_id重複確認）
        3. 受信ステータスに応じた請求ステータスマッピングと更新
        4. ステータス変更通知送信（DN-33〜DN-47）

        L2シーケンス: UC-09/UC-10 `POST /api/v1/webhooks/assessment-status`
      security:
        - WebhookApiKey: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AssessmentStatusWebhookRequest'
      responses:
        '200':
          description: Webhook受信完了
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/WebhookAckResponse'
        '400':
          $ref: '#/components/responses/BadRequest'
        '401':
          description: APIキー/クライアント証明書検証失敗
          content:
            application/problem+json:
              schema:
                $ref: '#/components/schemas/ProblemDetail'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # master モジュール
  # ===========================================================================

  /master/benefit-types:
    get:
      tags: [master]
      summary: 給付金種類マスタ一覧取得
      operationId: listBenefitTypes
      description: |
        給付金種類マスタ一覧を取得する。（FN-26）

        L2シーケンス: UC-13 `GET /api/v1/master/benefit-types`
      parameters:
        - $ref: '#/components/parameters/PageQuery'
        - $ref: '#/components/parameters/LimitQuery'
        - name: insurance_type
          in: query
          required: false
          description: 保険種類フィルタ
          schema:
            type: string
            enum: [GROUP_TERM, COMPREHENSIVE_WELFARE, GROUP_CREDIT]
        - name: claim_type
          in: query
          required: false
          description: 請求種別フィルタ
          schema:
            type: string
            enum: [HOSPITALIZATION, SURGERY, OUTPATIENT, DEATH, HIGH_DISABILITY]
        - name: effective_date
          in: query
          required: false
          description: 有効日（この日付時点で有効なマスタのみ取得）
          schema:
            type: string
            format: date
      responses:
        '200':
          description: 給付金種類マスタ一覧
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/BenefitTypeMasterListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /master/benefit-types/changes:
    post:
      tags: [master]
      summary: マスタ変更申請
      operationId: requestMasterChange
      description: |
        給付金種類マスタの変更を申請する。
        二重承認ワークフロー（AU-56）により、第一承認・第二承認を経て反映される。（FN-26）

        L2シーケンス: UC-13 `POST /api/v1/master/benefit-types/changes`
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MasterChangeRequest'
      responses:
        '201':
          description: 変更申請完了（承認待ち）
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/MasterChangeApproval'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /master/changes/\{id\}/first-approve:
    post:
      tags: [master]
      summary: マスタ変更第一承認
      operationId: firstApproveMasterChange
      description: |
        システム管理者がマスタ変更の第一承認を行う。（FN-26）

        L2シーケンス: UC-13 `POST /api/v1/master/changes/\{id\}/first-approve`
      parameters:
        - $ref: '#/components/parameters/ChangeIdPath'
      responses:
        '200':
          description: 第一承認完了
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/MasterChangeApproval'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /master/changes/\{id\}/second-approve:
    post:
      tags: [master]
      summary: マスタ変更第二承認
      operationId: secondApproveMasterChange
      description: |
        業務責任者がマスタ変更の第二承認を行い、マスタ変更を反映する。
        反映後、該当マスタのキャッシュを無効化する。（FN-26）

        L2シーケンス: UC-13 `POST /api/v1/master/changes/\{id\}/second-approve`
      parameters:
        - $ref: '#/components/parameters/ChangeIdPath'
      responses:
        '200':
          description: 第二承認完了・マスタ変更反映
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/MasterChangeApproval'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /master/document-requirements:
    get:
      tags: [master]
      summary: 必要書類マスタ取得
      operationId: listRequiredDocuments
      description: |
        請求種別に応じた必要書類マスタ一覧を取得する。（FN-05）
      parameters:
        - name: claim_type
          in: query
          required: true
          description: 請求種別
          schema:
            type: string
            enum: [HOSPITALIZATION, SURGERY, OUTPATIENT, DEATH, HIGH_DISABILITY]
      responses:
        '200':
          description: 必要書類マスタ一覧
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/RequiredDocumentListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # auth モジュール
  # ===========================================================================

  /session:
    get:
      tags: [auth]
      summary: セッション情報取得
      operationId: getSessionInfo
      description: |
        現在のセッション情報（ユーザー情報・権限一覧）を取得する。（FN-30）
      responses:
        '200':
          description: セッション情報
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/SessionInfoResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /users:
    get:
      tags: [auth]
      summary: ユーザー一覧取得
      operationId: listUsers
      description: |
        ユーザー一覧を取得する（システム管理者用）。（FN-24）

        L2シーケンス: UC-14 `GET /api/v1/users`
      parameters:
        - $ref: '#/components/parameters/PageQuery'
        - $ref: '#/components/parameters/LimitQuery'
        - name: role_code
          in: query
          required: false
          description: 役割コードフィルタ
          schema:
            type: string
        - name: is_active
          in: query
          required: false
          description: 有効/無効フィルタ
          schema:
            type: boolean
      responses:
        '200':
          description: ユーザー一覧（役割情報付き）
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /users/\{id\}/roles:
    put:
      tags: [auth]
      summary: ユーザー役割変更
      operationId: updateUserRoles
      description: |
        ユーザーの役割を変更する（システム管理者用）。
        監査ログに権限変更をすべて記録する（AU-03）。（FN-24）

        L2シーケンス: UC-14 `PUT /api/v1/users/\{id\}/roles`
      parameters:
        - $ref: '#/components/parameters/UserIdPath'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateUserRolesRequest'
      responses:
        '200':
          description: 役割変更完了
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # reporting モジュール
  # ===========================================================================

  /corporate/claims:
    get:
      tags: [reporting]
      summary: 企業向け請求一覧取得
      operationId: listCorporateClaims
      description: |
        団体事務担当・企業管理者が自社従業員の請求一覧を取得する。
        RBAC: corporate_client_idによる自社データスコープ制限。
        要配慮個人情報はサーバーサイドでマスキング処理（NFR-SE-52）。
        リードレプリカを使用。オフセットベースページネーション。（FN-27）

        L2シーケンス: UC-11 `GET /api/v1/corporate/claims`
      parameters:
        - $ref: '#/components/parameters/PageQuery'
        - $ref: '#/components/parameters/LimitQuery'
        - $ref: '#/components/parameters/StatusFilterQuery'
        - name: claim_type
          in: query
          required: false
          description: 請求種別フィルタ
          schema:
            type: string
        - name: date_from
          in: query
          required: false
          description: 請求日(FROM)
          schema:
            type: string
            format: date
        - name: date_to
          in: query
          required: false
          description: 請求日(TO)
          schema:
            type: string
            format: date
        - name: q
          in: query
          required: false
          description: 検索キーワード（請求番号・従業員名）
          schema:
            type: string
      responses:
        '200':
          description: 請求一覧（マスキング済み）
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/CorporateClaimListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /corporate/reports/summary:
    get:
      tags: [reporting]
      summary: 企業向け集計レポート取得
      operationId: getCorporateReportSummary
      description: |
        企業管理者が月次/四半期の請求件数・支払件数・支払金額の集計を取得する。（FN-25, FN-27）

        L2シーケンス: UC-11 `GET /api/v1/corporate/reports/summary`
      parameters:
        - name: period
          in: query
          required: false
          description: 集計期間種別
          schema:
            type: string
            enum: [monthly, quarterly, yearly]
            default: quarterly
        - name: fiscal_year
          in: query
          required: false
          description: 対象年度
          schema:
            type: integer
            example: 2026
      responses:
        '200':
          description: 集計レポート
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/CorporateReportSummary'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /dashboard/kpi:
    get:
      tags: [reporting]
      summary: ダッシュボードKPI取得
      operationId: getDashboardKpi
      description: |
        査定管理者向けのKPIデータ（受付件数・書類不備率・処理時間・ステータス分布）
        を取得する。Redisキャッシュ（TTL=5分）を使用。（FN-25）

        L2シーケンス: UC-12 `GET /api/v1/dashboard/kpi`
      responses:
        '200':
          description: KPIデータ
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/DashboardKpiResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # notification モジュール
  # ===========================================================================

  /notifications:
    get:
      tags: [notification]
      summary: 通知一覧取得
      operationId: listNotifications
      description: |
        ログイン中のユーザー宛の通知一覧を取得する。（FN-28）
      parameters:
        - $ref: '#/components/parameters/PageQuery'
        - $ref: '#/components/parameters/LimitQuery'
        - name: type
          in: query
          required: false
          description: 通知種別フィルタ
          schema:
            type: string
            enum: [EMAIL, IN_APP]
        - name: unread_only
          in: query
          required: false
          description: 未読のみ取得
          schema:
            type: boolean
            default: false
      responses:
        '200':
          description: 通知一覧
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/NotificationListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /notifications/unread-count:
    get:
      tags: [notification]
      summary: 未読通知件数取得
      operationId: getUnreadNotificationCount
      description: |
        ログイン中のユーザーの未読通知件数を取得する。
        SPA側でポーリングまたはWebSocket接続で定期的に呼び出す。
      responses:
        '200':
          description: 未読件数
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UnreadCountResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /notifications/\{id\}/read:
    put:
      tags: [notification]
      summary: 通知既読更新
      operationId: markNotificationAsRead
      description: |
        システム内通知を既読状態に更新する。
      parameters:
        - name: id
          in: path
          required: true
          description: 通知ID
          schema:
            type: integer
            format: int64
      responses:
        '200':
          description: 既読更新完了
          content:
            application/json:
              schema:
                type: object
                properties:
                  id:
                    type: integer
                    format: int64
                  is_read:
                    type: boolean
                    example: true
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # reception モジュール（ワークキュー）
  # ===========================================================================

  /work-queue:
    get:
      tags: [reporting]
      summary: ワークキュー一覧取得
      operationId: listWorkQueue
      description: |
        査定担当者のワークキュー（担当案件一覧）を取得する。
        ステータス・請求種別・担当者・優先度でフィルタリング可能。（FN-16, SCR-20）

        L2シーケンス: UC-05 `GET /api/v1/work-queue`
      parameters:
        - $ref: '#/components/parameters/PageQuery'
        - $ref: '#/components/parameters/LimitQuery'
        - name: status
          in: query
          required: false
          description: 請求ステータスフィルタ
          schema:
            type: string
        - name: claim_type
          in: query
          required: false
          description: 請求種別フィルタ
          schema:
            type: string
            enum: [HOSPITALIZATION, SURGERY, OUTPATIENT, DEATH, HIGH_DISABILITY]
        - name: assignee
          in: query
          required: false
          description: 担当者ID（未割当の場合は unassigned を指定）
          schema:
            type: string
        - name: priority
          in: query
          required: false
          description: 優先度フィルタ
          schema:
            type: string
            enum: [HIGH, MEDIUM, LOW]
      responses:
        '200':
          description: ワークキュー一覧
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/WorkQueueListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # audit モジュール（監査ログ検索）
  # ===========================================================================

  /audit:
    get:
      tags: [auth]
      summary: 監査ログ検索
      operationId: searchAuditLogs
      description: |
        監査ログを条件指定で検索する（システム管理者・査定管理者用）。
        操作日時・操作者・操作種別・対象請求番号でフィルタリング可能。（FN-29, SCR-33）
      parameters:
        - $ref: '#/components/parameters/PageQuery'
        - $ref: '#/components/parameters/LimitQuery'
        - name: start_date
          in: query
          required: false
          description: 検索開始日時
          schema:
            type: string
            format: date-time
        - name: end_date
          in: query
          required: false
          description: 検索終了日時
          schema:
            type: string
            format: date-time
        - name: user_id
          in: query
          required: false
          description: 操作者のユーザーID
          schema:
            type: integer
            format: int64
        - name: operation_type
          in: query
          required: false
          description: 操作種別フィルタ
          schema:
            type: string
        - name: target_claim_number
          in: query
          required: false
          description: 対象請求番号フィルタ
          schema:
            type: string
      responses:
        '200':
          description: 監査ログ一覧
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AuditLogListResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # auth モジュール（2段階ログイン）
  # ===========================================================================

  /auth/identify:
    post:
      tags: [auth]
      summary: 2段階ログイン - 識別ステップ
      operationId: identifyUser
      description: |
        メールアドレスまたは証券番号でユーザーを識別する。
        該当ユーザーが存在する場合、次のステップ（パスワード認証）に進む。
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                email:
                  type: string
                  format: email
                  description: メールアドレス（email or policyNumber のいずれか必須）
                policyNumber:
                  type: string
                  description: 証券番号（email or policyNumber のいずれか必須）
      responses:
        '200':
          description: ユーザー識別成功
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /auth/login:
    post:
      tags: [auth]
      summary: 2段階ログイン - パスワード認証
      operationId: loginUser
      description: |
        識別済みユーザーに対してパスワード認証を行う。
        認証成功時にセッショントークンを発行する。
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                email:
                  type: string
                  format: email
                password:
                  type: string
                  format: password
              required:
                - email
                - password
      responses:
        '200':
          description: 認証成功・セッショントークン発行
        '401':
          $ref: '#/components/responses/Unauthorized'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # approval モジュール（承認詳細）
  # ===========================================================================

  /approvals/\{claimId\}:
    get:
      tags: [approval]
      summary: 承認詳細取得
      operationId: getApprovalDetail
      description: |
        指定された請求の承認詳細情報を取得する。
      parameters:
        - name: claimId
          in: path
          required: true
          description: 給付金請求ID
          schema:
            type: integer
            format: int64
      responses:
        '200':
          description: 承認詳細
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # work-queue モジュール（案件操作）
  # ===========================================================================

  /work-queue/\{id\}/assign:
    post:
      tags: [reporting]
      summary: ワークキュー案件アサイン
      operationId: assignWorkQueueItem
      description: |
        ワークキューの案件を担当者にアサインする。
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '200':
          description: アサイン完了
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /work-queue/\{id\}/start:
    post:
      tags: [reporting]
      summary: ワークキュー案件着手
      operationId: startWorkQueueItem
      description: |
        ワークキューの案件に着手する。
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '200':
          description: 着手完了
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /work-queue/\{id\}/complete:
    post:
      tags: [reporting]
      summary: ワークキュー案件完了
      operationId: completeWorkQueueItem
      description: |
        ワークキューの案件を完了する。
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '200':
          description: 完了
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # claim モジュール（受取人情報）
  # ===========================================================================

  /claims/\{id\}/beneficiary:
    get:
      tags: [claim]
      summary: 受取人情報取得
      operationId: getClaimBeneficiary
      description: |
        給付金請求の受取人情報を取得する。
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      responses:
        '200':
          description: 受取人情報
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'
    post:
      tags: [claim]
      summary: 受取人情報登録
      operationId: createClaimBeneficiary
      description: |
        給付金請求の受取人情報を登録する。
      parameters:
        - $ref: '#/components/parameters/ClaimIdPath'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
      responses:
        '201':
          description: 受取人情報登録完了
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # master モジュール（給付金マスタ更新・削除・却下）
  # ===========================================================================

  /master/benefit-types/\{id\}:
    put:
      tags: [master]
      summary: 給付金マスタ更新申請
      operationId: updateBenefitType
      description: |
        給付金種類マスタの更新申請を行う。
      parameters:
        - $ref: '#/components/parameters/ChangeIdPath'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
      responses:
        '200':
          description: 更新申請完了
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/UnprocessableEntity'
        '500':
          $ref: '#/components/responses/InternalServerError'
    delete:
      tags: [master]
      summary: 給付金マスタ削除申請
      operationId: deleteBenefitType
      description: |
        給付金種類マスタの削除申請を行う。
      parameters:
        - $ref: '#/components/parameters/ChangeIdPath'
      responses:
        '200':
          description: 削除申請完了
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  /master/changes/\{id\}/reject:
    post:
      tags: [master]
      summary: マスタ変更申請の却下
      operationId: rejectMasterChange
      description: |
        マスタ変更申請を却下する。
      parameters:
        - $ref: '#/components/parameters/ChangeIdPath'
      responses:
        '200':
          description: 却下完了
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalServerError'

  # ===========================================================================
  # 開発用エンドポイント
  # ===========================================================================

  /api/v1/test-users:
    get:
      tags: [auth]
      summary: テストユーザー一覧（開発用）
      operationId: listTestUsers
      description: |
        開発・テスト環境でのみ使用可能なテストユーザー一覧取得API。
      responses:
        '200':
          description: テストユーザー一覧
        '401':
          $ref: '#/components/responses/Unauthorized'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/InternalServerError'
```

---

## APIエンドポイント一覧

L2シーケンス図から抽出したAPIエンドポイントの一覧を以下に示します。

### claim モジュール

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| GET | `/claims/new` | 請求入力画面初期化（契約情報＋給付金種類取得） | UC-01 | 従業員 |
| POST | `/claims` | 給付金請求作成（下書き保存） | UC-01 | 従業員 |
| GET | `/claims` | 自分の請求一覧取得 | UC-01 | 従業員 |
| GET | `/claims/\{id\}` | 請求詳細取得 | UC-04 | 全利用者 |
| PUT | `/claims/\{id\}` | 請求内容更新 | UC-01 | 従業員 |
| POST | `/claims/\{id\}/submit` | 請求提出 | UC-01 | 従業員 |
| GET | `/claims/\{id\}/status-history` | ステータス履歴取得 | - | 全利用者 |
| GET | `/claims/\{id\}/beneficiary` | 受取人情報取得 | - | 従業員 |
| POST | `/claims/\{id\}/beneficiary` | 受取人情報登録 | - | 従業員 |

### document モジュール

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| GET | `/claims/\{id\}/documents` | 書類一覧取得 | UC-06 | 査定担当者 |
| POST | `/claims/\{id\}/documents/\{docId\}/review` | 書類確認結果登録 | UC-06 | 査定担当者 |
| POST | `/claims/\{id\}/documents/reject` | 書類差戻し | UC-06 | 査定担当者 |

### approval モジュール

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| GET | `/approvals/pending` | 承認待ち一覧取得 | UC-04 | 団体事務担当 |
| POST | `/approvals/\{claimId\}/approve` | 請求承認 | UC-04 | 団体事務担当 |
| POST | `/approvals/\{claimId\}/reject` | 請求差戻し | UC-04 | 団体事務担当 |
| GET | `/approvals/\{claimId\}` | 承認詳細取得 | UC-04 | 団体事務担当 |

### integration モジュール

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| POST | `/claims/\{id\}/integrate` | 既存システム連携開始 | UC-08 | 査定担当者 |
| GET | `/claims/\{id\}/integration-status` | 連携状況取得 | UC-08 | 査定担当者 |

### webhook

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| POST | `/webhooks/assessment-status` | 査定結果/支払ステータス受信 | UC-09/10 | 既存システム |

### master モジュール

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| GET | `/master/benefit-types` | 給付金種類マスタ一覧取得 | UC-13 | システム管理者 |
| POST | `/master/benefit-types/changes` | マスタ変更申請 | UC-13 | システム管理者 |
| POST | `/master/changes/\{id\}/first-approve` | 第一承認 | UC-13 | システム管理者 |
| POST | `/master/changes/\{id\}/second-approve` | 第二承認 | UC-13 | 業務責任者 |
| GET | `/master/document-requirements` | 必要書類マスタ取得 | UC-01 | 従業員 |
| PUT | `/master/benefit-types/\{id\}` | 給付金マスタ更新申請 | UC-13 | システム管理者 |
| DELETE | `/master/benefit-types/\{id\}` | 給付金マスタ削除申請 | UC-13 | システム管理者 |
| POST | `/master/changes/\{id\}/reject` | マスタ変更申請の却下 | UC-13 | 業務責任者 |

### auth モジュール

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| GET | `/session` | セッション情報取得 | UC-14 | 全利用者 |
| GET | `/users` | ユーザー一覧取得 | UC-14 | システム管理者 |
| PUT | `/users/\{id\}/roles` | ユーザー役割変更 | UC-14 | システム管理者 |
| POST | `/auth/identify` | 2段階ログイン: 識別ステップ | - | 全利用者 |
| POST | `/auth/login` | 2段階ログイン: パスワード認証 | - | 全利用者 |
| GET | `/api/v1/test-users` | テストユーザー一覧（開発用） | - | 開発者 |

### reporting モジュール

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| GET | `/corporate/claims` | 企業向け請求一覧 | UC-11 | 団体事務担当/企業管理者 |
| GET | `/corporate/reports/summary` | 企業向け集計レポート | UC-11 | 企業管理者 |
| GET | `/dashboard/kpi` | ダッシュボードKPI | UC-12 | 査定管理者 |

### notification モジュール

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| GET | `/notifications` | 通知一覧取得 | UC-15 | 全利用者 |
| GET | `/notifications/unread-count` | 未読通知件数取得 | UC-15 | 全利用者 |
| PUT | `/notifications/\{id\}/read` | 通知既読更新 | UC-15 | 全利用者 |

### reception モジュール（ワークキュー）

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| GET | `/work-queue` | ワークキュー一覧取得 | UC-05 | 査定担当者 |
| POST | `/work-queue/\{id\}/assign` | ワークキュー案件アサイン | UC-05 | 査定担当者 |
| POST | `/work-queue/\{id\}/start` | ワークキュー案件着手 | UC-05 | 査定担当者 |
| POST | `/work-queue/\{id\}/complete` | ワークキュー案件完了 | UC-05 | 査定担当者 |

### audit モジュール（監査ログ）

| メソッド | パス | 操作 | UC | 利用者 |
|---|---|---|---|---|
| GET | `/audit` | 監査ログ検索 | - | システム管理者/査定管理者 |

---

## 請求ステータスとWebhookステータスの対応マッピング

既存査定・支払システムからWebhookで受信するステータスと、本システム内の請求ステータスの対応を以下に示します。

| Webhook受信ステータス | 本システム請求ステータス | 通知コード |
|---|---|---|
| `FULL_PAYMENT` | `PAYMENT_APPROVED` | DN-33, DN-43 |
| `REDUCED_PAYMENT` | `PAYMENT_APPROVED` | DN-33, DN-43 |
| `REJECTED` | `PAYMENT_REJECTED` | DN-35, DN-45 |
| `ON_HOLD` | `PAYMENT_ON_HOLD` | - |
| `PAYMENT_APPROVED` | （表示用記録のみ） | - |
| `TRANSFER_IN_PROGRESS` | （表示用記録のみ） | - |
| `PAYMENT_COMPLETED` | `PAYMENT_COMPLETED` | DN-34, DN-46 |
| `TRANSFER_ERROR` | `TRANSFER_ERROR` | DN-47 |
