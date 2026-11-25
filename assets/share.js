/* Sosyal paylaşım + "QR ile aç" — çevrimiçi olduğunda link üretir */
(function () {
  "use strict";
  function abs(u) {
    try { return new URL(u, location.href).href; } catch (e) { return u; }
  }
  function share(kind) {
    var url = abs(location.href);
    var title = document.title;
    var map = {
      whatsapp: "https://wa.me/?text=" + encodeURIComponent(title + " " + url),
      x: "https://twitter.com/intent/tweet?text=" + encodeURIComponent(title) + "&url=" + encodeURIComponent(url),
      facebook: "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url),
      mail: "mailto:?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(url)
    };
    if (navigator.share && kind === "native") {
      navigator.share({ title: title, url: url }).catch(function () {});
      return;
    }
    if (map[kind]) window.open(map[kind], "_blank", "noopener");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-share]");
    if (!b) return;
    e.preventDefault();
    share(b.getAttribute("data-share"));
  });
  window.OkulShare = share;
})();
