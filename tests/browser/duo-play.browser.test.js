// @vitest-environment node
/**
 * What two devices do together once they are joined: missions, invitations, games, a chapter side by side, and the real
 * map with its two separate permissions. Two real browser profiles and the real room; the position is simulated.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eventually, openPair, noPair } from './lib-pair.js';

const X = await openPair(5271);
let R, A;
const AT = { latitude: 36.7318, longitude: 43.0962, accuracy: 25 }; // a public street by the post office
beforeAll(async () => { if (!X) return; await X.start(); [R, A] = await X.pair({ anji: { geolocation: AT, permissions: ['geolocation'] } }); await X.world(R, A); }, 180000);
afterAll(async () => { await X?.stop(); }, 60000);
const act = (d, m) => d.ev((x) => window.__w.game.duo.act(x), m), doc = (d) => d.ev(() => window.__w.game.duo.link.doc);

describe.skipIf(!X)('two devices, together' + noPair(), () => {
  it('an invitation can be answered with another place, and moves nobody', async () => {
    const at = await A.ev(() => window.__w.game.pos('anji'));
    expect((await act(R, { do: 'plan', k: 'walk', place: 'church' })).ok).toBe(true);
    await A.until(() => window.__w.game.duo.link.doc.plan);
    await A.ev(() => window.__w.game.duo.open()); await A.p.click('[data-go="other"]'); await A.p.click('[data-instead="cafe:market"]');
    await R.until(() => window.__w.game.duo.link.doc.plan?.from === 'anji');
    await R.ev(() => window.__w.game.duo.open()); await R.p.click('[data-a="yes"]');
    for (const d of [R, A]) await d.until(() => window.__w.game.duo.link.doc.on?.place === 'market');
    const now = await A.ev(() => window.__w.game.pos('anji')); expect(Math.hypot(now[0] - at[0], now[1] - at[1])).toBeLessThan(2);
    await A.p.keyboard.press('Escape');
    for (const [d, id] of [[R, 'ryan'], [A, 'anji']]) await d.ev((i) => window.__w.game.putAt(i, 'market', i === 'ryan' ? 1 : 3, 5, 0), id);
    await eventually(async () => (await doc(R)).count.cafe === 1);
  }, 90000);

  it('a mission is finished only by telling each other', async () => {
    await act(R, { do: 'plan', k: 'coop', place: 'garden', id: 'halves' }); await A.until(() => window.__w.game.duo.link.doc.plan); await act(A, { do: 'answer', yes: true });
    for (const d of [R, A]) await d.until(() => window.__w.game.duo.link.doc.mission?.id === 'halves');
    expect((await act(A, { do: 'step', id: 'r-half' })).why).toBe('other');
    const go = async (d, id, step) => { await d.ev(([i, s]) => { const g = window.__w.game, S = g.duo, q = S.link.doc.mission; void q; g.putAt(i, 'market', 0, 4, 0); return S.doStep({ id: s }); }, [id, step]); };
    await go(R, 'ryan', 'r-half'); await go(A, 'anji', 'a-half');
    await R.until(() => window.__w.game.duo.found().length); await A.until(() => window.__w.game.duo.found().length);
    const a = (await R.ev(() => window.__w.game.duo.found()[0])).replace(/\D/g, ''), b = (await A.ev(() => window.__w.game.duo.found()[0])).replace(/\D/g, '');
    expect((await act(A, { do: 'step', id: 'lock', answer: '0000' })).why).toBe('wrong');
    // the page that takes the number, as she would use it
    await A.ev(() => window.__w.game.duo.askCode({ id: 'lock', code: 'ab', label: 'صندوق بقفل أرقام' }));
    await A.p.fill('.w-cook [name="t"]', a + b); await A.p.keyboard.press('Enter');
    await R.until(() => window.__w.game.duo.link.doc.mission?.done.includes('lock'));
    await Promise.all([act(R, { do: 'step', id: 'open' }), act(A, { do: 'step', id: 'open' })]);
    await eventually(async () => (await doc(R)).finished.halves === 1 && !(await doc(A)).mission);
  }, 90000);

  it('a snowball crosses from one screen to the other, unless she has said no', async () => {
    await R.ev(() => window.__w.game.putAt('ryan', 'market', 0, 10, 0)); await A.ev(() => window.__w.game.putAt('anji', 'market', 0, 15, 3.14));
    await R.until(() => window.__w.game.duo.near() !== null && window.__w.game.duo.near() < 7);
    await R.ev(() => { window.__n = 0; window.__w.game.duo.link.on('doc', (e) => { if (e?.k === 'hit') window.__n++; }); });
    await eventually(async () => { await R.ev(() => { const g = window.__w.game, [x, z] = g.pos('ryan'), a = g.actors.anji; g.cam.state.yaw = Math.atan2(a.x - x, a.z - z); g.duo.throw(); }); await R.p.waitForTimeout(900); return R.ev(() => window.__n > 0); }, 20000);
    await act(A, { do: 'prefer', k: 'snow', on: false });
    expect((await act(R, { do: 'ask', k: 'snow' })).why).toBe('declined');
    await act(A, { do: 'prefer', k: 'snow', on: true });
    expect((await act(R, { do: 'ask', k: 'snow' })).ok).toBe(true); expect((await doc(R)).game).toBeNull();
    await act(A, { do: 'reply', yes: true }); await R.until(() => window.__w.game.duo.link.doc.game?.k === 'snow'); await act(A, { do: 'end-game' });
    await R.until(() => !window.__w.game.duo.link.doc.game);
  }, 90000);

  it('hide and seek, and tag: nobody is in a game they did not say yes to, and the seeker cannot look while counting', async () => {
    await act(A, { do: 'ask', k: 'hide' }); await R.until(() => window.__w.game.duo.link.doc.ask); expect((await doc(R)).game).toBeNull(); await act(R, { do: 'reply', yes: true });
    await A.until(() => window.__w.game.el.classList.contains('is-blind')); expect(await R.ev(() => window.__w.game.el.classList.contains('is-blind'))).toBe(false);
    expect((await act(A, { do: 'caught' })).why).toBe('soon'); await act(R, { do: 'end-game' }); await A.until(() => !window.__w.game.el.classList.contains('is-blind'));
    await R.ev(() => window.__w.game.putAt('ryan', 'market', 0, 14, 0)); await R.until(() => window.__w.game.duo.near() < 1.3);
    await act(R, { do: 'ask', k: 'tag' }); await A.until(() => window.__w.game.duo.link.doc.ask); await act(A, { do: 'reply', yes: true });
    await A.until(() => window.__w.game.duo.link.doc.game?.it === 'anji'); // he stood next to her: touched, and now it is her turn
    await act(A, { do: 'end-game' }); await R.until(() => !window.__w.game.duo.link.doc.game);
  }, 60000);

  it('the driving mission needs both in one car, and the one at the wheel is not shown where to', async () => {
    await act(R, { do: 'mission', id: 'road' }); await A.until(() => window.__w.game.duo.link.doc.mission?.id === 'road'); expect((await act(R, { do: 'step', id: 'in' })).why).toBe('apart');
    await R.ev(async () => { const g = window.__w.game; g.park(g.out, 'market', {}); await g.enter('ryan', g.out, 'driver'); }); await A.until(() => window.__w.game.duo.seatOf('ryan')?.seat === 'driver');
    await A.ev(async () => { const g = window.__w.game; await g.enter('anji', g.duo.seatOf('ryan').car, 'front'); }); await R.until(() => window.__w.game.actors.anji.car);
    expect((await act(A, { do: 'step', id: 'in' })).ok).toBe(true); for (const d of [R, A]) await d.until(() => window.__w.game.duo.link.doc.mission.done.length === 1); // both are read below
    const [his, hers] = await Promise.all([R, A].map((d) => d.ev(() => { const o = window.__w.game.duo.goal(); return [o.text, Boolean(o.at)]; }))); expect(his[1]).toBe(false); expect(hers[1]).toBe(true); expect(his[0]).not.toContain('المدرسة'); expect(hers[0]).toContain('المدرسة');
    await R.ev(() => { const g = window.__w.game, [x, z] = g.SITES.school.road; g.putCar(g.me.car.id, x, z, 0); }); await A.until(() => window.__w.game.duo.link.doc.mission.done.length === 2);
    await act(R, { do: 'quit' }); await A.ev(() => window.__w.game.leave()); await R.ev(() => window.__w.game.leave()); for (const d of [R, A]) await d.until(() => !window.__w.game.me.car);
  }, 90000);

  it('a chapter for two is played by both at once: each their own side, hands, camera and save; one leaves and the other plays on', async () => {
    const said = (d) => d.ev(() => { const t = document.querySelector('.w-talk'); return t.hidden ? '' : t.querySelector('p').textContent; }), hero = (d) => d.ev(() => { const g = window.__w.game; return [g.who, g.self, g.running]; });
    const done = ['dawn', 'back', 'lanterns', 'boot', 'market']; await Promise.all([R, A].map((d) => d.ev((l) => { window.__w.game.w.done = [...l]; }, done)));
    await act(R, { do: 'plan', k: 'story', place: 'garden', id: 'dark' }); await A.until(() => window.__w.game.duo.link.doc.plan?.k === 'story'); await act(A, { do: 'answer', yes: true });
    for (const d of [R, A]) await d.until(() => window.__w.game.running === 'dark' && window.__w.game.duo.leads(), null, 30000);
    expect(await hero(R)).toEqual(['ryan', 'ryan', 'dark']); expect(await hero(A)).toEqual(['anji', 'anji', 'dark']);
    // the strip says of each that the other one is there, and the cameras are two
    for (const [d, who] of [[R, 'أنجي'], [A, 'ريان']]) await d.until((n) => { const t = document.querySelector('.w-duobar b')?.textContent ?? ''; return t.startsWith(n) && !/مو على الخط|مقطوع/.test(t); }, who);
    const free = (d) => d.until(() => { const g = window.__w.game, q = (s) => g.hud.el.querySelector(s), c = q('.w-card'); if (!c.hidden && c.classList.contains('is-on')) c.click(); (q('.w-talk.is-choice:not([hidden]) .w-opt') ?? q('.w-talk:not([hidden]):not(.is-choice) .w-line:not([hidden])'))?.click(); return g.running === 'dark' && !g.busy && !g.paused && g.hud.goal; }, null, 60000);
    await Promise.all([free(R), free(A)]); const [r, a] = await Promise.all([R, A].map((d) => d.ev(() => window.__w.game.hud.goal.text))); expect(r).not.toBe(a);
    const at = (d) => d.ev(() => window.__w.game.pos(window.__w.game.who)), was = await Promise.all([at(R), at(A)]); await Promise.all([R, A].map(async (d) => { await d.p.keyboard.down('KeyW'); await d.p.waitForTimeout(1500); await d.p.keyboard.up('KeyW'); })); const now = await Promise.all([at(R), at(A)]); for (const i of [0, 1]) expect(Math.hypot(now[i][0] - was[i][0], now[i][1] - was[i][1])).toBeGreaterThan(0.4);
    await A.p.click('.w-duobar [data-d="heart"]'); await R.until(() => /قلب/.test(window.__w.game.hud.el.textContent));
    // her line breaks: her chapter does not stop, and his goes on too; then she walks out of hers, and his is still his
    await A.ctx.setOffline(true); await A.until(() => /مقطوع/.test(document.querySelector('.w-duobar b')?.textContent ?? ''), null, 40000); expect(await hero(A)).toEqual(['anji', 'anji', 'dark']); expect(await hero(R)).toEqual(['ryan', 'ryan', 'dark']); await A.ctx.setOffline(false); await A.until(() => window.__w.game.duo.link.state === 'on', null, 40000);
    await A.ev(async () => { const g = window.__w.game; g.stopStory(); await g.free({ from: 'exit' }); }); await A.until(() => !window.__w.game.duo.leads() && window.__w.game.freeOn, null, 30000);
    expect(await hero(R)).toEqual(['ryan', 'ryan', 'dark']); void said;
    await R.ev(async () => { const g = window.__w.game; g.stopStory(); await g.free({ from: 'exit' }); }); for (const d of [R, A]) await d.until(() => window.__w.game.duo.on && window.__w.game.freeOn && !window.__w.game.duo.link.doc.scene, null, 30000);
    for (const d of [R, A]) expect(await d.ev(() => window.__w.game.w.done)).toEqual(done);
  }, 240000);

  it('one chapter is agreed on, and one is played: told to its end on both it is closed at the room, nobody is taken in again, and the line that breaks for long is not a lie on the strip', async () => {
    // the chapter itself is cut short here (what is in it has its own check, story-check.mjs); how it opens, ends and closes is the real thing
    const done = ['dawn', 'back', 'lanterns', 'boot', 'market'], idle = (d) => d.until(() => { const g = window.__w.game; return g.duo.on && g.freeOn && !g.busy && !g.duo.leads(); }, null, 40000);
    const cut = (d) => d.ev((l) => { const g = window.__w.game, run = g.run; g.w.done = [...l]; window.end = null; g.run = (f, name) => (name === 'dark' || name === 'storm' ? run(async () => { window.ran = [...(window.ran ?? []), name]; window.fin = false; window.end = () => { window.fin = true; }; await g.until(() => window.fin); }, name) : run(f, name)); window.back = () => { g.run = run; }; window.ran = []; }, done);
    const agree = async () => { await act(R, { do: 'plan', k: 'story', place: 'garden', id: 'dark' }); await A.until(() => window.__w.game.duo.link.doc.plan?.k === 'story'); await act(A, { do: 'answer', yes: true }); for (const d of [R, A]) await d.until(() => window.__w.game.running === 'dark' && window.end, null, 30000); };
    await Promise.all([cut(R), cut(A)]); await agree();
    await R.ev(() => window.end()); await idle(R); await A.until(() => /خلّص فصله/.test(document.querySelector('.w-duobar b')?.textContent ?? '')); await A.p.waitForTimeout(11000); /* longer than silence is taken for a broken line: he is through with it, and still here */ expect(await A.p.textContent('.w-duobar b')).toMatch(/خلّص فصله/); expect(await A.ev(() => window.__w.game.running)).toBe('dark');
    await A.ev(() => window.end()); await idle(A); for (const d of [R, A]) { await d.until(() => !window.__w.game.duo.link.doc.scene, null, 20000); await d.p.waitForTimeout(500); expect(await d.ev(() => [window.ran, window.__w.game.w.done])).toEqual([['dark'], [...done, 'dark']]); }
    // both at the same moment: neither has heard of the other yet, and it is closed all the same
    await Promise.all([cut(R), cut(A)]); await agree(); await Promise.all([R, A].map((d) => d.ev(() => window.end()))); for (const d of [R, A]) { await idle(d); await d.until(() => !window.__w.game.duo.link.doc.scene, null, 20000); expect(await d.ev(() => window.ran)).toEqual(['dark']); }
    // left on the way is not «finished», and there is no «from the beginning» that would tear the two apart
    await Promise.all([cut(R), cut(A)]); await agree(); await A.ev(() => window.__w.game.menu.pause()); expect(await A.p.locator('[data-p="again"]').count()).toBe(0); await A.p.click('[data-p="go"]');
    await A.ev(async () => { const g = window.__w.game; g.stopStory(); await g.free({ from: 'exit' }); }); await R.until(() => /طلعت من الفصل/.test(document.querySelector('.w-duobar b')?.textContent ?? '')); expect(await A.ev(() => window.__w.game.w.done)).toEqual(done);
    // the agreement is gone at the room (a long break does that): his strip says she is there, and promises nothing
    await act(A, { do: 'end-scene' }); await R.until(() => /كل واحد يكمّل فصله/.test(document.querySelector('.w-duobar b')?.textContent ?? '')); await R.ev(() => window.end()); await idle(R); for (const d of [R, A]) await d.ev(() => window.back());
  }, 240000);

  it('the one who has not come to that chapter yet plays their own next one, and is told nothing ahead of it', async () => {
    await R.ev(() => { window.__w.game.w.done = ['dawn', 'back', 'lanterns', 'boot', 'market', 'dark']; }); await A.ev(() => { window.__w.game.w.done = ['dawn']; });
    await act(R, { do: 'plan', k: 'story', place: 'garden', id: 'storm' }); await A.until(() => window.__w.game.duo.link.doc.plan?.k === 'story'); await act(A, { do: 'answer', yes: true });
    await R.until(() => window.__w.game.running === 'storm', null, 30000); await A.until(() => window.__w.game.running === 'back', null, 30000); expect(await A.ev(() => window.__w.game.who)).toBe('anji');
    for (const d of [R, A]) await d.ev(async () => { const g = window.__w.game; g.stopStory(); await g.free({ from: 'exit' }); }); for (const d of [R, A]) await d.until(() => window.__w.game.duo.on && window.__w.game.freeOn && !window.__w.game.duo.link.doc.scene, null, 30000);
  }, 120000);

  it('the real map asks first, shows only what the device said, and shares only after a second yes', async () => {
    await A.ev(() => { window.__asked = 0; const w = navigator.geolocation.watchPosition.bind(navigator.geolocation); navigator.geolocation.watchPosition = (...a) => { window.__asked++; return w(...a); }; window.__w.game.realMap(); });
    expect(await A.ev(() => window.__asked)).toBe(0);
    await A.p.click('[data-g="allow"]');
    await A.p.waitForFunction(() => /الدقة/.test(document.querySelector('.w-realstate')?.textContent ?? ''));
    expect(await A.ev(() => window.__asked)).toBe(1);
    expect(await R.ev(() => window.__w.game.duo.link.where.anji)).toBe(0); // seen here, told to nobody
    await A.p.click('[data-g="share"]'); await R.ev(() => { window.__p = null; window.__w.game.duo.link.on('where', (p) => { window.__p = p; }); });
    expect(await R.ev(() => window.__w.game.duo.link.where.anji)).toBe(0);
    await A.p.click('[data-share="15"]');
    await R.until(() => window.__p); const p = await R.ev(() => window.__p); expect(Math.abs(p.la - AT.latitude) + Math.abs(p.lo - AT.longitude)).toBeLessThan(1e-6);
    expect(JSON.stringify([...X.host.kv])).not.toContain('36.73');
    await A.p.click('[data-x]'); // closing the map ends both the watching and the sharing
    await R.until(() => window.__w.game.duo.link.where.anji === 0);
  }, 90000);

  it('a refused position is said plainly, and the game goes on', async () => {
    await R.ev(() => window.__w.game.realMap()); await R.p.click('[data-g="allow"]');
    await R.p.waitForFunction(() => /مرفوض/.test(document.querySelector('.w-realstate')?.textContent ?? ''));
    expect(await R.p.locator('[data-g="again"]').count()).toBe(1);
    await R.p.click('[data-x]'); await R.until(() => window.__w.game.freeOn && !window.__w.game.paused);
  }, 60000);

  it('nothing was thrown on either side', () => expect(X.errors).toEqual([]));
});
