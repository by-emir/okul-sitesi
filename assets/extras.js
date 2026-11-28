/* Kendi dokunuşlarım — sayaç animasyonu, başa dön, okuma çubuğu, kısayollar */
(function () {
  "use strict";

  /* 1) İstatistik sayaçları: görünür olunca sayarak yükselir */
  function animateCount(el) {
    var raw = el.textContent.trim();
    var target = parseInt(raw.replace(/[^\d]/g, ""), 10);
    if (!target || target > 99999) return;
    var suffix = raw.replace(/[\d.,]/g, "");
    var start = null, dur = 900;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var val = Math.round(target * (1 - Math.pow(1 - p, 3)));
      el.textContent = val.toLocaleString("tr-TR") + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = "0" + suffix;
    requestAnimationFrame(step);
  }
  document.addEventListener("DOMContentLoaded", function () {
    var nums = document.querySelectorAll(".stats__num");
    if (!nums.length) return;
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { animateCount(e.target); io.unobserve(e.target); }
      });
    }, { threshold: .6 });
    nums.forEach(function (n) { io.observe(n); });
  });

  /* 2) Okuma ilerleme çubuğu (duyuru ve uzun sayfalar) */
  document.addEventListener("DOMContentLoaded", function () {
    var bar = document.createElement("div");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    function upd() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = h > 400 ? Math.min(100, (window.scrollY / h) * 100) + "%" : "0%";
    }
    window.addEventListener("scroll", upd, { passive: true });
    upd();
  });

  /* 3) Başa dön düğmesi */
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "to-top";
    b.setAttribute("aria-label", "Sayfa başına dön");
    b.innerHTML = "↑";
    b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    document.body.appendChild(b);
    function upd() { b.classList.toggle("is-on", window.scrollY > 600); }
    window.addEventListener("scroll", upd, { passive: true });
    upd();
  });

  /* 4) Klavye kısayolları: / arama, g giriş, Esc kapat */
  document.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "g") {
      var a = document.querySelector('.auth-mini__btn[href*="giris"], .auth-mini__btn[href*="account"]');
      if (a) { location.href = a.getAttribute("href"); }
    }
  });

  /* 5) Baskı için "Yazdır" ipucu ve dosya adı */
  window.addEventListener("beforeprint", function () {
    document.title = document.title + " — THAL Fen Lisesi";
  });

  /* ---------- Sabit duyuru şeridi (en yeni duyuru) ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    var bar = document.getElementById("notice-bar");
    var txt = document.getElementById("notice-text");
    if (!bar || !txt) return;
    function paint(list) {
      var first = (list || [])[0];
      if (!first || !first.title) return;
      txt.textContent = first.title + (first.date ? " (" + String(first.date).slice(0, 10) + ")" : "");
      bar.hidden = false;
    }
    if (window.NewsStore) {
      var local = NewsStore.all();
      if (local.length) return paint(local);
      fetch("data/announcements.json", { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (d) { paint((d && d.announcements) || d || []); })
        .catch(function () {});
    }
  });
})();
