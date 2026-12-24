import { describe, it, expect } from 'vitest';
import { CARS, createDrive, gripOf } from '../../src/game/winter/vehicles/drive.js';
import { BARS, COCKPIT, FLEET, INFO, RIMS, SEAMS, VEHICLES, bars, measure } from '../../src/game/winter/vehicles/fleet.js';
import { VOICES, engineLoop } from '../../src/game/winter/engine/sound.js';
import { pushOut, sight } from '../../src/game/winter/engine/collide.js';
import { createGovernor, guessTier } from '../../src/game/winter/engine/stage.js';
import { lesson, medalOf, spill, targets, TRIALS } from '../../src/game/winter/play/games.js';
import { near, RECIPES, stars } from '../../src/game/winter/play/kitchen.js';

const NONE = { gas: 0, brake: 0, steer: 0, hand: false };
const run = (d, s, input, env) => { d.on = true; for (let t = 0; t < s; t += 1 / 60) d.step(1 / 60, { ...NONE, ...input }, env); return d; };

describe('the cars', () => {
  for (const id of Object.keys(CARS)) {
    it(`${id} pulls away, stops, reverses, and stays still when left alone`, () => {
      const d = createDrive(id);
      run(d, 6, { gas: 1 });
      expect(d.v).toBeGreaterThan(15); expect(d.z).toBeGreaterThan(40); expect(Math.abs(d.x)).toBeLessThan(0.5); expect(d.gear).toBeGreaterThan(1);
      const at = d.z; let s = 0;
      while (d.v > 0.3 && s < 8) { run(d, 0.1, { brake: 1 }); s += 0.1; }
      expect(s).toBeLessThan(6); expect(d.z).toBeGreaterThan(at);
      run(d, 2, { brake: 1 }); expect(d.v).toBeLessThan(-0.5);
      const p = createDrive(id); run(p, 5, {}); expect(Math.hypot(p.x, p.z)).toBeLessThan(0.05);
    });
    it(`${id} never passes its top speed or becomes not-a-number`, () => { const d = createDrive(id); run(d, 60, { gas: 1 }); expect(d.v).toBeLessThanOrEqual(CARS[id].top + 1); run(d, 3, { gas: 1, steer: 1, hand: true }); for (const k of ['x', 'z', 'v', 'yaw', 'side', 'rpm', 'pitch', 'roll']) expect(Number.isFinite(d[k]), k).toBe(true); });
  }
  // REGRESSION: the brake at a standstill is reverse, and that outlived the engine: a parked or paused car was given the brake, so it drove
  // itself backwards at 8 m/s (about 150 m in 20 s). Paused, or left while still creeping back: every car, at any frame rate. Left once it
  // stood: the strong ones only (zefiro and gtr at 50 frames a second or fewer, lambo always).
  for (const fps of [120, 60, 50, 45, 30, 20]) {
    it(`a car held still stays where it stands, however it was stopped, at ${fps} frames a second`, () => {
      const go = (d, s, input) => { for (let i = 0; i < s * fps; i++) d.step(1 / fps, { ...NONE, ...input }); };
      for (const id of Object.keys(CARS)) {
        const stop = (d) => { while (d.v > 0) go(d, 1 / fps, { brake: 1 }); go(d, 0.25, { brake: 1 }); };
        for (const [how, end] of [['left once it stood', (d) => { stop(d); while (d.v !== 0) go(d, 1 / fps, {}); }], ['left while it crept back', (d) => { stop(d); while (Math.abs(d.v) > 0.5) go(d, 1 / fps, {}); }], ['caught in reverse', (d) => go(d, 8, { brake: 1 })]]) {
          const d = createDrive(id); d.on = true; go(d, 4, { gas: 1 }); end(d);
          d.on = false; go(d, 3, { park: 1 }); // she gets out; whatever it still rolled, it has stopped
          const [x, z] = [d.x, d.z]; go(d, 20, { park: 1 });
          expect(Math.hypot(d.x - x, d.z - z), `${id}, ${how}, parked`).toBeLessThan(0.02); expect(d.v, id).toBe(0);
        }
        const p = createDrive(id); p.on = true; go(p, 4, { gas: 1 }); let s = 0;
        while (p.v > 0 && s < 10) { go(p, 1 / fps, { park: 1 }); s += 1 / fps; } // paused at speed: it stops
        const z = p.z; go(p, 20, { park: 1 });
        expect(s, id).toBeLessThan(8); expect(Math.abs(p.z - z), `${id}, paused at the wheel`).toBeLessThan(0.02); expect(p.reverse, id).toBe(false);
        go(p, 2, { brake: 1 }); expect(p.v, `${id} still reverses for whoever asks it to`).toBeLessThan(-0.5);
      }
    });
  }
  it('put down somewhere, or with the engine off, a car has forgotten it was in reverse', () => {
    for (const id of Object.keys(CARS)) {
      const d = run(createDrive(id), 2, { brake: 1 }); expect(d.reverse, id).toBe(true); d.place(5, 5, 1); expect(d.reverse, id).toBe(false);
      run(d, 2, { brake: 1 }); d.on = false; for (let i = 0; i < 600; i++) d.step(1 / 30, { ...NONE, brake: 1 }); expect(d.v, id).toBe(0); expect(d.reverse, id).toBe(false);
    }
  });
  it('turn the way the wheel is turned', () => { const l = run(createDrive('zefiro'), 2, { gas: 0.6 }); run(l, 1, { gas: 0.4, steer: 1 }); expect(l.yaw).toBeGreaterThan(0.2); const r = run(createDrive('zefiro'), 2, { gas: 0.6 }); run(r, 1, { gas: 0.4, steer: -1 }); expect(r.yaw).toBeLessThan(-0.2); });
  it('his is quicker than hers', () => expect(run(createDrive('zefiro'), 4, { gas: 1 }).v).toBeGreaterThan(run(createDrive('hers'), 4, { gas: 1 }).v + 4));
  it('snow and rain lengthen the braking', () => {
    const stop = (grip) => { const d = run(createDrive('hers'), 5, { gas: 1 }, { grip: 1 }); d.v = 20; const z = d.z; let t = 0; while (d.v > 0.3 && t < 20) { run(d, 0.05, { brake: 1 }, { grip }); t += 0.05; } return d.z - z; };
    const dry = stop(gripOf()), wet = stop(gripOf({ wet: 1 })), white = stop(gripOf({ snow: 1 }));
    expect(wet).toBeGreaterThan(dry * 1.05); expect(white).toBeGreaterThan(wet);
    expect(gripOf({ road: false })).toBeLessThan(gripOf());
  });
  it('drive the same at any frame rate', () => { const a = createDrive('zefiro'), b = createDrive('zefiro'); a.on = b.on = true; for (let i = 0; i < 300; i++) a.step(1 / 60, { ...NONE, gas: 0.8, steer: 0.2 }); for (let i = 0; i < 125; i++) b.step(1 / 25, { ...NONE, gas: 0.8, steer: 0.2 }); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(4); });
});
describe('the collection', () => {
  it('is the six cars that were asked for, and every one is complete', async () => {
    expect(FLEET).toHaveLength(6);
    for (const word of [/كامارو/, /GT-R/, /لامبو/, /RAV4/, /هايلوكس/, /ناڤارا/]) expect(FLEET.filter((id) => word.test(INFO[id].type))).toHaveLength(1);
    for (const id of VEHICLES) {
      const I = INFO[id], mod = await import(`../../src/game/winter/assets/car-${id}.js`), parts = mod.default.meta.map((m) => m.name);
      expect(VOICES[CARS[id].voice]).toBeTruthy(); expect(COCKPIT[id].w).toBeGreaterThan(1); expect(RIMS[I.rim]).toBeTruthy(); expect(SEAMS[I.seam]).toBeTruthy(); expect(I.paint.length).toBeGreaterThanOrEqual(5);
      for (const p of ['paint', 'door', 'pane', 'glass', 'trim', 'head', 'tail', 'ind', 'inside', 'steer', 'tyre', 'rim']) expect(parts, `${id} ${p}`).toContain(p);
      // what is seen and what is driven are the same size
      expect(Math.abs(mod.SPEC.wf - mod.SPEC.wr - CARS[id].wheelbase), id).toBeLessThan(0.05); expect(Math.abs(mod.SPEC.width / 2 - CARS[id].half[0]), id).toBeLessThan(0.05); expect(Math.abs((mod.SPEC.front - mod.SPEC.rear) / 2 - CARS[id].half[1]), id).toBeLessThan(0.06);
    }
  });
  it('no two of them drive alike', () => {
    const M = FLEET.map((id) => Object.values(measure(id)));
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) expect(M[a].filter((v, i) => Math.abs(v - M[b][i]) / v > 0.04).length, `${FLEET[a]} / ${FLEET[b]}`).toBeGreaterThanOrEqual(3);
  });
  it('each has its character: the wedge and the GT-R on the road, the pickups off it, the V8 lets its tail go', () => {
    const m = Object.fromEntries(FLEET.map((id) => [id, measure(id)]));
    expect(Math.min(m.lambo.to60, m.gtr.to60)).toBeLessThan(m.zefiro.to60); expect(m.zefiro.to60).toBeLessThan(m.rav4.to60); expect(m.rav4.to60).toBeLessThan(m.hilux.to60);
    expect(m.lambo.hold).toBeGreaterThan(m.rav4.hold); expect(m.gtr.hold).toBeGreaterThan(m.zefiro.hold);
    expect(FLEET.toSorted((a, b) => m[b].trail - m[a].trail).slice(0, 2).sort()).toEqual(['hilux', 'navara']); expect(m.lambo.trail).toBeLessThan(m.zefiro.trail);
    const slide = (id) => { const d = run(createDrive(id), 1.2, { gas: 1 }); let most = 0; for (let i = 0; i < 90; i++) { run(d, 1 / 60, { gas: 1, steer: 1 }); most = Math.max(most, Math.abs(d.side)); } return most; };
    expect(slide('zefiro')).toBeGreaterThan(slide('gtr') * 1.3);
  });
  it('the bars compare them fairly: 0 to 1, and somebody is best at each', () => { for (const k of Object.keys(BARS)) { const l = FLEET.map((id) => bars(id)[k]); expect(Math.max(...l)).toBeCloseTo(1); expect(Math.min(...l)).toBeGreaterThan(0.2); } });
  it('on show in the garage the engine answers and the car stays put', () => { const d = createDrive('zefiro'); d.on = true; for (let i = 0; i < 90; i++) d.rest(1 / 60, { gas: 1, steer: 1 }); expect(d.rpm).toBeGreaterThan(4500); expect(d.steer).toBeGreaterThan(0.3); expect([d.x, d.z, d.v]).toEqual([0, 0, 0]); d.on = false; for (let i = 0; i < 240; i++) d.rest(1 / 60); expect(d.rpm).toBeLessThan(60); });
  it('every engine has a voice of its own that loops without a click', () => {
    const seen = new Set();
    for (const id of VEHICLES) { const { data, base } = engineLoop(CARS[id].voice); expect(base).toBeGreaterThan(500); expect(data.every(Number.isFinite)).toBe(true); expect(Math.abs(data[0] - data.at(-1))).toBeLessThan(0.25); seen.add(data.slice(0, 400).join()); }
    expect(seen.size).toBe(VEHICLES.length);
  });
});
describe('what is solid', () => {
  const wall = { x: 0, z: 0, yaw: 0.6, w: 6, d: 0.3, h: 2 };
  it('nobody ends up inside a wall, from any side', () => { for (let a = 0; a < 6.28; a += 0.3) for (const r of [0, 0.2, 0.4]) { const p = { x: Math.cos(a) * r, z: Math.sin(a) * r }; pushOut(p, 0.3, 0, [wall]); expect(pushOut({ ...p }, 0.29, 0, [wall])).toBe(null); } });
  it('low things are stepped over', () => expect(pushOut({ x: 0, z: 0 }, 0.3, 2, [wall])).toBe(null));
  it('a wall hides, an open street does not', () => { const w = { ...wall, yaw: 0 }; expect(sight(0, 1, -5, 0, 1, 5, [w])).toBeLessThan(1); expect(sight(9, 1, -5, 9, 1, 5, [w])).toBe(1); });
});
describe('the quality it chooses', () => {
  it('is light on weak devices and never guesses high on a phone', () => {
    expect(guessTier({ gpu: 'Google SwiftShader' })).toBe('low'); expect(guessTier({ memory: 2 })).toBe('low');
    expect(guessTier({ coarse: true, memory: 4 })).toBe('low'); expect(guessTier({ coarse: true, memory: 8, gpu: 'Adreno' })).toBe('balanced');
    expect(guessTier({ gpu: 'Intel UHD Graphics' })).toBe('balanced'); expect(guessTier({ gpu: 'NVIDIA GeForce RTX 3060', cores: 12 })).toBe('high');
  });
  it('gives up resolution when it is slow, and ignores a single hitch', () => { const g = createGovernor(); const out = []; for (let i = 0; i < 90; i++) out.push(g.push(1 / 20)); expect(out).toContain('down'); const k = createGovernor(), q = []; for (let i = 0; i < 60; i++) q.push(k.push(i === 20 ? 0.9 : 1 / 60)); expect(q).not.toContain('down'); });
  it('does not swing up for ever', () => { const g = createGovernor(); let ups = 0; for (let i = 0; i < 45 * 200; i++) if (g.push(1 / 60) === 'up') ups++; expect(ups).toBeLessThanOrEqual(3); });
});
describe('the things to play again', () => {
  it('medals get harder with the difficulty and are in order', () => { for (const l of ['easy', 'normal', 'hard']) { const [g, s, b] = targets(2000, l); expect(g).toBeLessThan(s); expect(s).toBeLessThan(b); expect([medalOf(g, [g, s, b]), medalOf(s, [g, s, b]), medalOf(b, [g, s, b]), medalOf(b + 1, [g, s, b])]).toEqual([3, 2, 1, 0]); } expect(targets(2000, 'hard')[0]).toBeLessThan(targets(2000, 'easy')[0]); });
  it('every trial has a road long enough, and a gold no car needs its top speed for', () => { for (const t of TRIALS) { const p = t.path(); let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); expect(len, t.id).toBeGreaterThan(900); expect(len / targets(len)[0]).toBeLessThan(CARS.hers.top * 0.6); } });
  it('gentle driving spills nothing', () => { expect(spill(2, 1)).toBe(0); expect(spill(9, 1)).toBeGreaterThan(spill(5, 1)); });
  it('a lesson is as long as asked and never repeats a trick twice running', () => { for (let n = 2; n < 9; n++) { const l = lesson(n); expect(l).toHaveLength(n); l.slice(1).forEach((k, i) => expect(k).not.toBe(l[i])); } });
  it('the kitchen rewards the mark, forgives a little, and every recipe can be made', () => { expect(near(0.6, 0.6)).toBe(1); expect(near(0.62, 0.6)).toBe(1); expect(near(0.75, 0.6)).toBeLessThan(1); expect(near(1, 0.3)).toBe(0); expect([stars(1), stars(0.7), stars(0.1)]).toEqual([3, 2, 1]); for (const r of RECIPES) for (const s of r.steps) if (s.k === 'pick') expect(s.want.some((w) => s.other.includes(w)), r.id).toBe(false); });
});
