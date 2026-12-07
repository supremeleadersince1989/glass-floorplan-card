/* ================================================================== Floor plan editor: floors
 * The editor always draws one floor at a time, in the card's own keys (rooms, windows, entities …), so every tool works
 * as it is. A floor with its own plan is put there while it is shown – the card's own plan waits in `__base` – and goes
 * back into its entry of `floors` on switching or saving (floorsCanon). What a floor shares with the card's own plan
 * (e.g. the front door) is not written into the floor. `__fl` is the floor shown; both keys are part of undo. */
const FLOOR_PLAN = ['rooms', 'windows', 'doors', 'entrance', 'entities', 'door', 'vacuum', 'underlay'];
/* a floor never borrows the template picture of another */
const FLOOR_OWN = ['underlay'];
const floorIsBase = (f) => !!f && !Object.prototype.hasOwnProperty.call(f, 'rooms');
const sameVal = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/* back to the configuration as it is stored: the floor shown takes its plan back, the card's own plan returns (in place) */
function floorsCanon(c) {
  const i = c.__fl, b = c.__base, f = c.floors?.[i];
  if (b && f) {
    for (const k of FLOOR_PLAN) {
      const v = c[k], bv = b[k];
      if (k === 'rooms') f.rooms = v || [];
      else if (FLOOR_OWN.includes(k)) { if (v != null) f[k] = v; else delete f[k]; }
      else if (sameVal(v, bv)) delete f[k];
      else f[k] = v ?? null;
      if (bv === undefined) delete c[k]; else c[k] = bv;
    }
  }
  delete c.__base;
  delete c.__fl;
  return c;
}
/* show floor i (c stored-like, see floorsCanon) */
function floorsShow(c, i) {
  const f = c.floors?.[i];
  if (!f) return c;
  c.__fl = i;
  if (floorIsBase(f)) return c;
  const base = deep(Object.fromEntries(FLOOR_PLAN.filter((k) => c[k] !== undefined).map((k) => [k, c[k]])));
  c.__base = base;
  for (const k of FLOOR_PLAN) {
    const v = k in f ? f[k] : FLOOR_OWN.includes(k) ? undefined : base[k];
    if (v === undefined) delete c[k]; else c[k] = deep(v);
    delete f[k];
  }
  normEditorConfig(c);
  return c;
}
/* the floor to start with: the one marked default, else the first that is the card's own plan, else the first */
function floorsStart(c) {
  const F = Array.isArray(c.floors) ? c.floors : [];
  if (F.length < 2) return null;
  const d = F.findIndex((f) => f?.default), b = F.findIndex(floorIsBase);
  return d >= 0 ? d : b >= 0 ? b : 0;
}

