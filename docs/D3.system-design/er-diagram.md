# ER図（物理データモデル）

## 概要

本書は、企業保険給付金請求手続きサービスの物理データモデル（ER図）を定義します。
概念データモデル（D2-04）で定義した23エンティティを、PostgreSQLの物理テーブルとして設計します。

C4モデル レベル2（D3-01）のモジュラーモノリス構成に基づき、ドメインモジュールごとにスキーマを分離します。

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| 概念データモデル | D2.system-requirements/conceptual-data-model.md |
| C4モデル レベル2 | D3.system-design/c4model-level2.md |
| 機能要件定義書 | D2.system-requirements/functional-requirement.md |
| アプリケーション・アーキテクチャBP | D2.system-requirements/application-architecture-blueprint.md |
| セキュリティ・アーキテクチャBP | D2.system-requirements/security-architecture-blueprint.md |

---

## 物理設計方針

| 項目 | 方針 | 根拠 |
|---|---|---|
| RDBMS | PostgreSQL 16+ | ADR-APP-004 |
| スキーマ分離 | ドメインモジュールごとに独立スキーマ | ADR-APP-001（モジュラーモノリス） |
| 排他制御 | 楽観的排他制御（`version` カラム） | ADR-APP-004 |
| 論理削除 | `deleted_at` カラムによるソフトデリート | 監査要件（S-06） |
| 暗号化 | 要配慮個人情報はAES-256-GCMでアプリケーション層暗号化 | NFR-SE-10, ADR-SEC-003 |
| パーティショニング | `benefit_claims`は年度単位でレンジパーティション | NFR-DM-01, ADR-APP-004 |
| タイムスタンプ | 全テーブルに`created_at`/`updated_at`（TIMESTAMPTZ） | 監査要件 |
| 命名規則 | テーブル名: snake_case複数形、カラム名: snake_case | — |
| サロゲートキー | 全テーブルにBIGINT型`id`をPKとして付与 | — |
| 文字コード | UTF-8 | — |

### 暗号化対象カラムの表記

本書では、アプリケーション層暗号化の対象カラムに `[E]` マークを付与します。
これらのカラムはDBには暗号文として保存され、アプリケーション層で復号します。

---

## スキーマ構成

| スキーマ | 対応モジュール | テーブル数 | 責務 |
|---|---|---|---|
| `claim` | claim | 5 | 請求データ・事故情報・受取人・ステータス履歴 |
| `document` | document | 4 | 提出書類・OCR結果・書類確認結果・書類差戻し |
| `approval` | approval | 1 | 企業承認記録 |
| `integration` | integration | 2 | 既存システム連携・査定結果受信 |
| `master` | master | 5 | 給付金種類・必要書類・手術倍率・ICD-10・マスタ変更承認 |
| `auth` | auth | 4 | ユーザー・役割・企業情報 |
| `workflow` | workflow | 1 | ワークキュー管理 |
| `notification` | notification | 1 | 通知記録 |
| `reporting` | reporting | 1 | 帳票記録 |
| `audit` | audit | 1 | 監査ログ |
| **合計** | | **25** | |

---

## テーブル定義

### 1. claim スキーマ

#### claim.benefit_claims（給付金請求）

