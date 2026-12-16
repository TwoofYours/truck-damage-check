// Texterkennung mit PaddleOCR PP-OCRv5 (Erkennung: mobile det, Lesen: latin mobile rec) über onnxruntime-web.
// Läuft im Browser (Web Worker) und zum Testen in Node. Eingabe: RGB-Bild {data: Uint8Array (RGB), width, height}.
(function (root) {
  const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

  // providers: z. B. ['webgpu', 'wasm'] (Grafikchip, sonst Prozessor) oder ['wasm'] (nur Prozessor)
  function OCR(ort, detModel, recModel, dict, providers) {
    this.ort = ort; this.dict = dict.concat([' ']);
    const ep = providers || ['wasm'];
    this.ready = Promise.all([
      ort.InferenceSession.create(detModel, { executionProviders: ep, logSeverityLevel: 3 }),
      ort.InferenceSession.create(recModel, { executionProviders: ep, logSeverityLevel: 3 })
    ]).then(([d, r]) => { this.det = d; this.rec = r; });
  }
  OCR.prototype.release = async function () { try { await this.det?.release(); } catch {} try { await this.rec?.release(); } catch {} };

  // Bild bilinear skalieren (RGB)
  function resize(img, w, h) {
    const out = new Uint8Array(w * h * 3), sx = img.width / w, sy = img.height / h, W = img.width, src = img.data;
    for (let y = 0; y < h; y++) {
      const fy = Math.min(img.height - 1, (y + 0.5) * sy - 0.5), y0 = Math.max(0, Math.floor(fy)), y1 = Math.min(img.height - 1, y0 + 1), dy = Math.max(0, fy - y0);
      for (let x = 0; x < w; x++) {
        const fx = Math.min(W - 1, (x + 0.5) * sx - 0.5), x0 = Math.max(0, Math.floor(fx)), x1 = Math.min(W - 1, x0 + 1), dx = Math.max(0, fx - x0);
        for (let c = 0; c < 3; c++) {
          const a = src[(y0 * W + x0) * 3 + c], b = src[(y0 * W + x1) * 3 + c], d = src[(y1 * W + x0) * 3 + c], e = src[(y1 * W + x1) * 3 + c];
          out[(y * w + x) * 3 + c] = (a * (1 - dx) + b * dx) * (1 - dy) + (d * (1 - dx) + e * dx) * dy;
        }
      }
    }
    return { data: out, width: w, height: h };
  }
  function crop(img, x0, y0, x1, y1) {
    const w = x1 - x0, h = y1 - y0, out = new Uint8Array(w * h * 3);
    for (let y = 0; y < h; y++) out.set(img.data.subarray(((y0 + y) * img.width + x0) * 3, ((y0 + y) * img.width + x1) * 3), y * w * 3);
    return { data: out, width: w, height: h };
  }

  OCR.prototype.detect = async function (img, maxSide) {
    const s = Math.min(1, (maxSide || 1280) / Math.max(img.width, img.height));
    const w = Math.max(32, Math.round(img.width * s / 32) * 32), h = Math.max(32, Math.round(img.height * s / 32) * 32);
    const r = resize(img, w, h), n = w * h, t = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const ch = 2 - c; // BGR
      t[c * n + i] = (r.data[i * 3 + ch] / 255 - MEAN[c]) / STD[c]; }
    const out = await this.det.run({ [this.det.inputNames[0]]: new this.ort.Tensor('float32', t, [1, 3, h, w]) });
    const prob = out[this.det.outputNames[0]].data;
    // Schwellwert + zusammenhängende Bereiche (4er-Nachbarschaft), je Bereich ein gedrehtes Rechteck
    const lab = new Uint8Array(n), boxes = [], stack = new Int32Array(n), pix = new Int32Array(n);
    const fx = img.width / w, fy = img.height / h;
    for (let i = 0; i < n; i++) {
      if (lab[i] || prob[i] <= 0.3) continue;
      let sp = 0, cnt = 0, sum = 0, mx = 0, my = 0; stack[sp++] = i; lab[i] = 1;
      while (sp) {
        const p = stack[--sp], px = p % w, py = (p - px) / w; pix[cnt++] = p; sum += prob[p]; mx += px; my += py;
        if (px > 0 && !lab[p - 1] && prob[p - 1] > 0.3) { lab[p - 1] = 1; stack[sp++] = p - 1; }
        if (px < w - 1 && !lab[p + 1] && prob[p + 1] > 0.3) { lab[p + 1] = 1; stack[sp++] = p + 1; }
        if (py > 0 && !lab[p - w] && prob[p - w] > 0.3) { lab[p - w] = 1; stack[sp++] = p - w; }
        if (py < h - 1 && !lab[p + w] && prob[p + w] > 0.3) { lab[p + w] = 1; stack[sp++] = p + w; }
      }
      if (cnt < 12 || sum / cnt < 0.6) continue;
      mx /= cnt; my /= cnt;
      let sxx = 0, syy = 0, sxy = 0;
      for (let k = 0; k < cnt; k++) { const p = pix[k], dx = (p % w) - mx, dy = ((p - (p % w)) / w) - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
      let a = 0.5 * Math.atan2(2 * sxy, sxx - syy);
      if (Math.abs(a) > Math.PI / 4) a = 0; // nur Zeilen bis ±45° drehen
      const ca = Math.cos(a), sa = Math.sin(a);
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let k = 0; k < cnt; k++) { const p = pix[k], dx = (p % w) - mx, dy = ((p - (p % w)) / w) - my, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
        if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      const L = u1 - u0 + 1, T = v1 - v0 + 1;
      if (Math.min(L, T) < 3) continue;
      const d = (L * T * 1.5) / (2 * (L + T));
      const cx = (mx + ca * (u0 + u1) / 2 - sa * (v0 + v1) / 2 + 0.5) * fx, cy = (my + sa * (u0 + u1) / 2 + ca * (v0 + v1) / 2 + 0.5) * fy;
      const len = (L + 2 * d) * fx, hgt = (T + 2 * d) * fy;
      const ex = Math.abs(ca) * len / 2 + Math.abs(sa) * hgt / 2, ey = Math.abs(sa) * len / 2 + Math.abs(ca) * hgt / 2;
      boxes.push({ cx, cy, a, len, hgt, score: sum / cnt,
        bbox: [Math.max(0, cx - ex), Math.max(0, cy - ey), Math.min(img.width, cx + ex), Math.min(img.height, cy + ey)] });
    }
    return boxes;
  };

  // Gedrehtes Rechteck aus dem Bild ausschneiden und auf Höhe 48 bringen
  function sampleRect(img, b, H) {
    const w = Math.max(16, Math.min(3200, Math.round(b.len * H / b.hgt))), out = new Uint8Array(w * H * 3);
    const ca = Math.cos(b.a), sa = Math.sin(b.a), W = img.width, Hh = img.height, src = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const u = ((x + 0.5) / w - 0.5) * b.len, v = ((y + 0.5) / H - 0.5) * b.hgt;
      const fx = Math.min(W - 1.001, Math.max(0, b.cx + u * ca - v * sa - 0.5)), fy = Math.min(Hh - 1.001, Math.max(0, b.cy + u * sa + v * ca - 0.5));
      const x0 = fx | 0, y0 = fy | 0, dx = fx - x0, dy = fy - y0, i00 = (y0 * W + x0) * 3, i01 = i00 + 3, i10 = i00 + W * 3, i11 = i10 + 3;
      for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = (src[i00 + c] * (1 - dx) + src[i01 + c] * dx) * (1 - dy) + (src[i10 + c] * (1 - dx) + src[i11 + c] * dx) * dy;
    }
    return { data: out, width: w, height: H };
  }

  OCR.prototype.read = async function (r) {
    const H = 48, w = r.width, n = w * H, t = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) t[c * n + i] = (r.data[i * 3 + (2 - c)] / 255 - 0.5) / 0.5;
    const out = await this.rec.run({ [this.rec.inputNames[0]]: new this.ort.Tensor('float32', t, [1, 3, H, w]) });
    const o = out[this.rec.outputNames[0]], [, T, C] = o.dims, p = o.data;
    let s = '', last = 0, conf = 0, k = 0;
    for (let i = 0; i < T; i++) {
      let best = 0, bv = -1; for (let j = 0; j < C; j++) { const v = p[i * C + j]; if (v > bv) { bv = v; best = j; } }
      if (best && best !== last) { s += this.dict[best - 1] || ''; conf += bv; k++; }
      last = best;
    }
    return { text: s.trim(), score: k ? conf / k : 0 };
  };

  // Ganzes Bild: Textzeilen finden, lesen, sortieren. bbox in 0..1000 wie bei Mirage.
  OCR.prototype.recognize = async function (img, opt) {
    opt = opt || {}; await this.ready;
    const boxes = await this.detect(img, opt.maxSide || 1280), res = [];
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]; if (b.len < 4 || b.hgt < 4) continue;
      const r = await this.read(sampleRect(img, b, 48));
      opt.onStep && opt.onStep(i + 1, boxes.length);
      const [x0, y0, x1, y1] = b.bbox;
      if (r.text && r.score > 0.5) res.push({ string: r.text, score: +r.score.toFixed(3),
        bbox: [Math.round(x0 / img.width * 1000), Math.round(y0 / img.height * 1000), Math.round(x1 / img.width * 1000), Math.round(y1 / img.height * 1000)] });
    }
    return res;
  };

  root.PaddleOCR = OCR;
  if (typeof module === 'object' && module.exports) module.exports = OCR;
})(typeof self !== 'undefined' ? self : globalThis);
