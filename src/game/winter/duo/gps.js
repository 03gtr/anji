/**
 * Where this device really is, over the real roads. Nothing here runs before she or he presses the button that says so;
 * nothing is kept, nothing leaves the device from here, and it stops when the map closes. The game's own village is
 * elsewhere (world/map.js shortens the plain between the villages); this puts the same OpenStreetMap roads back to scale.
 */
import { PLACES, PUBLIC_SPOTS, roads } from '../world/map.js';

const LON = 43.1, X0 = 231.5, MX = 89215, MZ = 110950;
const PIECES = [[36.76, 1], [36.7185, 0.3], [36.6965, 1], [36.6835, 0.2], [36.6135, 1], [36.588, 1]], TOP = -2799.1;
/** Game metres south → true latitude: the way back from what the bake shortened. */
export function latOf(z) {
  let at = TOP;
  for (let i = 0; i < PIECES.length - 1; i++) { const [a, s] = PIECES[i], b = PIECES[i + 1][0], len = (a - b) * MZ * s; if (z <= at + len || i === PIECES.length - 2) return a - (z - at) / (MZ * s); at += len; }
  return NaN;
}
/** A real position in metres east and south of the map's corner, everywhere at one scale. */
export const metres = (lat, lon) => [(lon - LON) * MX, (PIECES[0][0] - lat) * MZ];
export const fromGame = (x, z) => [x - X0, (PIECES[0][0] - latOf(z)) * MZ];
export const realRoads = () => roads.map((r) => ({ k: r.k, p: r.p.map(([x, z]) => fromGame(x, z)) }));
const NAMES = { alqosh: 'القوش', sharafiya: 'الشرفية', telskof: 'تلسقف', hormizd: 'دير الربان هرمز', school: 'المدرسة', clinic: 'المركز الصحي', fuel: 'محطة الوقود', club: 'النادي', post: 'البريد', sweets: 'الحلويات', market: 'السوگ', falafel: 'الفلافل' };
/** Public places only: no home and no workplace is on this map. */
export const spots = () => [...Object.entries(PLACES).map(([id, p]) => ({ id, big: true, name: NAMES[id], at: fromGame(...p) })), ...Object.entries(PUBLIC_SPOTS).map(([id, p]) => ({ id, name: NAMES[id] ?? id, at: fromGame(...p) }))];
/** How well a position is known: 'exact' may be drawn as a point; 'about' is a neighbourhood; 'rough' is a district (the network's guess, or «approximate» chosen in the phone), and is never drawn or spoken of as a point. */
export const sharp = (acc) => (acc === null || acc === undefined ? 'about' : acc <= 60 ? 'exact' : acc <= 500 ? 'about' : 'rough');
/** Seconds a rough first answer is still being made better, before it is said that this device gives no more. */
export const SETTLE = 40;
export const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const heading = (a, b) => ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'][Math.round(((Math.atan2(b[0] - a[0], a[1] - b[1]) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];

/** The device's own answer, as it is: 'idle' | 'asking' | 'on' | 'denied' | 'missing' | 'late' | 'none'. */
/** What the browser says of its own accord: 'granted' | 'denied' | 'prompt', or '' where it does not say. Asks nobody anything. */
export const allowed = async (perms = globalThis.navigator?.permissions) => { try { return (await perms.query({ name: 'geolocation' })).state; } catch { return ''; } };
/** One question from one press: 'on' | 'denied' | 'missing' | 'late' | 'none'. Where the device is goes nowhere, not even back to whoever asked. */
export const askPlace = (geo = globalThis.navigator?.geolocation) => new Promise((ok) => {
  if (!geo) return ok('none');
  geo.getCurrentPosition(() => ok('on'), (e) => ok({ 1: 'denied', 3: 'late' }[e?.code] ?? 'missing'), { enableHighAccuracy: false, timeout: 30000, maximumAge: 600000 });
});
export function createGps({ geo = globalThis.navigator?.geolocation, onChange = () => {} } = {}) {
  let id = null, turn = 0;
  const G = { state: 'idle', at: null, since: 0, start, stop, get better() { return G.state === 'on' && sharp(G.at?.acc) !== 'exact' && Date.now() - G.since < SETTLE * 1000; } };
  const set = (o) => { Object.assign(G, o); onChange(G); };
  /** Exact first. A computer, or a phone indoors, may have no satellite to ask: then once more, for whatever the device does know. */
  function start({ exact = true } = {}) {
    if (!geo) return set({ state: 'none' });
    stop(true); if (exact) set({ state: 'asking', at: null, off: false, since: Date.now() });
    const mine = ++turn, w = geo.watchPosition((p) => { // some browsers answer before they have given the watch a number
      if (turn !== mine) return;
      const { latitude: lat, longitude: lon, accuracy } = p.coords; if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      set({ state: 'on', at: { lat, lon, acc: Number.isFinite(accuracy) ? accuracy : null, t: Date.now() } });
    }, async (e) => {
      if (turn !== mine) return; const s = { 1: 'denied', 2: 'missing', 3: 'late' }[e?.code] ?? 'missing';
      if (s === 'denied') { stop(true); set({ state: s, at: null, off: false }); const now = turn; if ((await allowed()) === 'granted' && turn === now) set({ off: true }); return; } // allowed here, and refused all the same: it is off in the device itself
      if (G.at) return; if (exact) return start({ exact: false }); set({ state: s });
    }, exact ? { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 } : { enableHighAccuracy: false, timeout: 30000, maximumAge: 600000 });
    if (turn === mine) id = w; else geo.clearWatch(w);
  }
  function stop(quiet = false) { turn++; if (id !== null) geo?.clearWatch(id); id = null; if (!quiet) set({ state: 'idle', at: null }); }
  return G;
}
