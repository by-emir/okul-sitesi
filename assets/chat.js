/* Sohbet robotu arayüzü (sağ altta açılır panel) */
(function () {
  "use strict";

  var root, log, form, input, statusEl, chipsEl;
  var started = false;

  function build() {
    var wrap = document.createElement("div");
    wrap.className = "chat";
    wrap.innerHTML =
      '<button class="chat__fab" type="button" aria-expanded="false" aria-controls="chat-panel">' +
        '<span aria-hidden="true">💬</span><span class="chat__fab-label">Emir’e sor</span>' +
      '</button>' +
      '<section class="chat__panel" id="chat-panel" aria-label="Emir — okul bilgi asistanı" hidden>' +
        '<header class="chat__head">' +
          '<div><strong>Emir · okul asistanı</strong>' +
          '<span class="chat__sub">Yalnızca genel sorular · kişisel veri yok</span></div>' +
          '<button class="chat__close" type="button" aria-label="Sohbeti kapat">✕</button>' +
        '</header>' +
        '<div class="chat__log" id="chat-log" role="log" aria-live="polite" aria-relevant="additions">' +
          '<div class="chat__msg chat__msg--bot">' +
            '<p>Merhaba, ben <strong>Emir</strong> — okulun bilgi asistanı. Kayıt, sınavlar, ders programı, belgeler, burslar ve iletişim bilgileri hakkında genel soruları yanıtlarım.</p>' +
            '<p>Not, öğrenci kaydı veya kişisel iletişim bilgisi sorgulayamam.</p>' +
          '</div>' +
        '</div>' +
        '<div class="chat__chips" id="chat-chips" aria-label="Suggested questions"></div>' +
        '<form class="chat__form" id="chat-form">' +
          '<label for="chat-input" class="visually-hidden">Sorunuz</label>' +
          '<input id="chat-input" name="q" type="text" autocomplete="off" maxlength="240" placeholder="ör. Kayıt ne zaman?" aria-describedby="chat-disclaimer">' +
          '<button type="submit" class="chat__send" aria-label="Soruyu gönder">➤</button>' +
        '</form>' +
        '<p class="chat__status" id="chat-status" aria-live="polite"></p>' +
        '<p class="chat__disclaimer" id="chat-disclaimer">Bu bilgiler genel bilgilendirme amaçlıdır; resmî işlemler için lütfen okulla iletişime geçin.</p>' +
      '</section>';
    document.body.appendChild(wrap);
    return wrap;
  }

  function addMsg(html, who, extra) {
    var d = document.createElement("div");
    d.className = "chat__msg chat__msg--" + who;
    d.innerHTML = html + (extra || "");
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  function answerHTML(r) {
    var h = "<p>" + OkulAI.esc(r.text) + "</p>";
    if (r.topic) {
      h += '<p class="chat__src">Source: <a href="' + r.topic.href + '">' + OkulAI.esc(r.topic.source) + "</a></p>";
    }
    if (r.related) {
      h += '<p class="chat__src">Also useful: <a href="' + r.related.href + '">' + OkulAI.esc(r.related.q) + "</a></p>";
    }
    if (r.kind === "refusal") {
      h += '<p class="chat__src"><a href="contact.html">Okul ofisiyle iletişime geç</a> · <a href="privacy.html">Gizlilik politikası</a></p>';
    }
    return h;
  }

  function ask(q) {
    if (!q.trim()) return;
    addMsg("<p>" + OkulAI.esc(q) + "</p>", "user");
    input.value = "";
    var thinking = addMsg('<p class="chat__typing">Okul bilgileri kontrol ediliyor…</p>', "bot");
    OkulAI.ask(q).then(function (r) {
      // Model hazırsa doğal dil ile yeniden ifade et (yalnızca KB'deki bilgiyle)
      if (r.kind === "answer" && OkulAI.modelState() === "ready") {
        return OkulAI.askWithModel(q).then(function (r2) { return r2 || r; });
      }
      return r;
    }).then(function (r) {
      thinking.remove();
      addMsg(answerHTML(r), "bot");
      // kişisel veri tespit edildiyse girişi temizle
      if (r.kind === "refusal" && r.reason && r.reason !== "no-match" && r.reason !== "off-topic") {
        addMsg('<p class="chat__note">Güvenliğiniz için lütfen bu sohbette kişisel veri paylaşmayın.</p>', "note");
      }
    }).catch(function () {
      thinking.remove();
      addMsg("<p>Sorry, something went wrong. Please contact the school office: +90 551 642 64 48.</p>", "bot");
    });
  }

  function setStatus(txt) { if (statusEl) statusEl.textContent = txt; }

  function startModel() {
    if (OkulAI.modelState() === "loading" || OkulAI.modelState() === "ready") return;
    setStatus("Loading the on-device assistant (first time only, ~120 MB)…");
    OkulAI.loadModel(function (state, pct) {
      if (state === "progress") setStatus("Loading the on-device assistant… " + Math.round((pct || 0)) + "%");
      else if (state === "ready") setStatus("On-device assistant ready — your question never leaves this browser.");
      else if (state === "failed") setStatus("");
    });
  }

  function open() {
    root.querySelector(".chat__panel").hidden = false;
    root.querySelector(".chat__fab").setAttribute("aria-expanded", "true");
    root.classList.add("chat--open");
    input.focus();
    if (!started) {
      started = true;
      (window.__aiReady || OkulAI.init()).then(function () {
        var picks = ["Kayıt ne zaman?", "Ders programı", "Hangi belgeler gerekli?", "Sınav takvimi", "Burs var mı?", "Okul kaçta başlıyor?", "İletişim"];
        picks.forEach(function (p) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "chat__chip"; b.textContent = p;
          b.addEventListener("click", function () { ask(p); });
          chipsEl.appendChild(b);
        });
        if (window.transformers) startModel();
      });
    }
  }

  function close() {
    root.querySelector(".chat__panel").hidden = true;
    root.querySelector(".chat__fab").setAttribute("aria-expanded", "false");
    root.classList.remove("chat--open");
    root.querySelector(".chat__fab").focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!window.OkulAI) return;
    root = build();
    log = root.querySelector("#chat-log");
    form = root.querySelector("#chat-form");
    input = root.querySelector("#chat-input");
    statusEl = root.querySelector("#chat-status");
    chipsEl = root.querySelector("#chat-chips");

    root.querySelector(".chat__fab").addEventListener("click", function () {
      if (root.querySelector(".chat__panel").hidden) open(); else close();
    });
    root.querySelector(".chat__close").addEventListener("click", close);
    form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !root.querySelector(".chat__panel").hidden) close();
    });
    // Bilgi tabanı önceden yüklensin (soru gelmeden hazır olsun)
    window.__aiReady = OkulAI.init();
    // Model internet varsa arka planda yüklenir (yoksa kural motoru çalışmaya devam eder)
    {
      setTimeout(function () {
        OkulAI.loadModel(function (state, pct) {
          var st = document.getElementById("chat-status");
          if (!st) return;
          if (state === "fetching") st.textContent = "Emir hazırlanıyor…";
          else if (state === "progress") st.textContent = "Emir hazırlanıyor… " + Math.round(pct || 0) + "%";
          else if (state === "ready") st.textContent = "Emir hazır — sorularınız bu tarayıcıdan çıkmaz.";
          else if (state === "failed") st.textContent = "";
          else if (state === "offline") st.textContent = "Çevrimdışı — Emir yerleşik bilgi tabanıyla yanıtlıyor.";
        });
      }, 600);
    }
  });
})();
