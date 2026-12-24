/** Inside the garden house: a living room, a kitchen, a quiet room for music and photographs, and the dogs' room. */
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { Batch, K, col } from './batch.js';
import { frame, local } from './buildings.js';
import { PROPS } from './props.js';

const X = 9000, Z = -9000, H = 2.85;
const F = frame({ x: X, z: Z, yaw: 0 }, 0);
const WALL = col('#c9b594'), STONE = col('#c4ae86'), FLOOR = col('#8a6442'), TILE = col('#b9ad9a'), WHITE = col('#ece4d6'), WOOD = col('#6d4a2e'), DARKW = col('#46301f'), CREAM = col('#d9ccb4'), BLUE = col('#33538f'), IRON = col('#2c2a2b'), WARM = col('#ffcf7a'), GREEN = col('#4a6340');

/** Where each decoration goes, and what can go there. Kept in the save as home[slot] = option. */
export const SLOTS = {
  tree: { name: 'شجرة العيد', options: { classic: 'أحمر وذهبي', roses: 'ورد أزرق', silver: 'فضة وثلج' } },
  door: { name: 'إكليل الباب', options: { pine: 'صنوبر وتوت', roses: 'ورد أزرق' } },
  roof: { name: 'أضوية السطح', options: { warm: 'أبيض دافي', colour: 'ملوّن', cold: 'ثلجي' } },
  porch: { name: 'المدخل', options: { lanterns: 'فوانيس', gifts: 'صناديق هدايا' } },
  gate: { name: 'بوابة الحديقة', options: { warm: 'قوس أضوية دافي', colour: 'قوس ملوّن' } },
  pergola: { name: 'العريشة', options: { warm: 'أضوية متدلية', lanterns: 'فوانيس معلّگة' } },
  yard: { name: 'ساحة الحديقة', options: { snowman: 'رجل ثلج', tree: 'شجرة بالحديقة' } },
  mantel: { name: 'رف الموقد', options: { candles: 'شموع', garland: 'غصن وأضوية' } },
  table: { name: 'الطاولة', options: { candles: 'شموع', roses: 'ورد أزرق' } },
  window: { name: 'الشبابيچ من جوّه', options: { warm: 'أضوية دافية', cold: 'أضوية ثلجية' } },
};

const solids = [];
const S = (cx, cz, w, d, h = 9) => solids.push({ x: X + cx, z: Z + cz, yaw: 0, w, d, h });
const wall = (b, x0, z0, x1, z1, y0 = 0, y1 = H, kind = K.plaster, c = WALL) => { const al = Math.abs(x1 - x0) > Math.abs(z1 - z0), w = al ? Math.abs(x1 - x0) : 0.18, d = al ? 0.18 : Math.abs(z1 - z0); b.box(F, (x0 + x1) / 2, (z0 + z1) / 2, w, d, y0, y1, c, kind); if (y0 < 0.5) S((x0 + x1) / 2, (z0 + z1) / 2, w, d); };

