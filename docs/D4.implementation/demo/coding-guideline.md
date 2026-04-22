---
id: demo-coding-guideline
title: "コーディングガイドライン"
sidebar_label: "コーディングガイドライン"
---

# コーディングガイドライン

## 概要

本書は、企業保険給付金請求手続きサービスのコーディング規約・ディレクトリ構成・命名規則を定義します。
アプリケーション・アーキテクチャブループリント（D2-07）のモジュラーモノリス構成に基づき、開発チーム全体で統一的なコード品質を維持するための指針です。

## 参照ドキュメント

| ドキュメント名 | ファイルパス |
|---|---|
| アプリケーション・アーキテクチャBP | D2.system-requirements/application-architecture-blueprint.md |
| C4モデル レベル2 | D3.system-design/c4model-level2.md |
| ER図（物理データモデル） | D3.system-design/er-diagram.md |
| OpenAPI定義 | D3.system-design/openapi-definition.md |

---

## 技術スタック

| レイヤー | 技術 | バージョン |
|---|---|---|
| フロントエンド | Vue 3 + Vite | Vue 3.4+, Vite 5+ |
| UIコンポーネント | 共通UIライブラリ（Element Plus / 自社共通コンポーネント等） | — |
| バックエンド | Java + Spring Boot | Java 25, Spring Boot 3.5 |
| ORM | Spring Data JPA + Hibernate | Spring Data JPA 3.x / Hibernate 6.x |
| ビルドツール（バックエンド） | Gradle (Kotlin DSL) | 8.10+ |
| パッケージマネージャ（フロントエンド） | pnpm | 9+ |
| データベース | PostgreSQL | 17 |
| キャッシュ | Redis | 7+ | ※ 未使用（将来対応） |
| メッセージキュー | Amazon SQS | — | ※ 未使用（@Async で代替） |
| オブジェクトストレージ | Amazon S3 | — | ※ 未使用（メタデータのみ管理） |
| IaC | Terraform | 1.5+ |
| CI/CD | GitHub Actions | — |

---

## ディレクトリ構成

### バックエンド（フラットレイヤード構成）

ベースパッケージは `jp.co.samplelife.insurance.claims` とし、レイヤーごとにサブパッケージを切るフラット構成を採用する。

