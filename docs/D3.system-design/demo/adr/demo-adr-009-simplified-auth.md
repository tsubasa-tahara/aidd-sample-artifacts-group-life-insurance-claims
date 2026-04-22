---
id: demo-adr-009-simplified-auth
title: "DEMO-ADR-009: 認証簡略化"
sidebar_label: "DEMO-ADR-009: 認証簡略化"
---

> **注記:** 本ドキュメントはデモ展示用の簡易設計です。本番設計はD2のブループリントを参照してください。

# DEMO-ADR-009: 認証簡略化

## ステータス
承認済み（デモ用）

## コンテキスト

本番設計（D2: ADR-SEC-001）では、認証を既存公式ホームページ（既存ポータル）に完全委譲し、OIDC/SAMLトークンのSSO連携で本システムにアクセスする構成となっている。本システムはログイン画面を持たず、トークン検証・RBAC・セッション管理のみを担当する。

デモ環境では以下の制約がある:

- 既存ポータル（Sample生命公式ホームページ）のテスト環境は利用不可
- SSO連携先（IdP）が存在しない
- MFA検証基盤がない
- デモでは各ロール（従業員、団体事務担当、査定担当者等）での操作を素早く切り替えて見せる必要がある

そのため、本番のSSO連携をスタブ化し、デモ用の簡易認証を実装する。

## 決定

**本番のOIDC/SAMLトークン検証をJWTモック発行に置き換え、ログイン画面でテストユーザーを選択するだけでデモを開始できるようにする。RBACロジック（ADR-SEC-002）はそのまま活かす。**

### 認証フロー比較

#### 本番（ADR-SEC-001）

```
ユーザー → 既存ポータル（ID/PW + MFA） → OIDC/SAMLトークン発行
    → 本システムにリダイレクト → トークン検証（署名・有効期限・issuer）
    → RBAC適用 → アクセス許可
```

#### デモ

```
ユーザー → デモログイン画面（テストユーザー選択） → JWTモック発行
    → RBAC適用（本番同一ロジック） → アクセス許可
```

### スタブ化の範囲

| 本番コンポーネント | デモでの扱い | 理由 |
|---|---|---|
| 既存ポータルとのSSO連携 | スタブ化（デモログイン画面に置換） | IdP環境が利用不可 |
| OIDC/SAMLトークン検証 | JWTモック検証に置換（署名鍵はローカル固定鍵） | IdPの公開鍵がない |
| MFA検証 | スキップ | デモの操作性を優先 |
| トークンリフレッシュ | 有効期限を24時間に設定（リフレッシュ不要） | デモ中の再ログインを回避 |
| RBAC（認可） | **そのまま活かす** | デモでロール別の権限差異を見せるため |
| データスコープ制御 | **そのまま活かす** | 自社データのみ表示等の挙動を見せるため |
| セッションタイムアウト | 24時間に延長（本番は15分） | デモ中の意図しないログアウトを防止 |

## JWTモック発行

### トークン構造

```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "sub": "demo-user-001",
    "iss": "demo-auth-stub",
    "aud": "sample-claims-app",
    "iat": 1712188800,
    "exp": 1712275200,
    "name": "田中太郎",
    "email": "tanaka@demo.example.com",
    "role": "employee",
    "company_id": "COMP-001",
    "employee_id": "EMP-001",
    "department": "営業部"
  }
}
```

### 本番との差分

| 項目 | 本番 | デモ |
|---|---|---|
| 署名アルゴリズム | RS256（IdPの秘密鍵で署名、公開鍵で検証） | HS256（共有シークレットで署名・検証） |
| 署名鍵 | IdPのJWKSエンドポイントから公開鍵を取得 | 環境変数 `JWT_SECRET` に固定値を設定 |
| issuer | 既存ポータルのIdP URL | `demo-auth-stub` |
| 有効期限 | 15分（+ リフレッシュトークン） | 24時間 |
| claims | IdP仕様に準拠 | 最小限のカスタムclaims |

### 実装方針

バックエンド（NestJS）のAuthモジュールに環境切り替えを実装する:

