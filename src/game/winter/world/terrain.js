/**
 * The lie of the land: a plain in the south, Alqosh climbing gently to the foot of its mountain, and the mountain itself
 * to the north-east. The shape is drawn by hand from the real arrangement (town below, monastery on the mountain); the
 * heights are not surveyed. Smooth under the roads, broken and rocky where nobody drives.
 */
import { SITES } from './places.js';
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
  const f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g;
}
/** 0 on the plain … 1 up on the mountain. */
export const mountain = (x, z) => {
  const foot = -1080 + 170 * Math.sin(x / 760 + 0.6) - 0.12 * (x - 600);
  return smooth(foot, foot - 1500, z);
};
function raw(x, z) {
  const m = mountain(x, z);
  let h = 40 * smooth(620, -1080, z);
  h += (noise2(x / 210, z / 210) - 0.5) * 5 + (noise2(x / 620 + 9, z / 620) - 0.5) * 9 * smooth(500, 1500, z);
  if (m > 0) {
    const ridge = 1 - Math.abs(noise2(x / 330 + 40, z / 330) * 2 - 1);
    h += 300 * m * (0.7 + 0.45 * ridge) + smooth(0.02, 0.2, m) * ((noise2(x / 75, z / 75) - 0.5) * 17);
  }
  return h;
}
/** Levelled ground under the special places, blended into the land around them. */
const flats = Object.values(SITES).filter((s) => s.kind !== 'cliff').map((s) => ({ x: s.x, z: s.z, r: s.r, y: raw(s.x, s.z) }));
function shape(x, z) {
  let h = raw(x, z);
  for (const f of flats) {
    const dx = x - f.x, dz = z - f.z;
    if (Math.abs(dx) > f.r + 16 || Math.abs(dz) > f.r + 16) continue;
    const d = Math.hypot(dx, dz);
    if (d < f.r + 16) h += (f.y - h) * smooth(f.r + 16, f.r + 1, d);
  }
  return h;
}
/**
 * The ground is a net of 8 m squares, and this reads the net itself, so what is drawn, driven on and stood on is one
 * surface. Knots are worked out once, when first needed.
 */
export const STEP = 8;
const knots = new Map();
function knot(i, j) {
  const k = i * 65536 + j;
  let v = knots.get(k);
  if (v === undefined) knots.set(k, (v = shape(i * STEP, j * STEP)));
  return v;
}
export function height(x, z) {
  const gx = x / STEP, gz = z / STEP, i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j;
  const b = knot(i + 1, j), c = knot(i, j + 1);
  if (u + v <= 1) { const a = knot(i, j); return a + (b - a) * u + (c - a) * v; }
  const d = knot(i + 1, j + 1);
  return d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const E = 5;
export function slope(x, z, out = [0, 1, 0]) {
  const a = height(x - E, z) - height(x + E, z), b = height(x, z - E) - height(x, z + E);
  const l = Math.hypot(a, 2 * E, b);
  out[0] = a / l; out[1] = (2 * E) / l; out[2] = b / l;
  return out;
}