function shell(b) {
  b.box(F, -2.75, 0, 7.9, 10, -0.2, 0, FLOOR, K.wood); b.box(F, 3.95, 0, 5.5, 10, -0.2, 0, TILE, K.paving);
  b.box(F, 0, 0, 13.6, 10.3, H, H + 0.15, WHITE, K.plaster);
  { const [cx, cz, w, d] = [0, 0, 13.4, 10]; b.quad([X - w / 2, H - 0.002, Z - d / 2], [X + w / 2, H - 0.002, Z - d / 2], [X + w / 2, H - 0.002, Z + d / 2], [X - w / 2, H - 0.002, Z + d / 2], WHITE, K.plaster); void cx; void cz; }
  for (const x of [-5, -2.6, -0.2]) b.box(F, x, 2, 0.16, 6, H - 0.17, H, WOOD, K.wood);
  // outer walls
  wall(b, -6.7, 5, -0.6, 5, 0, H, K.stone, STONE); wall(b, 0.6, 5, 6.7, 5, 0, H, K.stone, STONE); wall(b, -0.6, 5, 0.6, 5, 2.25, H, K.stone, STONE);
  wall(b, -6.7, -5, 6.7, -5); wall(b, -6.7, -5, -6.7, 5, 0, H, K.stone, STONE); wall(b, 6.7, -5, 6.7, 5);
  // inner walls with ways through
  wall(b, 1.2, 5, 1.2, 3.4); wall(b, 1.2, 1.6, 1.2, -1); wall(b, 1.2, 3.4, 1.2, 1.6, 2.2, H);
  wall(b, -6.7, -1, -3.6, -1); wall(b, -2.2, -1, 3.2, -1); wall(b, 4.6, -1, 6.7, -1); wall(b, -3.6, -1, -2.2, -1, 2.2, H); wall(b, 3.2, -1, 4.6, -1, 2.2, H);
  wall(b, 0, -1, 0, -5);
  // the front door and the windows, seen from inside
  b.box(F, 0, 5.02, 1.2, 0.08, 0, 2.25, col('#2f4f77'), K.wood); S(0, 5.05, 1.4, 0.2);
  for (const [x, z, s] of [[-4.8, 4.9, -1], [-2.4, 4.9, -1], [2.9, 4.9, -1], [5.1, 4.9, -1]]) b.panel(F, x, z, 0.95, 2.2, 1.3, CREAM, K.window, 0.95, s);
  // the hearth
  b.box(F, -6.3, 2, 0.7, 2.1, 0, 1.2, STONE, K.stone); b.box(F, -6.35, 2, 0.6, 1.3, 1.2, H, STONE, K.stone); b.box(F, -6.22, 2, 0.95, 2.4, 1.2, 1.3, DARKW, K.wood); S(-6.3, 2, 0.95, 2.3);
  b.box(F, -5.94, 2, 0.02, 1.1, 0.12, 0.85, IRON, K.paint);
  for (let i = 0; i < 7; i++) b.ball(X - 5.92, 0.2 + (i % 3) * 0.1, Z + 1.65 + i * 0.12, 0.05, 0.13 + (i % 2) * 0.07, 0.07, col(i % 2 ? '#ff8a34' : '#ffc05a'), K.bulb, { seg: 6, lump: 0.2, seed: i, r: (i * 3 % 10) / 10 });
  // sofa, armchair, low table, rug
  b.box(F, -3.6, 2, 2.9, 2.6, 0, 0.015, col('#5b3a3a'), K.cloth); b.box(F, -3.6, 2, 2.5, 2.2, 0.015, 0.02, col('#a58a5e'), K.cloth);
  b.box(F, -3.6, 3.75, 2.3, 0.85, 0.12, 0.45, BLUE, K.cloth); b.box(F, -3.6, 4.12, 2.3, 0.22, 0.45, 0.92, BLUE, K.cloth); for (const x of [-4.72, -2.48]) b.box(F, x, 3.75, 0.2, 0.85, 0.12, 0.66, BLUE, K.cloth); S(-3.6, 3.85, 2.5, 0.8, 0.9);
  for (const x of [-4.3, -2.9]) b.box(F, x, 3.95, 0.42, 0.14, 0.5, 0.86, CREAM, K.cloth);
  b.box(F, -3.6, 1.9, 1.15, 0.6, 0.34, 0.4, WOOD, K.wood); for (const [x, z] of [[-0.5, -0.24], [0.5, -0.24], [-0.5, 0.24], [0.5, 0.24]]) b.box(F, -3.6 + x, 1.9 + z, 0.06, 0.06, 0, 0.34, DARKW, K.wood); S(-3.6, 1.9, 1.2, 0.65, 0.5);
  // a dining table and chairs
  b.box(F, -0.5, 0.4, 1.5, 0.85, 0.72, 0.77, WOOD, K.wood); for (const [x, z] of [[-0.65, -0.33], [0.65, -0.33], [-0.65, 0.33], [0.65, 0.33]]) b.box(F, -0.5 + x, 0.4 + z, 0.07, 0.07, 0, 0.72, DARKW, K.wood); S(-0.5, 0.4, 1.55, 0.9, 0.8);
  for (const k of [-1, 1]) { const z = 0.4 + k * 0.72; b.box(F, -0.5, z, 0.44, 0.42, 0.42, 0.46, WOOD, K.wood); b.box(F, -0.5, z + k * 0.2, 0.44, 0.04, 0.46, 0.95, WOOD, K.wood); for (const [x, q] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) b.box(F, -0.5 + x, z + q, 0.04, 0.04, 0, 0.42, DARKW, K.wood); S(-0.5, z, 0.46, 0.46, 0.9); }
  // kitchen: counters round two sides, stove, sink, shelves
  b.box(F, 4.1, -0.62, 4.9, 0.62, 0, 0.88, col('#7d8f86'), K.wood, { topColour: CREAM, topKind: K.plaster }); b.box(F, 6.33, 2.2, 0.62, 5, 0, 0.88, col('#7d8f86'), K.wood, { topColour: CREAM, topKind: K.plaster }); S(5.6, -0.62, 1.9, 0.7, 0.9); S(2.2, -0.62, 1.8, 0.7, 0.9); S(6.33, 2.2, 0.7, 5, 0.9);
  b.box(F, 6.3, 1.7, 0.6, 0.62, 0.88, 0.93, IRON, K.metal); for (const [x, z] of [[-0.13, -0.15], [0.13, -0.15], [-0.13, 0.15], [0.13, 0.15]]) b.tube(X + 6.3 + x, 0.93, 0.945, Z + 1.7 + z, 0.09, 0.09, 10, col('#4a4648'), K.metal, { cap: true });
  b.tube(X + 6.17, 0.945, 1.09, Z + 1.55, 0.085, 0.085, 12, col('#b9bfc4'), K.metal, { cap: true }); b.box(F, 6.34, 3.2, 0.42, 0.6, 0.8, 0.885, col('#aeb6ba'), K.metal);
  for (const y of [1.55, 1.95]) b.box(F, 6.5, 2.3, 0.28, 2.6, y, y + 0.04, WOOD, K.wood); for (let i = 0; i < 12; i++) { const y = i % 2 ? 1.59 : 1.99; b.tube(X + 6.5, y, y + 0.16 + (i % 3) * 0.04, Z + 1.15 + i * 0.2, 0.052, 0.048, 9, col(['#a8553c', '#d9ccb0', '#4f6b7a', '#c98f3e'][i % 4]), K.paint, { cap: true }); }
  b.box(F, 5.9, 4.5, 0.75, 0.75, 0, 1.75, WHITE, K.paint); S(5.9, 4.5, 0.8, 0.8);
  // the quiet room: a piano, a shelf of books, a chair by the lamp
  b.box(F, -5.2, -4.62, 1.5, 0.55, 0, 1.2, DARKW, K.wood); b.box(F, -5.2, -4.24, 1.4, 0.26, 0.66, 0.74, DARKW, K.wood); b.box(F, -5.2, -4.2, 1.28, 0.15, 0.74, 0.755, WHITE, K.paint); for (let i = 0; i < 17; i++) b.box(F, -5.8 + i * 0.075, -4.235, 0.028, 0.09, 0.755, 0.77, IRON, K.paint); b.box(F, -5.2, -3.7, 0.7, 0.3, 0.42, 0.48, DARKW, K.wood); for (const x of [-0.28, 0.28]) b.box(F, -5.2 + x, -3.7, 0.05, 0.26, 0, 0.42, DARKW, K.wood); S(-5.2, -4.5, 1.55, 0.85, 1.2); S(-5.2, -3.7, 0.7, 0.3, 0.5);
  b.box(F, -0.35, -3, 0.34, 2.6, 0, 2.1, WOOD, K.wood); S(-0.35, -3, 0.4, 2.6); for (let y = 0; y < 5; y++) for (let i = 0; i < 20; i++) b.box(F, -0.53, -4.18 + i * 0.124, 0.05, 0.09, 0.1 + y * 0.4, 0.34 + y * 0.4 + ((i * 7) % 5) * 0.012, col(['#7b3b32', '#33538f', '#8a7446', '#3f5c46', '#5a4666'][(i * 3 + y) % 5]), K.cloth);
  // the dogs' room: a bench of toys
  b.box(F, 6.2, -3.6, 0.7, 1.6, 0, 0.5, WOOD, K.wood); S(6.2, -3.6, 0.75, 1.65, 0.5); for (const [x, z, c] of [[0.02, -0.4, '#d0506a'], [-0.1, 0.1, '#4d7dff'], [0.1, 0.5, '#e2b34a']]) b.ball(X + 6.2 + x, 0.58, Z - 3.6 + z, 0.08, 0.08, 0.08, col(c), K.cloth, { seg: 9, lump: 0 });
  // hanging lamps
  for (const [x, z] of [[-3.6, 2], [-0.5, 0.4], [3.9, 1.8], [-3.4, -3], [3.2, -3]]) { b.tube(X + x, 2.35, H, Z + z, 0.008, 0.008, 4, IRON, K.metal); b.tube(X + x, 2.16, 2.36, Z + z, 0.2, 0.07, 12, CREAM, K.cloth); b.ball(X + x, 2.17, Z + z, 0.06, 0.06, 0.06, WARM, K.bulb, { seg: 7, lump: 0, r: 0 }); }
}