Object.assign(STR.en, {
  ed_floors: 'Floors', ed_floorAdd: 'Add floor', ed_floorsLead: 'One card for several storeys: the card shows a slider to switch between them. The editor draws one floor at a time – pick it above the plan.',
  ed_floorsNone: 'Only one floor so far. Add one and draw its rooms – the plan you have now becomes the ground floor.',
  ed_floorBase: 'Ground floor', ed_floorBaseShort: 'GF', ed_floorNew: (n) => `Floor ${n}`, ed_floorShort: 'Label', ed_floorFirst: 'Shown first',
  ed_floorUp: 'Move up', ed_floorDown: 'Move down', ed_floorDel: 'Delete floor', ed_floorDelTitle: (n) => `Delete “${n}”?`,
  ed_floorDelText: 'Its rooms, windows and devices are removed. You can still undo it.', ed_floorDeleted: 'Floor deleted', ed_floorAdded: 'Floor added – draw its rooms',
  ed_floorShown: (n) => `Now drawing: ${n}`, ed_floorSettings: 'Floor settings',
  ed_floorLabels: 'Labels on the floor slider',
  ed_fl_short: 'Short label beside', ed_fl_name: 'Name under the miniature', ed_fl_both: 'Both',
  ed_floorSide: 'Floor slider – laptop, tablet', ed_floorSideM: 'Floor slider – phone', ed_fs_left: 'Left', ed_fs_right: 'Right', ed_fs_top: 'Top', ed_fs_bottom: 'Bottom',
  ed_floorSideHelp: 'On which side of the plan the floor slider sits – always in the middle of that side.',
  ed_floorAlign: 'Line up the floors', ed_floorAlignNone: 'Where they are drawn', ed_floorAlignHelp: 'A smaller floor sits at this place of the card (the middle unless you pick another). The editor keeps drawing each floor where it is.',
  ed_fa_top_left: 'Top left', ed_fa_top: 'Top', ed_fa_top_right: 'Top right', ed_fa_left: 'Left', ed_fa_center: 'Middle', ed_fa_right: 'Right', ed_fa_bottom_left: 'Bottom left', ed_fa_bottom: 'Bottom', ed_fa_bottom_right: 'Bottom right',
});
Object.assign(STR.de, {
  ed_floors: 'Etagen', ed_floorAdd: 'Etage hinzufügen', ed_floorsLead: 'Eine Karte für mehrere Stockwerke: die Karte zeigt einen Regler zum Wechseln. Der Editor zeichnet immer eine Etage – wähle sie über dem Plan.',
  ed_floorsNone: 'Bisher nur eine Etage. Füge eine hinzu und zeichne ihre Räume – der jetzige Plan wird zum Erdgeschoss.',
  ed_floorBase: 'Erdgeschoss', ed_floorBaseShort: 'EG', ed_floorNew: (n) => `${n}. Etage`, ed_floorShort: 'Kürzel', ed_floorFirst: 'Zuerst gezeigt',
  ed_floorUp: 'Nach oben', ed_floorDown: 'Nach unten', ed_floorDel: 'Etage löschen', ed_floorDelTitle: (n) => `„${n}“ löschen?`,
  ed_floorDelText: 'Ihre Räume, Fenster und Geräte werden entfernt. Du kannst es noch rückgängig machen.', ed_floorDeleted: 'Etage gelöscht', ed_floorAdded: 'Etage hinzugefügt – zeichne ihre Räume',
  ed_floorShown: (n) => `Du zeichnest: ${n}`, ed_floorSettings: 'Etagen einstellen',
  ed_floorLabels: 'Beschriftung im Etagenregler',
  ed_fl_short: 'Kürzel daneben', ed_fl_name: 'Name unter der Miniatur', ed_fl_both: 'Beides',
  ed_floorSide: 'Etagenregler – Laptop, Tablet', ed_floorSideM: 'Etagenregler – Handy', ed_fs_left: 'Links', ed_fs_right: 'Rechts', ed_fs_top: 'Oben', ed_fs_bottom: 'Unten',
  ed_floorSideHelp: 'Auf welcher Seite des Plans der Etagenregler sitzt – immer in der Mitte dieser Seite.',
  ed_floorAlign: 'Etagen ausrichten', ed_floorAlignNone: 'Wie gezeichnet', ed_floorAlignHelp: 'Eine kleinere Etage sitzt an dieser Stelle der Karte (in der Mitte, wenn nichts anderes gewählt ist). Der Editor zeichnet jede Etage weiter dort, wo sie ist.',
  ed_fa_top_left: 'Oben links', ed_fa_top: 'Oben', ed_fa_top_right: 'Oben rechts', ed_fa_left: 'Links', ed_fa_center: 'Mitte', ed_fa_right: 'Rechts', ed_fa_bottom_left: 'Unten links', ed_fa_bottom: 'Unten', ed_fa_bottom_right: 'Unten rechts',
});

