const CACHE = "aurora-shell-" + "AURORA_BUILD_VERSION";
const PRECACHE = /* AURORA_PRECACHE */ [];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PRECACHE)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("aurora-shell-") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin || (url.pathname.startsWith("/api/") || url.pathname.startsWith("/__asl/"))) return;
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).catch(async () => (await caches.open(CACHE)).match("/")).then(response => response || new Response("Reconnect once to prepare Aurora Access for offline use.", { status: 503 })));
    return;
  }
  // Only static code and OCR engines; never user uploads, cloud records or API responses.
  if (PRECACHE.includes(url.pathname) || url.pathname.startsWith("/assets/") || url.pathname.startsWith("/ocr/")) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const stored = await caches.match(event.request);
      if (stored) return stored;
      const response = await fetch(event.request);
      if (response.ok && response.type === "basic") await cache.put(event.request, response.clone());
      return response;
    }));
  }
});
