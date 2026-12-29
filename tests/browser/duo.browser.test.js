// @vitest-environment node
/**
 * Two devices, one winter: two separate browser profiles, each with its own keys and storage, meeting in the real room
 * (server/pair/room.mjs) over real sockets. Skipped, and says why, where no Edge or Chrome with WebGL 2 can be opened.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eventually, openPair, noPair, PANEL } from './lib-pair.js';

const X = await openPair(5270), browser = X?.browser;
let host, R, A;
const errors = X?.errors ?? [], device = (n, hash = '') => X.device(n, { hash });
beforeAll(async () => { await X?.start(); host = X?.host; }, 60000);
afterAll(async () => { await X?.stop(); }, 60000);

describe.skipIf(!browser)('two devices' + noPair(), () => {
  it('one link: he copies it, she opens it, and her winter begins. Nothing to press, nothing to type, nobody to wait for', async () => {
    R = await device('ryan');
    await R.p.click('[data-m="duo"]'); expect(await R.p.$('form[data-f="owner"]')).toBe(null); // the page everybody can open says nothing of a code
    await R.p.click('.w-device [data-x]'); await R.ev(() => window.__w.game.duo.panel());
    await R.p.fill('form[data-f="owner"] [name="t"]', 'test-owner-code-for-tests');
    await R.p.click('form[data-f="owner"] [type="submit"]');
    for (const n of ['t', 'again']) await R.p.fill(`form[data-f="word"] [name="${n}"]`, PANEL); await R.p.click('form[data-f="word"] [type="submit"]');
    await R.ev(() => { window.copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => void window.copied.push(t) } }); });
    const copy = '[data-a="copy"]:not([disabled])'; await R.p.waitForSelector(copy); expect((await R.p.textContent(copy)).trim()).toBe('نسخ رابط حديقة أنجي'); await R.p.click(copy); await R.p.waitForSelector('text=انسخ رابط حديقة أنجي. دزّه إلها.');
    const [link] = await R.ev(() => window.copied); expect(link).toMatch(/^https?:\/\/[^#]+\/garden\.html#sg-[\w-]{43}\.[0-9a-f]{32}$/); expect(await R.p.$('.w-linkbox')).toBe(null); expect(await R.p.textContent('.w-ph-body')).not.toMatch(/sg-|\d{6}/);
    A = await device('anji', link.slice(link.indexOf('#')));
    await X.begun(A); expect(await A.ev(() => window.__w.game.w.scene)).toBe('dawn'); // its first scene, and no page in front of it
    expect(await A.ev(() => { const L = window.__w.game.duo.link; return [L.role, L.paired]; })).toEqual(['anji', true]); await R.until(() => window.__w.game.duo.link.paired);
    await R.p.waitForSelector('.w-ph-body :text("دخلت الحديقة")'); await R.p.click(copy); expect(new Set(await R.ev(() => window.copied))).toEqual(new Set([link])); // the same one, before and after
    await X.walkIn(A); await A.ev(() => window.__w.game.duo.leave()); // the garden of the two of them is hers to walk into from there
  }, 240000);
  it('a third device with a link that is not his gets nowhere, and is told so', async () => {
    const T = await device('third', `#sg-${'A'.repeat(43)}.${'0'.repeat(32)}`);
    await T.p.waitForSelector('.is-bad:not(:empty)'); expect(await T.p.textContent('.is-bad')).toContain('هذا الرابط توقف');
    expect(await T.ev(() => [window.__w.game.duo.link.paired, window.__w.game.duo.link.role, window.__w.game.duo.on])).toEqual([false, null, false]);
    await T.ctx.close();
  }, 120000);
  it('write to each other, and the room holds nothing readable', async () => {
    await R.ev(() => window.__w.game.duo.open('chat'));
    await R.p.fill('form[data-f="write"] [name="t"]', 'مرحبا من جهاز ثاني'); await R.p.keyboard.press('Enter');
    await A.until(() => window.__w.game.duo.link.letters.some((l) => l.t === 'مرحبا من جهاز ثاني'));
    await A.ev(() => window.__w.game.duo.open('chat'));
    await eventually(() => R.ev(() => window.__w.game.duo.link.letters[0].st === 'read'));
    expect(JSON.stringify([...host.kv])).not.toContain('مرحبا');
    for (const d of [R, A]) await d.p.keyboard.press('Escape');
  }, 60000);

  it('see each other move in the same village', async () => {
    for (const d of [R, A]) await d.ev(() => window.__w.game.duo.enter());
    for (const d of [R, A]) await d.until(() => window.__w.game.duo.there() && window.__w.game.freeOn);
    expect(await R.ev(() => window.__w.game.who)).toBe('ryan'); expect(await A.ev(() => window.__w.game.who)).toBe('anji');
    await R.ev(() => { const g = window.__w.game, a = g.actors.anji; g.putAt('ryan', 'market', 0, 4, 0); return a.id; });
    const at = await R.ev(() => { const a = window.__w.game.actors.ryan; return [a.x, a.z]; });
    await eventually(() => A.ev(([x, z]) => { const a = window.__w.game.actors.ryan; return Math.hypot(a.x - x, a.z - z) < 0.6 && a.space === 'world'; }, at));
    // by the game's own clock: it counts at most 0.05 s a frame, so at 6 frames a second he gets 0.5 m far in 1.5 s of ours (measured 2026-12-29)
    await R.ev(() => { window.walked = 0; window.__w.game.each((dt) => { window.walked += dt; }); });
    await R.p.keyboard.down('KeyW'); await R.until(() => window.walked > 1.5); await R.p.keyboard.up('KeyW'); await R.p.waitForTimeout(900);
    const now = await R.ev(() => { const a = window.__w.game.actors.ryan; return [a.x, a.z]; });
    expect(Math.hypot(now[0] - at[0], now[1] - at[1])).toBeGreaterThan(0.8);
    await eventually(() => A.ev(([x, z]) => { const a = window.__w.game.actors.ryan; return Math.hypot(a.x - x, a.z - z) < 0.5; }, now));
  }, 120000);

  it('ride in one car: he drives, she sits beside him, and both cars are one', async () => {
    await R.ev(async () => { const g = window.__w.game; g.park(g.out, 'market', {}); const c = g.cars[g.out]; g.putAt('ryan', 'market', 0, 4, 0); await g.enter('ryan', c.id, 'driver'); });
    await R.until(() => window.__w.game.me.seat === 'driver');
    await A.until(() => window.__w.game.duo.seatOf('ryan')?.seat === 'driver');
    await A.ev(async () => { const g = window.__w.game; await g.enter('anji', g.duo.seatOf('ryan').car, 'front'); });
    await A.until(() => window.__w.game.me.seat === 'front');
    await R.until(() => window.__w.game.actors.anji.car === window.__w.game.me.car);
    await R.p.keyboard.down('KeyW'); await R.p.waitForTimeout(2500); await R.p.keyboard.up('KeyW');
    await R.p.keyboard.down('KeyS'); await R.p.waitForTimeout(1500); await R.p.keyboard.up('KeyS'); await R.p.waitForTimeout(1500);
    const [a, b] = await Promise.all([R, A].map((d) => d.ev(() => { const c = window.__w.game.me.car.d; return [c.x, c.z]; })));
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(2.5);
  }, 120000);

  it('one line breaks: the other plays on, and they find each other again', async () => {
    host.conns().find((c) => c.meta.who === 'anji').cut();
    await R.until(() => window.__w.game.freeOn);
    for (const d of [R, A]) await d.until(() => window.__w.game.duo.there(), null, 30000);
    expect(await A.ev(() => window.__w.game.duo.link.letters.length)).toBe(1);
  }, 60000);

  it('leaving puts each one back in their own save', async () => {
    const before = await A.ev(() => window.__w.game.w.done.length);
    for (const d of [A, R]) await d.ev(() => window.__w.game.duo.leave());
    for (const d of [A, R]) await d.until(() => !window.__w.game.duo.on && window.__w.game.inMenu); // they came in from the opening menu, so that is where they are again; from a walk: duo-save.browser.test.js
    expect(await A.ev(() => window.__w.game.w.done.length)).toBe(before);
    expect(await A.ev(() => [window.__w.game.actors.ryan.remote ?? null, window.__w.game.cars.zefiro.remote ?? null])).toEqual([null, null]);
  }, 60000);

  it('nothing was thrown on either side', () => expect(errors).toEqual([]));
});
