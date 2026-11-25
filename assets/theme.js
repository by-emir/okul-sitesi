/* Arka plan rengi ayarı — sayfa yüklenirken erkenden uygulanır */
(function () {
  "use strict";
  var KEY = "thal-bg";
  var PRESETS = [
    { name: "Kırık beyaz", v: "#fbfaf7" },
    { name: "Açık gri", v: "#f1f4f8" },
    { name: "Buz mavisi", v: "#eaf1f8" },
    { name: "Krem", v: "#faf5e8" },
    { name: "Nane", v: "#eef6f0" },
    { name: "Gül", v: "#fbf0f1" },
    { name: "Lavanta", v: "#f2effa" },
    { name: "Koyu", v: "#1b2230" }
  ];
  function apply(v) {
    if (!v) return;
    document.documentElement.style.setProperty("--paper", v);
    var dark = /^#(0|1|2)[0-9a-f]{5}$/i.test(v) || isDark(v);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    if (dark) {
      document.documentElement.style.setProperty("--ink-900", "#eef2f8");
      document.documentElement.style.setProperty("--ink-700", "#c9d4e3");
      document.documentElement.style.setProperty("--ink-500", "#9aa9bd");
      document.documentElement.style.setProperty("--surface", "#232c3c");
      document.documentElement.style.setProperty("--line", "#33415a");
    } else {
      ["--ink-900", "--ink-700", "--ink-500", "--surface", "--line"].forEach(function (p) {
        document.documentElement.style.removeProperty(p);
      });
    }
  }
  function isDark(hex) {
    var h = hex.replace("#", "");
    var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
  }
  var saved = localStorage.getItem(KEY);
  if (saved) apply(saved);

  window.Theme = {
    PRESETS: PRESETS,
    get: function () { return localStorage.getItem(KEY) || ""; },
    set: function (v) { localStorage.setItem(KEY, v); apply(v); },
    reset: function () {
      localStorage.removeItem(KEY);
      document.documentElement.style.removeProperty("--paper");
      document.documentElement.removeAttribute("data-theme");
      ["--ink-900", "--ink-700", "--ink-500", "--surface", "--line"].forEach(function (p) {
        document.documentElement.style.removeProperty(p);
      });
    }
  };

  document.addEventListener("DOMContentLoaded", function () {
    var box = document.getElementById("swatches") || document.querySelector("[data-swatches]");
    if (!box) return;
    var cur = Theme.get();
    PRESETS.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.style.background = p.v;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", cur === p.v ? "true" : "false");
      b.setAttribute("aria-label", p.name);
      b.title = p.name;
      b.addEventListener("click", function () {
        Theme.set(p.v);
        box.querySelectorAll(".swatch").forEach(function (x) { x.setAttribute("aria-checked", "false"); });
        b.setAttribute("aria-checked", "true");
      });
      box.appendChild(b);
    });
    var custom = document.getElementById("bg-custom") || document.querySelector("[data-bg-custom]");
    if (custom) {
      if (cur && cur.charAt(0) === "#") custom.value = cur;
      custom.addEventListener("input", function () { Theme.set(custom.value); });
    }
    var reset = document.getElementById("bg-reset") || document.querySelector("[data-bg-reset]");
    if (reset) reset.addEventListener("click", function () {
      Theme.reset();
      box.querySelectorAll(".swatch").forEach(function (x) { x.setAttribute("aria-checked", "false"); });
    });
  });
})();
