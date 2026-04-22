# AI駆動開発 成果物サンプル — 企業保険給付金請求手続きサービス

[AI駆動開発テンプレート](https://github.com/Acceler-Digital/aidd-artifacts-template)（以下、AIDDテンプレート）を使って実プロジェクトを進めた場合に、**どのような成果物体系が生まれるのか**を具体的に示すサンプルリポジトリです。

実在の企業ではなく、架空の生命保険会社「**Sample生命保険株式会社**」における **企業保険（団体定期保険・総合福祉団体定期保険 等）の給付金請求手続きWeb** という題材で、ビジネス要求〜システム設計〜品質保証計画までの一連のドキュメントを [docs/](docs/) 配下に配置しています。

> **位置付け**
> - 本リポジトリは **成果物（ドキュメント）のサンプル** です。動作するアプリケーションのコードやインフラコードは含まれません。
> - AIDDテンプレートの利用を検討している方が「最終的にどんな粒度・書式のアウトプットに収束するか」を掴むためのリファレンスとして参照してください。
> - 記載内容は架空の設定に基づくフィクションであり、実在する企業・商品・運用を示すものではありません。
>
> **⚠️ 収録範囲について**
> - 弊社で定義するAI駆動開発成果物フローの **全量ではなく、D0〜D5 部分の抜粋サンプル** です。各フェーズ内の成果物も網羅ではなく代表的なものに絞って収録しています。
> - フロー全体像（D0〜D5 より後のフェーズを含む全成果物と依存関係）は [docs/D0.project-management/artifact-flow.drawio.svg](docs/D0.project-management/artifact-flow.drawio.svg) を参照してください。

## 何が置いてあるか

成果物は [docs/](docs/) 配下に、AIDDテンプレートで定義されたフェーズ区分（D0〜D5）で整理されています。

繰り返しになりますが、本リポジトリに含まれるのは **弊社定義のAI駆動開発成果物フローのうち D0〜D5 の抜粋** です。D0〜D5 より後のフェーズを含むフロー全体像、および各フェーズで本来想定される全成果物のマップは [artifact-flow.drawio.svg](docs/D0.project-management/artifact-flow.drawio.svg) を参照してください。下表に載っていない成果物は、本サンプルでは省略されているだけで、フロー定義上は存在するものがあります。

| フェーズ | ディレクトリ | 主な成果物 |
|---|---|---|
| **D0** プロジェクト管理 | [docs/D0.project-management/](docs/D0.project-management/) | プロジェクトインデックス、成果物フロー |
| **D1** ビジネス要求 | [docs/D1.business-requirements/](docs/D1.business-requirements/) | ビジネス要件定義書（BRD）、プロダクト要求仕様書（PRD）とそのサブドキュメント（給付金規定・請求手続規定・査定規定・本人確認規定・支払規定・権限承認規定・帳票通知規定）、ユースケース一覧、ユーザーストーリー一覧 |
| **D2** システム要件 | [docs/D2.system-requirements/](docs/D2.system-requirements/) | 機能要件定義書、非機能要件定義書、C4モデル レベル1、概念データモデル、アーキテクチャブループリント（アプリ／DevOps／システム運用／セキュリティ）、L1 シーケンス図（UC-01〜UC-15） |
| **D3** システム設計 | [docs/D3.system-design/](docs/D3.system-design/) | C4モデル レベル2、ER図（物理データモデル）、OpenAPI 定義、バッチ一覧（詳細）、画面設計書、L2 シーケンス図（UC-01〜UC-15）、デモ展示用設計（インフラ領域別設計 6 本、ADR 9 本） |
| **D4** 実装 | [docs/D4.implementation/](docs/D4.implementation/) | デモ実装向けコーディングガイドライン、テストスクリプト配置一覧 |
| **D5** 品質保証 | [docs/D5.qa/](docs/D5.qa/) | 全体テスト計画書、環境利用計画書、個別テスト計画書／仕様書／報告書（UT・ITa・ITb・STシナリオ・UAT・負荷・障害・システム運用・セキュリティ） |
| 参考資料 | [docs/reference/](docs/reference/) | 既存システム情報・外部仕様などの参考資料 |

フェーズ間の依存関係や成果物の生成順については [docs/D0.project-management/artifact-flow.md](docs/D0.project-management/artifact-flow.md) を参照してください。

## ドキュメントサイトをローカルで立ち上げる

[docs/](docs/) 配下のMarkdownは [Docusaurus 3](https://docusaurus.io/) でWikiサイトとしてプレビューできます。サイドバー構成は [sidebars.ts](sidebars.ts) を参照。

```bash
# 依存関係インストール
pnpm install

# 開発サーバー起動（ホットリロード付き）
pnpm start
# → http://localhost:3000 で閲覧

# 本番ビルド
pnpm build

# ビルド後のプレビュー
pnpm serve

# オフライン閲覧用ビルド（hash router・検索インデックス同梱）
pnpm build:offline
```

### 前提条件

- Node.js 18 以上
- pnpm 9 以上

## リポジトリ構成

```
.
├── docs/                        # 成果物本体（D0〜D5 と reference）
│   ├── D0.project-management/
│   ├── D1.business-requirements/
│   ├── D2.system-requirements/
│   ├── D3.system-design/
│   ├── D4.implementation/
│   ├── D5.qa/
│   └── reference/
├── scripts/                     # オフラインビルド用スクリプト
├── sidebars.ts                  # Docusaurus サイドバー定義
├── docusaurus.config.ts         # Docusaurus 設定
└── package.json
```

## 関連リポジトリ

- [aidd-artifacts-template](https://github.com/Acceler-Digital/aidd-artifacts-template) — 本サンプルの元となるAI駆動開発テンプレート本体

## ライセンス

本リポジトリに含まれるドキュメント・図・設定ファイルは [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) の下で提供されます。全文は同梱の [LICENSE](LICENSE) を参照してください。
