/* Demo only: a small stand-in for Home Assistant's card helpers (window.loadCardHelpers), so a room's view can open in the
 * card's pop-up without Home Assistant. Draws tile, heading, entities, thermostat, media-control and markdown cards roughly
 * like Home Assistant's default dark theme. Home Assistant brings its own. */
(() => {
  if (window.loadCardHelpers) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const name = (h, id) => h?.states[id]?.attributes?.friendly_name || id;
  const on = (st) => ['on', 'open', 'playing', 'heat'].includes(st?.state);
  const stateText = (st) => {
    if (!st) return 'unavailable';
    const u = st.attributes?.unit_of_measurement;
    if (st.entity_id.startsWith('climate.')) return `${st.attributes.current_temperature ?? '–'} °C · ${st.state}`;
    if (st.entity_id.startsWith('light.') && on(st) && st.attributes.brightness) return `${Math.round(st.attributes.brightness / 2.55)} %`;
    if (st.entity_id.startsWith('cover.') && st.attributes.current_position != null) return `${st.state} · ${st.attributes.current_position} %`;
    return u ? `${st.state} ${u}` : st.state;
  };
  const DOT = { light: '#ffc640', switch: '#ffc640', cover: '#9c6bff', climate: '#ff8100', sensor: '#44739e', media_player: '#4a8bff' };
  const CSS = `:host { display: block; font-family: Roboto, system-ui, sans-serif; color: #e1e1e1; }
    .c { background: var(--ha-card-background, var(--card-background-color, #1c1c1e)); border: 1px solid var(--ha-card-border-color, rgba(255,255,255,.06)); border-radius: var(--ha-card-border-radius, 12px); color: var(--primary-text-color, #e1e1e1); box-sizing: border-box; height: 100%; }
    .tile { display: flex; align-items: center; gap: 10px; padding: 10px; min-height: 56px; cursor: pointer; }
    .ic { width: 36px; height: 36px; border-radius: 50%; flex: none; display: grid; place-items: center; background: rgba(255,255,255,.07); }
    .ic i { width: 12px; height: 12px; border-radius: 50%; background: #8a8a8f; }
    .on .ic { background: color-mix(in srgb, var(--dc) 22%, transparent); } .on .ic i { background: var(--dc); }
    .t b { display: block; font-size: 14px; font-weight: 500; } .t span { font-size: 12px; color: #9b9ba0; }
    .hd { font-size: 16px; font-weight: 500; padding: 12px 4px 2px; }
    .ents { padding: 4px 16px 10px; } .ents h1 { font-size: 22px; font-weight: 400; margin: 14px 0 6px; }
    .row { display: flex; align-items: center; gap: 14px; padding: 8px 0; cursor: pointer; } .row .t { flex: 1; } .row .t b { font-weight: 400; }
    .sw { width: 34px; height: 14px; border-radius: 7px; background: #5e5e63; position: relative; } .sw::after { content: ''; position: absolute; left: -2px; top: -3px; width: 20px; height: 20px; border-radius: 50%; background: #bbb; }
    .on .sw { background: color-mix(in srgb, #03a9f4 50%, transparent); } .on .sw::after { left: 16px; background: #03a9f4; }
    .th { padding: 18px; text-align: center; } .th .big { font-size: 46px; font-weight: 300; margin: 10px 0 4px; } .th span { color: #9b9ba0; font-size: 13px; }
    .md { padding: 16px; font-size: 14px; line-height: 1.5; }
    .mc { padding: 16px; display: flex; gap: 14px; align-items: center; } .mc .art { width: 64px; height: 64px; border-radius: 8px; background: linear-gradient(135deg, #4a8bff, #9c6bff); flex: none; }`;
  class DemoCard extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    setConfig(c) { this._c = c; }
    getGridOptions() { return { columns: this._c.type === 'tile' ? 6 : 12 }; }
    // like Home Assistant's cards: drawn only after they are put on the page, a moment later
    set hass(h) { this._h = h; if (this._drawn) this._draw(); }
    connectedCallback() { if (!this._drawn) setTimeout(() => { this._drawn = true; if (this._h) this._draw(); }, 250); }
    _toggle(id) {
      const d = id.split('.')[0];
      if (['light', 'switch'].includes(d)) this._h.callService(d, 'toggle', { entity_id: id });
      else if (d === 'cover') this._h.callService('cover', this._h.states[id]?.state === 'open' ? 'close_cover' : 'open_cover', { entity_id: id });
      else this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: id }, bubbles: true, composed: true }));
    }
    _draw() {
      const c = this._c, h = this._h, st = h?.states[c.entity];
      let html = '';
      if (c.type === 'tile') html = `<div class="c tile${on(st) ? ' on' : ''}" data-e="${esc(c.entity)}" style="--dc:${DOT[c.entity.split('.')[0]] || '#44739e'}"><div class="ic"><i></i></div><div class="t"><b>${esc(name(h, c.entity))}</b><span>${esc(stateText(st))}</span></div></div>`;
      else if (c.type === 'heading') html = `<div class="hd">${esc(c.heading)}</div>`;
      else if (c.type === 'entities') html = `<div class="c ents">${c.title ? `<h1>${esc(c.title)}</h1>` : ''}${(c.entities || []).map((id) => { const s = h?.states[id]; return `<div class="row${on(s) ? ' on' : ''}" data-e="${esc(id)}" style="--dc:${DOT[id.split('.')[0]] || '#44739e'}"><div class="ic"><i></i></div><div class="t"><b>${esc(name(h, id))}</b></div>${/^(light|switch)\./.test(id) ? '<i class="sw"></i>' : `<span>${esc(stateText(s))}</span>`}</div>`; }).join('')}</div>`;
      else if (c.type === 'thermostat') html = `<div class="c th"><b>${esc(name(h, c.entity))}</b><div class="big">${esc(st?.attributes?.temperature ?? '–')} °C</div><span>${esc(stateText(st))}</span></div>`;
      else if (c.type === 'media-control') html = `<div class="c mc"><div class="art"></div><div class="t"><b>${esc(st?.attributes?.media_title || name(h, c.entity))}</b><span>${esc(name(h, c.entity))} · ${esc(st?.state)}</span></div></div>`;
      else if (c.type === 'markdown') html = `<div class="c md">${esc(c.content).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</div>`;
      else html = `<div class="c md">${esc(c.type)}</div>`;
      this.shadowRoot.innerHTML = `<style>${CSS}</style>${html}`;
      this.shadowRoot.querySelectorAll('[data-e]').forEach((el) => el.addEventListener('click', () => this._toggle(el.dataset.e)));
    }
  }
  customElements.define('demo-ha-card', DemoCard);
  // like Home Assistant: the first card of a type waits for its code (here 0.9 s) and asks to be made again (ll-rebuild)
  const loaded = new Set(['heading']), loading = {};
  window.loadCardHelpers = () => Promise.resolve({
    createCardElement(cfg) {
      if (!loaded.has(cfg.type)) {
        // (an element not defined yet, as Home Assistant hands out while a card's code loads)
        const ph = document.createElement('demo-ha-lazy-card');
        ph.style.cssText = 'display:block;height:36px';
        (loading[cfg.type] ||= new Promise((r) => setTimeout(() => { loaded.add(cfg.type); r(); }, 900))).then(() => ph.dispatchEvent(new Event('ll-rebuild', { bubbles: true, composed: true })));
        return ph;
      }
      const el = document.createElement('demo-ha-card'); el.setConfig(cfg); return el;
    },
  });
})();