請求の中核テーブル。年度単位でパーティション分割。

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| claim_number | VARCHAR(15) | NO | | 請求番号（採番ルール: 年度+連番 例: 2026-000001）UNIQUE |
| user_id | BIGINT | NO | | FK → auth.users。請求者（被保険者） |
| corporate_client_id | BIGINT | NO | | FK → auth.corporate_clients。所属企業 |
| benefit_type_id | BIGINT | NO | | FK → master.benefit_type_master |
| claim_type | VARCHAR(20) | NO | | HOSPITALIZATION / SURGERY / OUTPATIENT / DEATH / HIGH_DISABILITY |
| status | VARCHAR(30) | NO | 'DRAFT' | 請求ステータス（後述のステータス一覧参照） |
| bank_code | VARCHAR(100) | YES | | [E] 金融機関コード |
| branch_code | VARCHAR(100) | YES | | [E] 支店コード |
| account_type | VARCHAR(10) | YES | | ORDINARY / CURRENT |
| account_number | VARCHAR(100) | YES | | [E] 口座番号 |
| account_holder_name | VARCHAR(300) | YES | | [E] 口座名義 |
| external_contract_id | VARCHAR(50) | YES | | 契約管理システム上の契約ID（外部参照） |
| contract_info_snapshot | JSONB | YES | | 請求時点の契約情報スナップショット（監査用） |
| fiscal_year | INTEGER | NO | | パーティションキー（年度） |
| version | INTEGER | NO | 0 | 楽観的排他制御用 |
| created_by | BIGINT | YES | | 作成者のuser_id |
| updated_by | BIGINT | YES | | 更新者のuser_id |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |
| deleted_at | TIMESTAMPTZ | YES | | 論理削除 |

**インデックス:**
- `idx_claims_claim_number` UNIQUE ON (claim_number)
- `idx_claims_user_id` ON (user_id)
- `idx_claims_corporate_client_id` ON (corporate_client_id)
- `idx_claims_status` ON (status) WHERE deleted_at IS NULL
- `idx_claims_created_at` ON (created_at)

**パーティション:** `fiscal_year` によるレンジパーティション

**ステータス一覧:**

| ステータス値 | 意味 | 遷移元 |
|---|---|---|
| DRAFT | 下書き | — |
| PENDING_APPROVAL | 団体事務担当承認待ち | DRAFT |
| REJECTED | 差戻し中 | PENDING_APPROVAL |
| PENDING_SUBMISSION | 当社受付待ち | PENDING_APPROVAL |
| RECEIVED | 受付完了 | PENDING_SUBMISSION |
| DOCUMENT_CHECK | 書類確認中 | RECEIVED |
| DOCUMENT_REJECTED | 書類差戻し | DOCUMENT_CHECK |
| SENT_TO_LEGACY | 既存システム連携済み | DOCUMENT_CHECK |
| ASSESSMENT_IN_PROGRESS | 査定中（既存システム） | SENT_TO_LEGACY |
| PAYMENT_APPROVED | 支払承認済み | ASSESSMENT_IN_PROGRESS |
| PAYMENT_COMPLETED | 支払完了 | PAYMENT_APPROVED |
| PAYMENT_REJECTED | 不支払い | ASSESSMENT_IN_PROGRESS |
| PAYMENT_ON_HOLD | 支払保留 | ASSESSMENT_IN_PROGRESS |
| TRANSFER_ERROR | 振込エラー | PAYMENT_APPROVED |
| CLAIM_ON_HOLD | 請求保留（不備未是正60日） | DOCUMENT_REJECTED |

---

#### claim.accident_info（事故情報）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | NO | | FK → claim.benefit_claims。UNIQUE（1対1） |
| accident_date | DATE | NO | | 事故日（発生日） |
| accident_cause_type | VARCHAR(20) | NO | | ILLNESS / ACCIDENT |
| accident_cause_detail | TEXT | YES | | [E] 事故原因詳細 |
| disease_name | VARCHAR(500) | YES | | [E] 傷病名 |
| icd10_code | VARCHAR(10) | YES | | ICD-10コード |
| surgery_name | VARCHAR(500) | YES | | [E] 手術名 |
| surgery_code | VARCHAR(20) | YES | | Kコード（手術コード） |
| surgery_date | DATE | YES | | [E] 手術日（要配慮個人情報から推定可能） |
| hospitalization_start_date | DATE | YES | | [E] 入院開始日（要配慮個人情報から推定可能） |
| hospitalization_end_date | DATE | YES | | [E] 入院終了日（要配慮個人情報から推定可能） |
| is_continuing_hospitalization | BOOLEAN | NO | FALSE | 継続入院フラグ |
| outpatient_start_date | DATE | YES | | 通院開始日 |
| outpatient_end_date | DATE | YES | | 通院終了日 |
| outpatient_days | INTEGER | YES | | 通院実日数 |
| death_date | DATE | YES | | [E] 死亡日（要配慮個人情報から推定可能） |
| death_cause | TEXT | YES | | [E] 死亡原因 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_accident_claim_id` UNIQUE ON (benefit_claim_id)
- `idx_accident_date` ON (accident_date)

---

#### claim.beneficiaries（受取人）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | NO | | FK → claim.benefit_claims。UNIQUE（1対0..1） |
| beneficiary_type | VARCHAR(20) | NO | | SELF / FAMILY / CORPORATE / CREDITOR |
| name | VARCHAR(300) | NO | | [E] 受取人氏名 |
| relationship | VARCHAR(50) | YES | | [E] 被保険者との続柄 |
| address | TEXT | YES | | [E] 住所 |
| phone_number | VARCHAR(100) | YES | | [E] 電話番号 |
| bank_code | VARCHAR(100) | YES | | [E] 金融機関コード |
| branch_code | VARCHAR(100) | YES | | [E] 支店コード |
| account_type | VARCHAR(10) | YES | | ORDINARY / CURRENT |
| account_number | VARCHAR(100) | YES | | [E] 口座番号 |
| account_holder_name | VARCHAR(300) | YES | | [E] 口座名義 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_beneficiary_claim_id` UNIQUE ON (benefit_claim_id)

