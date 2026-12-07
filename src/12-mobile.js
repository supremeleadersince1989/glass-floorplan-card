/* ================================================================== Phone: layout, layer bar at the bottom, sheets from below
 * The same card switches to this layout below 700 px width. A landscape plan is turned upright (see rotateModel),
 * the layer card sits full width under the plan (where the thumb is), the layers float in a glass bar at the bottom,
 * pop-ups come up as sheets that close by dragging them down. Open/close only animates transform + opacity. */
const STYLES_M = `
/* extras shared by both layouts */
.srow .ri2 { flex: none; display: grid; place-items: center; font-size: 21px; --mdc-icon-size: 21px; }
.dev.val.sens .disc { box-shadow: inset 0 0 0 1.5px rgba(var(--c, 255, 255, 255), .55), inset 0 1px 0 rgba(255, 255, 255, .1), 0 5px 14px rgba(0, 0, 0, .3); }
.dev.val.clim.off .vt { opacity: .55; }
.dev.cov.mv .ring circle { animation: covmv 1.2s ease-in-out infinite; }
@keyframes covmv { 50% { opacity: .35; } }
.root[data-type="cover"] .dev.cov:not(.on) .disc { background: rgba(255, 255, 255, .08); }

/* ---------------------------------------------------------------- phone */
.m .lamp { --ls: max(32px, calc(52 * var(--u))); }
.m .dev { --ls: max(27px, calc(44 * var(--u))); }
.m .dev.val { --ls: max(31px, calc(50 * var(--u))); }
.m .dev.val .vt { font-size: 11px; }
.m .rl { left: 9px; right: 5px; top: 8px; }
.m .rl b { font-size: 12px; }
.m .rl span { font-size: 10.5px; margin-top: 1px; }
.m .room.lb .rl { top: 8px; bottom: auto; }
.m .room { border-radius: 11px; }
.m .badge { top: 7px; right: 7px; width: 20px; height: 20px; font-size: 11px; }
.m .bot { --bs: 22px; }

/* info tiles that did not fit into the plan: rows under it (up to three side by side, Home Assistant cards across) */
.m .mside { position: absolute; z-index: 7; transition: opacity .3s ease; display: grid; grid-template-columns: repeat(var(--mc, 3), minmax(0, 1fr)); grid-auto-rows: 96px; grid-auto-flow: row dense; gap: 8px; }
.m .mside .card { position: relative; min-width: 0; }
.m .mside .card.big { grid-column: 1 / -1; grid-row: span var(--h, 1); }
/* info tiles inside the plan */
.m .card { padding: 10px 11px 10px 12px; border-radius: 16px; }
.m .card.bt { padding: 8px 5px 7px; }
.m .card.bt > .k { padding: 0 6px 0 7px; }
.m .tbtn .tbl { font-size: 10px; }
.m .card .k { font-size: 12px; gap: 4px; }
.m .card .k .ic { font-size: 15px; }
.m .card .v { font-size: 25px; }
.m .card .s { margin-top: 2px; font-size: 11.5px; }
.m .card.dr .when { font-size: 11px; }
.m .card .dslot { margin: auto -3px -2px; }
.m .card .slide { --sh: 40px; }
.m .card .slide .tx { font-size: 12.5px; padding-left: calc(var(--sh) - 6px); }

/* layer card under the plan (full width, thumb area) */
.m .gcard { padding: 15px 16px 14px; border-radius: 24px; }
.m .gk { font-size: 11px; }
.m .gk .bat { font-size: 12px; }
.m .gt { margin-top: 3px; }
.m .gt b { font-size: 23px; }
.m .gt span, .m .gt button.lnk { font-size: 14px; }
.m .gs { margin-top: 2px; font-size: 13px; }
.m .segs { gap: 5px; padding-top: 10px; }
.m .segs i { height: 6px; }
.m .prog { height: 6px; }
.m .gbtns { gap: 10px; margin-top: 13px; }
.m .gv.sub .gbtns { margin-top: 11px; }
.m .gv.sub .segs { padding-top: 8px; }
.m .gv.cv .prog:not([hidden]) + .gbtns { margin-top: 13px; }
.m .gbtn { height: 46px; border-radius: 15px; font-size: 15px; }
.m .gcard.cmp .gbtn { width: 42px; height: 42px; border-radius: 50%; }
.m .gcard.cmp .gbtns { gap: 8px; }
.m .gcard.cmp .gt b { font-size: 19px; }
.m .gcard.xs { padding: 11px 13px 11px 16px; border-radius: 20px; }
.m .gcard.xs .gbtn { width: 38px; height: 38px; }
.m .gcard.xs .gt b { font-size: 17px; }
/* switching layers: the card fades in without a blur filter (cheaper on phones) */
.m .gcard > .gv { animation-name: fadeinm; }
@keyframes fadeinm { from { opacity: 0; transform: translateY(8px) scale(.99); } to { opacity: 1; transform: none; } }

/* layers: floating glass bar at the bottom, like the iPhone tab bar (unless it was put into the plan) */
.m .tabs.dock { position: fixed; z-index: 40; left: 50%; top: auto; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%);
  flex-direction: row; gap: 4px; padding: 5px; max-width: calc(100vw - 20px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .14), inset 0 1px 0 rgba(255, 255, 255, .1), 0 14px 40px rgba(0, 0, 0, .45);
  background: linear-gradient(165deg, rgba(255, 255, 255, .14), rgba(255, 255, 255, .06)), rgba(22, 22, 28, .5); -webkit-backdrop-filter: blur(30px) saturate(180%); backdrop-filter: blur(30px) saturate(180%); }
.m .tabs.dock button { width: var(--tw, 86px); height: 50px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 0 4px; }
.m .tabs.dock button .ic, .m .tabs.dock button ha-icon { font-size: 21px; --mdc-icon-size: 21px; }
.m .tabs.dock button span { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 10.5px; font-weight: 600; letter-spacing: 0; }
.m .tabs.dock .knob { top: 5px; bottom: 5px; left: 0; right: auto; height: auto; width: 0; transition: transform var(--sp-ms) var(--sp), width var(--sp-ms) var(--sp); }

/* in Home Assistant's card preview the bar stays inside the card */
.m.pv .tabs.dock, .m.box .tabs.dock { position: absolute; bottom: 12px; }
.root.bscroll { overflow-y: auto; overscroll-behavior: contain; }
.bfill { position: absolute; left: 0; top: 0; width: 1px; pointer-events: none; visibility: hidden; }
/* pop-ups as a floating glass sheet from below (slightly smaller blur radii: just as soft on a phone screen, but cheaper) */
.sheet .scrim { -webkit-backdrop-filter: blur(18px) saturate(140%) brightness(.78); backdrop-filter: blur(18px) saturate(140%) brightness(.78); }
.sheet .pshell { -webkit-backdrop-filter: blur(28px) saturate(200%) brightness(1.06); backdrop-filter: blur(28px) saturate(200%) brightness(1.06); }
.sheet .pop { padding: 26px 20px 20px; border-radius: 32px;
  -webkit-mask-image: linear-gradient(180deg, transparent 0, #000 16px, #000 calc(100% - 16px), transparent); mask-image: linear-gradient(180deg, transparent 0, #000 16px, #000 calc(100% - 16px), transparent); }
.sheet .pop .grab { position: absolute; left: 50%; top: 7px; width: 38px; height: 5px; margin-left: -19px; border-radius: 99px; background: rgba(255, 255, 255, .26); pointer-events: none; }
.sheet .pop .ph { touch-action: none; }
.sheet .ph h2 { font-size: 25px; }
.sheet .ph p { font-size: 14px; }
.sheet .pcols { grid-template-columns: minmax(0, 1fr) !important; gap: 0; margin-top: 18px; }
.sheet .pcol + .pcol, .sheet .psec + .psec { margin-top: 24px; }
.sheet .pfull { margin-top: 18px; }
.sheet .tiles { display: grid; grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr)); gap: 12px; }
.sheet .tiles .tdiv { display: none; }
.sheet .tile { max-width: none; min-width: 0; }
.sheet .tile .tb { height: 132px; border-radius: 24px; }
.sheet .pop.one .tiles { grid-template-columns: 124px; justify-content: center; }
.sheet .pop.one .tile { max-width: none; }
.sheet .pop.one .tile .tb { height: 168px; border-radius: 28px; }
.sheet .crow { flex-direction: column; align-items: stretch; gap: 14px; }
.sheet .sws { justify-content: space-between; }
.sheet .ks { min-width: 0; flex: none; }
.sheet .wgrid { grid-template-columns: minmax(0, 1fr); gap: 0; margin-top: 16px; }
.sheet .wdays .sec.first { margin-top: 24px; }
.sheet .wbig .wi .ic { font-size: 50px; }
.sheet .wbig b { font-size: 66px; }
.sheet .hrs div { width: 54px; }
.sheet .pbtn { height: 46px; font-size: 14.5px; }
.sheet .dialw { gap: 8px; }
.sheet .dial { width: 190px; height: 178px; }
.sheet .dial .mid { top: 46px; }
.sheet .dial .mid b { font-size: 42px; }
.sheet .hvac button span { display: none; }
.m .toast { bottom: calc(86px + env(safe-area-inset-bottom, 0px)); }

/* touch: no hover frame "stuck" after tapping */
@media (hover: none) {
  .m .room:hover::after { box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .11), inset 0 1px 0 rgba(255, 255, 255, .05); }
  .m .room.lit:hover::after { box-shadow: inset 0 0 0 1px rgba(var(--lc), .58), inset 0 0 calc(18 * var(--u)) rgba(var(--lc), .07); }
  .m .room:hover { --rim: rgba(255, 255, 255, .11); }
  .m .room.lit:hover { --rim: rgba(var(--lc), .58); }
  .m .card.tap:hover { background: linear-gradient(160deg, rgba(46, 46, 54, .58), rgba(22, 23, 28, .64)); }
  .m .tabs button:not(.act):hover { background: none; }
  .m .lamp:hover, .m .dev:hover { transform: none; }
}
`;

