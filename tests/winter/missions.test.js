// @vitest-environment node
/** What the game has to tell, the list of the missions, the small telephone and one's own car: the rules of each, without a page. */
import { describe, it, expect } from 'vitest';
import { cleanMail, letter, MOST, NYE, nyeOpen, opened, put, waiting } from '../../src/game/winter/play/mail.js';
import { coopRows, ORDER, questRows, STATES, storyRows, trailRows } from '../../src/game/winter/play/journal.js';
import { waits } from '../../src/game/winter/play/pocket.js';
import { carOf, fits, placeFor, wayRound } from '../../src/game/winter/play/summon.js';
import { clean, fresh } from '../../src/game/winter/play/save.js';
import { cleanCoop, finished, freshCoop } from '../../src/game/winter/coop/keep.js';
import { begin } from '../../src/game/winter/coop/logic.js';
import { openTo } from '../../src/game/winter/coop/index.js';
import { nearestStreet, roadEdge } from '../../src/game/winter/world/map.js';

const again = (w) => clean(JSON.parse(JSON.stringify(w)));
describe('a message of the game', () => {
  it('is sent once under its name, is new until it was opened, and then stays read through every save', () => {
    let w = clean(fresh()); expect(put(w, 'ryan', NYE)).toBe(true); expect(put(w, 'ryan', NYE)).toBe(false); w = again(w); expect(waiting(w, 'ryan')).toHaveLength(1); // closed before it was read: it waits
    expect(opened(w, 'ryan', 'nye')).toBe(true); expect(opened(w, 'ryan', 'nye')).toBe(false);
    for (let i = 0; i < 40; i++) { w = again(w); expect(put(w, 'ryan', NYE)).toBe(false); } expect(waiting(w, 'ryan')).toEqual([]); expect(letter(w, 'ryan', 'nye').t).toBe(NYE.t); // and can be read again
  });
  it('what one of them has read says nothing about the other', () => {
    let w = clean(fresh()); put(w, 'ryan', NYE); put(w, 'anji', NYE); opened(w, 'ryan', 'nye'); w = again(w); expect(waiting(w, 'ryan')).toEqual([]); expect(waiting(w, 'anji').map((m) => m.id)).toEqual(['nye']); opened(w, 'anji', 'nye'); expect(waiting(again(w), 'anji')).toEqual([]);
  });
  it('the last night of the year is announced only while it waits', () => {
    const w = { done: [] }; expect(nyeOpen(w, 5)).toBe(false); w.done = ['here']; expect(nyeOpen(w, 2)).toBe(false); expect(nyeOpen(w, 3)).toBe(true); w.done = ['here', 'newyear']; expect(nyeOpen(w, 6)).toBe(false);
  });
  it('a save from before it has an empty box, a broken one is not believed, and a new message never pushes out an unread one while read ones are there', () => {
    const old = fresh(); delete old.mail; delete old.left; old.done = ['dawn']; const w = clean(old); expect(w.mail).toEqual({ ryan: [], anji: [] }); expect(w.left).toBeNull(); expect(w.done).toEqual(['dawn']);
    for (const bad of [null, 5, 'x', [], { ryan: 'x', anji: [null, 4, { id: '../x', t: 'a' }, { id: 'ok', t: 9 }] }]) expect(cleanMail(bad)).toEqual({ ryan: [], anji: [] });
    expect(cleanMail({ ryan: [{ id: 'a1', t: 'x', go: 'javascript:alert(1)' }, { id: 'a1', t: 'twice' }] }).ryan).toEqual([{ id: 'a1', h: '', t: 'x', at: 0 }]);
    put(w, 'ryan', { id: 'first', h: '', t: 'x', at: 0 }); for (let i = 0; i < MOST + 5; i++) { put(w, 'ryan', { id: `m${i}`, h: '', t: 'x', at: 0 }); opened(w, 'ryan', `m${i}`); } expect(w.mail.ryan).toHaveLength(MOST); expect(letter(w, 'ryan', 'first')?.new).toBe(true);
    const v = clean(fresh()); put(v, 'ryan', NYE); opened(v, 'ryan', 'nye'); for (let i = 0; i < MOST * 2; i++) { put(v, 'ryan', { id: `m${i}`, h: '', t: 'x', at: 0 }); opened(v, 'ryan', `m${i}`); } expect(put(v, 'ryan', NYE)).toBe(false); // read long ago is still read
  });
});

describe('the small telephone', () => {
  it('counts for whoever holds it, and leads to the nearest thing that waits', () => {
    expect(waits({ who: 'ryan', story: 4, notes: 2 })).toEqual({ n: 0, first: 'home' }); expect(waits({ who: 'anji', story: 4, notes: 2 })).toEqual({ n: 6, first: 'story' });
    expect(waits({ who: 'ryan', mail: 1, real: 2 })).toEqual({ n: 3, first: 'real' }); expect(waits({ who: 'ryan', mail: 1 }).first).toBe('mail'); expect(waits({ who: 'anji', mail: 1, story: 3 })).toEqual({ n: 4, first: 'mail' }); expect(waits({ who: 'anji', notes: 1 }).first).toBe('notes');
  });
});

