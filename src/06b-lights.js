/* ================================================================== Lamp light on canvases
 * The light of the lamps and TVs on the plan (where it falls: lightGeo) is drawn on a few canvases – one under the plan
 * (.glows), one far across the card (.olights) and one in the glass of each room the light of a lamp next door falls into.
 * Each lamp's light is drawn once, on a small canvas of its own that is not on the page, when it is first on or gets a new
 * colour; the layer's canvas puts the lit lamps together and fades them in and out.
 * (Up to 0.29 every lamp's light was an element with a CSS mask made of an SVG with blur filters, up to five times the
 * card's size: the browser rendered them again and again, and with many lamps a tablet's or phone's web view ran out of
 * memory and the app started over.) */
const LC_RES = 420, LC_FAR_RES = 480, LC_SOFT = 1, LC_TV = '120,160,255';
let LC_TMP = null;
const LC_MASKS = new Map();
function lcScratch(w, h) {
  const c = LC_TMP || (LC_TMP = document.createElement('canvas'));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'source-over';
  x.clearRect(0, 0, w, h);
  return [c, x];
}
/* a gaussian-like blur of the alpha (three box blurs, the edges continue) – white shapes stay white
 * inner: only the inner half of the blur, stretched – the light is gone right at the shape's edge, its corners round */
function lcBlur(x, w, h, sigma, inner = false) {
  // (a blur under a pixel and a half: the edges' own smoothing is enough)
  if (sigma < 1.5 && !inner) return;
  sigma = Math.max(1, sigma);
  const r = Math.round(sigma), img = x.getImageData(0, 0, w, h), d = img.data, n = w * h, k = 1 / (2 * r + 1);
  const a = new Float32Array(n), b = new Float32Array(n), col = new Float64Array(w);
  lcAlpha(d, a);
  // a box along each row (the edges continue)
  const rows = (src, dst) => {
    for (let o = 0, last = w - 1; o < n; o += w) {
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += src[o + (i < 0 ? 0 : i > last ? last : i)];
      for (let i = 0; i < w; i++) {
        dst[o + i] = sum * k;
        const ia = i + r + 1, ib = i - r;
        sum += src[o + (ia > last ? last : ia)] - src[o + (ib < 0 ? 0 : ib)];
      }
    }
  };
  // … and along each column, a row at a time (every column's sum at once: the pixels are read in the order they lie in
  // memory – the same sums as column by column, several times faster)
  const cols = (src, dst) => {
    const last = h - 1;
    col.fill(0);
    for (let i = -r; i <= r; i++) { const o = (i < 0 ? 0 : i > last ? last : i) * w; for (let x2 = 0; x2 < w; x2++) col[x2] += src[o + x2]; }
    for (let j = 0; j < h; j++) {
      const o = j * w, ia = j + r + 1, ib = j - r, oa = (ia > last ? last : ia) * w, ob = (ib < 0 ? 0 : ib) * w;
      for (let x2 = 0; x2 < w; x2++) { const v = col[x2]; dst[o + x2] = v * k; col[x2] = v + (src[oa + x2] - src[ob + x2]); }
    }
  };
  for (let p = 0; p < 3; p++) { rows(a, b); cols(b, a); }
  if (inner) for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, (a[i] / 255 - 0.5) / 0.47)); a[i] = 255 * t * t * (3 - 2 * t); }
  lcWhite(d, new Uint8ClampedArray(a));
  x.putImageData(img, 0, 0);
}
/* the alpha of the RGBA bytes d into A – four bytes at a time */
function lcAlpha(d, A) {
  if (!LC_LE) { for (let i = 0; i < A.length; i++) A[i] = d[i * 4 + 3]; return; }
  const D = new Uint32Array(d.buffer, d.byteOffset, A.length);
  for (let i = 0; i < A.length; i++) A[i] = D[i] >>> 24;
}
/* white pixels with the alpha A (0–255) into the RGBA bytes d – four bytes at a time */
const LC_LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
function lcWhite(d, A) {
  if (!LC_LE) { for (let i = 0; i < A.length; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = A[i]; } return; }
  const D = new Uint32Array(d.buffer, d.byteOffset, A.length);
  for (let i = 0; i < A.length; i++) D[i] = (A[i] << 24 | 0xffffff) >>> 0;
}
const lcPath = (x, list) => { x.beginPath(); for (const P of list) { P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); } };