const EDITOR_FLOOR_STYLES = `
.efloors { position: absolute; left: 14px; top: 14px; z-index: 6; display: flex; align-items: center; gap: 4px; padding: 4px; border-radius: 14px;
  background: rgba(22, 22, 28, .78); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .1), 0 10px 30px rgba(0, 0, 0, .35);
  -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px); max-width: calc(100% - 28px); overflow-x: auto; scrollbar-width: none; }
.efloors:empty { display: none; }
.efloors button { flex: none; height: 32px; min-width: 34px; padding: 0 10px; border-radius: 10px; font-size: 12.5px; font-weight: 650; color: var(--t2); display: inline-flex; align-items: center; justify-content: center; gap: 5px; white-space: nowrap; transition: color .2s, background .2s; }
.efloors button:hover { background: rgba(255, 255, 255, .1); }
.efloors button.act { color: #0c0c0e; background: linear-gradient(180deg, #fff, #ebebef); box-shadow: 0 2px 8px rgba(0, 0, 0, .3); }
.efloors button .ic { font-size: 15px; }
.efloors button.add, .efloors button.cfg { padding: 0; width: 32px; }
.efloors .lbl { padding: 0 6px 0 4px; font-size: 12px; font-weight: 600; color: var(--t3); }
.efrow { display: flex; align-items: center; gap: 6px; padding: 8px; border-radius: 12px; background: rgba(255, 255, 255, .04); margin-top: 6px; }
.efrow.act { background: rgba(255, 255, 255, .09); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .12); }
.efrow .einp { min-width: 0; }
.efrow .einp.nm { flex: 1; }
.efrow .einp.sh { flex: none; width: 54px; text-align: center; }
.efrow .ebtn.icon { flex: none; width: 32px; height: 32px; }
.efirst { display: flex; align-items: center; gap: 8px; margin: 4px 0 0 8px; font-size: 12px; color: var(--t3); }
@media (max-width: 699px), (max-height: 499px) { .efloors { left: 10px; top: 10px; } }
`;

