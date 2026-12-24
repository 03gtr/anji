/**
 * The road map (assets/map.js, © OpenStreetMap contributors, ODbL) as something to drive on: polylines in metres, a grid
 * for "what road am I on", and a graph for routes. x runs east, z runs south. Pure: no DOM, no three.js.
 */
import { PLACES, PUBLIC_SPOTS, ROADS } from '../assets/map.js';

/** Half width in metres by road class: 3 main road, 2 through road, 1 street, 0 lane, -1 footpath. */
export const HALF = { 3: 4.6, 2: 3.9, 1: 3, 0: 2.3, '-1': 1.1 };
export { PLACES, PUBLIC_SPOTS };

export const roads = ROADS.map(([k, ...d], id) => {
  const p = [];
  let x = 0, z = 0;
  for (let i = 0; i < d.length; i += 2) (x += d[i]), (z += d[i + 1]), p.push([x / 10, z / 10]);
  return { id, k, half: HALF[k], p };
});

export const BOUNDS = roads.reduce((b, r) => { for (const [x, z] of r.p) (b.x0 = Math.min(b.x0, x)), (b.x1 = Math.max(b.x1, x)), (b.z0 = Math.min(b.z0, z)), (b.z1 = Math.max(b.z1, z)); return b; }, { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });

// ── segments in a grid ──
const G = 40;
const grid = new Map();
const gk = (i, j) => i * 4096 + j;
export const segments = [];
for (const r of roads)
  for (let i = 0; i < r.p.length - 1; i++) {
    const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.05) continue;
    const s = { r, i, ax, az, bx, bz, len, ux: (bx - ax) / len, uz: (bz - az) / len };
    const n = segments.push(s) - 1;
    const pad = 14;
    for (let gi = Math.floor((Math.min(ax, bx) - pad) / G); gi <= Math.floor((Math.max(ax, bx) + pad) / G); gi++)
      for (let gj = Math.floor((Math.min(az, bz) - pad) / G); gj <= Math.floor((Math.max(az, bz) + pad) / G); gj++) {
        // only the squares the segment really passes near
        const cx = (gi + 0.5) * G, cz = (gj + 0.5) * G;
        const t = Math.max(0, Math.min(len, (cx - ax) * s.ux + (cz - az) * s.uz));
        if (Math.hypot(ax + s.ux * t - cx, az + s.uz * t - cz) > G * 0.7072 + pad) continue;
        const k = gk(gi, gj);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(n);
      }
  }

/** The nearest road within ~14 m of a point: { d: distance to its middle, s: segment, t: metres along it } or null. */
export function roadAt(x, z, { minClass = -9, not = null } = {}) {
  let best = null;
  for (const n of grid.get(gk(Math.floor(x / G), Math.floor(z / G))) ?? []) {
    const s = segments[n];
    if (s.r.k < minClass || s.r === not) continue;
    const t = Math.max(0, Math.min(s.len, (x - s.ax) * s.ux + (z - s.az) * s.uz));
    const d = Math.hypot(s.ax + s.ux * t - x, s.az + s.uz * t - z);
    if (!best || d - s.r.half < best.d - best.s.r.half) best = { d, s, t };
  }
  return best;
}
/** Metres to the edge of the nearest road (negative: on it); large when none is near. */
export const roadEdge = (x, z, opt) => { const r = roadAt(x, z, opt); return r ? r.d - r.s.r.half : 99; };

/** The nearest drivable road point anywhere (a wider, slower search). */
export function nearestRoad(x, z, minClass = 0) {
  let best = null;
  for (const s of segments) {
    if (s.r.k < minClass) continue;
    const t = Math.max(0, Math.min(s.len, (x - s.ax) * s.ux + (z - s.az) * s.uz));
    const px = s.ax + s.ux * t, pz = s.az + s.uz * t, d = Math.hypot(px - x, pz - z);
    if (!best || d < best.d) best = { d, x: px, z: pz, s, heading: Math.atan2(s.ux, s.uz) };
  }
  return best;
}

