// @vitest-environment node
/** The track, how a car slides on it, what that is worth, and what is kept: driven on a table by two simple drivers. */
import { describe, it, expect } from 'vitest';
import { CARS, createDrive } from '../../src/game/winter/vehicles/drive.js';
import { ahead, at, GATE, HALF, LENGTH, LINE, near, on, PAD, START, TRACK, WALL, wall, ZONES, zoneAt } from '../../src/game/winter/drift/track.js';
import { angleWorth, createLap, createScore, speedWorth, wrongWay } from '../../src/game/winter/drift/score.js';
import { cleanDrift, freshDrift, has, result, STYLES } from '../../src/game/winter/drift/keep.js';
import { buried, dance, danceScore, heater, reached, SIGHTS, sights, STEPS, stepWorth, turned, warm, warmth } from '../../src/game/winter/drift/play.js';
import { makePlan } from '../../src/game/winter/world/plan.js';
import { SITES } from '../../src/game/winter/world/places.js';
import { roadEdge } from '../../src/game/winter/world/map.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Drives by looking ahead along the line. `slide`: pulls the hand brake into the corners and holds the back out; `keys`: only full left, full right or nothing. */
function lap(id, { slide = false, keys = false, secs = 120, hot = -1, dt = 1 / 60 } = {}) {
  const c = createDrive(id), p = at(START.s), sc = createScore({ hot }), L = createLap(START.s); c.place(p.x, p.z, p.yaw); c.on = true; const o = { t: 0, max: 0, hits: 0, off: 0, far: 0, done: false, sc };
  for (; o.t < secs && !o.done; o.t += dt) {
    const e = near(c.x, c.z, true), v = Math.hypot(c.v, c.side), go = at(e.s + 7 + v * 0.55), want = wrap(Math.atan2(go.x - c.x, go.z - c.z) - c.yaw - (slide ? Math.atan2(c.side, Math.max(1, c.v)) : 0));
    const bend = Math.abs(wrap(at(e.s + 24).yaw - at(e.s + 4).yaw)), fast = slide ? 15 - bend * 3.2 : 16 - bend * 6; let steer = clamp(want * (slide ? 2.4 : 2.4), -1, 1); if (keys) steer = Math.abs(steer) < 0.22 ? 0 : Math.sign(steer);
    const z = zoneAt(e.s) >= 0; c.step(dt, { gas: v < fast ? 1 : 0.35, brake: v > fast + 3 ? 0.6 : 0, steer, hand: slide && z && bend > 0.35 && Math.abs(c.side) < 1.5 && v > 8 }, { grip: 0.95, push: (q, r) => wall(q, r), drift: 1 });
    if (c.bump > 1.2) o.hits++; sc.step(dt, c); o.max = Math.max(o.max, sc.angle); o.far = Math.max(o.far, Math.abs(near(c.x, c.z, true).d)); if (L.step(c.x, c.z)) o.done = true;
  }
  return Object.assign(o, sc.end());
}

