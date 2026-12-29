// Service Worker for Paperlamp
// Bump CACHE_NAME whenever any app-shell asset changes so old caches are removed.
const CACHE_NAME = "dft-shell-v70";

const APP_SHELL_CORE = [
  "/",
  "/index.html",
  "/style.css",
  "/core.js",
  "/exam-packs.js",
  "/storage.js",
  "/syllabus.js",
  "/app.js",
  "/manifest.webmanifest",
];

const STATIC_ASSETS = [
  "/favicon.svg",
  "/fonts/geist-latin.woff2",
  "/fonts/geist-mono-latin.woff2",
  "/icons/icon.svg",
  "/icons/icon-maskable.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/favicon-32.png",
];

const APP_SHELL_ASSETS = APP_SHELL_CORE.concat(STATIC_ASSETS);

// On a weak connection the page opens from the saved copy after this long.
const NETWORK_WAIT_MS = 3000;
// Once the page itself came from the saved copy, its files do too, so old and new never mix.
const SAVED_COPY_MS = 10000;
let useSavedCopyUntil = 0;

function openFromNetworkOrSavedCopy(networkFetch) {
  return new Promise(function (resolve, reject) {
    const timer = setTimeout(function () {
      caches.match("/index.html").then(function (cached) {
        if (cached) {
          useSavedCopyUntil = Date.now() + SAVED_COPY_MS;
          resolve(cached);
        }
      }, function () {});
    }, NETWORK_WAIT_MS);
    networkFetch.then(resolve, reject).finally(function () {
      clearTimeout(timer);
    });
  });
}

function isCoreShellPath(pathname) {
  return APP_SHELL_CORE.indexOf(pathname) !== -1;
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      // Bypass browser HTTP cache during install so precached shell files match this deploy.
      const requests = APP_SHELL_ASSETS.map(function (assetUrl) {
        return new Request(assetUrl, { cache: "reload" });
      });
      return cache.addAll(requests);
    })
  );
  // Activate immediately so updated app-shell files take effect right away.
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
              return name !== CACHE_NAME && name.indexOf("dft-shell-") === 0;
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

  const isNavigation =
    request.mode === "navigate" ||
    (request.headers.get("accept") || "").indexOf("text/html") !== -1;

  // Network-first with cache fallback for HTML and all core app-shell files so
  // index.html, style.css, core.js, storage.js, app.js, and manifest never drift out of sync.
  if (isNavigation || isCoreShellPath(requestUrl.pathname)) {
    const cacheKey = isNavigation ? "/index.html" : requestUrl.pathname;
    if (!isNavigation && Date.now() < useSavedCopyUntil) {
      event.respondWith(
        caches.match(cacheKey).then(function (cached) {
          return cached || fetch(request);
        })
      );
      return;
    }
    const networkFetch = isNavigation
      ? fetch(request)
      : fetch(new Request(requestUrl.pathname + requestUrl.search, { cache: "no-cache" }));

    event.respondWith(
      (isNavigation ? openFromNetworkOrSavedCopy(networkFetch) : networkFetch)
        .then(function (networkResponse) {
          if (networkResponse && networkResponse.ok && networkResponse.type === "basic") {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              return cache.put(cacheKey, copy).catch(function () {});
            }).catch(function () {});
          }
          return networkResponse;
        })
        .catch(function () {
          return caches.match(cacheKey).then(function (cached) {
            if (cached) {
              return cached;
            }
            if (isNavigation) {
              return caches.match("/");
            }
            return caches.match(request);
          });
        })
    );
    return;
  }

  // Cache-first for self-hosted fonts and icons.
  event.respondWith(
    caches.match(requestUrl.pathname).then(function (cachedResponse) {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request).then(function (networkResponse) {
        if (networkResponse && networkResponse.ok && networkResponse.type === "basic") {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            return cache.put(requestUrl.pathname, copy).catch(function () {});
          }).catch(function () {});
        }
        return networkResponse;
      });
    })
  );
});

// Tapping a reminder opens the app, or brings its open tab to the front.
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (windows) {
      return windows.length > 0 ? windows[0].focus() : self.clients.openWindow("/");
    })
  );
});