```
app/server/
├── build.gradle.kts                     # Gradleビルド定義（Kotlin DSL）
├── settings.gradle.kts
│
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── jp/co/samplelife/insurance/claims/
│   │   │       ├── ClaimsApplication.java          # @SpringBootApplication エントリーポイント
│   │   │       │
│   │   │       ├── controller/                     # REST Controller（全ドメイン）
│   │   │       │   ├── ClaimController.java
│   │   │       │   ├── ApprovalController.java
│   │   │       │   ├── DocumentController.java
│   │   │       │   ├── BeneficiaryController.java
│   │   │       │   ├── IntegrationController.java
│   │   │       │   ├── WorkQueueController.java
│   │   │       │   ├── CorporateController.java
│   │   │       │   ├── MasterController.java
│   │   │       │   ├── DashboardController.java
│   │   │       │   ├── NotificationController.java
│   │   │       │   ├── UserController.java
│   │   │       │   ├── AuditController.java
│   │   │       │   ├── AuthController.java
│   │   │       │   ├── TestUserController.java
│   │   │       │   └── HealthController.java
│   │   │       │
│   │   │       ├── service/                        # ビジネスロジック
│   │   │       │   ├── ClaimService.java
│   │   │       │   ├── ClaimValidationService.java
│   │   │       │   ├── ClaimNumberGenerator.java
│   │   │       │   ├── ClaimStatusService.java
│   │   │       │   ├── ApprovalService.java
│   │   │       │   ├── DocumentService.java
│   │   │       │   ├── BeneficiaryService.java
│   │   │       │   ├── IntegrationService.java
│   │   │       │   ├── WorkQueueService.java
│   │   │       │   ├── ContractInfoService.java
│   │   │       │   ├── MasterService.java
│   │   │       │   ├── UserService.java
│   │   │       │   ├── NotificationTriggerService.java
│   │   │       │   ├── PiiMaskingService.java
│   │   │       │   └── AuditLoggerService.java
│   │   │       │
│   │   │       ├── entity/                         # JPAエンティティ
│   │   │       │   ├── BenefitClaim.java
│   │   │       │   ├── Beneficiary.java
│   │   │       │   ├── User.java
│   │   │       │   ├── CorporateClient.java
│   │   │       │   └── ... (その他全テーブル対応)
│   │   │       │
│   │   │       ├── repository/                     # Spring Data JPA Repository
│   │   │       │   ├── BenefitClaimRepository.java
│   │   │       │   ├── UserRepository.java
│   │   │       │   └── ... (その他全テーブル対応)
│   │   │       │
│   │   │       ├── dto/                            # DTO
│   │   │       │   └── request/
│   │   │       │       └── ClaimRequest.java
│   │   │       │
│   │   │       ├── worker/                         # 非同期ワーカー
│   │   │       │   ├── MalwareScanWorker.java      # サービスから同期呼び出し
│   │   │       │   ├── OcrWorker.java              # サービスから同期呼び出し
│   │   │       │   ├── NotificationWorker.java     # サービスから同期呼び出し
│   │   │       │   ├── PdfWorker.java              # @Async
│   │   │       │   ├── IntegrationWorker.java      # @Async
│   │   │       │   └── StatusPollingWorker.java    # @Scheduled (60秒間隔)
│   │   │       │
│   │   │       ├── security/                       # 認証・認可
│   │   │       │   ├── MockAuthFilter.java         # X-User-Id ヘッダ → DB ルックアップ
│   │   │       │   ├── CurrentUser.java
│   │   │       │   └── SecurityUtils.java
│   │   │       │
│   │   │       ├── config/                         # 設定クラス
│   │   │       │   ├── SecurityConfig.java
│   │   │       │   └── AsyncConfig.java
│   │   │       │
│   │   │       ├── common/                         # 共通基盤
│   │   │       │   ├── enums/
│   │   │       │   │   └── UserRole.java
│   │   │       │   └── util/
│   │   │       │       └── ApiResponse.java
│   │   │       │
│   │   │       └── exception/                      # 例外 + GlobalExceptionHandler (RFC 7807)
│   │   │           ├── GlobalExceptionHandler.java
│   │   │           ├── NotFoundException.java
│   │   │           ├── ConflictException.java
│   │   │           └── ProblemDetailFactory.java
│   │   │
│   │   └── resources/
│   │       ├── application.yml
│   │       ├── db/migration/                       # Flywayマイグレーション
│   │       │   ├── V1__schema.sql
│   │       │   ├── V2__test_data.sql
│   │       │   ├── 
│   │       │   ├── 
│   │       │   └── 
│   │       └── logback-spring.xml
│   │
│   └── test/
│       ├── java/
│       │   └── jp/co/samplelife/insurance/claims/
│       │       ├── unit/                               # UT: JUnit 5 + Mockito
│       │       │   └── service/
│       │       │       ├── ClaimServiceTest.java
│       │       │       ├── ClaimValidationServiceTest.java
│       │       │       └── ... (11ファイル)
│       │       └── integration/                        # ITa: 実DB接続
│       │           └── ClaimsApiIT.java
│       └── resources/
│           └── application-test.yml
```

### フロントエンド（各SPAアプリ共通構成）

```
frontend/
├── pnpm-workspace.yaml
├── package.json
├── packages/
│   ├── employee-app/                    # 従業員向けSPA
│   ├── corporate-app/                   # 団体事務担当・管理者向けSPA
│   ├── internal-app/                    # 社内向けSPA
│   └── shared/                          # 共通ライブラリ
│       ├── components/                  # 共通UIコンポーネント (.vue)
│       ├── composables/                 # 共通Composable（Composition API）
│       ├── api/                         # APIクライアント（OpenAPI生成）
│       ├── types/                       # 共通型定義
│       └── utils/                       # ユーティリティ
│
├── 各アプリ内構成（Vue 3 + Vite）:
│   ├── index.html
│   ├── vite.config.ts
│   └── src/
│       ├── main.ts                      # Vueアプリのエントリーポイント
│       ├── App.vue
│       ├── router/                      # Vue Router定義
│       │   └── index.ts
│       ├── views/                       # ページコンポーネント
│       │   ├── ClaimListView.vue
│       │   ├── ClaimDetailView.vue
│       │   └── ClaimNewView.vue
│       ├── components/                  # アプリ固有コンポーネント
│       ├── composables/                 # アプリ固有Composable
│       ├── stores/                      # Pinia ストア
│       └── lib/                         # アプリ固有ユーティリティ
```

---

## 命名規則

### ファイル名

| 対象 | 規則 | 例 |
|---|---|---|
| Javaファイル | PascalCase（クラス名と一致） | `ClaimService.java`, `CreateClaimRequest.java` |
| Vueコンポーネント | PascalCase（ファイル名） | `ClaimForm.vue`, `DocumentViewer.vue` |
| TypeScript（フロント） | camelCase または kebab-case | `apiClient.ts`, `claim-status.ts` |
| Javaテストファイル | `*Test.java` (UT/IT 共通、IT は接尾辞 `IT` も可) | `ClaimServiceTest.java`, `ClaimRepositoryIT.java` |
| 設定ファイル（バックエンド） | application.yml / プロファイル別 | `application-prod.yml` |

