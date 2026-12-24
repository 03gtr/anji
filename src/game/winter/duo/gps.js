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
export const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const heading = (a, b) => ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'][Math.round(((Math.atan2(b[0] - a[0], a[1] - b[1]) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];

/** The device's own answer, as it is: 'idle' | 'asking' | 'on' | 'denied' | 'missing' | 'late' | 'none'. */
export function createGps({ geo = globalThis.navigator?.geolocation, onChange = () => {} } = {}) {
  let id = null, slow = 0;
  const G = { state: 'idle', at: null, start, stop };
  const set = (o) => { Object.assign(G, o); onChange(G); };
  function start() {
    if (!geo) return set({ state: 'none' });
    stop(true); set({ state: 'asking', at: null });
    const mine = (id = geo.watchPosition((p) => {
      if (id !== mine) return;
      const { latitude: lat, longitude: lon, accuracy } = p.coords; if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      set({ state: 'on', at: { lat, lon, acc: Number.isFinite(accuracy) ? accuracy : null, t: Date.now() } });
    }, (e) => { if (id !== mine) return; const s = { 1: 'denied', 2: 'missing', 3: 'late' }[e?.code] ?? 'missing'; if (s === 'denied') stop(true); if (s === 'denied' || !G.at) set({ state: s, at: s === 'denied' ? null : G.at }); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 }));
    void slow;
  }
  function stop(quiet = false) { if (id !== null) geo?.clearWatch(id); id = null; if (!quiet) set({ state: 'idle', at: null }); }
  return G;
}
