/* Çerezsiz, yerel site istatistikleri (yönetici panelinde gösterilir) */
(function () {
  "use strict";
  var KEY = "thal-stats-v1";
  var path = (location.pathname.split("/").pop() || "index.html");

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { views: 0, pages: {}, days: {} }; }
    catch (e) { return { views: 0, pages: {}, days: {} }; }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  /* sayfa görüntülemesi say (oturum başına bir kez) */
  if (!sessionStorage.getItem("thal-viewed-" + path)) {
    var s = load();
    s.views++;
    s.pages[path] = (s.pages[path] || 0) + 1;
    var day = new Date().toISOString().slice(0, 10);
    s.days[day] = (s.days[day] || 0) + 1;
    save(s);
    sessionStorage.setItem("thal-viewed-" + path, "1");
  }

  window.Stats = {
    get: load,
    top: function (n) {
      var s = load();
      return Object.keys(s.pages).map(function (k) { return { page: k, n: s.pages[k] }; })
        .sort(function (a, b) { return b.n - a.n; }).slice(0, n || 8);
    },
    reset: function () { localStorage.removeItem(KEY); }
  };
})();
