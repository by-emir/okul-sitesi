/* Service worker — PWA: çevrimdışı çalışma + hızlı açılış */
const CACHE = "thal-v2";
const CORE = [
  "./", "./index.html", "./giris.html", "./kayitlar.html", "./hesabim.html",
  "./about.html", "./academics.html", "./staff.html", "./announcements.html",
  "./student-affairs.html", "./guidance.html", "./gallery.html", "./contact.html",
  "./privacy.html", "./404.html",
  "./assets/styles.css", "./assets/touch.css",
  "./assets/theme.js", "./assets/config.js", "./assets/auth.js", "./assets/partials.js",
  "./assets/site.js", "./assets/news-store.js", "./assets/ai.js", "./assets/search.js",
  "./assets/chat.js", "./assets/share.js", "./assets/extras.js",
  "./data/announcements.json", "./data/faq.json",
  "./assets/img/favicon.svg", "./assets/img/photo-1.svg", "./assets/img/photo-2.svg",
  "./assets/img/photo-3.svg", "./assets/img/photo-4.svg", "./assets/img/photo-5.svg",
  "./assets/img/photo-6.svg", "./assets/img/icon-192.png", "./assets/img/icon-512.png",
  "./manifest.webmanifest"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

/* HTML: önce ağ, sonra önbellek (güncel kalsın)
   Diğer dosyalar: önce önbellek, sonra ağ (hızlı açılsın) */
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const isHTML = req.mode === "navigate" || /\.html($|\?)/.test(req.url);

  if (isHTML) {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }
  /* JS/CSS: önce ağ (güncel kod), ağ yoksa önbellek */
  e.respondWith(
    fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(req))
  );
});
