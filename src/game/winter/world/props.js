/** Small things: lanterns, trees with lights, wreaths, gifts, crates. Each is drawn into a Batch in a turned frame. */
import { BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineSegments, Mesh } from 'three';
import { Batch, K, col } from './batch.js';
import { frame, local } from './buildings.js';

const BRASS = col('#a8843f'), IRON = col('#2b2a2c'), PINE = col('#1f3d29'), GOLD = col('#d8a73a'), RED = col('#a62a2f'), WHITE = col('#ece6da'), WOOD = col('#7a5636'), BLUE = col('#2d57c4'), SILVER = col('#b9c3cf'), WARM = col('#ffcf7a');
export const PAPERS = { red: '#a62a2f', blue: '#27468f', green: '#2f5a3c', cream: '#d9ccb0' };
const at = (f, x, z) => local(f, x, z);

export const PROPS = {
  /** A winter lantern: brass, four panes. on: burning. */
  lantern(b, f, { on = true, s = 1, y = 0, x = 0, z = 0 } = {}) {
    const t = 0.11 * s;
    b.box(f, x, z, t * 2.3, t * 2.3, y, y + 0.03 * s, BRASS, K.metal);
    for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box(f, x + cx * t, z + cz * t, 0.018 * s, 0.018 * s, y + 0.03 * s, y + 0.34 * s, BRASS, K.metal);
    const [wx, wz] = at(f, x, z);
    b.tube(wx, f.y + y + 0.36 * s, f.y + y + 0.47 * s, wz, t * 1.35, 0.025 * s, 8, BRASS, K.metal);
    b.box(f, x, z, t * 2.4, t * 2.4, y + 0.33 * s, y + 0.365 * s, BRASS, K.metal);
    b.tube(wx, f.y + y + 0.03 * s, f.y + y + 0.14 * s, wz, 0.026 * s, 0.026 * s, 7, WHITE, K.plaster, { cap: true });
    if (on) b.ball(wx, f.y + y + 0.2 * s, wz, 0.036 * s, 0.062 * s, 0.036 * s, WARM, K.bulb, { seg: 6, lump: 0, r: 0.3 });
  },
  /** A Christmas tree: look 'classic' | 'roses' | 'silver'. */
  tree(b, f, { look = 'classic', s = 1, x = 0, z = 0, lights = true } = {}) {
    const [wx, wz] = at(f, x, z), y = f.y;
    b.tube(wx, y, y + 0.3 * s, wz, 0.07 * s, 0.06 * s, 7, col('#57412f'), K.bark);
    b.tube(wx, y, y + 0.2 * s, wz, 0.2 * s, 0.24 * s, 12, look === 'silver' ? SILVER : RED, K.paint, { cap: true });
    for (let i = 0; i < 5; i++) b.tube(wx, y + (0.25 + i * 0.34) * s, y + (0.82 + i * 0.36) * s, wz, (0.72 - i * 0.135) * s, 0.05 * s, 13, PINE.map((c) => c * (0.85 + i * 0.1)), K.leaf);
    const cols = { classic: ['#d8a73a', '#b3262d', '#ece6da'], roses: ['#2d57c4', '#5c84e8', '#ece6da'], silver: ['#cdd6e0', '#8fb4e8', '#ffffff'] }[look].map(col);
    for (let i = 0; i < 40; i++) {
      const h = i / 40, a = i * 2.4, r = (0.71 - h * 0.62) * s, py = y + (0.33 + h * 1.72) * s;
      const px = wx + Math.cos(a) * r, pz = wz + Math.sin(a) * r;
      if (i % 2 || !lights) b.ball(px, py, pz, 0.036 * s, 0.038 * s, 0.036 * s, cols[i % 3], K.paint, { seg: 6, lump: look === 'roses' ? 0.3 : 0, seed: i });
      else b.ball(px, py, pz, 0.018, 0.024, 0.018, look === 'silver' ? col('#cfe2ff') : WARM, K.bulb, { seg: 5, lump: 0, r: (i % 10) / 10 });
    }
    b.ball(wx, y + 2.18 * s, wz, 0.08 * s, 0.1 * s, 0.03 * s, look === 'silver' ? WHITE : GOLD, K.bulb, { seg: 5, lump: 0.8, seed: 2, r: 0.1 });
  },
  wreath(b, f, { look = 'pine', y = 1.6, z = 0, x = 0, s = 1 } = {}) {
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, [wx, wz] = at(f, x + Math.cos(a) * 0.24 * s, z); b.ball(wx, f.y + y + Math.sin(a) * 0.24 * s, wz, 0.085 * s, 0.085 * s, 0.06 * s, PINE, K.leaf, { seg: 6, seed: i }); if (i % 2) { const [rx, rz] = at(f, x + Math.cos(a) * 0.24 * s, z + 0.055); b.ball(rx, f.y + y + Math.sin(a) * 0.24 * s, rz, 0.04 * s, 0.04 * s, 0.03 * s, look === 'roses' ? BLUE : RED, K.cloth, { seg: 6, lump: 0.25, seed: i }); } }
    b.box(f, x, z + 0.06, 0.13 * s, 0.03, y - 0.3 * s, y - 0.19 * s, look === 'roses' ? WHITE : GOLD, K.cloth);
  },
  /** A string of bulbs through points [[x, y, z] …] in the frame. */
  string(b, f, { pts, look = 'warm', every = 0.3 }) {
    const cs = { warm: ['#ffcf7a'], colour: ['#ffcf7a', '#ff6a5a', '#7ab8ff', '#8ee08a'], cold: ['#cfe2ff'] }[look].map(col);
    let n = 0;
    for (let i = 1; i < pts.length; i++) {
      const [a, c] = [pts[i - 1], pts[i]], L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), k = Math.max(1, Math.round(L / every));
      for (let j = 0; j < k; j++) { const t = j / k, sag = Math.sin(t * Math.PI) * Math.min(0.22, L * 0.05), [wx, wz] = at(f, a[0] + (c[0] - a[0]) * t, a[2] + (c[2] - a[2]) * t); b.ball(wx, f.y + a[1] + (c[1] - a[1]) * t - sag, wz, 0.03, 0.042, 0.03, cs[n % cs.length], K.bulb, { seg: 5, lump: 0, r: ((n * 7) % 10) / 10 }); n++; }
    }
  },
  gift(b, f, { paper = 'red', x = 0, z = 0, y = 0, w = 0.36, d = 0.3, hh = 0.22 } = {}) {
    const p = col(PAPERS[paper] ?? paper), r = paper === 'cream' ? RED : GOLD;
    b.box(f, x, z, w, d, y, y + hh, p, K.paint); b.box(f, x, z, w + 0.006, 0.05, y, y + hh + 0.006, r, K.cloth); b.box(f, x, z, 0.05, d + 0.006, y, y + hh + 0.006, r, K.cloth);
    const [wx, wz] = at(f, x, z);
    for (const k of [-1, 1]) b.ball(wx + k * 0.05, f.y + y + hh + 0.04, wz, 0.06, 0.035, 0.035, r, K.cloth, { seg: 6, lump: 0 });
  },
  crate(b, f, { x = 0, z = 0, w = 0.8, d = 0.55, hh = 0.45, y = 0 } = {}) { b.box(f, x, z, w, d, y, y + hh, WOOD, K.wood, { topColour: col('#5b3f28') }); for (const k of [-1, 1]) b.box(f, x + (k * w) / 2, z, 0.05, d + 0.04, y, y + hh + 0.03, col('#5b3f28'), K.wood); },
  /** The stones he laid, one for each morning. */
  cairn(b, f, { n = 5 } = {}) { let y = 0; for (let i = 0; i < n; i++) { const r = 0.24 - i * 0.034; b.ball(f.x + Math.sin(i * 5) * 0.03, f.y + y + r * 0.42, f.z + Math.cos(i * 3) * 0.03, r, r * 0.46, r * 0.86, col(i % 2 ? '#9c8d77' : '#857a6a'), K.rock, { seg: 8, lump: 0.14, seed: i * 3 + n }); y += r * 0.78; } },
  log(b, f, { len = 7.5 } = {}) { const n = 9; for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * len, [wx, wz] = at(f, x, 0.12 * Math.sin(i)); b.ball(wx, f.y + 0.32, wz, 0.55, 0.34 - i * 0.012, 0.34, col('#5a4736'), K.bark, { seg: 8, lump: 0.1, seed: i }); } for (let i = 0; i < 10; i++) { const [wx, wz] = at(f, len * (0.12 + i * 0.05), Math.sin(i * 2.4) * 0.9); b.tube(wx, f.y + 0.3, f.y + 1.2 + (i % 3) * 0.4, wz, 0.06, 0.015, 4, col('#5a4736'), K.bark, { lean: [Math.sin(i * 1.7) * 0.7, Math.cos(i * 2.9) * 0.7] }); b.ball(wx + Math.sin(i * 1.7) * 0.6, f.y + 1.2 + (i % 3) * 0.3, wz + Math.cos(i * 2.9) * 0.6, 0.5, 0.36, 0.5, col('#46552f'), K.leaf, { seg: 6, seed: i }); } },
  switchbox(b, f, { on = false, marks = 1 } = {}) { b.box(f, 0, 0, 0.5, 0.22, 0.75, 1.55, col('#6e7a72'), K.metal); b.box(f, 0, 0, 0.1, 0.1, 0, 0.75, IRON, K.metal); for (let i = 0; i < marks; i++) b.box(f, -0.13 + i * 0.13, 0.115, 0.05, 0.02, 1.3, 1.46, WHITE, K.paint); b.box(f, 0, 0.14, 0.07, 0.08, on ? 1.06 : 0.9, on ? 1.22 : 1.06, on ? col('#86d39a') : RED, on ? K.bulb : K.paint, { r: 0.2 }); },
  ornament(b, f, { c = '#d8a73a', y = 0.16 } = {}) { b.ball(f.x, f.y + y, f.z, 0.1, 0.1, 0.1, col(c), K.bulb, { seg: 9, lump: 0, r: 0.15 }); b.box(f, 0, 0, 0.04, 0.04, y + 0.09, y + 0.14, GOLD, K.metal); },
  snowman(b, f) { for (const [y, r] of [[0.34, 0.4], [0.92, 0.29], [1.34, 0.2]]) b.ball(f.x, f.y + y, f.z, r, r * 0.95, r, col('#e9eef6'), K.cloth, { seg: 12, lump: 0.05, seed: 3 }); const P = (x, z) => at(f, x, z); for (const x of [-0.07, 0.07]) { const [a, c] = P(x, 0.185); b.ball(a, f.y + 1.4, c, 0.022, 0.022, 0.022, IRON, K.rock, { seg: 5 }); } { const [a, c] = P(0, 0.24); b.ball(a, f.y + 1.33, c, 0.03, 0.03, 0.08, col('#d8762a'), K.paint, { seg: 6, lump: 0 }); } b.tube(f.x, f.y + 1.17, f.y + 1.24, f.z, 0.21, 0.2, 12, BLUE, K.cloth); b.tube(f.x, f.y + 1.5, f.y + 1.53, f.z, 0.26, 0.26, 12, IRON, K.cloth, { cap: true }); b.tube(f.x, f.y + 1.53, f.y + 1.76, f.z, 0.16, 0.17, 12, IRON, K.cloth, { cap: true }); },
  bed(b, f, { c = '#1d2b5c' } = {}) { b.tube(f.x, f.y, f.y + 0.06, f.z, 0.55, 0.55, 18, WHITE, K.cloth, { cap: true }); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; if (a > 1.2 && a < 1.94) continue; b.ball(f.x + Math.cos(a) * 0.54, f.y + 0.13, f.z + Math.sin(a) * 0.54, 0.13, 0.13, 0.13, col(c), K.cloth, { seg: 6, lump: 0.05 }); } },
  ball(b, f, { c = '#d0506a', y = 0.05 } = {}) { b.ball(f.x, f.y + y, f.z, 0.05, 0.05, 0.05, col(c), K.cloth, { seg: 9, lump: 0 }); },
  gate(b, f, { on = true, w = 6 } = {}) { for (const k of [-1, 1]) { b.box(f, (k * w) / 2, 0, 0.12, 0.12, 0, 1.5, WHITE, K.paint); b.box(f, (k * w) / 2, 0, 0.2, 0.2, 1.5, 1.72, on ? WARM : SILVER, on ? K.bulb : K.paint, { r: 0.1 }); } },
  sit() {},
};

