/** The rules under the trail's puzzles, with no picture in them: light on mirrors, gates that move each other, stones on a balance, the passage under the workshop. */

/** A beam through a lattice. mirrors: { 'i,j': 0 | 1 } (0 leans /, 1 leans \). Returns the corners it passed and the last square it reached inside. */
export function beam({ w, h, from, dir }, mirrors) {
  let [i, j] = from, [dx, dz] = dir; const path = [[i, j]];
  for (let n = 0; n < 60; n++) {
    i += dx; j += dz;
    if (i < 0 || j < 0 || i >= w || j >= h) return { path: [...path, [i - dx, j - dz]], end: [i - dx, j - dz], crossed: cells(path, [i - dx, j - dz]) };
    const m = mirrors[`${i},${j}`];
    if (m === undefined) continue;
    path.push([i, j]);
    [dx, dz] = m ? [dz, dx] : [-dz, -dx];
  }
  return { path, end: path.at(-1), crossed: cells(path, path.at(-1)) };
}
function cells(path, end) { const out = new Set(), all = [...path, end]; for (let k = 1; k < all.length; k++) { const [a, b] = [all[k - 1], all[k]], n = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); for (let t = 0; t <= n; t++) out.add(`${a[0] + Math.sign(b[0] - a[0]) * t},${a[1] + Math.sign(b[1] - a[1]) * t}`); } return out; }
/** Every way the mirrors can stand that brings the beam over `target`. */
export function waysTo(field, spots, target) {
  const out = [];
  for (let n = 0; n < 2 ** spots.length; n++) { const m = Object.fromEntries(spots.map((s, k) => [s, (n >> k) & 1])); if (beam(field, m).crossed.has(target)) out.push(m); }
  return out;
}

/** Turning one gate turns those it is chained to. */
export const turnGate = (open, k, links) => open.map((o, i) => (links[k].includes(i) ? !o : o));
/** The fewest turns from one state to another, or null. */
export function gateWay(from, to, links) {
  const key = (s) => s.map(Number).join(''), seen = new Map([[key(from), []]]), q = [from];
  while (q.length) { const s = q.shift(), way = seen.get(key(s)); if (key(s) === key(to)) return way; links.forEach((_, k) => { const n = turnGate(s, k, links); if (!seen.has(key(n))) (seen.set(key(n), [...way, k]), q.push(n)); }); }
  return null;
}
/** Stones chosen so that they weigh `want` exactly: every way there is. */
export const weighings = (stones, want) => Array.from({ length: 2 ** stones.length }, (_, n) => stones.flatMap((s, k) => ((n >> k) & 1 ? [k] : []))).filter((l) => l.reduce((a, k) => a + stones[k], 0) === want);

/**
 * The passage under the workshop, seen from above. C the clock's room, S the round shaft that is open to the sky, K a niche,
 * B the gallery that ends at the lower orchard, E the foot of the ladder.
 */
export const UNDER = [
  '###############',
  '#CCCCC#########',
  '#CCCCC####SSS##',
  '#CCCCC####SSS##',
  '###C#######S###',
  '###.........###',
  '########.######',
  '########.######',
  '######B.......#',
  '###KKK##.####.#',
  '###KKK...####.#',
  '############EE#',
  '###############',
];
export const CELLM = 2.4;
export const isOpen = (c, r) => (UNDER[r]?.[c] ?? '#') !== '#';
/** The middle of a square, in metres from the middle of the place. */
export const cellAt = (c, r) => [(c - 7) * CELLM, (r - 6) * CELLM];
export function underWay(a, b) {
  const k = (c, r) => `${c},${r}`, from = new Map([[k(...a), null]]), q = [a];
  while (q.length) { const [c, r] = q.shift(); if (c === b[0] && r === b[1]) { const out = []; let p = k(c, r); while (p) { out.push(p.split(',').map(Number)); p = from.get(p); } return out.reverse(); } for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isOpen(c + x, r + z) && !from.has(k(c + x, r + z))) (from.set(k(c + x, r + z), k(c, r)), q.push([c + x, r + z])); }
  return null;
}
