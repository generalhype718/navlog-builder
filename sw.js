const CACHE = "cfikit-navlog-v5";
const PREFIX = "cfikit-navlog-";
const SCOPE = new URL("./", self.location.href);
const INDEX = new URL("./index.html", SCOPE).href;
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png"].map(
  path => new URL(path, SCOPE).href
);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(
        key => key !== CACHE && (key.startsWith(PREFIX) || /^navlog-builder-v\d+$/.test(key))
      ).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const key = url.origin + url.pathname;
  if (!FILES.includes(key)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (req.mode !== "navigate") {
      const hit = await cache.match(key);
      if (hit) return hit;
    }
    try {
      const response = await fetch(req);
      if (response.ok) await cache.put(key, response.clone());
      if (response.ok || response.status < 500) return response;
      return (await cache.match(key)) || response;
    } catch (error) {
      const hit = await cache.match(key) || (req.mode === "navigate" && await cache.match(INDEX));
      if (hit) return hit;
      throw error;
    }
  }));
});
