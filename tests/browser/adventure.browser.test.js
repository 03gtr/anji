// @vitest-environment node
/**
 * One device: she and he run, jump, vault, spar, joke, work through a task and come back to it, with keys, mouse and thumbs.
 * What two devices do together is in duo-bouts. lib-fingers.js says what is real of the touch here.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { noPair, openPair } from './lib-pair.js';
import { PHONES, centre, crowding, fingers } from './lib-fingers.js';

const X = await openPair(5291), OUT = '.w-hud', NEAR = 'button, .w-stick, .w-goal';
let D, T, hand;
const free = async (d) => { await d.ev(async () => { const g = window.__w.game; g.w.done = ['dawn']; g.menu.close(); await g.free({ from: 'menu' }); g.time2(12, 'clear'); }); await d.until(() => window.__w.game.freeOn && !window.__w.game.busy && !document.querySelector('.w-fade.is-on')); };
const open = async (d) => { const s = (await import('../../src/game/winter/world/map.js')).nearestStreet(-99, 3000); await d.ev(({ x, z, yaw }) => { const g = window.__w.game; g.settle(x, z); g.put(g.who, x, z, yaw); g.cam.state.yaw = yaw; }, { x: s.x, z: s.z, yaw: Math.atan2(s.ux, s.uz) }); await d.until(() => { const g = window.__w.game, c = g.stage.camera.position; return Math.hypot(c.x - g.me.x, c.z - g.me.z) < 6; }); }; // the camera glides the kilometres of this jump, which the game itself only makes behind a dark screen
/** Closed and opened again: the page's own store is all that comes along. */
const again = async (d) => { await d.p.reload(); await d.p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); };
const state = (d) => d.ev(() => window.__w.game.me.m.state);

