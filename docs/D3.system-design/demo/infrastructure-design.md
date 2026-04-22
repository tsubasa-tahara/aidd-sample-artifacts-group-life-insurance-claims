---
id: demo-infrastructure-design
title: "インフラ設計（デモ用） — 分割案内"
sidebar_label: "インフラ構成図（デモ用）"
---

# インフラ設計（デモ用）— 分割案内

本ドキュメントは `infrastructure/` 配下に領域別設計書として分割済み。旧リンクの互換性維持のため、案内ページとして残置する。

## 分割後の構成

| # | ドキュメント | ファイル |
|---|---|---|
| 00 | インフラ設計 総括（論理構成図、コスト概要、IaC ステート運用） | [`./infrastructure/00-overview.md`](./infrastructure/00-overview.md) |
| 01 | ネットワーク設計書 | [`./infrastructure/01-network-design.md`](./infrastructure/01-network-design.md) |
| 02 | コンピュート設計書 | [`./infrastructure/02-compute-design.md`](./infrastructure/02-compute-design.md) |
| 03 | データベース設計書 | [`./infrastructure/03-database-design.md`](./infrastructure/03-database-design.md) |
| 04 | セキュリティ・IAM 設計書 | [`./infrastructure/04-security-iam-design.md`](./infrastructure/04-security-iam-design.md) |
| 05 | CI/CD 設計書（デプロイ戦略、パイプライン、デプロイ運用自動化） | [`./infrastructure/05-cicd-design.md`](./infrastructure/05-cicd-design.md) |

監視・ログ管理・障害対応など実運用フェーズの設計は D6.システム運用レーンで扱う。D3 インフラ領域とは役割を分離する。

## 分割の背景

分類は日本の SIer 慣行に沿った領域別設計書を主軸とし、IPA 非機能要求グレードで要件側とトレース、AWS Well-Architected Framework 6 本柱をレビュー観点に用いる。詳細は [`./infrastructure/00-overview.md`](./infrastructure/00-overview.md) を参照。
