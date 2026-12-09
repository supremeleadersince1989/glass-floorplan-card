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
  const a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3];
  const pass = (src, dst, len, count, step, stride) => {
    for (let j = 0; j < count; j++) {
      const o = j * stride, last = o + (len - 1) * step;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += src[i < 0 ? o : i >= len ? last : o + i * step];
      for (let i = 0; i < len; i++) {
        dst[o + i * step] = sum * k;
        const ia = i + r + 1, ib = i - r;
        sum += src[ia >= len ? last : o + ia * step] - src[ib < 0 ? o : o + ib * step];
      }
    }
  };
  for (let p = 0; p < 3; p++) { pass(a, b, w, h, 1, w); pass(b, a, h, w, w, 1); }
  if (inner) for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, (a[i] / 255 - 0.5) / 0.47)); a[i] = 255 * t * t * (3 - 2 * t); }
  for (let i = 0; i < n; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = a[i]; }
  x.putImageData(img, 0, 0);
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
        const [m, mw, mh, mf] = soft(cut, clipSigma, true);
        uc.globalCompositeOperation = 'destination-out';
        uc.drawImage(m, 0, 0, mw, mh, 0, 0, mw * mf, mh * mf);
      }
      if (clip) {
        const [m, mw, mh, mf] = soft(clip, clipSigma, true);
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
  const d = cx.getImageData(0, 0, w, h).data, A = new Uint8Array(w * h);
  for (let i = 0; i < A.length; i++) A[i] = d[i * 4 + 3];
  c.width = c.height = 0;
  return A;
}
/* a round light: stops [[offset, alpha], …] in colour c (r,g,b) around the plan point P, radius R (plan units) */
const lcRound = (c, P, R, stops) => (x, w, h, k, B) => {
  const cx = (P[0] - B[0]) * k, cy = (P[1] - B[1]) * k, g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, R * k));
  for (const [o, a] of stops) g.addColorStop(o, `rgba(${c},${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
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
      if (L.sk !== sk) { L.A = lcShapes(L.g, B, k, w, h); L.sk = sk; }
      const c = L.img?.c || document.createElement('canvas');
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const x = c.getContext('2d', { willReadFrequently: true }), img = x.createImageData(w, h), d = img.data, A = L.A;
      for (let i = 0; i < A.length; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = A[i]; }
      x.putImageData(img, 0, 0);
      x.globalCompositeOperation = 'source-in';
      (L.far ? lcFarPaint(L.rgb, L.at) : lcRound(L.rgb, L.at, L.R, L.stops))(x, w, h, k, B);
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
