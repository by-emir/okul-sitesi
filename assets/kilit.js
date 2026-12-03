/* ===========================================================
   Site kapısı — THAL
   config.js içindeki siteLock doluysa, doğru şifre girilene
   kadar sayfa içeriğini gizler. Boşsa hiçbir şey yapmaz.
   Not: Bu bir görsel/erişim kapısıdır; gizli veri saklamaz.
   =========================================================== */
(function () {
  var cfg = window.THAL_CONFIG || {};
  var PASS = String(cfg.siteLock || "");
  if (!PASS) return;                       // kapı kapalı → site herkese açık

  var KEY = "thal-kilit-v1";
  var SURE = 1000 * 60 * 60 * 24 * 30;     // 30 gün hatırla

  function okundu() {
    try {
      var t = Number(localStorage.getItem(KEY) || 0);
      return t && (Date.now() - t) < SURE;
    } catch (e) { return false; }
  }
  if (okundu()) return;                    // daha önce girmiş

  // --- içeriği gizle ---
  var css = document.createElement("style");
  css.textContent =
    "body.kilitli > *:not(#thal-kilit){display:none !important}" +
    "body.kilitli{overflow:hidden}" +
    "#thal-kilit{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;" +
    "padding:1.5rem;background:#0b2545;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
    "#thal-kilit .k{width:100%;max-width:380px;background:#fbfaf7;border-radius:18px;padding:2rem 1.6rem;" +
    "box-shadow:0 24px 60px rgba(0,0,0,.35);text-align:center}" +
    "#thal-kilit .k__logo{width:56px;height:56px;margin:0 auto .9rem;border-radius:14px;background:#0b2545;color:#fff;" +
    "display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.1rem;letter-spacing:.02em}" +
    "#thal-kilit h1{font-size:1.15rem;margin:0 0 .3rem;color:#0b2545}" +
    "#thal-kilit p{font-size:.86rem;color:#5b6b7f;margin:0 0 1.3rem;line-height:1.5}" +
    "#thal-kilit input{width:100%;box-sizing:border-box;padding:.85rem 1rem;font-size:16px;border:1px solid #cbd5e1;" +
    "border-radius:12px;margin-bottom:.7rem;background:#fff;color:#0b2545}" +
    "#thal-kilit button{width:100%;padding:.85rem 1rem;font-size:.95rem;font-weight:700;border:0;border-radius:12px;" +
    "background:#c9a020;color:#2b2200;cursor:pointer}" +
    "#thal-kilit button:active{transform:translateY(1px)}" +
    "#thal-kilit .k__err{color:#b42318;font-size:.82rem;min-height:1.1rem;margin-top:.6rem}" +
    "#thal-kilit .k__alt{margin-top:1.2rem;font-size:.72rem;color:#93a1b1}";

  function kur() {
    document.head.appendChild(css);
    document.body.classList.add("kilitli");

    var w = document.createElement("div");
    w.id = "thal-kilit";
    w.setAttribute("role", "dialog");
    w.setAttribute("aria-modal", "true");
    w.setAttribute("aria-label", "Site girişi");
    w.innerHTML =
      '<form class="k" autocomplete="off">' +
        '<div class="k__logo">THAL</div>' +
        "<h1>Türkan Halit Aykılıç Fen Lisesi</h1>" +
        "<p>Siteye devam etmek için erişim şifresini girin.</p>" +
        '<input id="kilit-pass" type="password" placeholder="Erişim şifresi" aria-label="Erişim şifresi" required>' +
        '<button type="submit">Giriş yap</button>' +
        '<div class="k__err" id="kilit-err" role="alert"></div>' +
        '<div class="k__alt">Bu site yalnızca yetkili kullanıcı içindir.</div>' +
      "</form>";
    document.body.appendChild(w);

    var inp = document.getElementById("kilit-pass");
    var err = document.getElementById("kilit-err");
    inp.focus();

    w.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      if (inp.value === PASS) {
        try { localStorage.setItem(KEY, String(Date.now())); } catch (e2) {}
        document.body.classList.remove("kilitli");
        w.remove();
        css.remove();
      } else {
        err.textContent = "Şifre yanlış. Tekrar deneyin.";
        inp.value = "";
        inp.focus();
      }
    });
  }

  if (document.body) kur();
  else document.addEventListener("DOMContentLoaded", kur);
})();