### コード内命名

| 対象 | 規則 | 例 |
|---|---|---|
| クラス名 | PascalCase | `ClaimService`, `BenefitClaim` |
| インターフェース名 | PascalCase（I接頭辞なし） | `ClaimModuleApi`, `ClaimRepository` |
| メソッド名 | camelCase | `createClaim()`, `validateAccidentInfo()` |
| 変数名・フィールド名 | camelCase | `claimNumber`, `benefitTypeId` |
| 定数 | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT`, `CLAIM_STATUS` |
| Enum | PascalCase（値はUPPER_SNAKE_CASE） | `ClaimStatus.PENDING_APPROVAL` |
| パッケージ名 | lowercase（Java命名規則） | `jp.co.samplelife.insurance.claims.claim.application` |
| DBテーブル名 | snake_case（複数形） | `benefit_claims`, `audit_logs` |
| DBカラム名 | snake_case | `claim_number`, `created_at` |
| APIエンドポイント | kebab-case（リソース複数形） | `/api/v1/claims`, `/api/v1/benefit-types` |

---

## 共通Enum定義

### ClaimStatus（請求ステータス）

ER図（er-diagram.md）のステータス一覧と一致させること。

```java
// jp/co/samplelife/insurance/claims/common/enums/ClaimStatus.java
package jp.co.samplelife.insurance.claims.common.enums;

public enum ClaimStatus {
    /** 下書き */
    DRAFT("下書き"),
    /** 団体事務担当承認待ち */
    PENDING_APPROVAL("団体事務担当承認待ち"),
    /** 差戻し中 */
    REJECTED("差戻し中"),
    /** 当社受付待ち */
    PENDING_SUBMISSION("当社受付待ち"),
    /** 受付完了 */
    RECEIVED("受付完了"),
    /** 書類確認中 */
    DOCUMENT_CHECK("書類確認中"),
    /** 書類差戻し */
    DOCUMENT_REJECTED("書類差戻し"),
    /** 既存システム連携済み */
    SENT_TO_LEGACY("既存システム連携済み"),
    /** 査定中 */
    ASSESSMENT_IN_PROGRESS("査定中"),
    /** 支払承認済み */
    PAYMENT_APPROVED("支払承認済み"),
    /** 支払完了 */
    PAYMENT_COMPLETED("支払完了"),
    /** 不支払い */
    PAYMENT_REJECTED("不支払い"),
    /** 支払保留 */
    PAYMENT_ON_HOLD("支払保留"),
    /** 振込エラー */
    TRANSFER_ERROR("振込エラー"),
    /** 請求保留 */
    CLAIM_ON_HOLD("請求保留");

    private final String label;

    ClaimStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
```

### NotificationCode（通知コード）

batch-detail.md の通知コード一覧と一致させること。

```java
// jp/co/samplelife/insurance/claims/common/enums/NotificationCode.java
package jp.co.samplelife.insurance.claims.common.enums;

public enum NotificationCode {
    /** 請求提出完了 → 従業員 */
    DN_30("DN-30"),
    /** 団体事務担当差戻し → 従業員 */
    DN_31("DN-31"),
    /** 書類不備差戻し → 従業員 */
    DN_32("DN-32"),
    /** 査定結果受信 → 従業員 */
    DN_33("DN-33"),
    /** 支払完了 → 従業員 */
    DN_34("DN-34"),
    /** 不支払い → 従業員（D2では未定義だが、従業員への不支払い通知として追加（DN-45の従業員版）） */
    DN_35("DN-35"),
    /** 承認依頼 → 団体事務担当 */
    DN_40("DN-40"),
    /** 請求受付完了 → 団体事務担当 */
    DN_41("DN-41"),
    /** 書類不備 → 団体事務担当 */
    DN_42("DN-42"),
    /** 査定結果（団体事務担当向け） → 団体事務担当 */
    DN_43("DN-43"),
    /** 支払関連（団体事務担当向け）44 → 団体事務担当 */
    DN_44("DN-44"),
    /** 支払関連（団体事務担当向け）45 → 団体事務担当 */
    DN_45("DN-45"),
    /** 支払関連（団体事務担当向け）46 → 団体事務担当 */
    DN_46("DN-46"),
    /** 支払関連（団体事務担当向け）47 → 団体事務担当 */
    DN_47("DN-47"),
    /** 督促（30日経過） → 団体事務担当 */
    DN_48("DN-48"),
    /** 請求保留（60日経過） → 団体事務担当 */
    DN_49("DN-49"),
    /** 新規案件受付 → 査定担当者 */
    DN_50("DN-50"),
    /** 書類再提出完了 → 査定担当者 */
    DN_51("DN-51"),
    /** 既存システム連携完了 → 査定担当者 */
    DN_52("DN-52");

