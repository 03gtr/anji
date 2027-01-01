// @vitest-environment node
/**
 * Whose hands are whose: on her device Anji is the one who is played, on his Ryan, in the story, in the village and together,
 * whoever came first; each has a side of every chapter that is theirs, seen by a camera that is theirs. And what is asked of a device the first time: who plays, notifications, the place; each by a press of
 * its own, a refusal kept as it was given, and never asked over again. The positions are simulated; no telephone is used here.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eventually, openPair, noPair } from './lib-pair.js';

const X = await openPair(5274);
beforeAll(async () => { if (X) await X.start(); }, 60000);
afterAll(async () => { await X?.stop(); }, 60000);
const WK = process.env.PAIR_BROWSER === 'webkit';
const hero = (d) => d.ev(() => { const g = window.__w.game; return { who: g.who, me: g.me.id, self: g.self, saved: g.w.who }; });
const scene = (d, id) => d.ev((id) => { const g = window.__w.game; g.stopStory(); g.menu.close(); g.story.from(id); }, id);
/** Presses through what is said until hands are free with something to do. */
const hands = (d, ms = 60000) => d.until(() => { const g = window.__w.game, q = (s) => g.hud.el.querySelector(s); const c = q('.w-card'); if (!c.hidden && c.classList.contains('is-on')) c.click(); const l = q('.w-talk:not([hidden]):not(.is-choice) .w-line:not([hidden])'); if (l) l.click(); return g.running && !g.busy && g.hud.goal; }, null, ms);
const moved = async (d) => { const at = () => d.ev(() => window.__w.game.pos(window.__w.game.who)), a = await at(); /* a second and a half of the game's own time: a picture that takes long, as when the other one appears, counts in it as one short step */ const t = await d.ev(() => window.__w.game.time); await d.p.keyboard.down('KeyW'); await d.until((t) => window.__w.game.time - t >= 1.5, t); await d.p.keyboard.up('KeyW'); const b = await at(); return Math.hypot(a[0] - b[0], a[1] - b[1]); };

