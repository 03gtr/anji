/**
 * The trail's own places: Yonan's workshop, eighty metres behind the garden; the lower orchard with its four gates; and what
 * lies under the workshop. All of them are invented, on open ground where nothing stands. They are put up while somebody is near.
 */
import { K, col } from '../world/batch.js';
import { local } from '../world/buildings.js';
import { hook } from '../story/kit.js';
import { CELLM, UNDER, cellAt, isOpen } from './logic.js';

const STONE = col('#b7a37c'), OLD = col('#97866a'), WOOD = col('#6d4a2e'), DARK = col('#46301f'), BRASS = col('#a8843f'), IRON = col('#3a3634'), WATER = col('#4f86a8'), ROCK = col('#8d7d67'), LEAF = col('#53633a'), WARM = col('#ffcf7a'), WHITE = col('#ece4d6');
/** Where they stand, in the world's metres. The front of the workshop (local +z) looks at the garden. */
export const WORKSHOP = { x: 600, z: 120, yaw: 0, r: 11, name: 'ورشة يونان' }, ORCHARD = { x: 880, z: -20, yaw: 0, r: 15, name: 'البستان التحتاني' };
export const GATE_AT = [[-9, 0], [-3, 0], [3, 0], [9, 0]], HATCH = [-2.4, -1.4], PANS = [-7, 8], BASIN = [4, 8];
/** Lanterns on iron hooks: where there are no street lamps, faces are seen by these. */
const LAMPS = { workshop: [[-1.9, 4.1], [5.6, 4.2], [-11.2, -2.6]], orchard: [[-4.6, 3], [4.8, 3]] };
const X = 9000, Z = 9000, H = 2.7;

/** A toothed wheel standing up, drawn round its own middle. */
export function wheel(b, f, { r = 0.9, y = 0, teeth = 12, c = BRASS, d = 0.09, spokes = 4, missing = -1 } = {}) {
  const n = 24;
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 6.2832; b.ball(f.x + Math.cos(a) * r, f.y + y + Math.sin(a) * r, f.z, 0.13 * r + 0.02, 0.13 * r + 0.02, d, c, K.metal, { seg: 5, lump: 0 }); }
  for (let i = 0; i < teeth; i++) if (i !== missing) { const a = (i / teeth) * 6.2832; b.ball(f.x + Math.cos(a) * r * 1.13, f.y + y + Math.sin(a) * r * 1.13, f.z, 0.07 * r + 0.015, 0.07 * r + 0.015, d * 0.8, c, K.metal, { seg: 4, lump: 0 }); }
  for (let i = 0; i < spokes * 2; i++) { const a = (i / (spokes * 2)) * 6.2832; for (let k = 1; k < 6; k++) b.ball(f.x + Math.cos(a) * r * (k / 6), f.y + y + Math.sin(a) * r * (k / 6), f.z, 0.085 * r + 0.01, 0.085 * r + 0.01, d * 0.5, c, K.metal, { seg: 4, lump: 0 }); }
}
const olive = (b, f, x, z, s, seed) => { b.tube(x, -0.4, 1.3 * s, z, 0.16 * s, 0.1 * s, 6, col('#5a4736'), K.bark, { lean: [0.15 * Math.sin(seed), 0.1] }); for (let i = 0; i < 4; i++) b.ball(x + Math.sin(seed + i * 1.7) * 0.6 * s, (1.6 + (i % 2) * 0.45) * s, z + Math.cos(seed + i * 1.7) * 0.6 * s, 0.85 * s, 0.6 * s, 0.85 * s, LEAF, K.leaf, { seg: 7, seed: seed + i }); };