---

#### claim.claim_status_history（請求ステータス履歴）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | NO | | FK → claim.benefit_claims |
| previous_status | VARCHAR(30) | YES | | 遷移前ステータス（初回はNULL） |
| new_status | VARCHAR(30) | NO | | 遷移後ステータス |
| changed_by | BIGINT | YES | | 変更者のuser_id（システム自動変更の場合はNULL） |
| change_reason | TEXT | YES | | 変更理由（差戻し理由等） |
| created_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_status_history_claim_id` ON (benefit_claim_id, created_at)

---

### 2. document スキーマ

#### document.submitted_documents（提出書類）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | NO | | FK → claim.benefit_claims |
| required_document_id | BIGINT | YES | | FK → master.required_document_master |
| document_category | VARCHAR(30) | NO | | MEDICAL_CERT / HOSPITALIZATION_CERT / SURGERY_CERT / DEATH_CERT / ACCIDENT_CERT / ID_DOCUMENT / OTHER |
| file_storage_key | VARCHAR(500) | NO | | オブジェクトストレージ上のキー |
| file_name | VARCHAR(255) | NO | | アップロード時のファイル名 |
| file_size | BIGINT | NO | | ファイルサイズ（バイト） |
| mime_type | VARCHAR(50) | NO | | MIME type (image/jpeg, image/png, application/pdf) |
| malware_scan_status | VARCHAR(20) | NO | 'PENDING' | PENDING / CLEAN / INFECTED |
| malware_scanned_at | TIMESTAMPTZ | YES | | スキャン完了日時 |
| review_status | VARCHAR(20) | NO | 'UNREVIEWED' | UNREVIEWED / REVIEWED / DEFICIENT |
| is_replaced | BOOLEAN | NO | FALSE | 差替え済みフラグ（TRUE=旧版） |
| replaced_by_id | BIGINT | YES | | 差替え後の書類ID。自己参照FK |
| version | INTEGER | NO | 0 | |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |
| deleted_at | TIMESTAMPTZ | YES | | |

**インデックス:**
- `idx_documents_claim_id` ON (benefit_claim_id)
- `idx_documents_review_status` ON (review_status) WHERE deleted_at IS NULL AND is_replaced = FALSE

---

#### document.ocr_results（OCR読取結果）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| submitted_document_id | BIGINT | NO | | FK → document.submitted_documents。UNIQUE |
| ocr_status | VARCHAR(20) | NO | 'PENDING' | PENDING / COMPLETED / FAILED |
| extracted_disease_name | VARCHAR(500) | YES | | [E] OCR抽出: 傷病名 |
| extracted_hospitalization_start | DATE | YES | | OCR抽出: 入院開始日 |
| extracted_hospitalization_end | DATE | YES | | OCR抽出: 入院終了日 |
| extracted_surgery_name | VARCHAR(500) | YES | | [E] OCR抽出: 手術名 |
| raw_ocr_data | JSONB | YES | | OCRエンジンからの生データ |
| match_result | JSONB | YES | | 請求入力内容との照合結果（一致/不一致の項目別結果） |
| processed_at | TIMESTAMPTZ | YES | | OCR処理完了日時 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_ocr_document_id` UNIQUE ON (submitted_document_id)

