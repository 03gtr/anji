/** Inside the garage by the garden house: six bays, a workbench, and light enough to walk round every car. */
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { Batch, K, col } from './batch.js';
import { frame } from './buildings.js';
import { CARS } from '../vehicles/drive.js';
import { FLEET, INFO } from '../vehicles/fleet.js';

const X = 9000, Z = -9300, H = 4.1, W = 26, D = 18;
const F = frame({ x: X, z: Z, yaw: 0 }, 0);
const STONE = col('#b9a988'), PLASTER = col('#d6ccba'), FLOOR = col('#8c8f92'), LINE = col('#e8e2d2'), WOOD = col('#6d4a2e'), IRON = col('#2c2a2b'), WARM = col('#fff0d4'), RED = col('#8f2f2a'), RUBBER = col('#1c1c1d'), STEEL = col('#9aa1a7');

/** Where each car stands: [x, z, yaw] in the room. Three with their backs to each long wall, noses to the aisle. */
export const BAYS = Object.fromEntries(FLEET.map((id, i) => { const back = i < 3; return [id, [((i % 3) - 1) * 7.8, back ? -4.9 : 4.9, back ? 0.3 : Math.PI + 0.3]]; }));
export const DOOR = [-W / 2 + 1.1, 0];

const solids = [];
const S = (cx, cz, w, d, h = 9) => solids.push({ x: X + cx, z: Z + cz, yaw: 0, w, d, h });

