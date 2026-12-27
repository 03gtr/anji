// @vitest-environment node
/**
 * Two thumbs on the winter: the run button is there and free on every size, runs for as long as it is held and not a moment
 * longer, beside the stick, the look and the other buttons; the keyboard is what it was. lib-fingers.js says what is real here.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { noPair, openPair } from './lib-pair.js';
import { PHONES, centre, crowding, fingers } from './lib-fingers.js';

const X = await openPair(5330);
let D, hand;
const free = async (d) => { await d.ev(async () => { const g = window.__w.game; g.w.done = ['dawn']; g.menu.close(); await g.free({ from: 'menu' }); }); await d.until(() => window.__w.game.freeOn && !window.__w.game.busy && !document.querySelector('.w-fade.is-on')); };
/** An open place with nothing in the way, so that how far she gets says how fast she is. */
const open = async (d) => { const s = (await import('../../src/game/winter/world/map.js')).nearestStreet(-99, 3000); await d.ev(({ x, z, yaw }) => { const g = window.__w.game; g.settle(x, z); g.put(g.w.who, x, z, yaw); g.stage.cam && 0; }, { x: s.x, z: s.z, yaw: Math.atan2(s.ux, s.uz) }); };
const pace = (d, ms = 900) => d.ev((ms) => new Promise((ok) => { const g = window.__w.game, me = g.me; let far = 0, was = [me.x, me.z], t0 = performance.now(); const f = (t) => { far += Math.hypot(me.x - was[0], me.z - was[1]); was = [me.x, me.z]; if (t - t0 < ms) requestAnimationFrame(f); else ok(me.v ?? far / ((t - t0) / 1000)); }; requestAnimationFrame(f); }), ms);
const held = (d) => d.ev(() => document.querySelector('.w-run').classList.contains('is-down'));