function dressing(b, home, gifts = {}, items = []) {
  const at = (x, z, yaw = 0, y = 0) => { const [wx, wz] = local(F, x, z); return frame({ x: wx, z: wz, yaw }, y); };
  if (home.tree) PROPS.tree(b, at(-5.7, 0.15), { look: home.tree, s: 1.02 });
  if (!gifts.opened) Object.entries({ ryan: [-5.0, 0.45], anji: [-5.15, -0.3], snooki: [-4.75, 0.1], husky: [-5.45, 0.85] }).forEach(([k, [x, z]], i) => { if (gifts[k]) PROPS.gift(b, at(x, z, i * 0.7), { paper: String(gifts[k]).split('|')[1], w: 0.3 + i * 0.03, hh: 0.17 + (i % 2) * 0.09 }); });
  if (items.includes('musicbox')) { b.box(F, -5.75, -4.55, 0.2, 0.15, 1.2, 1.31, DARKW, K.wood); b.box(F, -5.75, -4.62, 0.2, 0.02, 1.31, 1.44, DARKW, K.wood); b.ball(X - 5.75, 1.36, Z - 4.55, 0.025, 0.05, 0.025, col('#d8a73a'), K.metal, { seg: 6, lump: 0 }); }
  if (home.mantel === 'candles') for (let i = 0; i < 5; i++) { const z = 1.2 + i * 0.4, h = 0.1 + (i % 3) * 0.06; b.tube(X - 6.1, 1.3, 1.3 + h, Z + z, 0.03, 0.03, 8, WHITE, K.plaster, { cap: true }); b.ball(X - 6.1, 1.34 + h, Z + z, 0.014, 0.032, 0.014, WARM, K.bulb, { seg: 5, lump: 0, r: i / 5 }); }
  if (home.mantel === 'garland') { for (let i = 0; i < 18; i++) b.ball(X - 5.82, 1.24 - Math.abs(Math.sin(i * 0.52)) * 0.09, Z + 0.9 + i * 0.13, 0.07, 0.06, 0.09, col('#1f3d29'), K.leaf, { seg: 6, seed: i }); PROPS.string(b, F, { pts: [[-5.76, 1.27, 0.9], [-5.76, 1.27, 2], [-5.76, 1.27, 3.1]], look: 'warm', every: 0.2 }); }
  if (home.table === 'candles') for (const k of [-0.16, 0, 0.16]) { b.tube(X - 0.5 + k, 0.77, 0.96 + (k ? 0 : 0.07), Z + 0.4, 0.022, 0.02, 7, WHITE, K.plaster, { cap: true }); b.ball(X - 0.5 + k, 1.0 + (k ? 0 : 0.07), Z + 0.4, 0.013, 0.03, 0.013, WARM, K.bulb, { seg: 5, lump: 0, r: k + 0.3 }); }
  if (home.table === 'roses') { b.tube(X - 0.5, 0.77, 0.95, Z + 0.4, 0.05, 0.065, 10, WHITE, K.plaster); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + (i / 9) * 0.1; b.tube(X - 0.5, 0.9, 1.08 + (i % 3) * 0.03, Z + 0.4, 0.007, 0.006, 3, GREEN, K.leaf, { lean: [Math.cos(a) * r, Math.sin(a) * r] }); b.ball(X - 0.5 + Math.cos(a) * r, 1.1 + (i % 3) * 0.03, Z + 0.4 + Math.sin(a) * r, 0.042, 0.038, 0.042, col('#2d57c4'), K.cloth, { seg: 6, lump: 0.3, seed: i }); } }
  if (home.window) for (const x of [-4.8, -2.4, 2.9, 5.1]) PROPS.string(b, F, { pts: [[x - 0.7, 2.3, 4.8], [x, 2.22, 4.8], [x + 0.7, 2.3, 4.8]], look: home.window, every: 0.14 });
  // both dogs' beds, in the colours she picked
  PROPS.bed(b, at(1.6, -3.9), { c: home.bedS || '#1d2b5c' }); PROPS.bed(b, at(3.4, -4.1), { c: home.bedH || '#a52a50' });
}
export const HOME_COLOURS = { navy: '#1d2b5c', rose: '#a52a50', green: '#2f5a3c', gold: '#a8843f', grey: '#6d7078' };