describe('the track', () => {
  it('is closed, wide and clear of itself, with all five corners in order and a place to learn', () => {
    expect(LENGTH).toBeGreaterThan(500); expect(LENGTH).toBeLessThan(800); for (let i = 0; i < LINE.length; i++) { const a = LINE[i], b = LINE[(i + 1) % LINE.length]; expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(3); expect(Math.abs(wrap(Math.atan2(a.ux, a.uz) - Math.atan2(b.ux, b.uz)))).toBeLessThan(0.3); }
    let least = 1e9; for (const a of LINE) for (const b of LINE) if (Math.abs(ahead(a.s, b.s)) > 45) least = Math.min(least, Math.hypot(a.x - b.x, a.z - b.z)); expect(least).toBeGreaterThan(WALL * 2 + 3);
    expect(ZONES).toHaveLength(5); expect(ZONES.map((q) => q.from)).toEqual(ZONES.map((q) => q.from).sort((a, b) => a - b)); for (const q of ZONES) { expect(q.to - q.from).toBeGreaterThan(35); expect(q.name.length).toBeGreaterThan(3); } expect(zoneAt(START.s)).toBe(-1); expect(on(PAD.x, PAD.z)).toBe(true); expect(Math.abs(near(PAD.x, PAD.z, true).d)).toBeGreaterThan(WALL + PAD.r - 3); /* from the yard through the opening onto the asphalt, without leaving it */ const G = at(GATE.s); for (let k = 0; k <= 1; k += 0.02) { const p = { x: PAD.x + (G.x - PAD.x) * k, z: PAD.z + (G.z - PAD.z) * k }; expect(on(p.x, p.z)).toBe(true); expect(wall({ ...p }, 0.95)).toBeNull(); }
    for (const e of LINE) expect(Math.hypot(e.x - TRACK.x, e.z - TRACK.z)).toBeLessThan(TRACK.r - WALL);
  });
  it('stands on open ground: no road, no house, no place and no tree in it', () => {
    const P = makePlan(), all = [...P.cells.values()]; for (const e of LINE) expect(roadEdge(e.x, e.z)).toBeGreaterThan(WALL + 4); for (const h of P.houses) expect(Math.hypot(h.x - TRACK.x, h.z - TRACK.z)).toBeGreaterThan(TRACK.r); for (const s of Object.values(SITES)) expect(Math.hypot(s.x - TRACK.x, s.z - TRACK.z)).toBeGreaterThan(TRACK.r + s.r);
    for (const t of all.flatMap((c) => c.trees)) expect(Math.hypot(t.x - TRACK.x, t.z - TRACK.z)).toBeGreaterThan(TRACK.r - 1);
  });
  it('its edge turns a car back smoothly from either side, and is open where one comes in, except in a round', () => {
    for (let s = 0; s < LENGTH; s += 7) for (const k of [1, -1]) { const e = at(s), put = (d) => ({ x: e.x + e.uz * d * k, z: e.z - e.ux * d * k }), a = put(WALL - 0.2), r = wall(a, 0.95, { gate: false }); expect(r).toBeTruthy(); expect(Math.abs(near(a.x, a.z, true).d)).toBeLessThan(WALL - 0.7); const b = put(WALL + 1.2); wall(b, 0.95, { gate: false }); expect(Math.abs(near(b.x, b.z, true).d)).toBeGreaterThan(WALL + 1.5); const c = put(3); expect(wall(c, 0.95)).toBeNull(); }
    const g = at(GATE.s), p = { x: g.x - g.uz * (WALL - 0.1), z: g.z + g.ux * (WALL - 0.1) }; expect(wall({ ...p }, 0.95)).toBeNull(); expect(wall({ ...p }, 0.95, { gate: false })).toBeTruthy();
  });
});

describe('the slide', () => {
  it('a car anywhere else drives exactly as it always did', () => { for (const id of Object.keys(CARS)) { const a = createDrive(id), b = createDrive(id); a.on = b.on = true; for (let i = 0; i < 900; i++) { const u = { gas: i % 200 < 150 ? 1 : 0, brake: i % 200 > 180 ? 1 : 0, steer: Math.sin(i / 40), hand: i % 170 > 160 }; a.step(1 / 60, u); b.step(1 / 60, u, { drift: 0 }); } expect([a.x, a.z, a.yaw, a.v, a.side]).toEqual([b.x, b.z, b.yaw, b.v, b.side]); expect(a.slide).toBe(0); } });
  it('every car can be held out by the wheel, comes home when it is let go, and never turns over itself', () => {
    for (const id of Object.keys(CARS)) for (const way of [1, -1]) for (const dt of [1 / 60, 1 / 20]) {
      const c = createDrive(id); c.on = true; const run = (s, u) => { const l = []; for (let t = 0; t < s; t += dt) { c.step(dt, u, { drift: 1, grip: 0.95 }); l.push((Math.atan2(c.side, Math.max(0.5, c.v)) * 180) / Math.PI); expect(Number.isFinite(c.x + c.z + c.yaw + c.v)).toBe(true); } return l; };
      run(4.5, { gas: 1 }); run(0.45, { gas: 1, steer: way, hand: true }); const half = run(2.2, { gas: 1, steer: way * 0.6 }), end = half.slice(-Math.round(0.6 / dt)); for (const a of end) { expect(a * -way, `${id} ${way}`).toBeGreaterThan(10); expect(Math.abs(a)).toBeLessThan(50); }
      const full = run(1.5, { gas: 1, steer: way }); expect(Math.max(...full.map(Math.abs)), id).toBeLessThan(70); run(1.6, { gas: 0.2, steer: 0 }); expect(Math.abs((Math.atan2(c.side, Math.max(1, c.v)) * 180) / Math.PI), id).toBeLessThan(6);
    }
  });
  it('driven calmly every car goes round without touching anything, by a thumb or by keys, and gets next to nothing for it', () => { for (const id of ['zefiro', 'hers', 'lambo', 'hilux', 'gtr']) for (const keys of [false, true]) { const r = lap(id, { keys }); expect(r.done, id).toBe(true); expect(r.hits, `${id} ${keys}`).toBe(0); expect(r.far).toBeLessThan(HALF + 1); expect(r.v, id).toBeLessThan(500); } });
  it('driven sideways it gives a good round, in his car and in hers', () => { for (const id of ['zefiro', 'hers']) { const r = lap(id, { slide: true }); expect(r.done, id).toBe(true); expect(r.v, id).toBeGreaterThan(1200); expect(r.max).toBeGreaterThan(18); expect(r.max).toBeLessThan(75); } });
});

