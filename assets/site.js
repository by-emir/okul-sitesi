/* Okul sitesi — ortak davranışlar (bağımlılık yok) */
(function () {
  "use strict";

  /* ---- Mobil menü ---- */
  var toggle = document.querySelector(".nav__toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", open ? "false" : "true");
      toggle.setAttribute("aria-expanded", open ? "false" : "true");
      toggle.querySelector(".nav__toggle-label").textContent = open ? "Menü" : "Kapat";
    });
    // Escape ile kapat
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.getAttribute("data-open") === "true") {
        nav.setAttribute("data-open", "false");
        toggle.setAttribute("aria-expanded", "false");
        toggle.querySelector(".nav__toggle-label").textContent = "Menü";
        toggle.focus();
      }
    });
  }

  /* ---- Yardımcılar ---- */
  var MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTHS_EN_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function parseDate(d) {
    var p = String(d).split("-").map(Number);
    return new Date(Date.UTC(p[0], (p[1] || 1) - 1, p[2] || 1));
  }
  function fmtLong(d) {
    var x = parseDate(d);
    return x.getUTCDate() + " " + MONTHS_EN_LONG[x.getUTCMonth()] + " " + x.getUTCFullYear();
  }
  function fmtShort(d) {
    var x = parseDate(d);
    return x.getUTCDate() + " " + MONTHS_EN[x.getUTCMonth()] + " " + x.getUTCFullYear();
  }

  function create(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* Okul profili — tek yerden düzenlenir */
  window.OKUL = window.OKUL || {
    name: "Türkan Halit Aykılıç Fen Lisesi",
    shortName: "THAL Fen Lisesi",
    town: "Birecik",
    city: "Şanlıurfa",
    phone: "+90 551 642 64 48",
    phoneRaw: "+905516426448",
    email: "mr.yigit2012@gmail.com",
    address: "Birecik / Şanlıurfa, Türkiye",
    founded: 2010,
    hours: "Mon–Fri, 08:30–16:30",
    website: "https://thal-fen-lisesi.example"
  };

  window.Okul = { el: el, create: create, esc: esc, parseDate: parseDate, fmtLong: fmtLong, fmtShort: fmtShort };

  /* ---- Duyuruları yükle (data/announcements.json — kodsuz düzenlenebilir) ---- */
  var cache = null;
  window.Okul.loadNews = function () {
    if (cache) return Promise.resolve(cache);
    return fetch("data/announcements.json", { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("announcements.json yüklenemedi (" + r.status + ")");
        return r.json();
      })
      .then(function (data) {
        var list = (data.items || []).slice().sort(function (a, b) {
          return String(b.date).localeCompare(String(a.date));
        });
        // yönetici tarafından eklenen yerel duyurular önce gelir
        if (window.NewsStore) {
          var local = NewsStore.all();
          list = local.concat(list);
        }
        cache = { items: list, categories: data.categories || [] };
        return cache;
      })
      .catch(function (err) {
        console.warn(err);
        return { items: [], categories: [] };
      });
  };

  window.Okul.newsCard = function (n) {
    var a = el("a", "news-item");
    a.href = "announcement.html?id=" + encodeURIComponent(n.id);
    var x = parseDate(n.date);
    a.innerHTML =
      '<div class="news-item__date">' +
        '<span class="news-item__day">' + x.getUTCDate() + "</span>" +
        '<span class="news-item__mon">' + MONTHS_EN[x.getUTCMonth()] + "</span>" +
      "</div>" +
      '<div class="news-item__body">' +
        "<h3>" + esc(n.title) + "</h3>" +
        "<p>" + esc(n.excerpt) + "</p>" +
      "</div>" +
      '<span class="tag">' + esc(n.category) + "</span>";
    return a;
  };

  /* ---- Form gönderimi: yalnızca e-posta istemcisi ile okul personeline ---- */
  window.Okul.setupContactForm = function (form) {
    var status = form.querySelector(".form__status");
    function fail(msg) {
      status.setAttribute("data-state", "error");
      status.textContent = msg;
      status.focus && status.focus();
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var get = function (n) { return (form.elements[n] && form.elements[n].value || "").trim(); };
      var name = get("name"), email = get("email"), subject = get("subject"), message = get("message");
      var consent = form.elements["consent"] && form.elements["consent"].checked;
      var hp = get("website"); // bal küpü (spam tuzağı)

      if (hp) { return; } // bot: sessizce yut
      if (!name || !email || !message) return fail("Lütfen ad soyad, e-posta ve mesaj alanlarını doldurun.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("Lütfen geçerli bir e-posta adresi girin.");
      if (!consent) return fail("Size yanıt verebilmemiz için KVKK aydınlatma metnini kabul etmelisiniz.");

      var to = form.getAttribute("data-mailto") || "mr.yigit2012@gmail.com";
      var body =
        "Ad Soyad: " + name + "\n" +
        "E-posta: " + email + "\n" +
        (get("phone") ? "Telefon: " + get("phone") + "\n" : "") +
        "Konu: " + (subject || "Genel") + "\n\n" + message + "\n";
      var href = "mailto:" + to + "?subject=" + encodeURIComponent("[Web Sitesi] " + (subject || "İletişim formu") + " — " + name) +
        "&body=" + encodeURIComponent(body);

      status.setAttribute("data-state", "ok");
      status.innerHTML = "E-posta uygulamanız açılıyor. Sunucuya hiçbir şey gönderilmedi — mesaj kendi e-posta programınızdan doğrudan okul ofisine (" + esc(to) + ") gider. Açılmazsa <a href=\"mailto:" + esc(to) + "\">" + esc(to) + "</a> adresine yazabilirsiniz.";
      window.location.href = href;
    });
  };

  /* ---- Yıl bilgisi ---- */
  document.querySelectorAll("[data-year]").forEach(function (n) {
    n.textContent = new Date().getFullYear();
  });
})();
