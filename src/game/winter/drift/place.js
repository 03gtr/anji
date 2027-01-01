/**
 * The track as something to look at: asphalt, kerbs, a wall of tyres, lamps, a gate, a small stand, and boards that say which
 * corner comes. One mesh, put up while somebody is near. What moves on it (smoke, the marks of tyres, the ghost) is below.
 */
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry } from 'three';
import { Batch, K, col } from '../world/batch.js';
import { glowMaterial } from '../world/surface.js';
import { height, slope } from '../world/terrain.js';
import { CARS } from '../vehicles/drive.js';
import { ahead, at, GATE, GATE_SIDE, HALF, LENGTH, LINE, PAD, START, WALL, ZONES, zoneAt } from './track.js';

export const LAID = 0.1;
const ASPHALT = col('#4a4a4d'), YARD = col('#58585c'), WHITE = col('#ece8dc'), RED = col('#b8423a'), DARK = col('#26262a'), IRON = col('#3a3a40'), WOOD = col('#7a5535'), WARM = col('#ffd58a'), CONE = col('#e8772e'), GREEN = col('#4f7a4a'), BOARD = col('#f3d9a4');
/** A point beside the line: `d` metres to its left. */
export const beside = (s, d) => { const e = at(s); return [e.x + e.uz * d, e.z - e.ux * d, e.yaw]; };
const inGate = (s, side, more = 0) => side === GATE_SIDE && Math.abs(ahead(GATE.s, s)) < GATE.w / 2 + more;
/** Lamps stand outside the wall, closer together where it turns. */
export const LAMPS = (() => { const l = []; for (let s = 12; s < LENGTH - 8; s += zoneAt(s) >= 0 ? 30 : 44) { const side = l.length % 2 ? 1 : -1; if (!inGate(s, side, 3)) l.push([...beside(s, side * (WALL + 1.9)), side]); } return l; })();
export const STAND = (() => { const [x, z, yaw] = beside(START.s + 26, GATE_SIDE * (WALL + 6)); return { x, z, yaw: yaw + (GATE_SIDE < 0 ? Math.PI / 2 : -Math.PI / 2) }; })();

