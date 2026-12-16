// Offline-Speicher.
// App-Dateien: immer zuerst aus dem Netz (am Server vorbei an jedem Zwischenspeicher), ohne Netz aus dem Speicher.
// Engine und Modelle: eigener Speicher (die WebGPU-Engine wird nur auf Geräten mit Grafikchip beim ersten Gebrauch geladen und dann gespeichert), der bei App-Updates bleibt (nur DATEN erhöhen, wenn sie sich ändern).
const C = 'truck-damage-check-v59', D = 'truck-damage-check-daten-v1';
const APP = ['./', 'ocr/ocr-core.js', 'index.html', 'texte.js', 'i18n.js', 'lib-supabase.js', 'ocr-worker.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
const DATEN = ['ocr/ort.wasm.min.mjs', 'ocr/ort-wasm-simd-threaded.mjs', 'ocr/ort-wasm-simd-threaded.wasm', 'ocr/models/det.onnx', 'ocr/models/rec.onnx', 'ocr/models/dict.json'];
const istDaten = p => p.includes('/ocr/') && !p.endsWith('/ocr-core.js');
self.addEventListener('install', e => e.waitUntil((async () => {
  const a = await caches.open(C); await a.addAll(APP.map(u => new Request(u, {cache: 'no-cache'})));
  const d = await caches.open(D); for (const u of DATEN) if (!(await d.match(u))) await d.add(u);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.open(D).then(d => d.delete('ocr/ocr-core.js', {ignoreSearch: true})).then(() => caches.keys()).then(ks => Promise.all(ks.filter(k => k !== C && k !== D).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (istDaten(u.pathname)) { e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request).then(n => { if (n.ok && n.status === 200) { const k = n.clone(); caches.open(D).then(c => c.put(u.origin + u.pathname, k)); } return n; }))); return; }
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true})));
});
