// @vitest-environment node
/**
 * Whatever happens in the shared world, each one's own winter stays as it was left: where they stood, what hour it was, the
 * chapter that was half played, the promise on the story's phone. Read from what is really stored, not from what is shown.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openPair, noPair } from './lib-pair.js';

const X = await openPair(5272);
let R, A;
beforeAll(async () => { if (!X) return; await X.start(); [R, A] = await X.pair({ ryan: { keep: true }, anji: { keep: true } }); }, 180000);
afterAll(async () => { await X?.stop(); }, 60000);
const act = (d, m) => d.ev((x) => window.__w.game.duo.act(x), m);
const stored = (d) => d.ev(() => JSON.parse(sessionStorage.getItem('snooki-game:w1')).w);
/** Alone at the church in the morning, with an errand of her own. */
const alone = async (d, who) => {
  await d.ev(async (id) => {
    const g = window.__w.game; if (g.inMenu) g.menu.close(); g.w.done = ['dawn', 'back']; g.w.who = id; g.w.scene = null; g.w.at = {}; await g.free({ from: 'menu' }); if (g.who !== id) g.setWho(id);
    g.putAt(id, 'church', 2, 8, 0); g.sky.setHour(10); g.sky.setWeather('clear', { now: true }); g.w.day = 2; g.w.phone.meet = { site: 'market', until: g.now() + 2 }; g.w.phone.order = g.now() + 0.4; g.save();
  }, who);
  await d.until(() => window.__w.game.freeOn); return stored(d);
};
const same = (a, b, who) => {
  expect(Math.hypot(a.at[who][0] - b.at[who][0], a.at[who][1] - b.at[who][1])).toBeLessThan(3); expect(Math.abs(a.hour - b.hour)).toBeLessThan(0.2);
  expect([a.who, a.day, a.scene, a.free]).toEqual([b.who, b.day, b.scene, b.free]); expect(a.phone.meet).toEqual(b.phone.meet); expect(a.phone.order).toBe(b.phone.order); expect(a.cars.zefiro).toEqual(b.cars.zefiro);
};
const shared = async () => { await X.world(R, A); for (const [d, id] of [[R, 'ryan'], [A, 'anji']]) await d.ev((i) => { const g = window.__w.game; g.putAt(i, 'market', i === 'ryan' ? 1 : 3, 5, 0); }, id); };