function shell(b) {
  b.box(F, 0, 0, W, D, -0.2, 0, FLOOR, K.plaster);
  b.quad([X - W / 2, H, Z - D / 2], [X + W / 2, H, Z - D / 2], [X + W / 2, H, Z + D / 2], [X - W / 2, H, Z + D / 2], PLASTER, K.plaster);
  for (const [cx, cz, w, d] of [[0, -D / 2, W, 0.3], [0, D / 2, W, 0.3], [-W / 2, 0, 0.3, D], [W / 2, 0, 0.3, D]]) { b.box(F, cx, cz, w, d, 0, 1.3, STONE, K.stone); b.box(F, cx, cz, w, d, 1.3, H, PLASTER, K.plaster); S(cx, cz, w + 0.3, d + 0.3); }
  for (const x of [-8.6, -4.3, 0, 4.3, 8.6]) b.box(F, x, 0, 0.18, D, H - 0.32, H - 0.02, WOOD, K.wood);
  // the way in for people, and the wide door the cars go out by
  b.box(F, -W / 2 + 0.17, 0, 0.08, 1.2, 0, 2.2, col('#2f4f77'), K.wood); b.box(F, -W / 2 + 0.18, 0, 0.06, 1.44, 2.2, 2.34, WOOD, K.wood);
  for (let i = 0; i < 9; i++) b.box(F, W / 2 - 0.19, 0, 0.07, 5.4, i * 0.34, i * 0.34 + 0.325, col('#5b6d7d'), K.metal);
  // painted bays
  for (const [x, z] of Object.values(BAYS)) { for (const k of [-1, 1]) b.box(F, x + k * 3.6, z + Math.sign(z) * 0.4, 0.08, 6.2, 0, 0.004, LINE, K.plaster); b.box(F, x, z + Math.sign(z) * 3.5, 7.28, 0.08, 0, 0.004, LINE, K.plaster); }
  // light: long tubes across the aisle and over the bays
  for (const x of [-7.8, 0, 7.8]) for (const z of [-4.6, 0, 4.6]) { b.box(F, x, z, 2.6, 0.16, H - 0.62, H - 0.55, IRON, K.metal); b.box(F, x, z, 2.5, 0.1, H - 0.66, H - 0.62, WARM, K.bulb, { r: 0 }); for (const k of [-1, 1]) b.tube(X + x + k * 1.1, H - 0.56, H - 0.3, Z + z, 0.008, 0.008, 4, IRON, K.metal); }
  // the workbench and what hangs over it
  const wx = W / 2 - 0.62;
  for (const zz of [-6.4]) {
    b.box(F, wx, zz, 0.8, 3.6, 0.84, 0.92, WOOD, K.wood); for (const k of [-1.6, 0, 1.6]) b.box(F, wx, zz + k, 0.7, 0.1, 0, 0.84, WOOD, K.wood); S(wx, zz, 0.9, 3.7, 1);
    b.box(F, W / 2 - 0.2, zz, 0.05, 3.4, 1.25, 2.5, col('#3f4a52'), K.wood);
    for (let i = 0; i < 9; i++) b.box(F, W / 2 - 0.24, zz - 1.5 + i * 0.37, 0.03, 0.05 + (i % 3) * 0.02, 1.5 + (i % 2) * 0.12, 2.1 + ((i * 5) % 4) * 0.08, i % 4 === 1 ? RED : STEEL, i % 4 === 1 ? K.paint : K.metal);
    b.box(F, wx, zz - 1.1, 0.4, 0.62, 0.92, 1.2, RED, K.paint); b.box(F, wx, zz + 0.6, 0.24, 0.3, 0.92, 1.1, col('#3a5f8a'), K.paint);
  }
  // tyres, a jack, cans
  for (const [x, z, n] of [[-12.1, -7.9, 4], [-11.2, -8.1, 3], [12.1, 7.9, 4]]) { for (let i = 0; i < n; i++) b.tube(X + x, i * 0.24, i * 0.24 + 0.22, Z + z, 0.36, 0.36, 18, RUBBER, K.cloth, { cap: true }); solids.push({ x: X + x, z: Z + z, r: 0.42, h: n * 0.24 }); }
  for (const [x, z, c] of [[-12.3, 7.6, '#8f2f2a'], [-12.25, 7.0, '#3a5f8a'], [-11.7, 7.95, '#6a6d3a']]) b.box(F, x, z, 0.34, 0.24, 0, 0.42, col(c), K.paint);
}
/** A plate on the floor in front of each bay: its name and what it is. */
function plate(id) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  if (x) {
    x.fillStyle = '#1a2036'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#ffb454'; x.fillRect(0, 120, 512, 8);
    x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#f6f1e7'; x.font = '700 52px "Baloo Bhaijaan 2", Tahoma, sans-serif'; x.fillText(CARS[id].name, 256, 62);
    x.fillStyle = 'rgba(246,241,231,.72)'; x.font = '500 30px "Baloo Bhaijaan 2", Tahoma, sans-serif'; x.fillText(INFO[id].type, 256, 102);
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return new Mesh(new PlaneGeometry(2.4, 0.6), new MeshBasicMaterial({ map: t }));
}

/** Built on the way in, given back on the way out. `parked()`: the solids of the cars that stand in it. */
export function createGarage(g, parked) {
  let group = null;
  return {
    name: 'garage', X, Z, floor: () => 0, height: () => 0, ceiling: H,
    *solids() { yield* solids; yield* parked(); },
    lamps: [[X, Z, 12, 3, 3.3], [X - 7.8, Z, 11, 2.6, 3.3], [X + 7.8, Z, 11, 2.6, 3.3], [X, Z - 4.6, 11, 2.2, 3.3]],
    at: (x, z) => [X + x, Z + z],
    open() {
      if (group) return;
      solids.length = 0;
      const b = new Batch(); shell(b);
      group = new Group();
      const m = new Mesh(b.geometry(), g.cells.material); m.castShadow = m.receiveShadow = false; group.add(m);
      for (const [id, [x, z]] of Object.entries(BAYS)) { const p = plate(id), s = Math.sign(z); p.position.set(X + x, 0.012, Z + z - s * 3.35); p.rotation.set(-Math.PI / 2, s > 0 ? Math.PI : 0, 0, 'YXZ'); group.add(p); }
      g.scene.add(group);
    },
    close() { if (!group) return; group.traverse((o) => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); group.removeFromParent(); group = null; },
    get isOpen() { return Boolean(group); },
  };
}
