// @vitest-environment node
/**
 * The rest of an evening for two: a bench, a gift, her at the wheel and him beside her, the two missions that need both
 * hands and both ends of the road, and a line that breaks in the middle and comes back. Two real browser profiles, the real room.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eventually, openPair, noPair } from './lib-pair.js';

const X = await openPair(5273);
let R, A;
beforeAll(async () => { if (!X) return; await X.start(); [R, A] = await X.pair(); await X.world(R, A); }, 180000);
afterAll(async () => { await X?.stop(); }, 60000);
const act = (d, m) => d.ev((x) => window.__w.game.duo.act(x), m), doc = (d) => d.ev(() => window.__w.game.duo.link.doc);
const put = (d, id, site, x, z) => d.ev(([i, s, a, b]) => window.__w.game.putAt(i, s, a, b, 0), [id, site, x, z]);
const agree = async (id) => { await act(R, { do: 'plan', k: 'coop', place: 'garden', id }); await A.until(() => window.__w.game.duo.link.doc.plan); await act(A, { do: 'answer', yes: true }); for (const d of [R, A]) await d.until((i) => window.__w.game.duo.link.doc.mission?.id === i, id); };
const step = (d, id, answer) => act(d, { do: 'step', id, ...(answer === undefined ? {} : { answer }) });
/** Standing, not only passing through zero: a car that ran into something bounces back faster than one may get out at. */
const stands = (d) => d.until(() => { const v = window.__w.game.me.car.d.v, t = performance.now(); if (Math.abs(v) > 0.2) window.stoodAt = 0; else window.stoodAt ||= t; return Boolean(window.stoodAt) && t - window.stoodAt > 500; });
const found = async (d) => { await d.until(() => window.__w.game.duo.found().length); return d.ev(() => window.__w.game.duo.found().at(-1)); };

