/** Draws the plan: houses of limestone and plaster, and the places that matter. Each also says what is solid. */
import { K, col } from './batch.js';
import { seeded } from './plan.js';
import { height } from './terrain.js';

export const frame = (s, y = 0) => ({ x: s.x, y, z: s.z, s: Math.sin(s.yaw), c: Math.cos(s.yaw), yaw: s.yaw });
/** A point given in a place's own frame (local +z is its front) → [x, z]. */
export const local = (f, lx, lz) => { const s = f.s ?? Math.sin(f.yaw), c = f.c ?? Math.cos(f.yaw); return [f.x + lx * c + lz * s, f.z - lx * s + lz * c]; };

const STONE = ['#c9b38a', '#bfa67c', '#d2bf9a', '#b79c74', '#cbb691'].map(col);
const PLASTER = ['#d8cbb2', '#cfc4b0', '#e0d6c2', '#c9b79a', '#bcb3a6', '#d9c3a2', '#b9c0bd'].map(col);
const DOOR = ['#5b3a22', '#3e5a4b', '#6d2b25', '#2f4a63', '#4a4a4a', '#7a5a35'].map(col);
const ROOF = col('#9c9284'), WHITE = col('#e8e4da'), DARK = col('#2a2624'), TANK = col('#c4c8c9'), RUST = col('#8a5a3a'), CONC = col('#a19a8f'), WOOD = col('#6b4a2e'), FRAME = col('#e6ded0'), FRAME2 = col('#5c4632'), LAMP = col('#ffd9a0');