/** Asphalt of the roads' own kind, told that it is a narrow one (no middle line) and all of it under the wheels (so no snow stays on it): world/surface.js. */
const SWEPT = 1.05, NARROW = 3.4;
function draw(b) {
  const n = LINE.length, H = (x, z, y) => height(x, z) + y;
  const strip = (d0, d1, up, colour) => {
    let was = null; const cols = Math.max(1, Math.round(Math.abs(d1 - d0) / 3));
    for (let i = 0; i <= n; i++) { const e = LINE[i % n], s = i === n ? LENGTH : e.s;
      const p = LINE[(i + n - 1) % n], nx = (e.uz + p.uz) / 2, nz = -(e.ux + p.ux) / 2, row = [];
      for (let k = 0; k <= cols; k++) { const d = d0 + ((d1 - d0) * k) / cols, x = e.x + nx * d, z = e.z + nz * d, g = slope(x, z); row.push(b.vert(x, H(x, z, up), z, g[0], g[1], g[2], SWEPT, s, colour, K.road, NARROW)); }
      if (was) for (let k = 0; k < cols; k++) b.i.push(was[k], row[k + 1], row[k], was[k], was[k + 1], row[k + 1]); was = row; }
  };
  strip(WALL + 0.8, -WALL - 0.8, LAID, ASPHALT);
  for (const d of [HALF + 0.1, -HALF + 0.1]) strip(d, d - 0.2, LAID + 0.02, WHITE);
  // kerbs, red and white, where a corner counts
  for (const z of ZONES) for (let s = z.from; s < z.to - 1.6; s += 1.6) for (const d of [HALF + 0.75, -HALF - 0.75]) { const [x, y, yaw] = beside(s + 0.8, d); b.box({ x, y: H(x, y, LAID), z: y, s: Math.sin(yaw), c: Math.cos(yaw) }, 0, 0, 0.7, 1.6, -0.05, 0.05, Math.round((s - z.from) / 1.6) % 2 ? RED : WHITE, K.road, { sides: 0, r: NARROW }); }
  // the start: a chequered band
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const [x, z, yaw] = beside(START.s + 6 + j, HALF - 0.5 - i); b.box({ x, y: H(x, z, LAID), z, s: Math.sin(yaw), c: Math.cos(yaw) }, 0, 0, 1, 1, 0, 0.022, (i + j) % 2 ? WHITE : DARK, K.road, { sides: 0, r: NARROW }); }
  // tyres: low stacks, one after the other, with a white one now and then
  for (const side of [1, -1]) for (let s = 0, i = 0; s < LENGTH; s += 1.45, i++) { if (inGate(s, side)) continue; const [x, z, yaw] = beside(s, side * (WALL + 0.45)), y = H(x, z, LAID), c = i % 6 === 0 ? WHITE : i % 6 === 3 ? RED : DARK; b.box({ x, y, z, s: Math.sin(yaw), c: Math.cos(yaw) }, 0, 0, 0.72, 1.34, -0.3, 0.56, DARK, K.cloth, { topColour: c, topKind: K.paint }); b.box({ x, y, z, s: Math.sin(yaw), c: Math.cos(yaw) }, 0, 0, 0.76, 1.2, 0.2, 0.34, c, K.paint, { top: false }); }
  // the yard, and four cones to go round
  { const rings = 5, m = 28; let was = null; for (let r = 0; r <= rings; r++) { const row = []; for (let i = 0; i <= m; i++) { const a = (i / m) * 6.2832, q = (r / rings) * (PAD.r + 0.7), x = PAD.x + Math.cos(a) * q, z = PAD.z + Math.sin(a) * q, g = slope(x, z); row.push(b.vert(x, H(x, z, LAID - 0.015), z, g[0], g[1], g[2], SWEPT, z, YARD, K.road, NARROW)); } if (was) for (let i = 0; i < m; i++) b.i.push(was[i], row[i + 1], row[i], was[i], was[i + 1], row[i + 1]); was = row; } }
  const cone = (x, z) => { const y = H(x, z, LAID); b.tube(x, y, y + 0.55, z, 0.17, 0.03, 7, CONE, K.paint); b.tube(x, y + 0.22, y + 0.33, z, 0.115, 0.09, 7, WHITE, K.paint); };
  for (let i = 0; i < 6; i++) { const a = 0.5 + (i / 6) * 6.2832; cone(PAD.x + Math.cos(a) * 4.4, PAD.z + Math.sin(a) * 4.4); } for (const q of ZONES) for (const d of [WALL + 1.6, -WALL - 1.6]) { const [x, z] = beside(q.from - 2, d); cone(x, z); }
  // lamps: tall, outside the wall, leaning over it
  for (const [x, z, yaw, side] of LAMPS) { const y = height(x, z), F = { x, y, z, s: Math.sin(yaw), c: Math.cos(yaw) }; b.box(F, 0, 0, 0.12, 0.12, -0.3, 5.2, IRON, K.metal); b.box(F, -side * 0.7, 0, 1.5, 0.08, 5.1, 5.2, IRON, K.metal); b.box(F, -side * 1.35, 0, 0.5, 0.26, 4.96, 5.1, WARM, K.lamp, { r: 0.2 }); }
  // a string of bulbs over the start, the board, the stand
  { const [ax, az, yaw] = beside(START.s + 6.5, WALL + 1.6), [bx, bz] = beside(START.s + 6.5, -WALL - 1.6); for (const [x, z] of [[ax, az], [bx, bz]]) b.box({ x, y: height(x, z), z, s: Math.sin(yaw), c: Math.cos(yaw) }, 0, 0, 0.18, 0.18, -0.3, 5.6, WOOD, K.wood); const y = Math.max(height(ax, az), height(bx, bz)); for (let i = 1; i < 16; i++) { const k = i / 16; b.ball(ax + (bx - ax) * k, y + 5.4 - Math.sin(k * Math.PI) * 0.6, az + (bz - az) * k, 0.1, 0.13, 0.1, [WARM, RED, GREEN, WHITE][i % 4], K.bulb, { seg: 6, lump: 0, r: 0.1 }); } }
  { const S = STAND, F = { x: S.x, y: height(S.x, S.z), z: S.z, s: Math.sin(S.yaw), c: Math.cos(S.yaw) }; for (let i = 0; i < 3; i++) { b.box(F, 0, -1.2 - i * 1.1, 9, 1.05, -0.4, 0.5 + i * 0.42, WOOD, K.wood); b.box(F, 0, -1.2 - i * 1.1 + 0.3, 9, 0.35, 0.5 + i * 0.42, 0.62 + i * 0.42, i % 2 ? RED : BOARD, K.paint); } for (const x of [-4.6, 4.6]) b.box(F, x, -4.6, 0.14, 0.14, -0.3, 3.6, WOOD, K.wood); b.box(F, 0, -4.6, 9.4, 0.08, 2.7, 3.6, BOARD, K.cloth); for (let i = 0; i < 9; i++) b.box(F, -4 + i, -4.55, 0.5, 0.1, 2.9, 3.4, [RED, GREEN, WHITE][i % 3], K.cloth); }
  // an arrow board before each corner: how many bars, how sharp
  ZONES.forEach((q, i) => { const e = at(q.from), e2 = at(q.from + 22), turn = Math.sign(Math.atan2(Math.sin(e2.yaw - e.yaw), Math.cos(e2.yaw - e.yaw))), [x, z, yaw] = beside(q.from + 9, -turn * (WALL + 1.7)), F = { x, y: height(x, z), z, s: Math.sin(yaw + Math.PI), c: Math.cos(yaw + Math.PI) }; b.box(F, 0, 0, 0.12, 0.12, -0.3, 1.2, IRON, K.metal); b.box(F, 0, 0, 2, 0.08, 1.1, 1.9, DARK, K.paint); for (let k = 0; k <= Math.min(3, i); k++) b.box(F, -0.7 + k * 0.45, 0.05, 0.2, 0.03, 1.22, 1.78, BOARD, K.paint); });
}
export const SOLID = [...LAMPS.map(([x, z]) => ({ x, z, r: 0.2, h: 99 })), { x: STAND.x - Math.sin(STAND.yaw) * 2.3, z: STAND.z - Math.cos(STAND.yaw) * 2.3, yaw: STAND.yaw, w: 9, d: 3.4, h: 99 }];

