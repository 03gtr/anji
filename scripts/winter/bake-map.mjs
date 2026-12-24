/**
 * Bakes OpenStreetMap roads (ODbL; © OpenStreetMap contributors) into the game's road map: src/game/winter/assets/map.js.
 * Input: private/winter/osm/*.json (Overpass answers; not in the repository). Alqosh, Sharafiya and Telskof keep their
 * true scale; the empty plain between them is shortened so a drive lasts minutes, not a quarter of an hour.
 * Only public roads and public landmarks are in this file.
 */
import fs from 'node:fs';
import { existsSync } from 'node:fs';
const D = 'private/winter/osm/';
const read = (f) => (existsSync(D + f) && fs.readFileSync(D + f, 'utf8')[0] === '{' ? JSON.parse(fs.readFileSync(D + f, 'utf8')).elements : []);
const O = [36.734772, 43.097405];
const MZ = 110950, MX = 89215;
// z runs south; [from lat, scale] pieces: true size inside a village, shortened between them
const PIECES = [[36.76, 1], [36.7185, 0.3], [36.6965, 1], [36.6835, 0.2], [36.6135, 1], [36.588, 1]];
const Z0 = -(PIECES[0][0] - O[0]) * MZ;
function zOf(lat) {
  let z = Z0;
  for (let i = 0; i < PIECES.length - 1; i++) {
    const [a, s] = PIECES[i], b = PIECES[i + 1][0];
    if (lat >= b || i === PIECES.length - 2) return z + (a - lat) * MZ * s;
    z += (a - b) * MZ * s;
  }
  return z;
}
const pt = (g) => [Math.round((g.lon - O[1]) * MX * 10), Math.round(zOf(g.lat) * 10)];
const KIND = { motorway: 3, trunk: 3, primary: 3, secondary: 3, secondary_link: 2, tertiary: 2, tertiary_link: 2, primary_link: 2, trunk_link: 2, road: 1, unclassified: 1, residential: 1, living_street: 1, service: 0, track: 0, path: -1, footway: -1 };
const inBox = (g, [s, w, n, e]) => g.lat > s && g.lat < n && g.lon > w && g.lon < e;
const TOWN = [36.7170, 43.0760, 36.7555, 43.1245], SH = [36.683, 43.085, 36.696, 43.108], TE = [36.59, 43.092, 36.613, 43.122];
const CORR = [36.588, 43.068, 36.7185, 43.128];
const seen = new Set();
const ways = [];
for (const [els, big] of [[read('alqosh.json'), false], [read('villages.json'), false], [read('region.json'), true]])
  for (const e of els) {
    if (e.type !== 'way' || !e.tags?.highway || seen.has(e.id)) continue;
    const k = KIND[e.tags.highway];
    if (k == null || (big && k < 2)) continue;
    seen.add(e.id);
    const boxes = k >= 2 ? [TOWN, SH, TE, CORR] : [TOWN, SH, TE];
    let run = [];
    const flush = () => { if (run.length > 1) ways.push({ k, p: run }); run = []; };
    for (const g of e.geometry) if (boxes.some((b) => inBox(g, b))) run.push(pt(g)); else flush();
    flush();
  }
