/** Collects many small shapes into one mesh. Every vertex says what it is made of (`aKind`); the shader draws the rest. */
import { BufferAttribute, BufferGeometry } from 'three';

export const K = { plaster: 0, stone: 1, block: 2, metal: 3, wood: 4, window: 5, paint: 6, road: 10, dirt: 11, paving: 12, curb: 13, ground: 14, leaf: 20, bark: 21, rock: 22, lamp: 30, bulb: 31, cloth: 32 };
const rgb = new Map();
export function col(h) {
  let c = rgb.get(h);
  if (!c) { const n = parseInt(h.slice(1), 16); c = [((n >> 16) / 255) ** 2.2, (((n >> 8) & 255) / 255) ** 2.2, ((n & 255) / 255) ** 2.2]; rgb.set(h, c); }
  return c;
}
export class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.k = []; this.i = []; }
  get size() { return this.p.length / 3; }
  vert(x, y, z, nx, ny, nz, u, v, c, kind, r = 0) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); this.k.push(kind, r);
    return this.size - 1;
  }
  /** Four corners counter-clockwise seen from outside; uv in metres (w along a→b, h along b→c). */
  quad(a, b, c, d, colour, kind, r = 0, uv = null) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const w = Math.hypot(ux, uy, uz), h = Math.hypot(vx, vy, vz);
    const [u0, v0, u1, v1] = uv ?? [0, 0, w, h];
    const s = this.size;
    this.vert(...a, nx, ny, nz, u0, v0, colour, kind, r); this.vert(...b, nx, ny, nz, u1, v0, colour, kind, r);
    this.vert(...c, nx, ny, nz, u1, v1, colour, kind, r); this.vert(...d, nx, ny, nz, u0, v1, colour, kind, r);
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  /** A box in a turned frame: f = { x, y, z, s: sin yaw, c: cos yaw }; centre (cx, cz) and sizes in that frame, y0…y1. */
  box(f, cx, cz, w, d, y0, y1, colour, kind, { r = 0, top = true, topColour = colour, topKind = kind, sides = 15 } = {}) {
    const P = (lx, y, lz) => [f.x + lx * f.c + lz * f.s, f.y + y, f.z - lx * f.s + lz * f.c];
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    if (sides & 1) this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), colour, kind, r);
    if (sides & 2) this.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), colour, kind, r);
    if (sides & 4) this.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), colour, kind, r);
    if (sides & 8) this.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), colour, kind, r);
    if (top) this.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), topColour, topKind, r);
  }
  /** A panel on the front of a frame's wall (z = the wall's plane, pushed out a little); uv 0…1. */
  panel(f, cx, z, y0, y1, w, colour, kind, r = 0, side = 1) {
    const P = (lx, y, lz) => [f.x + lx * f.c + lz * f.s, f.y + y, f.z - lx * f.s + lz * f.c];
    const o = 0.025 * side;
    if (side > 0) this.quad(P(cx - w / 2, y0, z + o), P(cx + w / 2, y0, z + o), P(cx + w / 2, y1, z + o), P(cx - w / 2, y1, z + o), colour, kind, r, [0, 0, 1, 1]);
    else this.quad(P(cx + w / 2, y0, z + o), P(cx - w / 2, y0, z + o), P(cx - w / 2, y1, z + o), P(cx + w / 2, y1, z + o), colour, kind, r, [0, 0, 1, 1]);
  }
  /** An upright round thing: radius r0 at the bottom, r1 at the top. */
  tube(x, y0, y1, z, r0, r1, n, colour, kind, { r = 0, cap = false, lean = [0, 0] } = {}) {
    const s = this.size;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
      this.vert(x + c * r0, y0, z + q * r0, c, (r0 - r1) / Math.max(0.01, y1 - y0), q, (i / n) * r0 * 6.28, 0, colour, kind, r);
      this.vert(x + c * r1 + lean[0], y1, z + q * r1 + lean[1], c, (r0 - r1) / Math.max(0.01, y1 - y0), q, (i / n) * r0 * 6.28, y1 - y0, colour, kind, r);
    }
    for (let i = 0; i < n; i++) { const k = s + i * 2; this.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    if (cap) { const m = this.vert(x + lean[0], y1, z + lean[1], 0, 1, 0, 0, 0, colour, kind, r); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; const p = this.vert(x + Math.cos(a) * r1 + lean[0], y1, z + Math.sin(a) * r1 + lean[1], 0, 1, 0, 0, 0, colour, kind, r), q = this.vert(x + Math.cos(b) * r1 + lean[0], y1, z + Math.sin(b) * r1 + lean[1], 0, 1, 0, 0, 0, colour, kind, r); this.i.push(m, q, p); } }
  }
  /** A lumpy ball (treetops, rocks, bushes) or the top half of a smooth one (domes: lump 0, half). */
  ball(x, y, z, rx, ry, rz, colour, kind, { seg = 7, lump = 0.22, seed = 0, half = false, r = 0 } = {}) {
    const rows = Math.max(3, Math.round(seg * (half ? 0.55 : 0.75)));
    const s = this.size;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= seg; i++) {
        const v = (j / rows) * (half ? Math.PI / 2 : Math.PI), a = (i / seg) * Math.PI * 2;
        const nx = Math.sin(v) * Math.cos(a), ny = Math.cos(v), nz = Math.sin(v) * Math.sin(a);
        const q = i % seg;
        const k = 1 + (lump ? lump * (Math.sin(q * 2.7 + j * 1.9 + seed) + Math.sin(q * 5.1 - j * 3.3 + seed * 2.3)) * 0.5 : 0);
        const shade = kind === K.leaf ? 0.62 + 0.38 * (ny * 0.5 + 0.5) : 1;
        this.vert(x + nx * rx * k, y + ny * ry * k, z + nz * rz * k, nx, ny, nz, a * rx, v * ry, [colour[0] * shade, colour[1] * shade, colour[2] * shade], kind, r);
      }
    const w = seg + 1;
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = s + j * w + i; this.i.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Int8Array(this.n.map((v) => Math.max(-127, Math.min(127, Math.round(v * 127))))), 3, true));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new BufferAttribute(new Uint8Array(this.c.map((v) => Math.max(0, Math.min(255, Math.round(v * 255))))), 3, true));
    g.setAttribute('aKind', new BufferAttribute(new Float32Array(this.k), 2));
    g.setIndex(new BufferAttribute(this.size > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}