export function house(b, h, solids, glow) {
  const r = seeded(h.seed);
  const f = frame(h, h.y);
  const stone = h.style < 0.52;
  const wall = stone ? STONE[Math.floor(r() * STONE.length)] : PLASTER[Math.floor(r() * PLASTER.length)];
  const kind = stone ? K.stone : h.style > 0.9 ? K.block : K.plaster;
  const trim = r() < 0.6 ? FRAME : FRAME2;
  const H = 3.15 * h.floors + 0.15;
  const base = -1.6;
  b.box(f, 0, 0, h.w, h.d, base, H, wall, kind, { topColour: ROOF, topKind: K.plaster });
  solids.push({ x: h.x, z: h.z, yaw: h.yaw, w: h.w, d: h.d, h: H + h.y });
  // parapet round the flat roof
  const pw = 0.24, ph = 0.75;
  for (const [cx, cz, w, d] of [[0, h.d / 2 - pw / 2, h.w, pw], [0, -h.d / 2 + pw / 2, h.w, pw], [h.w / 2 - pw / 2, 0, pw, h.d - pw * 2], [-h.w / 2 + pw / 2, 0, pw, h.d - pw * 2]]) b.box(f, cx, cz, w, d, H, H + ph, wall, kind === K.stone ? K.stone : K.plaster, { topColour: WHITE });
  if (r() < 0.8) b.box(f, 0, h.d / 2 + 0.06, h.w + 0.12, 0.14, H - 0.12, H + 0.1, WHITE, K.plaster); // a cornice
  // openings
  const front = h.d / 2, bays = Math.max(2, Math.floor(h.w / 3.1));
  const doorBay = Math.floor(r() * bays), shop = h.main && r() < 0.42;
  const arch = stone && r() < 0.5;
  for (let fl = 0; fl < h.floors; fl++)
    for (let i = 0; i < bays; i++) {
      const x = ((i + 0.5) / bays - 0.5) * (h.w - 0.8), y0 = fl * 3.15;
      if (fl === 0 && i === doorBay) {
        const c = DOOR[Math.floor(r() * DOOR.length)];
        b.panel(f, x, front + 0.03, 0.0, 2.25, 1.15, c, r() < 0.5 ? K.wood : K.paint);
        b.box(f, x, front + 0.02, 1.5, 0.1, 2.25, 2.45, trim, K.plaster);
        b.box(f, x, front + 0.5, 1.7, 1.0, base, 0.0, CONC, K.plaster);
        b.box(f, x + 0.95, front + 0.1, 0.13, 0.13, 2.0, 2.2, LAMP, K.lamp);
        const [gx, gz] = local(f, x + 0.6, front + 1.3);
        glow.push([gx, gz, 2.6]);
        continue;
      }
      if (fl === 0 && shop) {
        b.panel(f, x, front + 0.02, 0.1, 2.5, 2.3, r() < 0.5 ? col('#7d8a8c') : FRAME2, r() < 0.45 ? K.block : K.window, r() * 0.5);
        continue;
      }
      if (r() < 0.1) continue;
      const lit = r();
      b.panel(f, x, front + 0.02, y0 + 0.95, y0 + 2.35, 1.12, trim, K.window, lit);
      b.box(f, x, front + 0.05, 1.36, 0.16, y0 + 0.84, y0 + 0.94, WHITE, K.plaster);
      if (arch) b.box(f, x, front + 0.03, 1.4, 0.1, y0 + 2.36, y0 + 2.56, WHITE, K.stone);
    }
  for (let fl = 0; fl < h.floors; fl++) {
    const y0 = fl * 3.15;
    if (r() < 0.75) b.panel(f, (r() - 0.5) * h.w * 0.5, -front - 0.02, y0 + 1, y0 + 2.3, 1.05, trim, K.window, r(), -1);
    // the sides, through a turned frame
    for (const s of [1, -1]) if (r() < 0.6) {
      const g = { ...frame({ x: h.x, z: h.z, yaw: h.yaw + (s * Math.PI) / 2 }, h.y) };
      b.panel(g, (r() - 0.5) * h.d * 0.4, h.w / 2 + 0.02, y0 + 1, y0 + 2.3, 1.0, trim, K.window, r());
    }
  }
  if (shop) {
    b.box(f, 0, front + 0.75, h.w * 0.92, 1.5, 2.72, 2.8, [RUST, col('#33566b'), col('#7b2f2f'), col('#4f6b46')][Math.floor(r() * 4)], K.cloth);
  } else if (h.floors === 2 && r() < 0.55) {
    // a balcony
    const x = ((doorBay + 0.5) / bays - 0.5) * (h.w - 0.8);
    b.box(f, x, front + 0.6, 2.9, 1.2, 2.98, 3.14, CONC, K.plaster);
    for (const [cx, cz, w, d] of [[x, front + 1.17, 2.9, 0.06], [x - 1.42, front + 0.6, 0.06, 1.2], [x + 1.42, front + 0.6, 0.06, 1.2]]) b.box(f, cx, cz, w, d, 3.95, 4.02, DARK, K.metal);
    for (let i = 0; i <= 9; i++) b.box(f, x - 1.4 + i * 0.311, front + 1.17, 0.035, 0.035, 3.14, 3.95, DARK, K.metal, { top: false });
  }
  // on the roof: the stair hut, a water tank, a dish
  if (r() < 0.55) { const x = (r() - 0.5) * h.w * 0.5; b.box(f, x, -h.d * 0.22, 2.6, 2.6, H, H + 2.3, wall, kind, { topColour: ROOF, topKind: K.plaster }); }
  if (r() < 0.8) { const [x, z] = local(f, (r() - 0.5) * h.w * 0.6, (r() - 0.2) * h.d * 0.3); b.tube(x, h.y + H + 0.35, h.y + H + 1.5, z, 0.52, 0.52, 9, TANK, K.metal, { cap: true }); b.box(f, 0, 0, 0.01, 0.01, H, H + 0.01, TANK, K.metal, { top: false }); }
  if (r() < 0.5) { const [x, z] = local(f, h.w * 0.34, h.d * 0.3); b.tube(x, h.y + H, h.y + H + 1.3, z, 0.03, 0.03, 4, DARK, K.metal); b.ball(x, h.y + H + 1.3, z, 0.42, 0.1, 0.42, TANK, K.metal, { seg: 9, lump: 0, half: true }); }
  // the yard's wall and its gate
  if (h.yard > 2.2) {
    const z = front + h.yard, wy = 1.55 + r() * 0.5, gx = ((doorBay + 0.5) / bays - 0.5) * (h.w - 0.8), gw = 2.6;
    const seg = (x0, x1) => { if (x1 - x0 < 0.3) return; b.box(f, (x0 + x1) / 2, z, x1 - x0, 0.26, base, wy, wall, kind, { topColour: WHITE, topKind: K.plaster }); const [cx, cz] = local(f, (x0 + x1) / 2, z); solids.push({ x: cx, z: cz, yaw: h.yaw, w: x1 - x0, d: 0.3, h: wy + h.y }); };
    seg(-h.w / 2, gx - gw / 2); seg(gx + gw / 2, h.w / 2);
    for (const s of [1, -1]) { const x = (s * h.w) / 2 - s * 0.13; b.box(f, x, front + h.yard / 2, 0.26, h.yard, base, wy, wall, kind, { topColour: WHITE, topKind: K.plaster }); const [cx, cz] = local(f, x, front + h.yard / 2); solids.push({ x: cx, z: cz, yaw: h.yaw, w: 0.3, d: h.yard, h: wy + h.y }); }
    if (r() < 0.6) { const [x, z2] = local(f, (gx > 0 ? -1 : 1) * h.w * 0.28, front + h.yard * 0.5); tree(b, { x, z: z2, y: height(x, z2), kind: ['olive', 'fig', 'bare', 'cypress'][Math.floor(r() * 4)], s: 0.75 + r() * 0.3, seed: h.seed % 97 }); }
  }
}

