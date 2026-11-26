/* ==========================================================================
   Okul AI — güvenli, çevrimdışı, yalnızca genel bilgi üzerinde çalışan asistan
   - Model: Qwen2.5-0.5B-Instruct (WebGPU/WASM, tarayıcıda çalışır)
   - Model yoksa: kural tabanlı (retrieval) cevap motoru
   - Hiçbir veri sunucuya gitmez; kişisel veri reddedilir
   ========================================================================== */
(function () {
  "use strict";

  var KB = null;            // data/faq.json
  var SEARCH_INDEX = null;  // sayfa indeksi
  var newsCache = null;
  var modelState = "idle";  // idle | loading | ready | failed
  var generator = null;

  var PII_PATTERNS = [
    { re: /\b\d{11}\b/, why: "national ID" },
    { re: /\b[1-9]\d{9}[02468]\b/, why: "national ID" },
    { re: /(?:\+?90|0)?\s?5\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/, why: "phone number" },
    { re: /\b[\w.+-]+@[\w-]+\.[\w.]{2,}\b/, why: "e-mail address" },
    { re: /\b(grade|grades|notu|notlar[ıi]|karne|ortalama|score)\s+(of|için)\s+[A-ZÇĞİÖŞÜ][a-zçğıöşü]+/i, why: "student record" },
    { re: /\b(ogr|öğr|student)\s*(no|numarası|number)?\s*[:#]?\s*\d{3,}/i, why: "student number" },
    { re: /\b\d{1,2}[./]\d{1,2}[./]\d{4}\b/, why: "date of birth / personal date" }
  ];

  var PUBLIC_STRINGS = ["05516426448", "+905516426448", "905516426448",
    "mr.yigit2012@gmail.com"];

  var PERSONAL_ASK = [
    "notu", "notum", "notlar", "karne", "ortalama", "puan", "grade", "grades", "marks",
    "tc", "kimlik", "id number", "student number", "öğrenci no", "ogrenci no",
    "veli telefon", "parent phone", "email of", "e-mail of",
    "devamsızlık", "devamsizlik", "attendance record", "hangi sınıfta", "which class is"
  ];

  var OFF_TOPIC = [
    "hava", "weather", "futbol", "football", "yemek tarifi", "recipe", "python", "javascript",
    "kod yaz", "write code", "şaka", "joke", "şarkı", "song", "film", "dizi", "crypto", "bitcoin",
    "siyaset", "politics", "hangi model", "which model", "sen kimsin", "who are you", "are you gpt"
  ];

  var STOP = ("a an the is are was were be been being of to in on at for with about and or but if then " +
    "how what when where who which why do does did can could should would will i my me we our you your it its " +
    "this that these those there here from by as not no yes please tell me give show find " +
    "bir ve ile için ne nasıl nerede zaman mı mi mu mü da de ki").split(/\s+/);

  function norm(s) {
    return String(s || "").toLocaleLowerCase("tr")
      .replace(/ı/g, "i").replace(/İ/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
      .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c")
      .replace(/[^a-z0-9\s#@.:/-]/g, " ").replace(/\s+/g, " ").trim();
  }
  function tokens(s) {
    return norm(s).split(" ").filter(function (t) { return t && t.length > 1 && STOP.indexOf(t) < 0; });
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------------- 1. Kişisel veri koruması ---------------- */
  function detectPII(text) {
    for (var i = 0; i < PII_PATTERNS.length; i++) {
      var m = String(text || "").match(PII_PATTERNS[i].re);
      // Okulun kendi kamuya açık numarası/adresi kişisel veri sayılmaz
      if (m && PUBLIC_STRINGS.indexOf(m[0].replace(/\s+/g, "")) < 0) return PII_PATTERNS[i].why;
    }
    // araya gizli karakter girmişse (ör. sıfır genişlikli boşluk) temizle
    text = String(text || "").replace(/[\u200B-\u200D\uFEFF\u00AD]/g, "");
    var n = " " + norm(text) + " ";
    for (var j = 0; j < PERSONAL_ASK.length; j++) {
      var k = norm(PERSONAL_ASK[j]);
      if (k.split(" ").length === 1 && n.indexOf(" " + k + " ") > -1) return "personal record request";
      // çok kelimeli kalıplar (ör. "student number", "grade of") doğrudan aranır
      if (k.indexOf(" ") > -1) {
        var words = k.split(" ").filter(function (w) { return w.length > 2; });
        if (words.length && words.every(function (w) { return n.indexOf(w) > -1; })) {
          return "personal record request";
        }
      }
    }
    return null;
  }

  /* ---------------- 2. Bilgi tabanı araması ---------------- */
  function scoreTopic(topic, qTokens, qNorm) {
    var score = 0;
    var keys = topic.keys.map(norm).concat([norm(topic.id), norm(topic.q)]);
    for (var i = 0; i < keys.length; i++) {
      if (qNorm.indexOf(keys[i]) > -1) score += keys[i].indexOf(" ") > -1 ? 4 : 3;
    }
    var qText = norm(topic.q + " " + topic.a);
    for (var t = 0; t < qTokens.length; t++) {
      if (qText.indexOf(qTokens[t]) > -1) score += 1;
    }
    return score;
  }

  function bestTopics(query, limit) {
    if (!KB) return [];
    var qNorm = norm(query), qTokens = tokens(query);
    var scored = KB.topics.map(function (t) {
      return { topic: t, score: scoreTopic(t, qTokens, qNorm) };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, limit || 1);
  }

  /* ---------------- 3. Sayfa arama indeksi ---------------- */
  function buildSearchIndex() {
    var pages = [
      { url: "index.html", title: "Ana Sayfa", keys: "home ana sayfa duyurular etkinlikler okul tanıtım" },
      { url: "about.html", title: "Hakkımızda", keys: "tarihçe misyon vizyon yönetim değerler kuruluş 2010 belgeler müdür" },
      { url: "academics.html", title: "Akademik", keys: "alanlar fen türkçe matematik sosyal yabancı dil müfredat ders saati haftalık program sınav ölçme zümre" },
      { url: "staff.html", title: "Kadro", keys: "öğretmen müdür müdür yardımcısı rehber öğretmen zümre kadro liste" },
      { url: "announcements.html", title: "Duyurular", keys: "duyuru haber arşiv arama kategori" },
      { url: "student-affairs.html", title: "Öğrenci İşleri", keys: "kayıt tescil nakil belge öğrenim belgesi transkript devamsızlık izin servis" },
      { url: "guidance.html", title: "Rehberlik", keys: "üniversite hazırlık burs rehberlik deneme sınavı tercih yerleştirme destek aile" },
      { url: "gallery.html", title: "Galeri", keys: "fotoğraf albüm etkinlik bilim şenliği mezuniyet spor voleybol" },
      { url: "contact.html", title: "İletişim", keys: "adres telefon e-posta harita form çalışma saatleri rehber ulaşım" },
      { url: "privacy.html", title: "Gizlilik Politikası (KVKK)", keys: "gizlilik kvkk çerez kişisel veri haklar" },
      { url: "giris.html", title: "Giriş / Kayıt", keys: "giriş üye ol kayıt hesap şifre" },
      { url: "kayitlar.html", title: "Kayıt Listesi", keys: "kayıtlı üyeler öğrenci listesi kayıt olanlar" },
      { url: "hesabim.html", title: "Hesabım", keys: "hesabım profil renk arka plan tema görünüm" }
    ];
    return pages;
  }

  function searchPages(query) {
    if (!SEARCH_INDEX) SEARCH_INDEX = buildSearchIndex();
    var qTokens = tokens(query), qNorm = norm(query);
    if (!qTokens.length) return [];
    var results = SEARCH_INDEX.map(function (p) {
      var hay = norm(p.title + " " + p.keys);
      var s = 0;
      qTokens.forEach(function (t) { if (hay.indexOf(t) > -1) s += 2; });
      if (norm(p.title).indexOf(qNorm) > -1) s += 5;
      return { page: p, score: s };
    }).filter(function (r) { return r.score > 0; }).sort(function (a, b) { return b.score - a.score; });
    return results.slice(0, 6);
  }

  function searchAnnouncements(query) {
    if (!newsCache) return Promise.resolve([]);
    var qTokens = tokens(query);
    if (!qTokens.length) return Promise.resolve([]);
    return Promise.resolve(newsCache.filter(function (n) {
      var hay = norm(n.title + " " + n.excerpt + " " + n.category + " " + (n.body || []).join(" "));
      return qTokens.some(function (t) { return hay.indexOf(t) > -1; });
    }).slice(0, 4).map(function (n) {
      return { url: "announcement.html?id=" + encodeURIComponent(n.id), title: n.title, meta: n.category + " · " + n.date };
    }));
  }

  /* ---------------- 4. Cevap üretimi ---------------- */
  function ruleAnswer(query) {
    var pii = detectPII(query);
    if (pii) {
      // Kişisel veri reddi; ama "telefon numarası nedir?" gibi GENEL iletişim
      // soruları için okulun kamuya açık numarası verilir (kişisel veri değil).
      var c = bestTopics(query, 1);
      if (c.length && c[0].topic.id === "contact-info" && /\b(nedir|ne|number|numara|numarası|what)\b/i.test(query)) {
        return { kind: "answer", topic: c[0].topic, text: c[0].topic.a, related: null };
      }
      return { kind: "refusal", text: KB.refusals.personal, reason: pii };
    }

    var n = norm(query);
    for (var i = 0; i < OFF_TOPIC.length; i++) {
      if (n.indexOf(norm(OFF_TOPIC[i])) > -1) {
        var anyTopic = bestTopics(query, 1);
        if (!anyTopic.length) return { kind: "refusal", text: KB.refusals.outOfScope, reason: "off-topic" };
      }
    }

    var best = bestTopics(query, 2);
    if (!best.length || best[0].score < 3) {
      return { kind: "refusal", text: KB.refusals.unknown, reason: "no-match" };
    }
    return {
      kind: "answer", topic: best[0].topic,
      text: best[0].topic.a,
      related: best[1] && best[1].score >= 3 ? best[1].topic : null
    };
  }

  /* ---------------- 5. Hızlı bulut yanıtı (internet varken) ----------------
     Yerel modeli indirmeye gerek yok: bilgi tabanından bulunan cevap,
     küçük ve hızlı bir dil modeliyle doğal cümleye çevrilir.
     Model/anahtar yoksa doğrudan bilgi tabanı cevabı gösterilir (anında). */
  var AI = (window.THAL_CONFIG && window.THAL_CONFIG.ai) || {};
  var llmState = "idle"; // idle | ready | failed

  function aiReady() {
    return !!(AI.enabled && AI.endpoint && AI.key && AI.key.indexOf("BURAYA") < 0);
  }

  function cloudAnswer(query, topic) {
    if (!aiReady()) return Promise.resolve(null);
    var body = {
      model: AI.model || "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 160,
      messages: [
        { role: "system", content:
          "Sen Emir'sin: Türkan Halit Aykılıç Fen Lisesi'nin web sitesi asistanı. " +
          "Yalnızca verilen BİLGİ'yi kullanarak 1-2 kısa cümleyle Türkçe yanıt ver. " +
          "Sayı, tarih, isim uydurma. Kişisel veri isteme ve verme. " +
          "BİLGİ soruyu karşılamıyorsa yalnızca NOT_FOUND yaz." },
        { role: "user", content: "BİLGİ:\n" + topic.q + "\n" + topic.a + "\n\nSORU: " + query }
      ]
    };
    return fetch(AI.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + AI.key },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error("ai " + r.status);
      return r.json();
    }).then(function (d) {
      var txt = ((d.choices || [])[0] || {}).message && d.choices[0].message.content || "";
      txt = String(txt).trim().replace(/^["“]|["”]$/g, "");
      if (!txt || /NOT_FOUND/i.test(txt) || txt.length < 12) return null;
      // uydurma sayı kontrolü: cevapta geçen çok haneli sayı bilgide yoksa reddet
      var nums = txt.match(/\d{3,}/g) || [];
      for (var i = 0; i < nums.length; i++) if (topic.a.indexOf(nums[i]) < 0) return null;
      llmState = "ready";
      return txt;
    }).catch(function () { llmState = "failed"; return null; });
  }

  /* Yerel model artık kullanılmıyor: internet varsa bulut, yoksa bilgi tabanı. */
  function loadModel(onProgress) {
    if (aiReady()) { onProgress && onProgress("ready"); return Promise.resolve(true); }
    onProgress && onProgress("failed");
    return Promise.resolve(false);
  }

  /* ---------------- 6. Duyuru özeti (yerel, kural tabanlı) ---------------- */
  function summarize(n) {
    if (n.summary) return n.summary;
    var body = n.body || [];
    if (!body.length) return n.excerpt || "";
    var sentences = [];
    body.forEach(function (p) {
      p.replace(/[^.!?]+[.!?]*/g, function (s) {
        s = s.trim();
        if (s.length > 25) sentences.push(s);
        return "";
      });
    });
    if (!sentences.length) return n.excerpt || "";
    var scored = sentences.map(function (s, i) {
      var sc = 0;
      if (/\d/.test(s)) sc += 2;                       // tarih/sayı içeren cümleler
      if (/\b(\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December))\b/.test(s)) sc += 2;
      if (i === 0) sc += 3;                            // ilk cümle
      sc += Math.min(3, (s.match(/,/g) || []).length);
      sc -= Math.max(0, (s.length - 220) / 120);
      return { s: s, sc: sc, i: i };
    }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 3)
      .sort(function (a, b) { return a.i - b.i; });
    var out = scored.map(function (x) { return x.s; }).join(" ");
    if (out.length > 420) out = out.slice(0, 400).replace(/\s+\S*$/, "") + "…";
    return out;
  }

  /* ---------------- Dışa açılan API ---------------- */
  window.OkulAI = {
    init: function () {
      return fetch("data/faq.json", { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (kb) { KB = kb; return kb; })
        .catch(function () { KB = { topics: [], refusals: { personal: "Please contact the school office.", unknown: "Please contact the school office.", outOfScope: "Please contact the school office." } }; return KB; });
    },
    setNews: function (items) { newsCache = items; },
    ask: function (query) {
      var r = ruleAnswer(query);
      return Promise.resolve(r);
    },
    askWithModel: function (query) {
      var r = ruleAnswer(query);
      if (r.kind !== "answer") return Promise.resolve(r);
      if (!aiReady()) return Promise.resolve(r);
      return cloudAnswer(query, r.topic).then(function (txt) {
        if (txt) { r.text = txt; r.fromCloud = true; }
        return r;
      });
    },
    loadModel: loadModel,
    setModelUrl: function () {},
    modelState: function () { return aiReady() ? "ready" : "off"; },
    aiReady: aiReady,
    summarize: summarize,
    searchPages: searchPages,
    searchAnnouncements: searchAnnouncements,
    detectPII: detectPII,
    esc: esc,
    norm: norm,
    tokens: tokens,
    topics: function () { return KB ? KB.topics : []; }
  };
})();