    private final String code;

    NotificationCode(String code) {
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
```

---

## コーディング規約

### Java

- Java 25 の言語機能（records、sealed classes、pattern matching、virtual threads 等）を積極的に活用する
- `null` の使用は最小化し、`Optional` で表現できる箇所は `Optional` を用いる
- 不変オブジェクトを基本とする。DTO は record で定義する
- 例外は検査例外（checked exception）よりも非検査例外（RuntimeException 系）を基本とする
- 早期 return を心がけ、深いネストを避ける
- 静的解析（Spotless + Checkstyle + ErrorProne）はビルド時に強制する

### エラーハンドリング

- ビジネスルール違反は独自例外（`BusinessException` 派生）を `throw` する
- システム境界（外部 API 呼び出し・DB 操作）の `IOException` 等は適切な業務例外にラップする
- アプリケーション全体の例外マッピングは `@RestControllerAdvice` でグローバルに定義し、Spring の `ProblemDetail`（RFC 7807）形式でレスポンスを返却する

```java
// 例外階層の基底クラス
public abstract class BusinessException extends RuntimeException {
    private final String problemType;
    private final int status;

    protected BusinessException(String problemType, int status, String message) {
        super(message);
        this.problemType = problemType;
        this.status = status;
    }
    public String getProblemType() { return problemType; }
    public int getStatus() { return status; }
}

// 具体例: バリデーション例外
public class ValidationException extends BusinessException {
    private final List<FieldError> errors;
    public ValidationException(List<FieldError> errors) {
        super("https://api.example.com/problems/validation-error", 422, "入力内容にエラーがあります");
        this.errors = errors;
    }
    public List<FieldError> getErrors() { return errors; }
    public record FieldError(String field, String message) {}
}

// グローバル例外ハンドラ（RFC 7807 ProblemDetail）
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ValidationException.class)
    public ProblemDetail handleValidation(ValidationException ex, HttpServletRequest req) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.valueOf(ex.getStatus()), ex.getMessage());
        problem.setType(URI.create(ex.getProblemType()));
        problem.setTitle("Validation Error");
        problem.setInstance(URI.create(req.getRequestURI()));
        problem.setProperty("errors", ex.getErrors());
        return problem;
    }
}
```

### APIエラーレスポンス（RFC 7807）

Spring の `ProblemDetail` を返すと、フレームワークが下記のような JSON にシリアライズする。

```json
{
  "type": "https://api.example.com/problems/validation-error",
  "title": "Validation Error",
  "status": 422,
  "detail": "入力内容にエラーがあります",
  "instance": "/api/v1/claims/123",
  "errors": [
    { "field": "accidentDate", "message": "事故日は責任開始日以降の日付を入力してください" }
  ]
}
```

### ログ

- 構造化ログ（JSON 形式）を使用。Logback + `logstash-logback-encoder` を採用する
- 個人情報（PII）をログに含めない
- 相関 ID（traceId / spanId）は Spring Boot の Micrometer Tracing で自動付与する
- ログレベル: `ERROR` > `WARN` > `INFO` > `DEBUG`

```java
private static final Logger log = LoggerFactory.getLogger(ClaimService.class);

// OK - 業務キーのみ
log.atInfo()
    .addKeyValue("claimId", "CLM-2026-000001")
    .addKeyValue("action", "submit")
    .log("Claim submitted");

// NG - 個人情報を含む
log.info("Claim submitted: name={}, disease={}", name, disease);
```

### モジュール間通信

- ドメインモジュール間は**公開インターフェース（spi パッケージ）経由**で通信し、他モジュールの内部実装クラスへの直接 import を禁止する
- DI はコンストラクタインジェクションを基本とする（フィールドインジェクション禁止）
- Spring Modulith を導入し、モジュール境界違反を ArchUnit テストで強制する

```java
// OK - 公開SPIインターフェース経由（コンストラクタインジェクション）
@Service
public class ApprovalService {
    private final ClaimModuleApi claimModuleApi;

    public ApprovalService(ClaimModuleApi claimModuleApi) {
        this.claimModuleApi = claimModuleApi;
    }
}