/** Outside: what she chose for the garden and the front of the house (in the garden's own frame). */
export function gardenDressing(b, home) {
  const O = frame({ x: 0, z: 0, yaw: 0 }, 0);
  const at = (x, z, yaw = 0) => frame({ x, z, yaw }, 0.05);
  if (home.door) PROPS.wreath(b, at(0, -9.9), { look: home.door });
  if (home.roof) { PROPS.string(b, O, { pts: [[-7, 3.95, -9.9], [-3.5, 3.95, -9.9], [0, 3.95, -9.9], [3.5, 3.95, -9.9], [7, 3.95, -9.9]], look: home.roof, every: 0.26 }); PROPS.string(b, O, { pts: [[-6.7, 6.25, -11.4], [-2.6, 6.25, -11.4], [1.5, 6.25, -11.4]], look: home.roof, every: 0.3 }); for (let i = 0; i < 12; i++) PROPS.string(b, O, { pts: [[-6.4 + i * 1.16, 3.8, -9.86], [-6.4 + i * 1.16, 3.35 - (i % 3) * 0.14, -9.86]], look: home.roof, every: 0.13 }); }
  if (home.porch === 'lanterns') for (const [x, z] of [[-2.4, -7.7], [-1.9, -8.0], [2.4, -7.7], [1.9, -8.0]]) PROPS.lantern(b, frame({ x, z, yaw: 0.4 }, 0.12), { s: 1.05 });
  if (home.porch === 'gifts') for (const [x, z, p] of [[-2.5, -8.2, 'red'], [-2.05, -7.95, 'blue'], [2.5, -8.2, 'green'], [2.2, -7.85, 'cream']]) PROPS.gift(b, frame({ x, z, yaw: x }, 0.12), { paper: p });
  if (home.gate) { const pts = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); pts.push([-Math.cos(a) * 1.6, 2.35 + Math.sin(a) * 1.05, 20]); } PROPS.string(b, O, { pts, look: home.gate, every: 0.13 }); for (let i = 0; i <= 14; i++) { const a = Math.PI * (i / 14); b.ball(-Math.cos(a) * 1.6, 2.33 + Math.sin(a) * 1.05, 20, 0.1, 0.09, 0.1, col('#1f3d29'), K.leaf, { seg: 6, seed: i }); } }
  if (home.pergola === 'warm') for (let i = 0; i < 6; i++) PROPS.string(b, O, { pts: [[-15, 2.68, -9.2 + i * 1.04], [-12.3, 2.5, -9.2 + i * 1.04], [-9.6, 2.68, -9.2 + i * 1.04]], look: 'warm', every: 0.27 });
  if (home.pergola === 'lanterns') for (let i = 0; i < 6; i++) { const f = frame({ x: -14.2 + (i % 3) * 1.9, z: -7.9 + Math.floor(i / 3) * 2.2, yaw: i }, 1.95 - (i % 2) * 0.12); PROPS.lantern(b, f, {}); b.tube(f.x, f.y + 0.46, 2.75, f.z, 0.006, 0.006, 3, IRON, K.metal); }
  if (home.lantern) { PROPS.lantern(b, frame({ x: -12.3, z: -5.4, yaw: 0.3 }, 1.72), { s: 1.25 }); b.tube(-12.3, 2.28, 2.75, -5.4, 0.006, 0.006, 3, IRON, K.metal); }
  if (home.yard === 'snowman') PROPS.snowman(b, at(5.6, 9.5, -0.6));
  if (home.yard === 'tree') PROPS.tree(b, at(6.6, 6.5), { look: 'classic', s: 1.7 });
}

