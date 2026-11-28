/* ==========================================================================
   Okul sitesi — ortak hesaplar (Firebase REST, sunucusuz)
   • Giriş yapmadan hiçbir sayfa açılmaz (giris.html ve privacy.html hariç).
   • Kayıtlı üyeler TÜM cihazlarda görünür (Firestore üzerinde tek liste).
   • Firebase ayarlanmamışsa site yine çalışır ama yalnızca yerel modda
     (o zaman liste sadece o tarayıcıda tutulur).
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.THAL_CONFIG || null;
  var DBKEY = "thal-accounts-v3";      // yerel yedek / çevrimdışı mod
  var SESS = "thal-session-v3";
  var PUBLIC = /(^|\/)(giris|privacy)\.html$/i;

  function configured() {
    return !!(CFG && CFG.apiKey && CFG.projectId && CFG.apiKey.indexOf("BURAYA") < 0);
  }
  function storeUrl() {
    return "https://firestore.googleapis.com/v1/projects/" + CFG.projectId +
      "/databases/(default)/documents/members?key=" + encodeURIComponent(CFG.apiKey);
  }

  /* ---------- Firestore değer dönüşümleri ---------- */
  function toFS(o) {
    var f = {};
    for (var k in o) {
      var v = o[k];
      if (v === null || v === undefined) f[k] = { nullValue: null };
      else if (typeof v === "number") f[k] = { integerValue: String(v) };
      else if (typeof v === "boolean") f[k] = { booleanValue: v };
      else f[k] = { stringValue: String(v) };
    }
    return { fields: f };
  }
  function fromFS(doc) {
    var o = { id: (doc.name || "").split("/").pop() };
    var f = doc.fields || {};
    for (var k in f) {
      var v = f[k];
      o[k] = "stringValue" in v ? v.stringValue
        : "integerValue" in v ? Number(v.integerValue)
        : "booleanValue" in v ? v.booleanValue : null;
    }
    return o;
  }

  /* ---------- yerel yedek ---------- */
  function localAll() {
    try { return JSON.parse(localStorage.getItem(DBKEY)) || []; } catch (e) { return []; }
  }
  function localSave(list) { localStorage.setItem(DBKEY, JSON.stringify(list)); }

  /* ---------- şifre ---------- */
  function b64(buf) { return btoa(String.fromCharCode.apply(null, buf)); }
  function unb64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function hash(pw, saltB64) {
    var salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
    return crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"])
      .then(function (k) {
        return crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt, iterations: 120000, hash: "SHA-256" }, k, 256);
      })
      .then(function (bits) { return { hash: b64(new Uint8Array(bits)), salt: b64(salt) }; });
  }

  function normal(s) {
    return String(s || "").replace(/\s+/g, " ").trim().toLocaleUpperCase("tr-TR");
  }

  /* ---------- API ---------- */
  var Auth = {
    isCloud: configured,
    mode: function () { return configured() ? "cloud" : "local"; },

    /* tüm kayıtlı üyeler */
    list: function () {
      if (!configured()) return Promise.resolve(localAll().sort(byDate));
      return fetch(storeUrl(), { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var arr = (d.documents || []).map(fromFS);
          return arr.sort(byDate);
        })
        .catch(function () { return localAll().sort(byDate); });
    },

    find: function (name) {
      return Auth.list().then(function (arr) {
        return arr.filter(function (u) { return normal(u.name) === normal(name); })[0] || null;
      });
    },

    register: function (data) {
      // data: {name, email, password, password2, phone, studentNo, cls, guardian}
      var email = String(data.email || "").trim().toLowerCase();
      if (normal(data.name).length < 3) return Promise.resolve({ ok: false, msg: "Adınızı ve soyadınızı yazın." });
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return Promise.resolve({ ok: false, msg: "Geçerli bir e-posta girin." });
      if (String(data.password || "").length < 6) return Promise.resolve({ ok: false, msg: "Şifre en az 6 karakter olmalı." });
      if (data.password !== data.password2) return Promise.resolve({ ok: false, msg: "Şifreler uyuşmuyor." });

      return Auth.list().then(function (arr) {
        if (arr.some(function (u) { return normal(u.name) === normal(data.name); }))
          return { ok: false, msg: "Bu isimle daha önce kayıt olunmuş. Giriş yapmayı deneyin." };
        if (email && arr.some(function (u) { return String(u.email || "").toLowerCase() === email; }))
          return { ok: false, msg: "Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin." };

        return hash(data.password).then(function (h) {
          var rec = {
            id: "u" + Date.now() + Math.floor(Math.random() * 999),
            name: normal(data.name),
            email: email,
            phone: String(data.phone || "").trim(),
            studentNo: String(data.studentNo || "").trim(),
            cls: String(data.cls || "").trim(),
            role: String(data.role || "student"),
            branch: String(data.branch || "").trim(),
            classes: Array.isArray(data.classes) ? data.classes.join(",") : String(data.classes || ""),
            guardian: String(data.guardian || "").trim(),
            salt: h.salt,
            hash: h.hash,
            created: Date.now()
          };
          var write;
          if (configured()) {
            write = fetch(storeUrl() + "&documentId=" + encodeURIComponent(rec.id), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(toFS(rec))
            }).then(function (r) { if (!r.ok) throw new Error("cloud"); });
          } else {
            write = Promise.resolve();
          }
          return write.then(function () {
            var sess = { name: rec.name, email: rec.email, role: rec.role, cls: rec.cls, branch: rec.branch, at: Date.now() };
            localStorage.setItem(SESS, JSON.stringify(sess));
            var loc = localAll().filter(function (u) { return normal(u.name) !== rec.name; });
            loc.push(rec); localSave(loc);
            return { ok: true, user: sess };
          }).catch(function () { return { ok: false, msg: "Kayıt şu an yapılamadı. İnternetinizi kontrol edip tekrar deneyin." }; });
        });
      });
    },

    login: function (name, password) {
      return Auth.find(name).then(function (u) {
        if (!u) return { ok: false, msg: "Bu isimle kayıtlı üye bulunamadı. Önce üye olun." };
        return hash(password, u.salt).then(function (h) {
          if (h.hash !== u.hash) return { ok: false, msg: "Şifre hatalı." };
          var sess = { name: u.name, email: u.email, role: u.role || "student", cls: u.cls || "", branch: u.branch || "", at: Date.now() };
          localStorage.setItem(SESS, JSON.stringify(sess));
          return { ok: true, user: sess };
        });
      });
    },

    remove: function (id) {
      var local = localAll().filter(function (u) { return u.id !== id; });
      localSave(local);
      if (!configured() || !id || id.indexOf("u") !== 0) return Promise.resolve(true);
      return fetch("https://firestore.googleapis.com/v1/projects/" + CFG.projectId +
        "/databases/(default)/documents/members/" + encodeURIComponent(id) + "?key=" + encodeURIComponent(CFG.apiKey),
        { method: "DELETE" }).then(function () { return true; }).catch(function () { return false; });
    },

    current: function () {
      try { return JSON.parse(localStorage.getItem(SESS)); } catch (e) { return null; }
    },
    logout: function () { localStorage.removeItem(SESS); },
    count: function () { return Auth.list().then(function (a) { return a.length; }); }
  };

  function byDate(a, b) { return (a.created || 0) - (b.created || 0); }

  window.Auth = Auth;

  /* ---------- sayfa kilidi (gövde yüklenmeden) ---------- */
  var path = (location.pathname.split("/").pop() || "index.html");
  var unlocked = /[?&]demo=1/.test(location.search);
  if (!PUBLIC.test(path) && !unlocked && !Auth.current()) {
    document.documentElement.setAttribute("data-locked", "1");
    location.replace("giris.html?next=" + encodeURIComponent(path + location.search + location.hash));
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.documentElement.getAttribute("data-locked") !== "1") return;
    document.body.innerHTML =
      '<div class="gate"><div class="gate__box">' +
      '<div class="gate__mark" aria-hidden="true">TH</div>' +
      '<h1>Giriş gerekli</h1><p>Siteyi görüntülemek için üye olun veya giriş yapın.</p>' +
      '<a class="btn btn--primary btn--block" href="giris.html">Giriş / Üye ol</a>' +
      '</div></div>';
  });
})();
