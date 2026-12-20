/* FitApp service worker: оболочка ставится как приложение (PWA),
   статика переживает плохой интернет. API всегда идёт в сеть — данные не кэшируем. */
const STATIC_CACHE = "fitapp-static-v1";
const NAV_CACHE = "fitapp-nav-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(NAV_CACHE).then((cache) => cache.add("/")).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== STATIC_CACHE && k !== NAV_CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API и служебные маршруты — только сеть, иначе stale-данные и сломанные мутации.
  if (url.pathname.startsWith("/api") || url.pathname.startsWith("/_next/webpack")) {
    return;
  }

  // Статика Next.js, картинки, иконки, арт — cache-first.
  if (
    url.pathname.startsWith("/_next/static") ||
    url.pathname.startsWith("/images") ||
    url.pathname.startsWith("/art") ||
    url.pathname.startsWith("/icons")
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) =>
        cache.match(request).then(
          (hit) =>
            hit ??
            fetch(request).then((res) => {
              if (res.ok) cache.put(request, res.clone());
              return res;
            }),
        ),
      ),
    );
    return;
  }

  // Навигации — network-first с фолбэком на кэшированную оболочку.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(NAV_CACHE).then((cache) => cache.put("/", copy));
          return res;
        })
        .catch(() => caches.match("/")),
    );
  }
});
