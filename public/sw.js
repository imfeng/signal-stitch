const cacheName = "signal-stitch-shell-v1";
const files = [
  "./",
  "index.html",
  "style.css",
  "codec.js",
  "handoff.js",
  "store.js",
  "app.js",
  "samples/gate.wav",
  "samples/damaged.wav",
];
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(files);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("signal-stitch-shell-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  if (
    event.request.method === "GET" &&
    new URL(event.request.url).origin === self.location.origin
  )
    event.respondWith(
      caches
        .open(cacheName)
        .then(
          async (cache) =>
            (await cache.match(event.request, { ignoreSearch: true })) ||
            fetch(event.request),
        ),
    );
});
