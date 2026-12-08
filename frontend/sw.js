// Service worker: la app funciona sin conexión con la última versión vista.
// Red primero (así cada despliegue se ve al instante) y la cache solo como respaldo offline.
// El progreso, la sesión y el panel admin nunca se sirven desde cache.
const VERSION = 'platinum-v3';
const SHELL = [
  './', 'index.html', 'trophy.html', 'login.html',
  'css/styles.css?v=3', 'js/common.js?v=3', 'js/app.js?v=3', 'js/trophy.js?v=3', 'js/auth.js?v=3',
  'manifest.webmanifest', 'assets/icon-192.png', 'assets/icon-512.png',
];
const PUBLIC_API = /\/api\/(trophies(\/\d+(\/comments)?)?|categories|roadmap|uploads\/[\w.-]+)$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function networkFirst(req, fallback) {
  return fetch(req)
    .then((res) => {
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
      }
      return res;
    })
    .catch(() => caches.match(req).then((hit) => hit || (fallback ? caches.match(fallback) : undefined)));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.pathname.includes('/api/')) {
    if (PUBLIC_API.test(url.pathname)) e.respondWith(networkFirst(req));
    return;
  }
  if (url.origin !== location.origin && !url.hostname.endsWith('gstatic.com') && !url.hostname.endsWith('googleapis.com')) return;
  e.respondWith(networkFirst(req, req.mode === 'navigate' ? 'index.html' : null));
});
