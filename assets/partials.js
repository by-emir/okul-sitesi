/* Ortak bileşenler: header, footer, ikonlar. Her sayfada senkron çalışır. */
(function () {
  "use strict";

  var ICON = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6L16.5 13l4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
  };
  window.ICON = ICON;

  var NAV = [
    ["index.html", "Ana Sayfa"],
    ["about.html", "Hakkımızda"],
    ["academics.html", "Akademik"],
    ["staff.html", "Kadro"],
    ["announcements.html", "Duyurular"],
    ["student-affairs.html", "Öğrenci İşleri"],
    ["guidance.html", "Rehberlik"],
    ["program.html", "Programım"],
    ["sinav-takvimi.html", "Sınavlar"],
    ["yemekhane.html", "Yemekhane"],
    ["kulupler.html", "Kulüpler"],
    ["odevler.html", "Ödevler"],
    ["notlarim.html", "Notlarım"],
    ["mesajlar.html", "Sohbet"],
    ["gallery.html", "Galeri"],
    ["contact.html", "İletişim"]
  ];

  function header(active) {
    var items = NAV.map(function (p) {
      var cur = p[0] === active ? ' aria-current="page"' : "";
      return '<li><a href="' + p[0] + '"' + cur + ">" + p[1] + "</a></li>";
    }).join("");
    return '' +
      '<a class="skip-link" href="#main">İçeriğe geç</a>' +
      '<div class="notice-bar" id="notice-bar" hidden><div class="wrap notice-bar__in">' +
        '<strong>📌 Duyuru:</strong><span id="notice-text"></span>' +
        '<a href="announcements.html">Tümü →</a>' +
      '</div></div>' +
      '<div class="topbar"><div class="wrap topbar__in">' +
        '<ul class="topbar__list">' +
          '<li>' + ICON.phone + '<a href="tel:+905516426448">+90 551 642 64 48</a></li>' +
          '<li>' + ICON.mail + '<a href="mailto:mr.yigit2012@gmail.com">mr.yigit2012@gmail.com</a></li>' +
        '</ul>' +
        '<ul class="topbar__list"><li>' + ICON.clock + '<span>Hafta içi 08:00–15:20</span></li></ul>' +
      '</div></div>' +
      '<header class="site-header"><div class="wrap site-header__in">' +
        '<a class="brand" href="index.html">' +
          '<span class="brand__mark" aria-hidden="true">TH</span>' +
          '<span class="brand__text">' +
            '<span class="brand__name">Türkan Halit Aykılıç Fen Lisesi</span>' +
            '<span class="brand__sub">Birecik · Şanlıurfa</span>' +
          '</span>' +
        '</a>' +
        '<div class="auth-mini" id="auth-mini"></div>' +
        '<div class="search-mini"><button class="search-mini__btn" type="button" id="search-open" aria-haspopup="dialog" aria-controls="search-modal">' +
          ICON.search + '<span>Ara</span><kbd>/</kbd>' +
        '</button></div>' +
        '<button class="nav__toggle" type="button" aria-expanded="false" aria-controls="site-nav">' +
          ICON.menu + '<span class="nav__toggle-label">Menü</span>' +
        '</button>' +
        '<nav class="nav" id="site-nav" aria-label="Ana menü" data-open="false">' +
          '<ul class="nav__list">' + items +
            '<li class="nav__theme"><button class="theme-toggle" type="button" id="theme-toggle" aria-label="Koyu mod" aria-pressed="false" title="Koyu / açık mod">🌙</button></li>' +
          '</ul>' +
        '</nav>' +
      '</div></header>';
  }

  function footer() {
    return '' +
      '<footer class="site-footer"><div class="wrap">' +
        '<div class="footer-grid">' +
          '<div class="footer-about">' +
            '<h2>Türkan Halit Aykılıç Fen Lisesi</h2>' +
            '<p>A public fen lisesi in Birecik, Şanlıurfa offering a science-focused curriculum, four academic fields and a strong university preparation programme.</p>' +
            '<p style="margin:0"><strong style="color:#fff">Kurum kodu:</strong> 12345</p>' +
          '</div>' +
          '<div><h2>Okul</h2><ul>' +
            '<li><a href="about.html">Hakkımızda</a></li>' +
            '<li><a href="staff.html">Kadro</a></li>' +
            '<li><a href="academics.html">Akademik</a></li>' +
            '<li><a href="gallery.html">Galeri</a></li>' +
          '</ul></div>' +
          '<div><h2>Öğrenciler için</h2><ul>' +
            '<li><a href="student-affairs.html">Öğrenci işleri</a></li>' +
            '<li><a href="guidance.html">Rehberlik</a></li>' +
            '<li><a href="announcements.html">Duyurular</a></li>' +
          '</ul></div>' +
          '<div><h2>İletişim</h2><ul>' +
            '<li>Meydan Mah. TOKİ Yolu Yokuşu<br>Birecik / Şanlıurfa</li>' +
            '<li><a href="tel:+905516426448">+90 551 642 64 48</a></li>' +
            '<li><a href="mailto:mr.yigit2012@gmail.com">mr.yigit2012@gmail.com</a></li>' +
            '<li><a href="contact.html">İletişim formu</a></li>' +
            '<li><button type="button" class="linkish" data-search-open>Sitede ara</button></li>' +
            '<li><a href="login.html">Kadro girişi</a></li>' +
          '</ul></div>' +
        '</div>' +
        '<div class="footer-theme">' +
          '<span>Arka plan:</span>' +
          '<div class="swatches swatches--sm" data-swatches role="radiogroup" aria-label="Arka plan rengi"></div>' +
          '<input type="color" data-bg-custom aria-label="Özel arka plan rengi" value="#fbfaf7">' +
          '<button type="button" class="linkish" data-bg-reset>sıfırla</button>' +
        '</div>' +
        '<div class="footer-bottom">' +
          '<p style="margin:0">© <span data-year>2025</span> Türkan Halit Aykılıç Fen Lisesi. Tüm hakları saklıdır.</p>' +
          '<ul>' +
            '<li><a href="privacy.html">Gizlilik Politikası (KVKK)</a></li>' +
            '<li><a href="privacy.html#cookies">Çerezler</a></li>' +
            '<li><a href="contact.html">Erişilebilirlik bildirimi</a></li>' +
          '</ul>' +
        '</div>' +
      '</div></footer>';
  }

  function renderAuth() {
    var box = document.getElementById("auth-mini");
    if (!box) return;
    var u = (window.Auth && Auth.current ? Auth.current() : null);
    var name = u ? (u.name || u.email || "") : "";
    box.innerHTML = u
      ? '<a class="auth-mini__btn" href="hesabim.html" title="Hesabım">' +
          '<span class="auth-mini__avatar" aria-hidden="true">' + (name.charAt(0) || "?") + '</span>' +
          '<span class="auth-mini__name">' + name.split(" ")[0].toLocaleLowerCase("tr-TR") + '</span></a>'
      : '<a class="auth-mini__btn" href="giris.html">Giriş</a>';
  }

  var page = document.body.getAttribute("data-page") || "";
  var h = document.getElementById("site-header");
  if (h) h.innerHTML = header(page);
  var f = document.getElementById("site-footer");
  if (f) f.innerHTML = footer();
  renderAuth();
  (function themeBtn() {
    var b = document.getElementById("theme-toggle");
    if (!b) return;
    function sync() {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      b.setAttribute("aria-pressed", dark ? "true" : "false");
      b.textContent = dark ? "☀️" : "🌙";
    }
    b.addEventListener("click", function () {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      if (dark) { window.Theme && Theme.reset(); } else { window.Theme && Theme.set("#1b2230"); }
      sync();
    });
    sync();
  })();
})();
