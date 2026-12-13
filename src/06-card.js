/* ================================================================== Card: build, stage, markers, layers, info tiles */
function geo(S) {
  const px = (x) => (((x - S.x) / S.w) * 100).toFixed(3);
  const py = (y) => (((y - S.y) / S.h) * 100).toFixed(3);
  const pw = (w) => ((w / S.w) * 100).toFixed(3);
  const ph = (h) => ((h / S.h) * 100).toFixed(3);
  return {
    px, py, pw, ph,
    at: ([x, y]) => `left:${px(x)}%;top:${py(y)}%`,
    box: ([a, b, c, d]) => `left:${px(a)}%;top:${py(b)}%;width:${pw(c - a)}%;height:${ph(d - b)}%`,
    /* glass tile: half a wall gap on every side */
    tile: ([a, b, c, d]) => `left:calc(${px(a)}% + var(--gap) / 2);top:calc(${py(b)}% + var(--gap) / 2);width:calc(${pw(c - a)}% - var(--gap));height:calc(${ph(d - b)}% - var(--gap))`,
  };
}
/* position inside a room (percent of the room's wall-to-wall rectangle) */
const inRoom = (r, [a, b, c, d]) => {
  const [x1, y1, x2, y2] = r, w = x2 - x1, h = y2 - y1;
  return `left:${(((a - x1) / w) * 100).toFixed(3)}%;top:${(((b - y1) / h) * 100).toFixed(3)}%;width:${(((c - a) / w) * 100).toFixed(3)}%;height:${(((d - b) / h) * 100).toFixed(3)}%`;
};
const inRoomAt = (r, [x, y]) => `left:${(((x - r[0]) / (r[2] - r[0])) * 100).toFixed(3)}%;top:${(((y - r[1]) / (r[3] - r[1])) * 100).toFixed(3)}%`;
const RING = '<svg class="ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18.4" pathLength="100" stroke-dasharray="0 100"/></svg>';
const TOGGLE_DOMAINS = ['switch', 'input_boolean', 'fan', 'light', 'humidifier', 'siren', 'automation', 'remote'];
const PRESS_DOMAINS = ['button', 'input_button', 'scene', 'script'];

/* Which wall of which room a window / door segment sits on (v: where the wall is – y of a lying one, x of an upright one) */
function wallOf(M, s) {
  const tol = 6 * M.D;
  for (const r of M.rooms) {
    for (const { s: q, side } of roomWalls(r.pts)) {
      if (segH(s) !== segH(q)) continue;
      if (segH(s)) {
        const mx = (s[0] + s[2]) / 2;
        if (mx >= q[0] && mx <= q[2] && Math.abs(s[1] - q[1]) < tol) return { room: r, side, v: q[1] };
      } else {
        const my = (s[1] + s[3]) / 2;
        if (my >= q[1] && my <= q[3] && Math.abs(s[0] - q[0]) < tol) return { room: r, side, v: q[0] };
      }
    }
  }
  return null;
}
/* Where a lamp's light falls on the plan (behind the glass tiles): its own room up to the middle of the walls, and through
 * each door of the room into the room behind it (out: also through each window and the front door to the outside) – as far
 * as the opening lets it, seen from the lamp. The walls keep the rest. Returns the shapes (drawn by drawLight), or null when
 * the lamp is in no room or no light gets where it is asked for.
 *  into: only the light through the doors into that room · out: only what leaves the room through doors and windows */
/* what the rooms' labels in their upper left corner show (room_labels): `full` – the name and the line under it (temperature,
 * lamps on …; the default), `name` – only the name, `none` – nothing */
const ROOM_LABELS = ['full', 'name', 'none'];
const roomLabels = (cfg) => (ROOM_LABELS.includes(cfg?.room_labels) ? cfg.room_labels : cfg?.room_labels === false ? 'none' : 'full');

function lightGeo(M, S, roomId, at, out = false, into = null) {
  const own = M.rooms.find((r) => r.id === roomId);
  if (!own || !at) return null;
  const D = M.D, K = (S.w + S.h) * 6;
  const on = (r, s) => !!wallOf({ D, rooms: [r] }, s);
  // the fan of light from the lamp through the opening s (a lamp at the wall is taken a little into the room)
  const fan = (s) => {
    const h = segH(s), A = [s[0], s[1]], B = [s[2], s[3]], mid = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2];
    const nin = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([x, y]) => (h ? !x : !y)).find(([x, y]) => inRoomShape(own.pts, [mid[0] + x * 10 * D, mid[1] + y * 10 * D]));
    if (!nin) return null;
    const L = [...at], d = (L[0] - mid[0]) * nin[0] + (L[1] - mid[1]) * nin[1], m = 24 * D;
    if (d < m) { L[0] += nin[0] * (m - d); L[1] += nin[1] * (m - d); }
    const far = (P) => { const dx = P[0] - L[0], dy = P[1] - L[1], l = Math.hypot(dx, dy) || 1; return [P[0] + (dx / l) * K, P[1] + (dy / l) * K]; };
    return [A, B, far(B), far(A)];
  };
  const doors = [], next = new Set();
  for (const s of M.passages) {
    if (!on(own, s)) continue;
    const behind = M.rooms.filter((r) => r !== own && on(r, s));
    const f = behind.length && fan(s);
    if (f && (!into || behind.includes(into))) { doors.push(f); behind.forEach((r) => (!into || r === into) && next.add(r)); }
  }
  // (the glow under the plan stops at the plan's edge: what leaves through the windows is the far light's – out = true)
  const outs = into || !out ? [] : M.windows.concat(M.entrance ? [M.entrance] : []).filter((s) => on(own, s)).map(fan).filter(Boolean);
  if (into && !doors.length) return null;
  if (out && !outs.length && !doors.length) return null;
  return {
    // the room's own light fades out across the wall's gap and is gone in its middle, with round corners
    // (it ended there sharply before: a bright band with square corners around the lit rooms' glass tiles)
    own: out || into ? null : own.pts, sOwn: 8 * D,
    // the fans' edges soft (a half shadow, not a cut), the walls of the rooms they fall into stay sharp
    doors, next: [...next].map((r) => r.pts), outs, others: outs.length ? M.rooms.filter((r) => r !== own).map((r) => r.pts) : [], sFan: (out ? 18 * LC_SOFT : 20) * D,
  };
}

/* The glass tile of a room that is not a plain rectangle: its outline as a clip-path (corners rounded like the tile's),
 * the same outline as a thin rim (the tile's own frame only runs along its rectangle) and where the name and the badge fit.
 * Points are in the tile's box: a plan x at fraction f of the room lies at f·(100% + gap) − gap/2, and the tile's edge
 * half a gap further inside. */
function roomShape(R, P) {
  const W = R[2] - R[0], H = R[3] - R[1], RAD = 15, RIM = 1;
  const num = (v) => +v.toFixed(3);
  const calc = (pc, g, u, px) => {
    const t = [pc ? `${num(pc)}%` : '', g ? `${num(g)} * var(--gap)` : '', u ? `${num(u)} * var(--u)` : '', px ? `${num(px)}px` : ''].filter(Boolean);
    return t.length > 1 || (t[0] && t[0].includes('var(')) ? `calc(${t.join(' + ')})` : t[0] || '0px';
  };
  const corners = roomCorners(P).map((c) => ({ ...c, fx: (c.v[0] - R[0]) / W, fy: (c.v[1] - R[1]) / H }));
  // the outline, `t` px inside the tile's edge: corner + k·r·(sx·(1 − cos), sy·(1 − sin)) with r shrinking (convex) or
  // growing (concave) by t – in the tile's box: a corner on a wall with the room to its right is at f·100% + f·gap, else (f − 1)·gap
  const loop = (t) => corners.flatMap(({ fx, fy, sx, sy, k, vertFirst }) => {
    const out = [];
    for (let j = 0; j <= 6; j++) {
      const th = ((vertFirst ? j : 6 - j) / 12) * Math.PI, cs = Math.cos(th), sn = Math.sin(th);
      out.push(`${calc(fx * 100, sx > 0 ? fx : fx - 1, k * RAD * sx * (1 - cs), t * sx * cs)} ${calc(fy * 100, sy > 0 ? fy : fy - 1, k * RAD * sy * (1 - sn), t * sy * sn)}`);
    }
    return out;
  });
  const O = loop(0), I = loop(RIM);
  // the name goes into the highest part of the room that is wide enough (the lowest with the name at the bottom), the
  // badge into the top right corner of the highest part
  const parts = roomParts(P), wide = parts.filter((q) => q[2] - q[0] >= 0.45 * W);
  const pick = (list, f) => list.slice().sort(f)[0];
  const top = pick(wide.length ? wide : parts, (a, b) => a[1] - b[1] || a[0] - b[0]);
  const bot = pick(wide.length ? wide : parts, (a, b) => b[3] - a[3] || a[0] - b[0]);
  const bq = pick(parts, (a, b) => a[1] - b[1] || b[2] - a[2]);
  const fx = (x) => (x - R[0]) / W, fy = (y) => (y - R[1]) / H;
  const left = (x, u) => `left:${calc(fx(x) * 100, fx(x), u, 0)}`, right = (x, u) => `right:${calc(100 - fx(x) * 100, 1 - fx(x), u, 0)}`;
  return {
    clip: `clip-path:polygon(${O.join(',')})`,
    rim: `clip-path:polygon(evenodd,${O.join(',')},${O[0]},${I.join(',')},${I[0]})`,
    rl: (lb) => (lb ? `${left(bot[0], 16)};${right(bot[2], 8)};bottom:${calc(100 - fy(bot[3]) * 100, 1 - fy(bot[3]), 14, 0)}`
      : `${left(top[0], 16)};${right(top[2], 8)};top:${calc(fy(top[1]) * 100, fy(top[1]), 13, 0)}`),
    badge: `${right(bq[2], 11)};top:${calc(fy(bq[1]) * 100, fy(bq[1]), 11, 0)}`,
  };
}
const segDist = (s, [x, y]) => Math.hypot(Math.max(s[0] - x, 0, x - s[2]), Math.max(s[1] - y, 0, y - s[3]));

/* background: not set / card – like the dashboard's other cards (a real ha-card, styled by the theme) · false – none.
 * The former `dark` / `true` and `glass` are `card` now */
const bgMode = (b) => (b === false || b === 'none' ? 'off' : 'card');

/* The card's styles (about 120 KB): parsed once for every card on the page and every time a card is built again (another
 * floor, a new size, back from another view) – a constructed style sheet where the browser has them, else a <style> */
const cardCss = () => `${STYLES}${STYLES_M}${STYLES_D}${STYLES_T}${STYLES_F}${STYLES_V}`;
let CARD_SHEET;
function cardSheet() {
  if (CARD_SHEET !== undefined) return CARD_SHEET;
  try {
    CARD_SHEET = 'adoptedStyleSheets' in ShadowRoot.prototype && 'replaceSync' in CSSStyleSheet.prototype ? new CSSStyleSheet() : null;
    CARD_SHEET?.replaceSync(cardCss());
  } catch (e) { CARD_SHEET = null; }
  return CARD_SHEET;
}

class GlassFloorplanCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._last = {};
    this._sel = [];
    this._upd = [];
    this._trail = [];
    this._fc = {};
    this._optimistic = {};
    this._reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  static getConfigElement() { return document.createElement(`${CARD_TAG}-editor`); }
  /* a new card starts empty – the floor plan editor begins with the template (rooms from the areas are one click there) */
  static getStubConfig() { return {}; }
  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('Invalid configuration');
    this._config = JSON.parse(JSON.stringify(config));
    this._restore();
    this._preloaded = false;
    if (this._config.auto_reload === false) UPD.off = true;
    if (this._built) this._rebuild();
  }
  getCardSize() { return 12; }
  /* sections view: full width and its own height by default; a number of rows (and columns) set in the dashboard
   * editor is a fixed box that the card fills – everything in it scales to fit (see _boxHeight) */
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 3, min_rows: 2 }; }
  set preview(v) { this._previewFlag = !!v; }

  /* The floor plan editor shows the card live on a virtual screen: { w, h } size of that screen, the layer `tab`,
   * optionally a fixed `stage` (so the plan does not move while something is dragged) or a fixed scale and origin
   * `fix` (while rooms are drawn), `bare` hides the devices (while the plan itself is built). Nothing is stored for the viewer. */
  setEditorView(config, ev) {
    this._ev = ev || null;
    this._config = JSON.parse(JSON.stringify(config));
    if (ev?.tab) this._tab = ev.tab;
    if (this._built && this._hass) this._rebuild();
  }
  get preview() { return !!this._previewFlag; }

  connectedCallback() {
    if (!this._onResize) this._onResize = (e) => this._guard('resize', () => { if (e?.type === 'resize') this._layout(); if (this._popOpen) this._syncPop(); });
    window.addEventListener('resize', this._onResize);
    window.addEventListener('scroll', this._onResize, { passive: true });
    clearInterval(this._clockT);
    this._clockT = setInterval(() => this._tick(), 10000);
    if (this._built) this._guard('connect', () => {
      this._ro?.observe(this);
      this._layout();
      this._subscribeForecast();
      this._kickRobot?.();
      this._depSync();
      this._tmSync();
      // what changed while the card was away (another view of the dashboard)
      if (this._hass) this._update(true);
      this._lcKick?.();
    });
  }

  disconnectedCallback() {
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('scroll', this._onResize);
    window.removeEventListener('keydown', this._onKey);
    clearInterval(this._clockT);
    this._ro?.disconnect();
    this._unsubscribeForecast();
    cancelAnimationFrame(this._rraf);
    this._rraf = null;
    this._wiredKey = false;
    this._depStop();
    this._tmStop();
    updUnwatch(this);
    // nothing keeps running or holds on to the card while it is not on the page
    this._lcStop();
    for (const k of ['_lcT', '_optT', '_toastT', '_toastH', '_doorT', '_wsnT', '_rbT', '_tmLater']) { clearTimeout(this[k]); this[k] = null; }
    cancelAnimationFrame(this._roRaf);
    this._roRaf = 0;
    cancelAnimationFrame(this._fitRaf);
    cancelAnimationFrame(this._declRaf);
    this._fitRaf = this._declRaf = 0;
    if (this._onLoc) window.removeEventListener('location-changed', this._onLoc);
    if (this._popOpen) { const r = this._reduced; this._reduced = true; try { this._closePop(); } catch (e) { /* never mind */ } this._reduced = r; }
  }

  /* A mistake in one part (an odd state, a device that sends something unexpected) must not take the card – or the dashboard
   * around it – down: it is logged (once a minute at most) and the rest goes on */
  _guard(where, fn) {
    try { return fn(); } catch (e) {
      const now = Date.now();
      if (!this._errAt || now - this._errAt > 60e3) { this._errAt = now; console.error(`Glass Floorplan (${VERSION}): error in ${where}`, e); }
      return undefined;
    }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!hass) return;
    this._guard('update', () => {
      updWatch(this);
      this._useLang();
      if (!this._built) this._build();
      else if (first) this._rebuild();
      // (not on the page – another view of the dashboard: only remember the states, catch up when it is back)
      if (!this.isConnected) return;
      if (!this._fcSub) this._subscribeForecast();
      this._loadLabels();
      this._update();
    });
    this._haCards?.forEach((c) => this._guard('card', () => { c.hass = hass; }));
    this._guard('views', () => this._preloadViews());
    if (this._popOpen) this._viewCards?.forEach((c) => this._guard('view', () => { c.hass = hass; }));
  }
  get hass() { return this._hass; }

  _useLang() {
    // the language of the Home Assistant user (their profile, else the system's); `language` in the config is no longer read
    const h = this._hass, l = h?.locale?.language || h?.language || 'en';
    LANG = String(l).toLowerCase().startsWith('de') ? 'de' : 'en';
    LOCALE = h?.locale?.language || h?.language || (LANG === 'de' ? 'de-DE' : 'en');
  }

  /* per-viewer conveniences (chosen layer, cleaning mode) */
  _storeKey() { return `${CARD_TAG}:${this._config.id || this._config.title || 'default'}`; }
  _restore() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(this._storeKey()) || '{}'); } catch (e) { /* private mode */ }
    this._tab = this._tab || s.tab || null;
    this._mode = this._mode || s.mode || null;
    this._fan = this._fan || s.fan || null;
    this._floor = this._floor || s.floor || null;
    this._water = this._water || s.water || null;
  }
  _save() {
    try { localStorage.setItem(this._storeKey(), JSON.stringify({ tab: this._tab, mode: this._mode, fan: this._fan, water: this._water, floor: this._floor })); } catch (e) { /* never mind */ }
  }

  /* the preview in Home Assistant's card dialog / card picker (HA also sets .preview on every card in edit mode –
   * there the card keeps filling the screen, so only the surroundings count) */
  _inPreview() {
    for (let n = this; n; n = n.parentNode || n.host) {
      const tag = n.localName || '';
      if (tag === 'hui-card-preview' || tag === 'hui-dialog-edit-card' || tag === 'hui-card-picker' || n.classList?.contains?.('gfc-preview')) return true;
    }
    return false;
  }
  /* inside Home Assistant's edit mode (card options bar below the card) */
  _inEditMode() {
    for (let n = this; n; n = n.parentNode || n.host) {
      const tag = n.localName || '';
      if (tag === 'hui-card-options' || tag === 'hui-card-edit-mode') return true;
      if (tag === 'hui-panel-view' || tag === 'hui-sections-view') return !!n.lovelace?.editMode;
    }
    return false;
  }
  /* inner padding that keeps a gap to the card's rounded corners (the theme's radius: the curve reaches about 0.3 × r in) */
  _cornerPad() {
    const r = this._root && !this._ev ? parseFloat(getComputedStyle(this._root).borderTopLeftRadius) || 0 : 0;
    return r > 0 ? Math.round(0.3 * r + 10) : 0;
  }
  /* The size the dashboard (or the configuration) gives the card. `width` (px, %, any CSS length) narrows the card and
   * centres it. A fixed box – `height`, `fit: container` or a number of rows in a sections view (grid_options.rows,
   * older dashboards: layout_options.grid_rows) – makes the card exactly that high and returns its height in px: the
   * plan, the floor slider and the tiles then scale to fit inside. 0 = no box (the card sizes itself). */
  _boxHeight() {
    const c = this._config, st = this.style;
    const len = (v) => (v == null || v === '' ? '' : /^\d+(\.\d+)?$/.test(String(v).trim()) ? `${String(v).trim()}px` : String(v).trim());
    const w = this._ev ? '' : len(c.width);
    if (st.width !== w) { st.width = w; st.maxWidth = w ? '100%' : ''; st.marginLeft = st.marginRight = w ? 'auto' : ''; }
    const rows = c.grid_options?.rows ?? c.layout_options?.grid_rows;
    const box = !this._ev && (len(c.height) !== '' || c.fit === 'container' || (rows != null && rows !== '' && Number.isFinite(+rows)));
    if (!box) return 0;
    const h = len(c.height) || '100%';
    if (st.height !== h) st.height = h;
    this._h = null;
    // a box whose height is not known yet (e.g. 100 % of a parent that sizes itself): the card sizes itself instead
    const H = this.offsetHeight;
    return H >= 80 ? H : 0;
  }
  /* the phone layout on a phone: the device's screen (not the card's width) is less than 600 px on its short side – a narrow
   * column on a laptop or tablet keeps the laptop layout. `layout: mobile | desktop` decides instead */
  _wantMobile() {
    const l = this._config.layout;
    if (l === 'mobile') return true;
    if (l === 'desktop') return false;
    return isPhoneScreen();
  }

  /* ---------------------------------------------------------------- Build */
  _rebuild() {
    if (!this._hass) return;
    if (this._popOpen) { const r = this._reduced; this._reduced = true; this._closePop(); this._reduced = r; }
    cancelAnimationFrame(this._rraf);
    this._rraf = null;
    this._robot = null;
    this._trail = [];
    this._last = {};
    this._gapKind = null;
    this._decl = false;
    this._ro?.disconnect();
    this._build();
    this._update(true);
  }

  _build() {
    this._built = true;
    this._useLang();
    const W = this._ev?.w || this.getBoundingClientRect().width || this.parentElement?.getBoundingClientRect().width || window.innerWidth;
    this._m = this._wantMobile(W);
    const M = this._M = buildModel(this._config, this._hass, { mobile: this._m, floor: this._ev ? null : this._floorIx() });
    if (this._ev?.stage) M.stage = { ...this._ev.stage };
    if (this._ev?.tab && M.layers.some((l) => l.id === this._ev.tab)) this._tab = this._ev.tab;
    if (!M.layers.some((l) => l.id === this._tab)) this._tab = M.layers[0].id;
    this._sel = this._sel.filter((k) => M.byRoom[k]);
    const S = M.stage, G = this._G = geo(S), D = M.D;
    const lights = M.ents.filter((e) => e.kind === 'light' && e.at);

    // covers darken the window next to them
    this._winCover = M.windows.map((w) => {
      let best = null, bd = 150 * D;
      for (const e of M.ents) if (e.kind === 'cover' && e.at) { const d = segDist(w, e.at); if (d < bd) { bd = d; best = e.entity; } }
      return best;
    });

    // lamp light on canvases, one for each layer of light (06b-lights): the lights of the lamps and TVs in it
    const lcs = this._lcs = [];
    const rooms = M.rooms.map((r) => {
      const furn = r.furn.map((f) => `<i class="fu${f.circle ? ' c' : ''} ${esc(f.kind)}" style="${inRoom(r.r, f.r)}${f.circle ? '' : `;--fr:${f.rad}`}${f.angle ? `;transform:rotate(${f.angle}deg)` : ''}"></i>`).join('');
      // lamps: spots get a small halo + light cones, all others a round glow
      const glows = lights.filter((l) => l.room === r.id).map((l) => {
        const rr = (l.reach / D).toFixed(1);
        // a light strip: a narrow band of light along it
        if (l.strip) return `<i class="strip" data-e="${esc(l.entity)}" style="${inRoomAt(r.r, l.at)};--sl:${(l.strip / D).toFixed(1)};--r:${(l.sr / D).toFixed(1)};--a:${l.angle}deg"></i>`;
        if (!l.beams) return `<i data-e="${esc(l.entity)}" style="${inRoomAt(r.r, l.at)};--r:${rr}"></i>`;
        const cones = spotAngles(l.entity, l.beams).map((a) => `conic-gradient(from ${a}deg, var(--cb))`).join(',');
        return `<i data-e="${esc(l.entity)}" style="${inRoomAt(r.r, l.at)};--r:62"></i><i class="cone" data-e="${esc(l.entity)}" style="${inRoomAt(r.r, l.at)};--r:${rr};--cones:${cones}"></i>`;
      }).join('') + M.ents.filter((e) => e.kind === 'media' && e.room === r.id && e.at).map((e) => {
        const tv = r.furn.find((f) => f.kind === 'tv');
        return `<i data-e="${esc(e.entity)}" data-tvglow style="${inRoomAt(r.r, tv ? center(tv.r) : e.at)};--r:150;--c:120,160,255"></i>`;
      }).join('');
      // light of the lamps next door, through the doors into this room (in the glass, like the room's own lamps)
      // (many lamps behind one door share its light: together a little brighter than one, not a starburst of all of them)
      const sp = M.ents.filter((e) => (e.kind === 'light' || e.kind === 'media') && e.at && e.room && e.room !== r.id)
        .map((e) => ({ e, g: lightGeo(M, S, e.room, e.at, false, r) })).filter((x) => x.g);
      const spk = (1 / Math.pow(sp.length || 1, 0.7)).toFixed(3);
      let spill = 0;
      for (const { e, g } of sp) {
        const tv = e.kind === 'media', R = 2.6 * (tv ? 150 * D : e.strip ? 1.3 * e.sr : e.reach || 200 * D), B = lcBox(e.at, R + (e.strip || 0) / 2, r.r);
        if (B[2] - B[0] < 1 || B[3] - B[1] < 1) continue;
        lcs.push({ host: `r:${r.id}`, hostB: r.r, e: e.entity, tv, g, B, kf: +spk, at: e.at, R, strip: lcStripOf(e), stops: [[0, 0.36], [0.35, 0.18], [0.7, 0.05], [1, 0]], dur: 1100 });
        spill++;
      }
      spill = spill ? `<canvas class="lc" data-lh="r:${esc(r.id)}"></canvas>` : '';
      // daylight through this room's windows
      const day = M.windows.map((w, i) => ({ w, i, at: wallOf(M, w) })).filter((x) => x.at && x.at.room === r) .map(({ w, i, at: { side, v } }) => {
        const q = r.r, len = (segH(w) ? w[2] - w[0] : w[3] - w[1]) * 3.2;
        const cov = this._winCover[i] ? ` data-cover="${esc(this._winCover[i])}"` : '';
        if (side === 't' || side === 'b') {
          const cx = (w[0] + w[2]) / 2, d = Math.min(230 * D, (q[3] - q[1]) * 0.75);
          return `<i class="dl${side === 'b' ? ' up' : ''}"${cov} style="${inRoom(q, [cx - len / 2, side === 't' ? v : v - d, cx + len / 2, side === 't' ? v + d : v])}"></i>`;
        }
        const cy = (w[1] + w[3]) / 2, d = Math.min(230 * D, (q[2] - q[0]) * 0.75);
        return `<i class="dl ${side}"${cov} style="${inRoom(q, [side === 'l' ? v : v - d, cy - len / 2, side === 'l' ? v + d : v, cy + len / 2])}"></i>`;
      }).join('');
      const L = r.pts.length > 4 ? roomShape(r.r, r.pts) : null;
      return `<div class="room${r.lb ? ' lb' : ''}${L ? ' ls' : ''}" data-room="${esc(r.id)}" style="${G.tile(r.r)}${L ? `;${L.clip}` : ''}" role="button" tabindex="0" aria-label="${esc(r.name)}">
        <div class="ctint"></div><div class="ri"><div class="rgl">${day}${spill}${glows}</div>${furn}</div><div class="rl"${L ? ` style="${L.rl(r.lb && !this._m)}"` : ''}><b>${esc(r.name)}</b><span></span></div><div class="badge"${L ? ` style="${L.badge}"` : ''}></div>${L ? `<i class="rim" style="${L.rim}"></i>` : ''}</div>`;
    }).join('');

    // the wide glow of each lamp (and TV) under the plan: walls stop it, doors and windows let it through (lightGeo)
    // (its canvas reaches a little past the plan's edge: the soft edge of the light around the outer rooms fades out there
    // instead of being cut straight along the plan's box, with square corners)
    const GE = 40 * D, SB = [S.x - GE, S.y - GE, S.x + S.w + GE, S.y + S.h + GE];
    const lit = (e, R, i) => {
      const g = lightGeo(M, S, e.room, e.at), B = g && lcBox(e.at, R + (e.strip || 0) / 2, SB), tv = e.kind === 'media';
      if (!g || B[2] - B[0] < 1 || B[3] - B[1] < 1) return i;
      lcs.push({ host: 'glow', hostB: SB, e: e.entity, tv, g, B, kf: 1, at: e.at, R, strip: lcStripOf(e), stops: [[0, 0.3], [0.52, 0.1], [1, 0]], dur: 1100 });
      return '';
    };
    // … and its light through the doors into the next rooms and through the windows to the outside, far across the card
    // (drawn for the card's size)
    const nIn = (id) => M.ents.filter((x) => (x.kind === 'light' || x.kind === 'media') && x.at && x.room === id).length || 1;
    for (const e of [...lights, ...M.ents.filter((x) => x.kind === 'media' && x.at)]) {
      const g = lightGeo(M, S, e.room, e.at, true);
      if (g) lcs.push({ host: 'far', far: true, e: e.entity, tv: e.kind === 'media', g, kf: 1 / Math.pow(nIn(e.room), 0.35), at: e.at, dur: 1400 });
    }
    const olights = lcs.some((x) => x.far) ? '<canvas class="lc" data-lh="far"></canvas>' : '';
    const glows = (lcs.length ? `<canvas class="lc" data-lh="glow" style="${G.box(SB)}"></canvas>` : '') + lights.map((l) => lit(l, 1.55 * (l.strip ? 1.3 * l.sr : l.beams ? 120 * D : l.reach), `<i data-e="${esc(l.entity)}" style="${G.at(l.at)};--r:${l.beams ? 120 : (l.reach / D).toFixed(1)}"></i>`)).join('')
      + M.ents.filter((e) => e.kind === 'media' && e.at).map((e) => lit(e, 1.55 * 120 * D, `<i data-e="${esc(e.entity)}" data-tvglow style="${G.at(e.at)};--r:120;--c:120,160,255"></i>`)).join('');
    // windows + front door hug the outside of the glass tile
    const segEl = (s, cls, extra = '') => {
      const w = wallOf(M, s), sgn = !w ? 0 : w.side === 't' || w.side === 'l' ? 1 : -1;
      const off = sgn ? ` + ${sgn} * (var(--gap) / 2 - 1.7 * var(--u))` : '';
      return segH(s)
        ? `<i class="${cls}"${extra} style="left:${G.px(s[0])}%;width:${G.pw(s[2] - s[0])}%;top:calc(${G.py(s[1])}%${off})"></i>`
        : `<i class="${cls} v"${extra} style="top:${G.py(s[1])}%;height:${G.ph(s[3] - s[1])}%;left:calc(${G.px(s[0])}%${off})"></i>`;
    };
    const wins = M.windows.map((w, i) => segEl(w, `win${this._winCover[i] ? ' cv' : ''}`, this._winCover[i] ? ` data-cover="${esc(this._winCover[i])}"` : '')).join('')
      + (M.entrance ? segEl(M.entrance, 'win fd') : '');
    // passages: glass bridges across the wall gap
    const pas = M.passages.map((s) => (segH(s)
      ? `<i class="pas" style="left:${G.px(s[0])}%;width:${G.pw(s[2] - s[0])}%;top:calc(${G.py(s[1])}% - var(--gap) / 2 + var(--u));height:calc(var(--gap) - 2 * var(--u))"></i>`
      : `<i class="pas" style="top:${G.py(s[1])}%;height:${G.ph(s[3] - s[1])}%;left:calc(${G.px(s[0])}% - var(--gap) / 2 + var(--u));width:calc(var(--gap) - 2 * var(--u))"></i>`)).join('');

    // what is put on a window / door shows there (15-openings), not as a button
    const markers = M.ents.filter((e) => e.at && e.plan && e.kind !== 'vacuum' && !e.win).map((e) => this._markerHtml(e)).join('')
      // the front door's own button is gone as well when its door opener is put on the door
      + (M.door?.at && !M.ents.some((e) => e.win && e.entity === M.door.open) && !this._doorOnPlan() ? `<button class="dev door" data-e="__door" data-k="door" style="${G.at(M.door.at)}" aria-label="${esc(M.door.name || t('frontDoor'))}"><i class="rip"></i><i class="halo"></i><i class="disc"></i>${icon('door')}</button>` : '');
    const vac = M.vac ? `<svg class="trail" viewBox="${S.x} ${S.y} ${S.w} ${S.h}" preserveAspectRatio="none"><polyline class="t1" points=""/><polyline class="t2" points=""/></svg>
      ${M.vac.dock ? `<i class="dockm" style="${G.at(M.vac.dock)}"></i>` : ''}<div class="bot" style="${G.at(M.vac.dock || (M.rooms.length ? roomMid(M.rooms[0].pts) : [0, 0]))}"><i class="bp"></i><i class="bd"></i></div>` : '';
    // layer bar: in the plan (upright or lying), on a phone else at the bottom of the screen like a tab bar
    const Wd = M.widgets, dock = this._m && !Wd.bar, barH = dock || M.wopt.barH, cmp = { normal: '', small: ' cmp', mini: ' cmp xs' }[M.wopt.size];
    const bar = Wd.bar || this._m ? `<div class="tabs${barH ? ' h' : ''}${dock ? ' dock' : ''}" role="tablist" aria-orientation="${barH ? 'horizontal' : 'vertical'}" style="${Wd.bar ? G.at(center(Wd.bar)) : ''}"><i class="knob"></i>
      ${M.layers.map((L) => `<button data-tab="${esc(L.id)}" role="tab" aria-label="${esc(this._layerName(L))}">${this._iconHtml(L.icon)}<span>${esc(this._layerName(L))}</span></button>`).join('')}</div>` : '';
    const empty = !M.rooms.length && !this._ev ? `<div class="empty-plan"><div>${icon('plan')}<b>${esc(t('emptyTitle'))}</b><p>${esc(t('emptyText'))}</p></div></div>` : '';

    const pov = TOP_LAYER ? ' popover="manual"' : '';
    const sheet = cardSheet();
    if (sheet && this.shadowRoot.adoptedStyleSheets[0] !== sheet) this.shadowRoot.adoptedStyleSheets = [sheet];
    this.shadowRoot.innerHTML = `${sheet ? '' : `<style>${cardCss()}</style>`}
<div class="root boot${this._m ? ' m' : ''}${this._inPreview() || this._ev ? ' pv' : ''}${this._ev ? ' ev' : ''}${this._ev?.bare ? ' bare' : ''}${bgMode(this._config.background) === 'off' ? ' nobg' : ' cardbg'}${roomLabels(this._config) === 'full' ? '' : ` rl-${roomLabels(this._config)}`}" style="${springVars()}">
  <svg class="defs" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="gfcg" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22"><stop offset="0" stop-color="#fbfbfd" stop-opacity=".94"/><stop offset=".55" stop-color="#d8dae1" stop-opacity=".8"/><stop offset="1" stop-color="#9ca1ad" stop-opacity=".7"/></linearGradient>
    <linearGradient id="gfcdial" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5aa8ff"/><stop offset=".5" stop-color="#7fe0c0"/><stop offset="1" stop-color="#ff9f45"/></linearGradient>
  </defs></svg>
  ${bgMode(this._config.background) === 'card' ? '<ha-card class="hcbg" aria-hidden="true"></ha-card>' : ''}<div class="bg"><i class="g3"></i><i class="g4"></i><i class="g5"></i><i class="g6"></i><i class="g1"></i><i class="g2"></i></div>${bgMode(this._config.background) === 'card' ? '<ha-card class="hcrim" aria-hidden="true"></ha-card>' : ''}
  <div class="lay">
    <div class="olights">${olights}</div>
    <div class="stage">
      <div class="glows">${glows}</div>
      ${pas}${rooms}${wins}${this._openingsHtml(G)}${vac}${markers}${dock ? '' : bar}${Wd.floors ? this._floorHtml(G) : ''}
      ${Wd.card ? `<div class="gcard${cmp}" style="${G.tile(Wd.card)}"></div>` : ''}
      <div class="tip"></div>
    </div>
    ${Wd.side ? `<div class="${this._m ? 'mside' : 'side'}"></div>` : ''}
    ${M.fnav ? this._floorNavHtml() : ''}
    ${M.rooms.length && M.cardDock ? `<div class="gcard dock ${this._dockSide().row ? 'h' : 'v'}"></div>` : ''}
    ${empty}
  </div>
  ${M.dep ? '<div class="dview"></div>' : ''}
  ${M.dep?.map ? '<div class="tview"></div>' : ''}
  ${dock ? bar : ''}
  <div class="pop-wrap"${pov}><div class="scrim"></div><div class="pshell"></div><div class="pop" role="dialog" aria-modal="true" tabindex="-1"></div></div>
  <div class="menu" role="menu"${pov}></div>
  <div class="toast" role="status"${pov}></div>
</div>`;

    const $ = (s) => this.shadowRoot.querySelector(s);
    this.$ = $;
    this._root = $('.root');
    this._stage = $('.stage');
    this._lcInit();
    this._gcard = $('.gcard');
    this._sideEl = $('.side, .mside');
    this._navEl = $('.floors.nav');
    this._dview = $('.dview');
    this._tview = $('.tview');
    this._shell = $('.pshell');
    this._scrim = $('.scrim');
    this._tip = $('.tip');
    this._pop = $('.pop');
    this._popWrap = $('.pop-wrap');
    this._menu = $('.menu');
    this._botEl = $('.bot');
    this._mk = {};
    this.shadowRoot.querySelectorAll('.lamp, .dev').forEach((el) => { this._mk[el.dataset.e] = el; });
    this._roomEls = {};
    this.shadowRoot.querySelectorAll('.room').forEach((el) => { this._roomEls[el.dataset.room] = el; });
    this._watch = this._watchList();
    this._opSig = this._openSig();

    this._buildSide();
    this._wire();
    if (this._m) this._mobileInit();
    // (once a frame at most, and only for a new size: the card setting its own height must not start a loop of layouts)
    this._ro = new ResizeObserver(() => {
      if (this._roRaf) return;
      this._roRaf = requestAnimationFrame(() => {
        this._roRaf = 0;
        const size = () => `${this.offsetWidth}x${this.offsetHeight}|${window.innerWidth}x${window.innerHeight}`;
        if (size() === this._roSz) return;
        this._guard('layout', () => this._layout());
        this._roSz = size();
      });
    });
    this._ro.observe(this);
    this._layout();
    this._applyTab(false);
    requestAnimationFrame(() => { this._guard('layout', () => this._layout()); requestAnimationFrame(() => this._root?.classList.remove('boot')); });
  }

  /* a device's glass button on the plan – or (tile) the same button inside a button of an own tile */
  _markerHtml(e, tile) {
    const tag = tile ? 'span' : 'button', open = (cls, k) => `<${tag} class="${cls}${tile ? ' tk' : ''}" data-e="${esc(e.entity)}" data-k="${k}"${tile ? '' : ` style="${this._G.at(e.at)}" aria-label="${esc(this._name(e))}"`}>`;
    // a light strip on the plan: the strip itself, a narrow bar of glass that glows in the lamp's colour (in a tile: its symbol)
    if (e.kind === 'light' && e.strip && !tile) {
      const z = this._M.D;
      return `<button class="lamp strip" data-e="${esc(e.entity)}" data-k="light" style="${this._G.at(e.at)};--sl:${(e.strip / z).toFixed(1)};--a:${e.angle}deg" aria-label="${esc(this._name(e))}"><i class="rip"></i><i class="halo"></i><i class="disc"></i></button>`;
    }
    if (e.kind === 'light') return `${open('lamp', 'light')}<i class="rip"></i><i class="halo"></i><i class="disc"></i>${RING}${this._iconHtml(e.icon || 'bulb')}</${tag}>`;
    const st = this._hass?.states?.[e.entity], d = domainOf(e.entity);
    if (e.kind === 'climate' && (d === 'climate' || d === 'sensor')) {
      const sens = d === 'sensor';
      return `${open(`dev val${sens ? ' sens' : ' clim'}`, 'climate')}<i class="halo"></i><i class="disc"></i><span class="vt"></span>${sens ? '' : `<i class="act">${icon('flame')}</i>`}</${tag}>`;
    }
    const ring = e.kind === 'cover' ? RING : '';
    return `${open(`dev ${e.kind === 'media' ? 'tv' : e.kind === 'cover' ? 'cov' : 'oth'}`, e.kind)}<i class="rip"></i><i class="halo"></i><i class="disc"></i>${ring}${this._iconHtml(e.icon || this._autoIcon(e.entity, st))}</${tag}>`;
  }

  /* Glass icon by name, or a Home Assistant icon (mdi:…) */
  _iconHtml(name) {
    if (name && ICONS[name]) return icon(name);
    if (name && MDI_MAP[name]) return icon(MDI_MAP[name]);
    if (name && String(name).includes(':') && customElements.get('ha-icon')) return `<ha-icon icon="${esc(name)}"></ha-icon>`;
    return icon('dot');
  }
  _autoIcon(eid, st) {
    const d = domainOf(eid), a = st?.attributes || {}, dc = a.device_class, on = st?.state;
    if (a.icon && MDI_MAP[a.icon]) return MDI_MAP[a.icon];
    if (d === 'light') return 'bulb';
    if (d === 'media_player') return dc === 'speaker' || dc === 'receiver' ? 'speaker' : 'tv';
    if (d === 'cover') return on === 'closed' ? 'blinds' : 'blindsOpen';
    if (d === 'climate') return 'thermo';
    if (d === 'fan') return 'fan';
    if (d === 'switch') return dc === 'outlet' ? 'plug' : 'toggle';
    if (d === 'input_boolean') return 'toggle';
    if (d === 'lock') return on === 'unlocked' || on === 'open' ? 'unlock' : 'lock';
    if (d === 'vacuum') return 'robot';
    if (d === 'scene') return 'sparkle';
    if (d === 'script') return 'play';
    if (d === 'button' || d === 'input_button') return 'press';
    if (d === 'camera') return 'camera';
    if (d === 'humidifier') return 'humid';
    if (d === 'siren') return 'bell';
    // a doorbell (event of a ring)
    if (d === 'event') return dc === 'doorbell' || [].concat(a.event_types || []).some((x) => /ring|ding|bell|klingel/i.test(x)) ? 'bell' : 'dot';
    if (d === 'alarm_control_panel') return 'shield';
    if (d === 'binary_sensor') {
      if (['door', 'garage_door'].includes(dc)) return isOn(st) ? 'doorOpen' : 'door';
      if (['window', 'opening'].includes(dc)) return isOn(st) ? 'windowOpen' : 'window';
      if (['motion', 'occupancy', 'presence'].includes(dc)) return 'motion';
      if (dc === 'moisture') return 'drop';
      if (['smoke', 'gas', 'carbon_monoxide', 'safety', 'problem'].includes(dc)) return 'alert';
      if (dc === 'lock') return isOn(st) ? 'unlock' : 'lock';
      return 'dot';
    }
    if (d === 'sensor') {
      // a window handle
      if (openingSensor(eid, st)) return openState(eid, st) === 'closed' ? 'window' : 'windowOpen';
      return { temperature: 'thermo', humidity: 'humid', power: 'bolt', energy: 'bolt', current: 'bolt', voltage: 'bolt', illuminance: 'sun', carbon_dioxide: 'leaf', pm25: 'leaf', volatile_organic_compounds: 'leaf', battery: 'battery', moisture: 'drop' }[dc] || 'gauge';
    }
    return 'dot';
  }

  _watchList() {
    const M = this._M, ids = new Set(['sun.sun']);
    for (const e of M.ents) { ids.add(e.entity); if (e.power) ids.add(e.power); }
    for (const r of M.rooms) r.helpers.forEach((h) => ids.add(h));
    for (const m of M.fminis || []) m.lights.forEach((l) => ids.add(l.entity));
    if (M.door) { ids.add(M.door.open); ids.add(M.door.bell); ids.add(M.door.lock); ids.add(M.door.contact); }
    if (M.weather) ids.add(M.weather);
    M.indoor.forEach((i) => ids.add(i));
    if (M.vac) Object.values(this._vacEnts()).forEach((i) => ids.add(i));
    for (const L of M.layers) L.ents.forEach((i) => ids.add(i));
    for (const x of M.tiles) { x.ents.forEach((e) => ids.add(e.entity)); (x.btns || []).forEach((b) => ids.add(b.entity)); }
    for (const s of M.dep?.stops || []) ids.add(s.entity);
    ids.delete(null); ids.delete(undefined);
    return [...ids];
  }

  /* Everything at a glance: the plan gets as large as width AND visible window height allow; the card fills
   * exactly the space below the header – the page does not scroll. "fit: width" scales by width only. */
  _layout() {
    if (!this._root) return;
    this._lcRelayout();
    const box = this._boxHeight();
    this._root.classList.toggle('box', !!box);
    const ev = this._ev, W = ev ? ev.w : this._root.clientWidth;
    if (!W) return;
    if (this._wantMobile(W) !== this._m && this._hass) { clearTimeout(this._rbT); this._rbT = setTimeout(() => this._rebuild(), 30); return; }
    if (this._m) { this._layoutMobile(W, box); return; }
    this._boxScroll(0);
    const S = this._M.stage, D = this._M.D, B = this._M.bbox, side = this._sideEl;
    // a gap to the card's rounded corners: nothing of the plan reaches into the curve
    const cp = this._cornerPad();
    const padX = Math.max(cp, clamp(Math.round(W * 0.02), 12, 34));
    // (a narrow card – a column on a laptop: the side column gives up its minimum width)
    const sideW = side ? clamp(Math.round(W * 0.2), Math.min(220, Math.round(W * 0.28)), 640) : 0, sgap = side ? clamp(Math.round(W * 0.014), 12, 22) : 0;
    let avail = 0, padY;
    // a box from the dashboard (rows in a sections view, `height`): exactly its height, whatever it is
    const screen = !!box || ((this._config.fit !== 'width' || !!ev?.fix) && (!!ev || !this._inPreview()));
    if (screen) {
      const top = ev || box ? 0 : this.getBoundingClientRect().top + (window.scrollY || 0);
      // a card with rounded corners ends a little above the screen's edge, so its bottom corners show like the other cards'
      avail = ev ? ev.h : box || Math.max(420, Math.floor(window.innerHeight - Math.max(0, top) - (this._inEditMode() ? 64 : 0) - (cp ? 16 : 0)));
      padY = Math.max(cp, clamp(Math.round(avail * 0.018), 8, 22));
    }
    // the floor navigator on a side of the plan (`floor_slider`, 16-floors), in the middle of it, as large as the card allows:
    // left / right a column, top / bottom a row
    const nav = this._navEl, fs = nav ? floorSide(this._config) : 'left', fRow = fs === 'top' || fs === 'bottom';
    const ngap = nav ? clamp(Math.round(W * 0.018), 14, 30) : 0, availH = (avail || window.innerHeight * 0.8) - 2 * (padY || 16);
    let NV = !nav ? { w: 0, h: 0 } : fRow ? this._sizeNav(W - 2 * padX - sideW - sgap, Math.max(56, availH * 0.24)) : this._sizeNav(Math.round(W * 0.2), availH);
    // the room it takes beside the plan (nw) or above / below it (nh)
    let nw = nav && !fRow ? NV.w + ngap : 0;
    const nh = nav && fRow ? NV.h + ngap : 0;
    // the Home card on the side opposite the floor slider (_dockSide): a column as wide as its words and buttons need, or a
    // row one line high – like the slider, outside the plan
    // (a card too narrow for one more column beside the plan – a column on a laptop: the Home card turns into a row below it)
    const gd = this._gcard?.classList.contains('dock') ? this._gcard : null, dgap = gd ? clamp(Math.round(W * 0.018), 14, 30) : 0;
    let ds = gd ? this._dockSide().side : null;
    // only its buttons: as wide as the slider's column, or as high as the slider's row (without floors: a size of its own)
    const colW = nav && !fRow ? NV.w : clamp(Math.round(W * 0.12), Math.min(130, Math.round(W * 0.2)), 200);
    if ((ds === 'left' || ds === 'right') && W - 2 * padX - nw - sideW - sgap - colW - dgap < W * 0.4) ds = 'bottom';
    const dRow = ds === 'top' || ds === 'bottom';
    if (gd) { gd.classList.toggle('h', dRow); gd.classList.toggle('v', !dRow); }
    const DW = gd && !dRow ? colW : 0;
    const DH = gd && dRow ? (nav && fRow ? Math.round(NV.h * Math.min(1, (W - 2 * padX) / Math.max(1, NV.w))) : clamp(Math.round(availH * 0.1), 56, 72)) : 0;
    // a slider column beside a Home card row: it stays within the plan's height
    if (nav && !fRow && dRow) { NV = this._sizeNav(Math.round(W * 0.2), availH - DH - dgap); nw = NV.w + ngap; }
    // across from a slider of the same kind (column – column, row – row) the Home card matches it: its width, its height, its
    // words as large as the slider's (a row drawn smaller with it, nk)
    const match = !!(gd && nav && fRow === dRow), nk = fRow ? Math.min(1, (W - 2 * padX) / Math.max(1, NV.w)) : 1;
    if (gd) {
      gd.classList.toggle('match', match);
      if (match) gd.style.setProperty('--fz', `${(this._navFz() * nk).toFixed(1)}px`);
      gd.classList.toggle('tall', match ? (dRow ? DH : (NV.h - 22) / 2) >= 84 : dRow && DH >= 84);
    }
    const cw = DW ? DW + dgap : 0, ch = DH ? DH + dgap : 0;
    let pu = (W - 2 * padX - sideW - sgap - nw - cw) / S.w;
    if (screen) pu = Math.min(pu, (avail - 2 * padY - nh - ch) / S.h);
    // the plan grows and shrinks with the space it is given – a wide screen draws it large, a narrow column small
    // (a narrow card – a column on a laptop – may draw it smaller than a quarter, so everything still fits side by side)
    let u = clamp(pu * D, box || W < 900 ? 0.05 : 0.25, 4);
    pu = u / D;
    if (!screen) padY = Math.max(cp, clamp(Math.round(14 * u), 8, 22));
    let sw = S.w * pu, sh = S.h * pu;
    // `fit: screen` (the default): the card takes the whole visible height and the plan sits in its middle – also where
    // the width limits the plan (a tall window, a column), and on every floor alike. `fit: width`: the plan's own height
    const H = avail || Math.round(sh + 2 * padY + nh + ch);
    // navigator, Home card, plan and side column together in the middle of the card (on the right: plan, navigator or Home card,
    // side column)
    let sx = Math.round((W - sw - sideW - sgap - nw - cw) / 2) + (fs === 'left' ? nw : 0) + (ds === 'left' ? cw : 0);
    let sy = Math.round((H - sh - nh - ch) / 2) + (fs === 'top' ? nh : 0) + (ds === 'top' ? ch : 0);
    // the editor keeps plan → screen fixed while rooms are drawn ({ pu, ox, oy }: pixels per cm and where 0 / 0 is)
    if (ev?.fix) {
      pu = ev.fix.pu; u = pu * D;
      sw = S.w * pu; sh = S.h * pu;
      sx = ev.fix.ox + S.x * pu; sy = ev.fix.oy + S.y * pu;
    }
    if (!box && this._h !== H) { this._h = H; this.style.height = `${H}px`; }
    if (side) {
      const g = 13 * u, h = (B[3] - B[1]) * pu - g;
      // in a box the column may not reach past the card's bottom edge (a low box: it gets the card's whole height – less the
      // floor slider's row above or below the plan: the column stays on the plan's side of it, also in a free-size card)
      const above = fs === 'top' || ds === 'top', below = fs === 'bottom' || ds === 'bottom';
      const lo = above ? Math.max(padY, sy - ngap / 2) : padY, hi = below ? Math.min(H - padY, sy + sh + ngap / 2) : H - padY;
      const fit = box || fRow || dRow, sh2 = fit ? Math.min(Math.max(h, 200), hi - lo) : Math.max(h, 200);
      const top = fit ? clamp(sy + (B[1] - S.y) * pu + g / 2 - Math.max(0, (sh2 - h) / 2), lo, hi - sh2) : sy + (B[1] - S.y) * pu + g / 2;
      Object.assign(side.style, { left: `${sx + sw + sgap + (fs === 'right' ? nw : 0) + (ds === 'right' ? cw : 0)}px`, top: `${top.toFixed(1)}px`, width: `${sideW}px`, height: `${sh2.toFixed(1)}px` });
      // (a column lower than its Home card – a low box: drawn smaller, so the card stays inside the column)
      side.style.setProperty('--su', `${clamp(Math.min(sideW / 400, fit ? sh2 / 220 : Infinity), 0.4, 1.7).toFixed(4)}px`);
    }
    // a column in the card's middle height, a row in the middle of the plan's width (inside the card)
    if (nav && fRow) {
      // a row wider than the card (a very narrow one) is drawn smaller; the tiles beside the plan keep out of its band
      const end = W - padX, room = end - padX, k = Math.min(1, room / Math.max(1, NV.w)), rw = NV.w * k;
      const t = fs === 'top' ? sy - ngap - NV.h * k : sy + sh + ngap;
      Object.assign(nav.style, {
        left: `${Math.round(clamp(sx + (sw - rw) / 2, padX, end - rw))}px`, top: `${Math.round(t)}px`,
        transform: k < 1 ? `scale(${k.toFixed(4)})` : '', transformOrigin: k < 1 ? '0 0' : '',
      });
    } else if (nav) {
      const t0 = ds === 'top' ? sy - dgap / 2 : padY, t1 = ds === 'bottom' ? sy + sh + dgap / 2 : H - padY;
      Object.assign(nav.style, { left: `${fs === 'right' ? sx + sw + ngap : sx - ngap - NV.w}px`, top: `${Math.round(clamp((dRow ? t0 + t1 : H) / 2 - NV.h / 2, t0, Math.max(t0, t1 - NV.h)))}px` });
    }
    // the Home card: a column in the card's middle height, a row in the middle of the plan's width (at least wide enough for
    // its words, the strip and the buttons – inside the card)
    if (gd && dRow) {
      // as wide as its buttons need (measured), in the middle of the plan's width
      Object.assign(gd.style, { width: match ? `${Math.round(NV.w * nk)}px` : '', maxWidth: `${Math.round(W - 2 * padX)}px`, height: `${DH}px`, maxHeight: '', top: `${Math.round(ds === 'top' ? sy - dgap - DH : sy + sh + dgap)}px` });
      this._fitGcard();
      const rw = gd.offsetWidth;
      gd.style.left = `${Math.round(clamp(sx + (sw - rw) / 2, padX, W - padX - rw))}px`;
    } else if (gd) {
      Object.assign(gd.style, { left: `${ds === 'right' ? sx + sw + dgap : sx - dgap - DW}px`, top: `${Math.round(H / 2)}px`, width: `${DW}px`, height: match ? `${NV.h}px` : '',
        maxWidth: '', maxHeight: `${Math.round(H - 2 * padY)}px` });
    }
    if (gd) gd.style.setProperty('--ds', `${clamp(W / 1440, 0.82, 1.15).toFixed(3)}`);
    const s = this._root.style;
    s.setProperty('--u', `${u.toFixed(4)}px`);
    s.setProperty('--sw', `${sw.toFixed(1)}px`);
    s.setProperty('--sh', `${sh.toFixed(1)}px`);
    s.setProperty('--sx', `${sx}px`);
    s.setProperty('--sy', `${sy}px`);
    this._u = u;
    this._pu = pu;
    this._lv = { S, pu, sx, sy, H };
    this._placeKnob(true);
    this._placeFloorKnob(true);
    this._fitLabels();
    this._fitBtnTiles();
    this._fitGcard();
    this._depLayout();
    this._tmLayout();
    this._declutter();
  }

  /* a room name that is a little too long for its room gets slightly smaller before it is cut off */
  _fitLabels() { fitText(this.shadowRoot.querySelectorAll('.rl b')); }
  /* the buttons of a tile in as many columns as give them the most room (a tall tile stacks them) */
  _fitBtnTiles() {
    const lab = Math.max(19, 24 * (this._u || 1));
    for (const g of this.shadowRoot.querySelectorAll('.card.bt .bgrid')) {
      const n = g.children.length, W = g.clientWidth, H = g.clientHeight;
      if (!n || !W || !H) continue;
      let best = null;
      for (let c = 1; c <= n; c++) {
        const r = Math.ceil(n / c), k = Math.min((0.8 * W) / c, H / r - lab);
        if (!best || k > best.k + 0.5) best = { c, r, k };
      }
      g.parentElement.style.setProperty('--bc', best.c);
      g.parentElement.style.setProperty('--br', best.r);
    }
  }

  /* Markers of one layer must not cover each other or a room name: overlapping ones are pushed apart
   * (a few relaxation steps, each marker stays in its room and close to its spot). Positions in the config stay. */
  _declutter() {
    const M = this._M, sr = this._stage?.getBoundingClientRect();
    if (!sr?.width || !this._pu) return;
    // (shown scaled in the floor plan editor: measured boxes are converted back)
    const S = M.stage, pu = this._pu, g = 13 * this._u, sc = sr.width / (S.w * pu) || 1;
    const items = [];
    for (const [eid, el] of Object.entries(this._mk)) {
      const e = eid === '__door' ? M.door : M.ents.find((x) => x.entity === eid);
      if (!e?.at) continue;
      const x0 = (e.at[0] - S.x) * pu, y0 = (e.at[1] - S.y) * pu;
      // (a light strip stays where it is mounted: it is long, and the others are not pushed away from it either)
      if (el.classList.contains('hid') || el.classList.contains('strip')) { el.style.left = `${this._G.px(e.at[0])}%`; el.style.top = `${this._G.py(e.at[1])}%`; continue; }
      const rm = M.byRoom[e.room]?.r;
      items.push({ el, e, x0, y0, x: x0, y: y0, r: el.offsetWidth / 2 + 2, room: rm && [(rm[0] - S.x) * pu + g / 2, (rm[1] - S.y) * pu + g / 2, (rm[2] - S.x) * pu - g / 2, (rm[3] - S.y) * pu - g / 2] });
    }
    const boxes = [];
    for (const el of this.shadowRoot.querySelectorAll('.rl b, .rl span')) {
      if (!el.textContent) continue;
      const rg = document.createRange();
      rg.selectNodeContents(el);
      const b = rg.getBoundingClientRect();
      if (b.width) boxes.push([(b.left - sr.left) / sc - 3, (b.top - sr.top) / sc - 2, (b.right - sr.left) / sc + 3, (b.bottom - sr.top) / sc + 2]);
    }
    for (let it = 0; it < 48; it++) {
      let moved = false;
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        const min = a.r + b.r;
        if (d >= min) continue;
        if (d < 0.01) { dx = j % 2 ? 1 : -1; dy = 0.3; d = Math.hypot(dx, dy); }
        const k = (min - d) / 2 / d;
        a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
        moved = true;
      }
      for (const a of items) for (const [l, tp, r, bt] of boxes) {
        const nx = clamp(a.x, l, r), ny = clamp(a.y, tp, bt), dx = a.x - nx, dy = a.y - ny, d = Math.hypot(dx, dy);
        if (d >= a.r) continue;
        if (d < 0.01) { const down = bt - a.y + a.r, right = r - a.x + a.r; if (down < right) a.y += down; else a.x += right; }
        else { a.x += (dx / d) * (a.r - d); a.y += (dy / d) * (a.r - d); }
        moved = true;
      }
      for (const a of items) {
        const lim = a.r * 2.4, vx = a.x - a.x0, vy = a.y - a.y0, v = Math.hypot(vx, vy);
        if (v > lim) { a.x = a.x0 + (vx / v) * lim; a.y = a.y0 + (vy / v) * lim; }
        // stay inside the room
        if (a.room) { const m = a.r * 0.92; a.x = clamp(a.x, a.room[0] + m, Math.max(a.room[0] + m, a.room[2] - m)); a.y = clamp(a.y, a.room[1] + m, Math.max(a.room[1] + m, a.room[3] - m)); }
      }
      if (!moved) break;
    }
    const sw = S.w * pu, sh = S.h * pu;
    for (const a of items) {
      a.el.style.left = `${((a.x / sw) * 100).toFixed(3)}%`;
      a.el.style.top = `${((a.y / sh) * 100).toFixed(3)}%`;
    }
  }

  /* ---------------------------------------------------------------- Interaction */
  _press(el, onTap, onHold, onDouble) {
    let timer, held = false, sx = 0, sy = 0, moved = false, active = false, tapT = 0;
    // with a double tap action a single tap waits a moment for the second one
    const tap = () => {
      if (!onDouble) { onTap(); return; }
      if (tapT) { clearTimeout(tapT); tapT = 0; onDouble(); return; }
      tapT = setTimeout(() => { tapT = 0; onTap(); }, 250);
    };
    el.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      active = true; held = false; moved = false; sx = e.clientX; sy = e.clientY;
      el.classList.add('pressed');
      if (onHold) timer = setTimeout(() => { held = true; el.classList.remove('pressed'); onHold(); }, 480);
    });
    el.addEventListener('pointermove', (e) => { if (active && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { moved = true; clearTimeout(timer); el.classList.remove('pressed'); } });
    const cancel = () => { active = false; clearTimeout(timer); el.classList.remove('pressed'); };
    el.addEventListener('pointerup', (e) => { if (!active) return; const go = !held && !moved; cancel(); if (go) { e.stopPropagation(); tap(); } });
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('pointerleave', cancel);
    el.addEventListener('click', (e) => e.stopPropagation());
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (onHold) { cancel(); onHold(); } });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } });
  }

  _wire() {
    const sr = this.shadowRoot, M = this._M;
    sr.querySelectorAll('.tabs button').forEach((b) => {
      const L = M.layers.find((x) => x.id === b.dataset.tab);
      b.addEventListener('click', () => { this._hideTip(); this._setTab(b.dataset.tab); });
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !this._m) this._showTip(b, this._layerName(L), null, !b.parentElement.classList.contains('h')); });
      b.addEventListener('pointerleave', () => this._hideTip());
    });
    for (const [eid, el] of Object.entries(this._mk)) {
      if (eid === '__door') {
        this._press(el, () => { this._hideTip(); this._openDoor(el); });
        el.addEventListener('pointerenter', () => this._showTip(el, M.door.name || t('frontDoor'), t('open') + ' …'));
        el.addEventListener('pointerleave', () => this._hideTip());
        continue;
      }
      const e = M.ents.find((x) => x.entity === eid), ctx = (own) => ({ entity: e.entity, el, name: this._name(e), own });
      const page = () => this._openDevice(e.entity, el);
      this._press(el, () => this._markerTap(e, el), () => { this._hideTip(); this._act(e.hold, ctx(page)); }, e.dbl && (() => { this._hideTip(); this._act(e.dbl, ctx()); }));
      el.addEventListener('pointerenter', () => this._showTip(el, this._name(e), this._valueText(e)));
      el.addEventListener('pointerleave', () => this._hideTip());
    }
    this._wireOpenings();
    this._wireFloors();
    for (const [k, el] of Object.entries(this._roomEls)) {
      el.addEventListener('click', () => this._roomTap(k));
      el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this._roomTap(k); } });
    }
    sr.querySelector('.scrim').addEventListener('click', () => this._closePop());
    this._root.addEventListener('pointerdown', (e) => {
      if (this._menu.classList.contains('open') && !e.composedPath().some((n) => n === this._menu || n === this._menuAnchor)) this._closeMenu();
    });
    if (!this._onKey) {
      this._onKey = (e) => {
        if (e.key !== 'Escape' || !this.isConnected || !this._root) return;
        if (this._menu.classList.contains('open')) this._closeMenu(); else this._closePop();
      };
    }
    window.removeEventListener('keydown', this._onKey);
    window.addEventListener('keydown', this._onKey);
  }

  /* A tap on a device on the plan: its tap_action, else what fits the device – lamps and switches toggle, covers go up or
   * down, scenes and buttons run, the rest opens its room (or Home Assistant's info dialog) */
  _markerTap(e, el) { this._act(e.tap, { entity: e.entity, el, name: this._name(e), own: () => this._markerOwn(e, el) }); }
  _markerOwn(e, el) {
    const d = domainOf(e.entity);
    if (e.kind === 'light') { this._toggleLamp(e); return; }
    if (e.kind === 'cover') { this._hideTip(); this._coverToggle(e.entity); this._ripple(el); return; }
    if (e.kind === 'media' || e.kind === 'climate' || d === 'lock' || d === 'sensor' || d === 'binary_sensor' || d === 'camera' || d === 'alarm_control_panel') {
      this._hideTip();
      this._openDevice(e.entity, el, true);
      return;
    }
    if (TOGGLE_DOMAINS.includes(d) || PRESS_DOMAINS.includes(d)) { this._toggleAny(e.entity, el); return; }
    this._openDevice(e.entity, el, true);
  }

  /* "toggle" for any entity – with the same instant feedback as a tap on the plan */
  _toggleAny(eid, el) {
    const st = this._hass.states[eid], d = domainOf(eid);
    const e = this._M.ents.find((x) => x.entity === eid) || { entity: eid, kind: kindOf(eid, st) };
    if (unavailable(st)) { this._toast(t('notReachable', this._name(e))); return; }
    // a lamp switched from somewhere else (a tile's button): the feedback there, not on the plan
    if (d === 'light') { this._toggleLamp(e, el && el !== this._mk[eid] ? el : null); return; }
    if (d === 'cover') { this._hideTip(); this._coverToggle(eid); this._ripple(el); return; }
    if (PRESS_DOMAINS.includes(d)) {
      this._ripple(el);
      this._pressEntity(eid).then(() => this._toast(t(d === 'scene' ? 'activated' : 'started', this._name(e)))).catch(() => {});
      return;
    }
    if (d === 'lock') { this._ripple(el); this._call('lock', st.state === 'locked' ? 'unlock' : 'lock', { entity_id: eid }).catch(() => {}); return; }
    if (!TOGGLE_DOMAINS.includes(d)) { this._ripple(el); this._call('homeassistant', 'toggle', { entity_id: eid }).catch(() => {}); return; }
    const want = !isOn(st);
    this._optimistic[eid] = { on: want, until: Date.now() + 2500 };
    this._kickOptimistic();
    if (want && el?.classList.contains('dev')) this._ignite(el); else this._ripple(el);
    if (el && this._mk[eid] === el) this._showTip(el, this._name(e), want ? t('on') : t('off'));
    this._call('homeassistant', want ? 'turn_on' : 'turn_off', { entity_id: eid }).catch(() => { this._optimistic = {}; this._update(true); });
  }

  /* An action in Home Assistant's schema. The card runs the usual ones itself (with its own feedback), anything else
   * (assist …) goes to Home Assistant as `hass-action`. No action: the card's own behaviour (`own`). */
  _act(a, { entity, el, name, own } = {}) {
    if (!a) { own?.(); return; }
    const eid = a.entity || entity, conf = a.confirmation;
    if (conf && !a.confirmed && !(conf.exemptions || []).some((x) => x?.user && x.user === this._hass?.user?.id)) {
      // asked in the card's own menu, next to what was tapped
      const n = name || (eid ? this._nameOf(eid) : t('action')), st = this._hass.states[eid], lock = a.action === 'toggle' && domainOf(eid) === 'lock';
      const text = conf.text || (lock ? t(st?.state === 'locked' ? 'confirmUnlock' : 'confirmLock', n) : a.action === 'toggle' ? t(isOn(st) ? 'confirmOff' : 'confirmOn', n) : t('confirmAction', n));
      const go = lock ? t(st?.state === 'locked' ? 'unlock' : 'lock') : a.action === 'toggle' ? t(isOn(st) ? 'turnOff' : 'turnOn') : t('run');
      this._hideTip();
      this._openMenu(el?.isConnected ? el : this._root, [{ ask: text }, { label: go, icon: 'check', onClick: () => this._act({ ...a, confirmed: true }, { entity, el, name }) }, { label: t('cancel'), icon: 'close' }]);
      return;
    }
    switch (a.action) {
      case 'none': return;
      case 'toggle': if (eid) this._toggleAny(eid, el); return;
      case 'more-info': if (eid) this._openDevice(eid, el, true); return;
      case 'navigate': if (a.navigation_path) this._navigate(a.navigation_path, a.navigation_replace); return;
      case 'url': if (a.url_path) window.open(a.url_path, '_blank', 'noopener'); return;
      case 'perform-action': case 'call-service': {
        const [d, sv] = String(a.perform_action || a.service || '').split('.');
        if (!d || !sv) return;
        this._ripple(el);
        this._call(d, sv, a.data || a.service_data || {}, a.target).catch(() => {});
        return;
      }
      case 'fire-dom-event': fire(this, 'll-custom', a); return;
      default: fire(this, 'hass-action', { config: { entity: eid, tap_action: a }, action: 'tap' });
    }
  }
  /* a room's link: a web address opens in a new tab, everything else is a path of Home Assistant's own (a dashboard view) */
  _openLink(link) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(link)) { window.open(link, '_blank', 'noopener'); return; }
    this._navigate(link.startsWith('/') || link.startsWith('#') || link.startsWith('?') ? link : `/${link}`);
  }
  _navigate(path, replace) {
    const r = this._reduced; this._reduced = true; this._closePop(); this._reduced = r;
    history[replace ? 'replaceState' : 'pushState'](null, '', path);
    window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: !!replace } }));
  }
  _pressEntity(eid) {
    const d = domainOf(eid);
    if (d === 'button' || d === 'input_button') return this._call(d, 'press', { entity_id: eid });
    return this._call(d, 'turn_on', { entity_id: eid });
  }
  _kickOptimistic() {
    clearTimeout(this._optT);
    this._optT = setTimeout(() => { this._optimistic = {}; this._update(true); }, 2600);
    this._update(true);
  }

  _layer(id = this._tab) { return this._M.layers.find((l) => l.id === id) || this._M.layers[0]; }
  _layerName(L) {
    if (!L) return '';
    return L.name || (L.type === 'custom' ? t('layer') : t(`layer_${L.type}`));
  }
  _ents(L, kind) { return this._M.ents.filter((e) => inLayer(L, e) && (!kind || e.kind === kind)); }
  _roomEnts(k, L, kind) { return this._ents(L, kind).filter((e) => e.room === k); }
  _roomHas(k, L) {
    if (!k || !L) return false;
    if (L.type === 'vacuum') return true;
    if (this._roomEnts(k, L).length) return true;
    if (L.kinds.has('door') && this._M.door?.room === k) return true;
    return L.kinds.has('light') && (this._M.byRoom[k]?.helpers || []).length > 0;
  }

  _roomTap(k) {
    const L = this._layer();
    if (L.type === 'vacuum') { this._vacRoomTap(k); return; }
    // a room with a link opens it: a dashboard view in the pop-up (in place of one that is open), a web address in a new tab
    const link = this._M.byRoom[k]?.link;
    if (link) this._openView(link, k);
  }

  _call(domain, service, data, target) {
    let p;
    try { p = Promise.resolve(target ? this._hass.callService(domain, service, data, target) : this._hass.callService(domain, service, data)); } catch (e) { p = Promise.reject(e); }
    return p.catch((e) => { this._toast(t('error', e?.message || e)); throw e; });
  }
  _toggle(entity) { return this._call(domainOf(entity) === 'light' ? 'light' : 'homeassistant', 'toggle', { entity_id: entity }).catch(() => {}); }
  _setBri(entity, v) {
    return (v <= 0 ? this._call('light', 'turn_off', { entity_id: entity }) : this._call('light', 'turn_on', { entity_id: entity, brightness_pct: v })).catch(() => {});
  }

  /* Tap a lamp on the plan: switches visibly at once, the real state follows from Home Assistant */
  _toggleLamp(l, from) {
    const st = this._hass.states[l.entity];
    if (unavailable(st)) { this._toast(t('notReachable', this._name(l))); return; }
    const want = !isOn(st);
    this._optimistic[l.entity] = { on: want, until: Date.now() + 2500 };
    this._kickOptimistic();
    const el = from || this._mk[l.entity];
    if (want && el) this._ignite(el); else if (from) this._ripple(from);
    if (el && !from) this._showTip(el, this._name(l), want ? (dimmable(st) && st.attributes.brightness ? `${Math.round(st.attributes.brightness / 2.55)} %` : t('on')) : t('off'));
    this._call('light', want ? 'turn_on' : 'turn_off', { entity_id: l.entity }).catch(() => { this._optimistic = {}; this._update(true); });
  }

  /* Switch-on effect: the disc springs, a soft ring of light runs outwards */
  _ignite(el) {
    if (this._reduced || !el) return;
    el.querySelector('.disc')?.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1)' }], { duration: SPRINGS.pop.ms, easing: ease('pop', 'ease-out') });
    // (along a light strip: the ring of light grows to its sides, hardly past its ends)
    const strip = el.classList.contains('strip');
    el.querySelector('.rip')?.animate([{ transform: strip ? 'scale(.98, .9)' : 'scale(.9)', opacity: 0.7 }, { transform: strip ? 'scale(1.06, 4)' : 'scale(2.7)', opacity: 0 }], { duration: 950, easing: 'cubic-bezier(.15, .7, .25, 1)' });
  }
  _ripple(el) {
    if (this._reduced || !el) return;
    const disc = el.querySelector('.disc');
    (disc || el).animate([{ transform: disc ? 'scale(.86)' : 'scale(.97)' }, { transform: 'scale(1)' }], { duration: SPRINGS.pop.ms, easing: ease('pop', 'ease-out') });
  }

  /* state with the optimistic switch applied */
  _st(eid) {
    const st = this._hass?.states?.[eid];
    const o = this._optimistic[eid];
    if (o && o.until > Date.now() && isOn(st) !== o.on) return { ...st, state: o.on ? 'on' : 'off', attributes: { ...(st?.attributes || {}) } };
    return st;
  }
  /* entity name without the room name in front ("Living room Ceiling" → "Ceiling") */
  _name(e) {
    if (e?.name) return e.name;
    const full = this._nameOf(e?.entity), rn = e?.room && this._M?.byRoom[e.room]?.name;
    if (rn) {
      const a = full.toLowerCase(), b = String(rn).toLowerCase();
      if (a === b) return tf(`dom_${domainOf(e.entity)}`, full);
      if (a.startsWith(`${b} `)) { const rest = full.slice(b.length + 1).trim(); return rest.charAt(0).toUpperCase() + rest.slice(1); }
    }
    return full;
  }
  /* without the device's name in front, like Home Assistant's tiles ("Weather station Humidity" → "Humidity") */
  _shortName(eid) {
    const h = this._hass, full = this._nameOf(eid), dev = h?.devices?.[h?.entities?.[eid]?.device_id], dn = dev?.name_by_user || dev?.name;
    if (dn && full.length > dn.length + 1 && full.toLowerCase().startsWith(`${String(dn).toLowerCase()} `)) { const rest = full.slice(dn.length + 1).trim(); return rest.charAt(0).toUpperCase() + rest.slice(1); }
    return this._name({ entity: eid });
  }
  _nameOf(eid) {
    const st = this._hass?.states?.[eid];
    return st?.attributes?.friendly_name || this._hass?.entities?.[eid]?.name || String(eid || '').split('.').pop().replace(/_/g, ' ');
  }

  /* text for tooltips and tiles */
  _valueText(e) {
    const st = this._st(e.entity), d = domainOf(e.entity);
    if (unavailable(st)) return t('offline');
    if (e.kind === 'light') return isOn(st) ? (dimmable(st) ? `${briPct(st)} %` : t('on')) : t('off');
    if (e.kind === 'media') return this._mediaLabel(st);
    if (e.kind === 'cover') return this._coverText(st);
    if (d === 'climate') return this._climText(st);
    return this._stateText(e.entity, st);
  }
  _stateText(eid, st) {
    const d = domainOf(eid), a = st?.attributes || {};
    if (unavailable(st)) return t('offline');
    // a window handle: open / tilted / closed in the card's words
    if (d === 'sensor' && openingSensor(eid, st)) { const o = openState(eid, st); return o === 'tilt' ? t('tilted') : t(o === 'open' ? 'bs_window_on' : 'bs_window_off'); }
    if (d === 'sensor' || (d === 'input_number' || d === 'number')) {
      const v = num(st);
      if (v == null) return String(st.state);
      const dig = Math.abs(v) < 10 && v % 1 ? 1 : a.device_class === 'temperature' ? 1 : 0;
      return `${fmt(v, dig)}${a.unit_of_measurement ? (a.unit_of_measurement === '°C' || a.unit_of_measurement === '°F' ? '°' : ` ${a.unit_of_measurement}`) : ''}`;
    }
    if (d === 'binary_sensor') return tf(`bs_${a.device_class || 'default'}_${isOn(st) ? 'on' : 'off'}`, t(isOn(st) ? 'on' : 'off'));
    if (d === 'lock') return tf(`lock_${st.state}`, st.state);
    if (PRESS_DOMAINS.includes(d)) return isTime(st.state) ? relTime(st.state) : d === 'script' && isOn(st) ? t('running') : '';
    if (['on', 'off'].includes(st.state)) return t(st.state);
    return this._hass.formatEntityState ? this._hass.formatEntityState(st) : String(st.state);
  }

  /* Tooltip above the element – or with side to the right of it (layer bar) */
  _showTip(el, name, value, side) {
    if (this._m || !this._tip) return;
    const tp = this._tip, sr = this._stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (tp.classList.contains('side') !== !!side && !tp.classList.contains('show')) {
      tp.style.transition = 'none'; tp.classList.toggle('side', !!side); void tp.offsetWidth; tp.style.transition = '';
    } else tp.classList.toggle('side', !!side);
    tp.innerHTML = `${esc(name)}${value ? `<small>${esc(value)}</small>` : ''}`;
    tp.style.left = `${(side ? r.right : r.left + r.width / 2) - sr.left}px`;
    tp.style.top = `${(side ? r.top + r.height / 2 : r.top) - sr.top}px`;
    tp.classList.add('show');
  }
  _hideTip() { this._tip?.classList.remove('show'); }

  _toast(text) {
    const tt = this.$('.toast'), r = this.getBoundingClientRect();
    if (!tt) return;
    tt.style.left = `${Math.max(0, r.left) + (Math.min(window.innerWidth, r.right) - Math.max(0, r.left)) / 2}px`;
    setText(tt, text);
    clearTimeout(this._toastT);
    clearTimeout(this._toastH);
    // in the top layer, above an open pop-up (shown again: on top of the pop-up opened since)
    if (TOP_LAYER && !tt.matches(':popover-open')) { tt.classList.remove('show'); topShow(tt); void tt.offsetWidth; } else topShow(tt);
    tt.classList.add('show');
    this._toastT = setTimeout(() => { tt.classList.remove('show'); this._toastH = setTimeout(() => topHide(tt), 600); }, 2800);
  }

  /* ---------------------------------------------------------------- Layers */
  _setTab(tab) {
    if (tab === this._tab) return;
    this._tab = tab;
    this._save();
    this._closeMenu();
    this._hideTip();
    this._applyTab(true);
  }

  _applyTab(animate) {
    const L = this._layer();
    this._root.dataset.tab = L.id;
    this._root.dataset.type = L.type;
    this._root.dataset.glow = L.kinds.has('light') ? 'full' : 'dim';
    this.shadowRoot.querySelectorAll('.tabs button').forEach((b) => { const a = b.dataset.tab === L.id; b.classList.toggle('act', a); b.setAttribute('aria-selected', a); });
    for (const [eid, el] of Object.entries(this._mk)) {
      const show = eid === '__door' ? L.kinds.has('door') : inLayer(L, this._M.ents.find((e) => e.entity === eid));
      el.classList.toggle('hid', !show);
      el.tabIndex = show ? 0 : -1;
    }
    for (const [k, el] of Object.entries(this._roomEls)) el.classList.toggle('idle', L.type !== 'vacuum' && !this._M.byRoom[k]?.link);
    this._placeKnob(!animate);
    this._gapKind = null;
    this._depSync();
    this._tmSync();
    this._depInert(VIEW_TYPES.includes(L.type));
    this._depShow();
    if (this._hass) { this._renderGap(); this._updClean(); this._updRobot(); this._updAmbient(); this._updRooms(); }
    // (before the next frame is drawn: measured once the layer's markers and labels are all in place)
    this._declSoon();
  }
  _declSoon() {
    if (!this._declRaf) this._declRaf = requestAnimationFrame(() => { this._declRaf = 0; this._guard('declutter', () => this._declutter()); });
  }

  _placeKnob(instant) {
    const b = this.shadowRoot.querySelector(`.tabs button[data-tab="${CSS.escape(this._tab || '')}"]`), k = this.$('.tabs .knob');
    if (!b || !k) return;
    if (instant) k.style.transition = 'none';
    if (k.parentElement.classList.contains('h')) { k.style.height = ''; k.style.width = `${b.offsetWidth}px`; k.style.transform = `translateX(${b.offsetLeft}px)`; }
    else { k.style.width = ''; k.style.height = `${b.offsetHeight}px`; k.style.transform = `translateY(${b.offsetTop}px)`; }
    if (instant) { void k.offsetWidth; k.style.transition = ''; }
  }

  /* ---------------------------------------------------------------- Updates */
  _update(force) {
    const h = this._hass;
    if (!h || !this._built || !this._root) return;
    const changed = force || this._watch.some((id) => h.states[id] !== this._last[id]);
    if (!changed) return;
    if (this._openSig() !== this._opSig) { this._rebuild(); return; }
    this._watch.forEach((id) => { this._last[id] = h.states[id]; });
    this._useLang();
    this._updLights();
    this._updMarkers();
    this._updRooms();
    this._updFloorNav();
    this._updAmbient();
    this._renderGap();
    this._updSide();
    this._updClean();
    this._updRobot();
    this._upd.forEach((f) => f());
    this._depShow();
    if (!this._decl) { this._decl = true; this._declSoon(); }
  }

  _updLights() {
    const sr = this.shadowRoot;
    for (const l of this._M.ents) {
      if (l.kind !== 'light') continue;
      const st = this._st(l.entity);
      const on = isOn(st), b = on ? briPct(st) : 0, rgb = lightRgb(l, st), dim = dimmable(st);
      if (this._mk[l.entity]) this._updLampEl(l, this._mk[l.entity]);
      const o = (0.5 + 0.5 * (dim ? b / 100 : 1)).toFixed(2);
      this._lcSet(l.entity, on, rgb, +o);
      const q = CSS.escape(l.entity);
      for (const g of sr.querySelectorAll(`.rgl [data-e="${q}"], .glows [data-e="${q}"], .olights [data-e="${q}"]`)) {
        if (g.style.getPropertyValue('--c') !== rgb.join(',')) g.style.setProperty('--c', rgb.join(','));
        if (g.style.getPropertyValue('--o') !== o) g.style.setProperty('--o', o);
        if (g.classList.contains('on') !== on) g.classList.toggle('on', on);
      }
    }
    this._shown = true;
  }
  /* a lamp's glass button: in its colour when on, the ring shows the brightness */
  _updLampEl(l, el) {
    const st = this._st(l.entity), on = isOn(st), b = on ? briPct(st) : 0, rgb = lightRgb(l, st), dim = dimmable(st);
    const wasOn = el.classList.contains('on');
    el.classList.toggle('on', on);
    el.classList.toggle('na', unavailable(st));
    el.classList.toggle('dk', on && lum(rgb) < 0.5);
    el.style.setProperty('--c', rgb.join(','));
    el.style.setProperty('--cl', lighten(rgb, 0.42).join(','));
    // (a strip has no ring: its brightness is how bright the bar glows)
    const c = el.querySelector('.ring circle');
    if (c) {
      c.setAttribute('stroke-dasharray', on && dim ? `${b} 100` : '0 100');
      c.style.opacity = on && dim ? '1' : '0';
    } else el.style.setProperty('--o', (0.55 + 0.45 * (dim ? b / 100 : 1)).toFixed(2));
    el.setAttribute('aria-pressed', on);
    if (on && !wasOn && this._shown) this._ignite(el);
  }

  /* media, door, climate, covers and other devices on the plan */
  _updMarkers() {
    const sr = this.shadowRoot, h = this._hass;
    for (const e of this._M.ents) {
      const el = this._mk[e.entity];
      if (e.kind === 'media') {
        const st = h.states[e.entity], playing = st?.state === 'playing', active = this._mediaOn(st);
        if (el) {
          el.classList.toggle('on', playing || st?.state === 'paused');
          el.style.setProperty('--c', '150,185,255');
          el.style.setProperty('--cl', '220,232,255');
          el.classList.toggle('na', unavailable(st));
        }
        this._lcSet(e.entity, active, null, playing ? 0.9 : 0.5);
        for (const g of sr.querySelectorAll(`[data-tvglow][data-e="${CSS.escape(e.entity)}"]`)) {
          g.classList.toggle('on', active);
          g.style.setProperty('--o', playing ? '0.9' : '0.5');
        }
        sr.querySelector(`.room[data-room="${CSS.escape(e.room || '')}"] .fu.tv`)?.classList.toggle('on', active);
        continue;
      }
      if (!el) { if (e.kind === 'cover') this._updCoverWindows(e); continue; }
      // (a lamp's button is _updLights': here it took the colour of a switch, a warm yellow, whatever the lamp's colour)
      if (e.kind === 'light') continue;
      this._updDevEl(e, el);
    }
    this._updOpenings();
    // front door: shows as opened for a minute
    const door = this._mk.__door, M = this._M;
    if (M.door) {
      // by the browser's clock (_pressAge) – Home Assistant's may be a little ahead
      const age = M.door.open ? this._pressAge(M.door.open) : Infinity;
      const open = age < OPENER_MS || ['open', 'opening'].includes(h.states[M.door.lock]?.state);
      if (door) {
        door.classList.toggle('open', open);
        door.style.setProperty('--c', open ? '48,209,88' : '255,255,255');
        const ic = door.querySelector('.ic');
        if (ic && ic.dataset.o !== String(open)) { ic.outerHTML = icon(open ? 'doorOpen' : 'door'); door.querySelector('.ic').dataset.o = String(open); }
      }
      sr.querySelector('.win.fd')?.classList.toggle('open', open);
      clearTimeout(this._doorT);
      if (open && age < OPENER_MS) this._doorT = setTimeout(() => this._update(true), OPENER_MS - age + 250);
    }
  }

  /* a device's glass button (not a lamp): a reading for thermostats and sensors, position for covers, on / off for the rest */
  _updDevEl(e, el) {
    if (e.kind === 'media') {
      const st = this._hass.states[e.entity];
      el.classList.toggle('on', st?.state === 'playing' || st?.state === 'paused');
      el.style.setProperty('--c', '150,185,255');
      el.style.setProperty('--cl', '220,232,255');
      el.classList.toggle('na', unavailable(st));
    } else if (e.kind === 'climate' && el.classList.contains('val')) this._updClimMarker(e, el);
    else if (e.kind === 'cover') this._updCoverMarker(e, el);
    else this._updOtherMarker(e, el);
  }

  /* 'tv' | 'speaker' | null – from the device class, else from the name (an Apple TV has no device class) */
  _mediaKind(id) {
    const st = this._hass.states[id], dc = st?.attributes?.device_class;
    if (dc === 'tv') return 'tv';
    if (dc === 'speaker' || dc === 'receiver') return 'speaker';
    const dev = this._hass.devices?.[this._hass.entities?.[id]?.device_id];
    const txt = `${id} ${st?.attributes?.friendly_name || ''} ${dev?.model || ''}`.toLowerCase();
    if (/(^|[^a-z])tv([^a-z]|$)|television|fernseh|oled|bravia|webos|chromecast|fire ?tv|roku|shield/.test(txt)) return 'tv';
    if (/speaker|lautsprecher|sonos|homepod|echo|nest (audio|mini)|receiver|soundbar|avr/.test(txt)) return 'speaker';
    return null;
  }
  _mediaOn(st) { return !!st && ['playing', 'paused', 'on', 'idle', 'buffering'].includes(st.state); }
  _mediaLabel(st) {
    if (unavailable(st)) return t('offline');
    return { playing: t('playing'), paused: t('paused'), idle: t('ready'), on: t('on'), off: t('off'), standby: t('standby'), buffering: t('playing') }[st.state] || st.state;
  }

  _updOtherMarker(e, el) {
    const st = this._st(e.entity), d = domainOf(e.entity), a = st?.attributes || {};
    let on = false, c = [255, 214, 150];
    if (TOGGLE_DOMAINS.includes(d)) { on = isOn(st); c = d === 'fan' ? [120, 220, 255] : d === 'humidifier' ? [110, 200, 255] : [255, 214, 120]; }
    else if (d === 'binary_sensor') { on = isOn(st); c = ['motion', 'occupancy', 'presence'].includes(a.device_class) ? [120, 200, 255] : [255, 170, 70]; }
    else if (d === 'lock') { on = ['unlocked', 'open', 'opening', 'jammed'].includes(st?.state); c = st?.state === 'jammed' ? [255, 90, 70] : [255, 170, 70]; }
    else if (d === 'alarm_control_panel') { on = String(st?.state).startsWith('armed') || st?.state === 'triggered'; c = st?.state === 'triggered' ? [255, 80, 60] : [48, 209, 88]; }
    else if (d === 'script') { on = isOn(st); c = [120, 200, 255]; }
    el.classList.toggle('on', on);
    el.classList.toggle('na', unavailable(st));
    el.classList.toggle('dk', on && lum(c) < 0.55);
    el.style.setProperty('--c', c.join(','));
    el.style.setProperty('--cl', lighten(c, 0.5).join(','));
    if (!e.icon) {
      const ic = this._autoIcon(e.entity, st);
      if (el.dataset.ic !== ic) { el.dataset.ic = ic; el.querySelector('.ic')?.remove(); el.insertAdjacentHTML('beforeend', icon(ic)); }
    }
  }

  _updRooms() {
    const L = this._layer();
    for (const [k, el] of Object.entries(this._roomEls)) {
      const ls = this._M.ents.filter((e) => e.kind === 'light' && e.room === k && e.at);
      const onL = ls.filter((l) => isOn(this._st(l.entity)));
      el.classList.toggle('lit', onL.length > 0);
      if (onL.length) {
        const c = onL.map((l) => lightRgb(l, this._st(l.entity))).reduce((a, c2) => a.map((v, i) => v + c2[i] / onL.length), [0, 0, 0]).map(Math.round);
        el.style.setProperty('--lc', c.join(','));
      }
      const tc = this._roomClimate(k);
      el.classList.toggle('tt', tc.t != null);
      if (tc.t != null) el.style.setProperty('--tc', tempRgb(tc.t).join(','));
      let s = '';
      const temp = tc.t != null ? `${fmt(tc.t, 1)}°` : '';
      if (L.type === 'vacuum') s = this._roomCleanLabel(k);
      else if (L.type === 'home') {
        // lights and climate together: "21.5° · 2 on"
        const lit = this._roomEnts(k, L, 'light');
        s = [temp, lit.length ? (onL.length ? t('nOn', onL.length) : t('off')) : ''].filter(Boolean).join(' · ');
      } else if (L.type === 'climate') s = [tc.t != null ? `${fmt(tc.t, 1)}°` : '', tc.h != null ? `${Math.round(tc.h)} %` : ''].filter(Boolean).join(' · ');
      else if (L.type === 'cover') s = this._roomCoverLabel(k, L);
      else if (L.type === 'light') {
        const lit = this._roomEnts(k, L, 'light');
        if (lit.length) s = onL.length ? t('nOn', onL.length) : t('off');
      } else if (!VIEW_TYPES.includes(L.type)) s = this._roomCustomLabel(k, L);
      setText(el.querySelector('.rl span'), s);
    }
  }

  _updAmbient() {
    const h = this._hass;
    let w = 0;
    for (const l of this._M.ents) {
      if (l.kind !== 'light') continue;
      const st = this._st(l.entity);
      if (isOn(st)) w += 0.22 + 0.2 * (dimmable(st) ? briPct(st) / 100 : 1);
    }
    const sun = h.states['sun.sun'];
    const el = sun?.attributes?.elevation ?? (sun?.state === 'above_horizon' ? 20 : -20);
    const day = clamp((el + 4) / 16, 0, 1);
    this._root.style.setProperty('--warm', clamp(w, 0, 1).toFixed(2));
    this._root.style.setProperty('--day', day.toFixed(2));
    // daylight colour: low sun warm, otherwise cool white; clouds dampen
    const clouds = { cloudy: 0.55, rainy: 0.6, pouring: 0.7, fog: 0.65, 'lightning-rainy': 0.7, snowy: 0.5, 'snowy-rainy': 0.6, partlycloudy: 0.25 }[h.states[this._M.weather]?.state] ?? 0.1;
    const warmSun = clamp(1 - (el - 2) / 14, 0, 1);
    this._root.style.setProperty('--dlc', lerp3([226, 236, 255], [255, 196, 140], warmSun).map(Math.round).join(','));
    this._root.style.setProperty('--dli', (day * (1 - clouds * 0.6)).toFixed(2));
    if (!this._gcard) return;
    const L = this._layer(), lit = this._M.ents.some((l) => l.kind === 'light' && isOn(this._st(l.entity)));
    const tint = L.type === 'vacuum' || VIEW_TYPES.includes(L.type) ? ['30, 52, 92', '20, 30, 58']
      : L.type === 'climate' || (L.type === 'home' && !lit) ? this._climTint()
        : L.type === 'cover' ? ['44, 54, 72', '28, 32, 44']
          : lit && L.kinds.has('light') ? ['112, 72, 54', '92, 52, 36'] : ['46, 46, 54', '30, 30, 36'];
    this._gcard.style.setProperty('--g1', tint[0]);
    this._gcard.style.setProperty('--g2', tint[1]);
  }

  /* ---------------------------------------------------------------- Layer card */
  _renderGap() {
    if (!this._gcard) return;
    const L = this._layer(), kind = `${L.id}`;
    if (this._gapKind !== kind) {
      this._gapKind = kind;
      this._gapUpd = [];
      this._gcard.innerHTML = '';
      const v = L.type === 'vacuum' ? this._cleanGap(this._gapUpd) : L.type === 'climate' ? this._climateGap(L, this._gapUpd)
        : L.type === 'cover' ? this._coverGap(L, this._gapUpd) : L.type === 'light' || L.type === 'home' ? this._lightGap(L, this._gapUpd)
          : VIEW_TYPES.includes(L.type) ? this._depGap() : this._customGap(L, this._gapUpd);
      this._gcard.append(v);
    }
    this._gapUpd.forEach((f) => f());
    // (measured again only when what it shows changed: a new size goes through _layout. Measuring makes the browser lay
    // out the card at once – on every update of Home Assistant that was most of the time an update took)
    // (and once a frame at most, before it is drawn: several updates in a row are measured once)
    if (this._fitSig !== this._gcardSig() && !this._fitRaf) {
      this._fitRaf = requestAnimationFrame(() => { this._fitRaf = 0; if (this._fitSig !== this._gcardSig()) this._guard('fit', () => { this._fitGcard(); this._gcardTitles(); }); });
    }
    this._gcardTitles();
  }
  /* round buttons (small, mini – or too little room for the words): the words as tooltip */
  _gcardTitles() {
    if (this._gcard?.matches('.cmp, .fi')) for (const b of this._gcard.querySelectorAll('.gbtn')) { const s = b.textContent.trim(); if (b.title !== s) { b.title = s; b.setAttribute('aria-label', s); } }
  }
  /* The layer card keeps what it shows legible in the room it really has: what does not fit goes, step by step –
   * normal: the subtitle, then the strip, then the heading; small: the strip, then the heading; mini: the heading.
   * Buttons too narrow for their words show only their icon. */
  _gcardSig() { const g = this._gcard; return g ? `${g.className.replace(/\b(f[123]|fi)\b/g, '')}|${g.getAttribute('style')}|${g.innerHTML}` : ''; }
  _fitGcard() {
    const g = this._gcard, v = g?.firstElementChild;
    if (v && g.clientHeight) this._fitGcard2(g, v);
    this._fitSig = this._gcardSig();
  }
  _fitGcard2(g, v) {
    // beside the plan: a row gives up the strip, then the buttons' words; a column the subtitle, the strip, the words
    if (g.classList.contains('dock')) {
      g.classList.remove('f1', 'f2', 'f3', 'fi');
      const row = g.classList.contains('h'), over = () => (row ? v.scrollWidth > v.clientWidth + 1 : g.scrollHeight > g.clientHeight + 1)
        || [...g.querySelectorAll('.gbtn > span, .gt b')].some((s) => s.scrollWidth > s.clientWidth + 1);
      for (const c of row ? ['f2', 'fi'] : ['f1', 'f2', 'fi']) { if (!over()) break; g.classList.add(c); }
      return;
    }
    g.classList.remove('f1', 'f2', 'f3', 'fi');
    for (const c of ['f1', 'f2', 'f3']) { if (v.scrollHeight <= v.clientHeight + 1) break; g.classList.add(c); }
    if ([...g.querySelectorAll('.gbtn > span')].some((s) => s.scrollWidth > s.clientWidth + 1)) g.classList.add('fi');
  }

  _lightGap(L, upd) {
    const lights = [...this._ents(L, 'light'), ...(L.type === 'home' ? this._M.homeLights || [] : [])], clim = L.type === 'home' ? this._ents(L, 'climate') : [];
    const v = mk('div', `gv${clim.length ? ' sub' : ''}`, `<div class="gk"><span>${esc(this._layerName(L))}</span></div>
      <div class="gt"><b></b><span class="w"></span></div>${clim.length ? '<div class="gs"></div>' : ''}
      <div class="segs">${lights.map((l) => `<i data-e="${esc(l.entity)}"></i>`).join('')}</div>
      <div class="gbtns"><button class="gbtn glass modes" aria-haspopup="menu">${icon('sparkle')}<span>${esc(t('modes'))}</span>${icon('chevU', 'sm')}</button><button class="gbtn white off">${icon('power')}<span>${esc(t('allOff'))}</span></button></div>`);
    const modes = v.querySelector('.modes');
    modes.addEventListener('click', () => (this._menuAnchor === modes && this._menu.classList.contains('open') ? this._closeMenu() : this._openModes(modes)));
    v.querySelector('.off').addEventListener('click', () => this._allOff(lights.map((l) => l.entity)));
    upd.push(() => {
      const on = lights.filter((l) => isOn(this._st(l.entity)));
      setText(v.querySelector('.gt b'), on.length ? t('lightsOn', on.length) : t('allOffState'));
      const p = this._lightPower(lights);
      setText(v.querySelector('.gt .w'), on.length && p.w ? `${p.est ? '≈ ' : ''}${fmt(p.w, p.w < 10 ? 1 : 0)} W` : '');
      for (const l of lights) {
        const seg = v.querySelector(`.segs i[data-e="${CSS.escape(l.entity)}"]`), st = this._st(l.entity);
        seg.classList.toggle('on', isOn(st));
        seg.style.setProperty('--c', lightRgb(l, st).join(','));
      }
      v.querySelector('.off').disabled = !on.length;
      if (clim.length) setText(v.querySelector('.gs'), this._climSummary(clim));
    });
    return v;
  }

  /* power: measured where sensors exist, otherwise rated power × brightness */
  _lightPower(lights) {
    let w = 0, est = false;
    for (const l of lights) {
      const st = this._st(l.entity);
      if (!isOn(st)) continue;
      const m = l.power ? num(this._hass.states[l.power]) : null;
      if (m != null) w += m;
      else if (l.watt) { w += l.watt * (dimmable(st) ? Math.max(0.12, briPct(st) / 100) : 1); est = true; }
    }
    return { w, est };
  }

  /* switches off everything switchable in the list (lights, switches, fans …) */
  _allOff(eids) {
    const on = eids.filter((id) => isOn(this._st(id)));
    if (!on.length) return;
    for (const id of on) this._optimistic[id] = { on: false, until: Date.now() + 2500 };
    this._kickOptimistic();
    const lights = on.filter((id) => domainOf(id) === 'light'), rest = on.filter((id) => domainOf(id) !== 'light');
    Promise.all([
      lights.length ? this._call('light', 'turn_off', { entity_id: lights }) : null,
      rest.length ? this._call('homeassistant', 'turn_off', { entity_id: rest }) : null,
    ]).then(() => this._toast(t('switchedOff', on.length, lights.length === on.length))).catch(() => { this._optimistic = {}; this._update(true); });
  }

  /* ---------------------------------------------------------------- Info tiles: outside, inside, front door */
  _buildSide() {
    const S = this._stage, W = this._M.widgets, G = this._G;
    this._sideUpd = [];
    const sideTiles = W.side?.tiles || [];
    // (data-w names the tile for the floor plan editor)
    const add = (cls, rect, html, k) => {
      const el = mk('div', `card ${cls}`, html);
      el.dataset.w = k;
      if (rect) { el.setAttribute('style', G.tile(rect)); S.insertBefore(el, this._tip); }
      else this._sideEl.insertBefore(el, this._sideEl.querySelector('.gcard'));
      return el;
    };
    if (W.weather || sideTiles.includes('weather')) {
      const wx = add('wx tap', W.weather, `<div class="k"><span>${esc(t('outside'))}</span><span class="wi"></span></div><div class="bot-row"><div class="v"></div><div class="s"></div></div>`, 'weather');
      wx.setAttribute('role', 'button');
      wx.setAttribute('aria-label', t('weatherForecast'));
      wx.tabIndex = 0;
      this._press(wx, () => this._openWeather(wx));
    }
    if (W.indoor || sideTiles.includes('indoor')) add('in', W.indoor, `<div class="k"><span class="lbl">${esc(t('inside'))}</span>${icon('thermo')}</div><div class="bot-row"><div class="v"></div><div class="s"></div></div>`, 'indoor');
    if (W.door || sideTiles.includes('door')) {
      const dr = add('dr', W.door, `<div class="k"><span>${esc(this._M.door.name || t('frontDoor'))}</span><span class="when"></span></div><div class="dslot"></div>`, 'door');
      const D = this._M.door, slot = dr.querySelector('.dslot');
      if (D.open || (D.lock && lockCanOpen(this._hass?.states?.[D.lock]))) slot.append(this._doorSlide(this._sideUpd, dr.querySelector('.when')));
      else if (D.lock) { slot.append(this._lockRow(this._sideUpd)); this._sideUpd.push(() => { setText(dr.querySelector('.when'), ''); }); }
      else this._sideUpd.push(() => { setText(dr.querySelector('.when'), this._bellText()); });
    }
    this._haCards = [];
    for (const x of this._M.tiles) {
      if (!W[x.id] && !sideTiles.includes(x.id)) continue;
      const el = add(`ct${x.card ? ' hc' : x.btns ? ' bt' : ''}${tileBig(x) ? ' big' : ''}`, W[x.id], x.card ? '<div class="hcw"></div>' : '', x.id);
      el.style.setProperty('--h', x.size[1]);
      if (x.card) this._haCard(x.card, el.querySelector('.hcw'));
      else if (x.btns) this._btnTile(x, el);
      else this._ownTile(x, el);
    }
    if (this._m && this._sideEl) {
      // phone: the tiles under the plan in rows of up to three, Home Assistant cards across the whole width
      const n = sideTiles.length - this._M.tiles.filter((x) => sideTiles.includes(x.id) && tileBig(x)).length;
      this._sideEl.style.setProperty('--mc', n <= 3 ? Math.max(1, n) : n === 4 ? 2 : 3);
      this._sideRows = sideRows(this._M);
    }
  }

  /* An own tile: the first value large, the others below; tap → its tap_action, else the info dialog of the first value */
  _ownTile(x, el) {
    const first = x.ents[0]?.entity || null;
    const name = x.name ?? (first ? this._nameOf(first) : t('tile'));
    el.innerHTML = `<div class="k"><span class="lbl">${esc(name)}</span><span class="ti"></span></div><div class="bot-row"><div class="v"></div><div class="s"></div></div>`;
    const ti = el.querySelector('.ti'), v = el.querySelector('.v'), sub = el.querySelector('.s');
    if (first || x.tap) {
      el.classList.add('tap');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', name);
      el.tabIndex = 0;
      const ctx = (own) => ({ entity: first, el, name, own });
      this._press(el, () => this._act(x.tap, ctx(() => first && this._openDevice(first, el, true))),
        () => this._act(x.hold, ctx(() => first && this._openDevice(first, el))), x.dbl && (() => this._act(x.dbl, ctx())));
    }
    this._sideUpd.push(() => {
      const st = first && this._st(first), ic = x.icon || (first ? this._autoIcon(first, st) : 'widget');
      if (ti.dataset.ic !== ic) { ti.dataset.ic = ic; ti.innerHTML = this._iconHtml(ic); }
      el.classList.toggle('on', !!st && (isOn(st) || ['open', 'playing', 'unlocked', 'heat', 'cool', 'heat_cool', 'cleaning'].includes(st.state)));
      el.classList.toggle('na', !!first && unavailable(st));
      // a number with its unit in smaller type
      const val = first ? this._valueText({ entity: first, kind: kindOf(first, st) }) : '–', m = /^(-?[\d.,]+)(\s?)(.*)$/.exec(val);
      v.innerHTML = m && m[3] && m[3] !== '°' ? `${esc(m[1])}<small>${m[2]}${esc(m[3])}</small>` : esc(val || '–');
      const more = x.ents.slice(1).map((e) => `${e.name || this._shortName(e.entity)} ${this._valueText({ entity: e.entity, kind: kindOf(e.entity, this._st(e.entity)) })}`.trim());
      setText(sub, more.length ? more.join(' · ') : x.ents[0]?.name || (first && x.name != null && this._nameOf(first) !== x.name ? this._nameOf(first) : ''));
    });
  }

  /* An own tile with buttons: the glass buttons of the plan in a grid, as many as the tile's size allows. Each switches its
   * device like on the plan or runs its own action (navigate …); holding opens the device. */
  _btnTile(x, el) {
    const bs = x.btns.slice(0, tileBtnCap(x.size)), cols = Math.max(1, Math.min(bs.length, 3 * x.size[0]));
    el.style.setProperty('--bc', cols);
    el.style.setProperty('--br', Math.max(1, Math.ceil(bs.length / cols)));
    el.innerHTML = `${x.name ? `<div class="k"><span class="lbl">${esc(x.name)}</span>${x.icon ? `<span class="ti">${this._iconHtml(x.icon)}</span>` : ''}</div>` : ''}<div class="bgrid"></div>`;
    const grid = el.querySelector('.bgrid');
    if (!bs.length) { grid.outerHTML = `<div class="hph">${icon('press')}<span>${esc(t('noButtons'))}</span></div>`; return; }
    const items = bs.map((b) => {
      // a device that is on the plan as well keeps its icon and colour temperature from there
      const pe = b.entity && this._M.ents.find((e) => e.entity === b.entity);
      const e = b.entity ? { ...(pe || {}), entity: b.entity, kind: pe?.kind || kindOf(b.entity, this._hass?.states?.[b.entity]), icon: b.icon || pe?.icon || null } : null;
      const name = b.name || (b.entity ? this._shortName(b.entity) : t('button'));
      const btn = mk('button', 'tbtn', `${e ? this._markerHtml(e, true) : `<span class="dev oth tk"><i class="rip"></i><i class="halo"></i><i class="disc"></i>${this._iconHtml(b.icon || 'press')}</span>`}<span class="tbl">${esc(name)}</span>`);
      btn.setAttribute('aria-label', name);
      const knob = btn.firstElementChild, ctx = (own) => ({ entity: b.entity, el: knob, name, own });
      this._press(btn, () => this._act(b.tap, ctx(() => this._tileBtnOwn(b.entity, knob))),
        () => { this._hideTip(); this._act(b.hold, ctx(() => b.entity && this._openDevice(b.entity, knob))); }, b.dbl && (() => this._act(b.dbl, ctx())));
      if (e) {
        btn.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') this._showTip(knob, name, this._valueText(e)); });
        btn.addEventListener('pointerleave', () => this._hideTip());
      }
      grid.append(btn);
      return { e, knob };
    });
    this._sideUpd.push(() => { for (const { e, knob } of items) if (e) { if (e.kind === 'light') this._updLampEl(e, knob); else this._updDevEl(e, knob); } });
  }
  /* a tile's button without an action of its own: switches what can be switched, else shows the device's info */
  _tileBtnOwn(eid, el) {
    if (!eid) return;
    const d = domainOf(eid);
    this._hideTip();
    if (TOGGLE_DOMAINS.includes(d) || PRESS_DOMAINS.includes(d) || d === 'cover') this._toggleAny(eid, el);
    else this._openDevice(eid, el, true);
  }

  /* A Home Assistant card in a glass frame (the card itself stays as it is, only its background goes) */
  _haCard(cfg, box) {
    const ph = () => { box.innerHTML = `<div class="hph">${icon('widget')}<b>${esc(String(cfg.type).replace(/^custom:/, ''))}</b><span>${esc(t('haCardHint'))}</span></div>`; };
    if (!window.loadCardHelpers) { ph(); return; }
    const make = () => window.loadCardHelpers().then((h) => h.createCardElement(cfg)).then((c) => {
      if (box.getRootNode() !== this.shadowRoot) return;
      c.hass = this._hass;
      // a custom card that loads later replaces its error card
      c.addEventListener('ll-rebuild', (ev) => { ev.stopPropagation(); this._haCards = this._haCards.filter((x) => x !== c); make(); }, { once: true });
      box.replaceChildren(c);
      this._haCards.push(c);
    }).catch(ph);
    make();
  }

  _tick() {
    if (this._hass && this._root) this._updSide();
    // departures count down
    if (this._hass && this._root) this._depShow();
  }

  _wxIcon(cond, hour) {
    const night = hour == null ? (this._hass?.states['sun.sun']?.attributes?.elevation ?? 0) < -2 : hour < 7 || hour >= 19;
    const ic = WX_ICON[cond] || 'cloud';
    return ic === 'sun' && night ? 'moon' : ic === 'partly' && night ? 'partlyNight' : ic;
  }

  /* average indoor temperature / humidity of the given entities */
  _climateOf(eids) {
    const h = this._hass, ts = [], hs = [];
    for (const id of eids) {
      const st = h.states[id];
      if (unavailable(st) && domainOf(id) !== 'climate') continue;
      const a = st?.attributes || {}, d = domainOf(id);
      if (d === 'climate' || d === 'humidifier' || d === 'water_heater') {
        if (Number.isFinite(+a.current_temperature) && a.current_temperature !== null) ts.push(+a.current_temperature);
        if (Number.isFinite(+a.current_humidity) && a.current_humidity !== null) hs.push(+a.current_humidity);
      } else if (a.device_class === 'temperature') { const v = num(st); if (v != null) ts.push(v); }
      else if (a.device_class === 'humidity') { const v = num(st); if (v != null) hs.push(v); }
    }
    return { t: avg(ts), h: avg(hs), n: ts.length };
  }
  _roomClimate(k) { return this._climateOf(this._M.ents.filter((e) => e.room === k && e.kind === 'climate').map((e) => e.entity)); }

  _updSide() {
    const h = this._hass, S = this.shadowRoot, M = this._M;
    if (!h || !this._stage) return;
    const wx = S.querySelector('.card.wx'), w = h.states[M.weather];
    if (wx && w) {
      const ic = this._wxIcon(w.state), wi = wx.querySelector('.wi');
      if (wi.dataset.ic !== ic) { wi.dataset.ic = ic; wi.innerHTML = icon(ic); }
      setText(wx.querySelector('.v'), w.attributes.temperature != null ? `${Math.round(w.attributes.temperature)}°` : '–');
      const d = this._fc.daily?.[0];
      const hl = d && d.temperature != null ? ` · ${d.templow != null ? `${Math.round(d.templow)}° / ` : ''}${Math.round(d.temperature)}°` : '';
      setText(wx.querySelector('.s'), `${tf(`wx_${w.state}`, w.state)}${hl}`);
    }
    const inn = S.querySelector('.card.in');
    if (inn) {
      const c = this._climateOf(M.indoor);
      setText(inn.querySelector('.lbl'), c.n > 1 ? t('insideAvg') : t('inside'));
      setText(inn.querySelector('.v'), c.t != null ? `${fmt(c.t, 1)}°` : '–');
      setText(inn.querySelector('.s'), c.h != null ? t('humidityPct', Math.round(c.h)) : t('noReadings'));
    }
    this._sideUpd?.forEach((f) => f());
    if (this._popKind === 'weather') this._upd.forEach((f) => f());
  }

  /* weather forecast (daily for low/high, hourly for the strip) */
  _subscribeForecast() {
    const h = this._hass;
    if (!h?.connection?.subscribeMessage || this._fcSub || !this.isConnected || !this._M?.weather) return;
    const st = h.states[this._M.weather];
    if (!st) return;
    const feat = st.attributes.supported_features || 0;
    this._fcSub = [];
    const sub = (type) => h.connection.subscribeMessage((msg) => { this._fc[type] = msg?.forecast || []; this._updSide(); },
      { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: this._M.weather })
      .then((un) => { if (this._fcSub) this._fcSub.push(un); else Promise.resolve(un()).catch(() => {}); })
      .catch(() => {});
    if (feat & 1) sub('daily');
    if (feat & 2) sub('hourly');
  }
  _unsubscribeForecast() {
    // (unsubscribing answers with a promise – it fails when Home Assistant ended the subscription already)
    (this._fcSub || []).forEach((un) => { try { Promise.resolve(un()).catch(() => {}); } catch (e) { /* never mind */ } });
    this._fcSub = null;
  }
}
const WX_ICON = {
  'clear-night': 'moon', cloudy: 'cloud', fog: 'fog', hail: 'rain', lightning: 'bolt', 'lightning-rainy': 'bolt', partlycloudy: 'partly', pouring: 'rain',
  rainy: 'rain', snowy: 'snow', 'snowy-rainy': 'snow', sunny: 'sun', windy: 'wind', 'windy-variant': 'wind', exceptional: 'bolt',
};
