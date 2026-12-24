/**
 * Knocks from outside, when the page is closed: the browser's own push service, asked for only from a button. The room
 * sends one word (what kind); the service worker has the sentence. Nothing of a letter, and no name, is ever in it.
 */
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export function createPush({ L, key = '', win = globalThis, onChange = () => {} }) {
  let st = '', want = false;
  const N = () => win.Notification, set = (x) => { st = x; onChange(); };
  const reg = async () => (await win.navigator?.serviceWorker?.getRegistration?.()) ?? null;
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
        if (L.state !== 'on') return set('line');
        set('busy');
        const r = await reg(); if (!r?.active) return set('later');
        let sub = await r.pushManager.getSubscription();
        if (sub && !same(sub.options?.applicationServerKey, b64(key))) { await sub.unsubscribe(); sub = null; }
        sub ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
        tell(sub); st = ''; onChange();
      } catch { set('failed'); } finally { want = false; }
    },
    async off() { st = ''; L.pushOff(); try { await (await (await reg())?.pushManager.getSubscription())?.unsubscribe(); } catch { /* the room has forgotten it, and that is enough */ } onChange(); },
    /** The browser changes the address now and then, and the room drops a dead one: made good quietly, never asked again. */
    async renew() {
      if (N()?.permission !== 'granted' || !key || L.state !== 'on') return;
      try { const r = await reg(), sub = await r?.pushManager?.getSubscription(); if (sub && L.push) tell(sub); else if (sub && !L.push && L.prefs && last === null) return; } catch { /* next time */ }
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
