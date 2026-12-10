// Service worker — makes the site installable and readable offline.
// Strategy:
//   • Pages (navigations): network first, fall back to the cached app shell when offline.
//   • /assets/* (hashed JS/CSS) and images: cache first (file names change on every build).
//   • Public GET /api/* content: network first, fall back to the last cached copy.
//   • /api/admin, POST requests and other sites: never cached.
const VERSION = '__BUILD_ID__'; // stamped on every build (vite.config.ts), so each deploy installs a fresh worker
const SHELL = `shell-${VERSION}`;
const STATIC = `static-${VERSION}`;
const DATA = `data-${VERSION}`;
const PRECACHE = ['/', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL, STATIC, DATA].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Clone synchronously: the original body is handed to the page right away.
const putIfOk = (cacheName, req, res) => {
  if (res && res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(cacheName).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/admin') || url.pathname.startsWith('/admin')) return; // dashboard: always live

  // Pages
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => putIfOk(SHELL, '/', res))
        .catch(() => caches.match('/', { cacheName: SHELL })),
    );
    return;
  }

  // Public content API
  if (url.pathname.startsWith('/api/')) {
    e.respondWith(fetch(req).then((res) => putIfOk(DATA, req, res)).catch(() => caches.match(req, { cacheName: DATA })));
    return;
  }

  // Hashed assets, icons and images
  if (url.pathname.startsWith('/assets/') || /\.(png|jpe?g|webp|svg|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => putIfOk(STATIC, req, res))));
  }
});