```typescript
// auth.module.ts
@Module({
  providers: [
    {
      provide: 'AUTH_STRATEGY',
      useFactory: (configService: ConfigService) => {
        if (configService.get('AUTH_MODE') === 'demo') {
          return new DemoAuthStrategy();  // JWTモック検証
        }
        return new OidcAuthStrategy();    // 本番OIDC検証
      },
      inject: [ConfigService],
    },
  ],
})
export class AuthModule {}
```

**重要:** `AUTH_MODE=demo` は環境変数で制御し、本番環境では絶対にdemoモードが有効にならないようにする。Terraformのtfvarsで環境ごとに設定。

## テストユーザー定義

デモで使用するテストユーザーを各ロールごとに定義する。ADR-SEC-002のRBAC定義に基づき、全ロールをカバーする。

### ユーザー一覧

| ユーザーID | 名前 | ロール | 所属企業 | 用途 |
|---|---|---|---|---|
| `demo-emp-001` | 田中太郎 | 従業員 | デモ株式会社 (COMP-001) | 請求入力・書類アップロードのデモ |
| `demo-emp-002` | 佐藤花子 | 従業員 | デモ株式会社 (COMP-001) | 別従業員のデータが見えないことの確認 |
| `demo-emp-003` | 鈴木一郎 | 従業員 | テスト商事 (COMP-002) | 別企業のデータが見えないことの確認 |
| `demo-admin-001` | 山田管理者 | 団体事務担当 | デモ株式会社 (COMP-001) | 請求承認・自社データ一覧のデモ |
| `demo-cadmin-001` | 高橋部長 | 企業管理者 | デモ株式会社 (COMP-001) | 企業管理者視点でのデモ |
| `demo-assessor-001` | 渡辺査定 | 査定担当者 | — (社内) | 書類確認・査定処理のデモ |
| `demo-sr-assessor-001` | 伊藤上級 | 上級査定担当者 | — (社内) | 高額案件査定のデモ |
| `demo-mgr-001` | 小林管理 | 査定管理者 | — (社内) | 全件参照・監査ログ確認のデモ |
| `demo-sysadmin-001` | 中村運用 | システム管理者 | — (社内) | マスタデータ管理・ユーザー管理のデモ |

### テストユーザーのシードデータ

```sql
-- テストユーザーシードデータ（デモ環境専用）
-- 本番環境には絶対に投入しないこと

-- 企業マスタ
INSERT INTO companies (id, name, code) VALUES
  ('COMP-001', 'デモ株式会社', 'DEMO001'),
  ('COMP-002', 'テスト商事', 'TEST002');

-- 従業員ユーザー
INSERT INTO users (id, name, email, role, company_id, employee_id) VALUES
  ('demo-emp-001', '田中太郎', 'tanaka@demo.example.com', 'employee', 'COMP-001', 'EMP-001'),
  ('demo-emp-002', '佐藤花子', 'sato@demo.example.com', 'employee', 'COMP-001', 'EMP-002'),
  ('demo-emp-003', '鈴木一郎', 'suzuki@demo.example.com', 'employee', 'COMP-002', 'EMP-003');

-- 団体事務担当・企業管理者
INSERT INTO users (id, name, email, role, company_id) VALUES
  ('demo-admin-001', '山田管理者', 'yamada@demo.example.com', 'group_admin', 'COMP-001'),
  ('demo-cadmin-001', '高橋部長', 'takahashi@demo.example.com', 'company_admin', 'COMP-001');

-- 社内ユーザー
INSERT INTO users (id, name, email, role) VALUES
  ('demo-assessor-001', '渡辺査定', 'watanabe@sample-demo.example.com', 'assessor'),
  ('demo-sr-assessor-001', '伊藤上級', 'ito@sample-demo.example.com', 'senior_assessor'),
  ('demo-mgr-001', '小林管理', 'kobayashi@sample-demo.example.com', 'assessment_manager'),
  ('demo-sysadmin-001', '中村運用', 'nakamura@sample-demo.example.com', 'system_admin');
```

### デモログイン画面

デモ専用のログイン画面を実装し、テストユーザーをカード形式で一覧表示する:

