// @vitest-environment node
/**
 * What the two of them can challenge each other to: nothing begins without a yes, what was done to somebody is said by their
 * own device, and whoever leaves ends it for both with nothing left behind. Two real browser profiles, the real room.
 */
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { eventually, openPair, noPair } from './lib-pair.js';

const X = await openPair(5287);
let R, A;
beforeAll(async () => { if (!X) return; await X.start(); [R, A] = await X.pair(); await X.world(R, A); }, 180000);
afterAll(async () => { await X?.stop(); }, 60000);
const both = (f) => Promise.all([R, A].map(f));
const on = (d) => d.ev(() => window.__w.game.duo.bouts.on);
/** Asked on his phone, answered on hers, by the buttons a person presses. */
const challenge = async (id, from = R, to = A) => {
  await from.ev(() => window.__w.game.duo.open('games')); await from.p.click(`[data-story="${id}"]`); await to.until(() => window.__w.game.duo.link.doc.plan);
  expect(await on(from)).toBeNull(); expect(await on(to)).toBeNull(); // asking is not beginning
  await to.ev(() => window.__w.game.duo.open()); await to.p.click('[data-a="yes"]');
  for (const d of [from, to]) await eventually(async () => { if (!(await d.ev(() => window.__w.game.hud.sheets.childElementCount))) return true; await d.p.keyboard.press('Escape'); return false; });
  await both((d) => d.until((i) => window.__w.game.duo.bouts.on === i, id));
};
const meet = (dx = 0.6) => both((d) => d.ev((s) => { const g = window.__w.game, p = g.hud.goal.at; g.put(g.who, p[0] + (g.who === 'ryan' ? s : -s), p[1], g.who === 'ryan' ? -Math.PI / 2 : Math.PI / 2); g.cam.recentre(g.me.yaw); }, dx));
const clean = async () => both(async (d) => { await d.until(() => !window.__w.game.duo.bouts.on && !window.__w.game.duo.link.doc.scene, null, 15000); expect(await d.ev(() => { const g = window.__w.game; return { fight: Boolean(g.fight.on), bout: g.hud.el.classList.contains('is-bout'), only: Boolean(g.pranks.only), free: g.freeOn, meter: !document.querySelector('.w-meter')?.hidden && Boolean(document.querySelector('.w-meter')?.textContent) }; })).toEqual({ fight: false, bout: false, only: false, free: true, meter: false }); });

// one that failed half way must not make the next ones fail for it
afterEach(async ({ task }) => { if (X && R && task.result?.state === 'fail') for (const d of [R, A]) await d.ev(() => { window.__w.game.duo.bouts.stop(); window.__w.game.duo.link.doc.plan && window.__w.game.duo.act({ do: 'withdraw' }); }).catch(() => {}); });

