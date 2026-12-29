/* Acier — Service Worker v2
   - shell (app.js, css, json…) : network-first + repli cache (toujours à jour, offline OK)
   - données 3D (vendor/) : cache-first (immuables, lourdes) */
const CACHE = 'acier-v2';
const SHELL = [
  './', './index.html', './styles.css', './app.js',
  './data/exercises680.js', './acer-t3d.json',
  './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.indexOf('/vendor/') !== -1) {
    // données 3D : cache-first (jamais modifiées, grosses)
    e.respondWith(
      caches.match(e.request).then(cached => {
        if (cached) return cached;
        return fetch(e.request).then(res => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {});
          }
          return res;
        });
      })
    );
  } else {
    // shell : network-first + repli cache hors-ligne
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(e.request))
    );
  }
});