const LEAF = { olive: '#5d6a45', pine: '#2f4a30', cypress: '#28402b', fig: '#4d5f36', oak: '#4c5531', bush: '#5a5f3b' };
export function tree(b, t, solids) {
  const { x, z, y, s, seed } = t;
  const c = col(LEAF[t.kind] ?? '#4d5f36');
  const bark = col(t.kind === 'bare' ? '#5b4b3e' : '#57412f');
  const w = (k) => Math.sin(seed * 12.9 + k * 4.1);
  if (t.kind === 'cypress') {
    b.tube(x, y - 0.3, y + 1, z, 0.14 * s, 0.1 * s, 5, bark, K.bark);
    b.ball(x, y + 3.9 * s, z, 0.72 * s, 3.5 * s, 0.72 * s, c, K.leaf, { seg: 8, lump: 0.16, seed });
  } else if (t.kind === 'pine') {
    b.tube(x, y - 0.3, y + 2 * s, z, 0.2 * s, 0.13 * s, 6, bark, K.bark);
    for (let i = 0; i < 4; i++) b.tube(x, y + (1.3 + i * 1.25) * s, y + (3.2 + i * 1.3) * s, z, (1.9 - i * 0.42) * s, 0.12 * s, 9, [c[0] * (0.8 + i * 0.1), c[1] * (0.8 + i * 0.1), c[2] * (0.8 + i * 0.1)], K.leaf);
  } else if (t.kind === 'bush') b.ball(x, y + 0.3 * s, z, 0.9 * s, 0.65 * s, 0.9 * s, c, K.leaf, { seg: 7, seed });
  else {
    const H = (t.kind === 'oak' ? 1.9 : 1.6) * s;
    b.tube(x, y - 0.3, y + H, z, 0.2 * s, 0.13 * s, 6, bark, K.bark, { lean: [w(1) * 0.3, w(2) * 0.3] });
    const tx = x + w(1) * 0.3, tz = z + w(2) * 0.3;
    for (let i = 0; i < (t.kind === 'bare' ? 7 : 3); i++) { const a = (i / (t.kind === 'bare' ? 7 : 3)) * 6.28 + w(3); const l = (t.kind === 'bare' ? 1.5 : 0.9) * s; b.tube(tx, y + H - 0.1, y + H + l * 1.05, tz, 0.075 * s, 0.018, 4, bark, K.bark, { lean: [Math.cos(a) * l * 0.8, Math.sin(a) * l * 0.8] }); }
    if (t.kind !== 'bare') for (let i = 0; i < 4; i++) { const a = i * 2.1 + w(4); b.ball(tx + Math.cos(a) * 0.75 * s * (i ? 1 : 0.2), y + H + (0.75 + 0.35 * w(i + 5)) * s, tz + Math.sin(a) * 0.75 * s * (i ? 1 : 0.2), 1.05 * s, 0.82 * s, 1.05 * s, c, K.leaf, { seg: 7, lump: 0.26, seed: seed + i }); }
  }
  if (t.kind !== 'bush') solids?.push({ x, z, r: 0.24 * s, h: y + 3 });
}

export function pole(b, p, solids, glow, wires, bulbs) {
  const f = frame(p, p.y);
  const H = p.main ? 6.6 : 5.4;
  b.tube(p.x, p.y - 0.3, p.y + H, p.z, 0.085, 0.055, 6, col('#6d6a63'), K.metal);
  b.box(f, 0, 0.7, 0.07, 1.5, H - 0.1, H - 0.03, col('#6d6a63'), K.metal);
  b.box(f, 0, 1.4, 0.24, 0.42, H - 0.2, H - 0.1, col('#55534e'), K.metal);
  const [lx, lz] = local(f, 0, 1.4);
  b.box(f, 0, 1.4, 0.18, 0.34, H - 0.235, H - 0.2, LAMP, K.lamp);
  glow.push([lx, lz, p.main ? 8.5 : 6.5]);
  solids.push({ x: p.x, z: p.z, r: 0.12, h: p.y + H });
  void wires; void bulbs;
}
export function rock(b, k, solids) {
  b.ball(k.x, k.y + k.s * 0.12, k.z, k.s, k.s * 0.68, k.s * 0.86, col(k.seed % 2 ? '#8f8270' : '#a08e74'), K.rock, { seg: 7, lump: 0.42, seed: k.seed });
  if (k.s > 0.9) solids.push({ x: k.x, z: k.z, r: k.s * 0.86, h: k.y + k.s });
}

