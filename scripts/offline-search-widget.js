/**
 * offline-search-widget.js
 * file:// プロトコル対応のオフライン検索ウィジェット（Vanilla JS）
 * fetch() を使わず window.__OFFLINE_SEARCH_DOCS__ からデータを取得する。
 */
(function () {
  if (!window.__OFFLINE_SEARCH_DOCS__) return;

  var docs = window.__OFFLINE_SEARCH_DOCS__;
  var MAX_RESULTS = 20;

  function createWidget() {
    // ナビバーに検索ボタンを挿入
    var navbar =
      document.querySelector(".navbar__items--right") ||
      document.querySelector(".navbar__items");
    if (!navbar) return;

    var btn = document.createElement("button");
    btn.className = "ofs-btn";
    btn.innerHTML =
      '<span>Search</span><span class="ofs-shortcut">Ctrl+K</span>';
    navbar.appendChild(btn);

    // モーダル
    var modal = document.createElement("div");
    modal.className = "ofs-modal";
    modal.innerHTML =
      '<div class="ofs-dialog">' +
      '<input type="text" class="ofs-input" placeholder="ドキュメントを検索...">' +
      '<div class="ofs-results"></div>' +
      "</div>";
    document.body.appendChild(modal);

    var input = modal.querySelector(".ofs-input");
    var results = modal.querySelector(".ofs-results");

    function openModal() {
      modal.classList.add("active");
      input.value = "";
      results.innerHTML = "";
      setTimeout(function () {
        input.focus();
      }, 50);
    }

    function closeModal() {
      modal.classList.remove("active");
    }

    btn.addEventListener("click", openModal);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });

    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        if (modal.classList.contains("active")) {
          closeModal();
        } else {
          openModal();
        }
      }
      if (e.key === "Escape") closeModal();
    });

    input.addEventListener("input", function () {
      var query = input.value.toLowerCase().trim();
      if (query.length < 2) {
        results.innerHTML = "";
        return;
      }

      var keywords = query.split(/\s+/);
      var matches = docs
        .filter(function (doc) {
          var text = (
            (doc.title || "") +
            " " +
            (doc.section || "") +
            " " +
            (doc.content || "")
          ).toLowerCase();
          return keywords.every(function (kw) {
            return text.indexOf(kw) !== -1;
          });
        })
        .slice(0, MAX_RESULTS);

      if (matches.length === 0) {
        results.innerHTML =
          '<div class="ofs-no-result">検索結果がありません</div>';
        return;
      }

      results.innerHTML = matches
        .map(function (m) {
          return (
            '<a href="' +
            m.url +
            '" class="ofs-result-item" onclick="document.querySelector(\'.ofs-modal\').classList.remove(\'active\')">' +
            '<div class="ofs-result-title">' +
            escapeHtml(m.title || "Untitled") +
            "</div>" +
            (m.section
              ? '<div class="ofs-result-section">' +
                escapeHtml(m.section) +
                "</div>"
              : "") +
            "</a>"
          );
        })
        .join("");
    });
  }

  function escapeHtml(str) {
    var div = document.createElement("div");
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  // Hash Router SPA ではページ遷移で React がナビバーを再描画するため、
  // setInterval でウィジェットの存在をチェックし、消えたら再挿入する
  function ensureWidget() {
    if (!document.querySelector(".ofs-btn")) {
      createWidget();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      createWidget();
      setInterval(ensureWidget, 300);
    });
  } else {
    createWidget();
    setInterval(ensureWidget, 300);
  }
})();
