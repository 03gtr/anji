/**
 * «حلبة ديل الثعلب»: a closed track on the open ground behind the garden. Invented; no road leads through it and no house is
 * near. Its line, its corners and its edge, as numbers: pure, so that a test can drive it on a table.
 */
export const TRACK = { x: 662, z: 306, r: 100, name: 'حلبة ديل الثعلب' }, HALF = 6, WALL = 8.4;
const P = [[-46, 60], [-15, 62], [18, 61], [48, 54], [66, 34], [63, 9], [44, -3], [23, 4], [5, 18], [-16, 21], [-34, 9], [-31, -13], [-10, -23], [16, -25], [42, -26], [60, -42], [51, -64], [24, -68], [-6, -58], [-34, -50], [-59, -52], [-72, -34], [-68, -8], [-60, 14], [-69, 38], [-64, 54]];
/** A closed curve through the points, cut into pieces of about a metre and a half. */
export const LINE = (() => {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]], len = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.ceil(len / 1.5);
    // centripetal: no loops and no overshoot where points stand close
    const t = [0]; for (const [p, q] of [[a, b], [b, c], [c, d]]) t.push(t.at(-1) + Math.hypot(q[0] - p[0], q[1] - p[1]) ** 0.5);
    for (let k = 0; k < m; k++) {
      const u = t[1] + ((t[2] - t[1]) * k) / m, mix = (p, q, t0, t1) => p.map((v, j) => (v * (t1 - u) + q[j] * (u - t0)) / (t1 - t0));
      const A1 = mix(a, b, t[0], t[1]), A2 = mix(b, c, t[1], t[2]), A3 = mix(c, d, t[2], t[3]); out.push(mix(mix(A1, A2, t[0], t[2]), mix(A2, A3, t[1], t[3]), t[1], t[2]));
    }
  }
  let s = 0; return out.map(([x, z], i) => { const [nx, nz] = out[(i + 1) % out.length], l = Math.hypot(nx - x, nz - z), e = { x: TRACK.x + x, z: TRACK.z + z, s, l, ux: (nx - x) / l, uz: (nz - z) / l }; s += l; return e; });
})();
export const LENGTH = LINE.at(-1).s + LINE.at(-1).l;
/** Metres along the line of a point given in the track's own metres. */
const sOf = (x, z) => near(TRACK.x + x, TRACK.z + z).s;
const CELL = 12, grid = new Map(), key = (i, j) => i * 4096 + j;
LINE.forEach((e, n) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const k = key(Math.floor(e.x / CELL) + i, Math.floor(e.z / CELL) + j); (grid.get(k) ?? grid.set(k, []).get(k)).push(n); } });
/** The nearest point of the line: { s, d: metres to its left (+) or right (−), ux, uz, x, z } or null when it is far off. */
export function near(x, z, wide = false) {
  let best = null, bd = 1e9;
  for (const n of wide ? LINE.keys() : grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) { const e = LINE[n], t = Math.max(0, Math.min(e.l, (x - e.x) * e.ux + (z - e.z) * e.uz)), px = e.x + e.ux * t, pz = e.z + e.uz * t, d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) (bd = d), (best = { s: e.s + t, x: px, z: pz, ux: e.ux, uz: e.uz }); }
  if (best) best.d = (x - best.x) * best.uz - (z - best.z) * best.ux; return best;
}
export const at = (s) => { const v = ((s % LENGTH) + LENGTH) % LENGTH; let a = 0, b = LINE.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (LINE[m].s <= v) a = m; else b = m - 1; } const e = LINE[a], t = v - e.s; return { x: e.x + e.ux * t, z: e.z + e.uz * t, ux: e.ux, uz: e.uz, yaw: Math.atan2(e.ux, e.uz), s: v }; };
/** Forward along the line from a to b, −half…half of a lap. */
export const ahead = (a, b) => { const v = (((b - a) % LENGTH) + LENGTH) % LENGTH; return v > LENGTH / 2 ? v - LENGTH : v; };
/** Where cars start, on the straight; where one comes in and out; and the round yard before it, to learn in, where nothing counts. */
export const START = { s: sOf(-22, 62) }, GATE = { s: sOf(-41, 60.6), w: 10 }, PAD = { x: TRACK.x - 42, z: TRACK.z + 78.5, r: 10.5 };
/** The corners that count. `side`: where the best line is (−1 right edge … 1 left edge). */
export const ZONES = [
  { id: 'wide', name: 'لفّة الجوز', from: sOf(38, 57.5), to: sOf(52, 1), side: 0.5 }, { id: 'ess', name: 'ديل الثعلب', from: sOf(40, -3), to: sOf(-10, 21), side: 0 },
  { id: 'tight', name: 'خشم الدجاجة', from: sOf(-22, 18), to: sOf(-16, -21.5), side: 0.4 }, { id: 'round', name: 'دوّار الوردة', from: sOf(38, -25.6), to: sOf(14, -65.5), side: 0.5 }, { id: 'lamps', name: 'لفّة الفوانيس', from: sOf(-48, -50.5), to: sOf(-70, -14), side: 0.4 },
];
export const zoneAt = (s) => ZONES.findIndex((q) => (q.from < q.to ? s >= q.from && s <= q.to : s >= q.from || s <= q.to));
export const on = (x, z) => { if (Math.hypot(x - PAD.x, z - PAD.z) < PAD.r) return true; const e = near(x, z); return Boolean(e) && Math.abs(e.d) < WALL; };
/** The tyres along the edge: smooth, one long wall and not many boxes, so a car slides along it and never hangs on a corner. */
export function wall(p, r, { gate = true } = {}) {
  const e = near(p.x, p.z); if (!e) return null; const a = Math.abs(e.d), side = Math.sign(e.d) || 1;
  if (gate && side === GATE_SIDE && Math.abs(ahead(GATE.s, e.s)) < GATE.w / 2 + 1) return null;
  const inside = a < WALL + 0.45, lim = inside ? WALL - r : WALL + 0.9 + r; if (inside ? a <= lim : a >= lim) return null;
  const k = (lim - a) * side, nx = e.uz, nz = -e.ux; p.x += nx * k; p.z += nz * k; const w = Math.sign(k); return { x: nx * w, z: nz * w };
}
/** The way in is on the outside of the straight. */
export const GATE_SIDE = -1;