// ── the places that matter ──
const wallRun = (b, f, x0, z0, x1, z1, h, colour, kind, solids, t = 0.34) => {
  const along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const w = along ? Math.abs(x1 - x0) : t, d = along ? t : Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  b.box(f, cx, cz, w, d, -1.2, h, colour, kind, { topColour: WHITE, topKind: K.plaster });
  const [x, z] = local(f, cx, cz);
  solids.push({ x, z, yaw: f.yaw, w, d, h: f.y + h });
};
const solidBox = (f, cx, cz, w, d, h) => { const [x, z] = local(f, cx, cz); return { x, z, yaw: f.yaw, w, d, h: f.y + h }; };
export function bench(b, f, x, z, yaw, solids) {
  const [wx, wz] = local(f, x, z);
  const g = frame({ x: wx, z: wz, yaw: f.yaw + yaw }, f.y);
  for (const s of [-0.62, 0.62]) b.box(g, s, 0, 0.09, 0.42, 0, 0.42, DARK, K.metal);
  for (let i = 0; i < 4; i++) b.box(g, 0, -0.17 + i * 0.115, 1.6, 0.095, 0.42, 0.46, WOOD, K.wood);
  for (let i = 0; i < 3; i++) b.box(g, 0, -0.235, 1.6, 0.035, 0.56 + i * 0.13, 0.65 + i * 0.13, WOOD, K.wood);
  solids?.push({ x: wx, z: wz, yaw: g.yaw, w: 1.6, d: 0.5, h: f.y + 0.5, top: f.y + 0.46 });
}
const ground = (b, f, cx, cz, w, d, kind, colour, y = 0.05, r = 0) => b.box(f, cx, cz, w, d, -0.6, y, colour, kind, { r });
const cross = (b, f, x, z, y, s) => { b.box(f, x, z, 0.12 * s, 0.12 * s, y, y + 1.5 * s, WHITE, K.plaster); b.box(f, x, z, 0.85 * s, 0.12 * s, y + 0.9 * s, y + 1.03 * s, WHITE, K.plaster); };
const domeAt = (b, f, x, z, y, r, colour) => { const [wx, wz] = local(f, x, z); b.tube(wx, f.y + y, f.y + y + r * 0.5, wz, r, r, 14, colour, K.stone); b.ball(wx, f.y + y + r * 0.5, wz, r * 1.02, r * 0.95, r * 1.02, colour, K.plaster, { seg: 16, lump: 0, half: true }); };
const archRow = (b, f, x0, x1, z, y0, h, n, side = 1) => { for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) / n) * (x1 - x0); b.panel(f, x, z, y0, y0 + h, ((x1 - x0) / n) * 0.52, DARK, K.window, 0.9, side); b.box(f, x, z + 0.03 * side, ((x1 - x0) / n) * 0.66, 0.1, y0 + h, y0 + h + 0.22, WHITE, K.stone); } };

