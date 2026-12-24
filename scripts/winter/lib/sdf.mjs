/**
 * Sculpting kit for the winter chapter's original models (characters, dogs, cars): signed-distance shapes, a surface-nets
 * mesher, simplification, baked ambient occlusion, skin weights and a compact binary. Build-time only — the game ships
 * the baked result (src/game/winter/assets/*.js). Units: metres, y up, the model faces +z.
 */
import { MeshoptSimplifier } from 'meshoptimizer';

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hyp = Math.hypot;

// ── shapes ───────────────────────────────────────────────
export const sphere = (p, c, r) => hyp(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
export function ellipsoid(p, c, r) {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const k0 = hyp(x / r[0], y / r[1], z / r[2]);
  const k1 = hyp(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
}
/** A capsule whose radius runs from ra to rb; `sq` flattens it along an axis ([sx,sy,sz] scale of the offset). */
export function limb(p, a, b, ra, rb = ra, sq = null) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1));
  let dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
  if (sq) (dx /= sq[0]), (dy /= sq[1]), (dz /= sq[2]);
  return (hyp(dx, dy, dz) - mix(ra, rb, h)) * (sq ? Math.min(...sq) : 1);
}
export function box(p, c, h, r = 0) {
  const x = Math.abs(p[0] - c[0]) - h[0] + r, y = Math.abs(p[1] - c[1]) - h[1] + r, z = Math.abs(p[2] - c[2]) - h[2] + r;
  return hyp(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r;
}
/** Rotate a point about c (inverse rotation applied to space): axis 0/1/2, angle in radians. */
export function rot(p, c, axis, a) {
  const s = Math.sin(-a), k = Math.cos(-a);
  const q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
  const [i, j] = axis === 0 ? [1, 2] : axis === 1 ? [2, 0] : [0, 1];
  const u = q[i], v = q[j];
  q[i] = u * k - v * s;
  q[j] = u * s + v * k;
  return [q[0] + c[0], q[1] + c[1], q[2] + c[2]];
}
export const mirror = (p) => [Math.abs(p[0]), p[1], p[2]];
// ── blends ───────────────────────────────────────────────
export function su(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
export const sub = (a, b, k = 0) => (k ? -su(-a, b, k) : Math.max(a, -b));
export const inter = (a, b, k = 0) => (k ? -su(-a, -b, k) : Math.max(a, b));

// ── noise ────────────────────────────────────────────────
const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return (
    l(
      l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
      l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
      w,
    ) * 2 - 1
  );
}

// ── surface nets ─────────────────────────────────────────
/** Mesh the zero surface of f inside [min,max] with cells of size `cell`. Skips blocks far from the surface. */
export function polygonise(f, min, max, cell) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / cell) + 1);
  const [nx, ny, nz] = n;
  const g = new Float32Array(nx * ny * nz).fill(1);
  const p = [0, 0, 0];
  const at = (i, j, k) => i + nx * (j + ny * k);
  // blocks inside blocks: one look at the middle settles a block that is clearly all outside or all inside
  const visit = (i0, j0, k0, B) => {
    const i1 = Math.min(i0 + B, nx), j1 = Math.min(j0 + B, ny), k1 = Math.min(k0 + B, nz);
    if (i0 >= i1 || j0 >= j1 || k0 >= k1) return;
    if (B > 2) {
      p[0] = min[0] + (i0 + B / 2) * cell; p[1] = min[1] + (j0 + B / 2) * cell; p[2] = min[2] + (k0 + B / 2) * cell;
      const c = f(p);
      if (Math.abs(c) > B * cell * 1.3) { for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) g.fill(c, at(i0, j, k), at(i1 - 1, j, k) + 1); return; }
      const h = B / 2;
      for (let q = 0; q < 8; q++) visit(i0 + (q & 1) * h, j0 + ((q >> 1) & 1) * h, k0 + (q >> 2) * h, h);
      return;
    }
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { p[0] = min[0] + i * cell; p[1] = min[1] + j * cell; p[2] = min[2] + k * cell; g[at(i, j, k)] = f(p); }
  };
  for (let k = 0; k < nz; k += 16) for (let j = 0; j < ny; j += 16) for (let i = 0; i < nx; i += 16) visit(i, j, k, 16);
  const vid = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = g[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
          if (v[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let x = 0, y = 0, z = 0, m = 0;
        for (const [a, b] of E) {
          if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
          const t = v[a] / (v[a] - v[b]);
          x += mix(a & 1, b & 1, t); y += mix((a >> 1) & 1, (b >> 1) & 1, t); z += mix(a >> 2, b >> 2, t);
          m++;
        }
        vid[at(i, j, k)] = pos.length / 3;
        pos.push(min[0] + (i + x / m) * cell, min[1] + (j + y / m) * cell, min[2] + (k + z / m) * cell);
      }
  const idx = [];
  const quad = (a, b, c, d, flip) => (flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d));
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const a = g[at(i, j, k)] < 0;
        if (a !== g[at(i + 1, j, k)] < 0) quad(vid[at(i, j - 1, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i, j - 1, k)], !a);
        if (a !== g[at(i, j + 1, k)] < 0) quad(vid[at(i - 1, j, k - 1)], vid[at(i - 1, j, k)], vid[at(i, j, k)], vid[at(i, j, k - 1)], !a);
        if (a !== g[at(i, j, k + 1)] < 0) quad(vid[at(i - 1, j - 1, k)], vid[at(i, j - 1, k)], vid[at(i, j, k)], vid[at(i - 1, j, k)], !a);
      }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

