/**
 * What a device remembers of the track and the booths, under `w.drift`: bests, the ghost of the fastest lap, what is worn on
 * the car. Each device has its own; nothing here is needed by a story, and an older game keeps the key as it is.
 */
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v), num = (v, a, b) => (Number.isFinite(v) && v >= a && v <= b ? v : null);
/** What a round, a lap or a booth gives: worn on the car's own paint, on the device of whoever won it. `need`: what has to have been done. */
export const STYLES = [
  { id: 'plain', name: 'بلا شي', need: null }, { id: 'stripe', name: 'خط ثلجي', c: '#dfeaf6', need: ['solo', 1500], text: '١٥٠٠ نقطة بجولة درفت' }, { id: 'flame', name: 'لهيب', c: '#e2673a', need: ['solo', 4000], text: '٤٠٠٠ نقطة بجولة درفت' },
  { id: 'night', name: 'ليل الحديقة', c: '#4b63c9', need: ['lap', 50, 'less'], text: 'دورة أقل من ٥٠ ثانية' }, { id: 'rose', name: 'وردي نرجس', c: '#e58bb0', need: ['repair', 1], text: 'صلّح سخّان عمو برغي' }, { id: 'gold', name: 'ذهبي الفريق', c: '#d8ac4a', need: ['relay', 1], text: 'درفت بفريق واحد' },
];
export const BOOTHS = ['ghost', 'hunt', 'photo', 'repair', 'dabke'], KEYS = ['solo', 'lap', 'duel', 'relay', 'hunt', 'photo', 'repair', 'dabke'];
export const LESS = new Set(['lap', 'hunt', 'repair']);
export const freshDrift = () => ({ best: {}, ghost: null, style: 'plain', plays: {}, paid: [] });
/** The ghost: ten places a second at most, whole decimetres, so that it stays a small thing in the save. */
export const cleanGhost = (g) => (isObj(g) && num(g.t, 5, 600) !== null && Array.isArray(g.p) && g.p.length >= 9 && g.p.length <= 3600 && g.p.length % 3 === 0 && g.p.every((x) => Number.isInteger(x) && Math.abs(x) < 1e5) ? { t: g.t, p: g.p } : null);
export function cleanDrift(raw) {
  const r = isObj(raw) ? raw : {}, few = (o, hi) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, v]) => KEYS.includes(k) && num(v, 0, hi) !== null));
  const d = { ...r, best: few(r.best, 1e6), plays: few(r.plays, 1e6), ghost: cleanGhost(r.ghost), paid: [...new Set((Array.isArray(r.paid) ? r.paid : []).filter((x) => KEYS.includes(x)))], style: 'plain' };
  if (STYLES.some((s) => s.id === r.style) && has(d, r.style)) d.style = r.style; return d;
}
export const has = (d, id) => { const s = STYLES.find((x) => x.id === id); if (!s) return false; if (!s.need) return true; const [k, v, less] = s.need, b = d.best[k]; return b !== undefined && (LESS.has(k) && less ? b <= v : k === 'repair' ? true : b >= v); };
/** A result: kept when it is the best. Returns { best, first, opened }. Changes `d`. */
export function result(d, k, v) {
  const had = STYLES.filter((s) => has(d, s.id)).map((s) => s.id), was = d.best[k], best = was === undefined || (LESS.has(k) ? v < was : v > was);
  if (best) d.best[k] = v; d.plays[k] = (d.plays[k] ?? 0) + 1; const first = !d.paid.includes(k); if (first) d.paid.push(k);
  return { best, was, first, opened: STYLES.filter((s) => !had.includes(s.id) && has(d, s.id)) };
}
