// @vitest-environment node
/**
 * One address: she opens it and the winter's own story begins, or goes on where it was. The first half goes in by the front door
 * of the game itself, on a phone's size; the second looks inside the winter to see what it opened. Seasons told before the
 * winter wait in their own page and their saves are not touched.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { noPair, openPair } from './lib-pair.js';

const X = await openPair(5340), PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const OLD = JSON.stringify({ v: 3, createdAt: 1, rev: 7, flags: { 'intro-done': 1, 'met-snooki': 1, 'map-open': 1 }, collected: ['a', 'b'], journal: ['engraving'], seen: [], records: {}, inventory: {} });
let R, link, hash;
/** Her phone, at the game's own door. What it kept from before is there on the first opening only. */
const phone = async (kept = {}) => {
  const ctx = await X.browser.newContext(PHONE), errors = [];
  await ctx.addInitScript((kept) => { if (location.protocol === 'about:' || localStorage.getItem('here')) return; localStorage.setItem('here', '1'); localStorage.setItem('snooki-game:winter-device', JSON.stringify({ asked: true })); /* the first page has its own test: hero.browser.test.js */ localStorage.setItem('snooki-game:winter-settings', JSON.stringify({ quality: 'low', sound: false })); for (const [k, v] of Object.entries(kept)) localStorage.setItem(k, v); }, kept);
  const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); return { ctx, p, errors };
};
const winter = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('snooki-game:w1') || 'null')?.w ?? null);
const scene = (p, id) => p.waitForFunction((id) => JSON.parse(localStorage.getItem('snooki-game:w1') || 'null')?.w?.scene === id && document.querySelector('.w-canvas') && !document.querySelector('.w-menu') && !document.querySelector('.w-device'), id, { timeout: 60000 });
const kept = (p) => p.evaluate(() => localStorage.getItem('snooki-game:save'));
/** A winter that was played before, on the page that shows what is inside. */
const inside = async (w) => {
  const ctx = await X.browser.newContext(PHONE); await ctx.addInitScript((w) => { if (location.protocol !== 'about:' && !sessionStorage.getItem('snooki-game:w1')) sessionStorage.setItem('snooki-game:w1', JSON.stringify({ v: 1, rev: 2, w })); }, w);
  const d = await X.device('her', { ctx, keep: true, hash });
  // each of these is another new phone: when the room keeps a copy from the one before, it asks her about it first, and only then goes on by itself
  await d.until(() => window.__w.game.running || window.__w.game.duo.on || document.querySelector('[data-a="askcopynew"]'), null, 40000);
  if (await d.p.$('[data-a="askcopynew"]')) { await d.p.click('[data-a="askcopynew"]'); await d.p.click('[data-a="copynew"]'); }
  return d;
};