describe('what it is worth', () => {
  const go = (sc, n, o, from = 90) => { let s = from; for (let i = 0; i < n; i++) { s += (o.v ?? 12) / 60; const e = at(s), d = (o.d ?? 0) * HALF; const a = ((o.deg ?? 30) * Math.PI) / 180, sp = o.v ?? 12; sc.step(1 / 60, { x: e.x + e.uz * d, z: e.z - e.ux * d, v: sp * Math.cos(a), side: sp * Math.sin(a), bump: o.bump ?? 0, steer: o.wild ? (i % 2 ? 0.5 : -0.5) : 0.2, ...o.car }); } return sc; };
  it('angle alone is nothing, speed alone is nothing, and too much of an angle is a spin', () => { expect(angleWorth(4)).toBe(0); expect(angleWorth(30)).toBe(1); expect(angleWorth(80)).toBe(0); expect(speedWorth(3)).toBe(0); expect(go(createScore(), 120, { deg: 30, v: 3 }).end().v).toBe(0); expect(go(createScore(), 120, { deg: 3, v: 14 }).end().v).toBe(0); expect(go(createScore(), 120, { deg: 30, v: 13 }).end().v).toBeGreaterThan(80); });
  it('turning in one place, going backwards round or shaking the wheel is worth less or nothing', () => { const e = at(100), c = createScore(); for (let i = 0; i < 300; i++) c.step(1 / 60, { x: e.x + Math.sin(i / 20), z: e.z + Math.cos(i / 20), v: 10, side: 6, bump: 0, steer: 0.5 }); expect(c.end().v).toBeLessThan(60); const w = createScore(); let s = 150; for (let i = 0; i < 200; i++) { s -= 0.2; const q = at(s); w.step(1 / 60, { x: q.x, z: q.z, v: 11, side: 6, bump: 0, steer: 0.2 }); } expect(w.end().v).toBe(0); expect(go(createScore(), 200, { wild: true }).end().v).toBeLessThan(go(createScore(), 200, {}).end().v * 0.75); });
  it('touching the wall or leaving the track is never rewarded, and what was put away stays', () => { const c = go(createScore(), 240, {}); expect(c.chain).toBeGreaterThan(50); const v = c.end().v; go(c, 60, {}, 130); expect(c.chain).toBeGreaterThan(5); c.step(1 / 60, { x: at(135).x, z: at(135).z, v: 10, side: 5, bump: 3, steer: 0 }); expect(c.chain).toBe(0); expect(c.say).toBe('hit'); expect(c.put).toBe(v); expect(go(createScore(), 100, { bump: 2 }).end().v).toBe(0); expect(go(createScore(), 100, { d: 1.35 }).end().v).toBe(0); });
  it('what is open when the car is put back from beyond the asphalt is lost, and what was put away is not', () => { const c = go(createScore(), 240, {}), v = c.end().v; go(c, 60, {}, 130); expect(c.chain).toBeGreaterThan(5); c.drop(); expect([c.chain, c.mult, c.put]).toEqual([0, 1, v]); });
  it('the good line and a long chain are worth more, the golden corner double, and a short break does not end a chain', () => { const near1 = go(createScore(), 200, { d: 0.5 }).end().v, far = go(createScore(), 200, { d: -0.6 }).end().v; expect(near1).toBeGreaterThan(far * 1.2); const plain = go(createScore(), 60, {}).end().v, hot = go(createScore({ hot: 0 }), 60, {}).end().v; expect(hot).toBeGreaterThan(plain * 1.8); const l = createScore(); go(l, 150, {}, 90); go(l, 60, { deg: 2 }, 120); expect(l.put).toBe(0); expect(l.chain).toBeGreaterThan(0); go(l, 80, { deg: 2 }, 132); expect(l.put).toBeGreaterThan(0); });
  it('a lap counts only when all of it was driven forward', () => { const L = createLap(START.s); let n = 0; for (let s = START.s; s < START.s + LENGTH * 2 + 5; s += 2) if (L.step(at(s).x, at(s).z)) n++; expect(n).toBe(2); const B = createLap(START.s); for (let s = START.s; s > START.s - LENGTH * 2; s -= 2) if (B.step(at(s).x, at(s).z)) n++; expect(n).toBe(2); expect(wrongWay(B)).toBe(true); const J = createLap(START.s); for (let i = 0; i < 50; i++) if (J.step(at(START.s + (i % 2 ? 6 : -6)).x, at(START.s + (i % 2 ? 6 : -6)).z)) n++; expect(n).toBe(2); });
});

