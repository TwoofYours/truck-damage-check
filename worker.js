// Mirage-Worker: lädt die Cactus-Engine (WebAssembly) und das Mirage-Modell
// und rechnet komplett lokal im Browser. Nachrichten:
//   {id, cmd:'init'}                              -> {id, ok, ms}
//   {id, cmd:'describe', rgb, width, height, options, language, keywords} -> {id, ok, result, ms}
let M = null, buf = 0, cap = 8 << 20;
const base = new URL('./engine/', self.location.href).href;

async function getBytes(name, label) {
  const res = await fetch(base + name);
  if (!res.ok) throw new Error(name + ' konnte nicht geladen werden (' + res.status + ')');
  const total = +res.headers.get('content-length') || 0;
  if (!res.body || !res.body.getReader) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader(), parts = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    postMessage({ progress: { label, got, total } });
  }
  const out = new Uint8Array(got); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

async function getText(name, label) { return new TextDecoder().decode(await getBytes(name, label)); }
function b64(t) {
  const n = t.length, out = new Uint8Array(Math.floor(n * 3 / 4) - (t.endsWith('==') ? 2 : t.endsWith('=') ? 1 : 0));
  const step = 1 << 20; let o = 0;
  for (let i = 0; i < n; i += step) { const bin = atob(t.slice(i, i + step)); for (let j = 0; j < bin.length; j++) out[o++] = bin.charCodeAt(j); }
  return out;
}
function str(s) {
  if (s == null) return 0;
  const b = new TextEncoder().encode(s + '\0');
  const p = M._malloc(b.length); M.HEAPU8.set(b, p); return p;
}
function read(p) {
  let e = p; while (M.HEAPU8[e]) e++;
  return new TextDecoder().decode(M.HEAPU8.subarray(p, e));
}

async function init() {
  if (M) return;
  const t = performance.now();
  importScripts(base + 'cactus.js');
  const wasm = await getBytes('cactus.wasm', 'Engine');
  M = await self.createCactus({ wasmBinary: wasm, locateFile: p => base + p, print() {}, printErr() {} });
  let w;
  try { w = await getBytes('mirage.cact', 'Mirage-Modell'); }
  catch { w = b64(await getText('mirage.b64.txt', 'Mirage-Modell')); }
  const p = M._malloc(w.length); M.HEAPU8.set(w, p);
  if (M._cactus_load(p, BigInt(w.length)) < 0) throw new Error(read(M._cactus_last_error()));
  if (!(M._cactus_models() & 4)) throw new Error('Kein Mirage-Bildmodell geladen');
  buf = M._malloc(cap);
  return Math.round(performance.now() - t);
}

function describe({ rgb, width, height, options, language, keywords }) {
  const ip = M._malloc(rgb.length); M.HEAPU8.set(rgb, ip);
  const o = str(JSON.stringify(options || {})), l = str(language), k = str(keywords);
  try {
    const code = M._cactus_describe(ip, width, height, o, l, k, buf, cap);
    if (code < 0) throw new Error(read(M._cactus_last_error()));
    return JSON.parse(read(buf));
  } finally { [ip, o, l, k].forEach(x => x && M._free(x)); }
}

onmessage = async e => {
  const { id, cmd } = e.data;
  try {
    if (cmd === 'init') { const ms = await init(); postMessage({ id, ok: true, ms }); return; }
    if (cmd === 'describe') {
      await init();
      const t = performance.now();
      const result = describe(e.data);
      postMessage({ id, ok: true, result, ms: Math.round(performance.now() - t) });
    }
  } catch (err) { postMessage({ id, ok: false, error: String(err && err.message || err) }); }
};
