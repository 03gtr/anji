/**
 * Where the houses, walls, trees and lamps of the villages stand. The map gives real streets but almost no buildings, so
 * the plots are laid out along the streets by rule: the same numbers every time, never on a road, never on each other.
 * Pure (no three.js): the same plan serves the drawing, the collisions and the tests.
 */
import { BOUNDS, roadAt, roadEdge, segments } from './map.js';
import { height, mountain } from './terrain.js';
import { SITES, density } from './places.js';

export const CELL = 160;
export const cellKey = (i, j) => `${i},${j}`;
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const seeded = rnd;

/** Do two turned rectangles (x, z, yaw, w, d) overlap, with `gap` metres between them? */
export function overlap(a, b, gap = 0) {
  const dx = b.x - a.x, dz = b.z - a.z;
  if (dx * dx + dz * dz > ((Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2 + gap) ** 2) return false;
  for (const yaw of [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2]) {
    const ux = Math.cos(yaw), uz = -Math.sin(yaw);
    const half = (r) => Math.abs(Math.cos(r.yaw) * ux - Math.sin(r.yaw) * uz) * (r.w / 2) + Math.abs(Math.sin(r.yaw) * ux + Math.cos(r.yaw) * uz) * (r.d / 2);
    if (Math.abs(dx * ux + dz * uz) > half(a) + half(b) + gap) return false;
  }
  return true;
}

/** Ground that was cleared for something to stand on: the track, the lighthouse, the inventor's yard, the festival. */
export const CLEARED = [[662, 306, 100], [676, 204, 15], [622, 180, 14], [728, 192, 17]];
export function makePlan() {
  const cells = new Map();
  const cell = (x, z) => { const k = cellKey(Math.floor(x / CELL), Math.floor(z / CELL)); if (!cells.has(k)) cells.set(k, { houses: [], trees: [], poles: [], sites: [], rocks: [] }); return cells.get(k); };
  const placed = new Map();
  const G = 30;
  const near = (x, z) => { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...(placed.get(cellKey(Math.floor(x / G) + i, Math.floor(z / G) + j)) ?? [])); return out; };
  const put = (h) => { const k = cellKey(Math.floor(h.x / G), Math.floor(h.z / G)); if (!placed.has(k)) placed.set(k, []); placed.get(k).push(h); };
  const siteList = Object.values(SITES);
  for (const s of siteList) cell(s.x, s.z).sites.push(s);
  const clearOfSites = (x, z, r) => siteList.every((s) => Math.hypot(s.x - x, s.z - z) > s.r + r);
  const clearOfRoads = (h, gap) => {
    const c = Math.cos(h.yaw), s = Math.sin(h.yaw);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const lx = (a * h.w) / 2, lz = (b * h.d) / 2;
      if (roadEdge(h.x + lx * c + lz * s, h.z - lx * s + lz * c) < gap) return false;
    }
    return true;
  };

  let id = 0;
  segments.forEach((s, n) => {
    if (s.r.k < 0) return;
    const r = rnd(n * 7919 + 13);
    const inTown = density(s.ax, s.az) > 0 || density(s.bx, s.bz) > 0;
    // ── houses along the street ──
    if (inTown && s.r.k <= 2) {
      for (const side of [1, -1]) {
        let t = 3 + r() * 4;
        while (t < s.len - 3) {
          const w = 10 + r() * 6.5, d = 9.5 + r() * 5;
          const mx = s.ax + s.ux * (t + w / 2), mz = s.az + s.uz * (t + w / 2);
          const den = density(mx, mz);
          if (r() < 0.32 + den * 0.95) {
            const back = s.r.half + 1.5 + (r() < 0.45 ? 3.6 + r() * 2.5 : 0.4) + d / 2;
            const nx = -s.uz * side, nz = s.ux * side;
            const h = { x: mx + nx * back, z: mz + nz * back, yaw: Math.atan2(-nx, -nz), w: w - 0.6, d, id: id++, yard: back - d / 2 - s.r.half - 1.5, floors: r() < 0.36 + den * 0.15 ? 2 : 1, style: r(), seed: Math.floor(r() * 1e9), main: s.r.k >= 2 };
            if (mountain(h.x, h.z) < 0.03 && clearOfSites(h.x, h.z, 9) && clearOfRoads(h, 0.9) && !near(h.x, h.z).some((o) => overlap(h, o, 0.5))) {
              h.y = Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a, b]) => height(h.x + ((a * w) / 2) * Math.cos(h.yaw) + ((b * d) / 2) * Math.sin(h.yaw), h.z - ((a * w) / 2) * Math.sin(h.yaw) + ((b * d) / 2) * Math.cos(h.yaw)))) + 0.12;
              put(h);
              cell(h.x, h.z).houses.push(h);
            }
          }
          t += w + 0.4 + (den < 0.4 ? r() * 16 : r() * 2.2);
        }
      }
    }
    // ── lamp posts in the villages, on one side ──
    if (inTown && s.r.k >= 1) {
      for (let t = 12 + (n % 3) * 6; t < s.len - 4; t += s.r.k >= 2 ? 34 : 46) {
        const side = n % 2 ? 1 : -1, o = s.r.half + 0.75;
        const x = s.ax + s.ux * t - s.uz * side * o, z = s.az + s.uz * t + s.ux * side * o;
        if (density(x, z) > 0.05 && roadEdge(x, z) > 0.4 && clearOfSites(x, z, -6)) cell(x, z).poles.push({ x, z, y: height(x, z), yaw: Math.atan2(s.uz * side, -s.ux * side), main: s.r.k >= 2 });
      }
    }
    // ── trees along the open road ──
    if (!inTown && s.r.k >= 2) {
      for (let t = r() * 30; t < s.len; t += 16 + r() * 34) {
        const side = r() < 0.5 ? 1 : -1, o = s.r.half + 4 + r() * 9;
        const x = s.ax + s.ux * t - s.uz * side * o, z = s.az + s.uz * t + s.ux * side * o;
        if (roadEdge(x, z) > 2.5 && clearOfSites(x, z, 2)) cell(x, z).trees.push({ x, z, y: height(x, z), kind: r() < 0.55 ? 'cypress' : 'olive', s: 0.8 + r() * 0.6, seed: Math.floor(r() * 99) });
      }
    }
  });
  // ── trees in yards and groves, rocks on the mountain ──
  for (let i = Math.floor((BOUNDS.x0 - 200) / CELL); i <= Math.floor((BOUNDS.x1 + 200) / CELL); i++)
    for (let j = Math.floor((BOUNDS.z0 - 500) / CELL); j <= Math.floor((BOUNDS.z1 + 200) / CELL); j++) {
      const r = rnd(i * 92821 + j * 68917 + 5);
      const cx = (i + 0.5) * CELL, cz = (j + 0.5) * CELL;
      const m = mountain(cx, cz), den = density(cx, cz);
      const count = Math.round(den > 0.1 ? 10 : m > 0.05 ? 7 : r() < 0.3 ? 16 : 3);
      const grove = den < 0.1 && m < 0.05 && count > 10;
      for (let k = 0; k < count; k++) {
        const x = grove ? cx + ((k % 4) - 1.5) * 13 + r() * 3 : i * CELL + r() * CELL, z = grove ? cz + (Math.floor(k / 4) - 1.5) * 13 + r() * 3 : j * CELL + r() * CELL;
        if (roadEdge(x, z) < 2.2 || !clearOfSites(x, z, 2)) continue;
        if (near(x, z).some((o) => overlap(o, { x, z, yaw: 0, w: 2.4, d: 2.4 }, 0.3))) continue;
        cell(x, z).trees.push({ x, z, y: height(x, z), kind: grove ? 'olive' : m > 0.05 ? (r() < 0.5 ? 'oak' : 'bush') : ['olive', 'pine', 'cypress', 'fig', 'bare'][Math.floor(r() * 5)], s: (0.75 + r() * 0.6) * (m > 0.05 ? 0.8 : 1), seed: Math.floor(r() * 99) });
      }
      if (m > 0.02) for (let k = 0; k < 9; k++) { const x = i * CELL + r() * CELL, z = j * CELL + r() * CELL; if (roadEdge(x, z) > 2 && clearOfSites(x, z, 3)) cell(x, z).rocks.push({ x, z, y: height(x, z), s: 0.7 + r() ** 3 * 5.5, seed: Math.floor(r() * 99) }); }
    }
  // cleared by hand after everything grew, so that nothing else in the villages moved by it
  for (const c of cells.values()) for (const k of ['trees', 'rocks']) if (c[k].length) c[k] = c[k].filter((o) => !CLEARED.some(([x, z, d]) => Math.hypot(o.x - x, o.z - z) < d));
  return { cells, near, houses: [...cells.values()].flatMap((c) => c.houses) };
}
void roadAt;
