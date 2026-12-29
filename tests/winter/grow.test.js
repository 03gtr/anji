import { describe, it, expect } from 'vitest';
import { FEATS, TOP, UNLOCKS, along, cleanGrow, count, freshGrow, gain, levelOf, needs, titleOf } from '../../src/game/winter/play/grow.js';
import { PRANKS, unseen, worth } from '../../src/game/winter/play/pranks.js';
import { BOUTS, hoard, lap, seeded, speaks } from '../../src/game/winter/duo/bouts.js';
import { POSES } from '../../src/game/winter/actors/poses.js';

describe('levels', () => {
  it('each asks a little more than the last, and they end', () => { for (let l = 2; l < TOP; l++) expect(needs(l + 1) - needs(l)).toBeGreaterThan(needs(l) - needs(l - 1)); expect(needs(1)).toBe(0); expect(levelOf(0)).toBe(1); expect(levelOf(needs(5))).toBe(5); expect(levelOf(needs(5) - 1)).toBe(4); expect(levelOf(1e6)).toBe(TOP); expect(along(1e6)).toBe(1); });
  it('says which levels were reached, and each feat once', () => { const o = freshGrow(); expect(gain(o, needs(3))).toEqual([2, 3]); expect(gain(o, 0)).toEqual([]); expect(count(o, 'wins').map((f) => f.id)).toEqual(['first-win']); expect(count(o, 'wins')).toEqual([]); expect(count(o, 'wins', 8).map((f) => f.id)).toEqual(['wins']); });
  it('a save without it begins anew; a broken one is mended, and wears only what its level opened', () => {
    expect(cleanGrow(undefined)).toEqual({ ryan: freshGrow(), anji: freshGrow() }); expect(cleanGrow('x').anji.xp).toBe(0);
    const c = cleanGrow({ ryan: { xp: needs(5), wear: { head: 'beanie', back: 'wings', neck: 'crown' }, feats: ['wins', 'wins', 'nope'], stats: { wins: 3.7, __proto__x: 1, bad: 'x' } }, anji: { xp: -5 }, third: { xp: 9 } });
    expect(c.ryan.wear).toEqual({ head: 'beanie' }); expect(c.ryan.feats).toEqual(['wins']); expect(c.ryan.stats).toEqual({ wins: 3 }); expect(c.anji.xp).toBe(0); expect(Object.keys(c)).toEqual(['ryan', 'anji']);
  });
  it('every emote is a movement there is, and both have a title at every level', () => { for (const u of UNLOCKS.filter((x) => x.kind === 'emote')) expect(POSES.gestures[u.id], u.id).toBeTruthy(); for (let l = 1; l <= TOP; l++) for (const w of ['ryan', 'anji']) expect(titleOf(l, w)).toBeTruthy(); expect(new Set(FEATS.map((f) => f.id)).size).toBe(FEATS.length); });
});

describe('pranks', () => {
  it('each has a movement for the one who does it and one for the one it is done to', () => { for (const [k, p] of Object.entries(PRANKS)) for (const m of [p.by, p.to, p.then].filter(Boolean)) expect(POSES.gestures[m], `${k}: ${m}`).toBeTruthy(); });
  it('counts more from behind, unless one came running', () => { const v = { x: 0, z: 0, yaw: 0 }; expect(unseen(v, { x: 0, z: -1 })).toBe(true); expect(unseen(v, { x: 0, z: 1 })).toBe(false); expect(unseen(v, { x: 0, z: -1, v: 4 })).toBe(false); expect(worth('water', true)).toBe(4); expect(worth('constructor', true)).toBe(0); });
});

describe('what the two of them play', () => {
  it('is offered only to a game that knows it', () => { expect(speaks('p1')).toBe(false); expect(speaks(null)).toBe(false); expect(speaks('p1.2')).toBe(true); expect(speaks('p1.10')).toBe(true); });
  it('has ids the room takes for a chapter', () => { for (const id of Object.keys(BOUTS)) expect(id).toMatch(/^[a-zA-Z]{2,20}$/); });
  it('hides the same treasure on both, half known to each, four different places', () => { for (const seed of [1, 1735470000123, 99]) { const a = hoard(seed), b = hoard(seed); expect(a).toEqual(b); expect(a).toHaveLength(4); expect(new Set(a.map((x) => `${x.site}${x.x}`)).size).toBe(4); for (const x of a) expect(x.place).not.toBe(x.key); } expect(hoard(1)).not.toEqual(hoard(2)); const r = seeded(5); for (let i = 0; i < 100; i++) { const v = r(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); } });
  it('runs a race that ends where it began', () => { const w = lap(); expect(w[0]).toEqual(w.at(-1)); for (let i = 1; i < w.length; i++) expect(Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1])).toBeGreaterThan(8); });
});
