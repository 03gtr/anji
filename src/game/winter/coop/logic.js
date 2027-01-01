/**
 * What two people on two devices solve together, with no picture, clock or line in it. A mission is a small machine:
 * `make` lays a part out from a seed, `act` is what one of the two does, `view` is what one of the two may see. Both devices
 * hold the same state; neither screen ever shows all of it, and every act belongs to one of them. Pure: played in Node.
 */
import { beam } from '../trail/logic.js';

export const WHO = ['ryan', 'anji'], OTHER = { ryan: 'anji', anji: 'ryan' };
/** The same numbers on both devices from the same beginning. */
export function rng(...seed) {
  let n = 7; for (const s of seed) n = (n * 48271 + (Math.floor(Math.abs(s)) % 2147483629) + 11) % 2147483647;
  const r = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; r(); r();
  r.int = (a, b) => a + Math.floor(r() * (b - a + 1)); r.pick = (l) => l[Math.floor(r() * l.length)];
  r.mix = (l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  return r;
}
const range = (n) => Array.from({ length: n }, (_, i) => i), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

export const COLOURS = [{ name: 'أحمر', hex: '#e2574c' }, { name: 'أزرق', hex: '#5a9bf0' }, { name: 'أصفر', hex: '#f3c64b' }, { name: 'أخضر', hex: '#62bf7a' }, { name: 'أبيض', hex: '#f2f0ea' }, { name: 'بنفسجي', hex: '#a883e6' }];
export const SHAPES = [{ name: 'مسنّن', d: 'M12 3l2 3 3-1 1 3 3 1-1 3 1 3-3 1-1 3-3-1-2 3-2-3-3 1-1-3-3-1 1-3-1-3 3-1 1-3 3 1z' }, { name: 'لولب', d: 'M6 5h12M6 9h12M6 13h12M6 17h12M8 5v14M16 5v14' }, { name: 'جرس', d: 'M5 17c2-2 2-4 2-7a5 5 0 0 1 10 0c0 3 0 5 2 7zM10 20h4' }];
export const BUTTONS = ['البطة', 'الجزرة', 'القبعة', 'السمچة'], LAMPS = ['أحمر', 'أصفر', 'أخضر'], STICKERS = [0, 1, 3, 4];
export const NOTES = [523, 587, 659, 784, 880];
/** Two crates of odds and ends. `is`: how somebody who only has the list would tell it. */
export const GOODS = [
  ['فانوس', 'يضوي وما بيه سلك'], ['حبل زينة', 'طويل وبيه ورق ملوّن'], ['طبل', 'ينضرب وما يزعل'], ['مظلّة', 'تنفتح وتتسكر، والمطر يكرهها'], ['ساعة رمل', 'تحسب الوگت وهي ساكتة'], ['مكنسة', 'ترگص بالبيت وتلم التراب'], ['دلو', 'يشيل المي وما يشرب'], ['كرسي صغير', 'عنده أربع رجلين وما يمشي'],
  ['قوري چاي', 'عنده خشم ويصفّر من يحتر'], ['مرايا', 'كلمن يباوع بيها يشوف واحد حلو'], ['مفتاح چبير', 'سنونه من حديد وما يعض'], ['وسادة', 'كل ليلة يحطون راسهم عليها'], ['جرس', 'لسانه جوّه ويحچي من يهتز'], ['شمعة', 'تبچي وهي تضوي'], ['كتاب', 'بيه أوراق ومو شجرة'], ['طيارة ورق', 'تطير وخيطها بإيدك'],
];

// ── the little puzzles, shared by the missions ──
const lens = {
  make: ({ base }, part) => ({ order: base.mix(range(6)).slice(0, 4), book: base.mix(range(6)), k: part % 4, lamp: null, dug: [] }),
  act(p, by, a) {
    if (a.do === 'lamp') { if (by !== 'anji') return { no: 'role' }; if (!int(a.m, 0, 5) || p.dug.includes(a.m)) return { no: 'bad' }; return { p: { ...p, lamp: a.m }, fx: 'set' }; }
    if (a.do === 'dig') { if (by !== 'ryan') return { no: 'role' }; if (p.lamp === null) return { no: 'wait' }; if (p.lamp === p.book[p.order[p.k]]) return { p, won: true }; return { p: { ...p, lamp: null, dug: [...p.dug, p.lamp] }, slip: true }; }
    return { no: 'bad' };
  },
  view: (p, w) => (w === 'ryan' ? { order: p.order, k: p.k, lamp: p.lamp, dug: p.dug } : { book: p.book, k: p.k, lamp: p.lamp, dug: p.dug }),
  best: (p) => (p.lamp === p.book[p.order[p.k]] ? ['ryan', { do: 'dig' }] : ['anji', { do: 'lamp', m: p.book[p.order[p.k]] }]),
};
const F = { w: 5, h: 5 }, SIDES = [{ from: [-1, 2], dir: [1, 0] }, { from: [2, -1], dir: [0, 1] }];
/** The way of the light as it is now. */
export const ray = (p) => beam({ ...F, ...SIDES[p.side] }, Object.fromEntries(p.spots.map((s, i) => [s, p.lean[i]])));
const lit = (p) => ray(p).crossed.has(p.target);
/** Every way the mirrors can stand that brings the light over the glass. Asked hundreds of times for one riddle, so it only counts squares: the same answer as `lit`, without drawing the way. */
export function mirrorWays(p) {
  const at = new Int8Array(25).fill(-1), idx = (s) => Number(s[0]) + Number(s[2]) * 5, aim = idx(p.target), out = []; p.spots.forEach((s, i) => { at[idx(s)] = i; });
  for (let side = 0; side < 2; side++) for (let n = 0; n < 32; n++) {
    let [i, j] = SIDES[side].from, [dx, dz] = SIDES[side].dir;
    for (let k = 0; k < 200; k++) { i += dx; j += dz; if (i < 0 || j < 0 || i > 4 || j > 4) break; const c = j * 5 + i; if (c === aim) { out.push({ ...p, side, lean: range(5).map((b) => (n >> b) & 1) }); break; } const m = at[c]; if (m >= 0) [dx, dz] = (n >> m) & 1 ? [dz, dx] : [-dz, -dx]; }
  }
  return out;
}
const mirrors = {
  make({ r }) {
    let last = null;
    for (let t = 0; t < 600; t++) {
      const cells = r.mix(range(25).map((n) => `${n % 5},${Math.floor(n / 5)}`)), p = { spots: cells.slice(0, 5), target: cells[5], lean: range(5).map(() => r.int(0, 1)), side: r.int(0, 1) }, ways = mirrorWays(p);
      if (!ways.length || lit(p)) continue; last = p;
      const far = Math.min(...ways.map((w) => w.lean.filter((v, i) => v !== p.lean[i]).length)); if (ways.length <= 14 && far >= 2) return p;
    }
    return last;
  },
  act(p, by, a) {
    if (a.do === 'turn') { if (by !== 'ryan') return { no: 'role' }; if (!int(a.k, 0, 4)) return { no: 'bad' }; return { p: { ...p, lean: p.lean.map((v, i) => (i === a.k ? 1 - v : v)) }, fx: 'set' }; }
    if (a.do === 'side') return by !== 'anji' ? { no: 'role' } : { p: { ...p, side: 1 - p.side }, fx: 'set' };
    if (a.do === 'open') return by !== 'anji' ? { no: 'role' } : lit(p) ? { p, won: true } : { p, slip: true };
    return { no: 'bad' };
  },
  view: (p, w) => (w === 'ryan' ? { spots: p.spots, lean: p.lean } : { path: ray(p).path, target: p.target, side: p.side }),
  best(p) { if (lit(p)) return ['anji', { do: 'open' }]; const w = mirrorWays(p).sort((a, b) => a.lean.filter((v, i) => v !== p.lean[i]).length - b.lean.filter((v, i) => v !== p.lean[i]).length)[0]; if (w.side !== p.side) return ['anji', { do: 'side' }]; return ['ryan', { do: 'turn', k: w.lean.findIndex((v, i) => v !== p.lean[i]) }]; },
};
const tones = {
  make: ({ r }, part) => { const n = part === 2 ? 6 : 4, pat = []; while (pat.length < n) { const f = r.int(0, 4); if (pat.at(-1) !== f) pat.push(f); } return { pat, by: pat.map((_, i) => (part === 0 ? 'ryan' : part === 1 ? 'anji' : WHO[i % 2])), at: 0 }; },
  act(p, by, a) {
    if (a.do !== 'note' || !int(a.f, 0, 4)) return { no: 'bad' }; if (p.by[p.at] !== by) return { no: p.by.includes(by) ? 'wait' : 'role' };
    if (a.f !== p.pat[p.at]) return { p: { ...p, at: 0 }, slip: true, note: a.f };
    return p.at + 1 === p.pat.length ? { p, won: true, note: a.f } : { p: { ...p, at: p.at + 1 }, fx: 'note', note: a.f };
  },
  /** Each hears what the other one has to play. */
  view: (p, w) => ({ hear: p.pat.map((f, i) => (p.by[i] === w ? null : f)), mine: p.by.map((b) => b === w), at: p.at }),
  best: (p) => [p.by[p.at], { do: 'note', f: p.pat[p.at] }],
};
/** Both press within some seconds of each other: `n` times. */
const both = (n, ms) => ({
  make: () => ({ go: {}, n: 0 }),
  act(p, by, a, { at }) {
    if (a.do === 'late') return by !== 'room' ? { no: 'role' } : Object.keys(p.go).length === 1 ? { p: { ...p, go: {} }, slip: true } : { no: 'old' };
    if (a.do !== 'go') return { no: 'bad' }; const o = p.go[OTHER[by]];
    if (o === undefined) return { p: { ...p, go: { [by]: at } }, fx: 'set' };
    if (Math.abs(at - o) > ms) return { p: { ...p, go: {} }, slip: true };
    return p.n + 1 >= n ? { p: { go: {}, n: n }, won: true } : { p: { go: {}, n: p.n + 1 }, fx: 'ok' };
  },
  view: (p, w) => ({ n: p.n, of: n, mine: p.go[w] !== undefined, theirs: p.go[OTHER[w]] !== undefined }),
  best: (p) => [p.go.ryan === undefined ? 'ryan' : 'anji', { do: 'go' }], late: ms + 1500,
});
const spark = both(3, 5000), ribbon = both(1, 5000);

const pressure = {
  make: ({ r }) => ({ press: 0, r: 0, bands: range(3).map((i) => { const lo = [5, 11, 14][i] + r.int(0, 3); return [lo, lo + 1]; }) }),
  act(p, by, a) {
    if (a.do === 'pump') { if (by !== 'ryan') return { no: 'role' }; if (![1, 3].includes(a.n)) return { no: 'bad' }; const v = p.press + a.n; return v > 20 ? { p: { ...p, press: 0 }, slip: true } : { p: { ...p, press: v }, fx: 'set' }; }
    if (a.do === 'vent') return by !== 'anji' ? { no: 'role' } : { p: { ...p, press: Math.max(0, p.press - 2) }, fx: 'set' };
    if (a.do === 'lock') { if (by !== 'anji') return { no: 'role' }; const [lo, hi] = p.bands[p.r]; if (p.press < lo || p.press > hi) return { p, slip: true }; return p.r === 2 ? { p, won: true } : { p: { ...p, r: p.r + 1 }, fx: 'ok' }; }
    return { no: 'bad' };
  },
  view: (p, w) => (w === 'ryan' ? { band: p.bands[p.r], r: p.r } : { press: p.press, r: p.r }),
  best(p) { const [lo, hi] = p.bands[p.r]; if (p.press >= lo && p.press <= hi) return ['anji', { do: 'lock' }]; if (p.press > hi) return ['anji', { do: 'vent' }]; return ['ryan', { do: 'pump', n: lo - p.press >= 3 ? 3 : 1 }]; },
};
const ringOf = (k) => WHO[k % 2];
const rings = {
  make({ r }) { const want = range(4).map(() => r.int(0, 5)); return { want, now: want.map((v) => (v + r.int(1, 5)) % 6) }; },
  act(p, by, a) { if (a.do !== 'ring' || !int(a.k, 0, 3) || ![1, -1].includes(a.d)) return { no: 'bad' }; if (ringOf(a.k) !== by) return { no: 'role' }; const now = p.now.map((v, i) => (i === a.k ? (v + a.d + 6) % 6 : v)); return now.every((v, i) => v === p.want[i]) ? { p: { ...p, now }, won: true } : { p: { ...p, now }, fx: 'set' }; },
  view: (p, w) => ({ now: p.now.map((v, i) => (ringOf(i) === w ? v : null)), want: p.want.map((v, i) => (ringOf(i) === w ? null : v)) }),
  best(p) { const k = p.now.findIndex((v, i) => v !== p.want[i]); return [ringOf(k), { do: 'ring', k, d: 1 }]; },
};

const byTurn = (p) => WHO[(p.k + p.first) % 2];
const plan = {
  make: ({ r }, part) => ({ slots: range(3 + part).map(() => ({ s: r.int(0, 2), c: r.int(0, 2) })), k: 0, first: part % 2 }),
  act(p, by, a) { if (a.do !== 'fit' || !int(a.s, 0, 2) || !int(a.c, 0, 2)) return { no: 'bad' }; if (byTurn(p) !== by) return { no: 'wait' }; const w = p.slots[p.k], q = { ...p, k: p.k + 1 }; return w.s !== a.s || w.c !== a.c ? { p, slip: true, fit: [a.s, a.c] } : q.k === p.slots.length ? { p: q, won: true } : { p: q, fx: 'ok' }; },
  view: (p, w) => ({ half: p.slots.map((x) => (w === 'ryan' ? x.s : x.c)), k: p.k, mine: byTurn(p) === w }),
  best: (p) => [byTurn(p), { do: 'fit', s: p.slots[p.k].s, c: p.slots[p.k].c }],
};
export const reaches = (dir) => (dir[0] ? 2 + dir[2] : dir[1]);
const pipes = {
  make({ r }, part) { const on = r.mix(range(4)).slice(0, part + 2); return { dir: range(3).map(() => r.int(0, 1)), lv: [0, 0, 0, 0], mark: range(4).map((i) => (on.includes(i) ? r.int(2, 5) : 0)) }; },
  act(p, by, a) {
    if (a.do === 'turn') { if (by !== 'ryan') return { no: 'role' }; if (!int(a.k, 0, 2)) return { no: 'bad' }; return { p: { ...p, dir: p.dir.map((v, i) => (i === a.k ? 1 - v : v)) }, fx: 'set' }; }
    if (a.do === 'pump') {
      if (by !== 'anji') return { no: 'role' }; if (!int(a.n, 1, 3)) return { no: 'bad' }; const t = reaches(p.dir), v = p.lv[t] + a.n, over = v > p.mark[t], lv = p.lv.map((x, i) => (i === t ? (over ? 0 : v) : x));
      return over ? { p: { ...p, lv }, slip: true, tank: t } : lv.every((x, i) => x === p.mark[i]) ? { p: { ...p, lv }, won: true, tank: t } : { p: { ...p, lv }, fx: 'pour', tank: t };
    }
    return { no: 'bad' };
  },
  /** He reads the marks and the ways, she reads what is really in them. */
  view: (p, w) => (w === 'ryan' ? { dir: p.dir, mark: p.mark } : { lv: p.lv }),
  best(p) { const t = p.lv.findIndex((v, i) => v < p.mark[i]), want = t < 2 ? [0, t, null] : [1, null, t - 2], k = want.findIndex((v, i) => v !== null && v !== p.dir[i]); return k >= 0 ? ['ryan', { do: 'turn', k }] : ['anji', { do: 'pump', n: Math.min(3, p.mark[t] - p.lv[t]) }]; },
};
export const GRID = 6;
export function crateWay(p) {
  const key = (x, y) => y * GRID + x, from = new Map([[key(p.x, p.y), null]]), q = [[p.x, p.y]], bad = new Set([...p.hid.ryan, ...p.hid.anji]);
  while (q.length) { const [x, y] = q.shift(); if (key(x, y) === p.goal) { const out = []; let k = p.goal; while (from.get(k) !== null) { const [px, py, by, d] = from.get(k); out.push([by, d]); k = key(px, py); } return out.reverse(); }
    for (const [by, dx, dy] of [['ryan', 1, 0], ['ryan', -1, 0], ['anji', 0, 1], ['anji', 0, -1]]) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= GRID || b >= GRID || bad.has(key(a, b)) || from.has(key(a, b))) continue; from.set(key(a, b), [x, y, by, dx + dy]); q.push([a, b]); } }
  return null;
}
const crate = {
  make({ r }, part) {
    for (let t = 0; t < 800; t++) {
      const free = r.mix(range(36).filter((n) => ![30, 5, 24, 31].includes(n))), n = 9 + part * 2, p = { x: 0, y: 5, goal: 5, hid: { ryan: free.slice(0, Math.ceil(n / 2)), anji: free.slice(Math.ceil(n / 2), n) }, bumps: [] }, way = crateWay(p);
      if (way && way.length >= 12) return p;
      if (t > 500 && way && way.length >= 10) return p;
    }
    return { x: 0, y: 5, goal: 5, hid: { ryan: [18, 19, 20], anji: [15, 16, 9] }, bumps: [] };
  },
  act(p, by, a) {
    if (a.do !== 'pull' || ![1, -1].includes(a.d)) return { no: 'bad' }; const x = p.x + (by === 'ryan' ? a.d : 0), y = p.y + (by === 'anji' ? a.d : 0); if (!WHO.includes(by)) return { no: 'role' };
    if (x < 0 || y < 0 || x >= GRID || y >= GRID) return { no: 'edge' }; const k = y * GRID + x;
    if (p.hid.ryan.includes(k) || p.hid.anji.includes(k)) return { p: { ...p, bumps: [...new Set([...p.bumps, k])] }, slip: true, hit: k };
    return k === p.goal ? { p: { ...p, x, y }, won: true } : { p: { ...p, x, y }, fx: 'set' };
  },
  /** Each sees the holes that are in the other one's way of pulling, and those already met. */
  view: (p, w) => ({ x: p.x, y: p.y, goal: p.goal, see: [...new Set([...p.hid[w], ...p.bumps])] }),
  best(p) { const [by, d] = crateWay(p)[0]; return [by, { do: 'pull', d }]; },
};
/** One line of the manual, true or not of what stands on the panel. */
export const holds = ([k, v], q) => (k === 'lamp' ? q.lamp === v : k === 'mark' ? q.mark === v : k === 'even' ? (q.n % 2 === 0) === v : q.n > v);
export const pressFor = (p, q = p.panels[p.i]) => (p.rules.find((x) => holds(x.if, q)) ?? { press: p.rest }).press;
const manual = (reader) => ({
  make({ r }) {
    const lamps = r.mix(range(3)), marks = r.mix(range(4)), press = r.mix(range(4));
    const rules = r.mix([{ if: ['lamp', lamps[0]], press: press[0] }, { if: ['mark', marks[0]], press: press[1] }, { if: ['even', r() < 0.5], press: press[2] }]);
    return { rules: [...rules, { if: ['lamp', lamps[1]], press: r.int(0, 3) }], rest: press[3], panels: range(14).map(() => ({ lamp: r.int(0, 2), mark: r.int(0, 3), n: r.int(1, 4) })), i: 0, ok: 0, reader };
  },
  act(p, by, a) {
    if (a.do !== 'press' || !int(a.b, 0, 3)) return { no: 'bad' }; if (by !== OTHER[p.reader]) return { no: 'role' }; const right = a.b === pressFor(p), i = (p.i + 1) % p.panels.length;
    return !right ? { p: { ...p, i }, slip: true } : p.ok === 2 ? { p, won: true } : { p: { ...p, i, ok: p.ok + 1 }, fx: 'ok' };
  },
  view: (p, w) => (w === p.reader ? { rules: p.rules, rest: p.rest, ok: p.ok } : { panel: p.panels[p.i], ok: p.ok }),
  best: (p) => [OTHER[p.reader], { do: 'press', b: pressFor(p) }],
});
const LAUNCH = 3000;
const launch = {
  make: () => ({ arm: {}, t0: null, go: {} }),
  act(p, by, a, { at }) {
    const none = { arm: {}, t0: null, go: {} };
    if (a.do === 'late') return by !== 'room' ? { no: 'role' } : p.t0 !== null || Object.keys(p.arm).length === 1 ? { p: none, slip: p.t0 !== null, fx: 'set' } : { no: 'old' };
    if (a.do === 'arm') { if (p.t0 !== null) return { no: 'wait' }; const arm = { ...p.arm, [by]: true }; return { p: { ...p, arm, t0: arm.ryan && arm.anji ? at + 5000 : null }, fx: 'set' }; }
    if (a.do === 'go') { if (p.t0 === null) return { no: 'wait' }; if (Math.abs(at - p.t0) > LAUNCH) return { p: none, slip: true }; const go = { ...p.go, [by]: at }; return go.ryan !== undefined && go.anji !== undefined ? { p: { ...p, go }, won: true } : { p: { ...p, go }, fx: 'ok' }; }
    return { no: 'bad' };
  },
  view: (p, w) => ({ t0: p.t0, mine: p.arm[w] === true, theirs: p.arm[OTHER[w]] === true, gone: p.go[w] !== undefined }),
  best: (p) => (p.t0 === null ? [p.arm.ryan ? 'anji' : 'ryan', { do: 'arm' }] : [p.go.ryan === undefined ? 'ryan' : 'anji', { do: 'go' }, p.t0]), late: LAUNCH + 2500,
};
const baskets = {
  make({ r }, part) { const all = r.mix(range(16)), n = 4 + part, shelf = { ryan: all.slice(0, 8), anji: all.slice(8) }; return { shelf, want: { ryan: r.mix(shelf.ryan).slice(0, n), anji: r.mix(shelf.anji).slice(0, n) }, got: { ryan: [], anji: [] } }; },
  act(p, by, a) {
    if (a.do !== 'take' || !WHO.includes(by) || !p.shelf[by].includes(a.i) || p.got[by].includes(a.i)) return { no: 'bad' }; if (!p.want[by].includes(a.i)) return { p, slip: true, took: a.i };
    const got = { ...p.got, [by]: [...p.got[by], a.i] }; return got.ryan.length + got.anji.length === p.want.ryan.length * 2 ? { p: { ...p, got }, won: true } : { p: { ...p, got }, fx: 'ok', took: a.i };
  },
  view: (p, w) => ({ shelf: p.shelf[w], got: p.got[w], theirs: p.got[OTHER[w]].length, of: p.want[w].length, tell: p.want[OTHER[w]].filter((i) => !p.got[OTHER[w]].includes(i)) }),
  best(p) { const by = p.got.ryan.length < p.want.ryan.length ? 'ryan' : 'anji'; return [by, { do: 'take', i: p.want[by].find((i) => !p.got[by].includes(i)) }]; },
};
const parade = {
  make({ r, base }, part) { const rows = base.mix(range(3)); return { table: range(3).map((f) => range(3).map((b) => (rows[f] + b) % 3)), flag: r.int(0, 2), bell: r.int(0, 2), lane: null, round: 0, flip: part % 2, seed: r.int(1, 1e6) }; },
  act(p, by, a) {
    const next = () => { const q = rng(p.seed, p.round + 1); return { ...p, flag: q.int(0, 2), bell: q.int(0, 2), lane: null, round: p.round + 1 }; };
    if (a.do === 'late') return by !== 'room' ? { no: 'role' } : a.r !== p.round ? { no: 'old' } : { p: next(), fx: 'round' };
    if (a.do === 'lane') return by !== 'ryan' ? { no: 'role' } : !int(a.l, 0, 2) ? { no: 'bad' } : { p: { ...p, lane: a.l }, fx: 'set' };
    if (a.do === 'wave') { if (by !== 'anji') return { no: 'role' }; if (p.lane === null) return { no: 'wait' }; return p.lane === p.table[p.flag][p.bell] ? { p, won: true } : { p: next(), slip: true }; }
    return { no: 'bad' };
  },
  view(p, w) { const a = (w === 'ryan') === (p.flip === 0); return { ...(a ? { flag: p.flag } : { bell: p.bell, table: p.table }), lane: p.lane, round: p.round }; },
  best: (p) => (p.lane === p.table[p.flag][p.bell] ? ['anji', { do: 'wave' }] : ['ryan', { do: 'lane', l: p.table[p.flag][p.bell] }]), late: 45000,
};
export const lands = (p) => p.angle + 2 * p.power + p.wind;
const cannon = {
  make({ r }, part) { const wind = part ? r.pick([-2, -1, 1, 2]) : 0; let T = r.int(1, 5) + 2 * r.int(1, 5) + wind; if (T === 9 + wind) T += 1; return { T, wind, angle: 3, power: 3, load: false, throws: 0, last: null }; },
  act(p, by, a) {
    if (a.do === 'angle') return by !== 'ryan' ? { no: 'role' } : !int(a.v, 1, 5) ? { no: 'bad' } : { p: { ...p, angle: a.v }, fx: 'set' };
    if (a.do === 'power') return by !== 'anji' ? { no: 'role' } : !int(a.v, 1, 5) ? { no: 'bad' } : { p: { ...p, power: a.v }, fx: 'set' };
    if (a.do === 'load') return by !== 'anji' ? { no: 'role' } : { p: { ...p, load: true }, fx: 'set' };
    if (a.do === 'fire') { if (by !== 'ryan') return { no: 'role' }; if (!p.load) return { no: 'wait' }; const at = lands(p), q = { ...p, load: false, throws: p.throws + 1, last: at }; return at === p.T ? { p: q, won: true, at } : { p: q, slip: true, at }; }
    return { no: 'bad' };
  },
  view: (p, w) => (w === 'ryan' ? { angle: p.angle, wind: p.wind, load: p.load, last: p.last } : { power: p.power, T: p.T, load: p.load, last: p.last }),
  best(p) { const need = p.T - p.wind; let w = null; for (let a = 1; a <= 5; a++) for (let q = 1; q <= 5; q++) if (a + 2 * q === need) w ??= [a, q]; return p.angle !== w[0] ? ['ryan', { do: 'angle', v: w[0] }] : p.power !== w[1] ? ['anji', { do: 'power', v: w[1] }] : p.load ? ['ryan', { do: 'fire' }] : ['anji', { do: 'load' }]; },
};
/** A hanging bridge: every lever moves some of its planks by one notch of three, and it carries only when all are level (1). */
export function bridgeWays(p) {
  const n = p.wires.length, out = [];
  for (let c = 0; c < 3 ** n; c++) { const v = p.planks.slice(), pull = []; for (let k = 0, m = c; k < n; k++, m = Math.floor(m / 3)) { pull.push(m % 3); for (const i of p.wires[k]) v[i] += m % 3; } if (v.every((x) => x % 3 === 1)) out.push(pull); }
  return out;
}
const sum = (l) => l.reduce((a, b) => a + b, 0);
const bridge = {
  make({ r }, part) {
    const n = Math.min(5, 3 + part), k = n === 3 ? 4 : 6; let last = null;
    for (let t = 0; t < 400; t++) {
      const wires = range(k).map(() => r.mix(range(n)).slice(0, r.int(2, n === 3 ? 2 : 3)).sort()); if (new Set(wires.map(String)).size < Math.min(k, 3)) continue;
      const planks = range(n).map(() => r.int(0, 2)), p = { planks, wires }, ways = bridgeWays(p);
      if (!ways.length || ways.some((w) => WHO.some((_, s) => w.every((v, i) => i % 2 !== s || v === 0)))) continue; // never the work of one alone
      last = p; if (Math.min(...ways.map(sum)) >= 3 + Math.min(part, 2)) return p;
    }
    return last ?? { planks: [0, 0, 1], wires: [[0, 1], [1, 2], [0, 2], [0, 1]] };
  },
  act(p, by, a) {
    if (a.do !== 'lever' || !int(a.k, 0, p.wires.length - 1)) return { no: 'bad' }; if (ringOf(a.k) !== by) return { no: 'role' };
    const planks = p.planks.map((v, i) => (p.wires[a.k].includes(i) ? (v + 1) % 3 : v)); return planks.every((v) => v === 1) ? { p: { ...p, planks }, won: true } : { p: { ...p, planks }, fx: 'set' };
  },
  /** Each sees every other plank, and where the other one's ropes go: whoever pulls does not know what will move. */
  view: (p, w) => ({ planks: p.planks.map((v, i) => (ringOf(i) === w ? v : null)), wires: p.wires.map((l, k) => (ringOf(k) === w ? null : l)) }),
  best(p) { const w = bridgeWays(p).sort((a, b) => sum(a) - sum(b))[0], k = w.findIndex((v) => v > 0); return [ringOf(k), { do: 'lever', k }]; },
};
/** Light across the valley: one sees it blink, the other has the book of what it means and answers. By turns. */
const reader = (p) => WHO[(p.i + p.first) % 2];
const signal = {
  make: ({ r }, part) => ({ codes: range(8).map(() => [r.int(0, 5), r.int(0, 5)]), msg: range(4 + part).map(() => ({ f: r.int(0, 7), c: r.int(0, 1) })), i: 0, first: part % 2 }),
  act(p, by, a) {
    if (a.do !== 'reply' || !int(a.m, 0, 5)) return { no: 'bad' }; if (reader(p) !== by) return { no: 'wait' }; const q = p.msg[p.i];
    if (a.m !== p.codes[q.f][q.c]) return { p: { ...p, i: Math.max(0, p.i - 1) }, slip: true }; return p.i + 1 === p.msg.length ? { p, won: true } : { p: { ...p, i: p.i + 1 }, fx: 'ok' };
  },
  view: (p, w) => ({ i: p.i, of: p.msg.length, ...(reader(p) === w ? { codes: p.codes } : { blink: [4, 2, 1].map((b) => (p.msg[p.i].f & b ? 1 : 0)), glow: p.msg[p.i].c }) }),
  best: (p) => [reader(p), { do: 'reply', m: p.codes[p.msg[p.i].f][p.msg[p.i].c] }],
};
/** The dog in the drifts: one calls him on, the other turns him. One sees the drifts and the bones, the other sees the dog. */
export const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function dogWay(p) {
  const todo = p.bones.filter((b) => !p.got.includes(b)), ends = todo.length ? todo : [p.goal], key = (x, y, h) => (y * GRID + x) * 4 + h, from = new Map([[key(p.x, p.y, p.h), null]]), q = [[p.x, p.y, p.h]];
  while (q.length) {
    const [x, y, h] = q.shift(); if (ends.includes(y * GRID + x) && (x !== p.x || y !== p.y || q.length === 0 || from.size > 1)) { const out = []; let k = key(x, y, h); while (from.get(k)) { const [was, step] = from.get(k); out.push(step); k = was; } if (out.length) return out.reverse(); }
    const a = x + WAYS[h][0], b = y + WAYS[h][1], next = [[x, y, (h + 1) % 4, ['anji', { do: 'turn', d: 1 }]], [x, y, (h + 3) % 4, ['anji', { do: 'turn', d: -1 }]]]; if (a >= 0 && b >= 0 && a < GRID && b < GRID && !p.wall.includes(b * GRID + a)) next.unshift([a, b, h, ['ryan', { do: 'go' }]]);
    for (const [u, v, d, step] of next) if (!from.has(key(u, v, d))) { from.set(key(u, v, d), [key(x, y, h), step]); q.push([u, v, d]); }
  }
  return null;
}
const guide = {
  make({ r }, part) {
    for (let t = 0; t < 400; t++) {
      const free = r.mix(range(36).filter((n) => ![30, 5].includes(n))), n = 10 + part * 2, p = { x: 0, y: 5, h: 0, wall: free.slice(0, n), bones: free.slice(n, n + 2 + part), got: [], goal: 5, flip: part % 2 };
      let q = p, long = 0; for (let k = 0; k <= p.bones.length && q; k++) { const w = dogWay(q); if (!w) { q = null; break; } long += w.length; const e = w.reduce((s, [, a]) => (a.do === 'go' ? { ...s, x: s.x + WAYS[s.h][0], y: s.y + WAYS[s.h][1] } : { ...s, h: (s.h + a.d + 4) % 4 }), q), at = e.y * GRID + e.x; q = { ...e, got: p.bones.includes(at) ? [...e.got, at] : e.got }; }
      if (q && long >= 12 && long <= 34) return p;
    }
    return { x: 0, y: 5, h: 0, wall: [18, 19, 16], bones: [14, 22], got: [], goal: 5, flip: part % 2 };
  },
  act(p, by, a) {
    if (a.do === 'turn') return by !== 'anji' ? { no: 'role' } : ![1, -1].includes(a.d) ? { no: 'bad' } : { p: { ...p, h: (p.h + a.d + 4) % 4 }, fx: 'set' };
    if (a.do !== 'go') return { no: 'bad' }; if (by !== 'ryan') return { no: 'role' }; const x = p.x + WAYS[p.h][0], y = p.y + WAYS[p.h][1], at = y * GRID + x;
    if (x < 0 || y < 0 || x >= GRID || y >= GRID || p.wall.includes(at)) return { p, slip: true };
    const got = p.bones.includes(at) && !p.got.includes(at) ? [...p.got, at] : p.got, q = { ...p, x, y, got }; return at === p.goal && got.length === p.bones.length ? { p: q, won: true } : { p: q, fx: got === p.got ? 'set' : 'ok' };
  },
  view: (p, w) => ({ left: p.bones.length - p.got.length, ...((w === 'ryan') === (p.flip === 0) ? { wall: p.wall, bones: p.bones.filter((b) => !p.got.includes(b)), goal: p.goal } : { x: p.x, y: p.y, h: p.h }) }),
  best: (p) => dogWay(p)[0],
};
/** The sled between the two of them: at every step each has to hold their end as the other one sees it must be held. */
const carry = {
  make({ r }, part) { const need = []; while (need.length < 5 + Math.min(2, part)) { const n = [r.int(0, 2), r.int(0, 2)]; if (String(n) !== '1,1' && String(n) !== String(need.at(-1))) need.push(n); } return { need, i: 0, pick: {} }; },
  act(p, by, a) {
    if (a.do !== 'lift' || !int(a.h, 0, 2)) return { no: 'bad' }; if (!WHO.includes(by)) return { no: 'role' }; const pick = { ...p.pick, [by]: a.h }; if (pick.ryan === undefined || pick.anji === undefined) return { p: { ...p, pick }, fx: 'set' };
    if (WHO.some((w, s) => pick[w] !== p.need[p.i][s])) return { p: { ...p, i: Math.max(0, p.i - 1), pick: {} }, slip: true }; return p.i + 1 === p.need.length ? { p: { ...p, pick }, won: true } : { p: { ...p, i: p.i + 1, pick: {} }, fx: 'ok' };
  },
  view: (p, w) => ({ i: p.i, of: p.need.length, tell: p.need[p.i][w === 'ryan' ? 1 : 0], mine: p.pick[w] ?? null, theirs: p.pick[OTHER[w]] !== undefined }),
  best: (p) => { const s = p.pick.ryan === p.need[p.i][0] ? 1 : 0; return [WHO[s], { do: 'lift', h: p.need[p.i][s] }]; },
};
/** Rounds behind the wheel, by turns. The one who watches knows which corner counts double, and has to say it. */
const laps = (n, goal) => ({
  make: ({ r }) => ({ lap: 0, of: n, goal, hot: range(n + 8).map(() => r.int(0, 4)), first: r.int(0, 1), pts: { ryan: [], anji: [] } }),
  act(p, by, a) {
    if (a.do !== 'lap' || !int(a.v, 0, 20000)) return { no: 'bad' }; if (turnOf(p) !== by) return { no: 'wait' };
    const pts = { ...p.pts, [by]: [...p.pts[by], a.v].slice(-12) }, q = { ...p, pts, lap: p.lap + 1 }, sum = { ryan: total(pts.ryan), anji: total(pts.anji) };
    if (q.lap < q.of) return { p: q, fx: 'ok' }; if (!goal) return { p: q, won: true };
    // one of them cannot carry it for both
    return sum.ryan + sum.anji >= goal && Math.min(sum.ryan, sum.anji) >= goal * 0.2 ? { p: q, won: true } : { p: { ...q, of: q.of + 2 }, slip: true };
  },
  view: (p, w) => ({ lap: p.lap, of: p.of, goal: p.goal, mine: turnOf(p) === w, pts: p.pts, hot: goal && turnOf(p) !== w ? p.hot[p.lap % p.hot.length] : null }),
  best: (p) => [turnOf(p), { do: 'lap', v: goal ? Math.ceil(goal / 4) : 900 + p.lap }],
});
export const total = (l) => l.reduce((a, b) => a + b, 0), turnOf = (p) => WHO[(p.lap + p.first) % 2];

