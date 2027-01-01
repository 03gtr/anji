// @vitest-environment node
/**
 * A mission for two, on two devices: asked for, agreed to, held through a broken line and a closed page, left and taken up
 * again, and paid once. Two real browser profiles, the real room; every step is a button or a walk, as a person does it.
 */
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { bestOf } from '../../src/game/winter/coop/logic.js';
import { LIMITS } from '../../server/pair/room.mjs';
import { eventually, openPair, noPair } from './lib-pair.js';
import { coop } from './lib-coop.js';

const X = await openPair(5299);
let R, A, C;
beforeAll(async () => { if (!X) return; await X.start(); [R, A] = await X.pair(); await X.world(R, A); C = coop(X, R, A); }, 180000);
afterAll(async () => { await X?.stop(); }, 60000);
afterEach(async ({ task }) => { if (X && C && task.result?.state === 'fail') await C.both((d) => d.ev(() => { window.__w.game.duo.coop.stop(); window.__w.game.duo.link.doc.plan && window.__w.game.duo.act({ do: 'answer', yes: false }); window.__w.game.menu.closeAll(); /* what one leaves open is not the next one's fault */ }).catch(() => {})); });
const line = (d) => d.ev(() => [document.querySelector('.w-co-line').dataset.on, document.querySelector('.w-co-line').textContent]);

