// Service Worker for Daily Focus Tracker
// Bump CACHE_NAME whenever any precached asset changes so old caches are cleaned up.
const CACHE_NAME = "dft-shell-v7";

const APP_SHELL_ASSETS = [
  "/",
  "/index.html",
  "/style.css",
  "/core.js",
  "/storage.js",
  "/app.js",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/fonts/geist-latin.woff2",
  "/fonts/geist-mono-latin.woff2",
  "/icons/icon.svg",
  "/icons/icon-maskable.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/favicon-32.png",
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL_ASSETS);
    })
  );
  // Activate immediately so updated offline assets take effect without extra reloads.
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (cacheNames) {
        return Promise.all(
          cacheNames
            .filter(function (name) {
              return name !== CACHE_NAME;
            })
            .map(function (oldName) {
              return caches.delete(oldName);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;

  // Only handle same-origin GET requests.
  if (request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  // Network-first for HTML navigation requests so deploys arrive quickly,
  // falling back to the cached shell when offline.
  if (
    request.mode === "navigate" ||
    (request.headers.get("accept") || "").indexOf("text/html") !== -1
  ) {
    event.respondWith(
      fetch(request)
        .then(function (networkResponse) {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put("/index.html", copy);
            });
          }
          return networkResponse;
        })
        .catch(function () {
          return caches.match("/index.html").then(function (cached) {
            return cached || caches.match("/");
          });
        })
    );
    return;
  }

  // Cache-first for static assets (CSS, JS, fonts, icons, manifest).
  event.respondWith(
    caches.match(request).then(function (cachedResponse) {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request).then(function (networkResponse) {
        if (networkResponse && networkResponse.ok && networkResponse.type === "basic") {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return networkResponse;
      });
    })
  );
});
