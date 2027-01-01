/**
 * What a device remembers of the missions for two, under `w.coop`: how often each was ended, what is open and how far, and
 * what it brought. Each of the two devices has its own. An older game does not know the key and keeps it as it is.
 */
import { cleanState, IDS } from './logic.js';
import { ARCS } from './words.js';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** Nothing here can be bought and nothing in the stories asks for it. */
export const BADGES = [
  { id: 'light', name: 'حرّاس المنارة', text: 'خلصتوا المنارة كلها', ok: (c) => ARCS[0].missions.every((m) => c.done[m]) },
  { id: 'mad', name: 'مساعدين نرجس', text: 'خلصتوا الورشة كلها', ok: (c) => ARCS[1].missions.every((m) => c.done[m]) },
  { id: 'fest', name: 'أصحاب المهرجان', text: 'فتحتوا المهرجان', ok: (c) => ARCS[2].missions.every((m) => c.done[m]) },
  { id: 'vale', name: 'ربع سنوكي', text: 'وصلتوا سنوكي لبيته', ok: (c) => ARCS[3].missions.every((m) => c.done[m]) },
  { id: 'clean', name: 'بلا ولا غلطة', text: 'مهمة كاملة بلا غلط', ok: (c, s) => s?.slips === 0 && !['coDuel', 'coRelay'].includes(s.id) },
  { id: 'ten', name: 'عقلين براس', text: 'عشر مهمات مختلفة سوة', ok: (c) => Object.keys(c.done).length >= 10 },
  { id: 'smoke', name: 'دخان بفريق', text: 'خلصتوا درفت الفريق', ok: (c) => c.done.coRelay },
];
export const freshCoop = () => ({ done: {}, paid: [], at: {}, badges: [], last: {} });
export function cleanCoop(raw) {
  const r = isObj(raw) ? raw : {}, pick = (o, f) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k]) => IDS.includes(k)).map(([k, v]) => [k, f(v)]).filter(([, v]) => v !== null)), list = (v, ok) => [...new Set((Array.isArray(v) ? v : []).filter(ok))];
  return {
    ...r, done: pick(r.done, (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 1e6) : null)), last: pick(r.last, (v) => (Number.isFinite(v) ? v : null)), paid: list(r.paid, (x) => IDS.includes(x)), badges: list(r.badges, (x) => BADGES.some((b) => b.id === x)),
    at: pick(r.at, (v) => { const s = isObj(v) && Number.isInteger(v.n) && v.n >= 0 ? cleanState(v.s) : null; return s && !s.done ? { n: v.n, s } : null; }),
  };
}
/** A mission came to its end here. Counted once for each time it was played, given for once. Changes `c`. */
export function finished(c, s) {
  if (!s.done) return { first: false, badges: [], old: true };
  delete c.at[s.id]; if (c.last[s.id] === s.run) return { first: false, badges: [], old: true };
  c.last[s.id] = s.run; c.done[s.id] = (c.done[s.id] ?? 0) + 1; const first = !c.paid.includes(s.id); if (first) c.paid.push(s.id);
  const got = BADGES.filter((b) => !c.badges.includes(b.id) && b.ok(c, s)); c.badges.push(...got.map((b) => b.id));
  return { first, badges: got, old: false };
}
/** The mission to offer first: one that is open, else the next that was never ended. */
export const nextOf = (c) => ARCS.flatMap((a) => a.missions).find((m) => c.at[m]) ?? ARCS.flatMap((a) => a.missions).find((m) => !c.done[m]) ?? null;