// NG - 他モジュールのServiceクラスを直接import
import jp.co.samplelife.insurance.claims.claim.application.ClaimService; // 禁止
```

### データアクセス

- データアクセスは Spring Data JPA Repository を介して行う。生 SQL は原則禁止し、カスタムクエリは `@Query`（JPQL）を利用する
- 楽観的排他制御: エンティティに `@Version` フィールドを宣言し、Hibernate に管理させる
- トランザクション境界はサービス層メソッドに `@Transactional` を付与する（読み取り専用は `@Transactional(readOnly = true)`）
- 論理削除: Hibernate の `@SQLDelete` + `@SQLRestriction` で `deleted_at` を自動的にクエリ条件へ含める
- 要配慮個人情報の暗号化: `[E]` マーク付きカラムは JPA `AttributeConverter`（`@Convert`）で透過的に暗号化／復号する

```java
// Repository インターフェース
public interface ClaimRepository extends JpaRepository<BenefitClaim, Long> {

    Optional<BenefitClaim> findByClaimNumber(String claimNumber);

    @Query("""
        SELECT c FROM BenefitClaim c
        WHERE c.status = :status AND c.corporateId = :corporateId
        ORDER BY c.submittedAt DESC
        """)
    List<BenefitClaim> findByStatusForCorporate(
            @Param("status") ClaimStatus status,
            @Param("corporateId") Long corporateId);
}

// エンティティ（論理削除 + 楽観ロック + PII暗号化）
@Entity
@Table(name = "benefit_claims")
@SQLDelete(sql = "UPDATE benefit_claims SET deleted_at = NOW() WHERE id = ? AND version = ?")
@SQLRestriction("deleted_at IS NULL")
public class BenefitClaim {

    @Id
    @GeneratedValue
    private Long id;

    @Column(name = "claim_number", nullable = false, unique = true)
    private String claimNumber;

    @Enumerated(EnumType.STRING)
    private ClaimStatus status;

    @Convert(converter = EncryptedStringConverter.class)
    @Column(name = "disease_name")
    private String diseaseName; // [E] 要配慮個人情報

    @Version
    private Long version;

    @Column(name = "deleted_at")
    private Instant deletedAt;
}

// サービス層
@Service
public class ClaimService {

    private final ClaimRepository claimRepository;

    public ClaimService(ClaimRepository claimRepository) {
        this.claimRepository = claimRepository;
    }

    @Transactional
    public BenefitClaim submit(Long claimId) {
        BenefitClaim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new ClaimNotFoundException(claimId));
        claim.submit();
        return claim; // dirty checking で自動 UPDATE
    }
}
```

### セッション/認証

- 認証・認可は Spring Security で構成する
- セッションは Redis に格納（Spring Session Data Redis）
- SSO 連携は OIDC/SAML を `spring-security-oauth2-client` / `spring-security-saml2-service-provider` で実装する
- 全 API はデフォルト deny。`SecurityFilterChain` で認可ルールを宣言し、メソッドレベルでは `@PreAuthorize` を併用する

```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/health").permitAll()
                .requestMatchers("/api/v1/webhooks/**").hasRole("SYSTEM")
                .anyRequest().authenticated())
            .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()));
        return http.build();
    }
}

@Service
public class ClaimService {

    @PreAuthorize("hasRole('ASSESSOR') or @claimAccessChecker.canAccess(#claimId, authentication)")
    public BenefitClaim findById(Long claimId) {
        // ...
    }
}
```

---

## テスト規約

テスティングフレームワークは JUnit 5 + Mockito + AssertJ を基本とする。
DB を用いた結合テストは本番では Testcontainers で本物の PostgreSQL を起動して実行する想定だが、デモ実装では稼働中のデモ用 PostgreSQL コンテナをそのまま使う（後述「デモ実装の簡素化」参照）。

| レベル | 本番想定の配置 | デモ実装での実体 | カバレッジ目標 | テスト名規則 |
|---|---|---|---|---|
| UT | `src/test/java/.../\{module\}/application/` | `app/server/src/test/java/.../unit/service/` ほか | 80%以上（行カバレッジ、Jacoco計測） | 「〜の場合、〜を返す」形式 |
| ITa | `src/test/java/.../integration/` | `app/server/src/test/java/.../integration/ClaimsApiIT.java` | 主要パス網羅 | 「api_GET_/path_returns_期待」形式 |
| ITb | `src/test/java/.../e2e/` | `app/itb-smoke.mjs` (Playwright + API ハイブリッド) | シナリオベース | 「UC-XX: シナリオの正常系」形式 |

### UTの原則

- AAA パターン（Arrange-Act-Assert）で構造化
- 外部依存のみモック化（内部モジュールのモック禁止）
- テストデータはファクトリパターン or Test Data Builder で生成
- Controller テストは `@WebMvcTest` + `MockMvc`、Repository テストは `@DataJpaTest` + Testcontainers

```java
@ExtendWith(MockitoExtension.class)
class ClaimServiceTest {

    @Mock private ClaimRepository claimRepository;
    @InjectMocks private ClaimService claimService;

    @Nested
    class CreateClaim {

