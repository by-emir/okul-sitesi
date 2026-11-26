/* Galeri albümleri: yayımlanmış (data/gallery.json) + yönetici tarafından eklenenler */
(function () {
  "use strict";
  var KEY = "thal-gallery-v1";
  function local() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }

  window.Galeri = {
    published: function () {
      return fetch("data/gallery.json", { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (d) { return d.albums || []; })
        .catch(function () { return []; });
    },
    added: function () { return local().slice().reverse(); },
    add: function (album) {
      var a = local();
      album.id = "g" + Date.now();
      album.created = Date.now();
      a.push(album);
      try { save(a); } catch (e) { return { ok: false, msg: "Depolama doldu. Daha küçük bir fotoğraf deneyin." }; }
      return { ok: true, album: album };
    },
    remove: function (id) { save(local().filter(function (a) { return a.id !== id; })); },
    all: function () { return Galeri.published().then(function (p) { return Galeri.added().concat(p); }); }
  };
})();
