/* Yönetici tarafından eklenen duyurular (tarayıcıda saklanır) */
(function () {
  "use strict";
  var KEY = "thal-news-v1";
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(a) { localStorage.setItem(KEY, JSON.stringify(a)); }

  window.NewsStore = {
    all: function () { return load().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }); },
    add: function (n) {
      var a = load();
      n.id = "local-" + Date.now().toString(36);
      n.local = true;
      a.push(n); save(a);
      return n;
    },
    remove: function (id) { save(load().filter(function (n) { return n.id !== id; })); },
    /* Yayımlanmış duyurularla birleştirir (yerel olanlar önce) */
    merged: function (published) {
      return load().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).concat(published || []);
    }
  };
})();
