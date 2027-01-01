// @vitest-environment node
/**
 * The track behind the village: found from the menu, driven by keys and by two thumbs, left without a trace; what leaves the
 * line comes back to it. And the four booths beside it, each to its end. A real browser, the real car.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eventually, noPair, openPair } from './lib-pair.js';
import { centre, crowding, fingers } from './lib-fingers.js';
import { turned } from '../../src/game/winter/drift/play.js';

const X = await openPair(5303);
let D, P;
const idle = (d) => d.until(() => { const g = window.__w.game; return g.freeOn && !g.busy && !document.querySelector('.w-fade.is-on'); }, null, 30000);
const free = async (d) => { await d.ev(async () => { const g = window.__w.game; g.w.done = ['dawn']; g.menu.close(); await g.free({ from: 'menu' }); g.drift.book().plays.solo = 1; }); await idle(d); };
/** What a calm driver would do now: the wheel to the line ahead, less gas before a corner. */
/** The game's own modules, for a look from inside: as text, or the test runner rewrites the import. */
const mods = (d) => d.ev(`Promise.all(['drift/track', 'drift/play', 'world/places', 'play/save'].map((p) => import('/src/game/winter/' + p + '.js'))).then(([track, play, places, save]) => { window.mod = { track, play, places, save }; })`);
const eyes = (d) => d.ev(async () => { const T = window.mod.track, g = window.__w.game; g.each(() => { const t = g.drift.turn; if (!t || t.t < 0) { window.want = null; return; } const c = t.car.d, e = T.near(c.x, c.z, true), v = Math.hypot(c.v, c.side || 0), a = T.at(e.s + 7 + v * 0.55), to = Math.atan2(a.x - c.x, a.z - c.z), dy = Math.atan2(Math.sin(to - c.yaw), Math.cos(to - c.yaw)), z = T.zoneAt(e.s + 6); window.want = { a: dy > 0.05, d: dy < -0.05, w: v < (z >= 0 ? 11 : 15), s: v > (z >= 0 ? 14 : 19) }; }); });
const start = (d, o) => d.ev(async (o) => { const g = window.__w.game; window.end = undefined; if (!(await g.drift.seated())) throw new Error('no car'); g.drift.drive(o).then((r) => { window.end = r; }); }, o);
const gone = (d) => d.ev(() => { const g = window.__w.game; return { turn: Boolean(g.drift.turn), hud: Boolean(document.querySelector('.w-drift')), cls: g.hud.el.classList.contains('is-drift'), leave: g.mayLeave == null, busy: Boolean(g.busy) }; });
const CLEAN = { turn: false, hud: false, cls: false, leave: true, busy: false };