describe.skipIf(!X)('one link, and the winter begins' + noPair(), () => {
  beforeAll(async () => { await X.start(); R = await X.device('ryan'); await X.owner(R); link = await X.link(R); hash = link.slice(link.indexOf('#')); await R.ctx.close(); }, 120000); // his game is closed: she needs nobody
  afterAll(async () => { await X?.stop(); }, 60000);

  it('a new phone: the link alone opens the winter at its first scene; no page asks, no code, no second link; the older saves are as they were', async () => {
    const { ctx, p, errors } = await phone({ 'snooki-game:save': OLD }), said = [];
    await p.exposeFunction('told', (t) => said.push(t)); await p.addInitScript(() => { if (location.protocol !== 'about:') setInterval(() => { const d = document.querySelector('.w-device'); if (d) window.told(d.innerText); if (document.querySelector('.w-device input, .w-device form')) window.told('ASKED'); }, 60); });
    await p.goto(`${X.base}garden.html${hash}`); await scene(p, 'dawn'); expect(p.url()).not.toContain('sg-');
    const all = said.join(' ').replaceAll('ريان: بعيد عن الجهاز', ''); /* the line that says where he is asks her for nothing */ expect(all).not.toMatch(/ASKED|رمز|\d{6}|ربط|اقتران|جهاز|موافقة|كلمة المرور|ثاني/); expect((await winter(p)).done).toEqual([]); expect(await kept(p)).toBe(OLD); expect(Object.keys(X.host.kv.get('state').devices).sort()).toEqual(['anji', 'ryan']);
    // she closes it, and comes back by the public address: the first button is the winter, at the same scene
    await p.goto('about:blank'); await p.goto(X.base); await p.waitForSelector('[data-act="play"]'); expect((await p.textContent('[data-act="play"]')).trim()).toBe('كمّلي المغامرة'); expect(await p.textContent('.title-actions')).toContain('ضو الحديقة');
    await p.click('[data-act="play"]'); await scene(p, 'dawn'); expect(await kept(p)).toBe(OLD); expect(errors).toEqual([]); await ctx.close();
  }, 180000);

  it('a winter half told goes on by its own place, by the link and by the first button; finished chapters stay finished', async () => {
    const W = JSON.stringify({ v: 1, rev: 4, w: { done: ['dawn', 'back', 'lanterns'], scene: null } }), { ctx, p, errors } = await phone({ 'snooki-game:save': OLD, 'snooki-game:w1': W });
    // by the public address, before her link: it does not know whose phone this is. It says no name and no chapter, and asks before anybody is put in anybody's place
    await p.goto(X.base); await p.waitForSelector('[data-act="play"]'); expect(await p.textContent('.title-actions')).not.toContain('وين نعلّگهم؟'); await p.click('[data-act="play"]'); await p.waitForSelector('[data-self="anji"]', { timeout: 60000 }); expect((await winter(p)).scene).toBe(null); await p.goto('about:blank');
    // her link answers it for good: straight to her own place, and from then on by the first button too
    await p.goto(`${X.base}garden.html${hash}`); // when the room keeps a sealed copy from another phone of hers, it is offered over the menu, which by then says who she is; where it keeps none, her chapter begins at once
    const asked = await (await p.waitForFunction(() => (document.querySelector('[data-a="askcopynew"]') ? 'copy' : JSON.parse(localStorage.getItem('snooki-game:w1')).w.scene === 'boot' && 'begun'), null, { timeout: 60000 })).jsonValue();
    if (asked === 'copy') { await p.waitForFunction(() => document.querySelector('.w-menu .w-mi small')?.textContent.includes('وين نعلّگهم؟') && /إنتِ أنجي/.test(document.querySelector('.w-iam')?.textContent ?? '')); await p.click('[data-a="askcopynew"]'); await p.click('[data-a="copynew"]'); }
    await scene(p, 'boot');
    await p.goto('about:blank'); await p.goto(X.base); await p.waitForSelector('[data-act="play"]'); expect(await p.textContent('.title-actions')).toContain('وين نعلّگهم؟'); await p.click('[data-act="play"]'); await scene(p, 'boot'); expect((await winter(p)).done).toEqual(['dawn', 'back', 'lanterns']); expect(await kept(p)).toBe(OLD); expect(errors).toEqual([]); await ctx.close();
  }, 180000);

  it('the older stories are in their own page: open, in their order, and gone on with from their own save; the winter is not touched by it', async () => {
    const W = JSON.stringify({ v: 1, rev: 4, w: { done: ['dawn', 'back'], scene: null } }), { ctx, p, errors } = await phone({ 'snooki-game:save': OLD, 'snooki-game:w1': W });
    await p.goto(X.base); await p.click('[data-act="archive"]'); await p.waitForSelector('.archive'); expect(await p.$$eval('.shelf h3', (l) => l.map((x) => x.textContent))).toEqual(['سنوكي والصانع المفقود', 'الحديقة العميقة', 'ملف الدائرة المغلقة', 'أصداء الـV8']);
    await p.click('.archive [data-region="garden"]'); await p.waitForSelector('.map-node.is-open'); await p.keyboard.press('Escape'); await p.waitForSelector('.map-node', { state: 'detached' }); await p.click('.archive [data-act="continue"]'); await p.waitForSelector('.pad-btn[data-input="run"]', { timeout: 30000 });
    expect(await p.$('.winter')).toBe(null); const now = JSON.parse(await kept(p)); expect(now.collected).toEqual(['a', 'b']); expect(now.flags).toMatchObject({ 'intro-done': 1, 'met-snooki': 1 }); expect(await p.evaluate(() => localStorage.getItem('snooki-game:w1'))).toBe(W); expect(errors).toEqual([]); await ctx.close();
  }, 120000);

  it('the public address, and the garden’s page without its secret, are the public game: no garden of two, no seat taken', async () => {
    const { ctx, p } = await phone(), seat = JSON.stringify(X.host.kv.get('state').devices.anji);
    for (const at of ['', 'garden.html']) { await p.goto(X.base + at); await p.waitForSelector('[data-act="play"]'); await p.waitForTimeout(700); expect(await p.$('.winter')).toBe(null); expect((await p.textContent('[data-act="play"]')).trim()).toBe('بداية المغامرة'); }
    expect(JSON.stringify(X.host.kv.get('state').devices.anji)).toBe(seat); await ctx.close();
  }, 60000);

  it('once the story is told the link opens the garden of the two of them, and a half-played later chapter goes on first', async () => {
    const told = ['dawn', 'back', 'lanterns', 'boot', 'market', 'dark', 'storm', 'count', 'jojo', 'weight', 'prints', 'here', 'feast'];
    const A = await inside({ done: told, scene: null }); await A.until(() => window.__w.game.duo.on && window.__w.game.freeOn && !document.querySelector('.w-device'), null, 60000); expect(await A.ev(() => window.__w.game.w.done.length)).toBe(13); await A.ctx.close();
    const B = await inside({ done: told, scene: 'newyear' }); await B.until(() => window.__w.game.running && window.__w.game.w.scene === 'newyear' && !document.querySelector('.w-device'), null, 60000); expect(await B.ev(() => window.__w.game.duo.on)).toBe(false); await B.ctx.close();
  }, 180000);

  it('from the story her letters are one press away, and coming out of the shared garden leaves the chapter where it was', async () => {
    const A = await inside({ done: ['dawn', 'back'], scene: null }); await A.until(() => window.__w.game.running && window.__w.game.w.scene === 'lanterns' && !document.querySelector('.w-device'), null, 60000); await A.until(() => !window.__w.game.busy && !window.__w.game.paused);
    await A.ev(() => window.__w.game.controls.fire('pause')); await A.p.click('[data-p="duo"]'); await A.p.waitForSelector('.w-device'); expect(await A.p.textContent('.w-ph-title')).toMatch(/أنجي|ريان/); await A.until(() => window.__w.game.duo.link.state === 'on'); await A.p.click('[data-a="enter"]');
    await A.until(() => { const g = window.__w.game; return g.duo.on && g.freeOn && !g.running && !g.busy && !g.paused && !document.querySelector('.w-device'); }); await A.ev(() => window.__w.game.duo.leave()); await A.until(() => !window.__w.game.duo.on); expect(await A.ev(() => window.__w.game.w.done)).toEqual(['dawn', 'back']);
    await A.until(() => window.__w.game.inMenu); expect(await A.p.textContent('[data-m="continue"]')).toContain('ثلاثة فوانيس'); await A.p.click('[data-m="continue"]'); await A.until(() => window.__w.game.running && window.__w.game.w.scene === 'lanterns', null, 40000); expect(X.errors).toEqual([]); await A.ctx.close();
  }, 180000);
});
