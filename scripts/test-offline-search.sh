#!/usr/bin/env bash
set -euo pipefail

PROJ_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD_DIR="$PROJ_ROOT/build"
PASS=0
FAIL=0

check() {
  local desc="$1"
  shift
  if "$@" >/dev/null 2>&1; then
    echo "  PASS: $desc"
    PASS=$((PASS + 1))
  else
    echo "  FAIL: $desc"
    FAIL=$((FAIL + 1))
  fi
}

echo "=== オフラインビルド検証テスト ==="

# ビルド成果物の存在チェック
check "build/ ディレクトリが存在" test -d "$BUILD_DIR"
check "index.html が存在" test -f "$BUILD_DIR/index.html"
check "search-data.js が存在" test -f "$BUILD_DIR/search-data.js"
check "offline-search-widget.js が存在" test -f "$BUILD_DIR/offline-search-widget.js"

# script タグの注入チェック
check "index.html に search-data.js の script タグ" grep -q 'search-data.js' "$BUILD_DIR/index.html"
check "index.html に offline-search-widget.js の script タグ" grep -q 'offline-search-widget.js' "$BUILD_DIR/index.html"
# script タグが </body> より前に出現するか（改行をまたぐためファイル全体で確認）
check "script タグが </body> 前にある" perl -0777 -ne 'exit(/search-data\.js.*<\/body>/s ? 0 : 1)' "$BUILD_DIR/index.html"

# 検索データのチェック
check "__OFFLINE_SEARCH_DOCS__ が定義されている" grep -q '__OFFLINE_SEARCH_DOCS__' "$BUILD_DIR/search-data.js"
check "検索データにドキュメントが含まれる" grep -qE '"title":"[^"]+"' "$BUILD_DIR/search-data.js"

# ウィジェットのチェック
check "検索ボタン (ofs-btn) のクラスが含まれる" grep -q 'ofs-btn' "$BUILD_DIR/offline-search-widget.js"
check "検索モーダル (ofs-modal) のクラスが含まれる" grep -q 'ofs-modal' "$BUILD_DIR/offline-search-widget.js"

# URL 形式のチェック
check "Hash Router 形式の URL (#/) が含まれる" grep -qE '"url":"#/' "$BUILD_DIR/search-data.js"

# SPA 構造チェック
HTML_COUNT=$(find "$BUILD_DIR" -name "*.html" | wc -l | tr -d ' ')
check "HTML ファイルが 1 つのみ (Hash Router SPA)" test "$HTML_COUNT" -eq 1

# ソーススクリプトの存在チェック
check "scripts/build-offline.sh が存在" test -f "$PROJ_ROOT/scripts/build-offline.sh"
check "scripts/embed-search.mjs が存在" test -f "$PROJ_ROOT/scripts/embed-search.mjs"
check "scripts/offline-search-widget.js が存在" test -f "$PROJ_ROOT/scripts/offline-search-widget.js"

# 結果
echo ""
echo "=== 結果: $PASS passed, $FAIL failed (total $((PASS + FAIL))) ==="

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi
