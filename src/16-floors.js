/* ================================================================== Floors: one card, several storeys, a glass slider to switch
 * floors: [{ id, name, short, default, …any card key }] – listed from the bottom up (basement or ground floor first).
 * A floor shows the card's own configuration with its keys put over it: a floor with its own `rooms`, `entities`, `windows` …
 * replaces them, a floor without `rooms` is the card's own plan (the one the floor plan editor draws). One floor at a time. */

/* the floors of a configuration (only with two or more): id, name and the short label on the slider */
function floorList(cfg) {
  const list = Array.isArray(cfg?.floors) ? cfg.floors.filter((f) => f && typeof f === 'object') : [];
  if (list.length < 2) return [];
  const ids = new Set();
  return list.map((f, i) => {
    let id = String(f.id || slug(f.name) || `floor_${i + 1}`);
    while (ids.has(id)) id += '_';
    ids.add(id);
    const name = String(f.name ?? f.short ?? i);
    return { id, i, name, short: String(f.short ?? floorShort(name)), def: !!f.default };
  });
}
/* what the miniatures' labels show (floor_labels): `short` – the short label beside the miniature (the default), `name` –
 * only the floor's name under it, `both` – the label beside it and the name under it (v0.14's `subtitle`: `name`) */
const FLOOR_LABELS = ['short', 'name', 'both'];
const floorLabels = (cfg) => { const v = cfg?.floor_labels === 'subtitle' ? 'name' : cfg?.floor_labels; return FLOOR_LABELS.includes(v) ? v : 'short'; };
/* where the floor slider with the miniatures goes, always in the middle of that side of the plan:
 * `floor_slider` (laptop, tablet): `left` (the default), `right`, `top` or `bottom`;
 * `mobile: { floor_slider }` (phone): `top` (the default) or `bottom`. v0.19's `auto` is `left` */
const FLOOR_SIDES = ['left', 'right', 'top', 'bottom'], FLOOR_SIDES_M = ['top', 'bottom'];
const floorSide = (cfg) => (FLOOR_SIDES.includes(cfg?.floor_slider) ? cfg.floor_slider : 'left');
const floorSideM = (cfg) => (FLOOR_SIDES_M.includes(cfg?.mobile?.floor_slider) ? cfg.mobile.floor_slider : 'top');
/* "Ground floor" → GF, "Basement" → B, "2" → 2 */
function floorShort(name) {
  if (name.length <= 3) return name;
  const w = name.split(/[\s_-]+/).filter(Boolean);
  return w.slice(0, 2).map((x) => x[0].toUpperCase()).join('');
}
/* the card's configuration as one floor shows it */
function floorConfig(cfg, i) {
  const f = cfg.floors[i] || {};
  const out = { ...cfg };
  for (const [k, v] of Object.entries(f)) if (!['id', 'name', 'short', 'subtitle', 'default'].includes(k)) out[k] = v;
  delete out.floors;
  return out;
}

/* A room's outline (walls upright or lying) moved `inset` inwards on every wall, with rounded corners of radius `rad` – as an
 * SVG path. Each corner moves along both of its walls' inward normals; the radius is at most half of the shorter wall. */
function roundedInset(P, inset, rad) {
  if (!P || P.length < 3) return '';
  const sgn = polyArea2(P) >= 0 ? 1 : -1, N = P.length;
  const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [(-dy / l) * sgn, (dx / l) * sgn]; };
  const Q = P.map((v, i) => {
    const a = P[(i + N - 1) % N], b = P[(i + 1) % N], n1 = nrm(a, v), n2 = nrm(v, b);
    return [v[0] + inset * (n1[0] + n2[0]), v[1] + inset * (n1[1] + n2[1])];
  });
  const f = (v) => +v.toFixed(1);
  let d = '';
  Q.forEach((v, i) => {
    const a = Q[(i + N - 1) % N], b = Q[(i + 1) % N];
    const la = Math.hypot(v[0] - a[0], v[1] - a[1]) || 1, lb = Math.hypot(b[0] - v[0], b[1] - v[1]) || 1, r = Math.min(rad, la / 2, lb / 2);
    const p1 = [v[0] + ((a[0] - v[0]) / la) * r, v[1] + ((a[1] - v[1]) / la) * r], p2 = [v[0] + ((b[0] - v[0]) / lb) * r, v[1] + ((b[1] - v[1]) / lb) * r];
    d += `${i ? 'L' : 'M'}${f(p1[0])} ${f(p1[1])}Q${f(v[0])} ${f(v[1])} ${f(p2[0])} ${f(p2[1])}`;
  });
  return `${d}Z`;
}