---

#### document.document_review_results（書類確認結果）※ 未実装

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| submitted_document_id | BIGINT | NO | | FK → document.submitted_documents。UNIQUE |
| reviewer_id | BIGINT | NO | | FK → auth.users。確認者（査定担当者） |
| review_status | VARCHAR(20) | NO | | CONFIRMED / DEFICIENT |
| review_comment | TEXT | YES | | 確認コメント |
| reviewed_at | TIMESTAMPTZ | NO | | 確認日時 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_review_document_id` UNIQUE ON (submitted_document_id)

---

#### document.document_rejections（書類差戻し）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | NO | | FK → claim.benefit_claims |
| rejected_by | BIGINT | NO | | FK → auth.users。差戻し者（査定担当者） |
| rejection_reason | TEXT | NO | | 差戻し理由（不足書類・記載不備・画像不鮮明等） |
| deficient_document_ids | BIGINT[] | YES | | 不備のある書類IDの配列 |
| resolved | BOOLEAN | NO | FALSE | 解消済みフラグ |
| resolved_at | TIMESTAMPTZ | YES | | 解消日時 |
| created_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_rejection_claim_id` ON (benefit_claim_id)
- `idx_rejection_unresolved` ON (benefit_claim_id) WHERE resolved = FALSE

---

### 3. approval スキーマ

#### approval.corporate_approvals（企業承認）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | NO | | FK → claim.benefit_claims |
| approver_id | BIGINT | NO | | FK → auth.users。承認者（団体事務担当） |
| approval_result | VARCHAR(20) | NO | | APPROVED / REJECTED |
| rejection_reason | TEXT | YES | | 差戻し理由（差戻し時のみ） |
| approved_at | TIMESTAMPTZ | NO | | 承認/差戻し日時 |
| created_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_approval_claim_id` ON (benefit_claim_id, approved_at)

---

### 4. integration スキーマ

#### integration.legacy_system_integrations（既存システム連携）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | NO | | FK → claim.benefit_claims。UNIQUE |
| integration_status | VARCHAR(20) | NO | 'PENDING' | PENDING / IN_PROGRESS / COMPLETED / FAILED |
| request_payload_ref | VARCHAR(500) | YES | | 送信データの参照キー（オブジェクトストレージ） |
| response_payload_ref | VARCHAR(500) | YES | | 受信データの参照キー |
| retry_count | INTEGER | NO | 0 | リトライ回数 |
| max_retries | INTEGER | NO | 3 | 最大リトライ回数 |
| last_error_message | TEXT | YES | | 直近のエラーメッセージ |
| sent_at | TIMESTAMPTZ | YES | | 送信日時 |
| completed_at | TIMESTAMPTZ | YES | | 連携完了日時 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_integration_claim_id` UNIQUE ON (benefit_claim_id)
- `idx_integration_status` ON (integration_status) WHERE integration_status != 'COMPLETED'

---

