/* ==========================================================================
   Site girişi zorunlu: üye olmadan / giriş yapmadan sayfalar açılmaz.
   - İsim serbest yazılabilir (okul kadrosuyla sınırlı değil).
   - Veri yalnızca bu tarayıcıda; şifre PBKDF2 ile özetlenir.
   ========================================================================== */
(function () {
  "use strict";
  var KEY = "thal-auth-v2";
  var OPEN = /(^|\/)(giris|login|privacy|kvkk)\.html$/i; // bu sayfalar herkese açık
  // Giriş kapısı VARSAYILAN OLARAK KAPALI. Açmak için adrese ?giris=1 ekleyin.
  var GATE_ON = /[?&]giris=1/.test(location.search) || localStorage.getItem("thal-gate") === "on";

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { users: [], session: null }; }
    catch (e) { return { users: [], session: null }; }
  }
  function save(db) { localStorage.setItem(KEY, JSON.stringify(db)); }

  function b64(buf) { return btoa(String.fromCharCode.apply(null, buf)); }
  function unb64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function hash(password, saltB64) {
    var salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
    return crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"])
      .then(function (k) {
        return crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt, iterations: 100000, hash: "SHA-256" }, k, 256);
      })
      .then(function (bits) { return { hash: b64(new Uint8Array(bits)), salt: b64(salt) }; });
  }
  function normName(n) { return String(n || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("tr-TR"); }

  var Gate = {
    current: function () {
      var db = load();
      if (!db.session) return null;
      var u = db.users.filter(function (x) { return x.id === db.session; })[0];
      return u ? { id: u.id, name: u.name, email: u.email, created: u.created } : null;
    },
    register: function (name, email, pass, pass2) {
      name = String(name || "").replace(/\s+/g, " ").trim();
      if (name.length < 3) return Promise.resolve({ ok: false, msg: "Lütfen adınızı ve soyadınızı yazın (en az 3 karakter)." });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email || "")) return Promise.resolve({ ok: false, msg: "Geçerli bir e-posta adresi girin." });
      if (String(pass).length < 6) return Promise.resolve({ ok: false, msg: "Şifre en az 6 karakter olmalı." });
      if (pass !== pass2) return Promise.resolve({ ok: false, msg: "Şifreler birbiriyle uyuşmuyor." });
      var db = load();
      if (db.users.some(function (u) { return u.email === email.toLowerCase(); })) {
        return Promise.resolve({ ok: false, msg: "Bu e-posta ile daha önce üye olunmuş. Giriş yapın." });
      }
      return hash(pass).then(function (h) {
        db = load();
        var user = {
          id: "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          name: name, email: email.toLowerCase(), salt: h.salt, hash: h.hash, created: Date.now()
        };
        db.users.push(user);
        db.session = user.id;
        save(db);
        return { ok: true, user: { name: user.name, email: user.email } };
      });
    },
    login: function (email, pass) {
      var db = load();
      var u = db.users.filter(function (x) { return x.email === String(email || "").toLowerCase(); })[0];
      if (!u) return Promise.resolve({ ok: false, msg: "Bu e-posta ile kayıtlı üye bulunamadı. Önce üye olun." });
      return hash(pass, u.salt).then(function (h) {
        if (h.hash !== u.hash) return { ok: false, msg: "Şifre hatalı." };
        db = load(); db.session = u.id; save(db);
        return { ok: true, user: { name: u.name, email: u.email } };
      });
    },
    logout: function () { var db = load(); db.session = null; save(db); },
    count: function () { return load().users.length; }
  };
  if (/[?&]giris=1/.test(location.search)) localStorage.setItem("thal-gate", "on");
  if (/[?&]giris=0/.test(location.search)) localStorage.removeItem("thal-gate");
  Gate.enabled = function () { return GATE_ON; };
  window.Gate = Gate;

  /* ---- yönlendirme (sayfa yüklenmeden önce) ---- */
  var path = location.pathname.split("/").pop() || "index.html";
  if (GATE_ON && !OPEN.test(path) && !Gate.current()) {
    var target = "giris.html?next=" + encodeURIComponent(path + location.search + location.hash);
    document.documentElement.setAttribute("data-locked", "1");
    location.replace(target);
  }

  /* ---- kilit ekranı (JS kapalıysa diye <noscript> ile de uyarılır) ---- */
  document.addEventListener("DOMContentLoaded", function () {
    if (document.documentElement.getAttribute("data-locked") !== "1") return;
    document.body.innerHTML =
      '<div class="gate">' +
        '<div class="gate__box">' +
          '<div class="gate__mark" aria-hidden="true">TH</div>' +
          '<h1>Giriş gerekli</h1>' +
          '<p>Siteyi görüntülemek için üye olun veya giriş yapın.</p>' +
          '<a class="btn btn--primary btn--block" href="giris.html">Giriş / Üye ol</a>' +
        '</div>' +
      '</div>';
  });
})();