const STYLES_F = `
/* the Home card beside the plan, on the side opposite the floor slider: in the slider's glass, only its buttons (Mode, All off) –
 * as wide as the slider's column beside it (buttons stacked), or as high as the slider's row across from it (side by side) */
.gcard.dock { --ds: 1; z-index: 6; padding: 8px; border-radius: 26px; overflow: hidden;
  background: linear-gradient(165deg, rgba(255, 255, 255, .1), rgba(255, 255, 255, .05));
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .13), inset 0 1px 0 rgba(255, 255, 255, .08), 0 10px 30px rgba(0, 0, 0, .25);
  -webkit-backdrop-filter: blur(26px) saturate(160%); backdrop-filter: blur(26px) saturate(160%); }
.gcard.dock .gk, .gcard.dock .gt, .gcard.dock .gs, .gcard.dock .segs, .gcard.dock .prog { display: none !important; }
.gcard.dock > .gv { height: 100%; }
.gcard.dock .gbtns { gap: 6px; margin: 0 !important; height: 100%; }
.gcard.dock .gbtn { flex: 1 1 0; min-width: 0; border-radius: 18px; padding: 0 calc(14px * var(--ds)); font-size: calc(15px * var(--ds)); }
.gcard.dock.fi .gbtn { padding: 0; }
/* a column: the buttons stacked, in the middle of the card's height */
.gcard.dock.v { transform: translateY(-50%); }
.gcard.dock.v > .gv { height: auto; }
.gcard.dock.v .gbtns { flex-direction: column; }
.gcard.dock.v .gbtn { flex: none; height: calc(56px * var(--ds)); }
/* a row: the buttons side by side, as high as the row – a tall row puts the icon above the word, like the slider's floors */
.gcard.dock.h .gbtn { height: 100%; min-width: calc(110px * var(--ds)); }
.gcard.dock.tall .gbtn { flex-direction: column; gap: 6px; }
.gcard.dock.h.tall .gbtn { min-width: calc(120px * var(--ds)); }
.gcard.dock.tall .gbtn .ic { font-size: 1.5em; }
.gcard.dock.tall .gbtn .ic.sm { display: none; }
.m .gcard.dock { padding: 6px; }
.m .gcard.dock.h .gbtn { min-width: 0; }
/* across from the slider (.match): its width and height – the buttons share them – and its words' size (--fz, _navFz) */
.gcard.dock.match { padding: 8px; }
.gcard.dock.match .gbtn { font-size: var(--fz); font-weight: 700; padding: 0 calc(var(--fz) * .7); }
.gcard.dock.match.fi .gbtn { padding: 0; }
.gcard.dock.match.v > .gv { height: 100%; }
.gcard.dock.match.v .gbtn { flex: 1 1 0; height: auto; min-height: 0; }
.gcard.dock.match.h .gbtn { min-width: 0; border-radius: 16px; }
/* Floors: a glass slider – the top floor on top, a white knob springs (or is dragged) to the floor shown */
.floors { position: absolute; z-index: 8; display: flex; flex-direction: column-reverse; gap: calc(4 * var(--u)); padding: max(4px, calc(6 * var(--u)));
  border-radius: 999px; transform: translate(-50%, -50%); touch-action: none; cursor: grab;
  background: linear-gradient(165deg, rgba(255, 255, 255, .1), rgba(255, 255, 255, .05));
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .13), inset 0 1px 0 rgba(255, 255, 255, .08), 0 10px 30px rgba(0, 0, 0, .25);
  -webkit-backdrop-filter: blur(26px) saturate(160%); backdrop-filter: blur(26px) saturate(160%); }
.floors.drag { cursor: grabbing; }
.floors button { position: relative; z-index: 1; display: grid; place-items: center; width: max(38px, calc(60 * var(--u))); height: max(34px, calc(52 * var(--u)));
  border-radius: 999px; cursor: inherit; color: rgba(235, 235, 245, .8); font-weight: 700; font-size: max(13px, calc(18 * var(--u))); letter-spacing: .02em; font-variant-numeric: tabular-nums;
  transition: color .35s ease, background .25s ease, transform .3s var(--snap); }
.floors button b { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0 2px; }
.floors button:not(.act):hover { background: rgba(255, 255, 255, .07); }
.floors button.act { color: #0c0c0e; }
.floors .fknob { position: absolute; z-index: 0; top: 0; left: max(4px, calc(6 * var(--u))); right: max(4px, calc(6 * var(--u))); height: 0; border-radius: 999px;
  background: linear-gradient(180deg, #fff, #ececf0); box-shadow: 0 2px 10px rgba(0, 0, 0, .25), inset 0 -1px 0 rgba(0, 0, 0, .06);
  transition: transform var(--sp-ms) var(--sp), height var(--sp-ms) var(--sp); }
.floors.drag .fknob { transition-duration: .16s; transition-timing-function: ease-out; }
/* lying (on a phone): the lowest floor on the left */
.floors.h { flex-direction: row; }
.floors.h .fknob { top: max(4px, calc(6 * var(--u))); bottom: max(4px, calc(6 * var(--u))); left: 0; right: auto; height: auto; width: 0;
  transition: transform var(--sp-ms) var(--sp), width var(--sp-ms) var(--sp); }
.m .floors button { min-width: 44px; height: 40px; font-size: 14px; }
.root.bare .floors { visibility: hidden !important; }
/* the floor navigator: large, beside the plan (laptop: a column on the left, in the middle of the card's height; phone: a row
 * above the plan) – every floor as a miniature of its plan with the lit rooms glowing like in the big one, next to its label */
.floors.nav { transform: none; z-index: 6; gap: 6px; padding: 8px; border-radius: 26px; }
.floors.nav button { width: auto; height: auto; min-width: 0; display: flex; align-items: center; gap: calc(var(--mw) * .12 + 4px);
  padding: 8px calc(var(--fs) * .8) 8px 8px; border-radius: 18px; font-size: var(--fs); color: rgba(235, 235, 245, .55); }
.floors.nav button.act { color: #fff; }
.floors.nav button b { min-width: 1.6em; text-align: left; padding: 0; }
.floors.nav .fknob { left: 8px; right: 8px; border-radius: 18px; background: rgba(255, 255, 255, .13);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .24), inset 0 1px 0 rgba(255, 255, 255, .12), 0 8px 24px rgba(0, 0, 0, .28); }
.floors.nav.h .fknob { top: 8px; bottom: 8px; left: 0; right: auto; }
.floors.nav.h button { padding: 6px calc(var(--fs) * .7) 6px 6px; border-radius: 16px; }
/* the floor's name under a miniature (floor_labels), as wide as it, in up to two lines */
.floors.nav .fcol { display: flex; flex-direction: column; align-items: center; gap: max(4px, calc(var(--fs) * .3)); flex: none; width: var(--mw); }
.floors.nav .fcol small { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; width: calc(var(--mw) + 12px); margin: 0 -6px;
  font-size: max(11px, calc(var(--fs) * .56)); font-weight: 600; line-height: 1.25; letter-spacing: 0; text-align: center; white-space: normal; overflow-wrap: anywhere; }
.floors.nav.sub button { padding: 8px; }
.floors.nav.sub.h button { padding: 6px; }
.floors.nav.sub .fcol small { font-size: max(12px, calc(var(--fs) * .62)); }
.fmini { display: block; flex: none; width: var(--mw); height: var(--mh); overflow: visible; opacity: .7; transition: opacity .35s ease; }
.floors.nav button.act .fmini, .floors.nav button:hover .fmini { opacity: 1; }
.fmini .mb { fill: rgba(22, 22, 28, .55); }
.fmini .mrim { fill: none; stroke: rgba(255, 255, 255, .22); stroke-width: 1px; vector-effect: non-scaling-stroke; transition: stroke .6s ease; }
.fmini .mroom.lit .mrim { stroke: rgba(var(--lc), .6); }
.fmini .mroom.lit .mb { fill: rgba(28, 26, 24, .6); }
/* the plan's lamp glow (.rgl i): the same gradient and brightness, at the lamp's reach */
.fmini .mg { opacity: 0; transition: opacity .9s ease; }
.fmini .mg.on { opacity: var(--o, 1); }
.fmini radialGradient .s0 { stop-color: rgb(var(--c, 255, 214, 120)); stop-opacity: .74; }
.fmini radialGradient .s1 { stop-color: rgb(var(--c, 255, 214, 120)); stop-opacity: .4; }
.fmini radialGradient .s2 { stop-color: rgb(var(--c, 255, 214, 120)); stop-opacity: .14; }
.fmini radialGradient .s3 { stop-color: rgb(var(--c, 255, 214, 120)); stop-opacity: 0; }
`;