Object.assign(GfcEditor.prototype, {
  /* opening: the floor that is drawn first */
  _floorsInit() {
    const i = floorsStart(this._c);
    if (i != null) floorsShow(this._c, i);
  },
  _floorList() { return Array.isArray(this._c.floors) && this._c.floors.length > 1 ? this._c.floors : null; },
  _floorName(f, i) { return String(f?.name ?? f?.short ?? t('ed_floorNew', i + 1)); },
  _floorShortOf(f, i) { return String(f?.short ?? floorShort(this._floorName(f, i))); },

  /* the floors above the plan: the top floor first (like the card's slider), + adds one, ⚙ opens their settings */
  _floorStrip() {
    const el = this.$('.efloors');
    if (!el) return;
    const F = this._floorList();
    if (!F) {
      // one floor so far: a plain, labelled button (an icon alone was easy to miss)
      el.innerHTML = this._c.rooms.length ? `<button class="first">${icon('plus')}<span>${esc(t('ed_floorAdd'))}</span></button>` : '';
      el.querySelector('.first')?.addEventListener('click', () => this._addFloor());
      return;
    }
    const cur = this._c.__fl;
    el.innerHTML = `<span class="lbl">${icon('layers')}</span>${F.map((f, i) => [f, i]).reverse().map(([f, i]) => `<button data-f="${i}" class="${i === cur ? 'act' : ''}" title="${esc(this._floorName(f, i))}">${esc(this._floorShortOf(f, i))}</button>`).join('')}
      <button class="add" title="${esc(t('ed_floorAdd'))}" aria-label="${esc(t('ed_floorAdd'))}">${icon('plus')}</button><button class="cfg" title="${esc(t('ed_floorSettings'))}" aria-label="${esc(t('ed_floorSettings'))}">${icon('pencil')}</button>`;
    el.querySelectorAll('button[data-f]').forEach((b) => b.addEventListener('click', () => this._goFloor(+b.dataset.f)));
    el.querySelector('.add').addEventListener('click', () => this._addFloor());
    el.querySelector('.cfg').addEventListener('click', () => this._setTool('settings'));
  },

  /* change the floors in their stored form, then show the floor `show` (an index after fn, or a function of the floors) */
  _floorsEdit(fn, show) {
    this._snap();
    floorsCanon(this._c);
    const i = fn();
    if (this._floorList()) floorsShow(this._c, Math.max(0, Math.min(this._c.floors.length - 1, i ?? 0)));
    else delete this._c.floors;
    this._floorView();
  },
  /* a new floor on the screen: its own picture, its own selection, the view fits it */
  _floorView() {
    this._s = null; this._measure = null; this._picker = null; this._choose = null; this._tilePick = null; this._tb = null;
    this._pending = null; this._scaleCheck = null; this._fix = null; this._pin = null;
    this._loadUnderlay();
    this._markDone();
    this._viewTouched = false;
    if (!this._c.rooms.length && this._tool !== 'settings') this._tool = 'sketch';
    this._fit(true); this._draw(); this._panel();
  },
  _goFloor(i) {
    const F = this._floorList();
    if (!F || i === this._c.__fl || !F[i]) return;
    const f = F[i];
    this._snap();
    floorsCanon(this._c);
    floorsShow(this._c, i);
    this._floorView();
    this._toast(t('ed_floorShown', this._floorName(f, i)));
  },
  _addFloor() {
    const c = this._c;
    this._floorsEdit(() => {
      if (!Array.isArray(c.floors) || c.floors.length < 2) {
        // the plan drawn so far becomes the ground floor
        c.floors = [{ id: 'ground', name: t('ed_floorBase'), short: t('ed_floorBaseShort') }];
      }
      const n = c.floors.length, ids = new Set(c.floors.map((f) => f.id).filter(Boolean));
      let id = `floor_${n + 1}`;
      while (ids.has(id)) id += '_';
      c.floors.push({ id, name: t('ed_floorNew', n), short: String(n), rooms: [], windows: [], doors: [], entities: [], entrance: null, door: null, vacuum: null });
      return c.floors.length - 1;
    });
    this._toast(t('ed_floorAdded'));
  },
  _moveFloor(i, d) {
    const c = this._c, cur = c.__fl;
    this._floorsEdit(() => {
      const F = c.floors, j = i + d;
      if (j < 0 || j >= F.length) return cur;
      [F[i], F[j]] = [F[j], F[i]];
      return cur === i ? j : cur === j ? i : cur;
    });
  },
  _delFloor(i) {
    const F = this._floorList(), f = F?.[i];
    if (!f) return;
    this._confirm({ title: t('ed_floorDelTitle', this._floorName(f, i)), text: t('ed_floorDelText'), ok: t('ed_delete'), danger: true }, () => {
      const c = this._c, cur = c.__fl;
      this._floorsEdit(() => {
        const L = c.floors;
        // the card's own plan goes with its floor: another floor's plan takes its place
        if (floorIsBase(L[i]) && L.filter(floorIsBase).length === 1) {
          const j = i > 0 ? i - 1 : i + 1, g = L[j];
          for (const k of FLOOR_PLAN) {
            if (k in g) { if (g[k] == null) delete c[k]; else c[k] = g[k]; delete g[k]; }
            else if (FLOOR_OWN.includes(k)) delete c[k];
          }
          normEditorConfig(c);
        }
        L.splice(i, 1);
        // a single floor left: a plain card again
        if (L.length < 2) { for (const k of ['name', 'short', 'id', 'default']) delete L[0]?.[k]; delete c.floors; return 0; }
        return cur === i ? Math.min(i, L.length - 1) : cur > i ? cur - 1 : cur;
      });
      this._toast(t('ed_floorDeleted'));
    });
  },

  /* settings: the floors – name, label on the slider, order, which one is shown first, delete */
  _floorsPanel(I) {
    I.append(this._el(`<h3>${esc(t('ed_floors'))}</h3>`));
    const F = this._floorList(), c = this._c;
    if (!F) {
      I.append(this._el(`<p class="small">${esc(t('ed_floorsNone'))}</p>`));
      I.append(this._btn(`${icon('plus')}<span>${esc(t('ed_floorAdd'))}</span>`, 'wide sm', () => this._addFloor()));
      return;
    }
    I.append(this._el(`<p class="small">${esc(t('ed_floorsLead'))}</p>`));
    // the top floor on top, like on the card
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i], row = mk('div', `efrow${i === c.__fl ? ' act' : ''}`);
      const nm = this._inp(this._floorName(f, i), (v) => { f.name = v; this._floorStrip(); });
      nm.classList.add('nm');
      const sh = this._inp(f.short ?? '', (v) => { if (v.trim()) f.short = v.trim(); else delete f.short; this._floorStrip(); }, { placeholder: floorShort(this._floorName(f, i)) });
      sh.classList.add('sh');
      sh.title = t('ed_floorShort');
      row.append(nm, sh,
        Object.assign(this._btn(icon('up'), 'icon', () => this._moveFloor(i, 1)), { title: t('ed_floorUp'), disabled: i === F.length - 1 }),
        Object.assign(this._btn(icon('down'), 'icon', () => this._moveFloor(i, -1)), { title: t('ed_floorDown'), disabled: i === 0 }),
        Object.assign(this._btn(icon('trash'), 'icon', () => this._delFloor(i)), { title: t('ed_floorDel') }));
      row.addEventListener('click', (e) => { if (e.target === row) this._goFloor(i); });
      I.append(row);
    }
    const first = F.findIndex((f) => f.default);
    I.append(this._fieldEl(t('ed_floorFirst'), this._drop(F.map((f, i) => [String(i), this._floorName(f, i)]).reverse(), String(Math.max(0, first)), (v) => {
      F.forEach((f, i) => { if (i === +v) f.default = true; else delete f.default; });
    })));
    // what the miniatures on the card show: the short label beside, the name under, or both
    I.append(this._fieldEl(t('ed_floorLabels'), this._drop(FLOOR_LABELS.map((k) => [k, t(`ed_fl_${k}`)]), floorLabels(c), (v) => {
      if (v && v !== 'short') c.floor_labels = v; else delete c.floor_labels;
    })));
    // where the floor slider goes: on a side of the plan, always in the middle of it – laptop and phone each their own
    I.append(this._fieldEl(t('ed_floorSide'), this._segEl(FLOOR_SIDES.map((k) => [k, t(`ed_fs_${k}`)]), floorSide(c), (v) => this._change(() => {
      if (v !== 'left') c.floor_slider = v; else delete c.floor_slider;
    }))));
    I.append(this._fieldEl(t('ed_floorSideM'), this._segEl(FLOOR_SIDES_M.map((k) => [k, t(`ed_fs_${k}`)]), floorSideM(c), (v) => this._change(() => {
      const m = c.mobile || {};
      if (v !== 'top') m.floor_slider = v; else delete m.floor_slider;
      if (Object.keys(m).length) c.mobile = m; else delete c.mobile;
    }))));
    I.append(this._el(`<p class="small">${esc(t('ed_floorSideHelp'))}</p>`));
    // floors of different sizes: lined up at a corner of the card (or where they are drawn)
    I.append(this._fieldEl(t('ed_floorAlign'), this._drop([['none', t('ed_floorAlignNone')], ...Object.keys(FLOOR_ALIGN).map((k) => [k, t(`ed_fa_${k}`)])], c.floor_align || 'center', (v) => {
      // the middle is the default
      if (v && v !== 'center') c.floor_align = v; else delete c.floor_align;
    })));
    I.append(this._el(`<p class="small">${esc(t('ed_floorAlignHelp'))}</p>`));
    I.append(this._btn(`${icon('plus')}<span>${esc(t('ed_floorAdd'))}</span>`, 'wide sm', () => this._addFloor()));
  },
});