const grad = (f, x, y, z, e) => {
  const gx = f([x + e, y, z]) - f([x - e, y, z]), gy = f([x, y + e, z]) - f([x, y - e, z]), gz = f([x, y, z + e]) - f([x, y, z - e]);
  const l = hyp(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
};

await MeshoptSimplifier.ready;
/**
 * A finished part: meshed, pulled onto the true surface, simplified to `tris`, with normals, baked occlusion and colour.
 * colour(p, n) → [r,g,b] 0…1 (linear-ish sRGB as painted); `scene` is the distance used for occlusion (defaults to f).
 */
export function part(name, f, { min, max, cell, tris, colour, bones = null, scene = f, aoDist = 0.05, normalEps, material = 'cloth', keep = null, face = null, crease = null, shine = 0 }) {
  let { pos, idx } = polygonise(f, min, max, cell);
  if (!idx.length) throw new Error(`${name}: empty`);
  for (let i = 0; i < pos.length; i += 3) {
    for (let it = 0; it < 2; it++) {
      const q = [pos[i], pos[i + 1], pos[i + 2]];
      const d = clamp(f(q), -cell / 2, cell / 2);
      const g = grad(f, ...q, cell * 0.3);
      for (let a = 0; a < 3; a++) pos[i + a] -= g[a] * d * 0.8;
    }
  }
  const owner = crease ? new Array(pos.length / 3).fill(null) : null;
  if (crease) {
    // where two surfaces cut each other the mesh would chew the edge: pull those points onto the line where both are zero
    const near = cell * 0.62;
    const pull = (i, [A, B], far) => {
      const q = [pos[i], pos[i + 1], pos[i + 2]];
      if (Math.abs(B(q)) > far || Math.abs(A(q)) > far) return false; // the cheap one first
      const o = [...q];
      for (let it = 0; it < 3; it++) for (const F of [A, B]) {
        const e = cell * 0.2, d = F(q);
        const gx = F([q[0] + e, q[1], q[2]]) - F([q[0] - e, q[1], q[2]]), gy = F([q[0], q[1] + e, q[2]]) - F([q[0], q[1] - e, q[2]]), gz = F([q[0], q[1], q[2] + e]) - F([q[0], q[1], q[2] - e]);
        const l2 = (gx * gx + gy * gy + gz * gz) / (4 * e * e);
        if (l2 < 0.05) return false;
        const k = d / l2 / (2 * e);
        q[0] -= gx * k; q[1] -= gy * k; q[2] -= gz * k;
      }
      if (hyp(q[0] - o[0], q[1] - o[1], q[2] - o[2]) > cell * 1.3) return false;
      for (let a = 0; a < 3; a++) pos[i + a] = q[a];
      owner[i / 3] = A;
      return true;
    };
    for (let i = 0; i < pos.length; i += 3) for (const c of crease) if (pull(i, c, near)) break;
    // an edge that still steps from one surface to the other without touching the line leaves a tooth: bring its nearer end
    const side = (v, [A, B]) => { const q = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], a = Math.abs(A(q)), b = Math.abs(B(q)); return Math.max(a, b) > cell * 1.6 || Math.min(a, b) > cell * 0.4 ? 0 : a < b ? b : -a; };
    const seen = crease.map(() => new Map());
    const at = (v, k) => { let s = seen[k].get(v); if (s === undefined) seen[k].set(v, (s = side(v, crease[k]))); return s; };
    for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = idx[t + e], b = idx[t + ((e + 1) % 3)];
      if (a > b || owner[a] || owner[b]) continue;
      for (let k = 0; k < crease.length; k++) { const sa = at(a, k), sb = at(b, k); if (sa * sb < 0) { const [n, m] = Math.abs(sa) < Math.abs(sb) ? [a, b] : [b, a]; if (pull(n * 3, crease[k], cell * 1.7) || pull(m * 3, crease[k], cell * 1.7)) break; } }
    }
  }
  if (face) {
    // keep only the triangles this part is about (glass: the window openings)
    const out = [];
    for (let t = 0; t < idx.length; t += 3) {
      const c = [0, 1, 2].map((a) => (pos[idx[t] * 3 + a] + pos[idx[t + 1] * 3 + a] + pos[idx[t + 2] * 3 + a]) / 3);
      if (face(c)) out.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    idx = Uint32Array.from(out);
  }
  // a point on a cut edge takes the outer surface's own normal, or the light would flicker along the edge
  const normalAt = (v) => grad(owner?.[v] ?? f, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], normalEps ?? cell * 0.6);
  let early = null;
  if (tris && idx.length / 3 > tris) {
    if (shine) {
      // paint shows every wrong normal: spend the triangles where the surface turns
      early = new Float32Array(pos.length);
      // the fourth number says «on a cut»: such points may thin out along the line, but leaving it costs
      const at = new Float32Array((pos.length / 3) * 4);
      for (let v = 0; v < pos.length / 3; v++) { const n = normalAt(v); early.set(n, v * 3); at.set([...n, owner?.[v] ? 1 : 0], v * 4); }
      [idx] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, at, 4, [shine, shine, shine, shine], null, tris * 3, 1, keep ?? []);
      if (process.env.TALK) console.error(name, 'edge points', owner?.filter(Boolean).length, 'triangles', idx.length / 3);
    } else [idx] = MeshoptSimplifier.simplify(idx, pos, 3, tris * 3, 0.05, keep ?? []);
  }
  // compact
  const map = new Int32Array(pos.length / 3).fill(-1);
  const p2 = [], from = [];
  idx = idx.map((v) => {
    if (map[v] < 0) (map[v] = p2.length / 3), from.push(v), p2.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    return map[v];
  });
  const n = p2.length / 3;
  const nor = new Float32Array(n * 3), col = new Float32Array(n * 3), ao = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const q = [p2[i * 3], p2[i * 3 + 1], p2[i * 3 + 2]];
    const g = early ? [...early.subarray(from[i] * 3, from[i] * 3 + 3)] : normalAt(from[i]);
    nor.set(g, i * 3);
    let o = 0;
    for (let s = 1; s <= 4; s++) {
      const h = (aoDist * s) / 4;
      o += Math.max(0, h - scene([q[0] + g[0] * h, q[1] + g[1] * h, q[2] + g[2] * h])) / h / s;
    }
    ao[i] = clamp(1 - o * 0.42, 0.3, 1);
    col.set(colour(q, g), i * 3);
  }
  const out = { name, material, pos: new Float32Array(p2), nor, col, ao, idx: Uint32Array.from(idx) };
  if (bones) skin(out, bones);
  return out;
}

