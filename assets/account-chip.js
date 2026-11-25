/* Header'da üye adı / giriş bağlantısı */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var host = document.querySelector(".site-header__in");
    if (!host || !window.Gate) return;
    var box = document.createElement("div");
    box.className = "auth-mini";
    host.insertBefore(box, host.querySelector(".nav__toggle"));
    var u = Gate.current();
    box.innerHTML = u
      ? '<a class="auth-mini__btn" href="account.html" title="Hesabım">' +
          '<span class="auth-mini__avatar" aria-hidden="true">' + u.name.charAt(0).toLocaleUpperCase("tr") + '</span>' +
          '<span class="auth-mini__name">' + Okul.esc(u.name.split(" ")[0]) + '</span></a>'
      : '<a class="auth-mini__btn" href="giris.html">Giriş</a>';
  });
})();
