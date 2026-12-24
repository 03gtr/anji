/**
 * Keeps places that are nobody's business out of the game. What must not appear is listed only in a git-ignored file on the
 * owner's computer. This proves, without ever printing a coordinate, that no invented home or workplace stands near any of
 * it, and that none of it is written in anything git would take, or in the built site: compared as numbers, however many
 * digits they were written with.
 *   node scripts/winter/check-privacy.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITES } from '../../src/game/winter/world/places.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const file = join(root, 'private/winter/locations.json');
if (!existsSync(file)) { console.log('check-privacy: no private references on this computer, nothing to compare'); process.exit(0); }
const refs = JSON.parse(readFileSync(file, 'utf8'));
const src = readFileSync(join(root, 'scripts/winter/bake-map.mjs'), 'utf8');
const m = src.match(/(3[67]\.\d{3,})\D+(4[23]\.\d{3,})/);
if (!m) { console.error('check-privacy: the map origin was not found in bake-map.mjs'); process.exit(1); }
const O = [Number(m[1]), Number(m[2])], problems = [];
const metres = (p) => [(p.lon - O[1]) * 89215, -(p.lat - O[0]) * 110950];
refs.forEach((p, i) => {
  const [x, z] = metres(p);
  if (Math.hypot(x, z) < 25) problems.push(`the map's origin is private reference ${i + 1}`);
  // the open road between the villages is shortened, so only places in the same village can be compared
  if (Math.abs(z) < 2500) for (const id of ['anjiHome', 'ryanHome', 'garden', 'work']) if (Math.hypot(SITES[id].x - x, SITES[id].z - z) < 300) problems.push(`${id} stands near private reference ${i + 1}`);
});
const walk = (d) => (existsSync(d) ? readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)])) : []);
// everything git holds or would take, and the built site
const listed = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root, maxBuffer: 1 << 26 }).toString().split('\0').filter(Boolean).map((f) => join(root, f));
const files = [...new Set([...listed, ...walk(join(root, 'dist'))])].filter((f) => existsSync(f) && statSync(f).isFile() && !/\.(png|jpe?g|webp|avif|ico|woff2?|ttf|mp3|ogg|wav|zip|glb)$/i.test(f) && statSync(f).size < 2e7);
const NEAR = 0.0012; // about 120 m
/** Which references a text holds: a latitude and a longitude standing together, in either order, or one of them in full. */
const holds = (t) => {
  const nums = [...t.matchAll(/(?<![\d.])(\d{2}\.\d{3,})(?![\d.]*\d)/g)].map((q) => ({ v: Number(q[1]), at: q.index })), out = new Set();
  nums.forEach((a, k) => { for (const b of nums.slice(k + 1, k + 4)) { if (b.at - a.at > 80) break; refs.forEach((p, i) => { if ((Math.abs(a.v - p.lat) < NEAR && Math.abs(b.v - p.lon) < NEAR) || (Math.abs(a.v - p.lon) < NEAR && Math.abs(b.v - p.lat) < NEAR)) out.add(i + 1); }); } });
  refs.forEach((p, i) => { for (const v of [p.lat, p.lon]) if (t.includes(v.toFixed(4)) || t.includes(v.toFixed(5))) out.add(i + 1); });
  return out;
};
// a check that cannot find what it looks for proves nothing: tried on itself first, in memory
if (!refs.every((p, i) => holds(`[${p.lon.toFixed(3)}, ${p.lat.toFixed(3)}]`).has(i + 1) && holds(`lat ${p.lat + 0.0004} lon ${p.lon}`).has(i + 1)) || holds('12.345, 67.891').size) { console.error('check-privacy: the search itself is broken'); process.exit(1); }
for (const f of files) {
  const t = readFileSync(f, 'utf8'), name = f.slice(root.length + 1).replaceAll('\\', '/');
  if (/maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps/.test(t) && !name.endsWith('check-privacy.mjs')) problems.push(`a map link is written in ${name}`);
  for (const i of holds(t)) problems.push(`private reference ${i} is written in ${name}`);
}
if (problems.length) { console.error([...new Set(problems)].map((p) => `  ✗ ${p}`).join('\n')); process.exit(1); }
console.log(`check-privacy: clean — ${refs.length} private references, ${files.length} files searched`);
