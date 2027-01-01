// @vitest-environment node
/** The workshop, the festival, and the track by turns: every one of them to its end on two devices, by the buttons a person has. */
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { eventually, openPair, noPair } from './lib-pair.js';
import { coop } from './lib-coop.js';

const X = await openPair(5301);
let R, A, C;
const PHONE = { w: 390, h: 844, hasTouch: true, ...(process.env.PAIR_BROWSER === 'webkit' ? {} : { isMobile: true }) };
beforeAll(async () => { if (!X) return; await X.start(); [R, A] = await X.pair({ anji: PHONE }); await X.world(R, A); C = coop(X, R, A); await C.both((d) => d.ev(() => { window.__w.game.w.coop = { done: { coPlan: 1, coPipes: 1, coCrate: 1, coBaskets: 1, coParade: 1, coCannon: 1 }, paid: [], at: {}, badges: [], last: {} }; })); }, 180000);
afterAll(async () => { await X?.stop(); }, 60000);
afterEach(async ({ task }) => { if (X && C && task.result?.state === 'fail') await C.both((d) => d.ev(() => { window.__w.game.duo.coop.stop(); window.__w.game.duo.link.doc.plan && window.__w.game.duo.act({ do: 'answer', yes: false }); window.__w.game.menu.closeAll(); /* what one leaves open is not the next one's fault */ }).catch(() => {})); });

describe.skipIf(!X)('the missions of the workshop and the festival' + noPair(), () => {
  for (const id of ['coPlan', 'coPipes', 'coCrate', 'coLaunch', 'coBaskets', 'coParade', 'coCannon', 'coFestival', 'coBridge', 'coSignal', 'coGuide', 'coSled']) it(`${id}: from the first word to the last, and what is pressed is on the screen`, async () => {
    await C.ask(id); await C.ready(); const was = await C.both((d) => C.book(d)); let seen = 0;
    // the squares lie over nothing that is read or pressed, and what is said is not under the panel
    for (const over of await C.both((d) => d.ev(() => { const P = document.querySelector('.w-co'), box = (e) => e.getBoundingClientRect(), hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2, g = P.querySelector('.w-co-grid'), s = document.querySelector('.w-sub'), out = []; if (g) for (const e of P.querySelectorAll('.w-co-in :is(p, button, summary)')) if (!g.contains(e) && box(e).width && hit(box(g), box(e))) out.push(e.textContent); if (s && !s.hidden && s.textContent.trim() && innerWidth > innerHeight && hit(box(P), box(s))) out.push('sub'); return out; }))) expect(over).toEqual([]);
    await C.until(() => { seen++; return false; }); expect(seen).toBeGreaterThan(2);
    const fits = await A.ev(() => { const e = document.querySelector('.w-co').getBoundingClientRect(); return e.left >= 0 && e.right <= innerWidth && e.bottom <= innerHeight + 1; }); expect(fits).toBe(true);
    await C.both((d) => d.until(([i, n]) => (window.__w.game.w.coop.done[i] ?? 0) > n, [id, was[0].done[id] ?? 0])); await C.clean();
  }, 120000);

  it('a wrong word costs a laugh and not the mission', async () => {
    await C.ask('coCrate'); await C.ready(); const s = await C.state(); await eventually(async () => { const x = await C.state(); if (x.slips > s.slips) return true; await R.ev(() => document.querySelector('.w-co [data-act*="pull"]:last-child')?.click()); await A.ev(() => document.querySelector('.w-co [data-act*="pull"]')?.click()); return false; }, 20000);
    expect((await C.state(A)).part).toBe(s.part); expect((await C.state(A)).on).toBe(true); await C.until(); await C.clean();
  }, 90000);

  it('the track by turns: one drives, the other knows the golden corner and sees the car; the points are the same on both', async () => {
    await C.ask('coRelay'); await C.ready(); const [D, W] = (await C.state()).p.first === (await R.ev(() => window.__w.game.duo.coop.sync.role === 'ryan' ? 0 : 1)) ? [R, A] : [A, R], [mine, hers] = await Promise.all([D, W].map((d) => d.ev(() => document.querySelector('.w-co-body').textContent))); /* who begins is drawn */ expect(mine).not.toMatch(/الذهبية: /); expect(hers).toMatch(/الذهبية: /); expect(await W.ev(() => Boolean(document.querySelector('.w-co [data-ui="drive"]')))).toBe(false);
    // the round itself is driven in drift.browser.test.js; here it is what comes back from it that counts
    await C.both((d) => d.ev(() => { window.__w.game.drift.drive = async (o) => { window.hot = o.hot; await window.__w.game.sleep(0.4); return { v: 1000, laps: [40], best: 0, hits: 0, longest: 0, ok: true }; }; }));
    for (let i = 0; i < 4; i++) { const d = i % 2 ? W : D; await d.p.waitForSelector('.w-co [data-ui="drive"]:not([disabled])', { timeout: 25000 }); await d.p.click('.w-co [data-ui="drive"]'); await eventually(async () => (await C.both((q) => C.state(q))).every((s) => !s || s.done || s.p.lap > i), 25000); }
    await C.both((d) => d.until(() => document.querySelector('.w-co.is-end'), null, 40000)); expect(await C.both((d) => d.ev(() => window.__w.game.w.drift.best.relay))).toEqual([4000, 4000]); expect(await R.ev(() => window.hot)).toBeGreaterThanOrEqual(0); await C.clean();
  }, 120000);

  it('agreed to while one of them is in the house, and the next while this one is still open: both are taken there, and nobody is left waiting', async () => {
    await R.ev(() => { const g = window.__w.game; g.putAt(g.who, 'garden', 0, -8.9, 0); }); await R.until(() => { const e = document.querySelector('.w-prompt'); return e && !e.hidden && e.offsetParent && /ادخل البيت/.test(e.textContent); }); await R.p.keyboard.press('e'); await R.until(() => window.__w.game.indoors && !window.__w.game.busy); await C.ask('coPlan'); expect(await C.both((d) => d.ev(() => window.__w.game.indoors))).toEqual([false, false]);
    expect(await R.ev(() => { const g = window.__w.game, [x, z] = g.pos(g.who), p = g.duo.coop.stage.stand('plan'); return Math.hypot(x - p[0], z - p[1]) < 6; })).toBe(true); await C.ready(); await C.step();
    await R.ev(() => window.__w.game.duo.act({ do: 'plan', k: 'story', place: 'garden', id: 'coPipes' })); await A.until(() => window.__w.game.duo.link.doc.plan); await A.ev(() => window.__w.game.duo.act({ do: 'answer', yes: true }));
    await C.both((d) => d.until(() => window.__w.game.duo.coop.on === 'coPipes' && document.querySelector('.w-co [data-ui="ready"]'), null, 45000)); expect((await C.book(R)).at.coPlan.s.p.k).toBe(1); await C.ready(); await C.step(); await C.clean();
  }, 120000);

  it('nothing went wrong on either device', () => { expect(X.errors).toEqual([]); });
});
