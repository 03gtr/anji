import { describe, it, expect } from 'vitest';
import { nearestRoad, pathLength, roadEdge, roads, route } from '../../src/game/winter/world/map.js';
import { SITES, regionOf } from '../../src/game/winter/world/places.js';
import { height } from '../../src/game/winter/world/terrain.js';
import { local } from '../../src/game/winter/world/buildings.js';
import { ORNAMENTS, GIFTS, SEASON, ready } from '../../src/game/winter/play/free.js';
import { HUNT, BELL_ORDER, BELLS, CODE } from '../../src/game/winter/play/hunt.js';
import { fresh } from '../../src/game/winter/play/save.js';
import { PAPERS } from '../../src/game/winter/world/props.js';

describe('the three villages', () => {
  it('are real roads, all joined: every place can be driven to from every other', () => { for (const a of Object.values(SITES)) for (const b of [SITES.garden, SITES.telskofChurch]) { if (a === b) continue; const p = route(...b.road, ...a.road); expect(p.length, `${b.id}→${a.id}`).toBeGreaterThan(1); const e = p.at(-1); const n = nearestRoad(...a.road); expect(Math.hypot(e[0] - n.x, e[1] - n.z), a.id).toBeLessThan(1); } });
  it('a way begins where it is asked from, and does not run past its end and back', () => { const a = SITES.garden.road, b = SITES.meeting.road, p = route(...a, ...b); expect(Math.hypot(p[0][0] - a[0], p[0][1] - a[1])).toBeLessThan(1); const [u, v, w] = p.slice(-3), dot = (v[0] - u[0]) * (w[0] - v[0]) + (v[1] - u[1]) * (w[1] - v[1]); expect(dot / (Math.hypot(v[0] - u[0], v[1] - u[1]) * Math.hypot(w[0] - v[0], w[1] - v[1]))).toBeGreaterThan(-0.9); expect(route(...a, ...a)).toHaveLength(1); });
  it('lie one after the other along the same way: القوش, الشرفية, تلسقف', () => { expect(regionOf(0, SITES.garden.z)).toBe('alqosh'); expect(regionOf(0, SITES.meeting.z)).toBe('sharafiya'); expect(regionOf(0, SITES.work.z)).toBe('telskof'); const d = (a, b) => pathLength(route(...SITES[a].road, ...SITES[b].road)); expect(d('garden', 'work')).toBeGreaterThan(d('garden', 'meeting')); });
  it('a way never leaves the road', () => { const p = route(...SITES.garden.road, ...SITES.work.road); for (let i = 1; i < p.length; i++) for (const t of [0.25, 0.5, 0.75]) expect(roadEdge(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t)).toBeLessThan(1.5); });
  it('the ground is a number everywhere, and the monastery is up the mountain', () => { for (const r of roads) for (const [x, z] of r.p) expect(Number.isFinite(height(x, z))).toBe(true); expect(height(SITES.hormizd.x, SITES.hormizd.z)).toBeGreaterThan(height(SITES.garden.x, SITES.garden.z) + 30); });
  it('no place stands on a road', () => { for (const s of Object.values(SITES)) expect(roadEdge(s.x, s.z), s.id).toBeGreaterThan(0.5); });
});
describe('what is hidden in them', () => {
  it('baubles lie off the roads, in places that exist', () => { for (const [site, x, z] of ORNAMENTS) { expect(SITES[site], site).toBeTruthy(); expect(roadEdge(...local(SITES[site], x, z)), `${site} ${x} ${z}`).toBeGreaterThan(-0.5); } expect(new Set(ORNAMENTS.map(String)).size).toBe(ORNAMENTS.length); });
  it('the hunt can be solved from what it says', () => { expect(HUNT.map((h) => h.id)).toEqual(['note', 'bells', 'code', 'door']); expect([...BELL_ORDER].sort()).toEqual([0, 1, 2, 3]); const f = BELL_ORDER.map((i) => BELLS[i].f); expect(f).toEqual([...f].sort((a, b) => b - a)); expect(CODE).toMatch(/^\d{3}$/); for (const h of HUNT) expect(h.hints.length).toBeGreaterThan(0); expect(HUNT[0].hints[0]).not.toContain(CODE); });
  it('the season asks for things that exist', () => { const w = fresh(); expect(ready(w)).toBe(0); w.home = { tree: 'classic', door: 'pine', roof: 'warm', gate: 'warm' }; w.meals = { tea: 3 }; w.gifts = { ryan: 'scarf|red', anji: 'book|red', snooki: 'bone|red', husky: 'duck|red' }; w.shots = ['both']; w.seen = ['hanna-feast']; expect(ready(w)).toBe(SEASON.length); expect(Object.keys(GIFTS)).toEqual(['ryan', 'anji', 'snooki', 'husky']); expect(Object.keys(PAPERS)).toHaveLength(4); });
});
