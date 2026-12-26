/**
 * The baked models (src/game/winter/assets/*.js: positions, normals, colours, skin and triangles as base64) are more than
 * half of what the game weighs. Nothing here changes a single byte of them: each kind of number is written as its
 * difference from the one before and laid beside its own kind, which is what lets a compressor see how alike neighbours
 * are, and the result is deflated. src/game/winter/engine/model-open.js puts back exactly the bytes that were baked.
 */
import { deflateRawSync } from 'node:zlib';

/** The runs a model's bytes are made of, in one agreed order: [offset, numbers, numbers per vertex, bytes per number]. */
export const runsOf = (meta) => meta.flatMap((m) => [[m.p, m.n * 3, 3, 2], [m.nr, m.n * 3, 3, 1], [m.c, m.n * 4, 4, 1], [m.i, m.tris * 3, 1, 2], ...(m.si != null ? [[m.si, m.n * 4, 4, 1], [m.sw, m.n * 4, 4, 1]] : [])]);

export function packModel({ meta, data }) {
  const b = Buffer.from(data, 'base64'), out = Buffer.alloc(b.length);
  let o = 0;
  for (const [at, n, step, size] of runsOf(meta)) {
    const get = size === 2 ? (i) => b.readUInt16LE(at + i * 2) : (i) => b[at + i];
    for (let c = 0; c < step; c++) {
      const line = [];
      for (let i = c; i < n; i += step) {
        const d = get(i) - (i >= step ? get(i - step) : 0);
        if (size === 1) line.push(d & 255);
        else { const s = (d << 16) >> 16; line.push(((s << 1) ^ (s >> 15)) & 65535); } // small steps either way become small numbers
      }
      for (const v of line) out[o++] = v & 255;
      if (size === 2) for (const v of line) out[o++] = v >> 8;
    }
  }
  return { meta, size: b.length, n: o /* the numbers alone: between the runs a model has a few empty bytes */, z: deflateRawSync(out.subarray(0, o), { level: 9 }).toString('base64') };
}

const MODEL = /[\\/]src[\\/]game[\\/]winter[\\/]assets[\\/](?!map\.js)[\w-]+\.js$/;
export function modelPlugin() {
  return {
    name: 'secret-garden-models',
    enforce: 'pre',
    transform(code, id) {
      if (!MODEL.test(id.split('?')[0])) return null;
      const at = code.indexOf('export default {'), end = code.lastIndexOf('}');
      if (at < 0) throw new Error(`${id}: not a baked model`);
      return { code: `${code.slice(0, at)}export default ${JSON.stringify(packModel(JSON.parse(code.slice(at + 15, end + 1))))};\n`, map: null };
    },
  };
}
