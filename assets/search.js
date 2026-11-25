/* Akıllı site araması — sayfalar + duyurular + bilgi tabanı */
(function () {
  "use strict";

  var modal, box, input, results, aiRow;
  var index = [];

  function build() {
    var m = document.createElement("div");
    m.className = "search-modal";
    m.id = "search-modal";
    m.setAttribute("data-open", "false");
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", "Search the website");
    m.innerHTML =
      '<div class="search-modal__box">' +
        '<div class="search-modal__in">' +
          ICON.search +
          '<label for="search-input" class="visually-hidden">Search pages, announcements and information</label>' +
          '<input id="search-input" type="search" autocomplete="off" placeholder="Ara: burs, kayıt, sınav, iletişim…">' +
          '<kbd>Esc</kbd>' +
        '</div>' +
        '<div class="search-modal__results" id="search-results" role="listbox" aria-label="Search results"></div>' +
        '<div class="search-modal__ai">' +
          '<span>Only public school information is searched. No personal data is used.</span>' +
          '<a href="contact.html">Can\'t find it? Contact the school</a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    return m;
  }

  function highlight(text, q) {
    var words = OkulAI.tokens(q);
    var out = OkulAI.esc(text);
    words.forEach(function (w) {
      if (w.length < 3) return;
      try {
        out = out.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>");
      } catch (e) {}
    });
    return out;
  }

  function row(href, title, meta, q) {
    var a = document.createElement("a");
    a.className = "sres";
    a.href = href;
    a.setAttribute("role", "option");
    a.innerHTML = "<b>" + highlight(title, q) + "</b>" + (meta ? "<span>" + highlight(meta, q) + "</span>" : "");
    return a;
  }

  function run(q) {
    results.innerHTML = "";
    var query = q.trim();
    if (query.length < 2) {
      results.innerHTML = '<p class="search-modal__empty">Start typing — try <em>scholarship</em>, <em>enrolment</em>, <em>exam calendar</em> or <em>contact</em>.</p>';
      return;
    }

    var pages = OkulAI.searchPages(query);
    if (pages.length) {
      results.appendChild(Okul.create("h3", "", "Sayfalar"));
      pages.forEach(function (r) {
        results.appendChild(row(r.page.url, r.page.title, r.page.keys.split(" ").slice(0, 6).join(", "), query));
      });
    }

    OkulAI.searchAnnouncements(query).then(function (news) {
      if (news.length) {
        results.appendChild(Okul.create("h3", "", "Duyurular"));
        news.forEach(function (n) { results.appendChild(row(n.url, n.title, n.meta, query)); });
      }
      // bilgi tabanı: soruya en yakın kayıt
      var kbHit = null;
      if (window.OkulAI && OkulAI.topics) {
        var qn = OkulAI.norm(query), best = 0, hit = null;
        OkulAI.topics().forEach(function (t) {
          var sc = 0;
          t.keys.forEach(function (k) { if (qn.indexOf(OkulAI.norm(k)) > -1) sc += 3; });
          if (OkulAI.norm(t.q).indexOf(qn) > -1) sc += 2;
          if (sc > best) { best = sc; hit = t; }
        });
        kbHit = best >= 3 ? hit : null;
      }
      if (kbHit) {
        results.appendChild(Okul.create("h3", "", "Cevap"));
        var d = document.createElement("div");
        d.className = "sres";
        d.style.cursor = "default";
        d.innerHTML = "<b>" + OkulAI.esc(kbHit.q) + "</b><span>" + OkulAI.esc(kbHit.a) + "</span>" +
          '<span style="display:block;margin-top:.3rem"><a href="' + kbHit.href + '">Read more — ' + OkulAI.esc(kbHit.source) + "</a></span>";
        results.appendChild(d);
      }

      if (!results.children.length) {
        results.innerHTML = '<p class="search-modal__empty">“' + OkulAI.esc(query) +
          '” için sonuç yok. Başka bir kelime deneyin veya <a href="contact.html">okul ofisiyle iletişime geçin</a>.</p>';
      }
    });
  }

  function open(prefill) {
    modal.setAttribute("data-open", "true");
    document.body.style.overflow = "hidden";
    input.value = prefill || "";
    input.focus();
    if (prefill) run(prefill);
  }
  function close() {
    modal.setAttribute("data-open", "false");
    document.body.style.overflow = "";
    var btn = document.getElementById("search-open");
    if (btn) btn.focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!window.OkulAI || !window.Okul) return;
    OkulAI.init();
    Okul.loadNews().then(function (d) { OkulAI.setNews(d.items); });
    modal = build();
    input = modal.querySelector("#search-input");
    results = modal.querySelector("#search-results");

    var btn = document.getElementById("search-open");
    if (btn) btn.addEventListener("click", function () { open(); });
    document.querySelectorAll("[data-search-open]").forEach(function (b) {
      b.addEventListener("click", function () { open(); });
    });
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    input.addEventListener("input", function () { run(input.value); });
    document.addEventListener("keydown", function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (e.key === "/" && !typing) { e.preventDefault(); open(); }
      if (e.key === "Escape" && modal.getAttribute("data-open") === "true") close();
    });
  });

  window.SiteSearch = { open: open, close: close };
})();