/** Weights from the distance to each bone's segment: bones = { id: [a, b, radius] }, ids indexed by `out.bones`. */
function skin(m, { list, sharp = 5 }) {
  const n = m.pos.length / 3;
  m.si = new Uint8Array(n * 4);
  m.sw = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const p = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
    const w = list
      .map(([id, a, b, r, only]) => ({ id, w: only && !only(p) ? 0 : 1 / Math.max(0.004, limb(p, a, b, 0) / r) ** sharp }))
      .sort((x, y) => y.w - x.w)
      .slice(0, 4);
    const t = w.reduce((s, x) => s + x.w, 0);
    let left = 255;
    w.forEach((x, k) => {
      const q = k === w.length - 1 ? left : Math.min(left, Math.round((x.w / t) * 255));
      m.si[i * 4 + k] = x.id;
      m.sw[i * 4 + k] = q;
      left -= q;
    });
    if (left > 0) m.sw[i * 4] += left;
  }
}

/** Pack parts into { meta, data(base64) }: positions 16-bit, normals 8-bit, colour+occlusion 8-bit, skin 8-bit, indices 16-bit. */
export function pack(parts) {
  const bufs = [];
  let off = 0;
  const put = (arr) => {
    const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const pad = (4 - (b.length % 4)) % 4;
    const at = off;
    bufs.push(b, Buffer.alloc(pad));
    off += b.length + pad;
    return at;
  };
  const meta = parts.map((m) => {
    const n = m.pos.length / 3;
    if (n > 65535) throw new Error(`${m.name}: ${n} vertices`);
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n * 3; i++) (lo[i % 3] = Math.min(lo[i % 3], m.pos[i])), (hi[i % 3] = Math.max(hi[i % 3], m.pos[i]));
    const size = Math.max(...hi.map((h, i) => h - lo[i])) || 1;
    const P = new Uint16Array(n * 3).map((_, i) => Math.round(((m.pos[i] - lo[i % 3]) / size) * 65535));
    const N = new Int8Array(n * 3).map((_, i) => Math.round(m.nor[i] * 127));
    const C = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) C[i * 4 + k] = Math.round(clamp(k < 3 ? m.col[i * 3 + k] : m.ao[i]) * 255);
    const r = (v) => Math.round(v * 1e5) / 1e5;
    return { name: m.name, mat: m.material, n, tris: m.idx.length / 3, lo: lo.map(r), size: r(size), p: put(P), nr: put(N), c: put(C), i: put(Uint16Array.from(m.idx)), ...(m.si ? { si: put(m.si), sw: put(m.sw) } : {}) };
  });
  return { meta, data: Buffer.concat(bufs).toString('base64') };
}
