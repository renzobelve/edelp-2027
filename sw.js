// Service worker de Mi Club (cubre la portada y todas las carpetas de clubes).
// Con conexión: siempre trae la última versión de la red, sin pasar por el caché del navegador.
// Sin conexión: muestra la última versión guardada.
const CACHE = 'mi-club';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  e.respondWith((async () => {
    try {
      const res = await fetch(new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }));
      if (res.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(req.url, res.clone());
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req.url);
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const home = await caches.match(new URL('./', self.location).href)
          || await caches.match(new URL('index.html', self.location).href);
        if (home) return home;
      }
      return Response.error();
    }
  })());
});