/** What each part of a mission is made of. The words are in words.js, the picture in places.js. */
export const PARTS = {
  coLens: [lens, lens, lens, lens], coMirrors: [mirrors, mirrors, mirrors], coTones: [tones, tones, tones], coBeacon: [pressure, rings, spark],
  coPlan: [plan, plan, plan], coPipes: [pipes, pipes, pipes], coCrate: [crate, crate], coLaunch: [manual('anji'), manual('ryan'), launch],
  coBaskets: [baskets, baskets], coParade: [parade, parade, parade, parade, parade], coCannon: [cannon, cannon, cannon, cannon], coFestival: [lens, mirrors, tones, ribbon],
  coBridge: [bridge, bridge, bridge], coSignal: [signal, signal, signal], coGuide: [guide, guide], coSled: [carry, bridge, carry],
  coDuel: [laps(4, 0)], coRelay: [laps(4, 3600)],
};
export const KINDS = { lens, mirrors, tones, spark, ribbon, pressure, rings, plan, pipes, crate, launch, baskets, parade, cannon, bridge, signal, guide, carry };
export const kindOf = (id, part) => { const k = PARTS[id]?.[part]; return Object.keys(KINDS).find((n) => KINDS[n] === k) ?? (k ? (id === 'coLaunch' ? 'manual' : 'laps') : null); };
export const IDS = Object.keys(PARTS);

