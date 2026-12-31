// @vitest-environment node
/**
 * «ساعة المي» in a real page: it opens from the menu for whoever holds the device, is played by keys and by a finger, goes on
 * from its last part after the page was shut, leaves nothing behind when it is broken off, gives once, and the four marks of
 * one device change something on the other. Two devices here are two browser contexts; no telephone is used, and nothing is
 * sent between them. That every mission can be played to its end is scripts/winter/trail-check.mjs.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openPair, noPair } from './lib-pair.js';
import { fingers } from './lib-fingers.js';

const X = await openPair(5276);
beforeAll(async () => { if (X) await X.start(); }, 60000);
afterAll(async () => { await X?.stop(); }, 60000);
const hands = (d, ms = 60000) => d.until(() => { const g = window.__w.game, q = (s) => g.hud.el.querySelector(s); const c = q('.w-card'); if (!c.hidden && c.classList.contains('is-on')) c.click(); const l = q('.w-talk:not([hidden]):not(.is-choice) .w-line:not([hidden])'); if (l) l.click(); q('.w-talk.is-choice:not([hidden]) .w-opt')?.click(); return g.running && !g.busy && g.hud.goal; }, null, ms);
const moved = async (d, go) => { const at = () => d.ev(() => window.__w.game.pos(window.__w.game.who)), a = await at(); await go(); const b = await at(); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
const keys = (d) => async () => { await d.p.keyboard.down('KeyW'); await d.p.waitForTimeout(1500); await d.p.keyboard.up('KeyW'); };
const winterDone = (d) => d.ev(() => { const g = window.__w.game; g.w.done = [...new Set([...g.w.done, 'dawn', 'back', 'lanterns', 'calm'])]; g.w.clues = ['kept']; g.progress.started = true; g.saveNow?.(); g.menu.draw(); });
const books = (d) => d.ev(() => JSON.parse(JSON.stringify(window.__w.game.w.trail)));

describe.skipIf(!X)('the trail' + noPair(), () => {
  it('opens from the first screen on each device with the side that is theirs, and each walks on their own feet', async () => {
    const [R, A] = await Promise.all([X.device('his', { q: '&self=ryan' }), X.device('hers', { w: 390, h: 844, hasTouch: true, isMobile: true, q: '&self=anji' })]);
    for (const d of [R, A]) { await winterDone(d); await d.p.waitForSelector('[data-m="trail"]'); }
    expect(await R.p.textContent('[data-m="trail"] small')).toBe('سنوكي لگى شي'); expect(await A.p.textContent('[data-m="trail"] small')).toBe(`${await A.ev(() => window.__w.game.names('husky'))} باگت شي`);
    await R.p.click('[data-m="trail"]'); await A.p.tap('[data-m="trail"]'); await Promise.all([hands(R), hands(A)]);
    const st = (d) => d.ev(() => { const g = window.__w.game; return { who: g.who, run: g.running, mate: g.actors[g.who === 'anji' ? 'ryan' : 'anji'].space, goal: g.hud.goal.text }; });
    const [r, a] = [await st(R), await st(A)]; expect(r).toMatchObject({ who: 'ryan', run: 'trail:thaw', mate: 'away' }); expect(a).toMatchObject({ who: 'anji', run: 'trail:thaw', mate: 'away' }); expect(r.goal).not.toBe(a.goal);
    expect(await moved(R, keys(R))).toBeGreaterThan(0.7);
    const hand = await fingers(A.p), box = await A.p.locator('.w-stick').boundingBox(); expect(box).toBeTruthy(); expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    expect(await moved(A, async () => { const x = box.x + box.width / 2, y = box.y + box.height / 2; await hand.down(1, x, y); await hand.move(1, x, y - 50); await A.p.waitForTimeout(1500); await hand.up(1); })).toBeGreaterThan(0.7);
    const b = await books(R); expect(b.ryan.at.id).toBe('thaw'); expect(b.anji).toMatchObject({ done: [], at: null }); await R.ctx.close(); await A.ctx.close();
  }, 150000);

  it('goes on from its last part after the page was shut, with the winter and the other book as they were', async () => {
    const A = await X.device('shut', { q: '&self=anji&keep=1', keep: true }); await winterDone(A);
    const many = await A.ev(() => { const g = window.__w.game, m = g.trail.MISSIONS.find((x) => x.anji.length > 1), i = g.trail.MISSIONS.indexOf(m), b = g.w.trail; b.anji.done = g.trail.MISSIONS.slice(0, i).map((x) => x.id); b.anji.paid = [...b.anji.done]; b.anji.at = { id: m.id, part: 1 }; b.ryan.done = ['thaw']; g.saveNow(); g.menu.draw(); return { id: m.id, title: m.title[1].replace('هسكي', g.names('husky')) }; });
    const was = await books(A); await A.p.reload(); await A.p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
    expect(await books(A)).toEqual(was); expect(await A.ev(() => [window.__w.game.w.done.includes('calm'), window.__w.game.w.clues])).toEqual([true, ['kept']]);
    expect(await A.p.textContent('[data-m="trail"] small')).toBe(`من نص المهمة: ${many.title}`); await A.p.click('[data-m="trail"]'); await A.until((id) => window.__w.game.running === `trail:${id}`, many.id);
    for (let i = 0; i < 6; i++) { await A.p.locator('.w-sheet [data-turn]').click({ timeout: i ? 1500 : 30000 }).catch((e) => { if (!i) throw e; }); if (!(await A.p.locator('.w-sheet').count())) break; } await hands(A); // she turns over what was in the cloth, and puts it down
    expect((await books(A)).anji.at).toEqual({ id: many.id, part: 1 }); expect((await books(A)).ryan).toEqual(was.ryan); await A.ctx.close();
  }, 150000);

  it('broken off in the middle it leaves nothing of itself behind, and played again it gives nothing twice', async () => {
    const R = await X.device('again', { q: '&self=ryan' }); await winterDone(R); await R.ev(() => { const g = window.__w.game, b = g.w.trail.ryan; b.done = g.trail.MISSIONS.slice(0, 9).map((m) => m.id); b.paid = [...b.done]; g.menu.close(); return g.free(); }); await R.until(() => window.__w.game.freeOn && !window.__w.game.busy);
    const count = () => R.ev(() => { const g = window.__w.game; return { extra: g.extra.size, things: [...g.things.keys()].filter((k) => !/^(car|garage)/.test(k)).sort(), space: g.space.name, running: g.running, meter: document.querySelector('.w-meter')?.hidden ?? true }; });
    await R.ev(() => { const g = window.__w.game; g.put('ryan', ...g.trail.places.at('workshop', 0, 6), 0); g.settle(...g.trail.places.at('workshop', 0, 6)); g.trail.places.near(); }); await R.p.waitForTimeout(900); const before = await count();
    // the first one played again, with the tenth left half way: its place is kept, whether the old one is broken off or finished
    const half = { id: 'lost', part: 1 }; await R.ev((h) => { window.__w.game.w.trail.ryan.at = { ...h }; window.__w.game.safe(window.__w.game.trail.play('thaw')); }, half); await hands(R); expect((await books(R)).ryan.at).toEqual(half);
    await R.p.keyboard.press('Escape'); await R.p.click('[data-p="again"]'); await R.until(() => window.__w.game.freeOn && !window.__w.game.busy && !window.__w.game.running); expect((await books(R)).ryan.at).toEqual(half); await R.ev(() => { window.__w.game.w.trail.ryan.at = null; });
    for (const id of ['below', 'lost']) {
      await R.ev((id) => { window.__w.game.safe(window.__w.game.trail.play(id, { fresh: true })); }, id); await hands(R); expect(await R.ev(() => window.__w.game.running)).toBe(`trail:${id}`);
      await R.p.keyboard.press('Escape'); expect(await R.p.textContent('[data-p="again"]')).toContain('اطلع من المهمة'); await R.p.click('[data-p="again"]'); await R.until(() => window.__w.game.freeOn && !window.__w.game.busy && !window.__w.game.running); await R.p.waitForTimeout(900);
      await R.ev(() => { const g = window.__w.game; g.put('ryan', ...g.trail.places.at('workshop', 0, 6), 0); g.settle(...g.trail.places.at('workshop', 0, 6)); g.trail.places.near(); }); await R.p.waitForTimeout(900);
      const now = await count(); expect(now, id).toMatchObject({ space: 'world', running: null, extra: before.extra }); expect(now.things.filter((k) => /^(mirror|gate-|haul|ord-|beat|less|more|sniff|heard|catch)/.test(k)), id).toEqual([]);
      expect(await R.ev(() => ['marius', 'sabri', 'jalal'].filter((k) => window.__w.game.actors[k]))).toEqual([]);
    }
    const b = (await books(R)).ryan; expect(b.done).toHaveLength(9); expect(b.paid).toHaveLength(9); await R.ctx.close();
  }, 180000);

  it('the four marks of one device are read on the other, by hand, and a wrong or an own one is refused', async () => {
    const [R, A] = await Promise.all([X.device('tells', { q: '&self=ryan' }), X.device('hears', { keep: true, w: 844, h: 390, hasTouch: true, isMobile: true, q: '&self=anji' })]);
    for (const [d, who] of [[R, 'ryan'], [A, 'anji']]) { await winterDone(d); await d.ev((who) => { const g = window.__w.game, b = g.w.trail[who]; b.done = g.trail.MISSIONS.slice(0, 5).map((m) => m.id); b.picks.decoy = 2; g.saveNow(); g.menu.journal('trail'); }, who); await d.p.waitForSelector('[data-j^="readsign"]'); }
    const marks = await R.ev(() => window.__w.game.trail.marks('treasure')), own = await A.ev(() => window.__w.game.trail.marks('treasure')); expect(marks).toHaveLength(4); expect(own).not.toEqual(marks);
    const type = async (l) => { await A.p.locator('[data-j^="readsign"]').tap(); await A.p.waitForSelector('.w-sheet [data-m]'); for (const i of l) { const b = A.p.locator(`.w-sheet [data-m="${i}"]`).last(), r = await b.boundingBox(); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44); await b.tap(); } await A.until(() => !document.querySelector('.w-sheet .w-word')); };
    await type(own); expect((await books(A)).anji.got).toEqual({}); await type([marks[0], (marks[1] + 1) % 8, marks[2], marks[3]]); expect((await books(A)).anji.got).toEqual({});
    await type(marks); const got = (await books(A)).anji.got; expect(Object.keys(got)).toEqual(['treasure']); expect((await books(A)).anji.done).toHaveLength(5); await A.p.reload(); await A.p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 }); expect((await books(A)).anji.got).toEqual(got);
    await R.ctx.close(); await A.ctx.close();
  }, 120000);
});
