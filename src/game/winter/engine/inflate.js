/** RFC 1951 (deflate), for the few browsers that draw WebGL 2 but have no DecompressionStream. */
const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const DIST = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const book = (lengths) => { // canonical Huffman: how many codes of each length, and the symbols in order
  const count = new Uint16Array(16), at = new Uint16Array(16), symbols = new Uint16Array(lengths.length);
  for (const l of lengths) count[l]++;
  count[0] = 0;
  for (let i = 1; i < 16; i++) at[i] = at[i - 1] + count[i - 1];
  lengths.forEach((l, s) => { if (l) symbols[at[l]++] = s; });
  return { count, symbols };
};
export function inflate(src, size) {
  const out = new Uint8Array(size);
  let i = 0, o = 0, hold = 0, have = 0;
  const bits = (n) => { while (have < n) { if (i >= src.length) throw new Error('inflate: cut short'); hold |= src[i++] << have; have += 8; } const v = hold & ((1 << n) - 1); hold >>>= n; have -= n; return v; };
  const next = ({ count, symbols }) => { let code = 0, first = 0, index = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = count[l]; if (code - c < first) return symbols[index + (code - first)]; index += c; first = (first + c) << 1; code <<= 1; } throw new Error('inflate: bad code'); };
  let last;
  do {
    last = bits(1);
    const kind = bits(2);
    if (kind === 0) { hold = have = 0; const n = src[i] | (src[i + 1] << 8); i += 4; out.set(src.subarray(i, i + n), o); i += n; o += n; continue; }
    if (kind === 3) throw new Error('inflate: bad block');
    let lit, dist;
    if (kind === 1) { lit = book(Array.from({ length: 288 }, (_, s) => (s < 144 ? 8 : s < 256 ? 9 : s < 280 ? 7 : 8))); dist = book(Array(30).fill(5)); } else {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = Array(19).fill(0), l = [];
      for (let k = 0; k < nc; k++) cl[ORDER[k]] = bits(3);
      const small = book(cl);
      while (l.length < nl + nd) { const s = next(small); if (s < 16) l.push(s); else { const v = s === 16 ? l.at(-1) : 0; for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k; k--) l.push(v); } }
      lit = book(l.slice(0, nl)); dist = book(l.slice(nl));
    }
    for (;;) {
      const s = next(lit);
      if (s < 256) { out[o++] = s; continue; }
      if (s === 256) break;
      const n = LEN[s - 257] + (s < 265 || s === 285 ? 0 : bits((s - 261) >> 2)), ds = next(dist), d = DIST[ds] + (ds < 4 ? 0 : bits((ds - 2) >> 1));
      for (let k = 0; k < n; k++, o++) out[o] = out[o - d];
    }
  } while (!last);
  if (o !== size) throw new Error(`inflate: ${o} of ${size}`);
  return out;
}
