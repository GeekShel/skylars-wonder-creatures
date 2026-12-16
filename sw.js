/* Skylar's Wonder Creatures: lets the game open offline and be installed as an app.
   It always tries the internet first, so new versions show up straight away,
   and falls back to the saved copy when offline. */
const CACHE = "swc-4.1.0";
// the weather rules, so the app can give a heads-up while closed
try { importScripts("js/pets.js", "js/weather.js"); } catch (err) { /* not available */ }
const FILES = [
  "./", "index.html", "style.css", "icon.svg", "manifest.webmanifest",
  "js/pets.js", "js/ults.js", "js/looks.js", "js/weather.js", "js/engine.js", "js/audio.js", "js/acts.js", "js/cards.js", "js/game.js",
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
    // "no-cache" checks with the server each time (a quick check when nothing changed), so a new version is never held back by the browser's own store
    (req.mode === "navigate" ? fetch(req) : fetch(req, { cache: "no-cache" })).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html")))
  );
});

// Gentle heads-up when the game is installed and closed. Chrome decides when this runs
// (roughly once a day at most), so it only says that something magical may happen today.
self.addEventListener("periodicsync", (e) => {
  if (e.tag !== "swc-heads-up") return;
  e.waitUntil((async () => {
    const W = self.SWC_WEATHER; if (!W) return;
    const t = Date.now();
    const cache0 = await caches.open("swc-notes");
    // If Chrome happens to wake us just before a weather starts, say so (v4.0.2).
    const soon = W.dayPlan(t).events.find((ev) => ev.start > t && ev.start - t <= 15 * 60 * 1000);
    if (soon && !(await cache0.match("soon-" + soon.start))) {
      await cache0.put("soon-" + soon.start, new Response("1"));
      const body = (W.ICON[soon.type] || "") + " " + (W.NAME[soon.type] || "Weather") + " is coming soon!";
      await self.registration.showNotification("Skylar's Wonder Creatures", { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "swc-wx-soon" });
      return;
    }
    const rare = W.dayPlan(t).events.find((ev) => ev.rare && ev.end > t);
    if (!rare) return;
    const cache = await caches.open("swc-notes");
    const key = "told-" + W.dayKey(t);
    if (await cache.match(key)) return;
    await cache.put(key, new Response("1"));
    const body = rare.type === "rainbow" ? "Skylar thinks a rainbow may come today. 🌈" : "Skylar thinks there may be a meteor shower tonight. 🌠";
    await self.registration.showNotification("Skylar's Wonder Creatures", { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "swc-special" });
  })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((list) => {
    for (const c of list) if ("focus" in c) return c.focus();
    return self.clients.openWindow("./");
  }));
});
