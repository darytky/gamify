const CACHE = "gamify-v3";
const SHELL = ["./", "index.html", "style.css", "app.js", "manifest.json", "fonts/pixelify.ttf", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.indexOf("gamify-") === 0).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  /* only handle this app's own files (other project sites may share the github.io origin) */
  if (new URL(req.url).pathname.indexOf(new URL(self.registration.scope).pathname) !== 0) return;
  /* never serve or store the encrypted sync feed from cache */
  if (/\/sync\.enc\.json$/.test(new URL(req.url).pathname)) return;
  /* network first so updates show on the next open; cache only when offline */
  e.respondWith(caches.open(CACHE).then((c) =>
    fetch(req, { cache: "no-store" }).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; })
      .catch(() => c.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === "navigate" ? c.match("index.html") : undefined)))
  ));
});
