// Service worker: guarda la interfaz para abrirla sin conexión.
// Interfaz: cache primero. API pública (GET): red primero con respaldo en cache.
// El progreso y el panel admin nunca se sirven desde cache.
const VERSION = 'platinum-v2';
const SHELL = [
  './', 'index.html', 'trophy.html', 'login.html', 'admin.html',
  'css/styles.css', 'js/common.js', 'js/app.js', 'js/trophy.js', 'js/auth.js', 'js/admin.js',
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

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.pathname.includes('/api/')) {
    if (!PUBLIC_API.test(url.pathname)) return;
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req)),
    );
    return;
  }

  // Fuentes de Google y archivos propios
  e.respondWith(
    caches.match(req, { ignoreSearch: url.origin === location.origin }).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok || res.type === 'opaque') {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
      return cached || network;
    }),
  );
});
