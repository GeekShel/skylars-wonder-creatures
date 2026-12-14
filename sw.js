/* Skylar's Wonder Creatures: lets the game open offline and be installed as an app.
   It always tries the internet first, so new versions show up straight away,
   and falls back to the saved copy when offline. */
const CACHE = "swc-1.3.0";
const FILES = [
  "./", "index.html", "style.css", "icon.svg", "manifest.webmanifest",
  "js/pets.js", "js/engine.js", "js/audio.js", "js/game.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-192.png",
  "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html")))
  );
});