export function createPlace(g) {
  const b = new Batch(); draw(b); const geo = b.geometry(), m = new Mesh(geo, g.cells.material); m.receiveShadow = g.stage.spec.shadows; m.name = 'track'; g.scene.add(m);
  // light under the lamps after dark. The track has its own generator: it does not go out with the village
  const q = new Batch(), glow = glowMaterial(); glow.uniforms.uPower = { value: 1 }; glow.side = DoubleSide; for (const [x, z, yaw, side] of LAMPS) for (const [r, up, k] of [[9.5, LAID + 0.06, 3.4], [1.5, 4.93, 1.35]]) { const cx = x - Math.cos(yaw) * side * k, cz = z + Math.sin(yaw) * side * k, P = (a, c) => [cx + a * r, up > 1 ? height(x, z) + up : height(cx + a * r, cz + c * r) + up, cz + c * r]; q.quad(P(-1, 1), P(1, 1), P(1, -1), P(-1, -1), WARM, 0, 0, [0, 0, 1, 1]); }
  const pools = new Mesh(q.geometry(), glow); pools.renderOrder = 3; g.scene.add(pools); SOLID.forEach((s) => g.extra.add(s));
  return { mesh: m, size: b.size, remove() { for (const o of [m, pools]) { o.removeFromParent(); o.geometry.dispose(); } glow.dispose(); SOLID.forEach((s) => g.extra.delete(s)); } };
}

