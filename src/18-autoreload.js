/* ================================================================== Reload after an update
 * Home Assistant loads the card's file once, when the dashboard opens. After an update (HACS or a new file in /www)
 * every open browser, wall tablet and phone keeps running the old version until someone reloads the page.
 * The card looks for a newer version of itself now and then and reloads the page once it is idle:
 *  - HACS: the resource's address in Home Assistant gets a new `?hacstag=` after an update (lovelace/resources)
 *  - manual: the file itself changes (ETag / Last-Modified of a HEAD request)
 * The new file's VERSION is read before reloading, so the page reloads only for a different version, and at most
 * once per version and tab (no loops when a cache keeps serving the old file). It waits while a pop-up, the floor
 * plan editor or the dashboard editor is open, and for 30 s without a touch, click or key – or reloads right away
 * while the page is in the background. `auto_reload: false` on any card switches it off. */
const UPD = {
  hass: null, off: false, started: false, busy: false, pending: null, lastCheck: 0, lastInput: Date.now(),
  sig: undefined, lastGet: 0, seen: new Set(), cards: new Set(), waitT: 0,
};
const UPD_EVERY = 10 * 60e3, UPD_IDLE = 30e3, UPD_KEY = 'gfc-reloaded-for';
const UPD_FILE = /\/glass-floorplan-card[^/?#]*\.js(?:[?#]|$)/;

function updWatch(card) {
  UPD.cards.add(card);
  if (card._config?.auto_reload === false) UPD.off = true;
  if (card._hass) UPD.hass = card._hass;
  if (UPD.started || UPD.off || VERSION === 'dev' || !UPD.hass) return;
  UPD.started = true;
  const input = () => { UPD.lastInput = Date.now(); };
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(ev, input, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (UPD.pending) updReload(); }
    else if (Date.now() - UPD.lastCheck > 60e3) updCheck();
  });
  window.addEventListener('online', () => setTimeout(updCheck, 5e3));
  setTimeout(updCheck, 20e3);
  setInterval(updCheck, UPD_EVERY);
}
function updUnwatch(card) { UPD.cards.delete(card); }

/* the address this page loaded the card from */
function updLoadedUrl() {
  const s = [...document.querySelectorAll('script[src]')].find((e) => UPD_FILE.test(e.src));
  if (s) return s.src;
  const r = performance.getEntriesByType?.('resource')?.find((e) => UPD_FILE.test(e.name));
  return r?.name || null;
}

async function updFetchVersion(url) {
  const r = await fetch(url, { cache: 'reload', credentials: 'same-origin' });
  if (!r.ok) return null;
  return (await r.text()).match(/const VERSION = '([^']+)'/)?.[1] || null;
}

async function updCheck() {
  if (UPD.off || UPD.busy || UPD.pending || !UPD.hass || navigator.onLine === false) return;
  UPD.busy = true;
  UPD.lastCheck = Date.now();
  try {
    const loaded = updLoadedUrl();
    let url = null;
    try {
      const res = await UPD.hass.callWS({ type: 'lovelace/resources' });
      url = (res || []).map((x) => x.url).find((u) => UPD_FILE.test(String(u || '')));
    } catch (e) { /* YAML resources or no permission: fall back to the loaded file */ }
    url = url ? new URL(url, location.href).href : loaded;
    if (!url) return;
    let ver = null;
    if (loaded && url !== loaded) {
      // HACS: a new hacstag – read each new address once
      if (UPD.seen.has(url)) return;
      UPD.seen.add(url);
      ver = await updFetchVersion(url);
    }
    else {
      // the same address: has the file changed?
      let sig = null;
      try {
        const r = await fetch(url, { method: 'HEAD', cache: 'no-store', credentials: 'same-origin' });
        if (r.ok) sig = r.headers.get('etag') || r.headers.get('last-modified') || null;
      } catch (e) { /* offline */ }
      if (sig) {
        if (UPD.sig === undefined) UPD.sig = sig;
        else if (sig !== UPD.sig) { UPD.sig = sig; ver = await updFetchVersion(url); }
      } else if (Date.now() - UPD.lastGet > 3 * UPD_EVERY) {
        // no validators from the server: read the whole file now and then
        UPD.lastGet = Date.now();
        ver = await updFetchVersion(url);
      }
    }
    if (!ver || ver === VERSION) return;
    let done = null;
    try { done = sessionStorage.getItem(UPD_KEY); } catch (e) { /* private mode */ }
    if (done === ver) {
      // we reloaded for this version already and still run the old one – a cache in between, do not loop
      console.warn(`Glass Floorplan: version ${ver} is installed, but this page still runs ${VERSION}. Clear the browser cache to update.`);
      UPD.off = true;
      return;
    }
    // refresh the cached copy of the address this page loads, then reload when nobody is using the page
    if (loaded && loaded !== url) await fetch(loaded, { cache: 'reload', credentials: 'same-origin' }).catch(() => {});
    console.info(`Glass Floorplan: version ${ver} installed (running ${VERSION}) – reloading the page when idle`);
    UPD.pending = ver;
    updWhenIdle();
  } catch (e) {
    /* network trouble: try again next time */
  } finally {
    UPD.busy = false;
  }
}

function updBusy() {
  if (document.querySelector('glass-floorplan-editor')) return true;            // floor plan editor
  if (/[?&]edit=1\b/.test(location.search)) return true;                          // dashboard editor
  for (const c of UPD.cards) if (c.isConnected && c._popOpen) return true;       // a pop-up of the card
  return Date.now() - UPD.lastInput < UPD_IDLE;
}

function updWhenIdle() {
  clearTimeout(UPD.waitT);
  if (!UPD.pending) return;
  if (document.hidden || !updBusy()) updReload();
  else UPD.waitT = setTimeout(updWhenIdle, 5e3);
}

function updReload() {
  if (!UPD.pending) return;
  try { sessionStorage.setItem(UPD_KEY, UPD.pending); } catch (e) { /* private mode */ }
  UPD.pending = null;
  location.reload();
}