describe.skipIf(!X)('one’s own winter' + noPair(), () => {
  it('is where it was left, also when the page is closed on the way out', async () => {
    const before = await alone(A, 'anji'); await alone(R, 'ryan'); await shared();
    await R.ev(() => window.__w.game.duo.act({ do: 'clock', day: 40, hour: 22 }));
    await A.ev(() => window.__w.game.save()); same(await stored(A), before, 'anji');
    // closed while the screen is black
    const seen = await A.ev(async () => { const g = window.__w.game, p = g.duo.leave(); let n = 0, over = false; p.then(() => { over = true; }); while (!over) { if (!g.duo.on) { window.dispatchEvent(new Event('pagehide')); n++; } await new Promise((r) => setTimeout(r, 30)); } await p; return n; });
    expect(seen).toBeGreaterThan(0); same(await stored(A), before, 'anji'); await A.ev(() => window.__w.game.save()); same(await stored(A), before, 'anji');
    const [x, z] = await A.ev(() => window.__w.game.pos('anji')); expect(Math.hypot(x - before.at.anji[0], z - before.at.anji[1])).toBeLessThan(3);
  }, 90000);

  it('the phone of the story waits outside: here the button opens the real one', async () => {
    const before = await alone(A, 'anji'); await shared(); await A.ev(() => window.__w.game.phone.open()); await A.p.waitForSelector('.w-duo, [data-go="chat"]'); expect(await A.ev(() => window.__w.game.phone.isOpen)).toBe(false); await A.p.keyboard.press('Escape');
    await A.ev(() => window.__w.game.duo.leave()); await A.until(() => window.__w.game.freeOn && !window.__w.game.duo.on); same(await stored(A), before, 'anji');
  }, 60000);

  it('a chapter played again together, left by the main menu, leaves no trace', async () => {
    const before = await alone(R, 'ryan'); const hersWas = await alone(A, 'anji'); await shared();
    await act(R, { do: 'plan', k: 'story', place: 'garden', id: 'dawn' }); await A.until(() => window.__w.game.duo.link.doc.plan); await act(A, { do: 'answer', yes: true });
    await R.until(() => window.__w.game.running === 'dawn'); await A.until(() => window.__w.game.running === 'dawn'); await R.p.waitForTimeout(700);
    expect(await R.ev(() => { const g = window.__w.game; g.menu.pause(); const n = g.hud.el.querySelectorAll('[data-p="again"]').length; g.hud.el.querySelector('[data-p="menu"]').click(); return n; })).toBe(0);
    await R.until(() => window.__w.game.inMenu); await R.p.waitForTimeout(300); const w = await R.ev(() => structuredClone(window.__w.game.w)); same(w, before, 'ryan'); expect(w.done).toEqual(before.done); same(await stored(R), before, 'ryan');
    // hers was not stopped by his going; it leaves no trace either
    expect(await A.ev(() => [window.__w.game.running, window.__w.game.who])).toEqual(['dawn', 'anji']); const hers = await stored(A); expect(hers.done).toEqual(hersWas.done);
    await A.ev(async () => { const g = window.__w.game; g.stopStory(); await g.free({ from: 'exit' }); }); await A.until(() => window.__w.game.freeOn && !window.__w.game.duo.leads());
  }, 90000);

  it('a chapter half played is still marked', async () => {
    await R.ev(() => { const g = window.__w.game; g.w.scene = 'lanterns'; g.w.free = false; }); await R.ev(() => window.__w.game.duo.enter()); await R.until(() => window.__w.game.duo.on && window.__w.game.freeOn);
    await R.ev(() => window.__w.game.duo.leave()); await R.until(() => window.__w.game.inMenu); expect((await stored(R)).scene).toBe('lanterns'); expect(await R.ev(() => [window.__w.game.w.scene, window.__w.game.w.free])).toEqual(['lanterns', false]);
  }, 60000);

  it('a chapter agreed on while one is outside begins when they come, and one may leave it while the other plays on', async () => {
    await alone(R, 'ryan'); await alone(A, 'anji'); await A.ev(() => window.__w.game.duo.enter()); await A.until(() => window.__w.game.duo.on && window.__w.game.freeOn);
    await act(R, { do: 'plan', k: 'story', place: 'garden', id: 'back' }); await A.until(() => window.__w.game.duo.link.doc.plan); await act(A, { do: 'answer', yes: true }); await A.until(() => window.__w.game.duo.link.doc.scene); await A.p.waitForTimeout(600);
    expect(await A.ev(() => [window.__w.game.duo.leads(), window.__w.game.freeOn])).toEqual([false, true]); // it begins once both are here: she walks about
    await R.ev(() => window.__w.game.duo.enter()); for (const d of [R, A]) await d.until(() => window.__w.game.running === 'back' && window.__w.game.duo.leads()); await A.p.waitForTimeout(1500);
    expect(await Promise.all([R, A].map((d) => d.ev(() => window.__w.game.who)))).toEqual(['ryan', 'anji']);
    // she goes for a walk by the ordinary button, and is still herself; his chapter is not touched by it
    await A.ev(() => { const g = window.__w.game; g.stopStory(); return g.free({ from: 'exit' }); }); await A.until(() => !window.__w.game.duo.leads() && window.__w.game.freeOn); await A.p.waitForTimeout(500); expect(await A.ev(() => [window.__w.game.who, window.__w.game.me.remote ?? null])).toEqual(['anji', null]); expect(await R.ev(() => window.__w.game.running)).toBe('back');
    await R.ev(() => { const g = window.__w.game; g.stopStory(); return g.free({ from: 'exit' }); }); await R.until(() => window.__w.game.freeOn && !window.__w.game.duo.link.doc.scene);
  }, 120000);

  it('an errand played as the other one ends as oneself', async () => {
    await A.ev(async () => { const g = window.__w.game; g.leaveFree(); g.setWho('ryan'); await g.free({ from: 'activity' }); }); await A.until(() => window.__w.game.freeOn); expect(await A.ev(() => [window.__w.game.who, window.__w.game.me.remote ?? null])).toEqual(['anji', null]);
  }, 60000);

  it('the pair is ended while she sits in a car: she is out of it, at home in her own winter, and told why', async () => {
    await A.ev(async () => { const g = window.__w.game; g.park('hers', 'market', {}); await g.enter('anji', 'hers', 'driver'); }); await A.until(() => window.__w.game.me.car);
    await R.ev(() => window.__w.game.duo.link.unpair()); await A.until(() => !window.__w.game.duo.on && window.__w.game.freeOn);
    // the phone opens by itself and says it; her hands are free once she has put it away, and not in the moment before it opens
    await A.p.waitForSelector('.w-ph-body.is-pair'); expect(await A.p.textContent('.w-ph-body')).toContain('انسدّت حديقة أنجي'); await A.p.click('.w-device [data-x]'); await A.until(() => window.__w.game.freeOn && !window.__w.game.busy && !window.__w.game.paused && !document.querySelector('.w-device'));
    expect(await A.ev(() => [Boolean(window.__w.game.me.car), Boolean(document.querySelector('.is-driving')), window.__w.game.duo.link.role])).toEqual([false, false, null]); expect((await stored(A)).who).toBe('anji');
  }, 60000);

  it('nothing was thrown on either side', () => expect(X.errors.join('\n')).toBe(''));
});