#### integration.assessment_results（査定結果/ステータス受信）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | NO | | FK → claim.benefit_claims |
| received_status | VARCHAR(30) | NO | | 受信ステータス（FULL_PAYMENT / REDUCED_PAYMENT / REJECTED / ON_HOLD / PAYMENT_APPROVED / TRANSFER_IN_PROGRESS / PAYMENT_COMPLETED / TRANSFER_ERROR） |
| payment_amount | NUMERIC(15,2) | YES | | 支払金額 |
| payment_date | DATE | YES | | 支払日 |
| assessment_comment | TEXT | YES | | 査定コメント（不支払理由・減額理由等） |
| external_reference_id | VARCHAR(100) | YES | | 既存システム側のトランザクションID |
| raw_payload | JSONB | YES | | Webhookの生データ |
| received_at | TIMESTAMPTZ | NO | | 受信日時 |
| created_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_assessment_claim_id` ON (benefit_claim_id, received_at)

---

### 5. master スキーマ

#### master.benefit_type_master（給付金種類マスタ）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_code | VARCHAR(20) | NO | | 給付金種類コード。UNIQUE |
| benefit_name | VARCHAR(100) | NO | | 給付金種類名称 |
| insurance_type | VARCHAR(30) | NO | | GROUP_TERM / COMPREHENSIVE_WELFARE / GROUP_CREDIT |
| claim_type | VARCHAR(20) | NO | | HOSPITALIZATION / SURGERY / OUTPATIENT / DEATH / HIGH_DISABILITY |
| payment_event | TEXT | NO | | 支払事由の説明 |
| payment_formula | TEXT | NO | | 支払金額算出式 |
| deductible_days | INTEGER | YES | | 免責日数 |
| max_payment_days | INTEGER | YES | | 支払限度日数 |
| effective_from | DATE | NO | | 有効開始日 |
| effective_to | DATE | YES | | 有効終了日（NULL=現行有効） |
| version | INTEGER | NO | 0 | |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |
| deleted_at | TIMESTAMPTZ | YES | | |

**インデックス:**
- `idx_benefit_type_code` UNIQUE ON (benefit_code)
- `idx_benefit_type_effective` ON (effective_from, effective_to) WHERE deleted_at IS NULL

---

#### master.required_document_master（必要書類マスタ）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| claim_type | VARCHAR(20) | NO | | 請求種別 |
| document_category | VARCHAR(30) | NO | | 書類カテゴリ |
| document_name | VARCHAR(100) | NO | | 書類名称 |
| is_required | BOOLEAN | NO | TRUE | 必須/任意 |
| condition_description | TEXT | YES | | 条件付必須の場合の条件説明 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |
| deleted_at | TIMESTAMPTZ | YES | | |

**インデックス:**
- `idx_required_doc_claim_type` ON (claim_type) WHERE deleted_at IS NULL

---

#### master.surgery_rate_master（手術給付倍率マスタ）※ 未実装

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| surgery_code | VARCHAR(20) | NO | | Kコード（手術コード）。UNIQUE |
| surgery_name | VARCHAR(200) | NO | | 手術名称 |
| rate_multiplier | INTEGER | NO | | 給付倍率（10/20/40） |
| effective_from | DATE | NO | | 有効開始日 |
| effective_to | DATE | YES | | 有効終了日 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |
| deleted_at | TIMESTAMPTZ | YES | | |

**インデックス:**
- `idx_surgery_code` UNIQUE ON (surgery_code) WHERE deleted_at IS NULL

---

#### master.icd10_master（ICD-10マスタ）※ 未実装

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| icd10_code | VARCHAR(10) | NO | | ICD-10コード。UNIQUE |
| disease_name_ja | VARCHAR(200) | NO | | 傷病名（日本語） |
| disease_name_en | VARCHAR(200) | YES | | 傷病名（英語） |
| category | VARCHAR(50) | YES | | 分類カテゴリ |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_icd10_code` UNIQUE ON (icd10_code)
- `idx_icd10_name_ja` ON (disease_name_ja) -- サジェスト検索用

---

#### master.master_change_approvals（マスタ変更承認）