describe.skipIf(!X)('two thumbs in the winter' + noPair(), () => {
  beforeAll(async () => { await X.start(); D = await X.device('phone', { w: 390, h: 844, hasTouch: true, isMobile: true }); await free(D); await open(D); hand = await fingers(D.p); }, 120000);
  afterAll(async () => { await X?.stop(); }, 60000);

  it('on foot, the run button is on every phone and tablet, upright and on its side: big enough, on the glass, and on nothing else', async () => {
    const wrong = [];
    for (const [w, h] of PHONES) {
      await D.p.setViewportSize({ width: w, height: h }); await D.p.waitForTimeout(450);
      const { wrong: bad, seen } = await crowding(D.p, '.w-hud', 'button, .w-stick, .w-goal'); wrong.push(...bad.map((b) => `${w}×${h}: ${b}`)); expect(seen.some((s) => /ركض/.test(s)), `${w}×${h}`).toBe(true); expect(seen.length).toBeGreaterThan(4);
    }
    expect(wrong).toEqual([]); await D.p.setViewportSize({ width: 390, height: 844 }); await D.p.waitForTimeout(300);
  }, 60000);

  it('held with the stick she runs; let go she walks again at once, and the stick was never lost', async () => {
    const [sx, sy] = await centre(D.p, '.w-stick'), [rx, ry] = await centre(D.p, '.w-run');
    await hand.down(1, sx, sy); await hand.move(1, sx, sy - 50); await D.p.waitForTimeout(700); const walk = await pace(D);
    await hand.down(2, rx, ry); expect(await held(D)).toBe(true); await D.p.waitForTimeout(700); const run = await pace(D);
    await hand.up(2); expect(await held(D)).toBe(false); await D.p.waitForTimeout(700); const again = await pace(D);
    await hand.up(1); await D.p.waitForTimeout(600); const still = await pace(D, 400);
    expect(walk).toBeGreaterThan(0.8); expect(run, JSON.stringify([walk, run, again, still])).toBeGreaterThan(walk * 1.6); expect(again).toBeLessThan(walk * 1.15); expect(again).toBeGreaterThan(walk * 0.85); expect(still).toBeLessThan(0.1);
  }, 60000);

  it('while she runs, the thumb that holds the button turns the view, a third finger does too, and a tap on another button works', async () => {
    const [sx, sy] = await centre(D.p, '.w-stick'), [rx, ry] = await centre(D.p, '.w-run'), yaw = () => D.ev(() => { const c = window.__w.game.stage.camera, e = c.matrixWorld.elements; return Math.atan2(e[8], e[10]); }), turned = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    await hand.down(1, sx, sy); await hand.move(1, sx, sy - 50); await hand.down(2, rx, ry); await D.p.waitForTimeout(500);
    const a = await yaw(); for (let i = 1; i <= 8; i++) await hand.move(2, rx - i * 12, ry); await D.p.waitForTimeout(500); const b = await yaw(); expect(turned(a, b)).toBeGreaterThan(0.15); expect(await held(D)).toBe(true);
    await D.ev(() => { window.called = 0; window.__w.game.controls.on('dog', () => window.called++); }); const [dx, dy] = await centre(D.p, '.w-walkpads [data-w="dog"]'); await hand.down(3, dx, dy); await hand.up(3); await D.until(() => window.called === 1);
    await D.p.waitForTimeout(400); expect(await D.ev(() => window.called)).toBe(1); expect(await held(D)).toBe(true); expect(await pace(D, 500)).toBeGreaterThan(2.2);
    await hand.up(2); await hand.up(1);
  }, 60000);

  it('a cancelled touch and a page put aside let go of it, and a finger lifted under the pause menu is not forgotten', async () => {
    const [rx, ry] = await centre(D.p, '.w-run'), runs = () => D.ev(() => window.__w.game.controls.read().run);
    await hand.down(1, rx, ry); expect(await runs()).toBe(true); await hand.cancel(); expect([await held(D), await runs()]).toEqual([false, false]);
    await hand.down(1, rx, ry); await D.ev(() => window.dispatchEvent(new Event('blur'))); expect([await held(D), await runs()]).toEqual([false, false]); await hand.up(1);
    await hand.down(1, rx, ry); await D.ev(() => window.__w.game.controls.fire('pause')); await D.until(() => window.__w.game.paused); await hand.up(1); /* lifted while the menu is in front of it */ expect(await held(D)).toBe(false); await D.p.click('[data-p="go"]'); await D.until(() => !window.__w.game.paused); expect(await runs()).toBe(false);
  }, 60000);

  it('her phone: said once what it is for, then the chapter that waits is on its first page, and begins from there', async () => {
    const H = await X.device('hers', { w: 390, h: 844, hasTouch: true, isMobile: true, q: '&self=anji' }); await free(H); await H.ev(() => { window.__w.game.setWho('anji'); window.__w.game.w.done = ['dawn', 'back']; window.__w.game.phone.open(); });
    await H.p.click('[data-tip]'); expect(await H.p.$('[data-tip]')).toBe(null); const card = '.w-ph-card.is-goal'; expect(await H.p.textContent(card)).toContain('ثلاثة فوانيس'); await H.p.waitForTimeout(900); /* it is lifted first, and grows on the way */ expect((await crowding(H.p, '.w-ph', '.w-ph-body button, .w-ph-head button', 40)).wrong.filter((x) => /px$/.test(x))).toEqual([]);
    await H.ev(() => { window.__w.game.phone.close(); }); await H.until(() => !window.__w.game.paused); await H.ev(() => window.__w.game.phone.open()); expect(await H.p.$('[data-tip]')).toBe(null); // not said twice
    await H.p.click(card); expect(await H.p.textContent('.w-ph-title')).toBe('المهمة'); await H.p.click('[data-story]'); await H.until(() => window.__w.game.running === 'lanterns' && !document.querySelector('.w-device')); expect(await H.ev(() => window.__w.game.w.done)).toEqual(['dawn', 'back']); await H.ctx.close();
  }, 90000);

  it('at the wheel the walking buttons are gone, and the car’s own stand free of each other on every size', async () => {
    await D.ev(async () => { const g = window.__w.game; g.setWho('anji'); g.putCar('hers', g.me.x + 4, g.me.z, g.me.yaw ?? 0); await g.enter('anji', 'hers', 'driver', { quick: true }); }); await D.until(() => document.querySelector('.is-driving'));
    const wrong = []; for (const [w, h] of PHONES) { await D.p.setViewportSize({ width: w, height: h }); await D.p.waitForTimeout(450); const { wrong: bad, seen } = await crowding(D.p, '.w-hud', 'button, .w-stick, .w-goal'); wrong.push(...bad.map((b) => `${w}×${h}: ${b}`)); expect(seen.some((s) => /ركض/.test(s))).toBe(false); }
    expect(wrong).toEqual([]); await D.p.setViewportSize({ width: 390, height: 844 });
  }, 60000);

  it('on a computer Shift still runs, the arrows still walk, and no button is drawn', async () => {
    const C = await X.device('computer', { w: 1000, h: 600 }); await free(C); await open(C); expect(await C.p.isVisible('.w-run')).toBe(false);
    await C.p.keyboard.down('KeyW'); await C.p.waitForTimeout(700); const walk = await pace(C, 700); await C.p.keyboard.down('ShiftLeft'); await C.p.waitForTimeout(700); const run = await pace(C, 700); await C.p.keyboard.up('ShiftLeft'); await C.p.keyboard.up('KeyW'); expect(run, JSON.stringify([walk, run])).toBeGreaterThan(walk * 1.6);
    await C.ctx.close(); expect(X.errors).toEqual([]);
  }, 90000);
});
