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
  for (const [k, v] of Object.entries(f)) if (!['id', 'name', 'short', 'default'].includes(k)) out[k] = v;
  delete out.floors;
  return out;
}

const STYLES_F = `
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
    for (const b of btns) {
      const f = this._M.floors[+b.dataset.floor];
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !this._m && !drag && f.name !== f.short) this._showTip(b, f.name, null, !h); });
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