給付金マスタ等の変更に対する二重承認ワークフローを管理（AU-56）。

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| target_table | VARCHAR(50) | NO | | 対象テーブル名 |
| target_record_id | BIGINT | NO | | 対象レコードID |
| change_type | VARCHAR(10) | NO | | INSERT / UPDATE / DELETE |
| change_payload | JSONB | NO | | 変更内容 |
| requested_by | BIGINT | NO | | FK → auth.users。申請者（システム管理者） |
| first_approved_by | BIGINT | YES | | FK → auth.users。第一承認者 |
| second_approved_by | BIGINT | YES | | FK → auth.users。第二承認者（業務責任者） |
| approval_status | VARCHAR(20) | NO | 'PENDING' | PENDING / FIRST_APPROVED / APPROVED / REJECTED |
| rejected_reason | TEXT | YES | | 却下理由 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_master_approval_status` ON (approval_status) WHERE approval_status != 'APPROVED' AND approval_status != 'REJECTED'

---

### 6. auth スキーマ

#### auth.users（ユーザー）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| external_user_id | VARCHAR(100) | NO | | 既存ポータルのユーザーID。UNIQUE |
| corporate_client_id | BIGINT | YES | | FK → auth.corporate_clients（社内ユーザーはNULL） |
| display_name | VARCHAR(200) | NO | | [E] 表示名 |
| email | VARCHAR(300) | YES | | [E] メールアドレス |
| is_active | BOOLEAN | NO | TRUE | 有効/無効 |
| password_hash | VARCHAR(255) | YES | DEFAULT NULL | BCryptハッシュ化パスワード |
| policy_number | VARCHAR(30) | YES | DEFAULT NULL | 証券番号 |
| last_login_at | TIMESTAMPTZ | YES | | 最終ログイン日時 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |
| deleted_at | TIMESTAMPTZ | YES | | |

**インデックス:**
- `idx_users_external_id` UNIQUE ON (external_user_id)
- `idx_users_policy_number` UNIQUE ON (policy_number) WHERE policy_number IS NOT NULL
- `idx_users_corporate_client` ON (corporate_client_id) WHERE deleted_at IS NULL

---

#### auth.roles（役割）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| role_code | VARCHAR(30) | NO | | 役割コード。UNIQUE |
| role_name | VARCHAR(50) | NO | | 役割名称 |
| description | TEXT | YES | | 役割の説明 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |

**初期データ:**

| role_code | role_name |
|---|---|
| EMPLOYEE | 従業員（被保険者） |
| CORP_STAFF | 団体事務担当 |
| CORP_ADMIN | 企業管理者 |
| ASSESSOR | 査定担当者 |
| SENIOR_ASSESSOR | 上級査定担当者 |
| ASSESSOR_MGR_SECTION | 査定管理者（課長） |
| ASSESSOR_MGR_DEPT | 査定管理者（部長） |
| SYS_ADMIN | システム管理者 |

---

#### auth.user_roles（ユーザー役割マッピング）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| user_id | BIGINT | NO | | FK → auth.users |
| role_id | BIGINT | NO | | FK → auth.roles |
| created_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_user_roles_unique` UNIQUE ON (user_id, role_id)

---

#### auth.corporate_clients（契約企業）

契約管理システムの企業情報をローカルキャッシュとして保持。RBAC のデータスコープ制御に使用。

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| external_corporate_id | VARCHAR(50) | NO | | 契約管理システム上の企業ID。UNIQUE |
| company_name | VARCHAR(200) | NO | | 企業名 |
| is_active | BOOLEAN | NO | TRUE | 有効/無効 |
| created_at | TIMESTAMPTZ | NO | NOW() | |
| updated_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_corporate_external_id` UNIQUE ON (external_corporate_id)

---

### 7. workflow スキーマ

#### workflow.work_queue_items（ワークキューアイテム）

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGSERIAL | PK | ワークキューアイテムID |
| claim_id | BIGINT | FK NOT NULL | 請求ID |
| assigned_to | BIGINT | FK | アサイン先ユーザーID |
| priority | VARCHAR(20) | NOT NULL DEFAULT 'NORMAL' | 優先度（HIGH/NORMAL/LOW） |
| status | VARCHAR(30) | NOT NULL DEFAULT 'PENDING' | ステータス（PENDING/IN_PROGRESS/COMPLETED） |
| assigned_at | TIMESTAMPTZ | | アサイン日時 |
| started_at | TIMESTAMPTZ | | 着手日時 |
| completed_at | TIMESTAMPTZ | | 完了日時 |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() | 作成日時 |
| updated_at | TIMESTAMPTZ | NOT NULL DEFAULT now() | 更新日時 |

---

### 8. notification スキーマ

#### notification.notifications（通知）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | YES | | FK → claim.benefit_claims（請求に紐づかない通知もある） |
| recipient_user_id | BIGINT | NO | | FK → auth.users。送信先 |
| notification_code | VARCHAR(10) | NO | | 通知コード（DN-30, DN-40等）※ 実装では body TEXT に統合 |
| notification_type | VARCHAR(10) | NO | | EMAIL / IN_APP |
| subject | VARCHAR(200) | YES | | 件名（メール通知の場合） |
| body_template_key | VARCHAR(100) | NO | | 本文テンプレートキー ※ 実装では body TEXT に統合 |
| send_status | VARCHAR(20) | NO | 'PENDING' | PENDING / SENT / FAILED / RETRY |
| retry_count | INTEGER | NO | 0 | ※ 実装では body TEXT に統合 |
| sent_at | TIMESTAMPTZ | YES | | 送信完了日時 |
| error_message | TEXT | YES | | 送信失敗時のエラーメッセージ ※ 実装では body TEXT に統合 |
| created_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_notification_claim_id` ON (benefit_claim_id)
- `idx_notification_recipient` ON (recipient_user_id, created_at)
- `idx_notification_pending` ON (send_status) WHERE send_status IN ('PENDING', 'RETRY')