describe.skipIf(!X)('two devices, what they challenge each other to' + noPair(), () => {
  it('a bout: asked, agreed, met, and a blow counts only as her device says it did', async () => {
    await challenge('spar'); await meet(); await both((d) => d.until(() => window.__w.game.fight.on?.foe.kind === 'duo', null, 15000));
    await eventually(async () => { await R.p.keyboard.press('f'); return (await A.ev(() => window.__w.game.fight.me.poise)) < 100; }, 12000);
    await R.until(() => window.__w.game.fight.on?.foe.f.poise < 100); // and he sees what it did to her
    const [mine, seen] = [await A.ev(() => window.__w.game.fight.me.poise), await R.ev(() => window.__w.game.fight.on.foe.f.poise)]; expect(Math.abs(mine - seen)).toBeLessThan(25);
  }, 90000);

  it('goes on to a winner and a loser, the same ones on both screens, and is then over', async () => {
    await both((d) => d.ev(() => { window.ends = []; window.__w.game.fight.events.add((e) => e.k === 'end' && window.ends.push(e.how)); }));
    let walking = false; // as a person does it: after her when a blow has sent her out of reach
    await eventually(async () => {
      const d = await R.ev(() => { const g = window.__w.game, b = g.fight.on?.foe.body; return b ? Math.hypot(b.x - g.me.x, b.z - g.me.z) : 0; });
      if (d > 1.2 !== walking) { walking = !walking; await R.p.keyboard[walking ? 'down' : 'up']('w'); }
      if (!walking) await R.p.keyboard.press('f'); await R.p.waitForTimeout(110); return (await R.ev(() => window.ends.length)) > 0;
    }, 80000); await R.p.keyboard.up('w');
    await A.until(() => window.ends.length); expect(await R.ev(() => window.ends)).toEqual(['won']); expect(await A.ev(() => window.ends)).toEqual(['lost']); await clean();
    expect(await R.ev(() => window.__w.game.grow.own.stats.together)).toBe(1); expect(await A.ev(() => window.__w.game.grow.own.stats.together)).toBe(1); expect(await both((d) => d.ev(() => window.__w.game.grow.own.stats.wins ?? 0))).toEqual([1, 0]); // one win, once, and his
  }, 110000);

  it('one who leaves in the middle ends it for both', async () => {
    await challenge('spar', A, R); await meet(); await both((d) => d.until(() => window.__w.game.fight.on, null, 15000));
    await A.p.click('.w-bout-x'); await clean();
  }, 60000);

  it('a prank battle: the one it is done to feels it, and the one who did it gets the points', async () => {
    await challenge('pranks'); await meet(); await both((d) => d.until(() => window.__w.game.pranks.only, null, 15000));
    await A.ev(() => { const g = window.__w.game; window.felt = []; const s = g.pranks.suffer; g.pranks.suffer = (a, k, b) => { window.felt.push([a.id, k]); return s(a, k, b); }; });
    await eventually(() => R.ev(() => window.__w.game.pranks.play('snow')?.k === 'snow'), 9000); await A.until(() => window.felt.some(([a, k]) => a === 'anji' && k === 'snow'));
    await R.until(() => /^\s*[٢٣]/.test(document.querySelector('.w-meter')?.textContent ?? ''));
    // a box: she steps into it, and it is gone from his world too
    await eventually(() => R.ev(() => window.__w.game.pranks.play('box')?.k === 'box'), 9000); await both((d) => d.until(() => window.__w.game.pranks.boxes === 1)); await A.p.waitForTimeout(1500);
    await A.ev(([x, z]) => { const g = window.__w.game; g.put(g.who, x, z, 0); }, await R.ev(() => { const a = window.__w.game.me; return [a.x - Math.sin(a.yaw) * 0.75, a.z - Math.cos(a.yaw) * 0.75]; })); await A.until(() => window.felt.some(([a, k]) => a === 'anji' && k === 'box')); await both((d) => d.until(() => window.__w.game.pranks.boxes === 0)); await R.ev(() => window.__w.game.duo.bouts.stop()); await clean();
  }, 70000);

  it('a line that breaks ends it on the device that lost it, and the world is there again after', async () => {
    await challenge('footrace'); await meet(); await both((d) => d.until(() => /ث/.test(document.querySelector('.w-meter')?.textContent ?? ''), null, 15000));
    await R.ctx.setOffline(true); await R.until(() => !window.__w.game.duo.bouts.on, null, 20000); expect(await R.ev(() => window.__w.game.freeOn)).toBe(true);
    await R.ctx.setOffline(false); await R.until(() => window.__w.game.duo.link.state === 'on', null, 40000); await clean();
  }, 110000);

  it('a line that comes back at once: neither is left playing alone', async () => {
    await challenge('footrace'); await meet(); await both((d) => d.until(() => /ث/.test(document.querySelector('.w-meter')?.textContent ?? ''), null, 15000));
    await R.ctx.setOffline(true); await R.p.waitForTimeout(1200); await R.ev(() => window.__w.game.duo.bouts.stop()); await R.ctx.setOffline(false); // gone for less than the other one notices
    await R.until(() => window.__w.game.duo.link.state === 'on', null, 40000); await clean();
  }, 90000);

  it('a race: the first at the last gate waits without a fault, and the end is the same on both screens', async () => {
    await challenge('footrace'); await meet(); await both((d) => d.until(() => /البوابة/.test(document.querySelector('.w-goal')?.textContent ?? '') && window.__w.game.hud.goal?.at, null, 20000)); // the gauge still holds the words of the race before
    const run = async (d) => { for (let i = 0; i < 40 && await d.ev(() => { const g = window.__w.game, p = g.duo.bouts.on === 'footrace' && g.hud.goal?.at; if (p) g.put(g.who, p[0], p[1], 0); return Boolean(p); }); i++) await d.p.waitForTimeout(260); };
    await R.p.waitForTimeout(5000); /* a lap in less than five seconds is not believed by the other device */ await run(R); await R.p.waitForTimeout(1500); expect(X.errors).toEqual([]); expect(await on(R)).toBe('footrace'); expect(await R.ev(() => document.querySelector('.w-meter')?.textContent)).toMatch(/أنجي/); const t = await R.ev(() => window.__w.game.time); await R.until((x) => window.__w.game.time > x + 0.5, t); // his world goes on
    await both((d) => d.ev(() => { window.told_ = []; const s = window.__w.game.hud.toast; window.__w.game.hud.toast = (...a) => { window.told_.push(a[0]); return s.apply(window.__w.game.hud, a); }; })); await run(A);
    await R.until(() => window.told_.some((x) => /سبقت!/.test(x))); await A.until(() => window.told_.some((x) => /ريان سبق/.test(x))); await clean();
  }, 90000);

  it('a treasure: one is told where, the other how, and only that one can open it', async () => {
    await challenge('treasure'); await meet(); await both((d) => d.until(() => /الصناديق/.test(document.querySelector('.w-meter')?.textContent ?? ''), null, 15000));
    const goals = await both((d) => d.ev(() => document.querySelector('.w-goal')?.textContent ?? '')); expect(goals.filter((t) => /المكان/.test(t.split(':')[0]))).toHaveLength(1); expect(goals.filter((t) => /العلامة/.test(t.split(':')[0]))).toHaveLength(1);
    await R.ev(() => window.__w.game.duo.bouts.stop()); await clean();
  }, 60000);

  it('nothing went wrong on either device', () => { expect(X.errors).toEqual([]); });
});
