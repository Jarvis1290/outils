const CACHE = "suivi-medicaments-v4.3.1";
const FILES = ["./", "index.html", "app.js", "manifest.webmanifest", "firebase-config.js", "sync.js", "lang.js", "versions.js", "guide.js", "icon-192.png", "icon-512.png", "fonts/bitter.woff2", "fonts/literata.woff2", "img/ponstan.webp", "img/dafalgan.webp", "img/algifor.webp"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("suivi-medicaments-") && n !== CACHE).map(n => caches.delete(n))))); self.clients.claim(); });
// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
self.addEventListener("fetch", e => {
  // Les échanges avec Firebase et Google ne passent jamais par le cache.
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