describe('the booths', () => {
  it('the heater can always be put right, is never right at the start, and the count that is given is enough', () => {
    for (let seed = 1; seed < 300; seed++) {
      const h = heater(seed), t = h.tiles.slice(); expect(warm(t), String(seed)).toBe(false); expect(warm(h.right)).toBe(true); let n = 0;
      for (const k of reached(h.right)) while (t[k] !== h.right[k]) { t[k] = turned(t[k]); expect(++n).toBeLessThan(60); } expect(warm(t)).toBe(true); expect(h.par).toBeGreaterThanOrEqual(7); expect(h.par).toBeLessThan(40); expect(heater(seed)).toEqual(h);
      // the hint: the first tile of the way that is not right yet. Whoever does only what it says is through in `par` turns
      const u = h.tiles.slice(); for (n = 0; !warm(u); n++) { expect(n).toBeLessThan(40); const k = h.path.find((i) => u[i] !== h.right[i]); expect(k, String(seed)).toBeDefined(); u[k] = turned(u[k]); } expect(n).toBeLessThanOrEqual(h.par);
    }
    expect(turned(turned(6, 3), 1)).toBe(6); expect(reached([0, 15, 15]).size).toBe(0);
  });
  it('the dance is three lines, each quicker, on wide beats; all of it right is a hundred and nothing is nothing', () => {
    for (let seed = 1; seed < 80; seed++) { const d = dance(seed); expect(d).toHaveLength(3); expect(d[0].beat).toBeGreaterThan(d[1].beat); expect(d[1].beat).toBeGreaterThan(d[2].beat); for (const l of d) { expect(l.steps).toHaveLength(12); expect(l.steps.every((s) => STEPS[s])).toBe(true); } expect(d[2].beat / 2).toBeLessThan(0.36); }
    expect([stepWorth(0.1, true), stepWorth(-0.3, true), stepWorth(0.5, true), stepWorth(0, false)]).toEqual([3, 2, 0, 0]); expect(danceScore(108)).toBe(100); expect(danceScore(0)).toBe(0);
  });
  it('the riddles are of places that are there, and never the same one twice in a round', () => {
    for (const s of SIGHTS) { expect(SITES[s.site], s.site).toBeTruthy(); expect(s.clue).toBeTruthy(); expect(s.help).toBeTruthy(); expect(s.clue).not.toContain(SITES[s.site].name); } for (let seed = 1; seed < 60; seed++) expect(new Set(sights(seed).map((s) => s.site)).size).toBe(3);
  });
  it('what is buried lies apart, where one may stand, and warmer is nearer', () => {
    for (let seed = 1; seed < 60; seed++) { const b = buried(seed, [100, 50], (x) => x > 95); expect(b).toHaveLength(3); for (const p of b) { expect(p[0]).toBeGreaterThan(95); expect(Math.hypot(p[0] - 100, p[1] - 50)).toBeLessThan(40); } } expect(buried(1, [0, 0], () => false)).toEqual([]); expect([30, 20, 10, 4, 1].map(warmth)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('what is kept of it', () => {
  it('bests are bests, given for once, and open what is worn', () => { const d = freshDrift(); let r = result(d, 'solo', 900); expect(r).toMatchObject({ best: true, first: true, opened: [] }); r = result(d, 'solo', 1600); expect(r).toMatchObject({ best: true, first: false }); expect(r.opened.map((s) => s.id)).toEqual(['stripe']); expect(result(d, 'solo', 1000).best).toBe(false); expect(d.best.solo).toBe(1600); expect(result(d, 'lap', 70).opened).toEqual([]); expect(result(d, 'lap', 75).best).toBe(false); expect(result(d, 'lap', 48).opened.map((s) => s.id)).toEqual(['night']); expect(has(d, 'gold')).toBe(false); expect(result(d, 'relay', 7000).opened.map((s) => s.id)).toEqual(['gold']); expect(STYLES[0].need).toBeNull(); });
  it('a broken or strange book is made whole and never throws', () => { for (const x of [null, 5, [], { best: 4, ghost: { t: 1 } }, { style: 'gold' }, { ghost: { t: 60, p: [1, 2, 'x'] } }]) { const d = cleanDrift(x); expect(d.style).toBe('plain'); expect(d.ghost).toBeNull(); expect(d.best).toEqual({}); } const g = { t: 60, p: Array.from({ length: 30 }, (_, i) => i) }; expect(cleanDrift({ ghost: g, best: { solo: 1500, nope: 1 }, style: 'stripe', other: 1 })).toMatchObject({ ghost: g, best: { solo: 1500 }, style: 'stripe', other: 1 }); });
});