describe.skipIf(!X)('two devices, the rest of the evening' + noPair(), () => {
  it('they sit on one bench, each on their own end, and walking off is getting up', async () => {
    await put(R, 'ryan', 'garden', -4.6, 9); await put(A, 'anji', 'garden', -4.6, 10);
    await Promise.all([R, A].map((d) => d.ev(() => window.__w.game.duo.sit())));
    for (const [d, m] of [[R, 'anji'], [A, 'ryan']]) await d.until((i) => { const g = window.__w.game; return g.duo.sat() && g.actors[i].h.state.pose === 'sit'; }, m);
    await A.p.waitForTimeout(700); const gap = await A.ev(() => window.__w.game.duo.near()); expect(gap).toBeGreaterThan(0.6); expect(gap).toBeLessThan(1.1);
    await A.p.keyboard.down('w'); await A.until(() => !window.__w.game.duo.sat() && window.__w.game.me.h.state.pose === 'stand'); await A.p.keyboard.up('w');
    await R.until(() => window.__w.game.actors.anji.h.state.pose === 'stand'); expect(await R.ev(() => window.__w.game.duo.sat())).toBe('path');
    await R.ev(() => window.__w.game.duo.stand()); await R.until(() => window.__w.game.me.h.state.pose === 'stand' && !window.__w.game.busy);
  }, 60000);

  it('a gift is offered on one phone and taken on the other', async () => {
    await R.ev(() => window.__w.game.duo.open('games')); await R.p.click('[data-gift="narcissus"]'); await A.until(() => window.__w.game.duo.link.doc.gift);
    expect((await doc(R)).got.anji).toEqual({}); await A.ev(() => window.__w.game.duo.open()); await A.p.click('[data-a="gift"]');
    for (const d of [R, A]) await d.until(() => window.__w.game.duo.link.doc.got.anji.narcissus === 1); /* each hears it on its own line */ await A.ev(() => window.__w.game.duo.open('games')); expect(await A.p.textContent('.w-ph-body')).toContain('عندك من ريان: باقة نرجس');
    for (const d of [R, A]) { await d.p.keyboard.press('Escape'); await d.until(() => !window.__w.game.hud.sheets.childElementCount); }
  }, 60000);

  it('an answer of the room that comes late does not shut the page she has gone on to', async () => {
    await act(R, { do: 'gift', k: 'narcissus' }); await A.until(() => window.__w.game.duo.link.doc.gift); await A.ev(() => window.__w.game.duo.open()); await A.until(() => window.__w.game.covered);
    X.host.delay(700); await A.p.click('[data-a="gift"]'); await A.p.click('[data-go="who"]'); await A.until(() => window.__w.game.duo.link.doc.got.anji.narcissus === 2); await A.p.waitForTimeout(500); X.host.delay(0);
    expect(await A.ev(() => document.querySelector('.w-ph-body')?.className ?? 'the phone was shut')).toContain('is-who'); await A.p.keyboard.press('Escape'); await A.until(() => !window.__w.game.hud.sheets.childElementCount);
  }, 40000);

  it('she drives and he sits beside her; the car moves on both screens and stops for him to get out', async () => {
    await A.ev(() => { const g = window.__w.game; g.park('hers', 'market', {}); const d = g.cars.hers.d; g.put('anji', d.x + 2, d.z, 0); return g.enter('anji', 'hers', 'driver'); }); await A.until(() => window.__w.game.me.seat === 'driver');
    await R.until(() => window.__w.game.actors.anji.car?.id === 'hers'); await R.ev(() => { const g = window.__w.game, d = g.cars.hers.d; g.put('ryan', d.x + 2, d.z, 0); return g.enter('ryan', 'hers', 'front'); });
    await R.until(() => window.__w.game.me.seat === 'front'); await A.until(() => window.__w.game.actors.ryan.car?.id === 'hers' && window.__w.game.actors.ryan.seat === 'front');
    const at = () => R.ev(() => { const d = window.__w.game.cars.hers.d; return [d.x, d.z]; }), from = await at();
    await A.p.keyboard.down('w'); await A.p.waitForTimeout(3500); await A.p.keyboard.up('w'); await R.p.waitForTimeout(600);
    const to = await at(); expect(Math.hypot(to[0] - from[0], to[1] - from[1])).toBeGreaterThan(4); // seen from his seat
    await A.p.keyboard.down('Space'); await stands(A); await A.p.keyboard.up('Space');
    await eventually(async () => { const [a, b] = await Promise.all([R, A].map((d) => d.ev(() => { const c = window.__w.game.cars.hers.d; return [c.x, c.z]; }))); return Math.hypot(a[0] - b[0], a[1] - b[1]) < 1; });
    await stands(R); await R.ev(() => window.__w.game.leave()); await R.until(() => !window.__w.game.me.car); await A.until(() => !window.__w.game.actors.ryan.car); expect(await A.ev(() => window.__w.game.me.seat)).toBe('driver');
    await A.ev(() => window.__w.game.leave()); await R.until(() => !window.__w.game.actors.anji.car);
  }, 90000);

  it('two switches at once: neither can do it alone, and too late is not together', async () => {
    await agree('wires'); expect((await step(A, 'r-box')).why).toBe('other'); await step(R, 'r-box');
    const colour = (await found(R)).split(': ')[1]; const other = ['أحمر', 'أزرق', 'أخضر', 'أصفر'].find((c) => c !== colour);
    expect((await step(A, 'a-pick', other)).why).toBe('wrong'); expect((await step(A, 'a-pick', colour)).ok).toBe(true);
    await step(R, 'both-up'); await A.p.waitForTimeout(3400); await step(A, 'both-up'); expect((await doc(A)).mission?.id).toBe('wires'); // over three seconds apart
    await step(R, 'both-up'); await eventually(async () => (await doc(A)).finished.wires === 1);
  }, 60000);

  it('the star of three villages keeps its place while one is away, and is finished after', async () => {
    await agree('star'); for (const id of ['sh', 'tq']) { await step(R, id); expect((await doc(R)).mission.done).not.toContain(id); await step(A, id); await R.until((i) => window.__w.game.duo.link.doc.mission.done.includes(i), id); }
    // his line breaks: she goes on by herself, and the mission waits
    await R.p.context().setOffline(true); await R.ev(() => window.__w.game.duo.link.nudge()); X.host.conns?.().find((c) => c.meta.who === 'ryan')?.cut();
    await R.until(() => window.__w.game.duo.link.state !== 'on', null, 2000); await A.until(() => !window.__w.game.duo.there()); // at once, not after the line has been silent for most of a minute
    const p = await A.ev(() => window.__w.game.pos('anji')); await A.p.keyboard.down('w'); await A.until(([x, z]) => { const q = window.__w.game.pos('anji'); return Math.hypot(q[0] - x, q[1] - z) > 0.8; }, p); await A.p.keyboard.up('w'); // as far as a second's walk, however many pictures it took
    expect((await step(A, 'a-count')).ok).toBe(true); const n = (await found(A)).replace(/\D/g, '');
    await R.p.context().setOffline(false); await R.until(() => window.__w.game.duo.link.state === 'on', null, 40000); await A.until(() => window.__w.game.duo.there(), null, 40000);
    expect((await doc(R)).mission.done).toEqual(['sh', 'tq', 'a-count']); expect((await step(R, 'r-set', '99')).why).toBe('wrong'); expect((await step(R, 'r-set', n)).ok).toBe(true);
    await Promise.all([step(R, 'lit'), step(A, 'lit')]); await eventually(async () => (await doc(R)).finished.star === 1);
  }, 120000);

  it('nothing was thrown on either side', () => expect(X.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|WebSocket connection/.test(e)).join('\n')).toBe(''));
});