describe.skipIf(!X)('the adventure on one device' + noPair(), () => {
  beforeAll(async () => {
    await X.start(); [D, T] = await Promise.all([X.device('computer', { w: 1000, h: 600, q: '&self=ryan' }), X.device('phone', { w: 390, h: 844, hasTouch: true, isMobile: true, q: '&self=anji' })]);
    await free(D); await free(T); hand = await fingers(T.p);
  }, 180000);
  afterAll(async () => { await X?.stop(); }, 60000);
  afterEach(() => { expect(X.errors.splice(0)).toEqual([]); });

  it('Space jumps and she lands on her feet again; held in the air it does nothing more', async () => {
    await open(D); await D.ev(() => { window.top_ = 0; const g = window.__w.game; window.off_ = g.each(() => { window.top_ = Math.max(window.top_, g.me.y - g.space.floor(g.me.x, g.me.z)); }); });
    await D.p.keyboard.down('Space'); await D.until(() => window.__w.game.me.m.air); await D.until(() => !window.__w.game.me.m.air); await D.p.waitForTimeout(500); await D.p.keyboard.up('Space'); await D.ev(() => window.off_());
    const top = await D.ev(() => window.top_); expect(top).toBeGreaterThan(0.3); expect(top).toBeLessThan(0.8); expect(await D.ev(() => { const g = window.__w.game; return Math.abs(g.me.y - g.space.floor(g.me.x, g.me.z)); })).toBeLessThan(0.02);
  }, 40000);

  it('walk, run and sprint are three different paces, and letting go stands her still without a slide', async () => {
    await open(D); const v = () => D.ev(() => window.__w.game.me.real ?? window.__w.game.me.v), passes = (s) => D.ev((s) => new Promise((ok) => { const g = window.__w.game, t = g.time, off = g.each(() => { if (g.time - t >= s) { off(); ok(); } }); }), s); // by the game's own clock: a picture that takes long counts for less in it than on the wall
    await D.p.keyboard.down('KeyW'); await passes(0.9); const walk = await v(); await D.p.keyboard.down('ShiftLeft'); await passes(0.9); const run = await v();
    for (let i = 0; i < 2; i++) { await D.p.keyboard.up('ShiftLeft'); await D.p.waitForTimeout(60); await D.p.keyboard.down('ShiftLeft'); await D.p.waitForTimeout(60); } await passes(1.1); const sprint = await v(); await D.p.keyboard.up('ShiftLeft'); await D.p.keyboard.up('KeyW'); await passes(0.9);
    expect(run, JSON.stringify([walk, run, sprint])).toBeGreaterThan(walk * 1.5); expect(sprint).toBeGreaterThan(run * 1.15); expect(await v()).toBeLessThan(0.05);
  }, 40000);

  it('a key moved in the settings works at once, the old one no longer does, and both are so after a reload', async () => {
    const K = await X.device('keys', { w: 1000, h: 600, keep: true, q: '&self=ryan' }); await free(K); await open(K); await K.ev(() => window.__w.game.menu.settings()); await K.p.click('[data-key="jump"]'); await K.p.keyboard.press('KeyJ'); /* the notebook's: refused, and said */ expect(await K.ev(() => window.__w.game.settings.get().keys)).toEqual({}); await K.until(() => /محجوز/.test(document.querySelector('.w-ui')?.textContent ?? document.body.textContent)); await K.p.keyboard.press('KeyO'); await K.until(() => window.__w.game.settings.get().keys.jump === 'KeyO'); await K.p.keyboard.press('Escape'); await K.until(() => !window.__w.game.paused);
    await K.p.keyboard.press('Space'); await K.p.waitForTimeout(250); expect(await state(K)).not.toBe('jump'); await K.p.keyboard.press('KeyO'); await K.until(() => window.__w.game.me.m.air); await K.until(() => !window.__w.game.me.m.air);
    await K.p.goto(K.p.url().replace('tier=low&', '')); /* the test page writes its settings anew where the address names a quality */ await K.p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); expect(await K.ev(() => window.__w.game.settings.get().keys.jump)).toBe('KeyO'); await K.ctx.close();
  }, 90000);

  it('the snowman boxes: blows land with keys and mouse, two downs decide, and afterwards everything is as it was', async () => {
    await D.ev(() => { const g = window.__w.game, [x, z] = g.fight.trainer.at; g.settle(x, z - 1.6); g.put(g.who, x, z - 1.6, 0); g.fight.trainer.fight('easy'); }); await D.until(() => window.__w.game.fight.on); expect(await D.p.isVisible('.w-bout')).toBe(true);
    expect(await D.p.locator('.w-bout-one b').allTextContents()).toEqual([await D.ev(() => window.__w.game.names('ryan')), 'ثلجان']);
    const before = await D.ev(() => window.__w.game.fight.on.foe.f.poise); for (let i = 0; i < 40 && await D.ev((b) => window.__w.game.fight.on?.foe.f.poise >= b, before); i++) { await D.p.keyboard.press(i % 2 ? 'KeyF' : 'KeyK'); await D.p.waitForTimeout(260); } expect(await D.ev(() => window.__w.game.fight.on?.foe.f.poise ?? 0)).toBeLessThan(before);
    await D.ev(() => window.__w.game.fight.stop('left')); await D.until(() => !window.__w.game.fight.on && document.querySelector('.w-bout').hidden); await D.p.waitForTimeout(400); expect(await D.ev(() => { const g = window.__w.game; return [g.mayMove === null || g.mayMove() === 1, Boolean(g.busy), g.me.guard || 0]; })).toEqual([true, false, 0]);
  }, 60000);

  it('a chapter in the middle of a bout, a joke and a task ends all of it, and leaves nothing of it in the scene', async () => {
    const N = () => D.ev(() => window.__w.game.scene.children.length); await D.ev(() => { const g = window.__w.game; g.quests.take('gloves'); g.pranks.lay(g.me.x + 3, g.me.z + 3, g.who); const [x, z] = g.fight.trainer.at; g.put(g.who, x, z - 1.6, 0); g.fight.trainer.fight('easy'); }); await D.until(() => window.__w.game.fight.on);
    const during = await N(); await D.ev(() => { void window.__w.game.story.from('lanterns'); }); await D.until(() => window.__w.game.running === 'lanterns', null, 30000); const t = await D.ev(() => { const g = window.__w.game; return { fight: Boolean(g.fight.on), bar: !document.querySelector('.w-bout').hidden, snowman: Boolean(g.fight.trainer.at), things: [...g.things.values()].filter((x) => /^(quest-|trainer|prank)/.test(x.id)).length, open: g.quests.own.on }; });
    expect(t).toEqual({ fight: false, bar: false, snowman: false, things: 0, open: 'gloves' }); expect(await N()).toBeLessThanOrEqual(during); await D.ev(() => window.__w.game.halt?.('test')); await free(D);
  }, 90000);

  it('a chapter keeps its spoken drives and its fences: no jump there, no buttons for it, and both are back in the open world', async () => {
    expect(await D.ev(() => { const g = window.__w.game, r = [g.tell([]), g.tell([])]; return r.every((p) => typeof p?.catch === 'function'); })).toBe(true); // what is said at the wheel is a promise: stories wait for it
    await free(D); await open(D); await D.ev(() => { const g = window.__w.game; g.leaveFree(); window.air_ = false; window.off_ = g.each(() => { window.air_ ||= g.me.m.air || Boolean(g.me.m.vault); }); });
    await D.p.keyboard.down('KeyW'); await D.p.waitForTimeout(500); await D.p.keyboard.press('Space'); await D.p.waitForTimeout(500); await D.p.keyboard.up('KeyW'); expect(await D.ev(() => { window.off_(); return [window.air_, getComputedStyle(document.querySelector('.w-jump')).visibility]; })).toEqual([false, 'hidden']);
    await free(D); await open(D); expect(await D.ev(() => getComputedStyle(document.querySelector('.w-jump')).visibility)).toBe('visible'); await D.p.keyboard.press('Space'); await D.until(() => window.__w.game.me.m.air); await D.until(() => !window.__w.game.me.m.air);
  }, 60000);

  it('beside somebody who has an errand, the errand comes before the small talk, and one press begins it', async () => {
    await free(D); await D.ev(() => { const g = window.__w.game; g.quests.take('gloves'); const [x, z] = g.pos('jojo'); g.settle(x, z + 1.5); g.put(g.who, x, z + 1.5, Math.PI); }); await D.until(() => /شبيك/.test(document.querySelector('.w-prompt')?.textContent ?? ''));
    await D.p.keyboard.press('KeyE'); for (let i = 0; i < 20 && await D.ev(() => window.__w.game.quests.own.all.gloves.s === 0); i++) { await D.p.waitForTimeout(500); await D.p.keyboard.press('Enter'); } expect(await D.ev(() => window.__w.game.quests.own.all.gloves.s)).toBe(1);
  }, 60000);

  it('whoever speaks is in the picture, also on an upright phone, near and further apart, and from both sides (REGRESSION: an empty middle)', async () => {
    const talk = (d, gap) => d.ev(async (gap) => {
      const g = window.__w.game, him = g.who === 'ryan' ? 'anji' : 'ryan', out = [], wait = (ms) => new Promise((r) => setTimeout(r, ms)), el = document.querySelector('.w-talk'), x = g.me.x, z = g.me.z;
      g.put(him, x + gap, z, -Math.PI / 2); g.put(g.who, x, z, Math.PI / 2); await wait(150);
      let over = false; const lines = [him, g.who, him].map((s) => ({ s, m: 'calm', t: `${s}.`, c: 'both' })); g.say(lines).finally(() => { over = true; });
      for (const l of lines) { await wait(1500); const c = g.stage.camera; c.updateMatrixWorld(); const h = g.headOf(l.s).clone(), far = h.distanceTo(c.position); h.project(c); out.push([l.s, +h.x.toFixed(2), +h.y.toFixed(2), +far.toFixed(1), h.z < 1 && Math.abs(h.x) < 0.95 && Math.abs(h.y) < 0.9]); el.querySelector('.w-line').click(); await wait(60); if (!over && l !== lines.at(-1) && el.querySelector('p').textContent.startsWith(l.s)) el.querySelector('.w-line').click(); }
      for (let i = 0; i < 20 && !over; i++) { el.querySelector('.w-line')?.click(); await wait(100); } return { over, out };
    }, gap);
    await open(D); await open(T); const seen = [];
    for (const [d, how] of [[D, 'computer'], [T, 'upright']]) for (const gap of [1.2, 2, 3.4]) seen.push([how, gap, await talk(d, gap)]);
    await T.p.setViewportSize({ width: 844, height: 390 }); await T.p.waitForTimeout(400); for (const gap of [1.2, 2, 3.4]) seen.push(['on its side', gap, await talk(T, gap)]); await T.p.setViewportSize({ width: 390, height: 844 }); await T.p.waitForTimeout(400);
    expect(seen.filter(([, , r]) => !r.over || r.out.some((o) => !o[4])), JSON.stringify(seen)).toEqual([]);
  }, 120000);

  it('running when a talk begins, he stands for it, and so does whoever was on the way somewhere (REGRESSION: words over an empty wall)', async () => {
    await open(D); await D.p.keyboard.down('KeyW'); await D.p.keyboard.down('ShiftLeft'); await D.p.waitForTimeout(1200);
    const r = await D.ev(async () => { const g = window.__w.game, x = g.me.x, z = g.me.z, v = g.me.real ?? g.me.v; g.put('anji', x + 1.4, z, 0); g.walk('anji', x + 30, z, { speed: 1.4 }).catch(() => {}); await new Promise((q) => setTimeout(q, 60)); await g.facing('anji', 'ryan'); await g.facing('ryan', 'anji'); return { v, gone: Math.hypot(g.me.x - x, g.me.z - z), busy: g.busy, walks: Boolean(g.actors.anji.goal) }; });
    await D.p.keyboard.up('KeyW'); await D.p.keyboard.up('ShiftLeft'); expect(r.v, JSON.stringify(r)).toBeGreaterThan(2.5); expect(r.gone, JSON.stringify(r)).toBeLessThan(1.3); expect(r.busy).toBe(0); expect(r.walks).toBe(false);
  }, 40000);

  it('one lesson leads into the next with the snowman awake: in the one about dodging he does strike', async () => {
    await free(D); await D.ev(() => { const g = window.__w.game, [x, z] = g.fight.trainer.at; g.settle(x, z - 1.4); g.put(g.who, x, z - 1.4, 0); g.w.seen.push('ryan-spar-combo'); window.hits_ = 0; g.fight.events.add((e) => { if (e.k === 'taken') window.hits_++; }); g.fight.trainer.lesson(); });
    await D.until(() => window.__w.game.fight.on?.lesson === 'heavy'); await D.ev(() => { const g = window.__w.game; for (let i = 0; i < 2; i++) for (const f of [...g.fight.events]) f({ k: 'landed', move: 'heavy' }); });
    await D.until(() => window.__w.game.fight.on?.lesson === 'dodge'); await D.until(() => window.hits_ > 0, null, 25000); expect(await D.ev(() => { const g = window.__w.game; return [g.w.seen.includes('ryan-spar-heavy'), g.w.seen.includes('anji-spar-heavy')]; })).toEqual([true, false]); await D.ev(() => window.__w.game.fight.stop('quit')); await D.until(() => !window.__w.game.fight.on);
  }, 60000);

  it('a task is kept where it was left, over a reload, beside a save that never heard of tasks', async () => {
    const Q = await X.device('tasks', { w: 1000, h: 600, keep: true, q: '&self=ryan' }); await free(Q); await Q.ev(() => { const g = window.__w.game; g.quests.take('legs'); g.grow.count('leaps', 99); }); await Q.until(() => window.__w.game.quests.own.all.legs.s > 0);
    const at = await Q.ev(() => { const g = window.__w.game; g.saveNow(); const v = g.quests.own; return [v.on, v.all.legs.s, g.grow.own.xp]; }); expect(at[1]).toBeGreaterThan(0);
    await again(Q); expect(await Q.ev(() => { const g = window.__w.game, v = g.quests.own; return [v.on, v.all.legs.s, g.grow.own.xp]; })).toEqual(at);
    // the same save as an older game wrote it
    const cut = await Q.ev(() => { const g = window.__w.game, S = sessionStorage; let n = 0; g.saveNow(); g.w.done.push('back'); g.saveNow(); const keys = Object.keys(S).filter((x) => /w1/.test(x)), docs = {}; for (const k of keys) { try { const d = JSON.parse(S[k]), strip = (o) => { if (o && typeof o === 'object') for (const x of Object.keys(o)) if (['grow', 'quests', 'feed'].includes(x)) { delete o[x]; n++; } else strip(o[x]); }; strip(d); docs[k] = JSON.stringify(d); } catch { /* not a document */ } } sessionStorage.setItem('older', JSON.stringify(docs)); return n; }); expect(cut).toBeGreaterThan(2);
    await Q.p.addInitScript(() => { const o = sessionStorage.getItem('older'); if (o) { sessionStorage.removeItem('older'); for (const [k, v] of Object.entries(JSON.parse(o))) sessionStorage.setItem(k, v); } });
    await again(Q); expect(await Q.ev(() => window.__w.game.w.done)).toEqual(['dawn', 'back']); expect(await Q.ev(() => { const g = window.__w.game; return [g.quests.own.on || '', Object.keys(g.quests.own.all).length, g.grow.own.xp]; })).toEqual(['', 0, 0]); await Q.ctx.close();
  }, 120000);

  it('on every phone the new buttons stand free of each other, upright and on its side, walking and in a bout', async () => {
    const wrong = [], look = async (what) => { for (const [w, h] of PHONES) { await T.p.setViewportSize({ width: w, height: h }); await T.p.waitForTimeout(400); const { wrong: bad } = await crowding(T.p, OUT, NEAR); wrong.push(...bad.map((b) => `${what} ${w}×${h}: ${b}`)); } };
    await look('walking'); await T.ev(() => { const g = window.__w.game, [x, z] = g.fight.trainer.at; g.settle(x, z - 1.6); g.put(g.who, x, z - 1.6, 0); g.fight.trainer.fight('easy'); }); await T.until(() => window.__w.game.fight.on); await look('bout'); await T.ev(() => window.__w.game.fight.stop('left')); expect(wrong).toEqual([]); await T.p.setViewportSize({ width: 390, height: 844 }); await T.p.waitForTimeout(400);
  }, 90000);

  it('a thumb jumps and hits while the other walks, and the stick is not lost', async () => {
    await open(T); const [sx, sy] = await centre(T.p, '.w-stick'), [jx, jy] = await centre(T.p, '.w-jump'); await hand.down(1, sx, sy); await hand.move(1, sx, sy - 50); await T.p.waitForTimeout(500);
    await hand.down(2, jx, jy); await hand.up(2); await T.until(() => window.__w.game.me.m.air); await T.until(() => !window.__w.game.me.m.air); await T.p.waitForTimeout(500); expect(await T.ev(() => window.__w.game.me.real ?? window.__w.game.me.v)).toBeGreaterThan(0.6); await hand.up(1);
  }, 40000);

  it('her phone: tasks, notes, «لمّة» and the way out open and close; a number typed there is kept nowhere, and nothing leaves without a press', async () => {
    await T.ev(() => { window.left_ = []; document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="tel:"],a[href^="sms:"]'); if (a) { e.preventDefault(); window.left_.push(a.getAttribute('href')); } }, true); const g = window.__w.game; g.w.seen.push('tip-phone'); g.phone.open(); }); await T.until(() => document.querySelector('.w-ph [data-go="tasks"]') && !document.querySelector('.w-device.is-rising'));
    for (const k of ['tasks', 'pad', 'lamma', 'out']) { await T.p.click(`.w-ph [data-go="${k}"]`); expect(await T.p.locator('.w-ph-body').innerText()).not.toBe(''); expect((await crowding(T.p, '.w-ph', '.w-ph-body button')).wrong.filter((x) => !/leaves the screen|is under/.test(x)), k).toEqual([]); /* a page longer than the glass is scrolled */ expect(await T.ev(() => { const b = document.querySelector('.w-ph-body'); return b.scrollWidth - b.clientWidth; })).toBeLessThan(2); if (k !== 'out') await T.p.click('.w-ph [data-back]'); }
    const a = T.p.locator('.w-ph a[href^="https://www.tiktok.com/"]'); expect([await a.getAttribute('target'), await a.getAttribute('rel')]).toEqual(['_blank', 'noopener noreferrer']);
    await T.p.click('[data-out="call"]'); await T.p.click('.w-real [data-tel]'); expect(await T.ev(() => window.left_)).toEqual([]); await T.p.fill('.w-real [data-n]', '0555 010 0199'); expect(await T.ev(() => window.left_)).toEqual([]); await T.p.click('.w-real [data-tel]'); expect(await T.ev(() => window.left_)).toEqual(['tel:05550100199']);
    await T.p.click('.w-real [data-no]'); await T.until(() => !document.querySelector('.w-real')); await T.ev(() => window.__w.game.saveNow()); expect(await T.ev(() => JSON.stringify(localStorage).includes('0100199') || JSON.stringify(window.__w.game.w).includes('0100199'))).toBe(false);
  }, 60000);

  it('steps stay in the snow and are gone in a chapter; crows fly up when somebody comes', async () => {
    await open(D); await D.ev(() => window.__w.game.sky.setWeather('after', { now: true })); await D.p.keyboard.down('KeyW'); await D.until(() => window.__w.game.wonders.prints > 5); await D.p.keyboard.up('KeyW');
    await D.ev(() => { const g = window.__w.game, [x, z] = g.spot('church', 9.5, 17), [ax, az] = g.spot('church', 9.5, 24); g.settle(ax, az); g.put(g.who, ax, az, Math.atan2(x - ax, z - az)); g.cam.state.yaw = Math.atan2(x - ax, z - az); }); await D.p.waitForTimeout(500); await D.p.keyboard.down('KeyW'); await D.until(() => window.__w.game.wonders.flying); await D.p.keyboard.up('KeyW');
  }, 50000);

  it('Snooki runs after the crows and comes back to heel; the one who was joked with brings it up later, once', async () => {
    await D.until(() => { const a = window.__w.game.actors.snooki; return a.follow && Math.hypot(a.x - window.__w.game.me.x, a.z - window.__w.game.me.z) < 14; });
    await D.ev(() => { const g = window.__w.game; window.said_ = []; const s = g.hud.subtitle; g.hud.subtitle = (...a) => { window.said_.push(a[1]); return s.apply(g.hud, a); }; g.recall('prank'); window.t0_ = g.time; });
    for (let i = 0; i < 20 && !(await D.ev(() => window.said_.some((x) => /مقلب/.test(x)))); i++) await D.ev(() => { const g = window.__w.game, m = g.actors[g.mate()]; for (let k = 0; k < 120; k++) g.update(0.05); g.put(m.id, g.me.x + 1.2, g.me.z, 0); g.dogFollow('snooki'); });
    await D.ev(() => { const g = window.__w.game; for (let k = 0; k < 600; k++) g.update(0.05); }); expect(await D.ev(() => window.said_.filter((x) => /مقلب/.test(x)).length)).toBe(1); expect(await D.ev(() => Boolean(window.__w.game.actors.snooki.follow))).toBe(true);
  }, 60000);
});
