/**
 * embed-search.mjs
 * Phase 1 で生成された検索インデックスを解析し、
 * Hash Router ビルドの index.html にグローバル変数として埋め込む。
 * fetch() を使わず <script src> でデータ供給するため file:// でも動作する。
 *
 * @easyops-cn/docusaurus-search-local の search-index.json 形式:
 * [{ "documents": [{ "i": id, "t": title, "u": url, "b": breadcrumbs[] }], "index": {...} }]
 */

import { readFileSync, writeFileSync, existsSync, copyFileSync } from "fs";
import { join, resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const projRoot = resolve(__dirname, "..");
const normalBuild = join(projRoot, "build-normal");
const hashBuild = join(projRoot, "build");

// 1. search-index.json を直接読む
const searchIndexPath = join(normalBuild, "search-index.json");

if (!existsSync(searchIndexPath)) {
  console.error("  ERROR: build-normal/search-index.json が見つかりません");
  process.exit(1);
}

const rawData = JSON.parse(readFileSync(searchIndexPath, "utf-8"));

// @easyops-cn 形式: 配列の各要素に documents プロパティがある
let searchDocs = [];

if (Array.isArray(rawData)) {
  for (const chunk of rawData) {
    if (chunk.documents && Array.isArray(chunk.documents)) {
      for (const doc of chunk.documents) {
        searchDocs.push({
          title: doc.t || "",
          url: doc.u || "",
          breadcrumbs: Array.isArray(doc.b) ? doc.b : [],
        });
      }
    }
  }
} else if (rawData.documents) {
  for (const doc of rawData.documents) {
    searchDocs.push({
      title: doc.t || "",
      url: doc.u || "",
      breadcrumbs: Array.isArray(doc.b) ? doc.b : [],
    });
  }
}

// 重複を除去（URL ベース）
const seen = new Set();
searchDocs = searchDocs.filter((doc) => {
  if (seen.has(doc.url)) return false;
  seen.add(doc.url);
  return true;
});

console.log(`  検索ドキュメント数: ${searchDocs.length}`);

// 2. URL を Hash Router 形式に変換
const convertedDocs = searchDocs.map((doc) => {
  const url = doc.url || "";
  const hashUrl = url.startsWith("#")
    ? url
    : `#${url.startsWith("/") ? "" : "/"}${url}`;
  return {
    title: doc.title,
    url: hashUrl,
    section: doc.breadcrumbs.join(" > "),
  };
});

// 3. search-data.js を生成
const searchDataJs = `window.__OFFLINE_SEARCH_DOCS__ = ${JSON.stringify(convertedDocs)};`;
writeFileSync(join(hashBuild, "search-data.js"), searchDataJs);
console.log(
  `  search-data.js を生成 (${(searchDataJs.length / 1024).toFixed(1)} KB)`
);

// 4. offline-search-widget.js をコピー
copyFileSync(
  join(projRoot, "scripts", "offline-search-widget.js"),
  join(hashBuild, "offline-search-widget.js")
);
console.log("  offline-search-widget.js をコピー");

// 5. index.html に script タグを注入
const indexPath = join(hashBuild, "index.html");
let html = readFileSync(indexPath, "utf-8");

const scriptTags = `<script src="search-data.js"></script>\n<script src="offline-search-widget.js"></script>\n`;
html = html.replace("</body>", `${scriptTags}</body>`);

writeFileSync(indexPath, html);
console.log("  index.html に script タグを注入完了");
