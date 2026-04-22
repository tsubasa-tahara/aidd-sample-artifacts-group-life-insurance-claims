# C4モデル レベル1：システムコンテキスト図

## 概要
本書は、企業保険給付金請求手続きサービスのC4モデル レベル1（System Context Diagram）を定義します。
本システムを利用するユーザー（Person）と、本システムが連携する外部システム（External System）を示し、システム全体の境界と関係性を明確にします。

## 参照ドキュメント
| ドキュメント名 | ファイルパス |
|---|---|
| 機能要件定義書 | D2.system-requirements/functional-requirement.md |

---

## システムコンテキスト図

```mermaid
C4Context
    title システムコンテキスト図 - 企業保険給付金請求手続きサービス

    Person(employee, "団体従業員（被保険者）", "団体保険の被保険者である企業の従業員。給付金支払請求の入力・書類提出・進捗確認を行う")
    Person(corpStaff, "団体事務担当", "契約企業の人事・総務担当者。請求内容の確認・承認・当社への提出・進捗管理を行う")
    Person(corpAdmin, "企業管理者", "契約企業の管理責任者。自社全従業員の請求閲覧・団体事務担当管理を行う")
    Person(assessor, "査定担当者", "保険金部門の査定実務担当者。請求受付・書類確認を行い、既存システムへデータ連携する")
    Person(seniorAssessor, "上級査定担当者", "保険金部門の上級査定担当者。高額・複雑案件の書類確認を行う")
    Person(assessorMgr, "査定管理者", "保険金部門の課長・部長。ダッシュボードによるKPIモニタリングを行う")
    Person(sysAdmin, "システム管理者", "IT部門の運用担当者。マスタ管理・ユーザー管理・システム設定を行う")

    System(claimsSystem, "企業保険給付金請求手続きサービス", "給付金支払請求の受付から書類確認までのプロセスをデジタル化するWebシステム。請求入力・企業承認・受付・書類確認を管理し、既存査定・支払システムへデータ連携する。査定結果・支払ステータスの受信・通知も行う")

    System_Ext(portal, "既存公式ホームページ（認証ポータル）", "Sample生命保険の公式ホームページ。ユーザー認証（ログイン・MFA）を実施し、SSO連携（OIDC/SAMLトークン）で本システムにユーザーを引き継ぐ")

    System_Ext(contractSys, "契約管理システム", "被保険者の契約情報・保障内容・保険金額を管理する既存基幹システム。支払実績データの連携先でもある")
    System_Ext(assessPaySys, "既存査定・支払システム", "請求データを受け取り、支払査定・承認・振込処理を実行する既存基幹システム。査定結果・支払ステータスを本システムに連携する")
    System_Ext(ocrEngine, "OCRエンジン", "診断書・証明書等の書類画像から文字情報を読み取るサービス")
    System_Ext(malwareScan, "マルウェアスキャンサービス", "アップロードファイルに対するマルウェア検査を実施するサービス")
    System_Ext(mailSvc, "メール配信サービス", "従業員・団体事務担当・査定担当者への各種通知メールを配信するサービス")

    Rel(employee, portal, "ログイン・MFA認証", "HTTPS")
    Rel(corpStaff, portal, "ログイン・MFA認証", "HTTPS")
    Rel(corpAdmin, portal, "ログイン・MFA認証", "HTTPS")
    Rel(assessor, portal, "ログイン・MFA認証", "HTTPS")
    Rel(seniorAssessor, portal, "ログイン・MFA認証", "HTTPS")
    Rel(assessorMgr, portal, "ログイン・MFA認証", "HTTPS")
    Rel(sysAdmin, portal, "ログイン・MFA認証", "HTTPS")

    Rel(portal, claimsSystem, "SSO連携\n（OIDC/SAMLトークン）", "HTTPS")

    Rel(employee, claimsSystem, "給付金支払請求の入力\n書類アップロード\n進捗確認", "HTTPS\n（既存ポータル経由）")
    Rel(corpStaff, claimsSystem, "請求内容の確認・承認\n差戻し・進捗管理", "HTTPS\n（既存ポータル経由）")
    Rel(corpAdmin, claimsSystem, "請求一覧の閲覧\nレポートの確認", "HTTPS\n（既存ポータル経由）")
    Rel(assessor, claimsSystem, "請求受付・書類確認\n既存システムへのデータ連携", "HTTPS\n（既存ポータル経由）")
    Rel(seniorAssessor, claimsSystem, "高額・複雑案件の書類確認", "HTTPS\n（既存ポータル経由）")
    Rel(assessorMgr, claimsSystem, "ダッシュボード確認\nKPIモニタリング", "HTTPS\n（既存ポータル経由）")
    Rel(sysAdmin, claimsSystem, "マスタ管理\nユーザー管理", "HTTPS\n（既存ポータル経由）")

    Rel(claimsSystem, contractSys, "契約情報の取得\n支払実績の連携", "REST API")
    Rel(claimsSystem, assessPaySys, "請求データ・書類データの送信", "REST API")
    Rel(assessPaySys, claimsSystem, "査定結果・支払ステータスの連携", "Webhook /\nREST API")
    Rel(claimsSystem, ocrEngine, "書類画像の送信\nOCR結果の受信", "REST API")
    Rel(claimsSystem, malwareScan, "ファイルのスキャン依頼\nスキャン結果の受信", "REST API")
    Rel(claimsSystem, mailSvc, "通知メールの配信依頼", "REST API")

    UpdateRelStyle(employee, claimsSystem, $offsetY="-30")
    UpdateRelStyle(claimsSystem, contractSys, $offsetX="-40")
```

