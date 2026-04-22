---
id: demo-adr-002-nestjs-monolith
title: "DEMO-ADR-002: NestJSモノリス採用"
sidebar_label: "DEMO-ADR-002: NestJSモノリス"
---

> **注記**: 本ドキュメントはデモ展示用の簡易設計です。本番設計はD3を参照してください。

> ⚠️ **撤回 (2026-04-08)**: 本 ADR の「NestJS（TypeScript）モノリス採用」決定は撤回された。
> ユーザー要件として **Java 25 LTS + Spring Boot 3.5 + Gradle (Kotlin DSL)** が指定されたため、
> 後続の意思決定は `.ai-context/decisions/2026-04-08_java-backend-migration-and-d4-workflow.md`
> および `docs/D3.system-design/demo/coding-guideline.md` を参照のこと。
>
> 本 ADR は履歴保存目的で残してあるが、技術スタックに関する記述は **無効** である。
> 「NestJSミドルウェアで API Gateway を代替する」等の運用方針も Java 版では Spring Security
> + `MockAuthFilter` に置き換わっている。

# DEMO-ADR-002: NestJSモノリス採用 [SUPERSEDED]

## ステータス
**撤回** (Superseded by Java/Spring Boot 移行決定 - 2026-04-08)

## コンテキスト

D2アプリケーションアーキテクチャブループリント（ADR-APP-001）では、**モジュラーモノリス**を採用し、バックエンド技術として「Java (Spring Boot) / TypeScript (NestJS) 等」を両論併記している。フロントエンドはADR-APP-002で「3つのSPA（employee-app, corporate-app, internal-app）をReact/Next.jsで構築し、共通UIコンポーネントライブラリで統一」と定義されている。API GatewayはADR-APP-003で「Kong / AWS API Gateway等による認証・認可・レートリミットの一元管理」を規定している。

デモ構築にあたり、以下の制約がある:
- 単一開発者が短期間で全UC（UC-01〜UC-15）を実装する必要がある
- フロントエンド3アプリ + バックエンドAPI + API Gatewayの個別構築は工数的に現実的でない
- デモの目的は業務フローの体験であり、本番レベルのスケーラビリティ・独立デプロイは不要

## 決定

### バックエンド: NestJS（TypeScript）モノリスを採用する

D2で両論併記されていた技術選択肢のうち、TypeScript (NestJS) を確定する。

### フロントエンド: Vue.js 単一SPAに統合する

D2で定義された3つのSPA（employee-app, corporate-app, internal-app）を、Vue.js による単一SPAに統合する。ロール別の画面表示はルーティングとRBACガードで制御する。

### API Gateway: NestJSミドルウェアで代替する

Kong / AWS API Gatewayを使用せず、NestJSのミドルウェア・ガード・インターセプターでAPI Gateway相当の機能を実現する。

## 根拠

### NestJS選定の根拠

| 評価軸 | Java (Spring Boot) | TypeScript (NestJS) | デモでの判断 |
|---|---|---|---|
| 開発速度 | コンパイル必要、ボイラープレート多い | ホットリロード、コード量少ない | NestJS有利。デモは速度優先 |
| フロントとの言語統一 | Java/TypeScriptで分離 | フロント(Vue/TS)と同一言語 | NestJS有利。型定義の共有が可能 |
| モジュールシステム | Spring Modules | NestJS Modules | 同等。どちらもDI/モジュール分離をサポート |
| エンタープライズ実績 | 豊富（金融・保険領域で実績多数） | 増加中だが金融領域では相対的に少ない | 本番ではSpring Bootが有利だが、デモでは考慮不要 |
| DDD適合性 | 成熟したDDDサポート | モジュール境界による分離は可能 | 同等 |
| デプロイ・運用 | JVM起動時間、メモリ消費大 | Node.js、軽量起動 | NestJS有利。デモ環境のリソース制約に適合 |
| チーム学習コスト | Java経験者が多い（開発ベンダーの主力スタック） | TypeScript統一で学習コスト低 | デモは単一開発者のため、言語統一のメリットが大きい |

**結論**: デモでは開発速度・言語統一・軽量運用のメリットが大きいNestJSを採用する。本番では改めてJava/TypeScriptの選定判断を行う（エンタープライズ実績・チーム体制を考慮）。

### Vue.js単一SPA統合の根拠

D2 ADR-APP-002では3つのSPAに分離する理由を「独立したリリースサイクル」「スマートフォン最適化と業務画面最適化の両立」としている。

| 評価軸 | 3 SPA（D2本番設計） | 単一SPA（デモ） |
|---|---|---|
| 独立リリース | 可能 | 不要（デモは一括デプロイ） |
| 画面最適化 | チャネル別に最適化 | レスポンシブ + ロール別レイアウトで対応可能 |
| 共通コンポーネント管理 | 別リポジトリでライブラリ化 | 同一プロジェクト内で直接共有 |
| 開発工数 | 3アプリの個別セットアップ・ビルド・デプロイ | 1アプリのみ |
| コード重複 | ライブラリ化で解消するが設計工数がかかる | 重複なし |