---

### 9. reporting スキーマ

#### reporting.reports（帳票）

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| benefit_claim_id | BIGINT | YES | | FK → claim.benefit_claims |
| report_code | VARCHAR(10) | NO | | 帳票コード（RPT-01〜RPT-04） |
| report_name | VARCHAR(100) | NO | | 帳票名称 |
| file_storage_key | VARCHAR(500) | NO | | オブジェクトストレージ上のキー |
| file_size | BIGINT | YES | | ファイルサイズ |
| generated_at | TIMESTAMPTZ | NO | | 生成日時 |
| created_at | TIMESTAMPTZ | NO | NOW() | |

**インデックス:**
- `idx_report_claim_id` ON (benefit_claim_id)

---

### 10. audit スキーマ

#### audit.audit_logs（監査ログ）

追記のみ可。UPDATE/DELETE禁止。最低7年間保存。

| カラム | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | BIGINT | NO | GENERATED | PK |
| user_id | BIGINT | YES | | 操作者のuser_id（システム自動処理はNULL） |
| user_role | VARCHAR(30) | YES | | 操作時の役割 |
| operation_type | VARCHAR(20) | NO | | READ / CREATE / UPDATE / DELETE / APPROVE / REJECT / LOGIN / LOGOUT |
| target_table | VARCHAR(50) | NO | | 操作対象テーブル名 |
| target_record_id | BIGINT | YES | | 操作対象レコードID |
| target_claim_number | VARCHAR(15) | YES | | 関連する請求番号（ある場合） |
| change_detail | JSONB | YES | | 変更前後の差分（UPDATE時） |
| ip_address | INET | YES | | アクセス元IPアドレス |
| operation_result | VARCHAR(10) | NO | | SUCCESS / FAILURE |
| hash_chain | VARCHAR(64) | NO | | SHA-256チェインハッシュ（前レコードのハッシュを含む）※ 未実装 |
| record_signature | VARCHAR(256) | NO | | HMACによるレコード署名 ※ 未実装 |
| created_at | TIMESTAMPTZ | NO | NOW() | |

**改ざん防止設計:** INSERT only。UPDATE/DELETE はDBレベルのトリガーで禁止。hash_chainにより改ざん検出可能。

**インデックス:**
- `idx_audit_user_id` ON (user_id, created_at)
- `idx_audit_target` ON (target_table, target_record_id)
- `idx_audit_claim_number` ON (target_claim_number) WHERE target_claim_number IS NOT NULL
- `idx_audit_created_at` ON (created_at)

**パーティション:** `created_at` によるレンジパーティション（月単位）

---

## ER図

### 全体図

