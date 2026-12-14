// Offline-Speicher.
// App-Dateien: immer zuerst aus dem Netz (am Server vorbei an jedem Zwischenspeicher), ohne Netz aus dem Speicher.
// Engine und Modelle: eigener Speicher, der bei App-Updates bleibt (nur DATEN erhöhen, wenn sie sich ändern).
const C = 'truck-damage-check-v26', D = 'truck-damage-check-daten-v1';
const APP = ['./', 'index.html', 'lib-supabase.js', 'worker.js', 'ocr-worker.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
const DATEN = ['engine/cactus.js', 'engine/cactus.wasm', 'engine/mirage.cact', 'ocr/ocr-core.js', 'ocr/ort.wasm.min.mjs', 'ocr/ort-wasm-simd-threaded.mjs', 'ocr/ort-wasm-simd-threaded.wasm', 'ocr/models/det.onnx', 'ocr/models/rec.onnx', 'ocr/models/dict.json'];
const istDaten = p => p.includes('/engine/') || p.includes('/ocr/');
self.addEventListener('install', e => e.waitUntil((async () => {
  const a = await caches.open(C); await a.addAll(APP.map(u => new Request(u, {cache: 'no-cache'})));
  const d = await caches.open(D); for (const u of DATEN) if (!(await d.match(u))) await d.add(u);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== D).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (istDaten(u.pathname)) { e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request))); return; }
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true})));
});