const SC = [{ id: 'dawn', title: 'أ', chapter: 'c1' }, { id: 'here', title: 'ب', chapter: 'c1' }, { id: 'newyear', title: 'ج', chapter: 'c2' }], CH = [{ id: 'c1', title: 'أول', note: 'صار' }, { id: 'c2', title: 'ثاني', note: 'خلص' }];
const story = (done, o = {}) => storyRows({ done, scene: null, left: null, ...o.w }, { scenes: SC, chapters: CH, ready: 0, running: '', goal: '', ...o });
describe('the list of the missions', () => {
  it('a chapter is done only when it was ended: to begin it, or to leave it, is not enough', () => {
    expect(story([]).map((m) => m.state)).toEqual(['ready', 'locked', 'locked']); expect(story([], { w: { scene: 'dawn' } })[0].state).toBe('current'); expect(story([], { w: { left: 'dawn' } })[0].state).toBe('current'); expect(story([], { running: 'dawn', goal: 'روح للباب' })[0]).toMatchObject({ state: 'current', step: 'روح للباب', here: true });
    const l = story(['dawn']); expect(l[0]).toMatchObject({ state: 'done', replay: true }); expect(l[1].state).toBe('ready'); expect(l[2]).toMatchObject({ state: 'locked' }); expect(l[2].lock).toContain('ب');
  });
  it('the last night is shut until three things are ready, and says so', () => {
    const l = story(['dawn', 'here'], { ready: 1 }); expect(l[2].state).toBe('locked'); expect(l[2].far).toEqual([1, 3]); expect(l[2].go).toBeUndefined(); expect(story(['dawn', 'here'], { ready: 3 })[2]).toMatchObject({ state: 'ready', go: true });
  });
  it('the second winter: from the part it was left at, for one’s own side, and shut with its reason', () => {
    const missions = ['a', 'b', 'c'].map((id) => ({ id, arc: 'x', title: [id, id], line: ['r', 'n'], memory: ['mr', 'mn'], ryan: [1, 2, 3], anji: [1, 2] })), x = { missions, arcs: [{ id: 'x', title: 'ساعة' }], who: 'anji', open: (id) => id !== 'c', title: (m) => m.id, say: (t) => t, running: '', goal: '' };
    const l = trailRows({ ...x, book: { done: ['a'], at: { id: 'b', part: 1 } } }); expect(l.map((m) => m.state)).toEqual(['done', 'current', 'locked']); expect(l[1].far).toEqual([1, 2]); expect(l[0].text).toBe('mn'); expect(l[2].lock).toContain('b');
    expect(trailRows({ ...x, away: true, book: { done: [], at: null } })[0]).toMatchObject({ go: false });
  });
  it('a task of the village shows its step; a secret one stays a secret', () => {
    const list = [{ id: 'q', type: 'a', title: 'ق', text: 't', xp: 5, steps: [{ text: 'واحد' }, { text: 'اثنين' }] }, { id: 's', type: 'a', title: 'س', text: 't', xp: 5, steps: [{ text: 'x' }] }], st = { q: 'open', s: 'hidden' };
    const l = questRows({ list, state: (q) => st[q.id], own: { on: 'q' }, far: () => [1, 2], words: (t) => t, types: { a: 'مساعدة' }, site: () => 'السوگ', live: true }); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ state: 'current', step: 'اثنين', where: 'السوگ', drop: true });
    expect(questRows({ list: list.map((q) => ({ ...q, secret: true })), state: () => 'open', own: { on: 'q' }, far: () => [0, 1], words: (t) => t, types: { a: '' }, site: () => '', live: true })[0].drop).toBe(false); // it is met again by standing there
  });
  it('for two: waits only when the other one is truly awaited, is shut without a pair, and says what each has to do', () => {
    const c = freshCoop(), x = { book: c, open: (id) => openTo(c, id), bound: true, may: true, asked: null, on: null, name: 'أنجي', who: 'ryan', names: (w) => w }, by = (o, id) => coopRows({ ...x, ...o }).find((m) => m.id === id);
    expect(by({}, 'coLens')).toMatchObject({ state: 'ready', go: true }); expect(by({}, 'coLens').roles).toHaveLength(2); expect(by({}, 'coMirrors').state).toBe('locked'); expect(by({ bound: false, may: false }, 'coLens').state).toBe('locked'); expect(by({ may: false }, 'coLens')).toMatchObject({ state: 'wait' }); expect(by({ may: false }, 'coLens').go).toBeUndefined(); expect(by({ may: false }, 'coLens').lock).toContain('تكون أنجي'); expect(by({ may: false, who: 'anji', name: 'ريان' }, 'coLens').lock).toContain('يكون ريان'); expect(by({ asked: 'coLens' }, 'coLens').state).toBe('wait');
    c.at.coLens = { n: 3, s: { ...begin('coLens', 4), part: 2 } }; expect(by({}, 'coLens')).toMatchObject({ state: 'current', far: [2, 4], drop: true }); expect(by({ may: false }, 'coLens')).toMatchObject({ state: 'current' }); expect(by({ on: 'coLens', line: 'وياك' }, 'coLens')).toMatchObject({ here: true, link: 'وياك' });
    delete c.at.coLens; c.done.coLens = 1; expect(by({}, 'coLens').state).toBe('done'); expect(by({}, 'coMirrors').state).toBe('ready'); for (const m of coopRows(x)) expect(Object.keys(STATES)).toContain(m.state); expect(ORDER.slice().sort()).toEqual(Object.keys(STATES).sort());
  });
  it('to play a mission for two again gives nothing a second time, and no badge asks for it', () => {
    const c = cleanCoop({ badges: ['again', 'light'] }); expect(c.badges).toEqual(['light']); const s = { ...begin('coLens', 1), done: true, slips: 2 }; expect(finished(c, s).first).toBe(true); for (let i = 2; i < 14; i++) { const r = finished(c, { ...s, run: i }); expect(r.first).toBe(false); expect(r.badges).toEqual([]); }
  });
});