        @Test
        void 有効な入力の場合_DRAFT状態の請求を作成する() {
            // Arrange
            CreateClaimRequest request = ClaimTestFactory.aCreateRequest()
                    .withClaimType("HOSPITALIZATION")
                    .build();
            when(claimRepository.save(any(BenefitClaim.class)))
                    .thenAnswer(inv -> inv.getArgument(0));

            // Act
            BenefitClaim result = claimService.createClaim(request);

            // Assert
            assertThat(result.getStatus()).isEqualTo(ClaimStatus.DRAFT);
            verify(claimRepository).save(any(BenefitClaim.class));
        }
    }
}

// Repository結合テスト（Testcontainers）
@DataJpaTest
@Testcontainers
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class ClaimRepositoryIT {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired private ClaimRepository claimRepository;

    @Test
    void claimNumberで請求を取得できる() {
        // ...
    }
}
```

---

## セキュリティ規約

| ルール | 詳細 |
|---|---|
| SQLインジェクション対策 | Spring Data JPA / JPQL を使用（パラメータバインド自動適用）。Native Query は原則禁止、必要時は `@Query(nativeQuery = true)` + `:param` バインド必須 |
| XSS対策 | Vue 3 のテンプレート自動エスケープを使用。`v-html` 禁止（やむを得ない場合は DOMPurify でサニタイズ） |
| CSRF対策 | Spring Security の CSRF プロテクション（CookieCsrfTokenRepository）を有効化 |
| 認証バイパス防止 | Spring Security の `SecurityFilterChain` でデフォルト deny。全 API は明示的に認可ルールを宣言 |
| 個人情報ログ出力禁止 | 監査ログ以外にPIIを出力しない |
| 依存関係管理 | 既知の脆弱性があるライブラリの使用禁止。CI/CDで Dependency-Check / Trivy SCA を自動実行 |
| ライセンス | GPL系ライブラリの使用は要事前承認 |

### 監査ログのPIIマスキング

audit_logsテーブルのchange_detail（変更前後の値）に格納する際、
以下の[E]マーク付きフィールドはハッシュ化して記録する：

- disease_name → SHA-256ハッシュ
- surgery_name → SHA-256ハッシュ
- accident_cause_detail → SHA-256ハッシュ
- death_cause → SHA-256ハッシュ
- account_number → 下4桁のみ保持
- display_name → イニシャル化（例: 山田太郎 → 山\*太\*）

変更の有無は判定可能だが、原文は復元不可能とする。

### PIIマスキングマトリクス

FN-13（要配慮個人情報マスキング）に基づく、ロール別のPIIフィールド閲覧権限を定義する。

| フィールド | 従業員 | 団体事務担当 | 企業管理者 | 査定担当者 | 上級査定担当者 | 査定管理者 | システム管理者 |
|---|---|---|---|---|---|---|---|
| 傷病名（disease_name） | 全閲覧可（自己データのみ） | マスク | マスク | 全閲覧可 | 全閲覧可 | 全閲覧可 | マスク |
| 入院期間詳細 | 全閲覧可（自己データのみ） | 日数のみ | 日数のみ | 全閲覧可 | 全閲覧可 | 全閲覧可 | 全閲覧可 |
| 手術名（surgery_name） | 全閲覧可（自己データのみ） | マスク | マスク | 全閲覧可 | 全閲覧可 | 全閲覧可 | マスク |
| 診断書内容 | 全閲覧可（自己データのみ） | 閲覧不可 | 閲覧不可 | 全閲覧可 | 全閲覧可 | 全閲覧可 | 全閲覧可 |
| 事故原因詳細（accident_cause_detail） | 全閲覧可（自己データのみ） | マスク | マスク | 全閲覧可 | 全閲覧可 | 全閲覧可 | 全閲覧可 |
| 死亡原因（death_cause） | 全閲覧可（自己データのみ） | マスク | マスク | 全閲覧可 | 全閲覧可 | 全閲覧可 | 全閲覧可 |

- **全閲覧可（自己データのみ）**: 従業員は自分自身の請求データのみ閲覧可能
- **マスク**: 先頭1文字+「***」で表示（例: 「急***」）
- **日数のみ**: 入院日数は表示するが、入院日・退院日の詳細は非表示
- **閲覧不可**: フィールド自体をAPIレスポンスに含めない

#### OCR 抽出フィールドの取り扱い (FN-18 連動)

`PiiMaskingService` の実装では、上表の `disease_name` / `surgery_name` に加えて
**OCR 抽出版** (`extractedDiseaseName`, `extractedSurgeryName`) も同じマスク規則を
適用している。診断書 OCR の結果として API レスポンスに含まれる場合に、CORP_STAFF /
CORP_ADMIN がオリジナル PII を覗き見できないようにするためで、Java 側の
`FIELDS_TO_MASK` セットで明示的に管理している。本マトリクス自体は閲覧者の視点で
書かれているため、フィールド数を増やすのではなく「OCR 抽出版も同じ規則を適用」と
いう脚注として記載している。

#### デモ実装の簡素化（PII 暗号化）

本ガイドライン §セキュリティ規約 では SHA-256 ハッシュ化や下4桁保持等の規定があるが、
デモ実装ではシード DB に実 PII が無いため適用していない。本番化時には
`audit_logs.change_detail` への保存処理に AOP でハッシュ化フィルタを差し込む想定。

---

## Git規約

### ブランチ戦略

```
main（本番リリース用）
  └── develop（開発統合ブランチ）
       ├── feature/CLM-123-create-claim（機能開発）
       ├── fix/CLM-456-validation-error（バグ修正）
       └── chore/CLM-789-update-deps（保守作業）
