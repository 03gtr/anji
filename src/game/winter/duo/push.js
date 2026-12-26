/**
 * Knocks from outside, when the page is closed: the browser's own push service, asked for only from a button. The room
 * sends one word (what kind); the service worker has the sentence. Nothing of a letter, and no name, is ever in it.
 */
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** How long a press waits for the worker of a first visit, and how long before a dead address may be replaced again. */
export const PATIENCE = 12000, AGAIN = 60000;

/** `wish`: whether this device asked for them, kept on it, so an address that was lost is made good without asking twice. */
export function createPush({ L, key = '', win = globalThis, onChange = () => {}, wish = { get: () => false, set() {} }, patience = PATIENCE }) {
  let st = '', want = false, mended = -Infinity, waiting = false;
  const N = () => win.Notification, set = (x) => { st = x; onChange(); };
  const reg = async () => (await win.navigator?.serviceWorker?.getRegistration?.()) ?? null;
  /** The worker once it is working: on a first visit it is still putting the game away for offline. null: not yet, or there is none. */
  const ready = async (ms) => {
    const r = await reg(); if (!r || r.active) return r;
    const sw = win.navigator.serviceWorker; if (!sw.ready) return null;
    if (!waiting) { waiting = true; sw.ready.then(() => { waiting = false; return P.renew(); }).catch(() => { waiting = false; }); } // however long that takes, it is finished by itself then
    return Promise.race([sw.ready, new Promise((ok) => setTimeout(ok, ms, null))]);
  };
  const fresh = async (r) => {
    let sub = await r.pushManager.getSubscription();
    if (sub && !same(sub.options?.applicationServerKey, b64(key))) { await sub.unsubscribe(); sub = null; }
    return sub ?? r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
  };
  const P = {
    /** 'none' | 'ask' | 'denied' | 'on' | 'off' | 'later' | 'server' | 'line' | 'busy' | 'failed' */
    state() { if (st) return st; if (!N() || !win.navigator?.serviceWorker || !('PushManager' in win)) return 'none'; if (!key) return 'server'; if (N().permission === 'denied') return 'denied'; if (L.push && N().permission === 'granted') return 'on'; return N().permission === 'granted' ? 'off' : 'ask'; },
    async on() {
      if (want) return; want = true; st = '';
      try {
        if (['none', 'server', 'denied'].includes(P.state())) return onChange();
        // the browser's question comes first, while the press is still fresh
        if (N().permission === 'default') await N().requestPermission();
        if (N().permission !== 'granted') return onChange();
        wish.set(true);
        if (L.state !== 'on') return set('line');
        set('busy');
        const r = await ready(patience); if (!r?.active) return set('later');
        tell(await fresh(r)); st = ''; onChange();
      } catch { set('failed'); } finally { want = false; }
    },
    async off() { st = ''; wish.set(false); L.pushOff(); try { await (await (await reg())?.pushManager.getSubscription())?.unsubscribe(); } catch { /* the room has forgotten it, and that is enough */ } onChange(); },
    /** The browser changes the address now and then, and the room drops a dead one: made good quietly, never asked again. */
    async renew({ dead = false } = {}) {
      if (N()?.permission !== 'granted' || !key || L.state !== 'on' || want) return;
      if (!wish.get()) { // turned off here, or never on. A device from before this was kept still has its address; one that was turned off with no line has none, and the room is told again
        if (!L.push) return;
        want = true; let sub; try { sub = await (await reg())?.pushManager?.getSubscription(); } catch { return; } finally { want = false; }
        if (!sub) { L.pushOff(); return onChange(); }
        wish.set(true);
      }
      if (dead) { if (Date.now() - mended < AGAIN) return; mended = Date.now(); last = null; }
      want = true;
      try {
        const r = await reg(); if (!r?.active) return void ready(0);
        if (dead) await (await r.pushManager.getSubscription())?.unsubscribe();
        const sub = await fresh(r); if (!wish.get()) return;
        tell(sub); if (st === 'line' || st === 'later' || st === 'failed') st = ''; onChange();
      } catch { /* next time */ } finally { want = false; }
    },
    prefs(o) { L.setPrefs({ ...L.prefs, ...o, tz: -new Date().getTimezoneOffset() }); },
    /** While the page is open behind something else. */
    async local(text, tag) { if (N()?.permission !== 'granted' || P.state() !== 'on') return; try { await (await reg())?.showNotification('الحديقة السرّية', { body: text, tag: `sg-${tag}`, lang: 'ar', dir: 'rtl' }); } catch { /* not shown, and it is in the list anyway */ } },
  };
  let last = null;
  const same = (a, b) => { if (!a) return true; const x = new Uint8Array(a); return x.length === b.length && x.every((v, i) => v === b[i]); };
  const tell = (sub) => { const j = sub.toJSON(); if (last === j.endpoint && L.push) return; last = j.endpoint; L.pushOn({ endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } }, { ...L.prefs, tz: -new Date().getTimezoneOffset() }); };
  return P;
}
