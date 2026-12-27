// Planning Horaire — fonctionne entièrement hors ligne.
// Tout est gardé dans le téléphone dès la première ouverture : page, icônes, polices.
// La page : réseau d'abord (nouvelle version au lancement suivant), mais si le réseau ne répond pas
// en 4 s, la copie du téléphone s'ouvre tout de suite (mode avion, réseau faible).
const CACHE = "planning-horaire-v4.3.0";
const PREFIX = "planning-horaire-";
const CORE = ["./index.html", "./planning-horaire.html", "./manifest.json", "./nuage.js", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./fonts/bitter.woff2", "./fonts/literata.woff2"];
const TIMEOUT = 4000;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

const OFFLINE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hors ligne</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#E9E6DF;color:#1B1B1A;font-family:system-ui,sans-serif;text-align:center;padding:24px">
<div><div style="font-size:56px">✈️</div><h1 style="font-size:22px">Pas de réseau</h1>
<p style="color:#5F5C56;max-width:320px">Planning Horaire n'a pas encore été ouverte avec du réseau sur ce téléphone. Ouvre-la une fois connecté : ensuite elle marche partout, même en mode avion.</p>
<button onclick="location.reload()" style="font-size:16px;padding:10px 18px;min-height:48px;border-radius:4px;border:1.5px solid #1B1B1A;background:#8FB36B;color:#1B1B1A;font-weight:700">Réessayer</button></div></body></html>`;

function fromCache(req) {
  return caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("./index.html"))
    .then(r => r || new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                    // le reste d'internet : toujours en direct
  if (req.mode === "navigate") {
    const net = fetch(req.url, { cache: "no-cache" }).then(r => {
      if (r && r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(url.pathname.endsWith(".html") ? url.pathname : "./index.html", c)); }
      return r;
    });
    e.waitUntil(net.catch(() => {}));                            // la mise à jour continue en arrière-plan
    e.respondWith(new Promise(ok => {
      let done = false;
      const fallback = () => { if (!done) { done = true; ok(fromCache(req)); } };
      const t = setTimeout(() => caches.match("./index.html").then(h => h && fallback()), TIMEOUT);
      net.then(r => { if (done) return; if (r && r.ok) { done = true; clearTimeout(t); ok(r); } else fallback(); }, fallback);
    }));
    return;
  }
  // icônes, polices… : réseau d'abord aussi (jamais un vieux fichier avec une page neuve), la copie du téléphone si ça traîne
  e.respondWith(new Promise(ok => {
    let t;
    const copy = () => caches.match(req, { ignoreSearch: true });
    fetch(req, { cache: "no-cache" }).then(r => {
      clearTimeout(t);
      if (r && r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); ok(r); }
      else copy().then(h => ok(h || r));
    }).catch(() => { clearTimeout(t); copy().then(h => ok(h || Response.error())); });
    t = setTimeout(() => copy().then(h => h && ok(h)), 2500);
  }));
});