// keep junctions; thin everything else (Douglas–Peucker, 1 m)
const use = new Map();
const key = (p) => `${p[0]},${p[1]}`;
for (const w of ways) for (const p of w.p) use.set(key(p), (use.get(key(p)) || 0) + 1);
const dp = (p, eps) => {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p.at(-1)];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let m = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > m) (m = d), (at = i); }
  return m < eps ? [a, b] : [...dp(p.slice(0, at + 1), eps).slice(0, -1), ...dp(p.slice(at), eps)];
};
// roads that cross are a junction here (the game has no bridges)
{
  const segs = ways.flatMap((w, wi) => (w.k < 0 ? [] : w.p.slice(1).map((b, i) => ({ wi, i, a: w.p[i], b }))));
  const cuts = new Map();
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const s = segs[i], t = segs[j];
    if (s.wi === t.wi || Math.max(s.a[0], s.b[0]) < Math.min(t.a[0], t.b[0]) || Math.max(t.a[0], t.b[0]) < Math.min(s.a[0], s.b[0]) || Math.max(s.a[1], s.b[1]) < Math.min(t.a[1], t.b[1]) || Math.max(t.a[1], t.b[1]) < Math.min(s.a[1], s.b[1])) continue;
    const rx = s.b[0] - s.a[0], ry = s.b[1] - s.a[1], qx = t.b[0] - t.a[0], qy = t.b[1] - t.a[1], den = rx * qy - ry * qx;
    if (!den) continue;
    const u = ((t.a[0] - s.a[0]) * qy - (t.a[1] - s.a[1]) * qx) / den, v = ((t.a[0] - s.a[0]) * ry - (t.a[1] - s.a[1]) * rx) / den;
    if (u < 0 || u > 1 || v < 0 || v > 1) continue;
    const p = [Math.round(s.a[0] + rx * u), Math.round(s.a[1] + ry * u)];
    for (const [x, w] of [[s, u], [t, v]]) { if ([x.a, x.b].some((e) => e[0] === p[0] && e[1] === p[1])) continue; const k = x.wi; if (!cuts.has(k)) cuts.set(k, []); cuts.get(k).push([x.i + w, p]); }
  }
  let n = 0;
  for (const [wi, list] of cuts) for (const [at, p] of list.sort((a, b) => b[0] - a[0])) (ways[wi].p.splice(Math.floor(at) + 1, 0, p), n++, use.set(key(p), 2));
  console.log(`${n} crossings made into junctions`);
}
// the two halves of a divided road meet at its junctions
{
  const big = ways.filter((w) => w.k >= 2);
  const add = new Map();
  for (const w of big) for (const p of [w.p[0], w.p.at(-1)]) for (const o of big) {
    if (o === w || o.p.some((q) => key(q) === key(p))) continue;
    const q = o.p.reduce((b, c) => (Math.hypot(c[0] - p[0], c[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? c : b));
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 400) add.set([key(p), key(q)].sort().join('|'), [p, q]);
  }
  for (const [p, q] of add.values()) (ways.push({ k: 2, p: [p, q] }), use.set(key(p), 2), use.set(key(q), 2));
  console.log(`${add.size} short links at divided junctions`);
}
// a through road that stops just short of another one runs into it
for (const w of ways.filter((x) => x.k >= 2)) for (const end of [0, w.p.length - 1]) {
  const p = w.p[end];
  if (use.get(key(p)) > 1) continue;
  let best = null;
  for (const o of ways) if (o !== w && o.k >= 1) for (const q of o.p) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 450 && (!best || d < best.d)) best = { d, q }; }
  if (best) (ways.push({ k: w.k, p: [p, best.q] }), use.set(key(p), 2), use.set(key(best.q), 2), console.log(`closed a ${(best.d / 10).toFixed(0)} m gap on a class ${w.k} road`));
}
// where the map leaves a gap between two networks, join them at their closest points (a short, plain street)
{
  const parent = new Map();
  const find = (k) => { while (parent.get(k) !== k) k = parent.get(k); return k; };
  const pts = new Map();
  for (const w of ways) if (w.k >= 0) for (const [i, p] of w.p.entries()) { const k = key(p); if (!parent.has(k)) (parent.set(k, k), pts.set(k, p)); if (i) parent.set(find(k), find(key(w.p[i - 1]))); }
  for (;;) {
    const comps = new Map();
    for (const k of pts.keys()) { const r = find(k); if (!comps.has(r)) comps.set(r, []); comps.get(r).push(pts.get(k)); }
    const list = [...comps.values()].sort((a, b) => b.length - a.length);
    let best = null;
    for (const small of list.slice(1)) for (const p of small) for (const q of list[0]) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (!best || d < best.d) best = { d, p, q, n: small.length }; }
    if (!best || best.d > 1100) { console.log('left apart:', list.slice(1).map((l) => l.length).join(' ')); break; }
    ways.push({ k: best.n > 20 ? 2 : 1, p: [best.p, best.q] });
    for (const p of [best.p, best.q]) use.set(key(p), 2);
    parent.set(find(key(best.p)), find(key(best.q)));
    console.log(`joined a network of ${best.n} points across ${(best.d / 10).toFixed(0)} m`);
  }
}
const roads = ways.map((w) => {
  const out = [];
  let seg = [w.p[0]];
  for (const p of w.p.slice(1)) { seg.push(p); if (use.get(key(p)) > 1) (out.push(...dp(seg, 10).slice(0, -1)), (seg = [p])); }
  out.push(...(seg.length > 1 ? dp(seg, 10) : seg));
  // delta-coded decimetres
  let [x, z] = [0, 0];
  return [w.k, ...out.flatMap(([a, b]) => { const d = [a - x, b - z]; x = a; z = b; return d; })];
});
const P = (lat, lon) => pt({ lat, lon }).map((v) => v / 10);
const places = { alqosh: P(...O), sharafiya: P(36.689922, 43.096005), telskof: P(36.6013272, 43.1070542), hormizd: P(36.7491, 43.1150) };
const fixed = { school: P(36.7337622, 43.0945742), clinic: P(36.728705, 43.0965802), fuel: P(36.7306035, 43.0955867), club: P(36.7316717, 43.0968367), post: P(36.731667, 43.095848), sweets: P(36.7343849, 43.0949994), market: P(36.7344059, 43.09433), falafel: P(36.731689, 43.0992262) };
const n = roads.reduce((s, r) => s + (r.length - 1) / 2, 0);
fs.writeFileSync('src/game/winter/assets/map.js', `// Generated by scripts/winter/bake-map.mjs. Road data © OpenStreetMap contributors, ODbL 1.0 (openstreetmap.org/copyright).
// This derived database is offered under the same licence. Each road: [class, dx, dz, dx, dz, …] in decimetres.
export const ROADS = ${JSON.stringify(roads)};
export const PLACES = ${JSON.stringify(places)};
export const PUBLIC_SPOTS = ${JSON.stringify(fixed)};
`);
console.log(`${roads.length} roads, ${n} points; ${(fs.statSync('src/game/winter/assets/map.js').size / 1024).toFixed(0)} KB`, places);