```mermaid
erDiagram
    契約企業 ||--o{ ユーザー : "所属"
    ユーザー ||--o{ ユーザー役割 : "割当"
    役割 ||--o{ ユーザー役割 : "割当"

    ユーザー ||--o{ 給付金請求 : "請求する"
    契約企業 ||--o{ 給付金請求 : "企業スコープ"
    給付金種類マスタ ||--o{ 給付金請求 : "給付金種類"

    給付金請求 ||--|| 事故情報 : "事故情報"
    給付金請求 ||--o| 受取人 : "受取人"
    給付金請求 ||--o{ 請求ステータス履歴 : "ステータス履歴"

    給付金請求 ||--o{ 提出書類 : "提出書類"
    提出書類 ||--o| OCR読取結果 : "OCR結果"
    提出書類 ||--o| 書類確認結果 : "確認結果"
    提出書類 }o--o| 必要書類マスタ : "必要書類種別"

    給付金請求 ||--o{ 企業承認 : "企業承認"
    給付金請求 ||--o{ 書類差戻し : "書類差戻し"
    給付金請求 ||--o| 既存システム連携 : "既存システム連携"
    給付金請求 ||--o{ 査定結果（ステータス受信） : "査定結果受信"

    事故情報 }o--o| ICD-10マスタ : "傷病名を参照する"
    事故情報 }o--o| 手術給付倍率マスタ : "手術コードを参照する"

    給付金請求 ||--o{ ワークキュー : "ワークキュー"
    ユーザー ||--o{ ワークキュー : "アサイン先"

    給付金請求 ||--o{ 通知 : "通知"
    給付金請求 ||--o{ 帳票 : "帳票"

    ユーザー ||--o{ 監査ログ : "操作ログ"
```

### claimスキーマ詳細

```mermaid
erDiagram
    benefit_claims {
        bigint id PK
        varchar claim_number UK
        bigint user_id FK
        bigint corporate_client_id FK
        bigint benefit_type_id FK
        varchar claim_type
        varchar status
        varchar bank_code
        varchar account_number
        jsonb contract_info_snapshot
        int fiscal_year
        int version
        timestamptz created_at
        timestamptz deleted_at
    }

    accident_info {
        bigint id PK
        bigint benefit_claim_id FK "UK"
        date accident_date
        varchar accident_cause_type
        text accident_cause_detail
        varchar disease_name
        varchar icd10_code
        varchar surgery_name
        varchar surgery_code
        date surgery_date
        date hospitalization_start_date
        date hospitalization_end_date
        date death_date
        text death_cause
    }

    beneficiaries {
        bigint id PK
        bigint benefit_claim_id FK "UK"
        varchar beneficiary_type
        varchar name
        varchar relationship
        varchar account_number
    }

    claim_status_history {
        bigint id PK
        bigint benefit_claim_id FK
        varchar previous_status
        varchar new_status
        bigint changed_by FK
        text change_reason
        timestamptz created_at
    }

    benefit_claims ||--|| accident_info : "1:1"
    benefit_claims ||--o| beneficiaries : "1:0..1"
    benefit_claims ||--o{ claim_status_history : "1:N"
```

---

## データ保持・削除ポリシー

| テーブル | 保持期間 | 削除方式 | 根拠 |
|---|---|---|---|
| benefit_claims | 10年 | 論理削除 → 期間経過後に物理削除 | 保険法・電子帳簿保存法 |
| accident_info | benefit_claimsと同一 | 同上 | |
| submitted_documents | 10年（メタデータ）、ファイル実体は7年 | メタデータは論理削除、ファイル実体は期間後に物理削除 | S-06 |
| audit_logs | 7年以上 | 物理削除不可（追記のみ） | S-06 |
| notifications | 3年 | 物理削除 | |
| reports | 7年（メタデータ + PDF） | 論理削除 | 電子帳簿保存法 |
| マスタ系 | 無期限（有効/無効管理） | 論理削除 | 履歴保持 |
| corporate_approvals | benefit_claimsと同一 | 同上 | |
| assessment_results | benefit_claimsと同一 | 同上 | |
