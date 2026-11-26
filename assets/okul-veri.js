/* Okul verileri: yemekhane, sınav takvimi, kulüpler, mezunlar + yardımcılar */
(function () {
  "use strict";
  var cache = {};
  function getJSON(path) {
    if (cache[path]) return Promise.resolve(cache[path]);
    return fetch(path, { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) { cache[path] = d; return d; })
      .catch(function () { return null; });
  }

  function todayName() {
    return ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"][new Date().getDay()];
  }

  window.OkulVeri = {
    menu: function () { return getJSON("data/menu.json"); },
    exams: function () { return getJSON("data/exams.json"); },
    clubs: function () { return getJSON("data/clubs.json"); },
    alumni: function () { return getJSON("data/alumni.json"); },
    todayName: todayName,

    /* bugünün menüsü (Emir ve ana sayfa için) */
    todayMenu: function () {
      return OkulVeri.menu().then(function (d) {
        if (!d || !d.weeks || !d.weeks.length) return null;
        var day = todayName();
        var week = d.weeks[0];
        var row = (week.days || []).filter(function (x) { return x.d === day; })[0];
        return row ? { week: week.label, day: day, row: row } : { week: week.label, day: day, row: null };
      });
    },

    /* yaklaşan sınavlar (gün farkıyla) */
    upcoming: function (grade) {
      return OkulVeri.exams().then(function (d) {
        if (!d) return [];
        var now = new Date(); now.setHours(0, 0, 0, 0);
        return (d.exams || [])
          .map(function (e) {
            var t = new Date(e.date + "T" + (e.time || "09:00") + ":00");
            return Object.assign({}, e, { when: t, days: Math.round((new Date(e.date + "T00:00:00") - now) / 86400000) });
          })
          .filter(function (e) { return e.days >= 0 && (!grade || e.grade === grade); })
          .sort(function (a, b) { return a.when - b.when; });
      });
    },

    /* Emir'in bilgi tabanına eklenecek kısa metin */
    knowledge: function () {
      return Promise.all([OkulVeri.menu(), OkulVeri.upcoming(), OkulVeri.clubs(), OkulVeri.alumni()]).then(function (r) {
        var out = [];
        var menu = r[0], exams = r[1], clubs = r[2], alumni = r[3];
        if (menu && menu.weeks && menu.weeks[0]) {
          var w = menu.weeks[0];
          out.push("YEMEKHANE MENÜSÜ (" + w.label + "): " + (w.days || []).map(function (d) {
            return d.d + ": " + d.soup + ", " + d.main + ", " + d.side + ", " + d.extra + ", " + d.dessert;
          }).join(" | "));
        }
        if (exams && exams.length) {
          out.push("YAKLAŞAN SINAVLAR: " + exams.slice(0, 10).map(function (e) {
            return e.grade + ". sınıf " + e.subject + " — " + e.date + " " + e.time + " (" + (e.days === 0 ? "bugün" : e.days + " gün sonra") + ")";
          }).join("; "));
        }
        if (clubs && clubs.clubs) {
          out.push("KULÜPLER: " + clubs.clubs.map(function (c) { return c.name + " (" + c.teacher + ", " + c.day + ")"; }).join("; "));
        }
        if (alumni && alumni.alumni) {
          out.push("MEZUNLARIMIZ: " + alumni.alumni.slice(0, 6).map(function (a) { return a.year + " " + a.name + " → " + a.uni + " " + a.dept; }).join("; "));
        }
        return out.join("\n");
      });
    }
  };
})();
