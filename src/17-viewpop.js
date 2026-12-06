/* ================================================================== A room's view in a pop-up
 * A tap on the free space of a room with a link to a dashboard view (`link: /lovelace/kitchen`) opens that view in the
 * card's pop-up – Home Assistant's own cards, laid out like the view (sections, masonry or panel), in up to 90 % of the
 * screen. It takes the place of a pop-up that is open. A web address, or a view the card cannot read (a dashboard made by a
 * strategy, one that is gone): the card goes there instead. */

/* `/lovelace/kitchen` → { dash: null, view: 'kitchen' }, `/dashboard-rooms/2` → { dash: 'dashboard-rooms', view: '2' };
 * a web address → null */
function viewLink(link) {
  if (!link || /^[a-z][a-z0-9+.-]*:/i.test(link)) return null;
  const parts = String(link).split(/[?#]/)[0].split('/').filter(Boolean);
  if (!parts.length) return null;
  return { dash: parts[0] === 'lovelace' ? null : parts[0], view: parts[1] ?? '0', path: `/${parts.join('/')}` };
}

Object.assign(STR.en, { openView: 'Open the whole view', viewLoading: 'Loading the view …', viewEmpty: 'This view has no cards yet.' });
Object.assign(STR.de, { openView: 'Ganze Ansicht öffnen', viewLoading: 'Ansicht wird geladen …', viewEmpty: 'Diese Ansicht hat noch keine Karten.' });

const STYLES_V = `
/* the view pop-up: as large as the view needs, at most 90 % of the screen; Home Assistant's cards at their own size */
.pop.viewp { width: var(--vw, 90%); max-width: 90%; padding: 22px 24px 24px; overflow-y: auto; -webkit-overflow-scrolling: touch; touch-action: pan-y;
  scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, .28) transparent; }
.pop.viewp::-webkit-scrollbar { display: block; width: 8px; }
.pop.viewp::-webkit-scrollbar-thumb { border-radius: 8px; background: rgba(255, 255, 255, .28); }
.pop.viewp > .pz { zoom: 1; }
.pop.viewp .ph { margin-bottom: 18px; }
.pop.viewp .ph .acts { display: flex; gap: 8px; flex: none; }
.vwrap { --vgap: 8px; }
.vwrap.sections { display: grid; gap: 24px 16px; grid-template-columns: repeat(var(--vcols, 1), minmax(0, 1fr)); align-items: start; }
.vsec { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--vgap); align-content: start; }
.vsec > * { grid-column: span var(--c, 12); min-width: 0; }
.vsec > .rows { height: var(--h); }
.vsec > .rows > * { height: 100%; }
.vwrap.masonry { column-width: 320px; column-gap: 12px; }
.vwrap.masonry > * { display: block; break-inside: avoid; margin-bottom: 12px; }
.vwrap.panel { height: var(--ph, 70vh); }
.vwrap.panel > * { height: 100%; }
.vnote { padding: 30px 0 10px; text-align: center; color: var(--t2); font-size: 14.5px; font-weight: 500; }
.sheet .pop.viewp { width: auto; max-width: none; padding: 26px 14px 18px; }
.sheet .vwrap.sections { grid-template-columns: minmax(0, 1fr); }
`;

Object.assign(GlassFloorplanCard.prototype, {
  /* a dashboard's configuration, read once a minute at most */
  _dashCfg(dash) {
    const now = Date.now(), C = (this._dashC ||= {}), key = dash || '';
    if (C[key] && now - C[key].at < 60e3) return C[key].p;
    const p = Promise.resolve(this._hass?.callWS?.(dash ? { type: 'lovelace/config', url_path: dash } : { type: 'lovelace/config' }));
    C[key] = { at: now, p };
    p.catch(() => { delete C[key]; });
    return p;
  },

  /* a tap on a room's free space: its view in the pop-up (in place of one that is open); the view could not be read:
   * there, the card goes to it */
  async _openView(link, k) {
    const V = viewLink(link), r = this._M.byRoom[k];
    if (!V) { this._openLink(link); return; }
    const token = (this._viewTok = {});
    let cfg = null;
    try { cfg = await this._dashCfg(V.dash); } catch (e) { /* no config: go there */ }
    if (this._viewTok !== token || !this.isConnected) return;
    const views = Array.isArray(cfg?.views) ? cfg.views : [];
    const view = views.find((v) => v?.path === V.view) || (/^\d+$/.test(V.view) ? views[+V.view] : null);
    if (!view || view.strategy || !window.loadCardHelpers) { this._openLink(link); return; }
    let helpers;
    try { helpers = await window.loadCardHelpers(); } catch (e) { this._openLink(link); return; }
    if (this._viewTok !== token) return;
    const body = this._viewBody(view, helpers);
    this._pop.style.setProperty('--vw', `${body.w}px`);
    this._showPop(() => {
      const v = mk('div', 'pv');
      const head = this._head(view.title || r?.name || V.path, view.title && r?.name && r.name !== view.title ? r.name : '');
      // next to ×: go to the whole view
      const go = mk('button', 'x', icon('arrowR'));
      go.setAttribute('aria-label', t('openView'));
      go.title = t('openView');
      go.addEventListener('click', () => this._openLink(link));
      const x = head.querySelector('.x'), acts = mk('div', 'acts');
      x.replaceWith(acts);
      acts.append(go, x);
      v.append(head, body.el);
      return v;
    }, { from: this._roomEls[k], cls: 'viewp', label: view.title || r?.name || '', kind: `view:${V.path}` });
    // a card of the view that goes somewhere else takes the pop-up away
    if (!this._onLoc) this._onLoc = () => { if (this._popOpen && this._popKind.startsWith('view:')) { const r0 = this._reduced; this._reduced = true; this._closePop(); this._reduced = r0; } };
    window.removeEventListener('location-changed', this._onLoc);
    window.addEventListener('location-changed', this._onLoc);
  },

  /* the view's cards, laid out like Home Assistant does: sections side by side (12 columns each), masonry columns, a
   * panel's one card. w: the width it would like (the pop-up takes at most 90 % of the screen) */
  _viewBody(view, helpers) {
    const type = view.type || 'masonry', el = mk('div', `vwrap ${type === 'sections' || type === 'panel' ? type : 'masonry'}`);
    const cards = [];
    const make = (cfg, box) => {
      const put = () => {
        let c;
        try { c = helpers.createCardElement(cfg); } catch (e) { return; }
        c.hass = this._hass;
        c.addEventListener('ll-rebuild', (ev) => { ev.stopPropagation(); this._viewCards = (this._viewCards || []).filter((x) => x !== c); c.remove(); put(); }, { once: true });
        box.replaceChildren(c);
        (this._viewCards ||= []).push(c);
      };
      put();
    };
    this._viewCards = [];
    let w = 560;
    if (type === 'sections') {
      const secs = (view.sections || []).filter((s) => s && Array.isArray(s.cards));
      const span = secs.reduce((n, s) => n + clamp(+s.column_span || 1, 1, 4), 0);
      const cols = clamp(Math.min(span, +view.max_columns || 4), 1, 4);
      el.style.setProperty('--vcols', cols);
      for (const s of secs) {
        const sec = mk('div', 'vsec');
        sec.style.gridColumn = `span ${Math.min(cols, clamp(+s.column_span || 1, 1, 4))}`;
        for (const cfg of s.cards) {
          if (!cfg || typeof cfg !== 'object') continue;
          const box = mk('div'), go = cfg.grid_options || {}, lo = cfg.layout_options || {};
          const cw = go.columns ?? (lo.grid_columns != null ? (lo.grid_columns === 'full' ? 'full' : lo.grid_columns * 3) : null);
          const rows = go.rows ?? lo.grid_rows;
          box.style.setProperty('--c', cw === 'full' || cw == null ? (cfg.type === 'tile' || /entity$|button$/.test(cfg.type) ? 6 : 12) : clamp(+cw || 12, 1, 12));
          if (typeof rows === 'number') { box.classList.add('rows'); box.style.setProperty('--h', `${rows * 56 + (rows - 1) * 8}px`); }
          sec.append(box);
          cards.push([cfg, box]);
        }
        el.append(sec);
      }
      w = cols * 480 + (cols - 1) * 16 + 48;
    } else if (type === 'panel') {
      const cfg = (view.cards || [])[0];
      if (cfg) { const box = mk('div'); el.append(box); cards.push([cfg, box]); }
      w = 100000;
    } else {
      const list = (view.cards || []).filter((c) => c && typeof c === 'object');
      for (const cfg of list) { const box = mk('div'); el.append(box); cards.push([cfg, box]); }
      const cols = clamp(Math.min(list.length, +view.max_columns || 4), 1, 4);
      w = cols * 360 + (cols - 1) * 12 + 48;
    }
    if (!cards.length) el.replaceChildren(mk('div', 'vnote', esc(t('viewEmpty'))));
    for (const [cfg, box] of cards) make(cfg, box);
    return { el, w };
  },
});