// ── one mission as both devices hold it ──
const lay = (id, seed, part, tries) => PARTS[id][part].make({ r: rng(seed, part, tries), base: rng(seed, 99) }, id === 'coFestival' && part === 2 ? 2 : part);
export const begin = (id, seed) => ({ id, run: seed, part: 0, tries: 0, slips: 0, p: lay(id, seed, 0, 0), up: { ryan: false, anji: false }, on: false, done: false, did: { ryan: 0, anji: 0 }, seen: [] });
/**
 * What an event makes of the state. ev: { id, by, k: 'ready' | 'rest' | 'again' (this part) | 'anew' (from the first) | 'act', a, at }. The state it is given is never
 * changed. Returns { s, fx } or { no: why }: 'role' (not theirs to do), 'wait' (the other one's turn), 'twice', 'rest' (somebody is away).
 */
export function reduce(s, ev) {
  if (!ev || typeof ev.id !== 'string' || (!WHO.includes(ev.by) && ev.by !== 'room')) return { no: 'bad' };
  if (s.seen.includes(ev.id)) return { no: 'twice' }; if (s.done) return { no: 'done' };
  const keep = (o, fx = []) => ({ s: { ...s, ...o, seen: [...s.seen, ev.id].slice(-48) }, fx });
  if (ev.k === 'rest') return keep({ up: { ryan: false, anji: false }, on: false }, [{ k: 'rest' }]);
  if (ev.k === 'ready') { if (ev.by === 'room') return { no: 'bad' }; const up = { ...s.up, [ev.by]: true }; return keep({ up, on: Boolean(up.ryan && up.anji) }, [{ k: up.ryan && up.anji ? 'begin' : 'ready', by: ev.by }]); }
  if (ev.k === 'again') return ev.by === 'room' || s.id === 'coDuel' || s.id === 'coRelay' /* rounds have one part: they begin anew, or go on */ ? { no: 'bad' } : keep({ tries: s.tries + 1, p: lay(s.id, s.run, s.part, s.tries + 1) }, [{ k: 'again', by: ev.by }]);
  if (ev.k === 'anew') return ev.by === 'room' ? { no: 'bad' } : keep({ ...begin(s.id, s.run), tries: s.tries + 1, p: lay(s.id, s.run, 0, s.tries + 1), up: s.up, on: s.on }, [{ k: 'anew', by: ev.by }]);
  if (ev.k !== 'act' || !ev.a || typeof ev.a !== 'object') return { no: 'bad' }; if (!s.on) return { no: 'rest' };
  const r = PARTS[s.id][s.part].act(s.p, ev.by, ev.a, { at: ev.at }); if (r.no) return { no: r.no };
  const fx = { ...r, p: undefined, k: r.won ? 'won' : r.slip ? 'slip' : r.fx, by: ev.by, a: ev.a, part: s.part }, did = ev.by === 'room' ? s.did : { ...s.did, [ev.by]: s.did[ev.by] + 1 };
  if (!r.won) return keep({ p: r.p, did, slips: s.slips + (r.slip ? 1 : 0) }, [fx]);
  const last = s.part + 1 === PARTS[s.id].length;
  return last ? keep({ p: r.p, did, done: true }, [fx, { k: 'done' }]) : keep({ did, part: s.part + 1, p: lay(s.id, s.run, s.part + 1, s.tries) }, [fx, { k: 'part' }]);
}
export const viewOf = (s, who) => PARTS[s.id][s.part].view(s.p, who);
/** What would help now, and whose it is: for the tests, never for a screen. */
export const bestOf = (s) => PARTS[s.id][s.part].best(s.p);
/** When the lead's device says that the time of this step is over, or never. `since`: when the step began, on the shared clock. */
export function dueOf(s, since) {
  const { late } = PARTS[s.id][s.part], p = s.p; if (!late) return Infinity;
  if ('t0' in p) return p.t0 === null ? Infinity : p.t0 + LAUNCH + 2500; // one who waits armed may wait as long as it takes
  if ('go' in p) { const t = Object.values(p.go); return t.length === 1 ? t[0] + late : Infinity; }
  return since + late;
}

