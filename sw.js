// Offline-Cache: legt App, Engine und Modell beim ersten Aufruf auf dem Gerät ab.
const C = 'truck-damage-check-v1';
const FILES = ['./', 'index.html', 'worker.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'engine/cactus.js', 'engine/cactus.wasm', 'engine/mirage.cact'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
});
