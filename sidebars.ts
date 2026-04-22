import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

const sidebars: SidebarsConfig = {
  docs: [
    {
      type: "category",
      label: "D0. プロジェクト管理",
      items: [
        {
          type: "doc",
          id: "D0.project-management/poject-index",
          label: "プロジェクトインデックス",
        },
        {
          type: "doc",
          id: "D0.project-management/artifact-flow",
          label: "成果物フロー",
        },
      ],
    },
    {
      type: "category",
      label: "D1. ビジネス要求",
      items: [
        {
          type: "doc",
          id: "D1.business-requirements/business-requirements-document",
          label: "ビジネス要件定義書",
        },
        {
          type: "doc",
          id: "D1.business-requirements/product-requirements-document",
          label: "プロダクト要求仕様書",
        },
        {
          type: "doc",
          id: "D1.business-requirements/usecase-list",
          label: "ユースケース一覧",
        },
        {
          type: "doc",
          id: "D1.business-requirements/userstory-list",
          label: "ユーザーストーリー一覧",
        },
        {
          type: "category",
          label: "プロダクト要求仕様書(サブドキュメント)",
          items: [
            { type: "doc", id: "D1.business-requirements/product-requirements/benefit-rules", label: "給付金規定要件" },
            { type: "doc", id: "D1.business-requirements/product-requirements/claim-procedure-rules", label: "請求手続規定要件" },
            { type: "doc", id: "D1.business-requirements/product-requirements/assessment-rules", label: "査定規定要件" },
            { type: "doc", id: "D1.business-requirements/product-requirements/identity-verification-rules", label: "本人確認規定要件" },
            { type: "doc", id: "D1.business-requirements/product-requirements/payment-rules", label: "支払規定要件" },
            { type: "doc", id: "D1.business-requirements/product-requirements/authorization-rules", label: "権限・承認規定要件" },
            { type: "doc", id: "D1.business-requirements/product-requirements/document-notification-rules", label: "帳票・通知規定要件" },
          ],
        },
      ],
    },
    {
      type: "category",
      label: "D2. システム要件",
      items: [
        {
          type: "doc",
          id: "D2.system-requirements/functional-requirement",
          label: "機能要件定義書",
        },
        {
          type: "doc",
          id: "D2.system-requirements/nonfunctional-requirement",
          label: "非機能要件定義書",
        },
        {
          type: "doc",
          id: "D2.system-requirements/c4model-level1",
          label: "C4モデル レベル1",
        },
        {
          type: "doc",
          id: "D2.system-requirements/conceptual-data-model",
          label: "概念データモデル",
        },
        {
          type: "category",
          label: "アーキテクチャブループリント",
          items: [
            { type: "doc", id: "D2.system-requirements/application-architecture-blueprint", label: "アプリケーション" },
            { type: "doc", id: "D2.system-requirements/devops-architecture-blueprint", label: "DevOps" },
            { type: "doc", id: "D2.system-requirements/sysope-architecture-blueprint", label: "システム運用" },
            { type: "doc", id: "D2.system-requirements/security-architecture-blueprint", label: "セキュリティ" },
          ],
        },
        {
          type: "category",
          label: "L1シーケンス図",
          items: [
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC01", label: "UC-01: 給付金支払請求（入院・手術・通院）" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC02", label: "UC-02: 給付金支払請求（死亡保険金）" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC03", label: "UC-03: 給付金支払請求（高度障害保険金）" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC04", label: "UC-04: 給付金請求承認" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC05", label: "UC-05: 給付金請求受付" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC06", label: "UC-06: 書類確認" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC07", label: "UC-07: 書類再提出" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC08", label: "UC-08: 既存システムへの請求データ連携" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC09", label: "UC-09: 既存システムからのステータス受信" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC10", label: "UC-10: 手続完了" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC11", label: "UC-11: 請求進捗管理（企業）" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC12", label: "UC-12: ダッシュボード・KPIモニタリング" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC13", label: "UC-13: 給付金マスタ管理" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC14", label: "UC-14: 権限・アクセス制御管理" },
            { type: "doc", id: "D2.system-requirements/l1-sequence/l1-sequence-UC15", label: "UC-15: 通知管理" },
          ],
        },
      ],
    },
    {
      type: "category",
      label: "D3. システム設計",
      items: [
        {
          type: "doc",
          id: "D3.system-design/c4model-level2",
          label: "C4モデル レベル2",
        },
        {
          type: "doc",
          id: "D3.system-design/er-diagram",
          label: "ER図（物理データモデル）",
        },
        {
          type: "doc",
          id: "D3.system-design/openapi-definition",
          label: "OpenAPI定義",
        },
        {
          type: "doc",
          id: "D3.system-design/batch-detail",
          label: "バッチ一覧（詳細）",
        },
        {
          type: "doc",
          id: "D3.system-design/screen-design",
          label: "画面設計書",
        },
        {
          type: "category",
          label: "L2シーケンス図",
          items: [
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC01", label: "UC-01: 給付金支払請求（入院・手術・通院）" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC02", label: "UC-02: 給付金支払請求（死亡保険金）" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC03", label: "UC-03: 給付金支払請求（高度障害保険金）" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC04", label: "UC-04: 給付金請求承認" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC05", label: "UC-05: 給付金請求受付" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC06", label: "UC-06: 書類確認" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC07", label: "UC-07: 書類再提出" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC08", label: "UC-08: 既存システムへの請求データ連携" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC09", label: "UC-09: 既存システムからのステータス受信" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC10", label: "UC-10: 手続完了" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC11", label: "UC-11: 請求進捗管理（企業）" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC12", label: "UC-12: ダッシュボード・KPIモニタリング" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC13", label: "UC-13: 給付金マスタ管理" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC14", label: "UC-14: 権限・アクセス制御管理" },
            { type: "doc", id: "D3.system-design/l2-sequence/l2-sequence-UC15", label: "UC-15: 通知管理" },
          ],
        },
        {
          type: "category",
          label: "デモ展示用設計",
          items: [
            {
              type: "doc",
              id: "D3.system-design/demo/demo-c4model-level2",
              label: "C4モデル レベル2（デモ構成）",
            },
            {
              type: "doc",
              id: "D3.system-design/demo/demo-infrastructure-design",
              label: "インフラ構成図（デモ用・分割案内）",
            },
            {
              type: "category",
              label: "インフラ設計（領域別）",
              items: [
                { type: "doc", id: "D3.system-design/demo/infrastructure/demo-infrastructure-overview", label: "00. 総括（論理構成図）" },
                { type: "doc", id: "D3.system-design/demo/infrastructure/demo-infrastructure-network-design", label: "01. ネットワーク設計" },
                { type: "doc", id: "D3.system-design/demo/infrastructure/demo-infrastructure-compute-design", label: "02. コンピュート設計" },
                { type: "doc", id: "D3.system-design/demo/infrastructure/demo-infrastructure-database-design", label: "03. データベース設計" },
                { type: "doc", id: "D3.system-design/demo/infrastructure/demo-infrastructure-security-iam-design", label: "04. セキュリティ・IAM 設計" },
                { type: "doc", id: "D3.system-design/demo/infrastructure/demo-infrastructure-cicd-design", label: "05. CI/CD 設計" },
              ],
            },
            {
              type: "category",
              label: "デモ ADR",
              items: [
                { type: "doc", id: "D3.system-design/demo/adr/demo-adr-001-demo-scope", label: "ADR-001: デモスコープ定義" },
                { type: "doc", id: "D3.system-design/demo/adr/demo-adr-002-nestjs-monolith", label: "ADR-002: NestJSモノリス [撤回]" },
                { type: "doc", id: "D3.system-design/demo/adr/demo-adr-003-mysql-selection", label: "ADR-003: PostgreSQL 17 選定" },
                { type: "doc", id: "D3.system-design/demo/adr/demo-adr-004-no-redis", label: "ADR-004: Redis不採用" },
                { type: "doc", id: "D3.system-design/demo/adr/demo-adr-005-mock-external-integration", label: "ADR-005: 外部連携モック" },
                { type: "doc", id: "D3.system-design/demo/adr/demo-adr-006-aws-minimal-infrastructure", label: "ADR-006: AWS最小構成" },
                { type: "doc", id: "D3.system-design/demo/adr/demo-adr-007-cost-optimization", label: "ADR-007: コスト最適化" },
                { type: "doc", id: "D3.system-design/demo/adr/demo-adr-008-terraform-iac", label: "ADR-008: Terraform IaC" },
                { type: "doc", id: "D3.system-design/demo/adr/demo-adr-009-simplified-auth", label: "ADR-009: 認証簡略化" },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "category",
      label: "D4. 実装",
      items: [
        {
          type: "category",
          label: "デモ実装",
          items: [
            {
              type: "doc",
              id: "D4.implementation/demo/demo-coding-guideline",
              label: "コーディングガイドライン",
            },
            {
              type: "doc",
              id: "D4.implementation/demo/test-script-reference",
              label: "テストスクリプト配置一覧",
            },
          ],
        },
      ],
    },
    {
      type: "category",
      label: "D5. 品質保証",
      items: [
        { type: "doc", id: "D5.qa/master-test-plan", label: "全体テスト計画書" },
        { type: "doc", id: "D5.qa/test-environment-plan", label: "環境利用計画書" },
        {
          type: "category",
          label: "個別テスト計画書",
          items: [
            { type: "doc", id: "D5.qa/test-plans/ut-test-plan", label: "ユニットテスト計画書" },
            { type: "doc", id: "D5.qa/test-plans/ita-test-plan", label: "ITa計画書" },
            { type: "doc", id: "D5.qa/test-plans/itb-test-plan", label: "ITb計画書" },
            { type: "doc", id: "D5.qa/test-plans/st-scenario-test-plan", label: "STシナリオテスト計画書" },
            { type: "doc", id: "D5.qa/test-plans/uat-test-plan", label: "受入テスト計画書" },
            { type: "doc", id: "D5.qa/test-plans/load-test-plan", label: "負荷テスト計画書" },
            { type: "doc", id: "D5.qa/test-plans/failure-test-plan", label: "障害テスト計画書" },
            { type: "doc", id: "D5.qa/test-plans/sysops-test-plan", label: "システム運用テスト計画書" },
            { type: "doc", id: "D5.qa/test-plans/security-test-plan", label: "セキュリティテスト計画書" },
          ],
        },
        {
          type: "category",
          label: "個別テスト仕様書",
          items: [
            { type: "doc", id: "D5.qa/test-specs/itb-test-spec", label: "ITb仕様書" },
            { type: "doc", id: "D5.qa/test-specs/st-scenario-test-spec", label: "STシナリオテスト仕様書" },
            { type: "doc", id: "D5.qa/test-specs/uat-test-spec", label: "受入テスト仕様書" },
            { type: "doc", id: "D5.qa/test-specs/load-test-spec", label: "負荷テスト仕様書" },
            { type: "doc", id: "D5.qa/test-specs/failure-test-spec", label: "障害テスト仕様書" },
            { type: "doc", id: "D5.qa/test-specs/sysops-test-spec", label: "システム運用テスト仕様書" },
            { type: "doc", id: "D5.qa/test-specs/security-test-spec", label: "セキュリティテスト仕様書" },
          ],
        },
        {
          type: "category",
          label: "個別テスト報告書",
          items: [
            { type: "doc", id: "D5.qa/test-reports/ut-test-report", label: "ユニットテスト報告書" },
            { type: "doc", id: "D5.qa/test-reports/ita-test-report", label: "ITa報告書" },
            { type: "doc", id: "D5.qa/test-reports/itb-test-report", label: "ITb報告書" },
            { type: "doc", id: "D5.qa/test-reports/st-scenario-test-report", label: "STシナリオテスト報告書" },
            { type: "doc", id: "D5.qa/test-reports/uat-test-report", label: "受入テスト報告書" },
            { type: "doc", id: "D5.qa/test-reports/load-test-report", label: "負荷テスト報告書" },
            { type: "doc", id: "D5.qa/test-reports/failure-test-report", label: "障害テスト報告書" },
            { type: "doc", id: "D5.qa/test-reports/sysops-test-report", label: "システム運用テスト報告書" },
            { type: "doc", id: "D5.qa/test-reports/security-test-report", label: "セキュリティテスト報告書" },
          ],
        },
      ],
    },
  ],
};

export default sidebars;
