/* Guarda la app (no los datos) para poder abrirla sin conexión.
   Primero intenta la red, así las mejoras llegan solas; si no hay red, usa la copia. */
const CACHE = 'constantes-v1';
const SHELL = ['./', 'index.html', 'app.js', 'store.js', 'config.js', 'redirect.html', 'manifest.webmanifest',
  'vendor/msal-browser.min.js', 'vendor/msal-redirect-bridge.min.js', 'vendor/xlsx.mini.min.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; /* OneDrive y Microsoft: siempre red */
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
