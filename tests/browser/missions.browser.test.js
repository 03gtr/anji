// @vitest-environment node
/**
 * Where one is, what is done and what waits, in a real page: the word at the garden's gate that is told once to each of them,
 * the notebook of the missions, the small telephone in the corner, a chapter left, given up or lived again, and one's own car
 * called. Then two devices with the real room between them: one leaves and the other one knows it. No telephone is used here.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eventually, openPair, noPair } from './lib-pair.js';
import { coop } from './lib-coop.js';

const X = await openPair(5311);
beforeAll(async () => { if (X) await X.start(); }, 60000);
afterAll(async () => { await X?.stop(); }, 60000);

/** A winter told up to the last night, with three things ready for it, and out on the street. */
const eve = (d) => d.ev(async () => { const g = window.__w.game; g.w.done = g.story.SCENES.slice(0, g.story.SCENES.findIndex((s) => s.id === 'newyear')).map((s) => s.id); g.w.home.tree = 'garden'; g.w.meals = { soup: 1 }; g.w.seen.push('hanna-feast', 'tip-phone'); g.w.phone.log.forEach((m) => delete m.new); g.w.phone.notes.forEach((m) => delete m.new); g.progress.started = true; g.saveNow(); g.menu.close(); await g.free(); });
const out = (d) => d.until(() => { const g = window.__w.game; return g.freeOn && !g.busy && !g.running && !g.indoors; });
const stand = (d, x, z) => d.ev(([x, z]) => { const g = window.__w.game, p = g.spot('garden', x, z); g.put(g.who, p[0], p[1], 0); g.settle(...p); }, [x, z]);
/** Some of the game's own time, not of the clock on the wall. */
const later = async (d, s) => { const t = await d.ev(() => window.__w.game.time); await d.until(([t, s]) => window.__w.game.time - t > s, [t, s], 30000); };
const card = (d) => d.ev(() => document.querySelectorAll('[data-mail="nye"]').length);
const again = async (d) => { await d.p.reload(); await d.p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60000 }); await d.ev(() => { const g = window.__w.game; g.menu.close(); return g.free(); }); await out(d); };
const letters = (d) => d.ev(() => { const { ryan, anji } = window.__w.game.w.mail, n = (l) => l.find((m) => m.id === 'nye')?.new === true; return { ryan: n(ryan), anji: n(anji) }; });
const back = async (d) => { for (let i = 0; i < 5 && await d.ev(() => window.__w.game.hud.sheets.childElementCount); i++) { await d.p.keyboard.press('Escape'); await d.p.waitForTimeout(150); } };
/** The car, along its whole length, against everything solid there: round posts and walls alike, by the game's own rule. */
const clear = (d, id) => d.ev(`(async (id) => { const { pushOut } = await import('/src/game/winter/engine/collide.js'), { CARS } = await import('/src/game/winter/vehicles/drive.js'), g = window.__w.game, c = g.cars[id], [hw, hl] = CARS[c.from].half; for (let i = -3; i <= 3; i++) { const q = { x: c.d.x + Math.sin(c.d.yaw) * hl * (i / 3), z: c.d.z + Math.cos(c.d.yaw) * hl * (i / 3) }, h = pushOut(q, hw, g.space.height(q.x, q.z), [...g.solids(q.x, q.z)], c.solid); if (h) return (h.s.kind ?? 'solid') + ' at ' + i; } return true; })('${id}')`); // as words: the tool that runs this file would rewrite the import
const hands = (d, ms = 60000) => d.until(() => { const g = window.__w.game, q = (s) => g.hud.el.querySelector(s); const c = q('.w-card'); if (!c.hidden && c.classList.contains('is-on')) c.click(); const l = q('.w-talk:not([hidden]):not(.is-choice) .w-line:not([hidden])'); if (l) l.click(); q('.w-talk.is-choice:not([hidden]) .w-opt')?.click(); return g.running && !g.busy && g.hud.goal; }, null, ms);