export function site(b, s, solids, glow, signs) {
  const y = height(s.x, s.z);
  const f = frame(s, y);
  const lamp = (x, z, h = 2.6, r = 5) => { const [wx, wz] = local(f, x, z); b.tube(wx, y, y + h, wz, 0.05, 0.035, 5, DARK, K.metal); b.ball(wx, y + h + 0.13, wz, 0.15, 0.17, 0.15, LAMP, K.lamp, { seg: 7, lump: 0 }); glow.push([wx, wz, r]); solids.push({ x: wx, z: wz, r: 0.1, h: y + h }); };
  const lime = STONE[2], lime2 = STONE[0];
  const at = (x, z) => local(f, x, z);
  if (s.kind === 'garden') {
    // the garden house: stone below, a timber porch, warm windows; a walled garden with a gate for people and one for cars
    ground(b, f, 0, 3, 2.6, 33, K.paving, CONC);
    ground(b, f, 13, 6.5, 6.4, 27, K.dirt, col('#8b7d68'), 0.04);
    const H = 3.5;
    b.box(f, 0, -14, 14, 8, -1, H, lime, K.stone, { topColour: ROOF, topKind: K.plaster });
    solids.push(solidBox(f, 0, -14, 14, 8, 6));
    b.box(f, -2.6, -14.6, 8, 6, H, H + 2.7, lime2, K.stone, { topColour: ROOF, topKind: K.plaster });
    for (const [cx, cz, w, d] of [[0, -10.1, 14.2, 0.22], [0, -17.9, 14.2, 0.22], [6.95, -14, 0.22, 8], [-6.95, -14, 0.22, 8]]) b.box(f, cx, cz, w, d, H, H + 0.55, lime, K.stone, { topColour: WHITE });
    b.box(f, -2.6, -14.6, 8.3, 6.3, H + 2.7, H + 2.85, WHITE, K.plaster);
    for (const x of [-5, -2.6, -0.2]) b.panel(f, x, -11.58, H + 0.9, H + 2.2, 1.1, FRAME2, K.window, 0.2);
    for (const x of [-5.1, -2.9, 2.9, 5.1]) { b.panel(f, x, -9.98, 0.9, 2.45, 1.25, FRAME2, K.window, 0.1); b.box(f, x, -9.93, 1.5, 0.2, 0.78, 0.9, WHITE, K.plaster); }
    b.panel(f, 0, -9.98, 0.12, 2.4, 1.2, col('#2f4f77'), K.wood);
    b.box(f, 0, -9.95, 1.6, 0.12, 2.4, 2.62, WHITE, K.stone);
    // the porch
    b.box(f, 0, -8.7, 7, 2.6, -0.6, 0.12, CONC, K.paving);
    for (const x of [-3.3, -1.3, 1.3, 3.3]) { b.box(f, x, -7.55, 0.16, 0.16, 0.12, 2.75, WOOD, K.wood); solids.push(solidBox(f, x, -7.55, 0.2, 0.2, 2.7)); }
    b.box(f, 0, -8.7, 7.4, 2.9, 2.75, 2.93, WOOD, K.wood);
    glow.push([...at(0, -7), 6]);
    // the garage at the end of the cars' yard
    b.box(f, 13.2, -13.7, 9, 8, -1, 3.3, lime2, K.stone, { topColour: ROOF, topKind: K.plaster }); solids.push(solidBox(f, 13.2, -13.7, 9, 8, 5));
    for (const [cx, cz, w, d] of [[13.2, -9.8, 9.2, 0.22], [13.2, -17.6, 9.2, 0.22], [17.6, -13.7, 0.22, 8], [8.8, -13.7, 0.22, 8]]) b.box(f, cx, cz, w, d, 3.3, 3.75, lime, K.stone, { topColour: WHITE });
    b.box(f, 13, -9.66, 5.7, 0.12, 0, 2.86, WOOD, K.wood); for (let i = 0; i < 7; i++) b.box(f, 13, -9.6, 5.3, 0.1, 0.04 + i * 0.38, 0.38 + i * 0.38, col('#5b6d7d'), K.metal);
    for (const x of [9.8, 16.4]) { const [lx, lz] = at(x, -9.5); b.ball(lx, y + 2.5, lz, 0.13, 0.17, 0.13, LAMP, K.lamp, { seg: 7, lump: 0 }); glow.push([lx, lz, 5]); }
    // walls and gates
    const W = lime2;
    wallRun(b, f, -21, 20, -1.6, 20, 1.5, W, K.stone, solids); wallRun(b, f, 1.6, 20, 9.8, 20, 1.5, W, K.stone, solids); wallRun(b, f, 16.2, 20, 21, 20, 1.5, W, K.stone, solids);
    wallRun(b, f, -21, -20, 21, -20, 1.9, W, K.stone, solids); wallRun(b, f, -21, -20, -21, 20, 1.6, W, K.stone, solids); wallRun(b, f, 21, -20, 21, 20, 1.6, W, K.stone, solids);
    for (const x of [-1.6, 1.6, 9.8, 16.2]) { b.box(f, x, 20, 0.55, 0.55, -1, 2.3, lime, K.stone, { topColour: WHITE }); const [lx, lz] = at(x, 20); b.ball(lx, y + 2.5, lz, 0.17, 0.2, 0.17, LAMP, K.lamp, { seg: 7, lump: 0 }); glow.push([lx, lz, 5]); solids.push({ x: lx, z: lz, r: 0.35, h: y + 2.4 }); }
    // the round bed of blue roses in the middle of the path
    const [bx, bz] = at(0, 6);
    b.tube(bx, y - 0.4, y + 0.42, bz, 2.3, 2.2, 20, lime, K.stone, { cap: true }); solids.push({ x: bx, z: bz, r: 2.35, h: y + 0.6, top: y + 0.42 });
    ground(b, f, 0, 6, 7.6, 7.6, K.paving, CONC, 0.045);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.35 + (i / 26) * 1.6; const x = bx + Math.cos(a) * q, z = bz + Math.sin(a) * q, h = 0.62 + 0.24 * Math.sin(i * 3); b.tube(x, y + 0.4, y + h, z, 0.014, 0.01, 3, col('#3f5c37'), K.leaf); b.ball(x, y + h + 0.05, z, 0.085, 0.075, 0.085, col('#2d57c4'), K.cloth, { seg: 6, lump: 0.3, seed: i }); }
    // beds along the walls, a pergola, benches
    for (const x of [-18.5, 18.5]) for (let i = 0; i < 7; i++) { const [px, pz] = at(x, -14 + i * 4.4); b.ball(px, y + 0.35, pz, 0.85, 0.62, 0.85, col(i % 2 ? '#4a5a37' : '#3c4f33'), K.leaf, { seed: i, seg: 7 }); }
    for (const [x, z] of [[-15, -9], [-9.6, -9], [-15, -4], [-9.6, -4]]) { b.box(f, x, z, 0.18, 0.18, 0, 2.7, WOOD, K.wood); solids.push(solidBox(f, x, z, 0.2, 0.2, 2.7)); }
    for (let i = 0; i < 7; i++) b.box(f, -12.3, -9.4 + i * 0.97, 6.4, 0.1, 2.7, 2.84, WOOD, K.wood);
    ground(b, f, -12.3, -6.5, 6.6, 6.2, K.paving, CONC);
    bench(b, f, -12.3, -8.2, 0, solids);
    bench(b, f, -5.4, 9.5, Math.PI / 2, solids);
    lamp(-3.4, 12.5); lamp(3.4, 0.5); lamp(-8.4, -2.6); lamp(9, -5);
    for (const [x, z, k] of [[-16, 14, 'olive'], [17.8, -9, 'fig'], [-17, 3, 'bare'], [6.4, 14.5, 'olive']]) { const [tx, tz] = at(x, z); tree(b, { x: tx, z: tz, y, kind: k, s: 1.15, seed: x + 40 }, solids); }
  } else if (s.kind === 'home') {
    const H = 3.4;
    b.box(f, 0, -2, 13, 8, -1.5, H, s.id === 'ryanHome' ? lime2 : PLASTER[2], s.id === 'ryanHome' ? K.stone : K.plaster, { topColour: ROOF, topKind: K.plaster });
    b.box(f, s.id === 'ryanHome' ? 2.5 : -2.5, -2.5, 7.5, 6.6, H, H + 2.9, s.id === 'ryanHome' ? lime2 : PLASTER[2], s.id === 'ryanHome' ? K.stone : K.plaster, { topColour: ROOF, topKind: K.plaster });
    solids.push(solidBox(f, 0, -2, 13, 8, 6));
    for (const x of [-4.6, -2.3, 2.6, 4.9]) b.panel(f, x, 2.02, 0.95, 2.4, 1.2, FRAME, K.window, 0.3 + x * 0.01);
    for (const x of [-1.8, 0.6]) b.panel(f, x + (s.id === 'ryanHome' ? 3 : -2), 0.82, H + 0.9, H + 2.2, 1.1, FRAME, K.window, 0.25);
    b.panel(f, 0.1, 2.03, 0, 2.3, 1.15, col(s.id === 'ryanHome' ? '#22334f' : '#7a3b48'), K.wood);
    b.box(f, 0.1, 2.7, 3, 1.6, -1.2, 0.02, CONC, K.paving); b.box(f, 0.1, 2.8, 3.4, 1.9, 2.6, 2.75, WHITE, K.plaster);
    for (const x of [-1.4, 1.6]) { b.box(f, x, 3.5, 0.18, 0.18, 0, 2.6, WHITE, K.plaster); solids.push(solidBox(f, x, 3.5, 0.2, 0.2, 2.6)); }
    glow.push([...at(0.1, 4), 5]);
    ground(b, f, 5, 6.6, 4.4, 8, K.dirt, col('#8f8474'), 0.04); ground(b, f, 0.1, 6.6, 1.8, 7, K.paving, CONC);
    wallRun(b, f, -6.6, 9.6, -1.2, 9.6, 1.35, lime, K.stone, solids); wallRun(b, f, 1.4, 9.6, 2.6, 9.6, 1.35, lime, K.stone, solids); wallRun(b, f, -6.6, 2, -6.6, 9.6, 1.35, lime, K.stone, solids);
    const [tx, tz] = at(-4.4, 6.5); tree(b, { x: tx, z: tz, y, kind: s.id === 'ryanHome' ? 'olive' : 'fig', s: 1, seed: 7 }, solids);
  } else if (s.kind === 'work' || s.kind === 'public' || s.kind === 'school') {
    const w = s.kind === 'school' ? 26 : 18, H = 3.6 * (s.kind === 'school' ? 2 : s.kind === 'work' ? 2 : 1);
    ground(b, f, 0, 5, w + 4, 14, K.paving, CONC);
    b.box(f, 0, -5, w, 9, -1.5, H, s.kind === 'work' ? PLASTER[2] : PLASTER[0], K.plaster, { topColour: ROOF, topKind: K.plaster });
    b.box(f, 0, -0.42, w + 0.3, 0.18, H - 0.35, H + 0.4, col(s.kind === 'work' ? '#4e7f8c' : '#7d8f7c'), K.paint);
    solids.push(solidBox(f, 0, -5, w, 9, H));
    const n = Math.round(w / 2.6);
    for (let fl = 0; fl < H / 3.6; fl++) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (w - 1); if (fl === 0 && Math.abs(x) < 1.6) continue; b.panel(f, x, -0.48, fl * 3.6 + 1, fl * 3.6 + 2.6, 1.5, FRAME, K.window, (i * 0.37 + fl * 0.2) % 1); }
    b.panel(f, 0, -0.47, 0.05, 2.5, 2.3, col('#31424c'), K.window, 0.1);
    b.box(f, 0, 0.8, 5, 2.6, 2.75, 2.95, WHITE, K.plaster);
    for (const x of [-2.3, 2.3]) { b.box(f, x, 1.9, 0.2, 0.2, 0, 2.75, WHITE, K.plaster); solids.push(solidBox(f, x, 1.9, 0.25, 0.25, 2.7)); }
    signs.push({ f, x: 0, y: 3.15, z: 1.95, w: 4.4, h: 0.62, text: s.id === 'work' ? 'صباح الخير' : s.name, bg: s.kind === 'work' ? '#2f5e6b' : '#4b5b49' });
    bench(b, f, -w / 2 + 2, 4, 0, solids); bench(b, f, w / 2 - 2, 4, 0, solids);
    lamp(-w / 2, 8); lamp(w / 2, 8);
    for (const x of [-w / 2 - 0.5, w / 2 + 0.5]) { const [tx, tz] = at(x, 4); tree(b, { x: tx, z: tz, y, kind: 'cypress', s: 0.9, seed: 3 }, solids); }
  } else if (s.kind === 'church' || s.kind === 'chapel') {
    const k = s.kind === 'chapel' ? 0.72 : 1;
    ground(b, f, 0, 2, 26 * k, 30 * k, K.paving, CONC);
    b.box(f, 0, -7 * k, 12 * k, 20 * k, -1.5, 7.2 * k, lime, K.stone, { topColour: ROOF, topKind: K.plaster });
    solids.push(solidBox(f, 0, -7 * k, 12 * k, 20 * k, 9));
    b.box(f, 0, 3.1 * k, 12.4 * k, 0.5, 7.2 * k, 8.1 * k, lime2, K.stone, { topColour: WHITE });
    b.box(f, 0, 3.1 * k, 6 * k, 0.5, 8.1 * k, 9.3 * k, lime2, K.stone, { topColour: WHITE });
    cross(b, f, 0, 3.1 * k, 9.3 * k, 1.1);
    domeAt(b, f, 0, -11 * k, 7.2 * k, 3.4 * k, lime2);
    cross(b, f, 0, -11 * k, 12.0 * k, 0.8);
    // the bell tower
    b.box(f, 8.4 * k, 0.5, 3.4 * k, 3.4 * k, -1.5, 12.5 * k, lime2, K.stone, { topColour: WHITE });
    solids.push(solidBox(f, 8.4 * k, 0.5, 3.4 * k, 3.4 * k, 14));
    for (const z of [0.5 + 1.72 * k, 0.5 - 1.72 * k]) b.panel(f, 8.4 * k, z, 9 * k, 11.6 * k, 1.5 * k, DARK, K.window, 0.95, z > 0.5 ? 1 : -1);
    domeAt(b, f, 8.4 * k, 0.5, 12.5 * k, 1.5 * k, lime);
    cross(b, f, 8.4 * k, 0.5, 14.6 * k, 0.8);
    b.panel(f, 0, 3.02 * k, 0.05, 3.5 * k, 2.2 * k, WOOD, K.wood); b.box(f, 0, 3.05 * k, 3 * k, 0.22, 3.5 * k, 3.9 * k, WHITE, K.stone);
    for (const x of [-4, 4]) b.panel(f, x * k, 3.02 * k, 2.2 * k, 4.8 * k, 0.9 * k, FRAME, K.window, 0.2);
    { const [wx, wz] = at(0, 3.12 * k); void wx; void wz; b.panel(f, 0, 3.02 * k, 5.2 * k, 6.7 * k, 1.6 * k, FRAME, K.window, 0.05); }
    glow.push([...at(0, 6 * k), 9]);
    bench(b, f, -9 * k, 8 * k, 0, solids); lamp(-6 * k, 11 * k); lamp(6 * k, 11 * k);
    for (const x of [-11, 11.8]) { const [tx, tz] = at(x * k, 11 * k); tree(b, { x: tx, z: tz, y, kind: 'cypress', s: 1.1, seed: 5 }, solids); }
  } else if (s.kind === 'market') {
    ground(b, f, 0, 1, 34, 24, K.paving, CONC);
    const names = ['حلويات', 'مكسّرات', 'زينة', 'قهوة', 'هدايا'];
    const cols = ['#7b2f2f', '#33566b', '#4f6b46', '#8a5a2a', '#5a3f6e'];
    b.box(f, 0, -12, 33, 6.5, -1.5, 4, lime, K.stone, { topColour: ROOF, topKind: K.plaster }); solids.push(solidBox(f, 0, -12, 33, 6.5, 4));
    names.forEach((t, i) => {
      const x = -13.2 + i * 6.6;
      b.panel(f, x, -8.72, 0.1, 2.6, 4.6, col('#4a3a2c'), K.window, 0.05 + i * 0.07);
      b.box(f, x, -7.9, 5.4, 1.7, 2.75, 2.84, col(cols[i]), K.cloth);
      signs.push({ f, x, y: 3.35, z: -8.68, w: 4.6, h: 0.78, text: t, bg: cols[i] });
      // a stall in front
      const sx = x + 0.2, sz = -2.2 + (i % 2) * 4.6;
      b.box(f, sx, sz, 2.6, 1.3, 0, 0.86, WOOD, K.wood, { topColour: col('#a5815a') });
      for (const [px, pz] of [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]]) b.box(f, sx + px, sz + pz, 0.07, 0.07, 0.86, 2.3, WOOD, K.wood);
      b.box(f, sx, sz, 3, 1.9, 2.3, 2.38, col(cols[(i + 2) % 5]), K.cloth);
      const [gx, gz] = at(sx, sz);
      for (let q = 0; q < 14; q++) { const qx = sx - 1.1 + (q % 7) * 0.36, qz = sz - 0.3 + Math.floor(q / 7) * 0.55; const [ox, oz] = at(qx, qz); b.ball(ox, y + 0.95, oz, 0.12, 0.11, 0.12, col(['#c8452f', '#d8972e', '#7a4a24', '#4f7a3a', '#b9313f'][(i + q) % 5]), K.cloth, { seg: 5, lump: 0 }); }
      solids.push({ x: gx, z: gz, yaw: f.yaw, w: 2.7, d: 1.4, h: y + 1 });
      b.box(f, sx, sz, 0.14, 0.14, 2.1, 2.3, LAMP, K.lamp); glow.push([gx, gz, 4.2]);
    });
    for (const x of [-15, 0, 15]) lamp(x, 11.5);
  } else if (s.kind === 'fuel') {
    ground(b, f, 0, 0, 24, 20, K.paving, CONC);
    b.box(f, 0, 2, 13, 8, 4.6, 5.3, col('#b9443a'), K.paint, { topColour: WHITE });
    for (const x of [-5, 5]) { b.box(f, x, 2, 0.45, 0.45, 0, 4.6, WHITE, K.paint); solids.push(solidBox(f, x, 2, 0.6, 0.6, 5)); b.box(f, x, 0.4, 0.8, 0.55, 0.1, 1.7, WHITE, K.paint); b.panel(f, x, 0.68, 1.0, 1.5, 0.5, DARK, K.window, 0.1); solids.push(solidBox(f, x, 0.4, 0.8, 0.6, 1.7)); }
    b.box(f, 0, -8, 9, 5, -1, 3.4, PLASTER[2], K.plaster, { topColour: ROOF }); solids.push(solidBox(f, 0, -8, 9, 5, 3.4));
    b.panel(f, 0, -5.48, 0.1, 2.6, 4, FRAME, K.window, 0.1);
    b.box(f, -3, 2, 0.5, 2, 4.5, 4.6, LAMP, K.lamp); b.box(f, 3, 2, 0.5, 2, 4.5, 4.6, LAMP, K.lamp); glow.push([...at(0, 2), 10]);
    signs.push({ f, x: 0, y: 4.95, z: 6.03, w: 5, h: 0.6, text: 'محطة الوقود', bg: '#8f2f27' });
  } else if (s.kind === 'square') {
    ground(b, f, 0, 0, 28, 26, K.paving, col('#b0a48f'));
    const [ox, oz] = at(0, -3); // an old tree with a stone seat round it
    b.tube(ox, y - 0.2, y + 0.45, oz, 1.9, 1.9, 16, lime, K.stone, { cap: true }); solids.push({ x: ox, z: oz, r: 1.95, h: y + 0.5, top: y + 0.45 });
    tree(b, { x: ox, z: oz, y: y + 0.4, kind: 'oak', s: 2.1, seed: 11 });
    bench(b, f, -6.5, 1.5, 0.5, solids); bench(b, f, 6.5, 1.5, -0.5, solids);
    wallRun(b, f, -13.5, -12.5, 13.5, -12.5, 1.1, lime2, K.stone, solids);
    lamp(-9, 7); lamp(9, 7); lamp(-9, -9); lamp(9, -9);
    for (const x of [-12, 12]) { const [tx, tz] = at(x, -10); tree(b, { x: tx, z: tz, y, kind: 'cypress', s: 1, seed: 9 }, solids); }
  } else if (s.kind === 'lookout') {
    const [cx, cz] = [s.x, s.z];
    b.tube(cx, y - 7, y + 0.06, cz, 12, 11, 28, lime2, K.stone, { cap: true });
    const a0 = Math.atan2(s.road[1] - cz, s.road[0] - cx);
    for (let i = 0; i < 26; i++) { const a = a0 + 0.62 + (i / 25) * (Math.PI * 2 - 1.24); const x = cx + Math.cos(a) * 10.6, z = cz + Math.sin(a) * 10.6; const g = frame({ x, z, yaw: Math.PI / 2 - a }, y); b.box(g, 0, 0, 2.3, 0.4, -0.5, 0.82, lime, K.stone, { topColour: WHITE }); solids.push({ x, z, yaw: g.yaw, w: 2.3, d: 0.45, h: y + 0.82, kind: 'rail' }); } // a rail over a drop: nobody goes over it, however well they jump
    for (const [x, z] of [[-6, -6], [6, 6]]) { const g = { ...f, yaw: 0, s: 0, c: 1 }; void g; lamp(x, z, 2.6, 6); }
  } else if (s.kind === 'cliff') {
    // Rabban Hormizd: honey-coloured terraces stepping up the rock, arcades, a dome
    const up = (x, z) => { const [wx, wz] = at(x, z); return height(wx, wz) - y; };
    for (const [x, z, w, d, h, n] of [[0, 8, 30, 9, 6.5, 8], [-4, 0, 26, 9, 12, 7], [7, -8, 24, 9, 17.5, 6], [-9, -15, 16, 8, 22, 4]]) {
      const g = Math.min(up(x - w / 2, z), up(x + w / 2, z)) - 5;
      b.box(f, x, z, w, d, g, h, z % 2 ? lime2 : lime, K.stone, { topColour: ROOF, topKind: K.paving });
      b.box(f, x, z + d / 2 - 0.15, w, 0.3, h, h + 0.9, lime, K.stone, { topColour: WHITE });
      archRow(b, f, x - w / 2 + 1, x + w / 2 - 1, z + d / 2, h - 3.4, 2.4, n);
      solids.push(solidBox(f, x, z, w, d, h));
    }
    domeAt(b, f, 5, -9, 17.5, 3.4, lime); cross(b, f, 5, -9, 22.4, 1);
    glow.push([...at(0, 15), 10]);
    for (const x of [-10, 0, 10]) { const [wx, wz] = at(x, 13.6); b.box(frame({ x: wx, z: wz, yaw: f.yaw }, y), 0, 0, 0.2, 0.2, 4, 4.3, LAMP, K.lamp); }
  }
}
