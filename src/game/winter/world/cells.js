/**
 * The village, a square at a time. Only the squares near the player exist: they are built a few milliseconds at a time as
 * the car or the walker approaches, and given back (geometry and all) when left behind.
 */
import { BufferAttribute, BufferGeometry, CanvasTexture, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { Batch, K, col } from './batch.js';
import { roadEdge, segments } from './map.js';
import { CELL, cellKey, makePlan } from './plan.js';
import { STEP, height, slope } from './terrain.js';
import { density } from './places.js';
import { house, pole, rock, site, tree, local, frame } from './buildings.js';
import { glowMaterial, surfaceMaterial } from './surface.js';

const ROAD = { asphalt: col('#4b4a49'), old: col('#57534e'), dirt: col('#8b7a60'), path: col('#8f8069'), walk: col('#a39b8d'), curb: col('#bdb6a8') };
const LIFT = { 3: 0.1, 2: 0.085, 1: 0.07, 0: 0.05, '-1': 0.035 };
const BULBS = ['#ffcf7a', '#ff6a5a', '#7ab8ff', '#8ee08a', '#ffcf7a'].map(col);

export function createCells(scene, { tier = 'balanced', shadows = true } = {}) {
  const plan = makePlan();
  const group = new Group();
  group.name = 'village';
  scene.add(group);
  const mat = surfaceMaterial(tier);
  const glowM = glowMaterial();
  const wireM = new LineBasicMaterial({ color: '#23211f', transparent: true, opacity: 0.55 });
  const live = new Map();
  const queue = [];
  let radius = { low: 1, balanced: 2, high: 3 }[tier];
  let decorated = false;
  // the roads of each square, found once
  const roadsIn = new Map();
  segments.forEach((s, n) => {
    const seen = new Set();
    const steps = Math.ceil(s.len / 20);
    for (let i = 0; i <= steps; i++) { const t = (i / steps) * s.len; const k = cellKey(Math.floor((s.ax + s.ux * t) / CELL), Math.floor((s.az + s.uz * t) / CELL)); if (!seen.has(k)) (seen.add(k), roadsIn.has(k) || roadsIn.set(k, []), roadsIn.get(k).push(n)); }
  });

  function ribbon(b, s, ci, cj) {
    const k = s.r.k, half = s.r.half, lift = LIFT[k];
    const colour = k >= 2 ? ROAD.asphalt : k === 1 ? ROAD.old : k === 0 ? ROAD.dirt : ROAD.path;
    const kind = k >= 1 ? K.road : k === 0 ? K.dirt : K.paving;
    const steps = Math.max(1, Math.ceil(s.len / 4));
    const pts = s.r.p, i0 = s.i;
    // mitred ends: the direction at a bend is the average of the two pieces
    const dirAt = (i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)]; const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; };
    const d0 = dirAt(i0), d1 = dirAt(i0 + 1);
    const town = density((s.ax + s.bx) / 2, (s.az + s.bz) / 2) > 0.12 && k >= 1;
    const cols = half > 3.5 ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1];
    let prev = null, prevW = null;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = s.ax + (s.bx - s.ax) * t, z = s.az + (s.bz - s.az) * t;
      const mid = i === 0 ? d0 : i === steps ? d1 : [s.ux, s.uz];
      const m = i === 0 || i === steps ? 1 / Math.max(0.6, mid[0] * s.ux + mid[1] * s.uz) : 1;
      const nx = -mid[1] * m, nz = mid[0] * m;
      const inside = Math.floor(x / CELL) === ci && Math.floor(z / CELL) === cj;
      const row = cols.map((q) => { const px = x + nx * q * half, pz = z + nz * q * half; const g = slope(px, pz); return b.vert(px, height(px, pz) + lift - (Math.abs(q) === 1 ? 0.05 : 0), pz, g[0], g[1], g[2], q * half, s.len * t + s.i * 37, colour, kind, half); });
      const edge = [-1, 1].map((q) => { const px = x + nx * q * (half + 0.35), pz = z + nz * q * (half + 0.35); return [px, height(px, pz) - 0.3, pz]; });
      let walk = null;
      if (town) walk = [1, -1].map((side) => {
        const at = (o, y) => { const px = x + nx * side * (half + o), pz = z + nz * side * (half + o); return [px, height(px, pz) + y, pz]; };
        const ok = roadEdge(x + nx * side * (half + 0.7), z + nz * side * (half + 0.7), { not: s.r }) > 0.35;
        return { ok, a: at(-0.04, 0.02), b: at(-0.02, 0.2), c: at(0.18, 0.2), d: at(1.45, 0.19), e: at(1.5, -0.25) };
      });
      if (prev && (inside || prev.inside)) {
        for (let q = 0; q < cols.length - 1; q++) { const [a, c, d, e] = [prev.row[q], prev.row[q + 1], row[q + 1], row[q]]; b.i.push(a, c, d, a, d, e); }
        for (const e of [0, cols.length - 1]) { const o = e ? 1 : -1, P = prev.edge[e ? 1 : 0], Q2 = edge[e ? 1 : 0]; const a = b.vert(P[0], P[1], P[2], 0, 1, 0, o * half, 0, colour, kind, half), c = b.vert(Q2[0], Q2[1], Q2[2], 0, 1, 0, o * half, 0, colour, kind, half); if (e) b.i.push(prev.row[e], a, c, prev.row[e], c, row[e]); else b.i.push(a, prev.row[e], row[e], a, row[e], c); }
        if (walk && prevW) [0, 1].forEach((n) => {
          const A = prevW[n], B2 = walk[n];
          if (!A.ok || !B2.ok) return;
          const Q = (p, q, r, t2, c, kd) => (n === 0 ? b.quad(q, p, t2, r, c, kd) : b.quad(p, q, r, t2, c, kd));
          Q(A.a, B2.a, B2.b, A.b, ROAD.curb, K.curb); Q(A.b, B2.b, B2.c, A.c, ROAD.curb, K.curb); Q(A.c, B2.c, B2.d, A.d, ROAD.walk, K.paving); Q(A.d, B2.d, B2.e, A.e, ROAD.curb, K.curb);
        });
      }
      prev = { row, inside, edge }; prevW = walk;
    }
  }

  const signTexture = (text, bg) => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    const g = c.getContext('2d');
    if (g) { g.fillStyle = bg; g.fillRect(0, 0, 512, 96); g.strokeStyle = 'rgba(255,240,210,.55)'; g.lineWidth = 4; g.strokeRect(6, 6, 500, 84); g.fillStyle = '#fbf1dc'; g.font = '700 58px "Baloo Bhaijaan 2", Tahoma, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(text, 256, 52); }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  };

  function build(ci, cj) {
    const key = cellKey(ci, cj);
    const c = plan.cells.get(key);
    const out = new Group();
    const solids = [], glow = [], signs = [];
    // ground
    const g = new Batch();
    const N = CELL / STEP, st = STEP;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = ci * CELL + i * st, z = cj * CELL + j * st; const n = slope(x, z); g.vert(x, height(x, z) - 0.16 * Math.max(0, Math.min(1, 1.4 - roadEdge(x, z) / 5)), z, n[0], n[1], n[2], x, z, [1, 1, 1], K.ground, Math.min(1, density(x, z) * 1.6)); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; g.i.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    const gm = new Mesh(g.geometry(), mat);
    gm.receiveShadow = shadows;
    out.add(gm);
    // streets
    const r = new Batch();
    for (const n of roadsIn.get(key) ?? []) ribbon(r, segments[n], ci, cj);
    if (r.size) { const m = new Mesh(r.geometry(), mat); m.receiveShadow = shadows; out.add(m); }
    // what stands on them
    const b = new Batch();
    if (c) {
      for (const h of c.houses) house(b, h, solids, glow);
      for (const t of c.trees) tree(b, t, solids);
      for (const p of c.poles) pole(b, p, solids, glow);
      for (const k of c.rocks) rock(b, k, solids);
      for (const s of c.sites) site(b, s, solids, glow, signs);
    }
    // cables from post to post and, for the feast, strings of bulbs across the street
    const wires = [];
    const L = new Batch();
    if (c) {
      const ps = c.poles;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i], q = ps.slice(i + 1).find((o) => Math.hypot(o.x - p.x, o.z - p.z) < 52 && Math.abs(Math.sin(o.yaw - p.yaw)) < 0.5);
        const H = p.main ? 6.3 : 5.1;
        if (q) for (const dy of [0, 0.35]) for (let k = 0; k < 8; k++) { const f = (t) => { const y = p.y + (q.y - p.y) * t + H - dy - Math.sin(t * Math.PI) * 0.9; return [p.x + (q.x - p.x) * t, y, p.z + (q.z - p.z) * t]; }; wires.push(...f(k / 8), ...f((k + 1) / 8)); }
        const fr = frame(p, p.y), span = p.main ? 11.5 : 8;
        for (let k = 0; k <= 12; k++) { const t = k / 12; const [x, z] = local(fr, 0, t * span); const y = p.y + 5 - Math.sin(t * Math.PI) * 0.8; L.ball(x, y, z, 0.07, 0.09, 0.07, BULBS[(k + i) % 5], K.bulb, { seg: 5, lump: 0, r: ((k * 7 + i * 3) % 10) / 10 }); if (k) { const [x0, z0] = local(fr, 0, ((k - 1) / 12) * span); L.wire = L.wire ?? []; L.wire.push(x0, p.y + 5.08 - Math.sin(((k - 1) / 12) * Math.PI) * 0.8, z0, x, y + 0.08, z); } }
      }
    }
    if (b.size) { const m = new Mesh(b.geometry(), mat); m.castShadow = shadows; m.receiveShadow = shadows; out.add(m); }
    const lines = (arr) => { const lg = new BufferGeometry(); lg.setAttribute('position', new BufferAttribute(new Float32Array(arr), 3)); return new LineSegments(lg, wireM); };
    if (wires.length) out.add(lines(wires));
    const deco = new Group();
    if (L.size) { deco.add(new Mesh(L.geometry(), mat)); deco.add(lines(L.wire)); }
    deco.visible = decorated;
    out.add(deco);
    if (glow.length) {
      const q = new Batch();
      for (const [x, z, rad] of glow) {
        const y = (px, pz) => height(px, pz) + 0.16;
        q.quad([x - rad, y(x - rad, z + rad), z + rad], [x + rad, y(x + rad, z + rad), z + rad], [x + rad, y(x + rad, z - rad), z - rad], [x - rad, y(x - rad, z - rad), z - rad], [1, 1, 1], 0, 0, [0, 0, 1, 1]);
      }
      const m = new Mesh(q.geometry(), glowM);
      m.renderOrder = 3;
      out.add(m);
    }
    const owned = [];
    for (const s of signs) {
      const m = new Mesh(new PlaneGeometry(s.w, s.h), new MeshBasicMaterial({ map: signTexture(s.text, s.bg), toneMapped: true }));
      const [x, z] = local(s.f, s.x, s.z);
      m.position.set(x, s.f.y + s.y, z);
      m.rotation.y = s.f.yaw;
      m.material.color.setScalar(0.62);
      owned.push(m);
      out.add(m);
    }
    out.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
    group.add(out);
    live.set(key, { out, solids, deco, glow, owned, ci, cj });
  }
  function drop(key) {
    const c = live.get(key);
    live.delete(key);
    c.out.removeFromParent();
    c.out.traverse((o) => o.geometry?.dispose());
    for (const m of c.owned) (m.material.map.dispose(), m.material.dispose());
  }

  const api = {
    plan, group, live, material: mat,
    get radius() { return radius; },
    set radius(v) { radius = v; },
    /** Brings the squares round a point; at most `budget` ms of building per call (Infinity: all of them now). */
    update(x, z, budget = 5) {
      const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
      for (const [k, c] of live) if (Math.max(Math.abs(c.ci - ci), Math.abs(c.cj - cj)) > radius + 1) drop(k);
      queue.length = 0;
      for (let i = -radius; i <= radius; i++) for (let j = -radius; j <= radius; j++) { const k = cellKey(ci + i, cj + j); if (!live.has(k)) queue.push([(ci + i + 0.5) * CELL - x, (cj + j + 0.5) * CELL - z, ci + i, cj + j]); }
      if (!queue.length) return true;
      queue.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
      const t0 = performance.now();
      while (queue.length) { const [, , i, j] = queue.shift(); build(i, j); if (performance.now() - t0 > budget) break; }
      return !queue.length;
    },
    /** Everything solid near a point. */
    *solids(x, z) {
      const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
      const fx = x / CELL - ci, fz = z / CELL - cj;
      for (const [i, j] of [[0, 0], [fx < 0.15 ? -1 : fx > 0.85 ? 1 : 0, 0], [0, fz < 0.15 ? -1 : fz > 0.85 ? 1 : 0], [fx < 0.15 ? -1 : fx > 0.85 ? 1 : 0, fz < 0.15 ? -1 : fz > 0.85 ? 1 : 0]].filter((v, n, a) => a.findIndex((w) => w[0] === v[0] && w[1] === v[1]) === n)) { const c = live.get(cellKey(ci + i, cj + j)); if (c) yield* c.solids; }
    },
    /** The lamps nearest a point (for the few real lights). */
    lampsNear(x, z, n) {
      const out = [];
      for (const c of live.values()) if (Math.abs((c.ci + 0.5) * CELL - x) < CELL * 1.2 && Math.abs((c.cj + 0.5) * CELL - z) < CELL * 1.2) for (const l of c.glow) { const d = (l[0] - x) ** 2 + (l[1] - z) ** 2; if (d < 1600) out.push([d, l]); }
      return out.sort((a, b) => a[0] - b[0]).slice(0, n).map((e) => e[1]);
    },
    decorate(on) { decorated = on; for (const c of live.values()) c.deco.visible = on; },
    dispose() { for (const k of [...live.keys()]) drop(k); group.removeFromParent(); mat.dispose(); glowM.dispose(); wireM.dispose(); },
  };
  return api;
}