/** The rooms, ready to walk into: built on the way in, given back on the way out. */
export function createHome(g) {
  let group = null, dress = null, family = null, textures = [];
  const mat = g.cells.material;
  const mesh = (fn) => { const b = new Batch(); fn(b); const m = new Mesh(b.geometry(), mat); m.castShadow = false; m.receiveShadow = false; return m; };
  const picture = (draw, w, h, x, y, z, yaw) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round((512 * h) / w); const ctx = c.getContext('2d'); if (ctx) draw(ctx, c.width, c.height); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: t })); m.material.color.setScalar(0.72); m.position.set(X + x, y, Z + z); m.rotation.y = yaw; textures.push(m); return m; };
  const home = {
    name: 'home', X, Z, slots: SLOTS,
    floor: () => 0, height: () => 0, ceiling: H,
    *solids() { yield* solids; if (g.w.home.tree) yield { x: X - 5.7, z: Z + 0.15, r: 0.62, h: 2 }; },
    lamps: [[X - 5.4, Z + 2, 5, 1.5, 0.7], [X - 0.5, Z + 0.4, 5, 0.9, 2], [X + 3.9, Z + 1.8, 5, 1.1, 2], [X - 3.4, Z - 3, 5, 0.9, 2]],
    at: (x, z) => [X + x, Z + z],
    open() {
      if (group) return;
      solids.length = 0;
      group = new Group();
      group.add(mesh(shell));
      g.scene.add(group);
      home.redress();
      home.pictures();
    },
    redress() { if (!group) return; dress?.geometry.dispose(); dress?.removeFromParent(); dress = mesh((b) => dressing(b, g.w.home, g.w.gifts, g.w.items)); group.add(dress); },
    /** The photographs she took, on the wall of the quiet room; the family picture above the hearth. */
    pictures() {
      if (!group) return;
      for (const m of textures) (m.geometry.dispose(), m.material.map.dispose(), m.material.dispose(), m.removeFromParent());
      textures = [];
      const shots = (g.album?.() ?? []).slice(-6);
      for (let i = 0; i < 6; i++) { const s = shots[i]; group.add(picture((c, w, h) => { c.fillStyle = '#efe7d8'; c.fillRect(0, 0, w, h); if (s?.img) c.drawImage(s.img, 14, 14, w - 28, h - 28); else { c.fillStyle = '#cfc4ae'; c.fillRect(14, 14, w - 28, h - 28); } }, 0.78, 0.48, -5.95 + (i % 3) * 0.95, i < 3 ? 1.98 : 1.42, -4.89, 0)); }
      const hearth = (k) => picture((c, w, h) => { c.fillStyle = '#5b3f28'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9dfcb'; c.fillRect(16, 16, w - 32, h - 32); if (k) { const r = Math.min((w - 48) / k.width, (h - 48) / k.height); c.drawImage(k, (w - k.width * r) / 2, (h - k.height * r) / 2, k.width * r, k.height * r); } else { c.fillStyle = '#b7a789'; c.fillRect(28, 28, w - 56, h - 56); c.fillStyle = '#8d7c5e'; for (let i = 0; i < 9; i++) c.fillRect(28 + (i * (w - 56)) / 9, 28, 3 + (i % 3) * 3, h - 56); } }, 1.05, 0.72, -5.99, 2.02, 2, Math.PI / 2);
      const own = g.keepsakeImg?.(); group.add(hearth(null)); family = own ? hearth(own) : null; if (family) { family.position.x += 0.002; group.add(family); }
    },
    /** While a picture of the game is taken the frame stands empty: the photograph in it was promised to stay out of everything. */
    veil(on) { if (family) family.visible = !on; },
    close() { if (!group) return; for (const m of textures) (m.material.map.dispose(), m.material.dispose()); textures = []; group.traverse((o) => o.geometry?.dispose()); group.removeFromParent(); group = null; dress = null; family = null; },
    get isOpen() { return Boolean(group); },
  };
  return home;
}