const PUFFS = { low: 14, balanced: 30, high: 48 }, MARKS = { low: 120, balanced: 260, high: 420 };
/** One soft round cloud. */
function cloud() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new CanvasTexture(c); }
/** Smoke and the marks of tyres behind a car that slides. */
export function createSmoke(g, { colour = '#e8edf2' } = {}) {
  const n = PUFFS[g.tier] ?? 30, geo = new PlaneGeometry(2.6, 2.6), map = cloud(), mat = new MeshBasicMaterial({ color: new Color(colour), map, transparent: true, opacity: 0.3, depthWrite: false }), im = new InstancedMesh(geo, mat, n), o = new Object3D(), p = Array.from({ length: n }, () => ({ t: 9, x: 0, y: 0, z: 0, r: 0 })); im.frustumCulled = false; im.renderOrder = 4; g.scene.add(im);
  const q = MARKS[g.tier] ?? 260, pos = new Float32Array(q * 4 * 3), idx = new Uint16Array(q * 6); for (let i = 0; i < q; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); const mg = new BufferGeometry(), attr = new BufferAttribute(pos, 3); mg.setAttribute('position', attr); mg.setIndex(new BufferAttribute(idx, 1)); const mm = new MeshBasicMaterial({ color: '#17171a', transparent: true, opacity: 0.34, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), marks = new Mesh(mg, mm); marks.frustumCulled = false; marks.renderOrder = 1; g.scene.add(marks);
  let next = 0, at2 = 0, gap = 0, last = null;
  return {
    tint(c) { mat.color.set(c); },
    step(dt, car, spec, amount) {
      const s = Math.sin(car.yaw), c = Math.cos(car.yaw), W = spec.half[0] * 0.82, B = spec.half[1] * 0.62, w = [1, -1].map((k) => [car.x + c * W * k - s * B, car.z - s * W * k - c * B]);
      if (amount > 0.12) { gap -= dt; if (gap <= 0) { gap = 0.045; for (const [x, z] of w) { const a = p[next++ % n]; Object.assign(a, { t: 0, x, y: car.y + 0.18, z, r: 0.22 + amount * 0.3 }); } }
        if (last) for (let k = 0; k < 2; k++) { const [x, z] = w[k], [a, d] = last[k]; if (Math.hypot(x - a, z - d) < 0.28) continue; const l = Math.hypot(x - a, z - d), nx = ((z - d) / l) * 0.1, nz = (-(x - a) / l) * 0.1, i = (at2++ % q) * 12, y0 = height(a, d) + LAID + 0.03, y1 = height(x, z) + LAID + 0.03; if (l < 4) { pos.set([a + nx, y0, d + nz, a - nx, y0, d - nz, x - nx, y1, z - nz, x + nx, y1, z + nz], i); attr.needsUpdate = true; } last[k] = [x, z]; } else last = w; } else last = null;
      for (let i = 0; i < n; i++) { const a = p[i]; a.t += dt; const k = a.t / 1.15, on = k < 1; o.position.set(a.x, a.y + a.r * (1 + k * 3.2) + k * 0.5, a.z); o.quaternion.copy(g.stage.camera.quaternion); o.scale.setScalar(on ? a.r * (1 + k * 3.2) * Math.min(1, (1 - k) * 2.4) : 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true;
    },
    dispose() { for (const x of [im, marks]) x.removeFromParent(); im.dispose(); geo.dispose(); map.dispose(); mat.dispose(); mg.dispose(); mm.dispose(); },
  };
}
/** What is worn: a light under the car. `worn` is one of keep.js' styles. */
export function glowUnder(car, worn) {
  if (!worn?.c) return null; const [hw, hl] = CARS[car.from].half, g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-hw - 0.28, 0.05, -hl - 0.2, hw + 0.28, 0.05, -hl - 0.2, hw + 0.28, 0.05, hl + 0.2, -hw - 0.28, 0.05, hl + 0.2]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const mat = new MeshBasicMaterial({ color: worn.c, transparent: true, opacity: 0.42, depthWrite: false, side: 2 }), m = new Mesh(g, mat); m.renderOrder = 2; car.root.add(m); return { remove() { m.removeFromParent(); g.dispose(); mat.dispose(); } };
}
/** The fastest lap, driving again: only a shape made of ice. */
export function createGhost(g, from) {
  const [hw, hl] = CARS[from].half, b = new Batch(), F = { x: 0, y: 0, z: 0, s: 0, c: 1, yaw: 0 }, c = col('#bfe3ff'); b.box(F, 0, 0, hw * 2, hl * 2, 0.35, 0.85, c, K.paint); b.box(F, 0, -hl * 0.12, hw * 1.6, hl * 1.05, 0.85, 1.32, c, K.paint); const geo = b.geometry(), mat = new MeshBasicMaterial({ color: '#a9d6ff', transparent: true, opacity: 0.3, depthWrite: false }), m = new Mesh(geo, mat); m.renderOrder = 3; m.visible = false; g.scene.add(m);
  return { show(x, z, yaw) { m.visible = true; m.position.set(x, height(x, z) + LAID, z); m.rotation.y = yaw; }, hide() { m.visible = false; }, remove() { m.removeFromParent(); geo.dispose(); mat.dispose(); } };
}