describe.skipIf(!X)('each device plays its own person' + noPair(), () => {
  it('the dawn on her device is hers from the first picture: her garden, her lantern, her words, and Ryan nowhere', async () => {
    const A = await X.device('anji', { q: '&self=anji' }); await scene(A, 'dawn');
    await A.ev(() => { window.__ryan = 0; const g = window.__w.game; g.each(() => { const r = g.actors.ryan; if (r.space === g.space.name && r.root.visible && g.running && !document.querySelector('.w-fade.is-on')) window.__ryan++; /* the opening menu, where both stand, goes out behind the black */ }); });
    expect(await A.ev(() => window.__w.game.story.by('dawn').title)).toBe('ضو الحديقة');
    await hands(A); expect(await hero(A)).toEqual({ who: 'anji', me: 'anji', self: 'anji', saved: 'anji' });
    expect(await A.ev(() => window.__w.game.hud.goal.text)).toBe('اشعلي فانوس باب الحديقة'); expect(await A.ev(() => window.__w.game.me.root.visible)).toBe(true);
    // the way of walking is taught as it is needed, and the words go once she has walked
    await A.p.waitForSelector('.w-teach:not([hidden])'); const first = await A.p.textContent('.w-teach'); expect(first).toContain('حتى تمشين');
    expect(await moved(A)).toBeGreaterThan(0.7); await A.p.keyboard.down('KeyW'); await A.until((t) => { const e = document.querySelector('.w-teach'); return e.hidden || e.textContent !== t; }, first); await A.p.keyboard.up('KeyW');
    expect(await A.ev(() => { const g = window.__w.game, c = g.stage.camera.position; return Math.hypot(c.x - g.me.x, c.z - g.me.z); })).toBeLessThan(8); // the camera is hers
    expect(await A.ev(() => window.__ryan)).toBe(0); await A.ctx.close();
  }, 120000);
  it('the dawn on his device is his: the road, the breath, the stones, and Anji nowhere', async () => {
    const R = await X.device('ryan', { q: '&self=ryan' }); await scene(R, 'dawn'); await hands(R);
    expect(await hero(R)).toEqual({ who: 'ryan', me: 'ryan', self: 'ryan', saved: 'ryan' }); expect(await R.ev(() => window.__w.game.story.by('dawn').title)).toBe('قبل الفجر');
    expect(await R.ev(() => window.__w.game.hud.goal.text)).toBe('اصعد درب المطل، شگد ما تگدر'); expect(await R.ev(() => window.__w.game.actors.anji.space)).toBe('away'); expect(await moved(R)).toBeGreaterThan(0.7);
    await R.ctx.close();
  }, 120000);
  it('nobody’s story opens on a device nobody was named on: it asks who plays, and without an answer nothing begins', async () => {
    const D = await X.device('nobody'); expect(await D.ev(() => window.__w.game.self)).toBe(null);
    // the opening menu calls no chapter by one person's name, and says who it is as soon as the device is given to somebody
    const menu = () => D.ev(() => { const g = window.__w.game; return [document.querySelector('.w-iam')?.textContent ?? '', document.querySelector('.w-menu .w-mi small').textContent, document.querySelectorAll('.w-menu').length, g.who]; });
    await D.ev(() => { const g = window.__w.game; g.w.done = ['dawn', 'back', 'lanterns']; g.progress.started = true; g.menu.draw(); }); expect((await menu()).slice(0, 3)).toEqual(['', 'فصلك الجاي', 1]);
    await D.ev(() => window.__w.game.setSelf('anji')); expect(await menu()).toEqual(['إنتِ أنجي على هالجهاز', 'وين نعلّگهم؟', 1, 'anji']);
    await D.ev(() => { const g = window.__w.game; g.setSelf(null); g.w.done = []; });
    await D.ev(() => { const g = window.__w.game; g.menu.close(); g.safe(g.story.from('dawn')); }); await D.p.waitForSelector('[data-self="anji"]'); expect(await D.p.locator('[data-self]').count()).toBe(2);
    expect(await D.ev(() => [window.__w.game.running, window.__w.game.w.scene, window.__w.game.w.done.length])).toEqual([null, null, 0]);
    await D.p.click('[data-self="anji"]'); await D.p.locator('.w-firstgo [data-x]').click({ timeout: 4000 }).catch(() => {}); await D.until(() => window.__w.game.running === 'dawn'); expect(await hero(D)).toMatchObject({ who: 'anji', self: 'anji' }); await D.ctx.close();
  }, 90000);
  it('her telephone is seen in her hand, then it is the screen, in the middle of a chapter too, and nothing there calls anybody into the scene', async () => {
    for (const [w, h] of [[390, 760], [844, 390], [1100, 640]]) {
      const A = await X.device(`anji ${w}`, { w, h, q: '&self=anji' }); await A.ev(() => { const g = window.__w.game; g.w.done = ['dawn', 'back']; }); await scene(A, 'lanterns'); await hands(A); await A.p.waitForSelector('.w-phb:not([hidden])');
      // the page's own clock: what is on the screen at every frame from the press on
      await A.ev(() => { const g = window.__w.game; window.__seen = 0; const f = () => { const m = g.scene.children.find((o) => o.geometry?.parameters?.height === 0.15 && o.children.length === 1); if (m && !g.covered && g.cam.directed) { const p = m.position.clone().project(g.stage.camera); if (p.z < 1 && Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95) window.__seen++; } if (!g.covered) requestAnimationFrame(f); }; f(); });
      await A.p.click('.w-phb'); await A.until(() => window.__w.game.covered); expect(await A.ev(() => window.__seen), `${w}×${h}`).toBeGreaterThan(4);
      expect(await A.p.locator('.w-ph .is-goal[data-go="mission"]').isVisible()).toBe(true); expect(await A.p.locator('.w-ph [data-go="dreams"], .w-ph [data-call]').count()).toBe(0);
      await A.p.click('.w-ph .is-goal[data-go="mission"]'); await A.p.click('.w-ph [data-back]'); await A.p.click('.w-ph [data-x]');
      await A.until(() => { const g = window.__w.game; return !g.covered && !g.busy && !g.paused && !g.cam.directed && g.running === 'lanterns'; }); expect(await moved(A)).toBeGreaterThan(0.5); await A.ctx.close();
    }
  }, 180000);
  it('who plays is changed in the settings of the open village: done when the page is shut, or when they are out of the car', async () => {
    const D = await X.device('changes', { q: '&self=anji' }); const pick = async (id) => { await D.ev(() => window.__w.game.menu.settings()); await D.p.selectOption('[data-self1]', id); await D.p.locator('.w-sheet [data-x]').last().click(); };
    await D.ev(() => { const g = window.__w.game; g.w.done = ['dawn']; g.menu.close(); return g.free(); }); await D.until(() => window.__w.game.freeOn && !window.__w.game.busy); expect(await hero(D)).toMatchObject({ who: 'anji', self: 'anji' });
    await pick('ryan'); await D.until(() => window.__w.game.who === 'ryan' && !window.__w.game.busy); expect(await hero(D)).toEqual({ who: 'ryan', me: 'ryan', self: 'ryan', saved: 'ryan' }); expect(await moved(D)).toBeGreaterThan(0.5);
    await D.ev(async () => { const g = window.__w.game; await g.enter('ryan', 'zefiro', 'driver', { quick: true }); }); await D.until(() => window.__w.game.car && !window.__w.game.busy); await pick('anji'); await D.p.waitForTimeout(600); expect((await hero(D)).who).toBe('ryan');
    await D.ev(() => { window.__w.game.leave(); }); await D.until(() => window.__w.game.who === 'anji' && !window.__w.game.me.car && !window.__w.game.busy); expect(await moved(D)).toBeGreaterThan(0.5); await D.ctx.close();
  }, 120000);
  it('changed in the middle of an activity, or of a dream: the village opens for the new person, and the dream is dreamt to its end first', async () => {
    const D = await X.device('hands', { w: 900, h: 560 }); await D.ev(async () => { const g = window.__w.game; g.setSelf('ryan'); g.w.done = ['dawn']; g.menu.close(); await g.free({ from: 'menu' }); }); await D.until(() => window.__w.game.freeOn && !window.__w.game.busy);
    await D.ev(() => { const g = window.__w.game; window.played = g.play(() => g.until(() => false), 'trip'); }); await D.until(() => window.__w.game.running === 'trip'); await D.ev(() => window.__w.game.setSelf('anji'));
    await D.until(() => window.__w.game.freeOn && !window.__w.game.busy && !window.__w.game.running, null, 40000); await D.p.waitForTimeout(600); expect(await D.ev(() => { const g = window.__w.game; return [g.who, g.self, g.w.who]; })).toEqual(['anji', 'anji', 'anji']);
    await D.ev(() => { window.__w.game.dreams.play('road').catch(() => {}); }); await D.until(() => window.__w.game.space.name === 'dream' && !window.__w.game.busy, null, 40000); await D.ev(() => window.__w.game.setSelf('ryan')); await D.p.waitForTimeout(900);
    expect(await D.ev(() => { const g = window.__w.game; return [g.space.name, Boolean(g.dreams.on), g.who]; })).toEqual(['dream', true, 'anji']); await D.p.keyboard.press('Escape'); await D.p.click('[data-p="wake"]'); await D.until(() => window.__w.game.space.name === 'world' && window.__w.game.who === 'ryan' && window.__w.game.freeOn, null, 40000); await D.ctx.close();
  }, 180000);

  it('a chapter that is left while her call rings on his device rings no more', async () => {
    const R = await X.device('left', { q: '&self=ryan' }); await scene(R, 'calm'); await R.p.waitForSelector('.w-call.is-in', { timeout: 60000 });
    await R.ev(() => window.__w.game.stopStory()); expect(await R.p.locator('.w-call').count()).toBe(0);
    // twenty seconds of the game's own time: the next ring would have come after six
    expect(await R.ev(async () => { const g = window.__w.game; let rang = 0; for (let i = 0; i < 400; i++) { g.update(0.05); await Promise.resolve(); if (i % 20 === 0) await new Promise((r) => setTimeout(r)); if (g.hud.el.querySelector('.w-call')) rang++; } return rang; })).toBe(0); await R.ctx.close();
  }, 120000);
  it('a chapter that is left while a telephone rings, a paper is open or a car is still coming ends there: nothing of it goes on in the village, and nothing done since is undone', async () => {
    const R = await X.device('stops', { q: '&self=ryan' }); await R.ev(() => { const g = window.__w.game; g.w.done = ['dawn']; g.menu.close(); return g.free(); }); await R.until(() => window.__w.game.freeOn && !window.__w.game.busy);
    const kinds = {
      ring: [async (g) => { for (let n = 0; n < 3 && !(await g.rung('anji')); n++) await g.sleep(0.2); window.went = true; await g.until(() => false); }, '.w-call.is-in'],
      paper: [async (g) => { await window.papers.paper(g, { head: 'ورقة' }); window.went = true; await g.until(() => false); }, '.w-paper'],
      odd: [async (g) => { let ok = false; while (!ok) ok = await window.papers.oddLine(g, { head: 'دفتر', odd: 1, rows: [[{ t: '١' }], [{ t: '٢' }]], ask: '؟', nudges: ['لا'] }); window.went = true; await g.until(() => false); }, '[data-later]'],
      van: [async (g) => { await g.bringCar('van', { from: 'hers', colour: '#76817d' }); window.went = true; await g.until(() => false); }, ''],
    };
    await R.p.evaluate("import('/src/game/winter/ui/papers.js').then((m) => { window.papers = m; })"); // as text: the test runner rewrites an import of its own
    for (const [k, [play, seen]] of Object.entries(kinds)) {
      await R.ev(([src, seen]) => { window.went = false; window.over = null; const g = window.__w.game; g.run((0, eval)(`(${src})`), 'left').then((v) => { window.over = v; }); if (!seen) g.stopStory(); /* at once: a car that was here before may come in no time */ }, [play.toString(), seen]);
      if (seen) await R.p.waitForSelector(seen, { timeout: 20000 });
      await R.ev(() => { const g = window.__w.game; g.stopStory(); return g.free({ from: 'exit' }); }); await R.until(() => window.over !== null, null, 20000);
      expect(await R.ev(() => window.over), k).toBe(false); await R.p.waitForTimeout(900); expect(await R.ev(() => [window.went, document.querySelectorAll('.w-call, .w-sheet').length, window.__w.game.running]), k).toEqual([false, 0, null]);
    }
    expect(await moved(R)).toBeGreaterThan(0.5); await R.ctx.close();
  }, 120000);
  it('the book is one person’s: opened from the menu of a device nobody was named on, it asks whose', async () => {
    const D = await X.device('book'); await D.ev(() => { const g = window.__w.game; g.w.done = ['dawn', 'back']; g.menu.draw(); }); await D.p.click('[data-m="journal"]'); await D.p.waitForSelector('[data-self="anji"]'); expect(await D.p.locator('.w-sheet').count()).toBe(1);
    await D.p.click('[data-self="anji"]'); await D.until(() => document.querySelector('.w-sheet')?.textContent.includes('ضو الحديقة')); expect(await D.p.textContent('.w-sheet')).not.toContain('قبل الفجر'); await D.ctx.close();
  }, 60000);
  for (const self of ['anji', 'ryan']) it(`every chapter that is continued from the menu gives the camera back with the hands: ${self}`, async () => {
    // «calm» is not among them: she sits and rings him there, and the wide picture is the scene's own
    const all = ['dawn', 'back', 'lanterns', 'boot', 'market', 'dark', 'storm', 'count', 'jojo', 'weight', 'prints', 'here', 'feast', 'newyear', 'boxes', 'chain'], stuck = [];
    const D = await X.device('continues', { q: `&self=${self}` });
    await D.ev(() => { const g = window.__w.game, up = g.update.bind(g), q = (s) => g.hud.el.querySelector(s); g.update = (dt) => { for (let i = 0; i < 3; i++) up(dt); };
      setInterval(() => { const c = q('.w-card'); if (!c.hidden && c.classList.contains('is-on')) c.click(); (q('.w-talk.is-choice:not([hidden]) .w-opt') ?? q('.w-talk:not([hidden]):not(.is-choice) .w-line:not([hidden])') ?? g.hud.sheets.lastElementChild?.querySelector('[data-v],[data-done]'))?.click(); }, 120); });
    for (const id of all) {
      await D.ev(([id, done]) => { const g = window.__w.game; if (!g.inMenu) g.menu.open(); g.w.done = done; window.__free = 0; }, [id, all.slice(0, all.indexOf(id))]); await scene(D, id);
      // free for a while, not for the moment between two pictures
      await D.until((id) => { const g = window.__w.game; if (g.running !== id || g.busy || g.paused || !(g.hud.goal || g.car || [...g.things.keys()].some((k) => !/^car/.test(k)))) { window.__free = 0; return false; } window.__free ||= g.time; return g.time - window.__free > 4; }, id, 60000).catch((e) => { throw new Error(`${id}: ${e.message}`); });
      if (await D.ev(() => window.__w.game.cam.directed)) stuck.push(id); expect(await hero(D), id).toMatchObject({ who: self, me: self });
    }
    expect(stuck).toEqual([]); await D.ctx.close();
  }, 400000);
  it('changing who plays in the middle of a chapter begins it again on the right side, and touches nothing that was finished', async () => {
    const D = await X.device('mid', { q: '&self=ryan' }); await D.ev(() => { window.__w.game.w.done = ['dawn', 'back', 'lanterns']; }); await scene(D, 'boot'); await hands(D); const his = await D.ev(() => window.__w.game.hud.goal.text);
    await D.ev(() => window.__w.game.menu.settings()); await D.p.selectOption('[data-self1]', 'anji'); await D.p.locator('.w-sheet [data-x]').last().click();
    await D.until(() => window.__w.game.who === 'anji' && window.__w.game.running === 'boot'); await hands(D); expect(await hero(D)).toEqual({ who: 'anji', me: 'anji', self: 'anji', saved: 'anji' }); expect(await D.ev(() => window.__w.game.hud.goal.text)).not.toBe(his); expect(await D.ev(() => window.__w.game.w.done)).toEqual(['dawn', 'back', 'lanterns']); await D.ctx.close();
  }, 120000);
  it('two devices, whoever comes first: nobody is swapped, both can move, and both keep their own after a chapter begins', async () => {
    const [R, A] = await X.pair(); for (const [d, id] of [[R, 'ryan'], [A, 'anji']]) await d.until((id) => window.__w.game.self === id, id);
    await A.ev(() => window.__w.game.duo.enter()); await A.until(() => window.__w.game.duo.on && window.__w.game.freeOn); await R.ev(() => window.__w.game.duo.enter()); for (const d of [R, A]) await d.until(() => window.__w.game.duo.there() && window.__w.game.freeOn);
    const both = async () => { expect(await hero(R)).toMatchObject({ who: 'ryan', self: 'ryan' }); expect(await hero(A)).toMatchObject({ who: 'anji', self: 'anji' }); };
    await both(); const [m, n] = await Promise.all([moved(R), moved(A)]); expect(Math.min(m, n)).toBeGreaterThan(0.5); await both();
    // nothing in the pause page hands her Ryan, or him Anji
    for (const d of [R, A]) { await d.ev(() => window.__w.game.switchTo(window.__w.game.who === 'ryan' ? 'anji' : 'ryan')); await d.ev(() => window.__w.game.menu.pause()); expect(await d.p.locator('[data-p="who"]').count()).toBe(0); await d.p.click('[data-p="go"]'); } await both();
    await R.ev(() => window.__w.game.duo.leave()); await A.ev(() => window.__w.game.duo.leave()); for (const d of [R, A]) await d.until(() => !window.__w.game.duo.on);
    await Promise.all([scene(R, 'dawn'), scene(A, 'dawn')]); await Promise.all([hands(R), hands(A)]); await both(); expect((await Promise.all([moved(R), moved(A)])).every((x) => x > 0.5)).toBe(true);
    // a third device is still turned away
    const link = await X.link(R).catch(() => null); void link; expect(await R.ev(() => window.__w.game.duo.link.paired)).toBe(true); await R.ctx.close(); await A.ctx.close();
  }, 180000);
});