/* The shapes of g (lightGeo) over the plan box B = [x1, y1, x2, y2], k pixels a plan unit: the alpha, one byte a pixel */
function lcShapes(g, B, k, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const cx = c.getContext('2d', { willReadFrequently: true });
  // shapes filled white on the scratch canvas, blurred – a wide blur on fewer pixels: f times smaller, stretched back
  // (the same softness for a fraction of the work) · returns [canvas, its width, its height, f]
  const soft = (shapes, sigma, inner = false) => {
    const f = Math.max(1, Math.floor((sigma * k) / 2.5)), sw = Math.max(2, Math.ceil(w / f)), sh = Math.max(2, Math.ceil(h / f));
    const [t, tx] = lcScratch(sw, sh);
    tx.setTransform(k / f, 0, 0, k / f, (-B[0] * k) / f, (-B[1] * k) / f);
    tx.fillStyle = '#fff';
    for (const P of shapes) { lcPath(tx, [P]); tx.fill(); }
    tx.setTransform(1, 0, 0, 1, 0, 0);
    lcBlur(tx, sw, sh, (sigma * k) / f, inner);
    return [t, sw, sh, f];
  };
  // the soft masks of the rooms the light is cut to: the same for every lamp of a room (and the far light of each one
  // covers the whole card) – made once while the lamps are drawn (LC_MASKS, forgotten right after)
  const mask = (shapes, sigma) => {
    const key = `${JSON.stringify(shapes)}|${sigma}|${B.join(',')}|${k}|${w}x${h}`;
    let m = LC_MASKS.get(key);
    if (!m) {
      const [t, sw, sh, f] = soft(shapes, sigma, true);
      const cv = document.createElement('canvas');
      cv.width = sw; cv.height = sh;
      cv.getContext('2d', { willReadFrequently: true }).drawImage(t, 0, 0);
      m = [cv, sw, sh, f];
      if (!LC_MASKS.size) setTimeout(() => { for (const [c2] of LC_MASKS.values()) c2.width = c2.height = 0; LC_MASKS.clear(); });
      LC_MASKS.set(key, m);
    }
    return m;
  };
  // one layer of shapes, blurred, then put on c (clip: only inside these rooms · cut: not in these – both with an edge
  // as soft as the room's own light, inside the rooms: a hard cut showed square corners in the gaps around the tiles)
  const layer = (shapes, sigma, clip, cut, clipSigma, inner = false) => {
    if (!shapes.length) return;
    const [t, sw, sh, f] = soft(shapes, sigma, inner);
    const u = cut?.length || clip ? document.createElement('canvas') : null;
    let src = t, sx = sw, sy = sh, dx = sw * f, dy = sh * f;
    if (u) {
      u.width = w; u.height = h;
      const uc = u.getContext('2d');
      uc.drawImage(t, 0, 0, sw, sh, 0, 0, dx, dy);
      if (cut?.length) {
        // what falls on the other rooms is cut away – softly inside them, so the light still fills the wall's gap
        // around their glass tiles and has no square corners there
        const [m, mw, mh, mf] = mask(cut, clipSigma);
        uc.globalCompositeOperation = 'destination-out';
        uc.drawImage(m, 0, 0, mw, mh, 0, 0, mw * mf, mh * mf);
      }
      if (clip) {
        const [m, mw, mh, mf] = mask(clip, clipSigma);
        uc.globalCompositeOperation = 'destination-in';
        uc.drawImage(m, 0, 0, mw, mh, 0, 0, mw * mf, mh * mf);
      }
      src = u; sx = dx = w; sy = dy = h;
    }
    cx.drawImage(src, 0, 0, sx, sy, 0, 0, dx, dy);
    if (u) u.width = u.height = 0;
  };
  if (g.own) layer([g.own], g.sOwn, null, null, 0, true);
  layer(g.doors, g.sFan, g.next, null, g.sOwn);
  layer(g.outs, g.sFan, null, g.others, g.sOwn);
  const A = new Uint8Array(w * h);
  lcAlpha(cx.getImageData(0, 0, w, h).data, A);
  c.width = c.height = 0;
  return A;
}
/* The shapes stay known when the card is built again – another floor and back, the dashboard left and opened again, a new
 * size of the window: the same lamp in the same place is not blurred again. The most recently used, up to LC_CACHE_MAX
 * bytes (one byte a pixel) */