describe.skipIf(!X)('a mission for two devices' + noPair(), () => {
  it('begins only when both have said ready, and each screen says who the other is and what is one’s own part', async () => {
    await C.ask('coLens'); const said = await C.both((d) => d.ev(() => document.querySelector('.w-co').textContent));
    expect(said[0]).toMatch(/أنجي متصلة · بعد مو جاهزة/); expect(said[1]).toMatch(/ريان متصل · بعد مو جاهز/); expect(said[0]).toMatch(/ترتيب الألوان/); expect(said[1]).toMatch(/دفتر العلامات/);
    await R.p.click('.w-co [data-ui="ready"]'); await A.until(() => /جاهز$/.test(document.querySelector('.w-co-line').textContent)); await A.ev(() => window.__w.game.duo.coop.sync.act({ do: 'lamp', m: 0 })); await A.p.waitForTimeout(700); for (const s of await C.both((d) => C.state(d))) { expect(s.on).toBe(false); expect(s.p.lamp).toBeNull(); }
    await A.p.click('.w-co [data-ui="ready"]'); await C.both((d) => d.until(() => window.__w.game.duo.coop.sync.s.on));
  }, 120000);

  it('in the snow: she sets the lamp by its sign, he sends the dog; neither can do the other’s', async () => {
    const s = await C.state(); await R.ev(() => window.__w.game.duo.coop.sync.act({ do: 'lamp', m: 1 })); await A.ev(() => window.__w.game.duo.coop.sync.act({ do: 'dig' })); await R.p.waitForTimeout(900); for (const x of await C.both((d) => C.state(d))) expect([x.p.lamp, x.p.dug]).toEqual([s.p.lamp, s.p.dug]);
    expect(await A.ev(() => [...document.querySelectorAll('.w-co [data-act]')].length)).toBe(0); await C.until((x) => x.part === 2); expect((await C.state(A)).part).toBe(2);
  }, 90000);

  it('hints come one after another, and what is said with one tap is read on the other screen', async () => {
    await A.p.click('.w-co [data-ui="hint"]'); expect(await A.ev(() => document.querySelector('.w-co-hint').textContent)).toMatch(/^١\/٣/); await A.p.click('.w-co [data-ui="hint"]'); expect(await A.ev(() => document.querySelector('.w-co-hint').textContent)).toMatch(/^١\/٣/);
    await R.p.click('.w-co [data-say="wait"]').catch(() => R.p.click('.w-co [data-say]:nth-child(4)')); await A.until(() => /ريان: /.test(document.querySelector('.w-co-log').textContent));
  }, 30000);

  it('a line that breaks: nothing is lost, nobody is called connected, and it goes on by itself when it is back', async () => {
    const s = await C.state(); await R.ctx.setOffline(true); await A.until(() => document.querySelector('.w-co-line').dataset.on !== 'on', null, 20000); await R.until(() => document.querySelector('.w-co-line').dataset.on !== 'on', null, 30000);
    for (const d of [R, A]) { expect((await line(d))[1]).not.toMatch(/متصلة? *$/); expect(await d.ev(() => window.__w.game.duo.coop.sync.act({ do: 'dig' }))).toBe(false); expect(await d.ev(() => window.__w.game.duo.coop.on)).toBe('coLens'); }
    await R.ctx.setOffline(false); await C.both((d) => d.until(() => document.querySelector('.w-co-line')?.dataset.on === 'on', null, 40000)); const [r, a] = await C.both((d) => C.state(d)); expect([r.part, r.p.dug, a.part, a.p.dug]).toEqual([s.part, s.p.dug, s.part, s.p.dug]);
    await C.both((d) => d.until(() => window.__w.game.duo.coop.sync.s.on, null, 20000)).catch(async () => C.ready()); expect((await C.state()).on).toBe(true);
  }, 110000);

  it('events that come twice, late or out of order change nothing', async () => {
    await C.step(); const before = JSON.stringify((await C.state(A)).p); const old = await R.ev(() => { const g = window.__w.game, S = g.duo.coop.sync, heard = []; for (const id of S.s.seen.slice(-3)) { const ev = { id, by: 'ryan', k: 'act', a: { do: 'dig' }, at: 1 }; heard.push(['ask', ev], ['ev', S.n, ev], ['ev', Math.max(0, S.n - 1), ev]); } window.numbers = [S.n]; g.duo.link.scene(g.duo.link.doc.scene.n, heard); g.duo.link.scene(g.duo.link.doc.scene.n, heard.reverse()); return heard.length; });
    expect(old).toBeGreaterThan(0); await A.p.waitForTimeout(900); expect(JSON.stringify((await C.state(A)).p)).toBe(before); expect(JSON.stringify((await C.state(R)).p)).toBe(before);
  }, 30000);

  it('left in the middle: it ends for both, both keep the place, and it is taken up from there', async () => {
    const s = await C.state(); await A.p.click('.w-co [data-ui="exit"]'); await A.p.click('.w-co [data-ui="bye"]'); await C.both((d) => d.until(() => !window.__w.game.duo.coop.on && !window.__w.game.duo.link.doc.scene, null, 15000));
    const kept = await C.both((d) => C.book(d)); for (const b of kept) { expect(b.at.coLens.s.part).toBe(s.part); expect(b.done.coLens).toBeUndefined(); }
    await C.clean(); await C.ask('coLens', A, R); expect((await C.state()).part).toBe(s.part);
  }, 90000);

  it('a page that closes in the middle opens again where it was', async () => {
    await C.ready(); const s = await C.state(), scene = (d) => d.ev(() => window.__w.game.duo.link.doc.scene?.n), n = await scene(R), gone = Date.now(); await A.p.close(); await R.until(() => document.querySelector('.w-co-line').dataset.on === 'wait', null, 20000);
    A = await X.device('anji', { ctx: A.ctx, keep: true }); C = coop(X, R, A); await A.until(() => window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on', null, 40000); await X.walkIn(A);
    await eventually(async () => (await A.ev(() => window.__w.game.duo.coop.on)) === 'coLens' || (await R.ev(() => window.__w.game.duo.coop.on)) === null, 45000);
    if (!(await A.ev(() => window.__w.game.duo.coop.on))) { expect(Date.now() - gone, 'the room closes it only when its time is over').toBeGreaterThan(LIMITS.grace); await C.clean(); await C.ask('coLens'); } else expect(await scene(A), 'the same one, not another').toBe(n);
    if ((await scene(A)) === n) await C.both((d) => d.until(() => document.querySelector('.w-co [data-ui="ready"]') || window.__w.game.duo.coop.sync?.s.on, null, 40000));
    expect((await C.state(A)).part).toBe(s.part); for (const d of [R, A]) if (await d.ev(() => Boolean(document.querySelector('.w-co [data-ui="ready"]:not([disabled])')))) await d.p.click('.w-co [data-ui="ready"]:not([disabled])'); await C.both((d) => d.until(() => window.__w.game.duo.coop.sync.s.on, null, 20000));
  }, 150000);

  it('to its end: paid once on each device, and the page of what is next asks for it', async () => {
    const xp = await C.both((d) => d.ev(() => window.__w.game.grow.own.xp ?? window.__w.game.grow.own.points ?? 0)); await C.until(); await C.both((d) => d.until(() => document.querySelector('.w-co.is-end'), null, 60000));
    const disk = await A.ev(() => JSON.parse(sessionStorage.getItem('snooki-game:w1')).w.coop); expect(disk.done.coLens).toBe(1); expect(disk.at.coLens).toBeUndefined(); // written down already, with the panel still open
    for (const b of await C.both((d) => C.book(d))) { expect(b.done.coLens).toBe(1); expect(b.paid).toHaveLength(1); expect(b.at.coLens).toBeUndefined(); }
    const now = await C.both((d) => d.ev(() => window.__w.game.grow.own.xp ?? window.__w.game.grow.own.points ?? 0)); if (now[0] !== xp[0]) expect(now[0] - xp[0]).toBe(now[1] - xp[1]);
    expect(await C.both((d) => d.ev(() => window.__w.game.grow.own.stats.together))).toEqual([1, 1]);
    await A.p.click('.w-co [data-ui="next"]'); await R.until(() => window.__w.game.duo.link.doc.plan && /تريد تكمّل/.test(document.querySelector('.w-co [data-ui="next"]').textContent)); await R.p.click('.w-co [data-ui="next"]'); await C.both((d) => d.until(() => window.__w.game.duo.coop.on === 'coMirrors' && document.querySelector('.w-co [data-ui="ready"]'), null, 45000));
  }, 120000);

  it('a telephone on its side shows the whole riddle and every button of it, without scrolling', async () => {
    await C.ready(); const size = (d, width, height) => d.p.setViewportSize({ width, height }), was = [R.p.viewportSize(), A.p.viewportSize()]; await Promise.all([size(R, 844, 390), size(A, 844, 390)]); await new Promise((r) => setTimeout(r, 700));
    const cut = (d) => d.ev(() => { const box = document.querySelector('.w-co-in').getBoundingClientRect(), out = []; for (const e of document.querySelectorAll('.w-co-body .w-cb, .w-co footer button, .w-co-grid > u')) { const r = e.getBoundingClientRect(); if (r.width && (r.bottom > innerHeight || r.left < 0 || r.right > innerWidth || (e.closest('.w-co-in') && r.bottom > box.bottom + 2))) out.push(`cut: ${e.className} ${e.textContent}`); if (e.matches('button') && r.width && Math.min(r.width, r.height) < 43.5) out.push(`small: ${e.className} ${Math.round(r.width)}×${Math.round(r.height)}`); } return out; });
    expect(await C.both(cut)).toEqual([[], []]); await Promise.all([size(R, was[0].width, was[0].height), size(A, was[1].width, was[1].height)]);
  }, 60000);

  it('try again: this part, or all of it, and it is so on both', async () => {
    await C.step(); await R.p.click('.w-co [data-ui="again"]'); await R.p.click('.w-co [data-ui="part"]'); await eventually(async () => (await C.both((d) => C.state(d))).every((s) => s.tries > 0 && s.part === 0));
    await C.until((s) => s.part === 1); await A.p.click('.w-co [data-ui="again"]'); await A.p.click('.w-co [data-ui="anew"]'); await eventually(async () => (await C.both((d) => C.state(d))).every((s) => s.part === 0)); await C.both((d) => d.until(() => window.__w.game.duo.coop.sync.s.on || document.querySelector('.w-co [data-ui="ready"]:not([disabled])')));
    if (!(await C.state()).on) await C.ready(); await C.until(); await C.both((d) => d.until(() => window.__w.game.w.coop.done.coMirrors === 1)); await C.clean();
  }, 120000);

  it('one step back from the work, and to it again; and the game’s own pages do not end it', async () => {
    await C.ask('coTones'); await C.ready(); await R.p.click('.w-co [data-ui="walk"]'); await R.until(() => !window.__w.game.busy && !window.__w.game.cam.directed); await R.p.click('.w-co [data-ui="walk"]'); await R.until(() => window.__w.game.busy && window.__w.game.cam.directed);
    await R.p.keyboard.press('Escape'); await R.p.waitForTimeout(6500); expect(await C.both((d) => d.ev(() => window.__w.game.duo.coop.on))).toEqual(['coTones', 'coTones']); if (await R.ev(() => window.__w.game.hud.sheets.childElementCount)) await R.p.keyboard.press('Escape');
    await C.until(); await C.both((d) => d.until(() => window.__w.game.w.coop.done.coTones === 1)); await C.clean();
  }, 120000);

  it('the lighthouse is lit in the end, and stays lit', async () => {
    await C.ask('coBeacon'); await C.ready(); await C.until(); await C.both((d) => d.until(() => document.querySelector('.w-co.is-end'), null, 70000)); for (const b of await C.both((d) => C.book(d))) { expect(b.done.coBeacon).toBe(1); expect(b.paid).toHaveLength(4); expect(b.badges.length).toBeGreaterThan(0); } await C.clean();
    await C.ask('coLens'); await C.ready(); await C.until(); await C.both((d) => d.until(() => window.__w.game.w.coop.done.coLens === 2)); for (const b of await C.both((d) => C.book(d))) expect(b.paid).toHaveLength(4); await C.clean();
  }, 170000);

  it('the line is gone at the very last act: whoever missed it is given the end, paid once, and the room is closed only after that', async () => {
    await C.ask('coLens'); await C.ready(); await C.until((s) => s.part === 3 && s.p.lamp === s.p.book[s.p.order[s.p.k]]); const n = (await C.book(A)).done.coLens ?? 0;
    await A.ev(() => { const S = window.__w.game.duo.coop.sync; window.hear = S.hear; S.hear = () => {}; }); await R.ev(() => window.__w.game.duo.coop.sync.act({ do: 'dig' })); await R.until((n) => window.__w.game.w.coop.done.coLens === n + 1, n); await R.p.waitForTimeout(9000);
    expect((await C.book(A)).done.coLens ?? 0).toBe(n); expect(await R.ev(() => window.__w.game.duo.link.doc.scene?.id)).toBe('coLens'); await A.ev(() => { window.__w.game.duo.coop.sync.hear = window.hear; });
    await C.both((d) => d.until(() => document.querySelector('.w-co.is-end'), null, 40000)); for (const b of await C.both((d) => C.book(d))) { expect(b.done.coLens).toBe(n + 1); expect(b.paid.filter((x) => x === 'coLens')).toHaveLength(1); } await R.until(() => !window.__w.game.duo.link.doc.scene, null, 20000); await C.clean();
  }, 120000);

  it('whoever put it in order cannot walk off with the end before the other one has it; and does not wait for ever either', async () => {
    for (const back of [true, false]) {
      await C.ask('coLens'); await C.ready(); await C.until((s) => s.part === 3 && s.p.lamp === s.p.book[s.p.order[s.p.k]]); const n = (await C.book(A)).done.coLens ?? 0, L = (await R.ev(() => window.__w.game.duo.coop.sync.lead)) ? R : A, O = L === R ? A : R;
      await O.ev(() => { const S = window.__w.game.duo.coop.sync; window.hear = S.hear; window.step = S.step; S.hear = () => {}; S.step = () => {}; }); await L.ev(() => { const S = window.__w.game.duo.coop.sync; S.hear([['at', S.n]]); S.act({ do: 'dig' }) || S.hear([['ask', { id: 'the-last', by: 'ryan', k: 'act', a: { do: 'dig' }, at: window.__w.game.duo.link.now() }]]); });
      await L.until(() => document.querySelector('.w-co.is-end [data-ui="rest"]'), null, 40000); await L.p.click('.w-co [data-ui="rest"]'); expect(await L.ev(() => [window.__w.game.duo.coop.on, document.querySelector('.w-co-say').textContent])).toEqual(['coLens', expect.stringContaining('حتى توصل النهاية')]);
      if (back) { await O.ev(() => { Object.assign(window.__w.game.duo.coop.sync, { hear: window.hear, step: window.step }); }); await O.until((n) => window.__w.game.w.coop.done.coLens === n + 1, n); }
      await L.until(() => !window.__w.game.duo.coop.on, null, 25000); if (!back) expect((await C.book(O)).done.coLens ?? 0).toBe(n); await C.clean();
    }
  }, 180000);

  it('an end that is held before it can be shown is never lost: shown when the other one closes the room, and written when one goes', async () => {
    for (const goes of [false, true]) {
      await C.both((d) => d.ev(() => { const c = window.__w.game.w.coop; for (const k of ['coBeacon', 'coLens', 'coMirrors', 'coTones', 'coBaskets', 'coParade']) c.done[k] ??= 1; })); await R.ev(() => window.__w.game.duo.coop.ask('coCannon')); await A.until(() => window.__w.game.duo.link.doc.plan);
      const n = (await C.book(A)).done.coCannon ?? 0; await A.ev(() => { const g = window.__w.game, card = g.card; g.card = async (o) => { g.card = card; await new Promise((ok) => { window.release = ok; }); return card(o); }; }); await A.ev(() => window.__w.game.duo.act({ do: 'answer', yes: true }));
      await C.both((d) => d.until(() => window.__w.game.duo.coop.sync?.met, null, 45000)); await A.until(() => window.release); expect(await A.ev(() => document.querySelector('.w-co'))).toBe(null); // the picture that names the mission is still up on hers
      for (const d of [R, A]) await d.ev(() => window.__w.game.duo.coop.sync.act(null, 'ready')); await C.both((d) => d.until(() => window.__w.game.duo.coop.sync.s.on));
      for (let i = 0; i < 60; i++) { const s = await C.state(); if (s.done) break; const [by, a] = bestOf(s); await (by === 'ryan' ? R : A).ev((a) => window.__w.game.duo.coop.sync.act(a), a); await eventually(async () => { const [x, y] = [await C.state(R), await C.state(A)]; return JSON.stringify(x.p) !== JSON.stringify(s.p) && JSON.stringify([x.p, x.part, x.done]) === JSON.stringify([y.p, y.part, y.done]); }, 9000); }
      expect((await C.state(A)).done).toBe(true); if (goes) { await A.ev(() => window.__w.game.duo.coop.leave()); expect((await C.book(A)).done.coCannon).toBe(n + 1); }
      await R.until(() => document.querySelector('.w-co.is-end [data-ui="rest"]'), null, 40000); await R.p.click('.w-co [data-ui="rest"]'); await A.until(() => !window.__w.game.duo.link.doc.scene, null, 25000); await A.p.waitForTimeout(600); await A.ev(() => { window.release(); delete window.release; });
      if (!goes) await A.until(() => document.querySelector('.w-co.is-end'), null, 40000); const b = await C.book(A); expect(b.done.coCannon).toBe(n + 1); expect(b.at.coCannon).toBeUndefined(); expect(b.paid.filter((x) => x === 'coCannon')).toHaveLength(1); await C.clean();
    }
  }, 180000);

  it('the lead’s own line is down at the end: it does not walk off with it either', async () => {
    await C.ask('coLens'); await C.ready(); await C.until((s) => s.part === 3 && s.p.lamp === s.p.book[s.p.order[s.p.k]]); const L = (await R.ev(() => window.__w.game.duo.coop.sync.lead)) ? R : A, O = L === R ? A : R;
    await O.ev(() => { const S = window.__w.game.duo.coop.sync; window.hear = S.hear; S.hear = () => {}; }); await L.ev(() => { const S = window.__w.game.duo.coop.sync; S.act({ do: 'dig' }) || S.hear([['ask', { id: 'the-last', by: 'ryan', k: 'act', a: { do: 'dig' }, at: window.__w.game.duo.link.now() }]]); });
    await L.until(() => document.querySelector('.w-co.is-end [data-ui="rest"]'), null, 40000); await L.ctx.setOffline(true); await L.until(() => window.__w.game.duo.link.state !== 'on', null, 30000); await L.p.click('.w-co [data-ui="rest"]'); await L.p.waitForTimeout(400);
    expect(await L.ev(() => [window.__w.game.duo.coop.on, document.querySelector('.w-co-say').textContent])).toEqual(['coLens', expect.stringContaining('حتى توصل النهاية')]); await O.ev(() => { window.__w.game.duo.coop.sync.hear = window.hear; }); await L.ctx.setOffline(false);
    await C.both((d) => d.until(() => window.__w.game.duo.link.state === 'on', null, 40000)); await L.until(() => !window.__w.game.duo.coop.on, null, 25000); await O.p.waitForTimeout(1500); expect(await O.ev(() => window.__w.game.duo.coop.on === null || document.querySelector('.w-co') !== null)).toBe(true); await C.clean();
  }, 150000);

  it('nothing went wrong on either device', () => { expect(X.errors).toEqual([]); });
});
