/* ==========================================================================
   Depo — okul verileri için ortak katman
   • Ödev, not, materyal, duyuru ve mesajlar TEK yerden yönetilir.
   • Firebase (Firestore REST) ayarlanmışsa tüm cihazlarda ortaktır;
     ayarlanmamışsa aynı API tarayıcıda (localStorage) çalışır.
   • Böylece sayfalar "bulut mu yerel mi" bilmeden aynı kodu kullanır.
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.THAL_CONFIG || {};
  var CLOUD = !!(CFG.apiKey && CFG.projectId && String(CFG.apiKey).indexOf("BURAYA") < 0);
  var PREFIX = "thal-db-";
  var SESSION = "thal-session-v3";

  function key(col) { return PREFIX + col; }
  function localAll(col) {
    try { return JSON.parse(localStorage.getItem(key(col))) || []; } catch (e) { return []; }
  }
  function localSave(col, arr) { localStorage.setItem(key(col), JSON.stringify(arr)); }

  /* ---------- Firestore dönüşümleri ---------- */
  function toFS(o) {
    var f = {};
    for (var k in o) {
      var v = o[k];
      if (v === null || v === undefined) f[k] = { nullValue: null };
      else if (typeof v === "number") f[k] = Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
      else if (typeof v === "boolean") f[k] = { booleanValue: v };
      else if (Array.isArray(v)) f[k] = { arrayValue: { values: v.map(function (x) { return { stringValue: String(x) }; }) } };
      else f[k] = { stringValue: String(v) };
    }
    return { fields: f };
  }
  function fromFS(doc) {
    var o = { id: (doc.name || "").split("/").pop() };
    var f = doc.fields || {};
    for (var k in f) {
      var v = f[k];
      if ("integerValue" in v) o[k] = parseInt(v.integerValue, 10);
      else if ("doubleValue" in v) o[k] = Number(v.doubleValue);
      else if ("booleanValue" in v) o[k] = v.booleanValue;
      else if ("nullValue" in v) o[k] = null;
      else if ("arrayValue" in v) o[k] = (v.arrayValue.values || []).map(function (x) { return x.stringValue; });
      else o[k] = v.stringValue;
    }
    return o;
  }
  function base(col) {
    return "https://firestore.googleapis.com/v1/projects/" + CFG.projectId +
      "/databases/(default)/documents/" + col + "?key=" + encodeURIComponent(CFG.apiKey);
  }

  function newId(p) { return (p || "x") + Date.now().toString(36) + Math.floor(Math.random() * 900 + 100).toString(36); }

  /* ---------- API ---------- */
  var Depo = {
    isCloud: function () { return CLOUD; },
    mode: function () { return CLOUD ? "cloud" : "local"; },

    /* kayıtları getir (en yeni önce) */
    list: function (col) {
      if (!CLOUD) {
        return Promise.resolve(localAll(col).sort(function (a, b) { return (b.at || b.created || 0) - (a.at || a.created || 0); }));
      }
      return fetch(base(col), { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          return (d.documents || []).map(fromFS).sort(function (a, b) { return (b.at || b.created || 0) - (a.at || a.created || 0); });
        })
        .catch(function () {
          return localAll(col).sort(function (a, b) { return (b.at || b.created || 0) - (a.at || a.created || 0); });
        });
    },

    /* kayıt ekle */
    add: function (col, obj) {
      var rec = Object.assign({}, obj);
      rec.id = rec.id || newId(col.charAt(0));
      rec.at = rec.at || Date.now();
      var loc = localAll(col); loc.push(rec); localSave(col, loc);   // her zaman yerelde de tut
      if (!CLOUD) return Promise.resolve(rec);
      return fetch(base(col) + "&documentId=" + encodeURIComponent(rec.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toFS(rec))
      }).then(function (r) { if (!r.ok) throw new Error("cloud"); return rec; })
        .catch(function () { return rec; });   // bulut başarısızsa yerel kayıt kalır
    },

    /* kayıt sil */
    remove: function (col, id) {
      localSave(col, localAll(col).filter(function (x) { return x.id !== id; }));
      if (!CLOUD) return Promise.resolve(true);
      return fetch(base(col).replace("?key", "/" + encodeURIComponent(id) + "?key"), { method: "DELETE" })
        .then(function () { return true; }).catch(function () { return false; });
    },

    /* oturumdaki kullanıcı (Auth.current ile aynı kaynak) */
    me: function () {
      try { return JSON.parse(localStorage.getItem(SESSION)); } catch (e) { return null; }
    },

    /* sınıf kodu: "11-A" → "11" */
    gradeOf: function (cls) {
      var m = String(cls || "").match(/(\d{1,2})/);
      return m ? m[1] : "";
    },

    /* bir kullanıcının okuyabileceği odalar */
    roomsFor: function (user) {
      var rooms = [{ id: "okul", name: "Okul panosu", icon: "🏫" }];
      var g = Depo.gradeOf(user && user.cls);
      if (g) rooms.push({ id: "sinif-" + g, name: g + ". sınıf", icon: "📚" });
      if (user && user.role === "teacher") {
        rooms.push({ id: "ogretmen", name: "Öğretmenler odası", icon: "👩‍🏫" });
        ["9", "10", "11", "12"].forEach(function (x) { rooms.push({ id: "sinif-" + x, name: x + ". sınıf", icon: "📚" }); });
      }
      if (user && user.role === "admin") {
        ["9", "10", "11", "12"].forEach(function (x) {
          if (!rooms.some(function (r) { return r.id === "sinif-" + x; })) rooms.push({ id: "sinif-" + x, name: x + ". sınıf", icon: "📚" });
        });
        rooms.push({ id: "ogretmen", name: "Öğretmenler odası", icon: "👩‍🏫" });
      }
      return rooms;
    },

    /* mesaj gönder */
    send: function (room, text, user) {
      var t = String(text || "").trim();
      if (t.length < 1) return Promise.resolve({ ok: false, msg: "Mesaj boş olamaz." });
      if (t.length > 800) return Promise.resolve({ ok: false, msg: "Mesaj en fazla 800 karakter olabilir." });
      var u = user || Depo.me() || {};
      return Depo.add("messages", {
        room: room,
        name: u.name || "Misafir",
        cls: u.cls || "",
        role: u.role || "student",
        text: t
      }).then(function () { return { ok: true }; });
    },

    /* oda mesajları (en eski üstte) */
    messages: function (room) {
      return Depo.list("messages").then(function (a) {
        return a.filter(function (m) { return m.room === room; }).sort(function (x, y) { return x.at - y.at; });
      });
    }
  };

  window.Depo = Depo;
})();
