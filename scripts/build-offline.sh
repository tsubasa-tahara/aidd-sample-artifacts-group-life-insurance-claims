#!/usr/bin/env bash
set -euo pipefail

PROJ_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJ_ROOT"

echo "=== Phase 1: 通常ビルド（検索インデックス生成用） ==="
DOCUSAURUS_SEARCH_ENABLED=true pnpm docusaurus build --out-dir build-normal

echo "=== Phase 2: search-index を退避 ==="
mkdir -p /tmp/docusaurus-search
# @easyops-cn/docusaurus-search-local は search/ ディレクトリにインデックスを出力
if [ -d "build-normal/search" ]; then
  cp -r build-normal/search /tmp/docusaurus-search/
  echo "search/ ディレクトリを退避しました"
elif ls build-normal/search-index*.json 1>/dev/null 2>&1; then
  cp build-normal/search-index*.json /tmp/docusaurus-search/
  echo "search-index*.json を退避しました"
else
  echo "WARNING: 検索インデックスが見つかりません。build-normal/ の内容を確認してください。"
  find build-normal -name "*search*" -o -name "*index*.json" 2>/dev/null | head -20
fi

echo "=== Phase 3: Hash Router ビルド（検索プラグイン無効） ==="
OFFLINE=true DOCUSAURUS_SEARCH_ENABLED=false pnpm docusaurus build --out-dir build

echo "=== Phase 4: 後処理（検索データ埋め込み） ==="
node scripts/embed-search.mjs

echo "=== 完了: オフラインビルドは build/ にあります ==="
echo "file://$PROJ_ROOT/build/index.html で開いて確認できます"