/** What a part lays out once and no act changes: the seed says it, so nobody else has to be believed about it. */
const LAID = new Set(['order', 'book', 'spots', 'target', 'pat', 'by', 'bands', 'want', 'slots', 'mark', 'goal', 'hid', 'rules', 'panels', 'shelf', 'table', 'hot', 'first', 'T', 'wind', 'seed', 'wires', 'codes', 'msg', 'wall', 'bones', 'need', 'flip']);
const TOP = { lamp: 5, lane: 2, bell: 2, flag: 2, r: 2, lean: 1, side: 1, at: 9, k: 9, now: 9, dir: 9, i: 13, planks: 2, x: 5, y: 5, h: 3, pick: 2 }, TIME = new Set(['go', 't0']);
/** Is `b` something that `a`, as laid out, could have become? Whole numbers within bounds, and lists and names no longer or stranger than there are. */
function fits(a, b, key) {
  if (key === 'reader') return WHO.includes(b);
  if (key === 'of') return int(b, a, a + 200) && (b - a) % 2 === 0; // two more laps for every time the points were not enough
  const n = (v) => (TIME.has(key) ? Number.isFinite(v) && Math.abs(v) < 1e14 : int(v, 0, TOP[key] ?? 1e5));
  if (b === null) return a === null; if (a === null) return n(b); if (LAID.has(key)) return JSON.stringify(a) === JSON.stringify(b);
  if (Array.isArray(a)) return Array.isArray(b) && (a.length ? b.length === a.length : b.length <= 40) && b.every((v) => n(v));
  if (typeof a === 'object') return typeof b === 'object' && !Array.isArray(b) && Object.keys(b).every((w) => WHO.includes(w)) && Object.keys(a).every((w) => Object.hasOwn(b, w)) && Object.values(b).every((v) => (typeof v === 'object' ? Array.isArray(v) && v.length <= 40 && v.every((x) => n(x)) : v === true || n(v)));
  return typeof a === 'number' ? n(b) : typeof a === typeof b;
}
/** Which list a counter walks along: past its end there is nothing to do any more. */
const ALONG = [['slots', 'k'], ['pat', 'at'], ['msg', 'i'], ['need', 'i'], ['panels', 'i']];
let laidOut = ['', null]; // the last one: while two devices settle, the same is asked for again and again, and a bridge or mirrors take a while
/** A state that came from a save or the other device: taken only when it is one this game could have made. */
export function cleanState(raw) {
  if (!raw || typeof raw !== 'object' || !Object.hasOwn(PARTS, raw.id) || !Number.isFinite(raw.run) || !int(raw.part, 0, PARTS[raw.id].length - 1) || !int(raw.tries, 0, 1e6)) return null;
  try {
    const key = `${raw.id}:${raw.run}:${raw.part}:${raw.tries}`; if (laidOut[0] !== key) laidOut = [key, lay(raw.id, raw.run, raw.part, raw.tries)];
    const like = laidOut[1]; if (kindOf(raw.id, raw.part) === 'lens' && raw.p?.k !== like.k) return null;
    if (raw.done === true ? raw.part !== PARTS[raw.id].length - 1 : ALONG.some(([l, k]) => Array.isArray(like[l]) && Object.hasOwn(like, k) && !(raw.p?.[k] < like[l].length))) return null;
    if (!raw.p || typeof raw.p !== 'object' || Object.keys(like).some((k) => !Object.hasOwn(raw.p, k) || !fits(like[k], raw.p[k], k))) return null;
    const s = { ...begin(raw.id, raw.run), part: raw.part, tries: raw.tries, slips: int(raw.slips, 0, 1e6) ? raw.slips : 0, p: Object.fromEntries(Object.keys(like).map((k) => [k, raw.p[k]])), up: { ryan: raw.up?.ryan === true, anji: raw.up?.anji === true }, on: raw.on === true, done: raw.done === true, did: { ryan: Number(raw.did?.ryan) || 0, anji: Number(raw.did?.anji) || 0 }, seen: Array.isArray(raw.seen) ? raw.seen.filter((x) => typeof x === 'string' && x.length < 40).slice(-48) : [] };
    if (!s.done) for (const w of WHO) JSON.stringify(viewOf(s, w)); return s;
  } catch { return null; }
}