describe.skipIf(!X)('where one is and what waits' + noPair(), () => {
  it('the word at the gate: told once, still new when the game was shut before the answer, and never again after it', async () => {
    const R = await X.device('gate', { q: '&self=ryan&keep=1', keep: true }); await eve(R); await out(R); await stand(R, 0, 21.2); await R.p.waitForSelector('[data-mail="nye"]'); expect(await letters(R)).toEqual({ ryan: true, anji: false });
    // the page is shut with the card still open: it was not read
    await again(R); expect((await letters(R)).ryan).toBe(true); await stand(R, 0, 21.2); await R.p.waitForSelector('[data-mail="nye"]'); await R.p.click('[data-mail="nye"] [data-x]'); await R.until(() => !document.querySelector('[data-mail="nye"]')); expect((await letters(R)).ryan).toBe(false);
    expect(await R.ev(() => window.__w.game.hud.goal?.text ?? '')).not.toContain('المطل');
    for (let i = 0; i < 6; i++) { await stand(R, 0, 34); await later(R, 0.5); await stand(R, 0, 21.2); await later(R, 1); expect(await card(R), `back at the gate, ${i}`).toBe(0); expect(await R.ev(() => { const e = document.querySelector('.w-prompt'); return e.hidden ? '' : e.textContent; })).not.toContain('المطل'); }
    await again(R); await stand(R, 0, 21.2); await later(R, 2); expect(await card(R)).toBe(0); expect((await letters(R)).ryan).toBe(false);
    // it is not gone from the story: in the log, and the chapter still begins from there
    await R.ev(() => window.__w.game.menu.journal('log')); await R.p.click('[data-j="mail:nye"]'); await R.p.waitForSelector('[data-mail="nye"] [data-go]'); await R.p.click('[data-mail="nye"] [data-x]'); await back(R); expect(await R.ev(() => window.__w.game.w.done.includes('newyear'))).toBe(false);
    const T = await R.ev(() => { const g = window.__w.game; g.mail.send({ id: 'trail-thaw', h: 'x', t: 'x', go: 'trail:thaw' }, { quiet: true }); g.menu.journal('log'); return g.mail.has('trail-thaw').new; }); expect(T).toBe(true); await R.p.click('[data-j="mail:trail-thaw"]'); await R.p.click('[data-mail="trail-thaw"] [data-go]'); await R.until(() => window.__w.game.running === 'trail:thaw'); expect(await R.ev(() => [window.__w.game.hud.sheets.childElementCount, window.__w.game.paused, window.__w.game.mail.waiting().length])).toEqual([0, false, 0]); await hands(R); await R.ev(() => window.__w.game.menu.pause()); await R.p.click('[data-p="again"]'); await out(R);
    // on the same save she has not read it: hers waits for her
    await R.ev(() => { const g = window.__w.game; g.self = null; g.setWho('anji'); g.freeGoal(); }); await stand(R, 0, 21.2); await R.p.waitForSelector('[data-mail="nye"]'); expect(await letters(R)).toEqual({ ryan: false, anji: true }); await R.p.click('[data-mail="nye"] [data-x]'); expect(await letters(R)).toEqual({ ryan: false, anji: false }); await R.ctx.close();
  }, 150000);

  it('a press while the telephone is still coming up is not lost on a button that moves away: it is up at once, and the next one counts', async () => {
    const D = await X.device('rising', { q: '&self=anji', w: 390, h: 844, hasTouch: true, isMobile: true }); await eve(D); await out(D); await stand(D, 3, 36);
    const r = await D.ev(async () => {
      const g = window.__w.game, pic = () => new Promise((ok) => requestAnimationFrame(ok)); g.phone.open(); const dev = document.querySelector('.w-device'); while (dev.classList.contains('is-held')) await pic();
      const hit = () => [...dev.querySelectorAll('.w-ph-body button')].map((b) => { const q = b.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2; return x > 0 && y > 0 && x < innerWidth && y < innerHeight ? document.elementFromPoint(x, y)?.closest('button') === b : null; }).filter((v) => v !== null);
      const was = [dev.classList.contains('is-rising'), hit()]; document.elementFromPoint(innerWidth / 2, innerHeight / 2).click(); return { was, up: !dev.classList.contains('is-rising'), open: dev.isConnected, now: hit() };
    });
    expect(r.was[0]).toBe(true); expect(r.was[1]).not.toContain(true); expect([r.up, r.open]).toEqual([true, true]); expect(r.now.length).toBeGreaterThan(3); expect(r.now).not.toContain(false); await D.ctx.close();
  }, 120000);

  for (const [name, who, view] of [['his, on its side', 'ryan', { w: 640, h: 360 }], ['hers, upright', 'anji', { w: 390, h: 844 }]]) it(`the telephone in the corner (${name}): it is there, says how many, opens what waits, and gives the same place back`, async () => {
    const D = await X.device(`phone-${who}`, { q: `&self=${who}`, ...view, hasTouch: true, isMobile: true }); await eve(D); await out(D); await stand(D, 3, 36); await D.p.waitForSelector('.w-phb:not([hidden])');
    const box = (s) => D.p.locator(s).boundingBox(), b = await box('.w-phb'); expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44); await D.until(() => !document.querySelector('.w-phb em').hidden); const count = () => D.ev(() => [window.__w.game.pocket.now().n, window.__w.game.mail.waiting().length]), says = (n) => D.until((n) => { const e = document.querySelector('.w-phb em'); return n ? !e.hidden && e.textContent === n.toLocaleString('ar-IQ') : e.hidden; }, n); expect((await count())[1]).toBe(1); await says((await count())[0]);
    const tell = await D.ev(() => { const p = document.querySelector('.w-tell'), b = p.getBoundingClientRect(); return { on: !p.hidden, h: b.height, in: b.left >= 0 && b.right <= innerWidth }; }); if (tell.on) { expect(tell.h).toBeLessThan(64); expect(tell.in).toBe(true); }
    // over nothing one needs: not the goal, the stick, the buttons under the thumb, nor the middle where one walks
    for (const s of ['.w-goal', '.w-stick', '.w-carb', '.w-pads .w-pad >> nth=0']) if (await D.p.locator(s).isVisible()) { const o = await box(s); expect(b.x + b.width <= o.x + 1 || o.x + o.width <= b.x + 1 || b.y + b.height <= o.y + 1 || o.y + o.height <= b.y + 1, s).toBe(true); }
    // the car's button comes and goes, and the telephone stays where the thumb expects it
    expect(await D.ev(() => { const b = document.querySelector('.w-carb'), x = () => { const r = document.querySelector('.w-phb').getBoundingClientRect(); return [r.x, r.y]; }, was = b.hidden, out = [false, true].map((h) => { b.hidden = h; return [...x(), getComputedStyle(b).visibility]; }); b.hidden = was; return [out[0][0] - out[1][0], out[0][1] - out[1][1], out[0][2], out[1][2]]; })).toEqual([0, 0, 'visible', 'hidden']); await D.p.waitForSelector('.w-carb:not([hidden])');
    const c = await box('.w-carb'), st = await box('.w-stick'); expect(Math.min(c.width, c.height)).toBeGreaterThanOrEqual(44); expect(c.y + c.height <= st.y || c.x >= st.x + st.width, 'the car’s button is clear of the stick').toBe(true);
    expect(Math.hypot(b.x + b.width / 2 - view.w / 2, b.y + b.height / 2 - view.h / 2)).toBeGreaterThan(90);
    const at = await D.ev(() => { const g = window.__w.game; return [...g.pos(g.who), g.freeOn, g.running, g.w.done.length]; });
    await D.p.tap('.w-phb'); await D.p.waitForSelector('.w-ph [data-mail="nye"]'); expect((await letters(D))[who]).toBe(true); /* the list is not the message */ await D.p.tap('.w-ph [data-mail="nye"]'); await D.p.waitForSelector('.w-mail'); await D.p.tap('.w-mail [data-x]'); await D.p.tap('.w-ph [data-x]');
    expect(await letters(D)).toEqual({ ryan: false, anji: false }); expect(await D.ev(() => document.querySelector('.w-tell').hidden)).toBe(true); await later(D, 1.5); expect((await count())[1]).toBe(0); await says((await count())[0]);
    const now = await D.ev(() => { const g = window.__w.game; return [...g.pos(g.who), g.freeOn, g.running, g.w.done.length]; }); expect(Math.hypot(now[0] - at[0], now[1] - at[1])).toBeLessThan(0.5); expect(now.slice(2)).toEqual(at.slice(2));
    expect(await D.ev(() => { const m = window.__w.game.w.mail; return m[window.__w.game.who].map((x) => x.id); })).toContain('nye'); // history is kept
    // nothing waits: the same button is simply the telephone
    await D.ev(() => { const P = window.__w.game.w.phone; for (const m of [...P.log, ...P.notes]) delete m.new; }); await says(0); await D.p.tap('.w-phb'); await D.p.waitForSelector('.w-ph .w-apps'); await D.p.tap('.w-ph [data-x]'); await D.ctx.close();
  }, 90000);

  it('it does not open over a talk or while the hands are held, and opens again after; a letter put away with Escape is read in the list too', async () => {
    const R = await X.device('hands', { q: '&self=ryan' }); await eve(R); await out(R); await stand(R, 3, 36);
    const press = () => R.ev(() => { const g = window.__w.game; g.pocket.press(); return [g.pocket.isOpen, g.phone.isOpen]; });
    await R.ev(() => { window.free = window.__w.game.hold(); }); expect(await press()).toEqual([false, false]); await R.ev(() => window.free());
    await R.ev(() => { const g = window.__w.game; window.told = false; g.safe(g.direct(() => g.say([{ s: 'ryan', t: 'سطر' }])).then(() => { window.told = true; })); }); await R.p.waitForSelector('.w-talk:not([hidden])'); expect(await press()).toEqual([false, false]); expect(await R.ev(() => window.told)).toBe(false);
    await eventually(async () => { await R.ev(() => document.querySelector('.w-talk .w-line')?.click()); return R.ev(() => window.told && !window.__w.game.busy); }); expect(await press()).toEqual([true, false]);
    // the hand is on what is there to be pressed, not on a way back that is hidden
    expect(await R.ev(() => { const e = document.activeElement; return Boolean(e && e.closest('.w-device') && e.offsetParent); })).toBe(true); await R.ev(() => window.__w.game.pocket.press());
    await R.ev(() => { const g = window.__w.game; g.mail.send({ id: 'by-key', h: 'x', t: 'x' }, { quiet: true }); g.pocket.open('mail'); }); await R.p.click('.w-ph [data-mail="by-key"]'); await R.p.waitForSelector('.w-sheet [data-mail="by-key"] [data-x], [data-mail="by-key"] [data-x]'); await R.p.keyboard.press('Escape');
    await R.until(() => { const e = document.querySelector('.w-ph button[data-mail="by-key"]'); return e && !e.querySelector('.w-new') && !e.textContent.includes('جديدة'); }); await R.ctx.close();
  }, 120000);

  it('in a car that moves it does not open, and says why', async () => {
    const R = await X.device('driver', { q: '&self=ryan' }); await eve(R); await out(R); await R.ev(async () => { const g = window.__w.game; await g.enter('ryan', 'zefiro', 'driver', { quick: true }); }); await R.until(() => window.__w.game.me.car); await R.ev(() => { window.__w.game.me.car.d.v = 9; window.__w.game.pocket.press(); }); expect(await R.ev(() => [window.__w.game.pocket.isOpen, document.querySelector('.w-toasts').textContent])).toEqual([false, expect.stringContaining('وگّف السيارة')]);
    expect(await R.ev(() => { window.__w.game.me.car.d.v = 0; window.__w.game.pocket.press(); return window.__w.game.pocket.isOpen; })).toBe(true); await R.ctx.close();
  }, 60000);

  it('the notebook: what is done, what one is at with its step and place, what is ready and what is shut and why; and it leads there', async () => {
    const R = await X.device('book', { q: '&self=ryan' }); await eve(R); await out(R); await R.ev(() => window.__w.game.menu.journal()); await R.p.waitForSelector('.w-mis');
    const of = (id) => R.ev((id) => { const e = document.querySelector(`[data-mis="${id}"]`); return e && { state: e.dataset.state, text: e.textContent, go: Boolean(e.querySelector('[data-j^="go:"]')) }; }, id);
    expect(await of('story/dawn')).toMatchObject({ state: 'done' }); expect((await of('story/newyear'))).toMatchObject({ state: 'ready', go: true }); expect((await of('story/boxes'))).toMatchObject({ state: 'locked', go: false }); expect((await of('story/boxes')).text).toContain('تنفتح بعد'); expect((await of('coop/coLens')).state).toBe('locked');
    const t = await of('trail/thaw'); expect(t).toMatchObject({ state: 'ready', go: true }); expect(t.text).toContain('وين');
    for (const s of ['done', 'locked']) expect(await R.p.locator(`details[data-part="${s}"]`).count()).toBe(1);
    // only looked at: nothing became done by that
    const n = await R.ev(() => window.__w.game.w.done.length); await R.p.click('[data-mis="trail/thaw"] [data-j="go:trail/thaw"]'); await hands(R); expect(await R.ev(() => window.__w.game.running)).toBe('trail:thaw'); expect(await R.ev(() => window.__w.game.w.done.length)).toBe(n);
    await R.p.keyboard.press('Escape'); await R.p.click('[data-p="journal"]').catch(() => R.ev(() => window.__w.game.menu.journal())); await R.p.waitForSelector('[data-mis="trail/thaw"][data-state="current"]'); expect((await of('trail/thaw')).text).toContain('هسه'); await R.ctx.close();
  }, 120000);

  it('a chapter: gone on with, left and kept, not given up when one says no, given up when one says yes; and no other thing is lost', async () => {
    const R = await X.device('leave', { q: '&self=ryan' }); await R.ev(() => { const g = window.__w.game; g.w.done = g.story.SCENES.slice(0, 2).map((s) => s.id); g.w.clues = ['kept']; g.progress.started = true; g.saveNow(); g.menu.close(); return g.free(); }); await out(R); const id = await R.ev(() => window.__w.game.story.next().id), done = await R.ev(() => [...window.__w.game.w.done]);
    const play = async () => { await R.ev((id) => { window.__w.game.safe(window.__w.game.story.from(id)); }, id); await R.until((id) => window.__w.game.running === id, id); }, state = () => R.ev(() => { const { done, left, scene, clues } = window.__w.game.w; return { done, left, scene, clues }; }), menu = async () => { await R.ev(() => window.__w.game.menu.pause()); await R.p.waitForSelector('[data-p="go"]'); };
    await play(); await menu(); await R.p.click('[data-p="go"]'); expect(await R.ev(() => window.__w.game.running)).toBe(id);
    await menu(); await R.p.click('[data-p="free"]'); await out(R); expect(await state()).toEqual({ done, left: id, scene: null, clues: ['kept'] }); await R.ev(() => window.__w.game.menu.journal()); await R.p.waitForSelector(`[data-mis="story/${id}"][data-state="current"]`); await R.p.click(`[data-j="go:story/${id}"]`); await R.until((id) => window.__w.game.running === id, id);
    await R.ev(() => window.__w.game.w.clues.push('of-this-attempt')); await R.ev(() => { const g = window.__w.game; g.w.home.tree = 'silver'; g.w.picks.promise = 'x'; g.w.seen.push('of-this-attempt'); }); await menu(); await R.p.click('[data-p="cancel"]'); await R.p.click('.w-sheet [data-n]').catch(() => R.p.keyboard.press('Escape')); await back(R); expect(await R.ev(() => window.__w.game.running)).toBe(id);
    await menu(); await R.p.click('[data-p="cancel"]'); await R.p.click('.w-sheet [data-y]'); await out(R); expect(await state()).toEqual({ done, left: null, scene: null, clues: ['kept'] }); expect(await R.ev(() => { const w = window.__w.game.w; return [w.home.tree ?? null, w.picks.promise ?? null, w.seen.includes('of-this-attempt')]; })).toEqual([null, null, false]); await R.ev(() => window.__w.game.menu.journal()); await R.p.waitForSelector(`[data-mis="story/${id}"][data-state="ready"]`); await R.ctx.close();
  }, 120000);

  it('what is over does not begin by itself again; lived again by choice it gives nothing, takes nothing and shuts nothing', async () => {
    const R = await X.device('over', { q: '&self=ryan&keep=1', keep: true }); await eve(R); await out(R); const was = await R.ev(() => { const g = window.__w.game; g.saveNow(); return JSON.stringify([g.w.done, g.w.clues, g.w.memories, g.w.grow]); });
    await again(R); await later(R, 2); expect(await R.ev(() => window.__w.game.running)).toBe(null);
    await R.ev(() => window.__w.game.menu.journal('log')); await R.p.waitForSelector('[data-over="story/dawn"]'); expect(await R.p.textContent('[data-over="story/dawn"] button')).toBe('إعادة اختيارية'); await R.p.click('[data-over="story/dawn"] button'); await R.until(() => window.__w.game.running === 'dawn'); expect(await R.ev(() => window.__w.game.story.how)).toBe('replay');
    // something read in the middle of it is written down at once, and nothing of the replay with it: a page shut this moment finds the save as it was
    expect(await R.ev(() => { const g = window.__w.game, disk = () => JSON.parse(sessionStorage.getItem('snooki-game:w1')).w; const a = disk(); g.w.picks.promise = 'of-the-replay'; g.w.clues.push('of-the-replay'); g.mail.send({ id: 'in-between', h: 'x', t: 'x' }); g.mail.open('in-between'); const b = disk(); return [b.picks.promise === a.picks.promise, b.clues.includes('of-the-replay'), b.scene, b.mail.ryan.find((m) => m.id === 'in-between')?.new ?? 'read', g.w.clues.includes('of-the-replay')]; })).toEqual([true, false, null, 'read', true]);
    // even asked for as if it were new
    await R.ev(() => window.__w.game.menu.pause()); await R.p.click('[data-p="free"]'); await out(R); await R.ev(() => { window.__w.game.safe(window.__w.game.story.from('dawn')); }); await R.until(() => window.__w.game.running === 'dawn'); expect(await R.ev(() => window.__w.game.story.how)).toBe('replay'); await R.ev(() => window.__w.game.menu.pause()); await R.p.click('[data-p="free"]'); await out(R);
    expect(await R.ev(() => { const g = window.__w.game; return [JSON.stringify([g.w.done, g.w.clues, g.w.memories, g.w.grow]), g.w.left]; })).toEqual([was, null]); await R.ctx.close();
  }, 120000);

  it('one’s own car, near: nobody who sits is taken off the bench by it, and nobody comes to its door through a wall', async () => {
    const R = await X.device('door', { q: '&self=ryan' }); await eve(R); await out(R); await R.p.waitForSelector('.w-carb:not([hidden])');
    const place = (far) => R.ev(async (far) => { const g = window.__w.game, p = g.spot('garden', 0, 34); g.put('ryan', ...p, 0); g.settle(...p); g.putCar('zefiro', p[0] + far, p[1], 0); g.cars.zefiro.root.visible = true; }, far), here = () => R.ev(() => { const g = window.__w.game; return [g.me.x, g.me.z]; });
    // on the bench: it says so, and one can still get up
    await place(8); await later(R, 0.5); await R.ev(() => window.__w.game.me.h.pose('sit', { time: 0.01 })); const sat = await here();
    expect(await R.ev(() => Promise.race([window.__w.game.summon.call(), new Promise((ok) => setTimeout(() => ok('stuck'), 9000))]))).toEqual({ ok: false, why: 'sits' }); expect(await R.ev(() => document.querySelector('.w-toasts').textContent)).toContain('گوم أول');
    await R.ev(() => window.__w.game.enter('ryan', 'zefiro')); expect(await R.ev(() => [window.__w.game.busy, Boolean(window.__w.game.me.car), window.__w.game.cars.zefiro.riders])).toEqual([0, false, []]); expect(await here()).toEqual(sat); await R.ev(() => window.__w.game.me.h.pose('stand', { time: 0.01 }));
    // the way is open: on foot to the door and in, never faster than a person goes
    const steps = () => R.ev(() => { const g = window.__w.game; let x = g.me.x, z = g.me.z, was = 0; window.most = 0; window.off = g.each((dt) => { if (g.me.car) return; const v = Math.hypot(g.me.x - x, g.me.z - z); x = g.me.x; z = g.me.z; if (was) window.most = Math.max(window.most, v / was); was = dt; /* this is called before the steps of its own frame: what one sees is the way made in the frame before */ }); });
    for (const far of [8, -8]) { await place(far); await later(R, 0.5); await steps(); expect(await R.ev(() => window.__w.game.summon.call()), `the door on ${far > 0 ? 'the other' : 'this'} side`).toEqual({ ok: true, in: true }); const most = await R.ev(() => { window.off(); return window.most; }); expect(most, 'she did walk').toBeGreaterThan(1); expect(most).toBeLessThan(4); await R.ev(() => window.__w.game.leave('ryan', { quick: true })); }
    // a long wall between: whoever calls stays on this side of it, and the car comes round or says that there is no room
    await place(8); await later(R, 0.5); /* she is moved off what stands there */ const wall = await R.ev(() => { const g = window.__w.game, w = { x: (g.me.x + g.cars.zefiro.d.x - 1) / 2, z: g.me.z, yaw: 0, w: 0.4, d: 60, h: g.me.y + 4 /* the height of its top, and the ground is not at nought here */ }; g.extra.add(w); window.wall = w; return w.x; }); expect((await here())[0]).toBeLessThan(wall); await later(R, 0.3); await steps();
    const r = await R.ev(() => window.__w.game.summon.call()); expect(r.in).toBeUndefined(); expect((await here())[0]).toBeLessThan(wall); expect(await R.ev(() => { window.off(); return [window.most < 4, Boolean(window.__w.game.me.car), window.__w.game.busy]; })).toEqual([true, false, 0]);
    if (r.ok) expect(await clear(R, 'zefiro')).toBe(true); else expect(['street', 'room']).toContain(r.why);
    // and the check above does see a wall: a car put into it
    await R.ev(() => { const g = window.__w.game; g.putCar('zefiro', window.wall.x, window.wall.z, 0); }); expect(await clear(R, 'zefiro')).toMatch(/at/);
    await R.ctx.close();
  }, 150000);

  it('a task put down and taken again: what lay in the snow is not counted twice', async () => {
    const R = await X.device('task', { q: '&self=ryan' }); await eve(R); await out(R);
    const n = await R.ev(async () => {
      const g = window.__w.game, l = [], find = () => { const t = [...g.things.values()].find((t) => /^quest-.*-find/.test(t.id) && t.when()); t?.act(g); return Boolean(t); }, had = () => g.grow.own.stats.finds ?? 0, was = had();
      for (let i = 0; i < 3; i++) { g.quests.take('gloves'); g.quests.own.all.gloves.s = 1; /* he was asked already */ g.quests.refresh(); l.push(find(), had() - was); g.quests.drop('gloves'); l.push(had() - was); }
      return l;
    });
    expect(n).toEqual([true, 1, 0, true, 1, 0, true, 1, 0]); await R.ctx.close();
  }, 60000);

  for (const who of ['ryan', 'anji']) it(`the car of ${who}: called to the street beside, where there is room, once and only theirs; kept after the page was shut`, async () => {
    const D = await X.device(`car-${who}`, { q: `&self=${who}&keep=1`, keep: true }); await eve(D); await out(D); const id = who === 'anji' ? 'hers' : 'zefiro';
    const cars = () => D.ev(() => Object.fromEntries(Object.entries(window.__w.game.cars).map(([k, c]) => [k, [c.d.x, c.d.z].map((v) => Math.round(v * 10) / 10)]))), call = () => D.ev(() => window.__w.game.summon.call()), first = await cars(), look = await D.ev((id) => JSON.stringify([window.__w.game.w.colour, window.__w.game.w.look?.[id] ?? null]), id);
    await D.p.waitForSelector('.w-carb:not([hidden])'); const size = await D.p.locator('.w-carb').boundingBox(); expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44); expect(await D.p.getAttribute('.w-carb', 'aria-label')).toContain('سيارتي');
    let k = 0; for (const [a, b] of [['market', [2, 6]], ['garden', [0, 30]]]) { await D.ev(([a, b]) => { const g = window.__w.game, p = g.spot(a, ...b); g.put(g.who, ...p, 0); g.settle(...p); }, [a, b]); await later(D, 1.5); const r = await call(); if (r.in) { await D.ev(() => window.__w.game.leave(window.__w.game.who, { quick: true })); continue; } if (!r.ok) { expect(['street', 'room']).toContain(r.why); continue; } k++;
      const free = await D.ev((id) => { const g = window.__w.game, c = g.cars[id], q = { x: c.d.x, z: c.d.z }; return { far: Math.hypot(c.d.x - g.me.x, c.d.z - g.me.z), q }; }, id); expect(free.far).toBeLessThan(48); expect(await clear(D, id)).toBe(true);
      const at = (await cars())[id]; for (let i = 0; i < 3; i++) await call(); /* pressed again and again */ await D.until(() => !window.__w.game.busy); if (await D.ev(() => Boolean(window.__w.game.me.car))) await D.ev(() => window.__w.game.leave(window.__w.game.who, { quick: true })); const now = (await cars())[id]; expect(Math.hypot(now[0] - at[0], now[1] - at[1])).toBeLessThan(1.5); }
    expect(k).toBeGreaterThan(0); const end = await cars(); expect(Object.keys(end)).toEqual(Object.keys(first)); for (const o of Object.keys(first)) if (o !== id) expect(end[o], o).toEqual(first[o]); expect(await D.ev((id) => JSON.stringify([window.__w.game.w.colour, window.__w.game.w.look?.[id] ?? null]), id)).toBe(look);
    await D.ev(() => window.__w.game.saveNow()); await again(D); const kept = await cars(); expect(Object.keys(kept)).toEqual(Object.keys(first)); expect(Math.hypot(kept[id][0] - end[id][0], kept[id][1] - end[id][1])).toBeLessThan(2);
    // not in the middle of a mission, and it says so
    await D.ev(() => { window.__w.game.safe(window.__w.game.trail.play('thaw')); }); await hands(D); await D.until(() => document.querySelector('.w-carb').hidden); expect(await call()).toEqual({ ok: false, why: 'mission' }); expect((await cars())[id]).toEqual(kept[id]); await D.ctx.close();
  }, 150000);

  it('two devices: one goes and the other is told, keeps their place, and neither waits; given up on one side it is gone there alone; and a car called is the same car on both', async () => {
    const [R, A] = await X.pair(); await X.world(R, A); const C = coop(X, R, A); await C.ask('coLens'); await C.ready(); await C.until((s) => s.part === 1); await C.step();
    // left from the game's own menu
    await R.ev(() => window.__w.game.menu.pause()); await R.p.click('[data-p="leave2"]'); await C.both((d) => d.until(() => !window.__w.game.duo.coop.on && !window.__w.game.duo.link.doc.scene, null, 15000)); expect((await C.book(R)).at.coLens.s.part).toBe(1); expect((await C.book(A)).at.coLens.s.part).toBe(1);
    const told = await A.ev(() => window.__w.game.w.mail.anji.find((m) => m.id.startsWith('stop-coLens'))); expect(told).toMatchObject({ new: true, go: 'coop:coLens' }); expect(told.t).toContain('طلع'); expect(await R.ev(() => window.__w.game.w.mail.ryan.some((m) => m.id.startsWith('stop-')))).toBe(false); await A.until(() => !document.querySelector('.w-phb em').hidden);
    // an invitation nobody answered in time is not in the way of a new one
    expect(await R.ev(async () => { const g = window.__w.game, L = g.duo.link, sent = [], act = g.duo.act; L.doc.plan = { k: 'story', id: 'coLens', place: 'garden', from: 'anji', at: 1, until: 2 }; g.duo.act = async (m) => { sent.push(m.do); return { ok: true }; }; await g.duo.coop.ask('coLens'); g.duo.act = act; L.doc.plan = null; return sent; })).toEqual(['plan']);
    // taken up again, and given up: asked first
    await C.ask('coLens'); expect((await C.state()).part).toBe(1); await C.ready(); await A.p.click('.w-co [data-ui="exit"]'); await A.p.click('.w-co [data-ui="giveup"]'); await A.p.click('.w-co [data-ui="no"]'); expect(await A.ev(() => window.__w.game.duo.coop.on)).toBe('coLens');
    await A.p.click('.w-co [data-ui="exit"]'); await A.p.click('.w-co [data-ui="giveup"]'); await A.p.click('.w-co [data-ui="gone"]'); await C.both((d) => d.until(() => !window.__w.game.duo.coop.on && !window.__w.game.duo.link.doc.scene, null, 15000)); expect((await C.book(A)).at.coLens).toBeUndefined(); expect((await C.book(R)).at.coLens.s.part).toBe(1); expect(await R.ev(() => window.__w.game.w.mail.ryan.at(-1).t)).toContain('ألغت');
    // a real letter: the telephone in the corner says so, and a press is the letter
    await back(A); await back(R); const read = () => A.ev(() => window.__w.game.duo.link.unread()); const n = await read(); await R.ev(() => window.__w.game.duo.link.write('سلام من الاختبار')); await A.until((n) => window.__w.game.duo.link.unread() > n && !document.querySelector('.w-phb em').hidden, n); await A.p.click('.w-phb'); await A.p.waitForSelector('.w-ph.is-duo'); await A.until(() => window.__w.game.duo.link.unread() === 0); expect(await A.p.textContent('.w-ph.is-duo')).toContain('سلام من الاختبار'); await back(A);
    // one's own car, for both to see
    /* a car that is called takes its seat for a moment in the room's book: on the other device nobody is to be seen jumping into it */ await A.ev(() => { const g = window.__w.game; window.jumped = false; g.each(() => { if (g.actors.ryan.car) window.jumped = true; }); }); /* the two words of it half a second apart, as on a real line; in one computer they come in the same moment, and neither a jump into it nor a car that goes back to its old place could be seen */ await R.ev(() => { const L = window.__w.game.duo.link, act = L.act; let held = false; /* only the first of two: whatever else speaks up in between is heard before it */ L.act = async (m) => { if (m.do === 'leave' && !held) { held = true; await new Promise((ok) => setTimeout(ok, 500)); held = false; } return act(m); }; }); const clean = async () => { await A.until(() => !window.__w.game.actors.ryan.car); await A.ev(() => { window.jumped = false; }); };
    let r = null; for (const [a, b] of [['market', [2, 6]], ['garden', [0, 30]], ['market', [2, 6]]]) { await R.ev(([a, b]) => { const g = window.__w.game, p = g.spot(a, ...b); g.put(g.who, ...p, 0); g.settle(...p); }, [a, b]); await later(R, 1.5); await clean(); r = await R.ev(() => window.__w.game.summon.call()); expect(r, JSON.stringify(r)).toMatchObject({ ok: true }); if (r.at) break; /* it stood here: they got in */ await R.ev(() => window.__w.game.leave('ryan', { quick: true })); await R.until(() => !window.__w.game.me.car && !window.__w.game.busy); }
    expect(r.at).toBeTruthy(); await A.until(([x, z]) => { const c = window.__w.game.cars.zefiro; return Math.hypot(c.d.x - x, c.d.z - z) < 2; }, r.at, 15000); await later(A, 1.5); expect(await A.ev(() => window.jumped), 'seen in the seat of a car that only came').toBe(false); const sat = () => A.ev(() => Object.values(window.__w.game.duo.link.doc.seats).flatMap((c) => Object.values(c)).filter(Boolean).length); expect(await sat()).toBe(0);
    // and called again from another place, once more the same one
    await R.ev(() => { const g = window.__w.game, c = g.cars.zefiro, l = [['market', 2, 6], ['garden', 0, 30], ['ryanHome', 0, 8], ['church', 0, 14]].filter(([k]) => g.SITES[k]).map(([k, x, z]) => g.spot(k, x, z)).sort((p, q) => Math.hypot(q[0] - c.d.x, q[1] - c.d.z) - Math.hypot(p[0] - c.d.x, p[1] - c.d.z)); window.spots = l; }); let two = null; for (let i = 0; i < 3 && !two?.at; i++) { await R.ev((i) => { const g = window.__w.game, p = window.spots[i]; if (!p) return; g.put(g.who, ...p, 0); g.settle(...p); }, i); await later(R, 1.5); await clean(); two = await R.ev(() => window.__w.game.summon.call()); if (two.in) { await R.ev(() => window.__w.game.leave('ryan', { quick: true })); await R.until(() => !window.__w.game.me.car && !window.__w.game.busy); } else if (!two.ok) expect(['street', 'room']).toContain(two.why); }
    expect(two.at, JSON.stringify(two)).toBeTruthy(); await A.until(([x, z]) => { const c = window.__w.game.cars.zefiro; return Math.hypot(c.d.x - x, c.d.z - z) < 2; }, two.at, 15000); await later(A, 1.5); expect(await A.ev(() => window.jumped)).toBe(false); expect(await sat()).toBe(0);
    /* and the same watch does see it when he really gets in */ await R.ev(() => window.__w.game.enter('ryan', 'zefiro', 'driver', { quick: true })); await A.until(() => window.jumped, null, 15000); await R.ev(() => window.__w.game.leave('ryan', { quick: true })); await R.until(() => !window.__w.game.me.car && !window.__w.game.busy); expect(await A.ev(() => Object.keys(window.__w.game.cars).length)).toBe(await R.ev(() => Object.keys(window.__w.game.cars).length));
  }, 180000);
  it('nothing went wrong on any of them', () => { expect(X.errors).toEqual([]); });
});
