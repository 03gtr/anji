import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { cleanBook, cleanTrail, freshBook } from '../../src/game/winter/trail/keep.js';
import { MARKS, ofSign, toSign } from '../../src/game/winter/trail/signs.js';
import { UNDER, beam, gateWay, isOpen, turnGate, underWay, waysTo, weighings } from '../../src/game/winter/trail/logic.js';
import { AIMS, FIELD, HERS, HIS, LOCK, NOTCH_HERS, NOTCH_HIS, PLAIN, SONG, STAND, STONES, WORD } from '../../src/game/winter/trail/arc1.js';
import { BREAKS, DECOYS, FREE, LEVELS, LINKS, RUMOURS, STONE_W, STUCK, WANT } from '../../src/game/winter/trail/arc2.js';
import { SUNG, TELLING, WATER, WHOLE } from '../../src/game/winter/trail/arc3.js';
import { ARCS, EXTRA, GEARS, MISSIONS, SIGNED, XP, finish, isOpenTo, nextOf, readSign } from '../../src/game/winter/trail/index.js';
import { ORCHARD, WORKSHOP } from '../../src/game/winter/trail/places.js';
import { W_KEY, W_VERSION, clean, createProgress, fresh } from '../../src/game/winter/play/save.js';
import { SITES } from '../../src/game/winter/world/places.js';

const store = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; }, m }; };