```
┌─────────────────────────────────────────────┐
│         デモ環境ログイン                      │
│  ※ 本画面はデモ専用です                      │
│                                             │
│  ── 従業員 ──                               │
│  [田中太郎]  [佐藤花子]  [鈴木一郎]           │
│                                             │
│  ── 団体事務担当・管理者 ──                   │
│  [山田管理者]  [高橋部長]                     │
│                                             │
│  ── 社内（査定） ──                          │
│  [渡辺査定]  [伊藤上級]  [小林管理]           │
│                                             │
│  ── システム管理 ──                          │
│  [中村運用]                                  │
│                                             │
└─────────────────────────────────────────────┘
```

ユーザーカードをクリックすると、対応するJWTが発行され、即座にダッシュボードに遷移する。

## デモ用認証エンドポイント

| エンドポイント | メソッド | 概要 |
|---|---|---|
| `POST /api/demo/auth/login` | POST | ユーザーIDを受け取り、JWTを発行 |
| `GET /api/demo/auth/users` | GET | テストユーザー一覧を返却（ログイン画面用） |

```typescript
// demo-auth.controller.ts
@Controller('api/demo/auth')
export class DemoAuthController {
  @Post('login')
  async login(@Body() body: { userId: string }) {
    const user = await this.userService.findById(body.userId);
    const token = this.jwtService.sign({
      sub: user.id,
      iss: 'demo-auth-stub',
      name: user.name,
      role: user.role,
      company_id: user.companyId,
      employee_id: user.employeeId,
    }, { expiresIn: '24h' });
    return { access_token: token };
  }

  @Get('users')
  async getUsers() {
    return this.userService.findDemoUsers();
  }
}
```

**セキュリティ対策:** このコントローラは `AUTH_MODE=demo` の場合のみ有効化される。本番ビルドからは除外するか、ミドルウェアでブロックする。

## 根拠

- **RBAC維持**: 認証をスタブ化しても認可ロジックは本番と同一にすることで、ロール別の権限差異をデモで正確に見せられる。これはデモの説得力に直結する
- **HS256の採用**: RS256（公開鍵暗号）はIdPの鍵ペアが必要。デモではHS256（共有シークレット）で十分であり、構成がシンプルになる
- **テストユーザーの網羅性**: ADR-SEC-002で定義された全7ロールをカバーし、データスコープ制御（自社のみ・担当のみ・全件）の動作確認が可能
- **24時間トークン**: デモ中の再ログインは展示のテンポを損なうため、十分な有効期限を設定

## 影響

- **本番との差異**: SSO連携フローが完全に異なるため、デモで「ログイン画面」を見せると本番の認証UXとは乖離する。デモ時に「本番ではSSOで自動ログインする」旨を口頭補足する必要あり
- **セキュリティリスク**: デモ用認証エンドポイントは認証なしでJWTを発行できるため、本番環境で誤って有効化されるとセキュリティインシデントに直結する。環境変数 + ビルド時除外の二重防御を行う
- **テストデータ依存**: テストユーザー・企業マスタのシードデータがDB上に存在する前提。デモ環境構築時にシードスクリプトの実行が必要

## 本番移行時の考慮事項

| 項目 | デモ → 本番での変更 |
|---|---|
| 認証方式 | JWTモック → OIDC/SAML連携（既存ポータルIdP） |
| 署名検証 | HS256（共有シークレット） → RS256（IdPのJWKSエンドポイントから公開鍵取得） |
| ログイン画面 | デモ用画面を削除。本番ではログイン画面なし（既存ポータルからSSOリダイレクト） |
| デモ用エンドポイント | `/api/demo/auth/*` を削除 |
| トークン有効期限 | 24時間 → 15分（+ リフレッシュトークン） |
| MFA | なし → 既存ポータル側で実施（TOTP or FIDO2） |
| セッションタイムアウト | 24時間 → 15分（NFR-SE要件に準拠） |
| テストユーザー | 削除。本番ユーザーは既存ポータル側で管理 |
| RBAC | **変更なし**（デモと同一ロジック） |
| データスコープ制御 | **変更なし**（デモと同一ロジック） |
| バックチャネルログアウト | 未実装 → 既存ポータルからのログアウト通知に対応 |
| 監査ログ（認証系） | 簡易ログ → ADR-SEC-005準拠の完全な認証ログ |
