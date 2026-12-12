const CACHE_NAME = "markdown-editor-v4";
const ASSETS_TO_CACHE = [
  // Not "/index.html": the host redirects it to "/", and a cached redirect can't answer a
  // navigation.
  "/",
  "/favicon.ico",
  "/site.webmanifest",
  "/analytics.js",
  "/apple-touch-icon.png"
];

// Only plain same-origin 200s. A redirected response (such as /index.html -> /) must never be
// cached: browsers refuse to use one to answer a navigation, which would break offline loads.
function isCacheable(response) {
  return response && response.status === 200 && response.type === "basic" && !response.redirected;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        ASSETS_TO_CACHE.map((asset) => {
          return cache.add(asset).catch((err) => {
            console.warn(`Failed to cache PWA asset: ${asset}`, err);
          });
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Let the browser handle non-GET requests or different origins
  if (request.method !== "GET" || !request.url.startsWith(self.location.origin)) {
    return;
  }

  const url = new URL(request.url);
  const isHashedAsset = url.pathname.startsWith("/_next/static/");

  if (isHashedAsset) {
    // Hashed build assets never change contents for a given URL, so serving
    // from cache first (falling back to network) is always safe.
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(request).then((response) => {
          if (isCacheable(response)) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache));
          }
          return response;
        });
      })
    );
    return;
  }

  // Everything else (navigations, manifest, favicon) is network-first so a
  // new deploy is picked up on the very next load instead of being masked by
  // a stale cached copy; cache is only used as an offline fallback.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (isCacheable(response)) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache));
        }
        return response;
      })
      .catch(() => {
        return caches.match(request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (request.mode === "navigate") {
            return caches.match("/");
          }
        });
      })
  );
});