const LC_CACHE = new Map(), LC_CACHE_MAX = 16e6;
let lcCacheBytes = 0;
function lcShapesCached(g, B, k, w, h, sk) {
  const key = `${sk}|${k.toFixed(5)}|${JSON.stringify(g)}`;
  let A = LC_CACHE.get(key);
  if (A) { LC_CACHE.delete(key); LC_CACHE.set(key, A); return A; }
  A = lcShapes(g, B, k, w, h);
  LC_CACHE.set(key, A);
  lcCacheBytes += A.length;
  for (const [k2, v] of LC_CACHE) {
    if (lcCacheBytes <= LC_CACHE_MAX || v === A) break;
    LC_CACHE.delete(k2);
    lcCacheBytes -= v.length;
  }
  return A;
}
/* a round light: stops [[offset, alpha], …] in colour c (r,g,b) around the plan point P, radius R (plan units) */
const lcRound = (c, P, R, stops) => (x, w, h, k, B) => {
  const cx = (P[0] - B[0]) * k, cy = (P[1] - B[1]) * k, g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, R * k));
  for (const [o, a] of stops) g.addColorStop(o, `rgba(${c},${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
};
/* a light strip's light: the same stops as a round light, by the distance from the strip (a band with round ends) –
 * worked out a pixel at a time, once for each colour and size */
const lcStripOf = (e) => (e.strip ? { len: e.strip, angle: e.angle || 0 } : null);
const lcStrip = (c, P, R, stops, S) => (x, w, h, k, B) => {
  const a = (S.angle * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), hl = (S.len / 2) * k, r = Math.max(1, R * k);
  const cx = (P[0] - B[0]) * k, cy = (P[1] - B[1]) * k, [cr, cg, cb] = c.split(',').map(Number);
  // the alpha for a distance (a table: 256 steps from the strip to R)
  const T = new Float32Array(257);
  for (let i = 0; i <= 256; i++) {
    const f = i / 256;
    let j = 1;
    while (j < stops.length - 1 && stops[j][0] < f) j++;
    const [o0, a0] = stops[j - 1], [o1, a1] = stops[j];
    T[i] = f >= o1 ? a1 : a0 + ((a1 - a0) * (f - o0)) / Math.max(1e-6, o1 - o0);
  }
  const img = x.createImageData(w, h), d = img.data;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const dx = px + 0.5 - cx, dy = py + 0.5 - cy, along = dx * ux + dy * uy, side = -dx * uy + dy * ux;
      const o = Math.max(0, Math.abs(along) - hl), dist = Math.hypot(o, side) / r;
      if (dist >= 1) continue;
      const i = (py * w + px) * 4;
      d[i] = cr; d[i + 1] = cg; d[i + 2] = cb; d[i + 3] = 255 * T[Math.round(dist * 256)];
    }
  }
  // (the colour on a canvas of its own: put on x in one go, so the shapes' alpha under it stays – source-in)
  const t = document.createElement('canvas');
  t.width = w; t.height = h;
  t.getContext('2d').putImageData(img, 0, 0);
  x.drawImage(t, 0, 0);
  t.width = t.height = 0;
};
/* the far light: from the lamp to the card's farthest corner, fading all the way – and gone at every corner of the card
 * (like CSS radial-gradient(farthest-corner …), an ellipse) */
const lcFarPaint = (c, P) => (x, w, h, k, B) => {
  const ell = (cx, cy, stops) => {
    const rx = Math.SQRT2 * Math.max(cx, w - cx, 1), ry = Math.SQRT2 * Math.max(cy, h - cy, 1), sy = ry / rx;
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    for (const [o, col] of stops) g.addColorStop(o, col);
    x.save();
    x.translate(cx, cy);
    x.scale(1, sy);
    x.fillStyle = g;
    x.fillRect(-cx, -cy / sy, w, h / sy);
    x.restore();
  };
  ell((P[0] - B[0]) * k, (P[1] - B[1]) * k, [[0, 1], [0.16, 0.66], [0.42, 0.3], [0.72, 0.1], [1, 0]].map(([o, a]) => [o, `rgba(${c},${a})`]));
  x.globalCompositeOperation = 'destination-in';
  ell(w / 2, h / 2, [[0, 1], [0.52, 1], [0.78, 0.55], [0.92, 0.15], [1, 0]].map(([o, a]) => [o, `rgba(0,0,0,${a})`]));
};
/* the part of the plan a round light of radius R around P lights, within the box B */
const lcBox = (P, R, B) => [Math.max(B[0], P[0] - R), Math.max(B[1], P[1] - R), Math.min(B[2], P[0] + R), Math.min(B[3], P[1] + R)];
const lcEase = (p) => (p >= 1 ? 1 : 1 - Math.pow(1 - p, 2.2));

Object.assign(GlassFloorplanCard.prototype, {
  /* after _build: the layers' canvases, the lights in them (this._lcs, from _build) */
  _lcInit() {
    this._lcStop();
    this._lcFB = null;
    this._lcH = {};
    this._lcBorn = performance.now();
    const S = this._M.stage, kS = LC_RES / Math.max(S.w, S.h);
    for (const el of this.shadowRoot.querySelectorAll('canvas.lc[data-lh]')) this._lcH[el.dataset.lh] = { el, k: kS, dirty: true };
    this._olEl = this.$('.olights');
    for (const L of this._lcs || []) { L.a = 0; L.t = 0; L.img = null; L.key = ''; L.rgb = L.tv ? LC_TV : '255,255,255'; }
  },
  _lcStop() {
    cancelAnimationFrame(this._lcRaf);
    this._lcRaf = 0;
  },

  /* a lamp (or TV) on or off, its colour (r, g, b) and brightness (0–1): its lights fade to it */
  _lcSet(eid, on, rgb, o) {
    if (!this._lcs?.length || this._ev?.bare) return;
    const c = rgb ? rgb.join(',') : LC_TV;
    const now = performance.now();
    let go = false;
    for (const L of this._lcs) {
      if (L.e !== eid) continue;
      const H = this._lcH[L.host];
      // a new colour: drawn again (_lcImg)
      if (on && L.rgb !== (L.tv ? LC_TV : c)) { L.rgb = L.tv ? LC_TV : c; if (H) H.dirty = true; go = true; }
      const t = on ? o * L.kf : 0;
      if (Math.abs(t - L.t) < 0.002) continue;
      L.t = t;
      L.from = L.a;
      L.t0 = now;
      // (just built – a new card, a new floor: the light is there at once)
      if (this._reduced || now - this._lcBorn < 400) { L.a = t; L.t0 = 0; }
      if (H) H.dirty = true;
      go = true;
    }
    if (go) this._lcKick();
  },

  /* the host canvas's box in plan units and pixels a plan unit (the far light: the whole card, as it is laid out now) */
  _lcHostBox(L) {
    if (!L.far) return [L.hostB, this._lcH[L.host]?.k];
    const B = this._lcFarBox();
    return B ? [B, LC_FAR_RES / Math.max(B[2] - B[0], B[3] - B[1])] : [null, 0];
  },

  /* the lamp's light on its own small canvas, in the host's pixels: { c, x, y } – drawn again for a new colour or size */
  _lcImg(L) {
    const H = this._lcH[L.host];
    if (!H) return null;
    const [HB, k] = this._lcHostBox(L);
    if (!HB || !k) return null;
    // the lamp's part of the host, on whole pixels
    const P = L.far ? HB : L.B;
    const x0 = Math.floor((P[0] - HB[0]) * k), y0 = Math.floor((P[1] - HB[1]) * k);
    const x1 = Math.ceil((P[2] - HB[0]) * k), y1 = Math.ceil((P[3] - HB[1]) * k), w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    const B = [HB[0] + x0 / k, HB[1] + y0 / k, HB[0] + x1 / k, HB[1] + y1 / k];
    const key = `${L.rgb}|${w}x${h}|${B.map((v) => v.toFixed(1)).join(',')}`;
    if (L.key === key && L.img) return L.img;
    try {
      const sk = `${w}x${h}|${B.map((v) => v.toFixed(1)).join(',')}`;
      if (L.sk !== sk) { L.A = lcShapesCached(L.g, B, k, w, h, sk); L.sk = sk; }
      const c = L.img?.c || document.createElement('canvas');
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data, A = L.A;
      lcWhite(d, A);
      x.putImageData(img, 0, 0);
      x.globalCompositeOperation = 'source-in';
      (L.far ? lcFarPaint(L.rgb, L.at) : L.strip ? lcStrip(L.rgb, L.at, L.R, L.stops, L.strip) : lcRound(L.rgb, L.at, L.R, L.stops))(x, w, h, k, B);
      x.globalCompositeOperation = 'source-over';
      L.img = { c, x: x0, y: y0 };
      L.key = key;
      H.dirty = true;
      return L.img;
    } catch (e) {
      console.warn('Glass Floorplan: light not drawn', e);
      return null;
    }
  },

  /* fades: once a frame while a light changes, the layers that changed drawn again */
  _lcKick() {
    if (this._lcRaf || !this.isConnected) { if (!this.isConnected) this._lcFrame(performance.now() + 1e5); return; }
    this._lcRaf = requestAnimationFrame((tm) => { this._lcRaf = 0; this._lcFrame(tm); });
  },
  _lcFrame(now) {
    let more = false;
    for (const L of this._lcs || []) {
      if (L.a === L.t) continue;
      const p = L.t0 ? (now - L.t0) / L.dur : 1;
      L.a = p >= 1 ? L.t : L.from + (L.t - L.from) * lcEase(Math.max(0, p));
      if (L.a !== L.t) more = true;
      const H = this._lcH[L.host];
      if (H) H.dirty = true;
    }
    for (const [id, H] of Object.entries(this._lcH || {})) if (H.dirty) { H.dirty = false; this._lcDraw(id, H); }
    if (more) this._lcKick();
  },
  _lcDraw(id, H) {
    const list = this._lcs.filter((L) => L.host === id);
    const [HB, k] = list.length ? this._lcHostBox(list[0]) : [null, 0];
    if (!HB) return;
    const w = Math.max(1, Math.round((HB[2] - HB[0]) * k)), h = Math.max(1, Math.round((HB[3] - HB[1]) * k)), cv = H.el;
    const lit = list.filter((L) => L.a > 0.003);
    // nothing lit: an empty canvas of one pixel (it costs nothing)
    if (!lit.length) { if (cv.width !== 1) { cv.width = 1; cv.height = 1; } else cv.getContext('2d').clearRect(0, 0, 1, 1); return; }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const x = cv.getContext('2d');
    x.globalAlpha = 1;
    x.clearRect(0, 0, w, h);
    for (const L of lit) {
      const I = this._lcImg(L);
      if (!I) continue;
      x.globalAlpha = Math.min(1, L.a);
      x.drawImage(I.c, I.x, I.y);
    }
    x.globalAlpha = 1;
  },

  /* the card's box in plan units (the far light reaches to its edges) */
  _lcFarBox() {
    if (this._lcFB) return this._lcFB;
    const ol = this._olEl, st = this._stage, S = this._M?.stage;
    if (!ol || !st || !S) return null;
    const a = ol.getBoundingClientRect(), b = st.getBoundingClientRect();
    if (a.width < 2 || a.height < 2 || b.width < 2 || b.height < 2) return null;
    const kx = S.w / b.width, ky = S.h / b.height;
    return (this._lcFB = [S.x - (b.left - a.left) * kx, S.y - (b.top - a.top) * ky, S.x + (a.right - b.left) * kx, S.y + (a.bottom - b.top) * ky]);
  },
  /* a new size of the card: the far light drawn for it (a moment after the last change) */
  _lcRelayout() {
    clearTimeout(this._lcT);
    this._lcT = setTimeout(() => {
      if (!this.isConnected || !this._lcH?.far) return;
      const old = this._lcFB;
      this._lcFB = null;
      const B = this._lcFarBox();
      if (old && B && old.every((v, i) => Math.abs(v - B[i]) < 0.5)) return;
      this._lcH.far.dirty = true;
      this._lcKick();
    }, 150);
  },
});
