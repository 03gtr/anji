/**
 * What the trail remembers, one book for each of them, under `w.trail`. An older game does not know the key and keeps it as it
 * is; a game that never had it begins with an empty one. Nothing here touches the winter story's own progress.
 */
export const WHO = ['ryan', 'anji'];
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const ids = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && x.length < 40))].slice(0, 200) : []);
const small = (v) => Object.fromEntries(Object.entries(isObj(v) ? v : {}).filter(([k, x]) => k.length < 40 && (typeof x === 'boolean' || (Number.isFinite(x) && Math.abs(x) < 1e7) || (typeof x === 'string' && x.length < 60))).slice(0, 80));
/** done: missions told to their end; at: the one left half way, and the part it had reached; picks: what was chosen; got: what the other's signs said; bits: small things found; paid: what was already given for. */
export const freshBook = () => ({ done: [], at: null, picks: {}, got: {}, bits: [], paid: [], best: {}, seen: [] });
export function cleanBook(raw) {
  const r = isObj(raw) ? raw : {}, at = isObj(r.at) && typeof r.at.id === 'string' && Number.isInteger(r.at.part) && r.at.part >= 0 && r.at.part < 20 ? { id: r.at.id.slice(0, 40), part: r.at.part } : null;
  return { ...r, done: ids(r.done), at, picks: small(r.picks), got: small(r.got), bits: ids(r.bits), paid: ids(r.paid), best: small(r.best), seen: ids(r.seen) };
}
export const cleanTrail = (raw) => ({ ...(isObj(raw) ? raw : {}), ...Object.fromEntries(WHO.map((id) => [id, cleanBook(isObj(raw) ? raw[id] : null)])) });