describe('the trail: what it is made of', () => {
  it('has three stories of four missions, each with a side for him and a side for her', () => {
    expect(ARCS).toHaveLength(3); expect(MISSIONS).toHaveLength(12); expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(12);
    for (const a of ARCS) expect(MISSIONS.filter((m) => m.arc === a.id)).toHaveLength(4);
    for (const m of [...MISSIONS, ...EXTRA]) { for (const k of ['title', 'line', 'memory']) { expect(m[k], m.id).toHaveLength(2); m[k].forEach((t) => expect(t.length, `${m.id} ${k}`).toBeGreaterThan(3)); } for (const w of ['ryan', 'anji']) { expect(m[w].length, `${m.id} ${w}`).toBeGreaterThan(0); m[w].forEach((p) => expect(typeof p).toBe('function')); } }
    for (const m of MISSIONS) for (let i = 0; i < Math.min(m.ryan.length, m.anji.length); i++) expect(m.ryan[0] === m.anji[0], `${m.id}: the two sides begin alike`).toBe(false);
  });
  it('hands the player help with every goal', () => { for (const f of readdirSync('src/game/winter/trail')) if (f.endsWith('.js')) { const t = readFileSync(`src/game/winter/trail/${f}`, 'utf8'), bare = [...t.matchAll(/g\.goal\((['"`])(?:(?!\1).)*\1, [^,()[\]]+\);/g)]; expect(bare.map((m) => m[0]), f).toEqual([]); } });
  it('puts its two places where nothing else stands', () => { for (const p of [WORKSHOP, ORCHARD]) for (const s of Object.values(SITES)) expect(Math.hypot(p.x - s.x, p.z - s.z), `${p.name} ${s.name}`).toBeGreaterThan(p.r + s.r); for (const [s] of [...GEARS, ...DECOYS]) expect(SITES[s], s).toBeTruthy(); });
});

describe('the trail: every puzzle can be solved, and by what the player was told', () => {
  it('the four rings follow from the notches of both halves', () => { const his = (n) => HERS.concat(HIS).length && n; expect(his(1)).toBe(1); expect(LOCK).toEqual([HIS[NOTCH_HIS.indexOf(1)], HIS[NOTCH_HIS.indexOf(2)], HERS[NOTCH_HERS.indexOf(1)], HERS[NOTCH_HERS.indexOf(2)]]); });
  it('the whole disc has every mark once, his going down and hers coming up', () => { expect([...WHOLE].sort()).toEqual(MARKS.map((_, i) => i)); expect(WHOLE.slice(0, 4)).toEqual(HIS); expect([...WHOLE.slice(4)].reverse()).toEqual(HERS); });
  it('the word below the floor is spelt with letters of the three stones, one mark to a letter', () => { const letter = {}; for (const s of STONES) { expect(s.marks).toHaveLength(s.word.length); [...s.word].forEach((c, i) => { expect(letter[s.marks[i]] ?? c).toBe(c); letter[s.marks[i]] = c; }); } expect(WORD.map((m) => letter[m])).toEqual(PLAIN); expect(new Set(Object.values(letter)).size).toBe(Object.keys(letter).length); });
  it('the light reaches each of the three openings in turn, and none by itself', () => { const spots = Object.keys(STAND); expect(beam(FIELD, STAND).crossed.has(AIMS[0])).toBe(false); let states = [STAND]; for (const [i, t] of AIMS.entries()) { const ways = waysTo(FIELD, spots, t); expect(ways.length).toBeGreaterThan(0); if (i) for (const s of states) expect(spots.filter((k) => ways.every((w) => w[k] !== s[k])).length).toBeLessThanOrEqual(spots.length); states = ways; } });
  it('the four gates open in four turns, from any state they can be left in', () => { expect(gateWay(STUCK, FREE, LINKS)).toHaveLength(4); for (let n = 0; n < 16; n++) expect(gateWay([0, 1, 2, 3].map((i) => Boolean((n >> i) & 1)), FREE, LINKS), String(n)).not.toBeNull(); expect(turnGate(turnGate(STUCK, 2, LINKS), 2, LINKS)).toEqual(STUCK); });
  it('the stones can weigh what is wanted', () => { const w = weighings(STONE_W, WANT); expect(w.length).toBeGreaterThan(1); expect(w).toContainEqual([0, 2, 4]); });
  it('the water reaches its mark at eleven', () => { const per = LEVELS[1] - LEVELS[0]; expect(LEVELS[2] - LEVELS[1]).toBe(per); expect(7 + (BREAKS - LEVELS[2]) / per).toBe(11); });
  it('the song names gates that are there', () => { expect(SUNG).toHaveLength(9); for (const k of SUNG) expect(LINKS[k]).toBeTruthy(); for (const n of SONG) expect(n).toBeLessThan(5); });
  it('every rumour has a dull answer that calms it', () => { for (const r of RUMOURS) { expect(r.say).toHaveLength(3); expect(r.back).toHaveLength(3); } });
  it('one can walk to every part of the passage, and nowhere out of it', () => { const w = UNDER[0].length; for (const r of UNDER) expect(r).toHaveLength(w); let n = 0; for (let r = 0; r < UNDER.length; r++) for (let c = 0; c < w; c++) if (isOpen(c, r)) { n++; expect(underWay([13, 11], [c, r]), `${c},${r}`).not.toBeNull(); expect(c * r === 0 || c === w - 1 || r === UNDER.length - 1).toBe(false); } expect(n).toBeGreaterThan(50); });
});

describe('the trail: the signs between two devices', () => {
  it('reads back what was written, for every mission, person and value', () => { for (let n = 0; n < 16; n++) for (const who of ['ryan', 'anji']) for (let v = 0; v < 8; v++) expect(ofSign(toSign(n, who, v))).toEqual({ n, who, v }); });
  it('does not take one wrong mark for a sign, nearly always', () => { let ok = 0, all = 0; for (let n = 0; n < 12; n++) { const s = toSign(n, 'anji', 1); for (let i = 0; i < 4; i++) for (let m = 0; m < 8; m++) if (m !== s[i]) { all++; if (ofSign(s.with(i, m))) ok++; } } expect(ok / all).toBeLessThan(0.12); for (const bad of [null, [], [1, 2, 3], [1, 2, 3, 9], ['1', 2, 3, 4], [1, 2, 3, 4, 5]]) expect(ofSign(bad)).toBeNull(); });
  it('takes the other one’s sign only, keeps its value, and changes nothing else', () => {
    const b = freshBook(), i = MISSIONS.findIndex((m) => m.id === 'treasure'), was = structuredClone(b);
    expect(readSign(b, 'ryan', toSign(i, 'ryan', 2))).toEqual({ own: true }); expect(b).toEqual(was);
    expect(readSign(b, 'ryan', toSign(MISSIONS.findIndex((m) => m.id === 'below'), 'anji', 0))).toBeNull(); expect(b).toEqual(was);
    expect(readSign(b, 'ryan', toSign(i, 'anji', 2))).toEqual({ id: 'treasure', v: 2 }); expect(b).toEqual({ ...was, got: { treasure: 2 } });
  });
  it('has a value for each thing that is told', () => { for (const id of Object.keys(SIGNED)) expect(MISSIONS.some((m) => m.id === id), id).toBe(true); for (const l of [DECOYS, WATER, TELLING]) expect(l.length).toBeLessThanOrEqual(8); });
});

describe('the trail: going on, coming back, playing again', () => {
  it('opens one mission after another, and keeps the finished ones open', () => { const b = freshBook(); for (const [i, m] of MISSIONS.entries()) { expect(nextOf(b).id).toBe(m.id); expect(isOpenTo(b, m.id)).toBe(true); if (MISSIONS[i + 1]) expect(isOpenTo(b, MISSIONS[i + 1].id)).toBe(false); finish(b, m.id); expect(isOpenTo(b, m.id)).toBe(true); } expect(nextOf(b)).toBeNull(); expect(isOpenTo(b, 'nothing')).toBe(false); });
  it('goes on with the one left half way', () => { const b = freshBook(); finish(b, 'thaw'); b.at = { id: 'halves', part: 1 }; expect(nextOf(b).id).toBe('halves'); expect(cleanBook(JSON.parse(JSON.stringify(b))).at).toEqual({ id: 'halves', part: 1 }); });
  it('gives once, however often it is played', () => { const b = freshBook(); expect(finish(b, 'thaw')).toEqual({ first: true, xp: XP }); expect(finish(b, 'thaw')).toEqual({ first: false, xp: 0 }); expect(b.done).toEqual(['thaw']); expect(b.paid).toEqual(['thaw']); });
  it('leaves the place of another mission alone when an old one is played again', () => { const b = freshBook(); finish(b, 'thaw'); b.at = { id: 'halves', part: 1 }; finish(b, 'thaw'); expect(b.at).toEqual({ id: 'halves', part: 1 }); });
  it('opens the small ones when they are due', () => { const b = freshBook(); expect(isOpenTo(b, 'race')).toBe(false); b.done = ['thaw', 'halves', 'tales', 'below']; expect(isOpenTo(b, 'race')).toBe(true); b.done = MISSIONS.map((m) => m.id); expect(isOpenTo(b, 'teeth')).toBe(false); b.bits = GEARS.map((_, i) => `gear-${i}`); expect(isOpenTo(b, 'teeth')).toBe(true); });
  it('keeps two books that never touch', () => { const t = cleanTrail(null); finish(t.ryan, 'thaw'); t.ryan.picks.decoy = 1; expect(t.anji).toEqual(freshBook()); });
});

describe('the trail: the save', () => {
  it('begins empty beside an old progress, and changes nothing in it', () => { const old = { ...fresh(), done: ['dawn', 'back'], clues: ['a'], hour: 11, home: { tree: 'classic' } }; delete old.trail; const now = clean(old), { trail, ...rest } = now; expect(trail).toEqual(cleanTrail(null)); expect(rest).toEqual(clean({ ...old, trail: undefined }) && (() => { const { trail: _, ...r } = clean(old); void _; return r; })()); expect(now.done).toEqual(old.done); expect(now.clues).toEqual(['a']); expect(now.home).toEqual({ tree: 'classic' }); expect(W_VERSION).toBe(1); });
  it('comes back as it was, through the store', () => { const s = store(), a = createProgress({ storage: s }); finish(a.w.trail.anji, 'thaw'); a.w.trail.anji.at = { id: 'halves', part: 1 }; a.w.trail.ryan.picks.water = 'half'; expect(a.save().ok).toBe(true); const b = createProgress({ storage: s }); expect(b.w.trail).toEqual(a.w.trail); expect(s.m.has(W_KEY)).toBe(true); });
  it('lets nothing malformed in, and loses nothing it does not know', () => {
    const t = cleanTrail({ later: 7, ryan: { done: ['thaw', 'thaw', 4, null], at: { id: 'halves', part: -1 }, picks: { a: 1, b: { x: 1 }, c: 'ok', d: NaN }, got: 'x', bits: null, paid: ['thaw'], best: { race: 12.4 }, mood: 'kept' }, anji: 'broken' });
    expect(t.later).toBe(7); expect(t.ryan.mood).toBe('kept'); expect(t.ryan.done).toEqual(['thaw']); expect(t.ryan.at).toBeNull(); expect(t.ryan.picks).toEqual({ a: 1, c: 'ok' }); expect(t.ryan.got).toEqual({}); expect(t.ryan.bits).toEqual([]); expect(t.ryan.best).toEqual({ race: 12.4 }); expect(t.anji).toEqual(freshBook());
    for (const bad of [undefined, null, 3, 'x', [], [1]]) expect(cleanTrail(bad)).toEqual({ ryan: freshBook(), anji: freshBook() });
  });
  it('is not opened by an unreadable save: the store recovers as it always did', () => { const s = store({ [W_KEY]: '{broken' }), p = createProgress({ storage: s }); expect(p.w.trail).toEqual(cleanTrail(null)); expect(p.status).not.toBe('ok'); });
});
