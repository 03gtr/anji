/** The rules a body moves by (actors/motion.js, actors/plant.js), without a picture: gears, jumps, falls, what is gone over, feet that stay. */
import { describe, expect, it } from 'vitest';
import { GAIT, GRAVITY, HARD, LAND, VAULT, advance, createMotion, free, late, leapLate, overWhat, support, vault, within } from '../../src/game/winter/actors/motion.js';
import { pushOut } from '../../src/game/winter/engine/collide.js';
import { createPlant } from '../../src/game/winter/actors/plant.js';
import { ACTIONS, cleanKeys, keyTaken } from '../../src/game/winter/engine/input.js';

const DT = 1 / 60;
/** Plays a stretch of time: `i(t, b)` is what the hands do. The body moves as play/core.js moves it. */
function play(who, secs, i, { ground = () => 0, b = { v: 0, y: 0, x: 0 }, m = createMotion() } = {}) {
  const G = GAIT[who], log = [], happened = [];
  for (let t = 0; t < secs; t += DT) {
    const h = i(t, b), r = advance(m, { want: 0, run: false, sprint: false, jump: false, off: 0, v: b.v, y: b.y, under: ground(b.x), ...h }, G, DT);
    b.v += Math.min(r.push * DT, Math.max(-r.brake * DT, r.speed - b.v)); b.x += b.v * DT; b.y = r.y; happened.push(...r.on.map((e) => e.k)); log.push({ t, state: m.state, ...b });
  }
  return { m, b, log, happened, states: [...new Set(log.map((l) => l.state))] };
}

describe('getting about on foot', () => {
  it('goes through the gears, and a long straight walk picks up by itself', () => {
    for (const who of ['ryan', 'anji']) {
      const G = GAIT[who], w = play(who, 3, () => ({ want: 1 }));
      expect(w.states).toEqual(['start', 'walk', 'brisk']); expect(w.log[60].v).toBeCloseTo(G.walk, 1); expect(w.b.v).toBeCloseTo(G.brisk, 1);
      expect(play(who, 1, () => ({ want: 1, run: true })).b.v).toBeCloseTo(G.run, 1);
      expect(play(who, 1.5, () => ({ want: 1, run: true, sprint: true })).b.v).toBeCloseTo(G.sprint, 1);
      const s = play(who, 1, () => ({}), { b: { v: G.run, y: 0, x: 0 } }); expect(s.states).toEqual(['stop', 'idle']); expect(s.b.v).toBe(0); expect(s.b.x).toBeLessThan(1.2);
    }
  });
  it('half a push of the stick is half the pace, and tired is slower and never a run', () => {
    expect(play('anji', 1, () => ({ want: 0.5 })).b.v).toBeCloseTo(GAIT.anji.walk / 2, 1);
    expect(play('ryan', 3, () => ({ want: 1, run: true, slow: 0.5 })).b.v).toBeCloseTo(GAIT.ryan.walk / 2, 1);
  });
  it('a sprint runs out of breath, becomes a run, and comes back only after a rest', () => {
    const a = play('ryan', 10, () => ({ want: 1, run: true, sprint: true })); expect(a.happened).toContain('spent'); expect(a.log[Math.round(5 / DT)].v).toBeCloseTo(GAIT.ryan.sprint, 1);
    const after = a.log.findIndex((l, i) => i > 300 && l.v < GAIT.ryan.run + 0.05); expect(after).toBeGreaterThan(300);
    const c = play('ryan', 3, () => ({}), { m: a.m, b: a.b }); expect(c.m.spent).toBe(false);
  });
  it('turning right round at speed is a pivot, not a slide sideways', () => {
    const r = play('anji', 0.3, () => ({ want: 1, run: true, off: Math.PI }), { b: { v: 4, y: 0, x: 0 } }); expect(r.states[0]).toBe('pivot'); expect(r.b.v).toBeLessThan(1.6);
  });
});