describe.skipIf(!X)('the first time on a device' + noPair(), () => {
  const begin = async (d) => { await d.ev(() => { window.__w.game.menu.start(); }); };
  const st = (d) => d.p.$$eval('.w-perm', (l) => Object.fromEntries(l.map((x) => [x.dataset.perm, x.dataset.st])));
  const kept = (d) => d.ev(() => window.__w.game.settings.get());
  it('who plays is asked once, then the two reasons; the browser is asked nothing before a press; a yes to the place keeps no place', async () => {
    const D = await X.device('new', { q: '&first=1', keep: true, geolocation: { latitude: 12.5, longitude: 13.5 }, permissions: ['geolocation'] });
    await D.ev(() => { window.__asked = 0; const f = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation); navigator.geolocation.getCurrentPosition = (...a) => { window.__asked++; return f(...a); }; });
    await begin(D); await D.p.click('[data-self="anji"]'); await D.p.waitForSelector('[data-perm="spot"]'); expect(await D.p.locator('.w-perm').count()).toBe(2); expect(await D.ev(() => window.__asked)).toBe(0);
    await D.p.click('[data-pa="spot"]'); await eventually(async () => (await st(D)).spot === 'on'); expect(await D.ev(() => window.__asked)).toBe(1);
    expect(await D.ev(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).not.toMatch(/12\.5|13\.5|latitude/);
    await D.p.click('.w-firstgo [data-x]'); await D.until(() => window.__w.game.running === 'dawn'); expect(await hero(D)).toMatchObject({ who: 'anji', self: 'anji' }); expect(await kept(D)).toMatchObject({ self: 'anji', asked: true, geo: 'on' });
    // the next visit: straight into the story, nothing asked
    await D.p.reload(); await D.p.waitForFunction(() => document.body.dataset.ready === '1'); await begin(D); await D.until(() => window.__w.game.running === 'dawn'); expect(await D.p.locator('.w-first').count()).toBe(0); expect(await hero(D)).toMatchObject({ who: 'anji' });
    await D.ctx.close();
  }, 120000);
  it('a refusal is respected and said, the story goes on, and it can be allowed later from the settings', async () => {
    const D = await X.device('refuses', { q: '&first=1&self=ryan', keep: true, geolocation: { latitude: 12.5, longitude: 13.5 } });
    // the browser says no, as a person's «block» does
    if (WK) await D.ev(() => { navigator.geolocation.getCurrentPosition = (ok, no) => (window.__yes ? ok({ coords: { latitude: 1, longitude: 1, accuracy: 9 } }) : no({ code: 1 })); });
    await D.ev(() => { window.__w.game.settings.set({ self: 'ryan' }); window.__w.game.setSelf('ryan'); }); await begin(D); await D.p.waitForSelector('[data-perm="spot"]'); expect(await D.p.locator('[data-self]').count()).toBe(0);
    if (await D.p.locator('[data-pa="spot"]').count()) await D.p.click('[data-pa="spot"]'); await eventually(async () => (await st(D)).spot === 'denied'); expect(await D.p.textContent('[data-perm="spot"] .w-perm-st')).toMatch(/مرفوض.*قفل العنوان/);
    await D.p.click('.w-firstgo [data-x]'); await D.until(() => window.__w.game.running === 'dawn'); expect((await kept(D)).geo).toBe('');
    // the person changes their mind in the browser, and comes back to the settings
    if (WK) await D.ev(() => { window.__yes = true; }); else await D.ctx.grantPermissions(['geolocation']);
    await D.ev(() => window.__w.game.menu.settings()); await D.p.waitForSelector('.w-perms-in [data-pa="spot"]'); await D.p.click('.w-perms-in [data-pa="spot"]'); await eventually(async () => (await st(D)).spot === 'on'); expect((await kept(D)).geo).toBe('on');
    await D.p.click('.w-perms-in [data-pa="spotoff"]'); await eventually(async () => (await st(D)).spot !== 'on'); expect((await kept(D)).geo).toBe('off');
    await D.ctx.close();
  }, 120000);
  it('a device that already has a game keeps every part of it', async () => {
    const D = await X.device('older', { q: '&first=1', keep: true });
    await D.ev(async () => { const g = window.__w.game; g.w.done = ['dawn', 'back', 'lanterns']; g.w.album = [...(g.w.album ?? [])]; g.w.clues = ['say-none']; g.w.places = ['garden', 'market']; g.saveNow(); });
    const was = await D.ev(() => { const { done, clues, places } = window.__w.game.w; return JSON.stringify({ done, clues, places }); });
    await D.p.reload(); await D.p.waitForFunction(() => document.body.dataset.ready === '1'); await begin(D); await D.p.click('[data-self="ryan"]'); await D.p.click('.w-firstgo [data-x]'); await D.until(() => window.__w.game.running === 'boot');
    const now = JSON.parse(await D.ev(() => { const { done, clues, places } = window.__w.game.w; return JSON.stringify({ done, clues, places }); })), old = JSON.parse(was); expect(now.done).toEqual(old.done); expect(now.clues).toEqual(old.clues); expect(now.places).toEqual(expect.arrayContaining(old.places)); await D.ctx.close();
  }, 90000);
  it('nothing was thrown', () => expect(X.errors).toEqual([]));
});