describe('one’s own car, called', () => {
  const size = [0.95, 2.2], open = { solids: () => [], height: () => 0, people: [], edge: roadEdge, skip: null }, at = [[0, 0], [40, -60], [-124, 3200]].map(([x, z]) => { const s = nearestStreet(x, z); return [s.x, s.z]; });
  it('is his or hers and never the other one’s', () => { expect(carOf('ryan')).not.toBe(carOf('anji')); for (const w of ['ryan', 'anji']) expect(typeof carOf(w)).toBe('string'); });
  it('comes to the road beside whoever calls, along it, and near', () => {
    for (const p of at) { const q = placeFor(p, size, open); expect(q.why, String(p)).toBeUndefined(); const d = Math.hypot(q.x - p[0], q.z - p[1]); expect(d).toBeGreaterThan(3.9); expect(d).toBeLessThan(47); const s = nearestStreet(q.x, q.z), along = Math.abs(Math.sin(q.yaw) * s.ux + Math.cos(q.yaw) * s.uz); expect(along).toBeGreaterThan(0.95); expect(Math.hypot(s.x - q.x, s.z - q.z)).toBeLessThan(3); }
  });
  it('whoever stands on the other side of it goes round the nearer end to the door, and never through it', () => {
    const [hw, hl] = size, door = [hw + 0.42, 0.3], cuts = ([x0, z0], [x1, z1]) => { for (let t = 0; t <= 1; t += 0.01) { const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (Math.abs(x) < hw + 0.25 && Math.abs(z) < hl + 0.25) return true; } return false; };
    expect(wayRound([6, -1], size, door)).toEqual([door]); expect(wayRound([-5, 1.5], size, door)[0][1]).toBeGreaterThan(hl); expect(wayRound([-5, -2.1], size, door)[0][1]).toBeLessThan(-hl);
    for (let x = -12; x <= 12; x += 0.5) for (let z = -12; z <= 12; z += 0.5) { if (Math.abs(x) < hw + 0.3 && Math.abs(z) < hl + 0.3) continue; for (const other of [false, true]) { const l = [[x, z], ...wayRound([x, z], size, door, other)]; for (let i = 1; i < l.length - 1; i++) expect(cuts(l[i - 1], l[i]), `from ${x} ${z}`).toBe(false); expect(l.length).toBeLessThan(6); } }
  });
  it('nor into a house: a straight wall counts along the whole car, not only where its middle stands', () => {
    const p = at[0], q = placeFor(p, size, open), s = Math.sin(q.yaw), c = Math.cos(q.yaw); for (const k of [-0.95, -0.5, 0, 0.5, 0.95]) expect(fits(q.x, q.z, q.yaw, size, { ...open, solids: () => [{ x: q.x + s * size[1] * k, z: q.z + c * size[1] * k, yaw: q.yaw, w: 3, d: 0.3, h: 4 }] }), `a wall at ${k}`).toBe(false);
    const wall = { x: q.x, z: q.z, yaw: q.yaw, w: 6, d: 14, h: 4 }, n = placeFor(p, size, { ...open, solids: () => [wall] }); expect(n.why).toBeUndefined(); expect(fits(n.x, n.z, n.yaw, size, { ...open, solids: () => [wall] })).toBe(true); expect(Math.hypot(n.x - q.x, n.z - q.z)).toBeGreaterThan(3);
  });
  it('never into a wall, a person or another car; and says why when there is no room at all', () => {
    const p = at[0], free = placeFor(p, size, open), wall = { x: free.x, z: free.z, r: 3, h: 99 }, q = placeFor(p, size, { ...open, solids: () => [wall] }); expect(q.why ?? Math.hypot(q.x - wall.x, q.z - wall.z) > 3).toBeTruthy(); expect(fits(free.x, free.z, free.yaw, size, { ...open, solids: () => [wall] })).toBe(false); expect(fits(free.x, free.z, free.yaw, size, { ...open, people: [[free.x, free.z]] })).toBe(false);
    expect(placeFor(p, size, { ...open, solids: () => [{ x: p[0], z: p[1], r: 300, h: 99 }] })).toEqual({ why: 'room' }); expect(placeFor(p, size, open, () => null)).toEqual({ why: 'street' });
  });
});
