/**
 * Can everything on the trail be walked to? The bot in trail-check.mjs is put where it has to be; a player has legs.
 * From the garden's gate, the gate of every site and the road by the orchard, the open ground is filled step by step with a
 * body's width, against the same solids the game uses, and every place a mission needs has to be in it.
 * And nobody may begin inside a wall: every place a mission or a part of it begins at is read from the source and tried.
 *   node scripts/winter/trail-walk.mjs      (needs scripts/winter/serve.mjs)
 */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const starts = ['arc1', 'arc2', 'arc3', 'extra'].flatMap((f) => [...readFileSync(new URL(`../../src/game/winter/trail/${f}.js`, import.meta.url), 'utf8').matchAll(/T\.(solo|pair)\('(\w+)', ([-\d.]+), ([-\d.]+)(?:, ([^)]+))?\)/g)].map((m) => ({ f, both: m[1] === 'pair', place: m[2], x: Number(m[3]), z: Number(m[4]), yaw: m[5] ? Function(`return ${m[5]}`)() : 0 })));
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 480, height: 270 } }), errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname) && /^http/.test(u.protocol), (r) => r.abort());
await page.goto(`${process.env.URL || 'http://localhost:5391/'}dev/winter.html?tier=low&self=ryan`); await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
const out = await page.evaluate(async (starts) => {
  const at = (f) => import(`/src/game/winter/${f}.js`), [{ pushOut }, P, X, A3, { SITES }] = await Promise.all([at('engine/collide'), at('trail/places'), at('trail/extra'), at('trail/arc3'), at('world/places')]); void A3;
  const g = window.__w.game, b = g.trail.book(); b.done = ['thaw', 'halves']; const res = [];
  const fill = async (name, from, targets, size) => {
    const mid = targets[0][1]; g.put('ryan', ...mid, 0); g.settle(...mid); g.trail.places.near(); await new Promise((r) => setTimeout(r, 900)); g.settle((from[0] + mid[0]) / 2, (from[1] + mid[1]) / 2);
    const S = 0.4, k = (i, j) => `${i},${j}`, seen = new Set(), i0 = Math.round(from[0] / S), j0 = Math.round(from[1] / S), q = [[i0, j0]]; seen.add(k(i0, j0));
    const free = (x, z) => !pushOut({ x, z }, 0.3, g.space.floor(x, z), [...g.space.solids(x, z), ...g.extra]);
    const want = targets.map(([n, p, r = 1.2]) => ({ n, p, r, ok: false }));
    for (let h = 0; h < q.length && want.some((w) => !w.ok) && q.length < 260000; h++) { const [i, j] = q[h], x = i * S, z = j * S; for (const w of want) if (!w.ok && Math.hypot(w.p[0] - x, w.p[1] - z) < w.r) w.ok = true; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [i + a, j + c], id = k(...n); if (seen.has(id) || Math.hypot(n[0] * S - mid[0], n[1] * S - mid[1]) > size) continue; seen.add(id); if (free(n[0] * S, n[1] * S)) q.push(n); } }
    for (const w of want) res.push({ from: name, to: w.n, ok: w.ok, solid: !free(...w.p) });
  };
  const W = (x, z) => g.trail.places.at('workshop', x, z), O = (x, z) => g.trail.places.at('orchard', x, z);
  await fill('garden', SITES.garden.gate, [['the workshop, inside', W(0, 1)], ['hatch', W(...P.HATCH)], ['box', W(2.7, -1.6)], ['pipes', W(2.5, 1.9)], ['wheel', W(0.4, -1.9)], ['behind it', W(3, -12)], ['the wells, left', W(-9, -5), 2], ['far left', W(-20, 9), 2], ['right', W(14, -4), 2], ['the race, far flag', W(27, -9), 2], ['the race, back', W(-9, -19), 2]], 170);
  await fill('orchard road', O(0, 24), [['orchard, before the gates', O(0, 1)], ...P.GATE_AT.map((p, i) => [`gate ${i + 1}`, O(...p)]), ['scales', O(...P.PANS), 2], ['basin', O(...P.BASIN), 2.2], ['behind the gates', O(2, -4)]], 60);
  for (const [s, x, z] of X.GEARS) { const o = SITES[s], c = Math.cos(o.yaw), n = Math.sin(o.yaw); void c; void n; const { local } = await at('world/buildings'); await fill(s, o.gate, [[`tooth: ${s}`, local(o, x, z), 1.4]], 70); }
  for (const s of starts) {
    const T = g.trail.places, inTrail = ['workshop', 'orchard'].includes(s.place), [px, pz] = inTrail ? T.at(s.place, s.x, s.z) : g.spot(s.place, s.x, s.z), face = (inTrail ? 0 : SITES[s.place].yaw) + s.yaw, c = Math.cos(face), n = Math.sin(face);
    g.put('ryan', px, pz, 0); g.settle(px, pz); T.near(); await new Promise((r) => setTimeout(r, 250));
    const who = [['the player', 0, 0], ['the dog', -1.1, 0.7], ...(s.both ? [['the other one', 1.2, 0.3], ['the other dog', 1.9, 1]] : [])];
    for (const [w, a, b] of who) { const x = px + a * c - b * n, z = pz - a * n - b * c; if (pushOut({ x, z }, 0.24, g.space.floor(x, z), [...g.space.solids(x, z)])) res.push({ from: `${s.f}, begins at ${s.place} ${s.x} ${s.z}`, to: `${w} stands in something solid`, ok: false }); }
  }
  res.push({ from: 'beginnings', to: `${starts.length} tried`, ok: starts.length > 25 });
  return res;
}, starts);
let bad = 0; for (const r of out) { if (!r.ok) bad++; console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.from} → ${r.to}${r.solid ? ' (the spot itself is solid; reached from beside it)' : ''}`); }
if (errs.length) console.log(errs.slice(0, 3).join('\n')); console.log(bad || errs.length ? `${bad} cannot be walked to` : `all ${out.length} can be walked to`); await browser.close(); process.exit(bad || errs.length ? 1 : 0);