```

### コミットメッセージ

```
<type>(<scope>): <subject>

type: feat, fix, refactor, test, docs, chore
scope: claim, approval, document, integration, master, auth, notification, audit, reporting, infra
subject: 日本語OK。変更内容を簡潔に

例:
feat(claim): 給付金支払請求の一時保存機能を追加
fix(document): マルウェアスキャン結果のステータス更新漏れを修正
test(approval): 企業承認・差戻しのUTを追加
```

---

## デモ実装の簡素化

本ガイドラインの大部分は **本番環境を想定した規約** であり、デモ実装 (`app/`) では学習目的・コスト目的で意図的に簡素化している箇所がある。実装と本ガイドラインの差分を以下に明示する。

### バックエンド構成
| 項目 | 本ガイドライン (本番想定) | デモ実装の実体 | 理由 |
|---|---|---|---|
| パッケージ構成 | モジュラーモノリス（`claim/api/`, `claim/application/`, `claim/domain/`, `claim/infrastructure/`, `claim/dto/`, `claim/spi/` をモジュールごとに分割） | フラット構成（`controller/`, `service/`, `entity/`, `repository/`, `dto/`, `worker/`, `config/`, `security/`, `common/`, `exception/`） | デモは UC 単位の縦串実装（`d4-implement-usecase` スキル）で進める方が学習効率が高く、Spring Modulith の境界制御は不要 |
| キャッシュ | Redis 7+ | 未使用 | 同時アクセス想定が小さいデモ用途では JPA + DB 直読みで十分（demo-adr-004） |
| メッセージキュー | Amazon SQS | `@Async` + `@Scheduled`（in-process） | デモは AWS への依存を最小化（demo-adr-005） |
| オブジェクトストレージ | Amazon S3 | ローカルファイルシステム / 未実装 | 同上 |
| 認証 | OAuth2 / OIDC + Spring Security | `MockAuthFilter`（`X-User-Id` ヘッダ → DB ルックアップ → DB ロール採用） | デモログイン画面でペルソナ切替できるシンプルさを優先（demo-adr-009） |

### フロントエンド構成
| 項目 | 本ガイドライン (本番想定) | デモ実装の実体 | 理由 |
|---|---|---|---|
| リポジトリ構成 | pnpm workspace + 3 SPA (`employee-app` / `corporate-app` / `internal-app`) + `shared/` | 単一 Vue 3 + Vite アプリ (`app/src/`)、ルーターで全画面集約 | 3 SPA は本番のドメイン分離、デモは 1 リポ 1 アプリで十分 |
| 言語 | TypeScript | JavaScript | デモ用に型生成・型チェックの工程をスキップ |
| 状態管理 | Pinia | コンポーネント `ref()` + `computed()` 直叩き | グローバル状態が少ないため不要 |

### テスト
| 項目 | 本ガイドライン (本番想定) | デモ実装の実体 | 理由 |
|---|---|---|---|
| UT 配置 | `src/test/java/.../\{module\}/application/` | `app/server/src/test/java/.../unit/service/` ほか | フラット構成に合わせる |
| ITa 配置・基盤 | `src/test/java/.../integration/` + Testcontainers | `app/server/src/test/java/.../integration/ClaimsApiIT.java`、稼働中のデモ用 PostgreSQL コンテナ (`docker compose up postgres`) を共用 | Colima 環境で Testcontainers + docker-java の API バージョン折衝が不安定なため、デモでは安定性優先 |
| ITb | `src/test/java/.../e2e/`（Java + Selenium 等） | `app/itb-smoke.mjs`（Playwright + API ハイブリッド） | フロントが Vue 3 / JS なので Playwright JS が自然。コードベースとツールチェインが揃う |

### Git ブランチ戦略
| 項目 | 本ガイドライン (本番想定) | デモ実装の実体 |
|---|---|---|
| ブランチモデル | `main` ← `develop` ← `feature/CLM-XXX` の 3 段 GitFlow | `main` ← `feature/*` の 2 段 GitHub Flow |

### API 形状の差分 (OpenAPI vs 実装)

`docs/D3.system-design/openapi-definition.md` の `CreateClaimRequest` スキーマは
本番想定の **ネスト構造 + snake_case** を採用している:

```yaml
CreateClaimRequest:
  properties:
    claim_type: { type: string, enum: [HOSPITALIZATION, SURGERY, OUTPATIENT, DEATH, HIGH_DISABILITY] }
    accident_info:
      $ref: '#/components/schemas/AccidentInfoInput'  # accident_date, disease_name, ...
    bank_account:
      $ref: '#/components/schemas/BankAccountInput'
    beneficiary:
      $ref: '#/components/schemas/BeneficiaryInput'
```

一方、デモ実装の `app/server/.../dto/request/ClaimRequest.java` は **フラット +
camelCase** を採用している:

```java
public record ClaimRequest(
    String claimType,           // OpenAPI: claim_type
    LocalDate accidentDate,     // OpenAPI: accident_info.accident_date
    String diseaseName,         // OpenAPI: accident_info.disease_name
    String bankCode,            // OpenAPI: bank_account.bank_code
    ...
)
```

差分の理由:
- デモは UC 単位でフォームを段階的に PUT する設計（`PUT /claims/\{id\}` を画面遷移ごとに呼ぶ）。
  ネスト構造だと部分更新の表現が冗長になる
- フロントが Vue 3 + JavaScript で型生成しないため、camelCase 直バインドが扱いやすい
- 受取人入力 (`BeneficiaryInput`) は別 API (`/claims/\{id\}/beneficiaries`) に分離済み

`HIGH_DISABILITY` クレームタイプは UC-03 が **デモスコープ外** のため
`@Pattern` enum に含めていない。本番化時には DEMO-ADR-001 を更新するか、
`HIGH_DISABILITY` 用の専用バリデーション（医師判定情報の必須化等）を追加する。

### 書類アップロード検証の差分 (NFR-SE-42)

D2 `nonfunctional-requirement.md` の **NFR-SE-42** および
`security-architecture-blueprint.md` では、ファイル形式制限について以下を要求している:

> アップロード可能なファイル形式をJPEG、PNG、PDFに限定すること。
> ファイルヘッダ（マジックバイト）によるファイル形式の検証を実施し、拡張子偽装を検知すること

デモ実装 (`DocumentService.upload` および `DocUploadPage.vue`) では:

| 検証項目 | 仕様 | デモ実装 |
|---|---|---|
| MIME type ホワイトリスト | ✅ 必須 | ✅ 実装あり (`image/jpeg` / `image/png` / `application/pdf`) |
| 拡張子ホワイトリスト | ✅ 必須 | ✅ 実装あり (`.jpg`/`.jpeg`/`.png`/`.pdf` の正規表現) |
| サイズ上限 (10MB) | ✅ 必須 | ✅ 実装あり (フロント・サーバ両方) |
| **マジックバイト検証** | ✅ 必須 | ❌ **未実装**（メタデータのみで実バイトは保存していないため） |

デモではファイル本体を保存しない（メタデータのみ DB に記録）ため、マジックバイト
検証はそもそも適用不能。本番化時にはストレージ層 (S3 等) への保存前に Apache Tika
等で MIME 検出を行う実装が必要。

### 本番化時のチェックリスト
デモから本番へ昇格させる際は、上記の差分を本ガイドライン記載の本番想定に揃える必要がある。特に:

- [ ] パッケージ構成のモジュラーモノリス化（モジュール境界 = ADR で明示）
- [ ] Redis / SQS / S3 のクラウド化（infra/ の Terraform は対応済）
- [ ] OAuth2/OIDC への認証切替（`MockAuthFilter` の置換）
- [ ] フロントエンドの TypeScript 化と pnpm workspace 化
- [ ] Testcontainers 化（Docker API バージョン問題の解決）
- [ ] `develop` ブランチ運用の導入
- [ ] OpenAPI スキーマ (snake_case ネスト) と DTO (camelCase フラット) の整合 → DTO 側を OpenAPI に揃えるか、OpenAPI 側を実装に揃える
- [ ] HIGH_DISABILITY (UC-03) クレームタイプの実装と医師判定ワークフロー追加
- [ ] アップロードファイルのマジックバイト検証 (Apache Tika 等)
- [ ] PII 暗号化 (audit_logs.change_detail への SHA-256 ハッシュ化)