---

## 構成要素の説明

### ユーザー（Person）

| 要素 | 説明 | 利用チャネル |
|---|---|---|
| 団体従業員（被保険者） | 団体保険の被保険者。給付金支払請求の入力・書類提出・進捗確認を行う | Webブラウザ（PC・スマートフォン）。既存公式ホームページ経由でアクセス |
| 団体事務担当 | 契約企業の人事・総務担当者。請求内容の確認・承認・当社への提出を行う | Webブラウザ（PC）。既存公式ホームページ経由でアクセス |
| 企業管理者 | 契約企業の管理責任者。自社全従業員の請求閲覧・レポート確認を行う | Webブラウザ（PC）。既存公式ホームページ経由でアクセス |
| 査定担当者 | 保険金部門の査定実務担当者。請求受付・書類確認を行い、既存査定・支払システムへのデータ連携を実施する | Webブラウザ（社内PC）。既存公式ホームページ経由でアクセス |
| 上級査定担当者 | 保険金部門の上級査定担当者。高額・複雑案件の書類確認を担当 | Webブラウザ（社内PC）。既存公式ホームページ経由でアクセス |
| 査定管理者 | 保険金部門の課長・部長。ダッシュボードによるKPIモニタリング・進捗管理を行う | Webブラウザ（社内PC）。既存公式ホームページ経由でアクセス |
| システム管理者 | IT部門の運用担当者。給付金マスタ管理・ユーザー管理・システム設定を行う | Webブラウザ（社内PC）。既存公式ホームページ経由でアクセス |

### 本システム（System）

| 要素 | 説明 |
|---|---|
| 企業保険給付金請求手続きサービス | 給付金支払請求の受付から書類確認完了までのプロセスをデジタル化するWebシステム。従業員による請求入力、団体事務担当による承認、当社での受付・書類確認を管理し、書類確認完了後は既存の査定・支払システムへデータ連携する。既存システムから査定結果・支払ステータスを受信し、団体側への通知を行う |

### 外部システム（External System）

| 要素 | 説明 | 連携方式 | 連携内容 |
|---|---|---|---|
| 契約管理システム | 被保険者の契約情報を管理する既存基幹システム | REST API（同期） | 契約情報の取得（請求入力時）、支払実績データの連携（支払完了時） |
| 既存査定・支払システム | 請求データを受け取り、支払査定・承認・振込処理を実行する既存基幹システム。査定結果・支払ステータスを本システムに連携する | REST API（同期）・Webhook | 請求データ・書類データの送信（書類確認完了後）、査定結果・支払ステータスの受信（ステータス変更時） |
| OCRエンジン | 書類画像の文字認識サービス | REST API（非同期） | 診断書・証明書のOCR読取、読取結果の受信 |
| マルウェアスキャンサービス | ファイルのマルウェア検査サービス | REST API（非同期） | アップロードファイルのスキャン、スキャン結果の受信 |
| メール配信サービス | メール配信基盤 | REST API（非同期） | 各種通知メールの配信（請求完了・承認依頼・ステータス変更通知等） |
| 既存公式ホームページ（認証ポータル） | Sample生命保険の公式ホームページ。ユーザー認証（ログイン・MFA）を実施する | SSO連携（OIDC/SAML） | 認証済みユーザーのトークン発行・本システムへのリダイレクト |