Object.assign(GlassFloorplanCard.prototype, {
  _mobileInit() {
    // safe areas (home indicator / notch)
    const probe = mk('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    this._root.append(probe);
    this._safe = probe;
    const tabs = this.$('.tabs');
    if (tabs) {
      const n = this._M.layers.length;
      tabs.hidden = n < 2;
      tabs.style.setProperty('--tw', `${clamp(Math.floor((Math.min(window.innerWidth, 430) - 40) / Math.max(1, n)), 58, 96)}px`);
    }
    this._wireSheet();
  },

  /* width sets the scale (the plan may shrink a little so card + bar still fit on screen);
   * the layer card goes below the plan, room for the layer bar at the bottom */
  _layoutMobile(W, box = 0) {
    const cs = this._safe ? getComputedStyle(this._safe) : null;
    this._safeB = cs ? parseFloat(cs.paddingBottom) || 0 : 0;
    const M = this._M, S = M.stage, D = M.D, B = M.bbox;
    const cp = this._cornerPad(), pad = Math.max(cp, clamp(Math.round(W * 0.022), 6, 18));
    const top = this.getBoundingClientRect().top + (window.scrollY || 0);
    const preview = this._inPreview();
    // a box from the dashboard (rows in a sections view, `height`): exactly its height – the plan shrinks as far as needed
    const avail = this._ev ? this._ev.h : box || preview ? box : Math.max(360, Math.floor(window.innerHeight - Math.max(0, top) - (this._inEditMode() ? 64 : 0) - (cp ? 12 : 0)));
    // the Home card as a row on the side opposite the floor slider – below the tiles, or above the plan when the slider is
    // below it (_dockSide) – and the tab bar at the bottom – unless they were put into the plan
    const below = !!this._gcard?.classList.contains('dock'), cTop = below && this._dockSide().side === 'top', dock = M.layers.length > 1 && !M.widgets.bar;
    let gH = below ? 60 : 0;
    const tabsH = dock ? 78 + this._safeB : Math.max(16, cp);
    let sy = Math.max(4, cp);
    // the floor navigator: a row above the plan or below it (`mobile: { floor_slider: bottom }`, 16-floors), in the middle
    let NV = null, nh = 0;
    const fb = floorSideM(this._config) === 'bottom';
    if (this._navEl) {
      NV = this._sizeNav(W - 2 * pad, box ? Math.max(48, box * 0.18) : Infinity);
      // a card narrower than the smallest row (e.g. `width: 60%` on a phone): the row is drawn smaller, so it stays inside
      NV.k = Math.min(1, (W - 2 * pad) / Math.max(1, NV.w));
      nh = Math.round(NV.h * NV.k) + 10;
      Object.assign(this._navEl.style, {
        left: `${Math.round((W - NV.w * NV.k) / 2)}px`,
        transform: NV.k < 1 ? `scale(${NV.k.toFixed(4)})` : '', transformOrigin: NV.k < 1 ? '0 0' : '',
      });
      if (!fb) { this._navEl.style.top = `${sy}px`; sy += nh; }
    }
    // the Home card's row as high as the slider's
    // (as wide as the slider too, in the middle, its words as large as the slider's)
    if (below && NV) gH = Math.round(NV.h * NV.k);
    if (below) {
      this._gcard.classList.toggle('tall', gH >= 84);
      this._gcard.classList.toggle('match', !!NV);
      if (NV) this._gcard.style.setProperty('--fz', `${(this._navFz() * NV.k).toFixed(1)}px`);
    }
    const gW = NV ? Math.round(NV.w * NV.k) : W - 2 * pad;
    if (cTop) { this._gcard.style.top = `${sy}px`; sy += gH + 10; }
    // below the plan: the row comes first, then the tiles and the Home card
    const nb = fb ? nh : 0;
    // tiles that did not fit into the plan: rows under it
    const rows = Math.max(this._sideEl ? this._sideRows || 1 : 0, M.sideRowsAll || 0), rowH = rows ? rows * 96 + (rows - 1) * 8 : 0;
    let pu = (W - 2 * pad) / S.w;
    if (avail) pu = Math.min(pu, Math.max(pu * (box ? 0.55 : 0.74), (avail - (cTop ? 0 : gH + 8) - tabsH - sy - 6 - nb - (rowH ? rowH + 10 : 0)) / S.h));
    const u = Math.min(pu * D, 0.9);
    pu = u / D;
    const sw = S.w * pu, sh = S.h * pu, sx = Math.round((W - sw) / 2);
    const gTop = Math.round(sy + sh + 8 + nb + (rowH ? rowH + 10 : 0));
    if (fb && this._navEl) this._navEl.style.top = `${Math.round(sy + sh + 10)}px`;
    const need = (cTop ? gTop - 8 : gTop + gH) + tabsH, H = box || Math.max(avail, need);
    if (!box && this._h !== H) { this._h = H; this.style.height = `${H}px`; }
    this._boxScroll(box && need > box ? need : 0);
    // in a box the tab bar sits at the bottom of the card (or of what scrolls in it), not at the screen's edge
    const tabs = dock && this.$('.tabs.dock');
    if (tabs) Object.assign(tabs.style, box ? { top: `${Math.max(need, box) - 66 - Math.max(12, this._safeB)}px`, bottom: 'auto' } : { top: '', bottom: '' });
    const s = this._root.style;
    s.setProperty('--u', `${u.toFixed(4)}px`);
    s.setProperty('--sw', `${sw.toFixed(1)}px`);
    s.setProperty('--sh', `${sh.toFixed(1)}px`);
    s.setProperty('--sx', `${sx}px`);
    s.setProperty('--sy', `${sy}px`);
    // (a plan that shrank to fit a box: the Home card and the tiles below it keep the card's width)
    const g = 13 * u, l = box ? pad : sx + (B[0] - S.x) * pu + g / 2, w = box ? W - 2 * pad : (B[2] - B[0]) * pu - g;
    // (the Home card: as wide as the slider's row – without one the card's whole width)
    if (below) Object.assign(this._gcard.style, { left: `${Math.round((W - gW) / 2)}px`, ...(cTop ? {} : { top: `${gTop}px` }), width: `${gW}px`, height: `${gH}px` });
    if (this._sideEl) Object.assign(this._sideEl.style, { left: `${l.toFixed(1)}px`, top: `${Math.round(sy + sh + 8 + nb)}px`, width: `${w.toFixed(1)}px`, height: `${rowH}px` });
    this._u = u;
    this._pu = pu;
    this._lv = { S, pu, sx, sy, H };
    // a long layer name in the tab bar gets a little smaller before it is cut off
    fitText(this.shadowRoot.querySelectorAll('.tabs.dock button span'), 0.82);
    this._placeKnob(true);
    this._placeFloorKnob(true);
    this._fitLabels();
    this._fitBtnTiles();
    this._fitGcard();
    this._depLayout();
    this._tmLayout();
    this._declutter();
  },

  /* a box too low for the phone layout (the plan may only shrink so far): the card scrolls inside it */
  _boxScroll(need) {
    this._root.classList.toggle('bscroll', !!need);
    let f = this._root.querySelector(':scope > .bfill');
    if (!need) { f?.remove(); return; }
    if (!f) { f = mk('i', 'bfill'); this._root.append(f); }
    f.style.height = `${need}px`;
  },

  /* drag the sheet down by its header to close it (like on the iPhone) */
  _wireSheet() {
    const pop = this._pop, shell = this._shell, scrim = this._scrim;
    let st = null;
    const set = (dy) => {
      const tr = dy ? `translateY(${dy}px)` : '';
      pop.style.transform = shell.style.transform = tr;
      scrim.style.opacity = dy ? String(clamp(1 - dy / 420, 0.25, 1)) : '';
    };
    pop.addEventListener('pointerdown', (e) => {
      if (!this._pm || !this._popOpen || e.button > 0 || !e.target.closest('.ph, .grab') || e.target.closest('button')) return;
      if ([pop, shell].some((el) => el.getAnimations().some((a) => a.playState === 'running'))) return;
      st = { y: e.clientY, t: performance.now(), dy: 0, id: e.pointerId, v: 0 };
      pop.setPointerCapture(e.pointerId);
    });
    pop.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.id) return;
      const raw = e.clientY - st.y, now = performance.now();
      const dy = raw > 0 ? raw : raw / 5;
      st.v = (dy - st.dy) / Math.max(1, now - st.t);
      st.t = now;
      st.dy = dy;
      set(dy);
    });
    const up = (e) => {
      if (!st || e.pointerId !== st.id) return;
      const { dy, v } = st;
      st = null;
      if (dy > 110 || (dy > 24 && v > 0.45)) { this._dismissSheet(dy); return; }
      if (!dy) return;
      set(0);
      const E = ease('snap', 'ease-out');
      for (const el of [pop, shell]) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: SPRINGS.snap.ms, easing: E });
      scrim.animate([{ opacity: clamp(1 - dy / 420, 0.25, 1) }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    };
    pop.addEventListener('pointerup', up);
    pop.addEventListener('pointercancel', up);
  },

  _dismissSheet(dy) {
    if (!this._popOpen) return;
    const pop = this._pop, shell = this._shell, scrim = this._scrim, wrap = this._popWrap;
    this._popOpen = false;
    this._popRO?.disconnect();
    this._closeMenu();
    wrap.classList.remove('open');
    for (const el of [pop, shell, scrim]) el.getAnimations().forEach((an) => an.cancel());
    const dist = (this._O?.height || window.innerHeight) - (this._popT?.t || 0) + 24;
    const D = 380, E = 'cubic-bezier(.25, .7, .3, 1)';
    for (const el of [pop, shell]) el.animate([{ transform: `translateY(${dy}px)` }, { transform: `translateY(${dist}px)` }], { duration: D, easing: E, fill: 'forwards' });
    scrim.animate([{ opacity: scrim.style.opacity || 1 }, { opacity: 0 }], { duration: D, easing: 'ease-out', fill: 'forwards' });
    clearTimeout(this._popDoneT);
    this._popDoneT = setTimeout(() => {
      if (this._popOpen) return;
      for (const el of [pop, shell, scrim]) {
        el.getAnimations().forEach((an) => an.cancel());
        for (const p of ['transform', 'opacity', 'filter', 'backdropFilter', 'webkitBackdropFilter', 'backgroundColor']) el.style[p] = '';
      }
      wrap.classList.remove('vis');
      topHide(wrap);
      pop.innerHTML = '';
      this._upd = [];
      this._popKind = '';
    }, D + 40);
  },
});
