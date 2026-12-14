// Offline-Speicher. App-Dateien: zuerst Netz (Updates kommen sofort an), ohne Netz aus dem Speicher.
// Engine und Modell: aus dem Speicher (groß, ändern sich selten).
const C = 'truck-damage-check-v3';
const FILES = ['./', 'index.html', 'worker.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'engine/cactus.js', 'engine/cactus.wasm', 'engine/mirage.cact'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.includes('/engine/')) { e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request))); return; }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true})));
});
