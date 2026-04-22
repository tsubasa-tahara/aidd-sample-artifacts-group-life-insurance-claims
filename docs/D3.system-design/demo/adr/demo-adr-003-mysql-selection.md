---
id: demo-adr-003-mysql-selection
title: "DEMO-ADR-003: PostgreSQL 17 選定"
sidebar_label: "DEMO-ADR-003: PostgreSQL 17 選定"
---

> **注記**: 本ドキュメントはデモ展示用の簡易設計です。本番設計は D3 を参照してください。

# DEMO-ADR-003: PostgreSQL 17 選定

## ステータス

**Accepted（採用）**

## コンテキスト

デモ用 RDBMS を選定する必要がある。D2 システム要件では PostgreSQL を前提としており、デモもこれに準拠する。

## 決定

**デモ用データベースとして PostgreSQL 17 を採用する。**

### 選定理由

| 観点 | PostgreSQL 17 |
|---|---|
| D2 要件との整合性 | D2 で PostgreSQL を前提に設計済み。差異なし |
| JSONB 型 | OCR 結果・外部連携レスポンスの柔軟な格納に使用 |
| スキーマ管理 | Flyway によるバージョン管理マイグレーション |
| ORM | Spring Data JPA（Hibernate）で PostgreSQL ネイティブ対応 |
| AWS RDS | RDS for PostgreSQL で本番同等の構成が可能 |
| ライセンス | OSS（PostgreSQL License） |

### デモで使用する PostgreSQL 機能

| 機能 | 用途 |
|---|---|
| **JSONB** | 契約情報スナップショット、OCR 結果、査定レスポンス、変更申請ペイロード |
| **GENERATED ALWAYS AS IDENTITY** | 全テーブルの主キー自動採番 |
| **TIMESTAMPTZ** | タイムゾーン付きタイムスタンプ（全日時カラム） |
| **部分インデックス** | `idx_users_policy_number ON users(policy_number) WHERE policy_number IS NOT NULL` |
| **トリガー関数** | `set_updated_at()` による `updated_at` 自動更新 |

### デモで省略する機能

| D2 想定機能 | デモでの扱い | 理由 |
|---|---|---|
| パーティショニング | 省略 | デモデータ量（数十件）では不要 |
| TDE（保存データ暗号化） | 省略 | 実個人情報を含まないため不要 |
| スキーマ分離 | 単一スキーマ（public） | デモの単純化。本番は `claim.*`, `approval.*` 等に分離 |
| レプリケーション | Single-AZ | デモのコスト最適化 |

## 結果

- Spring Boot 3.5 + Spring Data JPA + Flyway で PostgreSQL 17 に接続
- ローカル開発: Docker Compose（`postgres:17-alpine`）
- テスト: 同一 PostgreSQL コンテナを共用（Testcontainers は将来対応）
- 本番: AWS RDS for PostgreSQL 17（Single-AZ, db.t4g.small）