// ── the graph ──
const key = (p) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
const nodes = new Map();
const COST = { 3: 0.7, 2: 0.8, 1: 1, 0: 1.35 };
const node = (p) => { const k = key(p); if (!nodes.has(k)) nodes.set(k, { k, x: p[0], z: p[1], to: [] }); return nodes.get(k); };
for (const s of segments) {
  if (s.r.k < 0) continue;
  const a = node([s.ax, s.az]), b = node([s.bx, s.bz]);
  // quicker on wider roads: routes prefer them
  const cost = s.len * COST[s.r.k];
  a.to.push({ n: b, c: cost }); b.to.push({ n: a, c: cost });
}
/** The largest connected network: everything that must be reachable is checked against it. */
export const network = (() => {
  let best = new Set();
  const seen = new Set();
  for (const n of nodes.values()) {
    if (seen.has(n)) continue;
    const set = new Set([n]), q = [n];
    while (q.length) for (const e of q.pop().to) if (!set.has(e.n)) (set.add(e.n), q.push(e.n));
    for (const m of set) seen.add(m);
    if (set.size > best.size) best = set;
  }
  return best;
})();
/** Where a point meets the drivable network: the nearest spot along a street, not merely its nearest corner. */
const joins = segments.filter((s) => s.r.k >= 0 && network.has(node([s.ax, s.az])));
function join(x, z) {
  let best = null;
  for (const s of joins) {
    const t = Math.max(0, Math.min(s.len, (x - s.ax) * s.ux + (z - s.az) * s.uz));
    const px = s.ax + s.ux * t, pz = s.az + s.uz * t, d = (px - x) ** 2 + (pz - z) ** 2;
    if (!best || d < best.d) best = { d, x: px, z: pz, t, s };
  }
  return best && { ...best, ends: [[node([best.s.ax, best.s.az]), best.t * COST[best.s.r.k]], [node([best.s.bx, best.s.bz]), (best.s.len - best.t) * COST[best.s.r.k]]] };
}

/** The nearest spot on a street that is joined to all the others, and the way that street runs there. */
export const nearestStreet = (x, z) => { const j = join(x, z); return j && { x: j.x, z: j.z, ux: j.s.ux, uz: j.s.uz }; };

/** A drivable way from one point to another along the roads: a list of [x, z] (A*). */
export function route(x0, z0, x1, z1) {
  const A = join(x0, z0), B = join(x1, z1);
  if (!A || !B) return [];
  if (A.s === B.s) return Math.hypot(A.x - B.x, A.z - B.z) < 0.05 ? [[B.x, B.z]] : [[A.x, A.z], [B.x, B.z]];
  const b = { x: B.x, z: B.z, to: [] }, last = new Map(B.ends);
  const g = new Map(), from = new Map(), done = new Set(), heap = [];
  const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const c = 2 * i + 1; if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (c + 1 < heap.length && heap[c + 1][0] < heap[m][0]) m = c + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const far = (n) => Math.hypot(n.x - b.x, n.z - b.z) * 0.7;
  for (const [n, c] of A.ends) if (c < (g.get(n) ?? Infinity)) (g.set(n, c), push([c + far(n), n]));
  while (heap.length) {
    const [, n] = pop();
    if (n === b) break;
    if (done.has(n)) continue;
    done.add(n);
    for (const e of last.has(n) ? [...n.to, { n: b, c: last.get(n) }] : n.to) {
      const c = g.get(n) + e.c;
      if (c < (g.get(e.n) ?? Infinity)) (g.set(e.n, c), from.set(e.n, n), push([c + far(e.n), e.n]));
    }
  }
  if (!from.has(b)) return [];
  const out = [];
  for (let n = b; n; n = from.get(n)) out.push([n.x, n.z]);
  out.push([A.x, A.z]);
  return out.reverse().filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.05);
}
export const pathLength = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