export function createTrailPlaces(g) {
  const spot = (p, [x, z]) => local(p, x, z);
  let up = new Map();
  const glow = Object.fromEntries(Object.entries(LAMPS).map(([k, l]) => [k, l.map((p) => spot(k === 'orchard' ? ORCHARD : WORKSHOP, p))])), hang = (k) => { const l = glow[k].map((p) => hook(g, p, { on: true, s: 1.5 })); return () => l.forEach((x) => x.remove()); };
  const solid = (p, list) => list.map(([x, z, w, d, h]) => { const [wx, wz] = spot(p, [x, z]), s = { x: wx, z: wz, yaw: p.yaw, h: g.space.floor(wx, wz) + h, ...(d === undefined ? { r: w } : { w, d }) }; g.extra.add(s); return s; });
  const DRAW = {
    workshop: () => {
      const W = WORKSHOP, mended = g.trail?.has('ring');
      const walls = [[-4, 0, 0.4, 6.4, 2.6], [4, 0, 0.4, 6.4, 1.9], [0, -3.2, 8.4, 0.4, 2.8], [-2.7, 3.2, 3, 0.4, 2.2], [2.7, 3.2, 3, 0.4, 1.4]];
      const m = g.build((b, f) => {
        for (const [x, z, w, d, h] of walls) { b.box(f, x, z, w, d, -0.8, h, STONE, K.stone); for (let i = 0; i < 4; i++) b.box(f, x + (w > d ? (i - 1.5) * (w / 4.4) : 0), z + (d > w ? (i - 1.5) * (d / 4.4) : 0), w > d ? w / 7 : w, d > w ? d / 7 : d, h, h + 0.16 + ((i * 7) % 3) * 0.16, OLD, K.stone); }
        for (let i = 0; i < 4; i++) b.box(f, -2.9 + i * 0.95, -1, 0.14, 4.6, 2.62, 2.78, DARK, K.wood); b.box(f, -2.2, -1.9, 2.8, 2.3, 2.78, 2.84, WOOD, K.wood);
        b.box(f, 2.7, -2.4, 2, 0.75, 0.78, 0.86, WOOD, K.wood); for (const [x, z] of [[1.8, -2.7], [3.6, -2.7], [1.8, -2.1], [3.6, -2.1]]) b.box(f, x, z, 0.09, 0.09, -0.3, 0.78, DARK, K.wood);
        b.box(f, 2.3, -2.4, 0.4, 0.28, 0.86, 1.08, DARK, K.wood); b.box(f, 2.3, -2.4, 0.42, 0.05, 0.94, 0.98, BRASS, K.metal);
        b.box(f, -3.35, 1.6, 0.5, 0.5, 0.42, 0.47, WOOD, K.wood); b.box(f, -3.57, 1.6, 0.05, 0.5, 0.47, 1, WOOD, K.wood); for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) b.box(f, -3.35 + x, 1.6 + z, 0.05, 0.05, -0.3, 0.42, DARK, K.wood);
        b.box(f, 3.2, 1.9, 0.08, 2, 2.05, 2.13, IRON, K.metal); for (let i = 0; i < 5; i++) b.tube(3.2, 2.04 - (0.5 + ((i * 3) % 5) * 0.13), 2.04, 1.15 + i * 0.38, 0.035, 0.035, 8, BRASS, K.metal);
        b.box(f, HATCH[0], HATCH[1], 1.3, 1.1, -0.1, 0.05, DARK, K.wood); b.box(f, HATCH[0], HATCH[1], 1.36, 0.09, 0.05, 0.075, IRON, K.metal); b.box(f, HATCH[0] + 0.4, HATCH[1], 0.05, 0.2, 0.075, 0.12, BRASS, K.metal);
        if (mended) for (const x of [-3.2, 3.2]) b.ball(x, 2.3, 3.05, 0.09, 0.12, 0.09, WARM, K.bulb, { seg: 6, lump: 0 });
      }, { x: W.x, z: W.z, yaw: W.yaw });
      const [wx, wz] = spot(W, [0.4, -2.85]), big = g.build((b, f) => wheel(b, f, { r: 0.95, y: 1.15, missing: mended ? -1 : 4 }), { x: wx, z: wz, yaw: W.yaw });
      const s = solid(W, [...walls, [2.7, -2.4, 2.1, 0.85, 1], [-3.35, 1.6, 0.6, 0.6, 0.9]]);
      return { remove: () => { m.remove(); big.remove(); s.forEach((x) => g.extra.delete(x)); } };
    },
    orchard: () => {
      const O = ORCHARD, wet = g.trail?.picks()?.water;
      const m = g.build((b, f) => {
        for (const k of [-1, 1]) b.box(f, 0, -1.4 + k * 0.55, 26, 0.22, -0.7, 0.22, OLD, K.stone); b.box(f, 0, -1.4, 26, 0.9, -0.6, wet === undefined || wet === 'clock' ? -0.22 : 0.08, wet === undefined || wet === 'clock' ? ROCK : WATER, K.paint);
        for (const [x, z] of GATE_AT) { b.box(f, x - 0.55, z - 1.4, 0.16, 0.5, -0.4, 1.25, STONE, K.stone); b.box(f, x + 0.55, z - 1.4, 0.16, 0.5, -0.4, 1.25, STONE, K.stone); b.box(f, x, z - 1.4, 1.3, 0.2, 1.25, 1.42, DARK, K.wood); }
        [[-11, -6, 1.1], [-5, -7.5, 0.9], [2, -6.5, 1.2], [9, -7, 1], [-12, 5, 1], [11, 6, 1.15], [0, 12, 0.95], [8, 12.5, 1.05]].forEach(([x, z, s], i) => olive(b, f, x, z, s, i * 3));
        b.tube(BASIN[0], -0.5, 0.55, BASIN[1], 1.25, 1.2, 14, STONE, K.stone); b.tube(BASIN[0], 0.2, 0.42, BASIN[1], 1.05, 1.05, 14, WATER, K.paint, { cap: true });
      }, { x: O.x, z: O.z, yaw: O.yaw });
      const s = solid(O, [[0, -1.95, 26, 0.24, 0.3], ...GATE_AT.flatMap(([x, z]) => [[x - 0.55, z - 1.4, 0.2, 0.5, 1.3], [x + 0.55, z - 1.4, 0.2, 0.5, 1.3]]), [BASIN[0], BASIN[1], 1.3, undefined, 0.6], ...[[-11, -6], [-5, -7.5], [2, -6.5], [9, -7], [-12, 5], [11, 6], [0, 12], [8, 12.5]].map(([x, z]) => [x, z, 0.25, undefined, 2])]);
      return { remove: () => { m.remove(); s.forEach((x) => g.extra.delete(x)); } };
    },
  };

  // ── under the workshop: a space of its own ──
  const walls = [];
  for (let r = 0; r < UNDER.length; r++) for (let c = 0; c < UNDER[0].length; c++) if (!isOpen(c, r) && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([a, b]) => isOpen(c + a, r + b))) { const [x, z] = cellAt(c, r); walls.push({ x: X + x, z: Z + z, yaw: 0, w: CELLM, d: CELLM, h: 9 }); }
  const extra = new Set(); let parts = [], sea = null, turning = null, spin = 0, off = null;
  const under = {
    name: 'under', X, Z, floor: () => 0, height: () => 0, ceiling: H, lamps: [], extra,
    *solids() { yield* walls; yield* extra; },
    at: (c, r, dx = 0, dz = 0) => { const [x, z] = cellAt(c, r); return [X + x + dx, Z + z + dz]; },
    light(list) { const old = under.lamps; under.lamps = list.map(([x, z, k = 1, y = 1.9]) => { const o = old.find((p) => p[0] === x && p[1] === z && p[4] === y) ?? [x, z, 9, k, y]; o[3] = k; return o; }); }, // the engine fades a new lamp in, so one that only blinks has to stay the same one
    /** How high the water stands (metres), or null. */
    water(y) { if (y === null) { sea?.remove(); sea = null; return; } sea ??= g.build((b, f) => b.box(f, 0, 0, 40, 34, -0.02, 0, WATER, K.paint, { sides: 0 }), { x: X, z: Z, y, space: 'under' }); sea.mesh.position.y = y; },
    /** The wheel of the clock: metres a second at its rim. */
    turn(v) { spin = v; },
    prop: (n, [x, z], o = {}) => { const p = g.prop(n, { x, z, y: 0, space: 'under', ...o }); parts.push(p); return p; },
    build: (fn, [x, z], o = {}) => { const p = g.build(fn, { x, z, y: 0, space: 'under', ...o }); parts.push(p); return p; },
    open() {
      if (parts.length) return;
      under.build((b, f) => {
        for (let r = 0; r < UNDER.length; r++) for (let c = 0; c < UNDER[0].length; c++) {
          const [x, z] = cellAt(c, r), room = 'CS'.includes(UNDER[r][c]);
          if (isOpen(c, r)) { b.box(f, x, z, CELLM, CELLM, -0.2, 0, room ? OLD : ROCK, room ? K.paving : K.rock, { sides: 0 }); if (UNDER[r][c] !== 'S') { const h2 = H - 0.001, k = CELLM / 2; b.quad([x - k, h2, z - k], [x + k, h2, z - k], [x + k, h2, z + k], [x - k, h2, z + k], ROCK, K.rock); } if (!room && (c * 3 + r * 5) % 7 === 0) b.box(f, x, z, CELLM, 0.2, H - 0.28, H, DARK, K.wood); } else {
            for (const [a, q, s] of [[0, 1, 1], [0, -1, 2], [1, 0, 4], [-1, 0, 8]]) if (isOpen(c + a, r + q)) b.box(f, x, z, CELLM, CELLM, 0, H, STONE, K.stone, { sides: s, top: false });
          }
        }
        const [ex, ez] = cellAt(13, 11); for (const k of [-0.25, 0.25]) b.box(f, ex + k, ez + 0.9, 0.06, 0.06, 0, H, WOOD, K.wood); for (let i = 0; i < 8; i++) b.box(f, ex, ez + 0.9, 0.5, 0.05, 0.25 + i * 0.32, 0.3 + i * 0.32, WOOD, K.wood);
        // the clock's room: a dial with eight marks, the bell, the channel with its hand-wheel
        const [cx, cz] = cellAt(3, 1); b.box(f, cx, cz - 0.95, 5.4, 0.3, 0, 0.5, STONE, K.stone); b.box(f, cx, cz - 0.62, 5.2, 0.36, 0, 0.12, WATER, K.paint);
        for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; b.ball(cx + 3.1 + Math.cos(a) * 0.62, 1.5 + Math.sin(a) * 0.62, cz - 1.12, 0.07, 0.07, 0.04, BRASS, K.metal, { seg: 6, lump: 0 }); } b.box(f, cx + 3.1, cz - 1.17, 1.7, 0.06, 0.65, 2.35, DARK, K.wood); b.box(f, cx + 3.1, cz - 1.12, 0.05, 0.05, 1.5, 2.05, WHITE, K.paint);
        b.tube(cx - 3.2, 1.75, 2.25, cz - 0.3, 0.34, 0.16, 12, BRASS, K.metal, { cap: true }); b.box(f, cx - 3.2, cz - 0.3, 0.08, 0.08, 2.25, H, IRON, K.metal);
      }, [X, Z]);
      const [wx, wz] = under.at(3, 1, 0, -0.55); turning = under.build((b, f) => wheel(b, f, { r: 0.92, teeth: 14, spokes: 4 }), [wx, wz], { y: 1.32 });
      const [hx, hz] = under.at(5, 1, 0.3, -0.35); extra.add({ x: hx, z: hz, r: 0.35, h: 1 }); under.build((b, f) => { b.tube(0, 0, 0.9, 0, 0.09, 0.07, 8, IRON, K.metal); wheel(b, f, { r: 0.34, y: 1.05, teeth: 0, c: col('#a3413a'), d: 0.05, spokes: 2 }); }, [hx, hz]);
      { const [x, z] = under.at(3, 1, 0, -0.95); extra.add({ x, z, yaw: 0, w: 5.4, d: 0.5, h: 0.5 }); }
      off = g.each((dt) => { if (turning && spin) turning.mesh.rotation.z += dt * spin; });
      under.light([[...under.at(13, 10), 0.9]]);
    },
    close() { off?.(); off = null; spin = 0; parts.forEach((p) => p.remove()); parts = []; turning = null; under.water(null); extra.clear(); },
  };
  /** Down the ladder, and up again. `cast`: { id: [column, row, yaw] }. */
  const down = (cast) => { under.open(); g.setSpace(under); for (const [id, [c, r, yaw = 0]] of Object.entries(cast)) g.put(id, ...under.at(c, r), yaw); };
  const above = (cast = {}, p = WORKSHOP) => { g.setSpace(null); g.settle(p.x, p.z); for (const [id, [x, z, yaw = 0]] of Object.entries(cast)) g.put(id, ...spot(p, [x, z]), yaw); under.close(); };

  const both = (o, off) => ({ remove: () => { o.remove(); off(); } });
  const near = () => { if (g.dead) return; const [x, z] = g.indoors || !g.trail?.known() ? [1e6, 1e6] : g.pos(g.who); for (const [k, p] of [['workshop', WORKSHOP], ['orchard', ORCHARD]]) { const d = Math.hypot(p.x - x, p.z - z); if (d < 380 && !up.has(k)) up.set(k, both(DRAW[k](), hang(k))); else if (d > 460 && up.has(k)) (up.get(k).remove(), up.delete(k)); } };
  const redo = () => { for (const o of up.values()) o.remove(); up = new Map(); near(); };
  let t = 0; g.each((dt) => { if ((t += dt) > 0.7) (t = 0), near(); });
  /** The lanterns of the places that stand, near enough to light anybody. */
  const lamps = (x, z) => [...up.keys()].flatMap((k) => glow[k]).filter((p) => Math.hypot(p[0] - x, p[1] - z) < 32);
  return { lamps, under, down, above, near, redo, at: (name, lx = 0, lz = 0) => spot(name === 'orchard' ? ORCHARD : WORKSHOP, [lx, lz]) };
}
