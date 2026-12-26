/** Opens a packed model (build/model-pack.js): the very bytes that were baked, as { meta, data: ArrayBuffer }. Pure. */
import { inflate } from './inflate.js';

const bytesOf = (b64) => {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64);
  const s = atob(b64), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
};
/** The browser's own inflater works beside the game; one that has none (before Safari 16.4) uses ours. */
async function plain(bytes, size) {
  if (globalThis.DecompressionStream) {
    try {
      return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    } catch { /* knows the name but not this kind */ }
  }
  return inflate(bytes, size);
}
export async function openModel(model) {
  if (!model.z) return model;
  const { meta, size, n, z } = model, src = await plain(bytesOf(z), n), out = new ArrayBuffer(size), u8 = new Uint8Array(out), u16 = new Uint16Array(out);
  let o = 0;
  const wide = (at, n, step) => {
    const a = at / 2, k = n / step;
    for (let c = 0; c < step; c++, o += k * 2) for (let i = 0, v = 0; i < k; i++) { const d = src[o + i] | (src[o + k + i] << 8); v += (d >>> 1) ^ -(d & 1); u16[a + i * step + c] = v; }
  };
  const narrow = (at, n, step) => { const k = n / step; for (let c = 0; c < step; c++, o += k) for (let i = 0, v = 0; i < k; i++) { v += src[o + i]; u8[at + i * step + c] = v; } };
  for (const m of meta) {
    wide(m.p, m.n * 3, 3); narrow(m.nr, m.n * 3, 3); narrow(m.c, m.n * 4, 4); wide(m.i, m.tris * 3, 1);
    if (m.si != null) { narrow(m.si, m.n * 4, 4); narrow(m.sw, m.n * 4, 4); }
  }
  return { meta, data: out };
}