describe.skipIf(!X)('the track and its booths' + noPair(), () => {
  beforeAll(async () => { await X.start(); [D, P] = await Promise.all([X.device('desk', { w: 1000, h: 600, keep: true }), X.device('phone', { w: 390, h: 844, hasTouch: true, ...(process.env.PAIR_BROWSER === 'webkit' ? {} : { isMobile: true }) })]); await Promise.all([mods(D), mods(P)]); await Promise.all([free(P), eyes(D), eyes(P)]); }, 150000);
  afterAll(async () => { await X?.stop(); }, 60000);

  it('from the opening menu to the yard, in one’s own car, with everything there is to do on one page', async () => {
    await D.ev(() => { window.__w.game.w.done = ['dawn']; window.__w.game.drift.book().plays.solo = 1; }); await D.p.click('[data-m="drift"]'); await eventually(async () => { if (await D.ev(() => Boolean(document.querySelector('.w-device button, .w-ask button'))) ) await D.p.click('.w-device button, .w-ask button'); return D.ev(() => /أنف سنوكي/.test(document.body.textContent) && /دورتين/.test(document.body.textContent)); }, 40000);
    expect(await D.ev(() => { const g = window.__w.game; return [g.me.seat, g.drift.up]; })).toEqual(['driver', true]); await D.p.keyboard.press('Escape'); await idle(D);
  }, 90000);

  it('a lap by keys: nobody drives before the start, the lap counts, and the round leaves nothing behind', async () => {
    await start(D, { laps: 1, s: 100 }); const at = await D.ev(() => { const c = window.__w.game.car.d; return [c.x, c.z]; }); await D.p.keyboard.down('w'); await D.p.waitForTimeout(900); expect(await D.ev(([x, z]) => Math.hypot(window.__w.game.car.d.x - x, window.__w.game.car.d.z - z), at)).toBeLessThan(0.3); await D.p.keyboard.up('w');
    const down = {}; const set = async (k, on) => { if (Boolean(down[k]) !== Boolean(on)) { down[k] = on; await D.p.keyboard[on ? 'down' : 'up'](k); } };
    for (const T = Date.now(); Date.now() - T < 125000;) { const w = await D.ev(() => (window.end !== undefined ? 'end' : window.want)); if (w === 'end') break; if (w) for (const k of 'wasd') await set(k, w[k]); await D.p.waitForTimeout(20); } for (const k of 'wasd') await set(k, false);
    const r = await D.ev(() => window.end); expect(r).toBeTruthy(); expect(r.ok, JSON.stringify(r)).toBe(true); expect(r.laps[0]).toBeGreaterThan(25); expect(r.v).toBeGreaterThanOrEqual(0); expect(await D.ev(() => window.__w.game.w.drift.best.lap)).toBe(r.laps[0]); expect(await gone(D)).toEqual(CLEAN);
  }, 150000);

  it('off the track: R brings the car back to the line; and leaving in the middle is only leaving', async () => {
    await start(D, { laps: 1, s: 100 }); await D.until(() => window.__w.game.drift.turn?.t > 0.5, null, 15000); await D.ev(() => { const g = window.__w.game, c = g.car.d; g.putCar(g.car.id, c.x + 14, c.z + 14, c.yaw + 2); }); await D.p.keyboard.press('r');
    await D.until(async () => { const T = window.mod.track, c = window.__w.game.car.d, e = T.near(c.x, c.z, true); return Math.abs(e.d) < 2 && Math.abs(c.v) < 3; }); await D.ev(() => window.__w.game.drift.quit()); expect(await D.ev(() => window.end)).toBeNull(); expect(await gone(D)).toEqual(CLEAN); await D.ev(() => window.__w.game.drift.yard()); await idle(D);
  }, 60000);

  it('on a telephone: every control is big enough and on nothing else, upright and on its side, and two thumbs drive', async () => {
    const hand = await fingers(P.p); await start(P, { laps: 1, s: 100 }); await P.until(() => window.__w.game.drift.turn?.t > 0, null, 20000); const wrong = [];
    for (const [w, h] of [[390, 844], [360, 640], [844, 390], [667, 375], [568, 320]]) { await P.p.setViewportSize({ width: w, height: h }); await P.p.waitForTimeout(400); const { wrong: bad } = await crowding(P.p, '.w-hud', 'button, .w-stick, .w-drift'); wrong.push(...bad.map((b) => `${w}×${h}: ${b}`)); } expect(wrong).toEqual([]); await P.p.setViewportSize({ width: 390, height: 844 }); await P.p.waitForTimeout(400);
    const [gx, gy] = await centre(P.p, '.w-carpads [data-p="gas"], .w-carpads [data-w="gas"], .w-carpads .is-gas'), [sx, sy] = await centre(P.p, '.w-stick'); await hand.down(1, gx, gy); await P.until(() => window.__w.game.car.d.v > 4, null, 9000);
    const yaw = await P.ev(() => window.__w.game.car.d.yaw); await hand.down(2, sx, sy); await hand.move(2, sx - 46, sy); await P.until((y) => window.__w.game.car.d.yaw - y > 0.12, yaw, 6000); await hand.up(2); await hand.up(1); await P.ev(() => window.__w.game.drift.quit()); expect(await gone(P)).toEqual(CLEAN); await P.ev(() => window.__w.game.drift.yard()); await idle(P);
  }, 90000);

  it('the nose of Snooki: three boxes by going where it is warm, and a time that is kept', async () => {
    await D.ev(() => { window.__w.game.drift.booths.play('hunt'); }); await D.until(() => window.__w.game.drift.booths.on === 'hunt' && !window.__w.game.busy, null, 20000);
    for (let i = 0; i < 3; i++) { await eventually(async () => { await D.ev(() => { const g = window.__w.game, p = g.drift.booths.run?.at; if (p) { g.put(g.who, p[0] + 0.8, p[1], 0); g.settle(...p); } }); await D.p.waitForTimeout(250); return D.ev(() => { const e = document.querySelector('.w-prompt'); return !e.hidden && /يحفر/.test(e.textContent); }); }, 15000); await D.p.keyboard.press('e'); await D.p.waitForTimeout(400); }
    await D.until(() => window.__w.game.drift.booths.on === null && window.__w.game.w.drift.best.hunt > 0, null, 15000); await idle(D); expect(await D.ev(() => document.querySelector('.w-meter')?.hidden ?? true)).toBe(true);
  }, 90000);

  it('a riddle and a picture: a wrong place is no picture, the right one is, three times', async () => {
    const snap = (d, right) => d.ev(async (right) => { const g = window.__w.game, { SIGHTS } = window.mod.play, { SITES } = window.mod.places, goal = document.querySelector('.w-goal').textContent, s = SIGHTS.find((x) => goal.includes(x.clue)), t = right ? s : SIGHTS.find((x) => x !== s && x.site !== s.site), p = SITES[t.site], y = g.space.height(p.x, p.z), cam = g.stage.camera.clone(); cam.position.set(p.x + t.r * 0.5, y + t.up + 1, p.z); cam.lookAt(p.x, y + t.up, p.z); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); if (right !== 'press') { g.onSnap(cam); return s.site; } g.photo(); const see = g.onSnap; g.onSnap = () => { g.onSnap = see; see(cam); }; window.shots = g.w.grow?.stats?.photos ?? g.grow.own.stats.photos ?? 0; document.querySelector('.w-shotui [data-s]').click(); return s.site; }, right);
    await D.ev(() => { window.__w.game.drift.booths.play('photo'); }); await D.until(() => window.__w.game.drift.booths.on === 'photo' && /صورة ١/.test(document.querySelector('.w-goal').textContent)); const a = await snap(D, false); await D.p.waitForTimeout(200); expect(await D.ev(() => /صورة ١/.test(document.querySelector('.w-goal').textContent))).toBe(true);
    const seen = [await snap(D, true)]; expect(seen[0]).toBe(a); await D.until(() => /صورة ٢/.test(document.querySelector('.w-goal').textContent)); seen.push(await snap(D, true)); await D.until(() => /صورة ٣/.test(document.querySelector('.w-goal').textContent)); seen.push(await snap(D, 'press')); /* the button of the camera itself: the last answer puts the camera away, and the picture still counts */ expect(await D.ev(() => (window.__w.game.grow.own.stats.photos ?? 0) - window.shots)).toBe(1); expect(new Set(seen).size).toBe(3); await D.until(() => window.__w.game.w.drift.best.photo === 30, null, 15000); expect(await D.ev(() => window.__w.game.onSnap ?? null)).toBeNull(); await idle(D);
  }, 60000);

  it('the heater: turned until the water is through, on the telephone', async () => {
    await P.ev(() => { window.__w.game.drift.booths.play('repair'); }); await P.p.waitForSelector('.w-tile');
    const tiles = await P.ev(() => [...document.querySelectorAll('.w-tile')].map((b) => [...b.querySelectorAll('path')].reduce((n, p) => n | { 'M20 20L20 0': 1, 'M20 20L40 20': 2, 'M20 20L20 40': 4, 'M20 20L0 20': 8 }[p.getAttribute('d')], 0)));
    const way = (k, from, been) => { for (let n = 0; n < 4; n++) { const t = turned(tiles[k], n); if (!(t & from)) continue; if (k === 15 && t & 2) return [[k, n]]; for (const [bit, dx, dy, back] of [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]]) { const x = (k % 4) + dx, y = Math.floor(k / 4) + dy, q = y * 4 + x; if (bit === from || !(t & bit) || x < 0 || y < 0 || x > 3 || y > 3 || been.has(q)) continue; const w = way(q, back, new Set([...been, q])); if (w) return [[k, n], ...w]; } } return null; };
    const w = way(0, 8, new Set([0])); expect(w).toBeTruthy(); for (const [k, n] of w) for (let i = 0; i < n; i++) if (await P.p.locator(`.w-tile[data-k="${k}"]`).count()) await P.p.tap(`.w-tile[data-k="${k}"]`); await P.until(() => window.__w.game.w.drift.best.repair > 0, null, 15000); await idle(P);
  }, 60000);

  it('a riddle left open does not follow into a story, and choosing it again puts it away', async () => {
    const play = () => D.ev(() => window.__w.game.drift.booths.play('photo')), on = () => D.ev(() => window.__w.game.drift.booths.on); await play(); expect(await on()).toBe('photo'); await play(); expect(await on()).toBeNull();
    await play(); expect(await D.ev(async () => { const g = window.__w.game, was = g.freeOn; g.freeOn = false; await g.sleep(0.2); const r = [g.drift.booths.on, g.onSnap ?? null]; g.freeOn = was; return r; })).toEqual([null, null]); await idle(D);
  }, 40000);

  it('the pause does not hide a touch: the car that rolls on is still counted, and stands before the clock does', async () => {
    await start(D, { laps: 1, s: 60 }); await D.until(() => window.__w.game.drift.turn?.t > 0.2, null, 20000);
    const r = await D.ev(async () => { const g = window.__w.game, t = g.drift.turn, d = t.car.d; d.v = 14; g.paused = true; const a = t.t; await new Promise((ok) => { const f = () => (Math.hypot(d.v, d.side) < 0.1 ? ok() : requestAnimationFrame(f)); f(); }); const b = t.t; await new Promise((ok) => setTimeout(ok, 700)); const c = t.t; g.paused = false; return [b - a, c - b]; }); expect(r[0]).toBeGreaterThan(0.2); expect(r[1]).toBeLessThan(0.15);
    await D.ev(() => window.__w.game.drift.quit()); expect(await gone(D)).toEqual(CLEAN); await idle(D);
  }, 60000);

  it('the dance by keys: the arrows work at once after «يلا»', async () => {
    await D.ev(() => { window.__w.game.drift.booths.play('dabke'); }); await D.p.waitForSelector('.w-stepb'); await D.p.focus('.w-dance [data-go]'); await D.p.keyboard.press('Enter'); await D.until(() => document.querySelector('.w-steps .is-now'), null, 8000);
    await D.p.waitForTimeout(250); /* the light comes on a little before the beat, as for a person */ const k = await D.ev(() => Number(document.querySelector('.w-steps .is-now').dataset.k)); await D.p.keyboard.press(['ArrowRight', 'ArrowLeft', 'ArrowDown'][k]); await D.until(() => document.querySelector('.w-steps .is-ok, .w-steps .is-no'), null, 3000); await D.p.click('.w-dance [data-x]'); await idle(D);
  }, 40000);

  it('the dance: on the beat it is worth nearly everything, and three speeds make one dance', async () => {
    await D.ev(() => { window.__w.game.drift.booths.play('dabke'); }); await D.p.waitForSelector('.w-stepb');
    await D.ev(() => { const beats = [0.86, 0.76, 0.68]; let r = -1, last = null; const f = () => { const s = document.querySelector('.w-dance'); if (!s) return; const go = s.querySelector('[data-go]'); if (!go.hidden) { r++; last = null; go.click(); } const n = s.querySelector('.is-now'); if (n && n !== last) { last = n; setTimeout(() => s.querySelector(`[data-s="${n.dataset.k}"]`)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })), beats[r] * 500); } requestAnimationFrame(f); }; f(); });
    await D.until(() => window.__w.game.w.drift.best.dabke !== undefined, null, 60000); expect(await D.ev(() => window.__w.game.w.drift.best.dabke)).toBeGreaterThan(55); await idle(D);
  }, 90000);

  it('what was won here is not lost when the winter is begun again, and an older save opens as it was', async () => {
    const was = await D.ev(() => { const g = window.__w.game; g.w.coop = { done: { coLens: 1 }, paid: ['coLens'], at: {}, badges: [], last: {} }; const d = JSON.stringify(g.w.drift.best); g.saveNow(); return d; });
    const kept = await D.ev(async () => { const { clean } = window.mod.save, old = clean({ v: 1, done: ['dawn'], who: 'ryan', trail: { a: 1 } }), w = clean(JSON.parse(JSON.stringify(window.__w.game.w))); return { old: [old.done, Boolean(old.trail)], best: JSON.stringify(w.drift.best), coop: w.coop.done }; }); expect(kept.old).toEqual([['dawn'], true]); expect(kept.best).toBe(was); expect(kept.coop).toEqual({ coLens: 1 });
    await D.p.reload(); await D.p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60000 }); expect(await D.ev(() => JSON.stringify(window.__w.game.w.drift.best))).toBe(was); await D.p.click('[data-m="new"]'); await eventually(async () => { if (!(await D.ev(() => window.__w.game.inMenu))) return true; await D.ev(() => { const b = [...document.querySelectorAll('.w-dim [data-y]')].at(-1) ?? document.querySelector('.w-device button, .w-ask button'); b?.click(); }); return false; }, 30000);
    expect(await D.ev(() => { const w = window.__w.game.w; return [w.done, JSON.stringify(w.drift.best), w.coop.done]; })).toEqual([[], was, { coLens: 1 }]);
    expect(await D.ev(() => { const s = Object.keys(sessionStorage).filter((k) => /w1/.test(k)).map((k) => sessionStorage.getItem(k)); return s.some((x) => x.includes('coLens') && x.includes('dabke')); })).toBe(true); // and written, not only held
  }, 90000);

  it('nothing went wrong on either device', () => { expect(X.errors).toEqual([]); });
});
