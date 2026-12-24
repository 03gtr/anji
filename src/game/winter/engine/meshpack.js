/** Unpacks a baked model (scripts/winter/lib/sdf.mjs `pack`) into three.js geometry. No request is made: it is a module. */
import { BufferAttribute, BufferGeometry } from 'three';

const bytesOf = (b64) => {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out.buffer;
};

/** @returns {Map<string, { geometry, mat }>} part name → geometry; `extra(name)` is a per-part number kept as `aPart`. */
export function unpack({ meta, data }, extra = () => 0) {
  const buf = bytesOf(data);
  const parts = new Map();
  for (const m of meta) {
    const g = new BufferGeometry();
    const P = new Uint16Array(buf, m.p, m.n * 3);
    const pos = new Float32Array(m.n * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = m.lo[i % 3] + (P[i] / 65535) * m.size;
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(new Int8Array(buf, m.nr, m.n * 3)).map((v) => v / 127), 3));
    // painted in sRGB; lit in linear (the fourth channel is occlusion: left alone)
    const C = new Uint8Array(buf, m.c, m.n * 4);
    const col = new Float32Array(m.n * 4);
    for (let i = 0; i < col.length; i++) col[i] = i % 4 === 3 ? C[i] / 255 : (C[i] / 255) ** 2.2;
    g.setAttribute('color', new BufferAttribute(col, 4));
    if (m.si != null) {
      g.setAttribute('skinIndex', new BufferAttribute(new Uint8Array(buf, m.si, m.n * 4).slice(), 4));
      g.setAttribute('skinWeight', new BufferAttribute(new Uint8Array(buf, m.sw, m.n * 4).slice(), 4, true));
    }
    g.setAttribute('aPart', new BufferAttribute(new Float32Array(m.n).fill(extra(m.name)), 1));
    g.setIndex(new BufferAttribute(new Uint16Array(buf, m.i, m.tris * 3).slice(), 1));
    parts.set(m.name, { geometry: g, mat: m.mat });
  }
  return parts;
}

/** Joins geometries that carry the same attributes into one (one draw call). */
export function merge(list) {
  const out = new BufferGeometry();
  const total = list.reduce((s, g) => s + g.attributes.position.count, 0);
  for (const name of Object.keys(list[0].attributes)) {
    const a = list[0].attributes[name];
    const arr = new a.array.constructor(total * a.itemSize);
    let off = 0;
    for (const g of list) (arr.set(g.attributes[name].array, off), (off += g.attributes[name].array.length));
    out.setAttribute(name, new BufferAttribute(arr, a.itemSize, a.normalized));
  }
  const count = list.reduce((s, g) => s + g.index.count, 0);
  const idx = total > 65535 ? new Uint32Array(count) : new Uint16Array(count);
  let v = 0;
  let k = 0;
  for (const g of list) {
    for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.array[i] + v;
    v += g.attributes.position.count;
  }
  out.setIndex(new BufferAttribute(idx, 1));
  for (const g of list) g.dispose();
  return out;
}
