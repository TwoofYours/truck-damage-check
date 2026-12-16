// Texterkennung für Kennzeichen: PaddleOCR PP-OCRv5 (ONNX) mit onnxruntime-web, komplett lokal.
// Rechnet auf dem Grafikchip des Geräts (WebGPU), wenn vorhanden, sonst auf dem Prozessor (WebAssembly).
import './ocr/ocr-core.js?v=2';
const base = new URL('./', import.meta.url).href;
let ocr = null, backend = null, bytes = null;
async function gpuVorhanden() { try { return !!(self.navigator && navigator.gpu && await navigator.gpu.requestAdapter()); } catch { return false; } }
async function ladeOrt(gpu) {
  const ort = gpu ? await import('./ocr/ort.webgpu.min.mjs?v=2') : await import('./ocr/ort.wasm.min.mjs?v=2');
  ort.env.wasm.wasmPaths = base + 'ocr/'; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error'; return ort;
}
async function getBytes(name, label) {
  const res = await fetch(base + name); if (!res.ok) throw new Error(name + ' konnte nicht geladen werden (' + res.status + ')');
  const total = +res.headers.get('content-length') || 0;
  if (!res.body || !res.body.getReader) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; postMessage({ progress: { label, got, total } }); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
// Nur ein Start gleichzeitig, auch wenn mehrere Aufträge auf einmal kommen
let initP = null;
function init() { return initP || (initP = starte().catch(e => { initP = null; throw e; })); }
async function starte() {
  if (ocr) return ocr.ready;
  if (!bytes) bytes = { dict: await (await fetch(base + 'ocr/models/dict.json')).json(), det: await getBytes('ocr/models/det.onnx', 'det'), rec: await getBytes('ocr/models/rec.onnx', 'rec') };
  if (backend !== 'wasm' && await gpuVorhanden()) {
    try { const o = new self.PaddleOCR(await ladeOrt(true), bytes.det, bytes.rec, bytes.dict, ['webgpu']); await o.ready; ocr = o; backend = 'webgpu'; return; }
    catch (e) { /* Grafikchip nicht nutzbar: weiter mit dem Prozessor */ }
  }
  backend = 'wasm'; ocr = new self.PaddleOCR(await ladeOrt(false), bytes.det, bytes.rec, bytes.dict, ['wasm']); return ocr.ready;
}
async function aufProzessor() { try { await ocr.release(); } catch {} ocr = null; initP = null; backend = 'wasm'; await init(); }
onmessage = async e => {
  const { id, cmd } = e.data;
  try {
    if (cmd === 'init') { if (e.data.rechenweg === 'cpu' && !ocr) backend = 'wasm'; await init(); postMessage({ id, ok: true, backend }); return; }
    if (cmd === 'ocr') { await init(); const t = performance.now();
      const img = { data: e.data.rgb, width: e.data.width, height: e.data.height };
      let lines;
      try { lines = await ocr.recognize(img, { maxSide: 1536 }); }
      catch (err) { if (backend !== 'webgpu') throw err; await aufProzessor(); lines = await ocr.recognize(img, { maxSide: 1536 }); }
      postMessage({ id, ok: true, lines, ms: Math.round(performance.now() - t), backend }); }
  } catch (err) { postMessage({ id, ok: false, error: String(err && err.message || err) }); }
};
