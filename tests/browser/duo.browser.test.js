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
  it('are joined by a link and his yes, through the pages: she types nothing', async () => {
    R = await device('ryan');
    await R.p.click('[data-m="duo"]'); expect(await R.p.$('form[data-f="owner"]')).toBe(null); // the page everybody can open says nothing of a code
    await R.p.click('.w-device [data-x]'); await R.ev(() => window.__w.game.duo.panel());
    await R.p.fill('form[data-f="owner"] [name="t"]', 'test-owner-code-for-tests');
    await R.p.click('form[data-f="owner"] [type="submit"]');
    for (const n of ['t', 'again']) await R.p.fill(`form[data-f="word"] [name="${n}"]`, PANEL); await R.p.click('form[data-f="word"] [type="submit"]');
    await R.p.click('[data-a="invite"]');
    const link = await R.p.inputValue('.w-linkbox');
    expect(link).toMatch(/#sg-[\w-]{43}\.[0-9a-f]{32}$/);
    A = await device('anji', link.slice(link.indexOf('#')));
    await A.p.click('form[data-f="accept"] [type="submit"]');
    const n = (await A.p.textContent('.w-code')).replace(/\D/g, '');
    expect(n).toMatch(/^\d{6}$/);
    expect(await A.p.$$eval('.w-ph-body input:not([type="hidden"])', (l) => l.length)).toBe(0); // no code, no password, no number to type
    await R.p.waitForSelector('[data-approve]'); expect((await R.p.textContent('.w-code')).replace(/\D/g, '')).toBe(n);
    expect(await A.ev(() => window.__w.game.duo.link.paired)).toBe(false); await R.p.waitForTimeout(800); // a press meant for what stood there before is not a yes
    await R.p.click('[data-approve]');
    for (const d of [R, A]) await d.until(() => window.__w.game.duo.link.paired);
    expect(await A.ev(() => window.__w.game.duo.link.role)).toBe('anji');
    for (const d of [R, A]) await d.p.waitForSelector('[data-a="enter"]'); // and both are taken straight to what they can do
  }, 240000);

  it('a third device gets nowhere, with the same link or a new one', async () => {
    const used = await R.ev(() => window.__w.game.duo.link.invite); expect(used).toBeNull();
    const T = await device('third', `#sg-${'A'.repeat(43)}.${'0'.repeat(32)}`);
    await T.p.click('form[data-f="accept"] [type="submit"]');
    await T.p.waitForSelector('.is-bad:not(:empty)');
    expect(await T.ev(() => [window.__w.game.duo.link.paired, window.__w.game.duo.link.role])).toEqual([false, null]);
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
    await R.p.keyboard.down('KeyW'); await R.p.waitForTimeout(1500); await R.p.keyboard.up('KeyW'); await R.p.waitForTimeout(900);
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