/** Puts props in the world and takes them away: g.prop(name, { x, z, y, yaw, ...options }) → { mesh, remove, redo }. */
export function addProps(g) {
  const mat = g.cells.material;
  const all = new Set();
  g.build = (fn, { x, z, y = null, yaw = 0, solid = null, space = null } = {}) => {
    const make = (f) => { const b = new Batch(); f(b, frame({ x: 0, z: 0, yaw: 0 }, 0)); const geo = b.geometry(); geo.computeBoundingSphere(); return geo; };
    const m = new Mesh(make(fn), mat);
    m.castShadow = g.stage.spec.shadows; m.receiveShadow = g.stage.spec.shadows;
    m.position.set(x, y ?? (space ? 0 : g.space.floor(x, z)), z); m.rotation.y = yaw;
    g.scene.add(m);
    let s = null;
    if (solid) { s = { x, z, yaw, h: m.position.y + (solid.h ?? 1), ...(solid.r ? { r: solid.r } : { w: solid.w, d: solid.d }) }; g.extra.add(s); }
    const o = { mesh: m, solid: s, redo: (f) => { m.geometry.dispose(); m.geometry = make(f); }, move: (nx, nz, ny = null) => { m.position.set(nx, ny ?? g.space.floor(nx, nz), nz); if (s) (s.x = nx), (s.z = nz); }, remove: () => { all.delete(o); if (s) g.extra.delete(s); m.removeFromParent(); m.geometry.dispose(); } };
    all.add(o);
    return o;
  };
  g.prop = (name, { x, z, y, yaw = 0, solid = null, space = null, ...opt }) => { const fn = (o2) => (b, f) => PROPS[name](b, f, o2); const o = g.build(fn(opt), { x, z, y, yaw, solid, space }); o.set = (p) => { Object.assign(opt, p); o.redo(fn(opt)); }; return o; };
  g.clearProps = () => { for (const o of [...all]) o.remove(); };
}
void [Group, BufferGeometry, BufferAttribute, LineSegments, LineBasicMaterial];