Object.assign(STR.en, { floors: 'Floors' });
Object.assign(STR.de, { floors: 'Etagen' });

Object.assign(GlassFloorplanCard.prototype, {
  /* the floor shown (index), from the viewer's last choice, else the floor marked `default`, else the first */
  _floorIx() {
    const F = floorList(this._config);
    if (!F.length) return null;
    const f = F.find((x) => x.id === this._floor) || F.find((x) => x.def) || F[0];
    this._floor = f.id;
    return f.i;
  },

  _floorHtml(G) {
    const M = this._M, F = M.floors, R = M.widgets.floors, h = M.fopt.h, cur = F[M.floor];
    return `<div class="floors${h ? ' h' : ''}" role="slider" tabindex="0" aria-label="${esc(t('floors'))}" aria-orientation="${h ? 'horizontal' : 'vertical'}"
      aria-valuemin="0" aria-valuemax="${F.length - 1}" aria-valuenow="${M.floor}" aria-valuetext="${esc(cur.name)}" style="${M.fopt.corner ? `left:calc(${G.px(R[0])}% + var(--gap) / 2);top:calc(${G.py(R[1])}% + var(--gap) / 2);transform:none` : G.at(center(R))}"><i class="fknob"></i>
      ${F.map((f) => `<button data-floor="${f.i}" tabindex="-1" class="${f.i === M.floor ? 'act' : ''}" aria-label="${esc(f.name)}"><b>${esc(f.short)}</b></button>`).join('')}</div>`;
  },

  /* where the Home card goes when it is not in the plan: the side opposite the floor slider – laptop: `floor_slider` (also
   * without floors: by default the slider's place is the left, the card's the right), phone: `mobile.floor_slider` */
  _dockSide() {
    const opp = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' };
    const side = opp[this._m ? floorSideM(this._config) : floorSide(this._config)];
    return { side, row: side === 'top' || side === 'bottom' };
  },

  /* the floor navigator (when the slider was not placed by hand): a miniature of every floor next to its label */
  _floorNavHtml() {
    const M = this._M, F = M.floors, B = M.bbox, h = this._m || ['top', 'bottom'].includes(floorSide(this._config)), cur = F[M.floor], mode = floorLabels(this._config);
    const vb = `${B[0]} ${B[1]} ${B[2] - B[0]} ${B[3] - B[1]}`;
    // drawn when its size is known (_drawMinis): rooms with the plan's gaps and rounded corners, lamps with its glow
    const mini = (f) => `<svg class="fmini" data-f="${f.i}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>`;
    this._miniPx = null;
    return `<div class="floors nav${h ? ' h' : ''}${mode === 'name' ? ' sub' : ''}" role="slider" tabindex="0" aria-label="${esc(t('floors'))}" aria-orientation="${h ? 'horizontal' : 'vertical'}"
      aria-valuemin="0" aria-valuemax="${F.length - 1}" aria-valuenow="${M.floor}" aria-valuetext="${esc(cur.name)}"><i class="fknob"></i>
      ${F.map((f) => {
        // the floor's name under the miniature, the short label beside it (floor_labels)
        const fig = mode === 'short' ? mini(f) : `<span class="fcol">${mini(f)}<small>${esc(f.name)}</small></span>`;
        return `<button data-floor="${f.i}" tabindex="-1" class="${f.i === M.floor ? 'act' : ''}" aria-label="${esc(f.name)}">${fig}${mode === 'name' ? '' : `<b>${esc(f.short)}</b>`}</button>`;
      }).join('')}</div>`;
  },
  /* the size of the slider's words (a floor's short label, or its name under the miniature) */
  _navFz() {
    const el = this._navEl, b = el?.querySelector('button b') || el?.querySelector('.fcol small');
    return b ? parseFloat(getComputedStyle(b).fontSize) || 16 : 16;
  },
  /* its size for the room it has (maxW across and maxH high): the miniatures as large as fit – a column no wider than maxW
   * either (a narrow card on a laptop) */
  _sizeNav(maxW, maxH) {
    const el = this._navEl, B = this._M.bbox, n = this._M.floors.length, h = el.classList.contains('h');
    const a = clamp((B[3] - B[1]) / Math.max(1, B[2] - B[0]), 0.4, 1.5);
    let mw = h ? clamp(Math.round(maxW / n - 62), 40, 120) : clamp(Math.round(maxW * 0.4), 28, 180);
    for (let k = 0; k < 10; k++) {
      el.style.setProperty('--mw', `${mw}px`);
      el.style.setProperty('--mh', `${Math.round(mw * a)}px`);
      el.style.setProperty('--fs', `${clamp(Math.round(mw * (h ? 0.26 : 0.19)), 14, 28)}px`);
      if (el.offsetWidth <= maxW && el.offsetHeight <= maxH) break;
      mw = Math.round(mw * 0.86);
      if (mw < 28) break;
    }
    this._drawMinis(mw, Math.round(mw * a));
    return { w: el.offsetWidth, h: el.offsetHeight };
  },
  /* The miniatures drawn like the big plan, at their size: every room a glass tile with a gap to the next and rounded corners
   * (a little larger than the plan's in proportion, so they still show at this size), every lamp with a position its glow –
   * the plan's gradient, at its reach, cut off at the room's edge. Drawn again only when the size changes. */
  _drawMinis(mw, mh) {
    const el = this._navEl, M = this._M, B = M.bbox;
    if (!el || this._miniPx === `${mw}x${mh}`) return;
    this._miniPx = `${mw}x${mh}`;
    const upx = 1 / Math.min(mw / (B[2] - B[0]), mh / (B[3] - B[1]));
    const gap = clamp(mw / 34, 2, 4.5) * upx, rad = clamp(mw / 22, 3, 7) * upx;
    const n = (v) => +v.toFixed(1);
    for (const m of M.fminis || []) {
      const svg = el.querySelector(`.fmini[data-f="${m.i}"]`);
      if (!svg) continue;
      const id = (k) => `gfm${m.i}${k}`;
      let defs = '', body = '';
      m.rooms.forEach((r, j) => {
        const d = roundedInset(r.pts, gap / 2, rad);
        if (!d) return;
        defs += `<clipPath id="${id(`r${j}`)}"><path d="${d}"/></clipPath>`;
        const glows = m.lights.filter((l) => l.room === r.id && l.at).map((l, k) => {
          defs += `<radialGradient id="${id(`g${j}_${k}`)}" data-e="${esc(l.entity)}"><stop offset="0" class="s0"/><stop offset=".3" class="s1"/><stop offset=".66" class="s2"/><stop offset="1" class="s3"/></radialGradient>`;
          // (a light strip: its glow a band along it, round at the ends)
          if (l.strip) {
            const r2 = l.sr || 80 * M.D, w2 = l.strip + 2 * r2;
            return `<rect class="mg" data-e="${esc(l.entity)}" x="${n(l.at[0] - w2 / 2)}" y="${n(l.at[1] - r2)}" width="${n(w2)}" height="${n(2 * r2)}" rx="${n(r2)}" transform="rotate(${l.angle} ${n(l.at[0])} ${n(l.at[1])})" fill="url(#${id(`g${j}_${k}`)})"/>`;
          }
          return `<circle class="mg" data-e="${esc(l.entity)}" cx="${n(l.at[0])}" cy="${n(l.at[1])}" r="${n(l.reach || 200 * M.D)}" fill="url(#${id(`g${j}_${k}`)})"/>`;
        }).join('');
        body += `<g class="mroom" data-r="${esc(r.id)}"><path class="mb" d="${d}"/><g clip-path="url(#${id(`r${j}`)})">${glows}</g><path class="mrim" d="${d}"/></g>`;
      });
      svg.innerHTML = `<defs>${defs}</defs>${body}`;
    }
    this._updFloorNav();
  },
  /* the miniatures light up like the big plan: each lamp's glow in its colour and brightness, the rim of a lit room in the
   * mixed colour of its lamps that are on */
  _updFloorNav() {
    const el = this._navEl;
    if (!el) return;
    for (const m of this._M.fminis || []) {
      const svg = el.querySelector(`.fmini[data-f="${m.i}"]`);
      if (!svg) continue;
      for (const l of m.lights) {
        const st = this._st(l.entity), on = isOn(st), rgb = lightRgb(l, st).join(','), o = (0.5 + 0.5 * (dimmable(st) ? (on ? briPct(st) : 0) / 100 : 1)).toFixed(2);
        for (const g of svg.querySelectorAll(`radialGradient[data-e="${CSS.escape(l.entity)}"]`)) g.style.setProperty('--c', rgb);
        for (const c of svg.querySelectorAll(`.mg[data-e="${CSS.escape(l.entity)}"]`)) { c.classList.toggle('on', on); c.style.setProperty('--o', o); }
      }
      for (const g of svg.querySelectorAll('.mroom')) {
        const on = m.lights.filter((l) => l.room === g.dataset.r && isOn(this._st(l.entity)));
        g.classList.toggle('lit', on.length > 0);
        if (on.length) g.style.setProperty('--lc', on.map((l) => lightRgb(l, this._st(l.entity))).reduce((a, c) => a.map((v, i) => v + c[i] / on.length), [0, 0, 0]).map(Math.round).join(','));
      }
    }
  },

  _wireFloors() {
    const el = this.$('.floors');
    if (!el) return;
    const btns = [...el.querySelectorAll('button')], h = el.classList.contains('h');
    // the floor under the pointer: the nearest button along the slider
    const near = (ev) => {
      let best = null, bd = Infinity;
      for (const b of btns) {
        const r = b.getBoundingClientRect(), d = h ? Math.abs(ev.clientX - (r.left + r.width / 2)) : Math.abs(ev.clientY - (r.top + r.height / 2));
        if (d < bd) { bd = d; best = +b.dataset.floor; }
      }
      return best;
    };
    let drag = null;
    el.addEventListener('pointerdown', (ev) => {
      if (ev.button > 0) return;
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, at: this._M.floor, moved: false };
      el.setPointerCapture?.(ev.pointerId);
      this._hideTip();
    });
    el.addEventListener('pointermove', (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 6) return;
      drag.moved = true;
      el.classList.add('drag');
      const i = near(ev);
      if (i !== drag.at) { drag.at = i; this._placeFloorKnob(false, i); }
    });
    const end = (ev, ok) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const i = drag.moved ? drag.at : near(ev);
      drag = null;
      el.classList.remove('drag');
      if (ok) this._setFloor(i); else this._placeFloorKnob(false);
    };
    el.addEventListener('pointerup', (ev) => end(ev, true));
    el.addEventListener('pointercancel', (ev) => end(ev, false));
    el.addEventListener('click', (ev) => ev.stopPropagation());
    el.addEventListener('keydown', (ev) => {
      const n = this._M.floors.length, cur = this._M.floor;
      const to = { ArrowUp: cur + 1, ArrowRight: cur + 1, PageUp: cur + 1, ArrowDown: cur - 1, ArrowLeft: cur - 1, PageDown: cur - 1, Home: 0, End: n - 1 }[ev.key];
      if (to == null) return;
      ev.preventDefault();
      this._setFloor(clamp(to, 0, n - 1));
    });
    // the floor's name as a tooltip, where the button does not show it already
    const shown = (b) => [...b.querySelectorAll('b, small')].map((x) => x.textContent);
    for (const b of btns) {
      const f = this._M.floors[+b.dataset.floor];
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !this._m && !drag && !shown(b).includes(f.name)) this._showTip(b, f.name, null, !h); });
      b.addEventListener('pointerleave', () => this._hideTip());
    }
    // switched floors: the knob comes from the floor shown before
    const from = this._floorFrom;
    this._floorFrom = null;
    // (layouts before the next frames keep it there)
    if (from != null && from !== this._M.floor) {
      this._floorKnobAt = from;
      requestAnimationFrame(() => requestAnimationFrame(() => { this._floorKnobAt = null; this._placeFloorKnob(false); }));
    }
    this._placeFloorKnob(true);
    if (this._floorFocus) { this._floorFocus = false; el.focus({ preventScroll: true }); }
  },

  _placeFloorKnob(instant, i = this._floorKnobAt ?? this._M?.floor) {
    const el = this.$('.floors'), k = el?.querySelector('.fknob'), b = el?.querySelector(`button[data-floor="${i}"]`);
    if (!k || !b) return;
    if (instant) k.style.transition = 'none';
    if (el.classList.contains('h')) { k.style.height = ''; k.style.width = `${b.offsetWidth}px`; k.style.transform = `translateX(${b.offsetLeft}px)`; }
    else { k.style.width = ''; k.style.height = `${b.offsetHeight}px`; k.style.transform = `translateY(${b.offsetTop}px)`; }
    if (instant) { void k.offsetWidth; k.style.transition = ''; }
  },

  /* show another floor: the card is built again for it, the viewer's choice is kept like the layer */
  _setFloor(i) {
    const M = this._M, f = M?.floors?.[i];
    if (!f) return;
    if (i === M.floor) { this._placeFloorKnob(false); return; }
    this._floorFrom = M.floor;
    this._floorFocus = this.shadowRoot.activeElement?.classList?.contains('floors');
    this._floor = f.id;
    this._save();
    this._rebuild();
  },
});
