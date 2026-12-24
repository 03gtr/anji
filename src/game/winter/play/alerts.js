/**
 * The browser's own notifications: off until she turns them on herself, from a button, after reading what they are. The
 * browser's answer is final: a refusal is remembered by the browser, said plainly here, and never asked about again.
 * There is no server, so nothing can arrive once the page is closed, and nothing here pretends otherwise.
 */
export function createAlerts({ settings, win = globalThis } = {}) {
  const stop = () => { if (timer) win.clearTimeout(timer); timer = 0; };
  const N = () => win.Notification;
  const state = () => (!N() ? 'none' : N().permission === 'granted' ? (settings.get().alerts ? 'on' : 'off') : N().permission === 'denied' ? 'denied' : 'ask');
  let timer = 0;
  async function show(title, body) {
    if (state() !== 'on') return false;
    const o = { body, lang: 'ar', dir: 'rtl', tag: 'winter', silent: false };
    // phones only allow it through the service worker, computers also without
    try { const reg = await win.navigator?.serviceWorker?.getRegistration?.(); if (reg?.showNotification) { await reg.showNotification(title, o); return true; } } catch { /* the other way, then */ }
    try { const n = new (N())(title, o); n.onclick = () => { win.focus?.(); n.close(); }; return true; } catch { return false; }
  }
  return {
    state, show,
    /** From her own press only. */
    async allow() {
      if (!N()) return 'none';
      if (N().permission === 'default') { try { await N().requestPermission(); } catch { return state(); } }
      if (N().permission === 'granted') settings.set({ alerts: true });
      return state();
    },
    off() { settings.set({ alerts: false }); stop(); return state(); },
    /** The page went to the back: at most one reminder, a good while later, and only if something is really waiting. */
    away(waiting, ms = 15 * 60000) { stop(); if (state() !== 'on') return; timer = win.setTimeout(() => { const t = waiting(); if (t) show('الحديقة السرّية', t); }, ms); },
    back: stop,
  };
}