describe('off the ground', () => {
  it('jumps about half a metre, once for each press, and lands where the ground is', () => {
    for (const who of ['ryan', 'anji']) {
      const r = play(who, 1.2, (t) => ({ jump: t === 0 })); const top = Math.max(...r.log.map((l) => l.y));
      expect(top).toBeGreaterThan(0.42); expect(top).toBeLessThan(0.62); expect(r.states).toEqual(['jump', 'fall', 'land', 'idle']); expect(r.m.jumps).toBe(1); expect(r.b.y).toBe(0);
    }
  });
  it('a press just before the feet touch still counts; one in the middle of the air does not', () => {
    const land = (2 * GAIT.ryan.up) / GRAVITY;
    expect(play('ryan', 2, (t) => ({ jump: t === 0 || Math.abs(t - (land - 0.02)) < DT / 2 })).m.jumps).toBe(1); // there is a moment to stand first
    expect(play('ryan', 2, (t) => ({ jump: t === 0 || Math.abs(t - (land + 0.06)) < DT / 2 })).m.jumps).toBe(2);
    expect(play('ryan', 2, (t) => ({ jump: t === 0 || Math.abs(t - 0.25) < DT / 2 })).m.jumps).toBe(1);
  });
  it('goes down a slope on its feet, falls off an edge, and a high one ends in a roll and up again', () => {
    const slope = play('anji', 2, () => ({ want: 1, run: true }), { ground: (x) => -0.3 * x }); expect(slope.states).not.toContain('fall');
    const step = play('anji', 2, () => ({ want: 1, run: true }), { ground: (x) => (x > 1 ? -0.8 : 0) }); expect(step.happened).toEqual(['edge', 'land']);
    const cliff = play('ryan', 3.2, () => ({ want: 1, run: true }), { ground: (x) => (x > 1 ? -HARD : 0) }); expect(cliff.happened).toEqual(['edge', 'tumble', 'up']); expect(['run', 'start']).toContain(cliff.m.state); expect(LAND.hard).toBeLessThan(1.2);
  });
  it('one step late off an edge can still be a jump', () => {
    const m = createMotion(), G = GAIT.ryan; advance(m, { want: 1, off: 0, v: 4, y: 0, under: -2 }, G, DT); advance(m, { want: 1, off: 0, v: 4, y: 0, under: -2, jump: true }, G, DT); expect(late(m)).toBe(true); leapLate(m, G); expect(m.vy).toBe(G.up); expect(late(m)).toBe(false);
  });
  it('no jumping where it is not wanted', () => { expect(play('ryan', 1, (t) => ({ jump: t === 0, tame: true })).m.jumps).toBe(0); });
});

describe('low things', () => {
  const wall = { x: 0, z: 1, yaw: 0, w: 4, d: 0.34, h: 0.9 }, bench = { x: 5, z: 0, yaw: 0.6, w: 1.6, d: 0.5, h: 0.5 }, post = { x: 0, z: 1, r: 0.12, h: 3 };
  const from = { x: 0, z: 0.45, y: 0, yaw: 0, v: 2 }, open = () => true, flat = () => 0;
  it('a low wall is gone over, and only when there is room behind it', () => {
    const o = overWhat(from, [wall], flat, open); expect(o.z).toBeGreaterThan(1.17 + 0.3); expect(o.top).toBe(0.9);
    expect(overWhat(from, [wall], flat, () => false)).toBeNull(); expect(overWhat({ ...from, yaw: Math.PI }, [wall], flat, open)).toBeNull();
    expect(overWhat(from, [{ ...wall, h: 1.9 }], flat, open)).toBeNull(); expect(overWhat(from, [{ ...wall, d: 3, z: 2.4 }], flat, open)).toBeNull(); expect(overWhat(from, [post], flat, open)).toBeNull();
    for (const kind of ['car', 'rail']) expect(overWhat(from, [{ ...wall, kind }], flat, open)).toBeNull();
    const high = { x: 0, z: 0.9 }; expect(pushOut(high, 0.3, 0.7, [wall])).toBeNull(); expect(pushOut(high, 0.3, 0.7, [{ ...wall, kind: 'rail' }])).not.toBeNull(); // the lookout's rail holds a jumper too
    expect(overWhat(from, [wall], (x, z) => (z > 1.2 ? -3 : 0), open)).toBeNull();
  });
  it('the way over clears its top and ends on the other side', () => {
    const m = createMotion(); vault(m, { y0: 0, y1: 0.1, top: 0.9, v: 2 }); let top = 0, y = 0; const on = [];
    for (let t = 0; t < VAULT.time + 0.05; t += DT) { const r = advance(m, { want: 1, off: 0, v: 2, y, under: 0.1 }, GAIT.anji, DT); y = r.y; top = Math.max(top, y); on.push(...r.on.map((e) => e.k)); }
    expect(top).toBeGreaterThan(0.95); expect(y).toBeCloseTo(0.1, 5); expect(on).toEqual(['land']); expect(free(m)).toBe(true);
  });
  it('a bench holds whoever is above it, and nobody who is beside or under it', () => {
    expect(within(bench, 5, 0)).toBe(true); expect(within(bench, 5, 1.2)).toBe(false);
    expect(support(0, [bench], 5, 0, 0.6)).toBe(0.5); expect(support(0, [bench], 5, 0, 0.1)).toBe(0); expect(support(0, [bench], 7, 0, 0.6)).toBe(0);
    expect(support(0, [{ ...bench, kind: 'car' }], 5, 0, 0.6)).toBe(0); expect(support(0, [{ ...bench, h: 6 }], 5, 0, 7)).toBe(0); // nobody ends up on a roof
  });
});