**結論**: デモでは独立リリースの必要がなく、単一SPAに統合することで開発工数を大幅に削減できる。

**React ではなく Vue.js を選定した理由**:

| 評価軸 | React / Next.js | Vue.js | 判断 |
|---|---|---|---|
| D2での記載 | 「React / Next.js（または同等のSPAフレームワーク）」 | 「同等のSPAフレームワーク」に該当 | どちらもD2の選択肢内 |
| 学習曲線 | JSX・状態管理の選択肢が多く初期判断コスト高 | テンプレート構文・Composition APIで直感的 | デモ開発速度ではVue有利 |
| 単一ファイルコンポーネント | 別途CSS-in-JS等の選定が必要 | SFC（.vue）で完結 | 構成がシンプル |
| 状態管理 | Redux/Zustand等の選定が必要 | Pinia（公式推薦）で統一 | 判断コスト低 |
| TypeScript統合 | 良好 | 良好（Vue 3 + TypeScript） | 同等 |

### API Gatewayの代替方針

D2 ADR-APP-003で定義されたAPI Gatewayの責務を、NestJSの機能で代替する。

| API Gateway責務（D2） | デモでの代替手段 |
|---|---|
| SSOトークン検証 | NestJS AuthGuard（モックJWT検証） |
| RBAC認可 | NestJS RolesGuard（カスタムデコレータ） |
| レートリミット | NestJS ThrottlerModule（@nestjs/throttler） |
| APIバージョニング | NestJS URI Versioning（`/api/v1/...`） |
| ルーティング | NestJS Controller routing |
| リクエストログ | NestJS LoggingInterceptor |

## モジュール構成

D2 ADR-APP-001のドメインモジュール構成を維持し、NestJSのModule機構で実装する。

```
src/
  modules/
    claim/          # 請求管理（FN-01〜FN-09）
    approval/       # 企業承認（FN-10〜FN-13）
    reception/      # 請求受付（FN-14〜FN-16）
    document/       # 書類管理（FN-17〜FN-20）
    integration/    # 既存システム連携（FN-21〜FN-23）※全モック
    master/         # マスタ管理（FN-26）
    notification/   # 通知（FN-28）※システム内通知のみ
    auth/           # 認可・セッション管理（FN-24, FN-30）※モック認証
    audit/          # 監査（FN-29）
    reporting/      # レポート（FN-25, FN-27）
  common/
    guards/         # AuthGuard, RolesGuard
    interceptors/   # LoggingInterceptor
    filters/        # ExceptionFilter（RFC 7807準拠）
    decorators/     # @Roles(), @CurrentUser()
```

モジュール間の依存は、NestJSのmodule exportsとDI（依存性注入）でインターフェース経由に制限する。この設計はD2のモジュラーモノリス方針と整合しており、本番で個別サービスに分離する際の境界を維持する。

## 影響

- フロントエンドとバックエンドがTypeScriptで統一されるため、APIの型定義（DTOクラス）をフロント・バック間で共有できる
- 単一SPAのため、チャネル間の画面遷移がシームレスになる（デモ展示時に「従業員→団体事務担当→査定担当者」のロール切替がスムーズ）
- API Gatewayが無いため、本番で必要となるmTLS終端・地理的レートリミット・DDoS緩和は実現できない
- NestJSのモジュール境界は、本番でのサービス分離の参考にはなるが、Spring BootのBean管理とは設計パラダイムが異なるため、Java移行時はモジュール設計を再検討する必要がある

## 本番移行時の考慮事項

| 観点 | デモ→本番で必要な対応 |
|---|---|
| バックエンド技術 | Java (Spring Boot) vs NestJS の最終判断。開発ベンダーのチーム体制・Java経験者の有無が重要な判断材料。NestJS続行の場合はデモのモジュール構成をベースにできる |
| フロントエンド分離 | 単一SPA → 3 SPA への分離。Vue.jsを継続する場合はモノレポ（Nx/Turborepo）で共通コンポーネントをpackage化。Reactに変更する場合はコンポーネントの書き直しが必要 |
| API Gateway | NestJSミドルウェア → Kong / AWS API Gateway への移行。認証・認可・レートリミットのロジックを外部化 |
| モジュール分離 | NestJS Modules → 将来のサービス分離時に、モジュール間通信をHTTP/gRPC/メッセージングに置き換え |
| ビルド・デプロイ | 単一コンテナ → フロント(CDN) + バックエンド(ECS/EKS) + API Gateway の個別デプロイパイプライン構築 |