describe('feet stay where they are put', () => {
  const rest = [{ x: 0.1, y: 0.1, z: 0 }, { x: -0.1, y: 0.1, z: 0 }];
  const where = (p, b, i) => { const q = { x: rest[i].x + p.out[i].x, z: rest[i].z + p.out[i].z }, c = Math.cos(b.yaw), n = Math.sin(b.yaw); return [b.x + q.x * c + q.z * n, b.z - q.x * n + q.z * c]; };
  it('while the body turns on the spot each foot waits for its own step, and they do not go at once', () => {
    const p = createPlant(), b = { x: 0, z: 0, yaw: 0 }; let slid = 0, both = 0; p.update(DT, b, rest, [true, true], 0, [false, false]); let was = [0, 1].map((i) => where(p, b, i));
    for (let t = 0; t < 1.5; t += DT) { b.yaw = Math.min(1.6, b.yaw + 3 * DT); p.update(DT, b, rest, [true, true], 0, [false, false]); const now = [0, 1].map((i) => where(p, b, i)); let up = 0; for (const i of [0, 1]) { if (p.out[i].y > 1e-6) up++; else slid = Math.max(slid, Math.hypot(now[i][0] - was[i][0], now[i][1] - was[i][1])); } if (up > 1) both++; was = now; }
    expect(both).toBe(0); expect(slid).toBeLessThan(0.02); for (const i of [0, 1]) expect(Math.abs(p.twist[i])).toBeLessThan(0.45);
  });
  it('one who is put somewhere else brings the feet along at once', () => {
    const p = createPlant(); p.update(DT, { x: 0, z: 0, yaw: 0 }, rest, [true, true], 0, [false, false]); p.update(DT, { x: 40, z: 3, yaw: 2 }, rest, [true, true], 0, [false, false]); expect(p.out[0].x).toBeCloseTo(0, 6); expect(p.twist[0]).toBeCloseTo(0, 6);
  });
});

describe('keys of one\'s own', () => {
  it('keeps only what makes sense, and never two actions on one key', () => {
    expect(cleanKeys({ jump: 'KeyO', hit: 'KeyO', nonsense: 'KeyI', dodge: 'KeyW', block: 5, heavy: 'KeyX' })).toEqual({ jump: 'KeyO' });
    // two that changed places by way of a third are both kept; a key that comes with Ctrl or Alt never arrives
    expect(cleanKeys({ hit: 'Space', jump: 'KeyF' })).toEqual({ hit: 'Space', jump: 'KeyF' }); expect(cleanKeys({ hit: 'Space' })).toEqual({}); expect(cleanKeys({ hit: 'Space', jump: 'KeyJ' })).toEqual({});
    for (const c of ['ControlLeft', 'AltRight', 'MetaLeft']) { expect(keyTaken('block', c)).toBe('bad'); expect(cleanKeys({ block: c })).toEqual({}); }
    expect(cleanKeys(null)).toEqual({}); expect(cleanKeys(['KeyO'])).toEqual({});
    expect(keyTaken('jump', 'KeyE')).toBe('fixed'); expect(keyTaken('jump', ACTIONS.hit)).toBe('other'); expect(keyTaken('jump', 'Space')).toBe(''); expect(keyTaken('jump', '<b>')).toBe('bad'); expect(keyTaken('hit', 'Space')).toBe('other'); expect(keyTaken('hit', 'Space', { jump: 'KeyO' })).toBe(''); // given up by the jump, so it is free
  });
});
