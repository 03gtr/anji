// @vitest-environment node
/**
 * The present, from the news of it to the film on a phone, on two devices: hers and his, each on its own. What is in the box here is a page
 * and a film made for the test (tests/fixtures/present); the owner's own are played by scripts/winter/present-check.mjs.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { packStore } from '../../build/present-plugin.js';
import { noPair, openPair } from './lib-pair.js';

/** Playwright's WebKit is a private window: it forgets a store as soon as no page holds it, and plays no film out of memory. A real profile keeps it (measured, also over a restart). */
const WK = process.env.PAIR_BROWSER === 'webkit';
const X = await openPair(5311), PACK = `test-results/present-${process.pid}`;
let A, R, D, list; // D: the device that is looked at now
const inside = () => D.p.frames().find((f) => /present\.html(\?for=ryan)?$/.test(f.url()));
/** What the news says, by the clock of the device it is on. */
const news = (d) => d.ev(() => new Date().getHours()).then((h) => (h >= 4 && h < 12 ? list.words.dawn : list.words.news).replaceAll('\n', ''));
const at = () => inside()?.evaluate(() => document.getElementById('present')?.dataset.at).catch(() => null);
const until = async (want, ms = 20000) => { const seen = new Set(), end = Date.now() + ms; while (Date.now() < end) { const s = await at(); seen.add(s); if (s === want) return seen; await D.p.waitForTimeout(40); } throw new Error(`never ${want}, only ${[...seen]}; ${await inside()?.evaluate(() => { const v = document.querySelector('video'); return `${document.querySelector('.p-say').textContent} film ${v.currentTime}/${v.duration} ${v.error?.message ?? ''}`; })}`); };
/** From the touch to the film: the picture and his words come first, and take the time it takes to read them (18 s in Edge, 23 s in WebKit). Each has its own time to come. */
const rolls = async () => { for (const w of ['scene', 'words', 'film']) await until(w); };
const free = (d) => d.ev(async () => { const g = window.__w.game; g.menu.close(); await g.free({ from: 'menu' }); g.time2(12, 'clear'); });
const bench = async (d) => d.ev(() => { const g = window.__w.game, [x, z] = g.spot('garden', -5.4 + 0.77, 9.5); g.settle(x, z); g.put(g.who, x + 0.2, z + 0.2, 0); });
const prompt = (d) => d.ev(() => (document.querySelector('.w-prompt').hidden ? '' : document.querySelector('.w-prompt span').textContent));
const go = async () => { await free(A); await bench(A); await A.until(() => /الهدية/.test(document.querySelector('.w-prompt span').textContent) && !document.querySelector('.w-prompt').hidden); await A.p.click('.w-prompt'); await A.p.waitForSelector('.w-presentf', { timeout: 20000 }); };
const buttons = () => inside().evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden').map((b) => b.dataset.p ?? 'gift'));
/** One time through, from the touch to the two choices; what could be pressed on the way is counted. */
const through = async (touch) => {
  await inside().evaluate(() => { const v = document.querySelector('video'); window.S_ = { film: [], press: 0, muted: false }; clearInterval(window.i_); window.i_ = setInterval(() => { const s = document.getElementById('present').dataset.at; if (s === 'film' && !v.paused) { window.S_.film.push(v.currentTime); window.S_.muted ||= v.muted; } if (['open', 'scene', 'words', 'film'].includes(s)) window.S_.press += [...document.querySelectorAll('button')].filter((b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden' && !b.closest('.p-box')).length; }, 30); });
  await touch(); await until('scene'); await until('words'); const words = await inside().evaluate(() => document.querySelector('.p-lines').textContent); await until('film'); await until('end'); expect(words).toBe([...list.words.lines, list.words.love, list.words.from].join(''));
  const s = await inside().evaluate(() => { const v = document.querySelector('video'); return { ...window.S_, ended: v.ended, scene: document.getElementById('present').dataset.scene }; });
  if (WK && s.film.at(-1) === 0) s.film.pop(); // for one instant at the very end this engine's clock reads 0, before `ended`
  return s;
};

describe.skipIf(!X)('her present on the bench' + noPair(), () => {
  beforeAll(async () => {
    execFileSync(process.execPath, ['scripts/winter/present-pack.mjs', 'tests/fixtures/present/page.html', 'tests/fixtures/present/tone.mp4', 'tests/fixtures/present/words.json', PACK]); process.env.PRESENT_PACK = PACK; const store = packStore(PACK); ({ list } = store);
    await X.start(); X.host.give(store); [A, R] = await Promise.all([X.device('anji', { w: 390, h: 844, hasTouch: true, isMobile: true, keep: true, q: '&self=anji', acceptDownloads: true }), X.device('ryan', { w: 900, h: 560, keep: true, q: '&self=ryan' })]);
    D = A;
  }, 180000);
  afterAll(async () => { delete process.env.PRESENT_PACK; await X?.stop(); }, 60000);

  it('both are told, in the owner’s words, as they come in; both have a line for it in the menu and the box on the bench', async () => {
    for (const d of [A, R]) { await d.p.waitForSelector('.w-menu [data-m="gift"].is-new'); await d.until(() => window.__w.game.present.told === 1); }
    const box = await A.p.waitForSelector('.w-news'); expect(await box.textContent()).toBe(await news(A)); expect(await A.p.evaluate(() => { const r = document.querySelector('.w-news').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })).toBe(true);
    for (const [w, h] of [[844, 390], [390, 844]]) { await A.p.setViewportSize({ width: w, height: h }); await A.ev(() => window.__w.game.present.tell()); await A.p.waitForTimeout(900); expect(await A.p.evaluate(() => { const a = document.querySelector('.w-news').getBoundingClientRect(); return [a.left >= 0 && a.right <= innerWidth && a.top >= 0 && a.bottom <= innerHeight, [...document.querySelectorAll('.w-mi')].some((e) => { const b = e.getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; })]; }), `${w}x${h}`).toEqual([true, false]); } // whole, and over no line of the menu
    await free(R); await bench(R); await R.until(() => document.querySelector('.w-prompt span').textContent === 'افتح الهدية' && !document.querySelector('.w-prompt').hidden); expect(await R.ev(() => window.__w.game.present.told)).toBe(1); // not a second time in the village
  }, 60000);

  it('a touch on the news puts a mark on the garden that is there, with its way', async () => {
    await free(A); await A.ev(() => { const g = window.__w.game, [x, z] = g.SITES.church.gate; g.settle(x, z); g.put('anji', x, z, 0); g.present.tell(); }); await A.p.click('.w-news:not(.is-out)'); const goal = await A.ev(() => { const g = window.__w.game, a = g.way?.at; return [document.querySelector('.w-goal b').textContent, a?.[0] === g.SITES.garden.gate[0]]; }); expect(goal).toEqual([list.words.mark, true]);
  }, 60000);

  let back = 0;
  it('he opens the same one by himself, from the menu, with everything in it: seen again, and kept; what she has of it is as it was', async () => {
    D = R; try {
      const hers = await A.ev(() => sessionStorage.getItem('secret-garden:present')); await R.ev(() => window.__w.game.menu.open()); await R.p.click('.w-menu [data-m="gift"]'); await until('ready'); expect(await inside().evaluate(() => document.querySelector('.p-say').textContent)).toBe('المس الهدية وافتحها');
      const s = await through(() => inside().click('.p-gift', { force: true })); expect([s.scene, s.press, s.ended, s.muted, s.film[0] < 0.3]).toEqual(['done', 0, true, false, true]); expect(await inside().locator('.p-end .p-b:visible').allTextContents()).toEqual(['تحميل الفيديو على تلفونك', 'إعادة مشاهدة الهدية']);
      const [d] = await Promise.all([R.p.waitForEvent('download'), inside().click('[data-p="save"]')]); expect(createHash('sha256').update(readFileSync(await d.path())).digest('hex')).toBe(list.film.sha); expect((await through(() => inside().click('[data-p="replay"]'))).ended).toBe(true);
      await inside().click('[data-p="leave"]'); await R.until(() => !document.querySelector('.w-presentf') && window.__w.game.inMenu && !window.__w.game.covered && document.querySelector('.w-menu [data-m="gift"]')); expect(JSON.parse(await R.ev(() => sessionStorage.getItem('secret-garden:present:ryan')))).toMatchObject({ opened: 2, seen: 2, heard: 1 }); expect(await R.ev(() => sessionStorage.getItem('secret-garden:present'))).toBe(null);
      expect(await A.ev(() => sessionStorage.getItem('secret-garden:present'))).toBe(hers); expect(await A.ev(() => window.__w.game.present.there)).toBe(true);
      await free(R); await R.ev(() => window.__w.game.menu.pause()); await R.p.click('[data-p="gift"]'); await until('ready'); await inside().click('[data-p="leave"]'); await R.until(() => { const g = window.__w.game; return !document.querySelector('.w-presentf') && g.freeOn && !g.paused && !g.covered && !g.busy; }); // and from the village, wherever he is
    } finally { D = A; }
  }, 120000);
  it('the box opens at her touch: the page, then the film whole and aloud from its beginning, nothing to press; then two choices', async () => {
    await go(); await until('ready'); expect(await A.ev(() => [window.__w.game.sound.on, window.__w.game.covered])).toEqual([false, true]); // the game is silent and is not drawn
    back = await A.ev(() => history.length); const s = await through(() => inside().click('.p-gift', { force: true })); expect(s.scene).toBe('done'); expect(s.press).toBe(0); expect(s.ended).toBe(true); expect(s.muted).toBe(false);
    expect(s.film[0]).toBeLessThan(0.3); expect(s.film.at(-1), JSON.stringify(s)).toBeGreaterThan(2.3); expect(s.film.every((t, i) => !i || (t >= s.film[i - 1] && t - s.film[i - 1] < 0.7))).toBe(true);
    expect(await buttons()).toEqual(['save', 'replay', 'leave']); expect(await inside().locator('.p-end .p-b:visible').allTextContents()).toEqual(['تحميل الفيديو على تلفونج', 'إعادة مشاهدة الهدية']);
    for (const [w, h] of [[390, 844], [844, 390], [320, 568]]) { await A.p.setViewportSize({ width: w, height: h }); await A.p.waitForTimeout(150); expect(await inside().evaluate(() => { const v = document.querySelector('video').getBoundingClientRect(); return [document.documentElement.scrollHeight <= innerHeight, document.documentElement.scrollWidth <= innerWidth, v.width === innerWidth && v.height === innerHeight, [...document.querySelectorAll('.p-end .p-b:not([hidden])')].every((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && r.height >= 44; })]; }), `${w}x${h}`).toEqual([true, true, true, true]); }
    await A.p.setViewportSize({ width: 390, height: 844 });
  }, 90000);

  it('again and again, each time from the beginning', async () => {
    for (let i = 0; i < 3; i++) { const s = await through(() => inside().click('[data-p="replay"]')); expect([s.scene, s.press, s.ended, s.muted, s.film[0] < 0.3]).toEqual(['done', 0, true, false, true]); }
    expect(await A.ev(() => history.length)).toBe(back); // the phone's Back has nothing new to walk through
  }, 120000);

  it('what reaches her phone is the film itself, to the last byte, and only a beginning is spoken of', async () => {
    const [d] = await Promise.all([A.p.waitForEvent('download'), inside().click('[data-p="save"]')]); expect(createHash('sha256').update(readFileSync(await d.path())).digest('hex')).toBe(list.film.sha); expect(d.suggestedFilename()).toBe('anji.mp4');
    await inside().waitForSelector('[data-p="other"]:visible'); expect(await inside().textContent('.p-said')).toMatch(/^بدا التحميل/);
  }, 40000);

  it('a film that is stopped from outside goes on from where it was, and the choices still wait for its end', async () => {
    await inside().click('[data-p="replay"]'); await rolls(); await inside().evaluate(() => new Promise((r) => { const v = document.querySelector('video'); const t = setInterval(() => { if (v.currentTime > 0.8) { clearInterval(t); v.pause(); r(); } }, 20); }));
    await A.ev(() => document.dispatchEvent(new Event('visibilitychange'))); await A.p.waitForTimeout(120); expect(await A.ev(() => window.__w.game.sound.on)).toBe(false); expect(await at()).toBe('film'); await until('end'); expect(await inside().evaluate(() => document.querySelector('video').ended)).toBe(true);
  }, 60000);

  it('a film the phone has let go of is fetched again out of what is here, also in the middle; one that refuses her touch too leaves a way out', async () => {
    const lose = () => inside().evaluate(() => { const v = document.querySelector('video'); v.src = URL.createObjectURL(new Blob(['nothing'], { type: 'video/mp4' })); v.load(); });
    await lose(); await A.p.waitForTimeout(300); expect(await at()).toBe('end'); await inside().click('[data-p="replay"]'); await rolls(); await A.p.waitForTimeout(700); await lose(); await until('end', 30000); expect(await inside().evaluate(() => document.querySelector('video').ended)).toBe(true);
    await inside().click('[data-p="replay"]'); await until('scene'); await inside().evaluate(() => { document.querySelector('video').play = () => Promise.reject(new DOMException('no', 'NotAllowedError')); }); await until('words'); await until('wait'); expect(await buttons()).toEqual(['go']); await inside().click('[data-p="go"]'); await inside().waitForSelector('.p-x:visible'); expect(await buttons()).toEqual(['go', 'leave']);
    await inside().evaluate(() => { delete document.querySelector('video').play; }); await inside().click('[data-p="go"]'); await until('end');
  }, 90000);

  it('back in the garden the world goes on, the box is still there, and nothing of it is in her story', async () => {
    await inside().click('[data-p="leave"]'); await A.until(() => { const g = window.__w.game; return !document.querySelector('.w-presentf') && g.freeOn && !g.busy && !g.paused && !g.covered; }); await A.until(() => /مرة ثانية/.test(document.querySelector('.w-prompt span').textContent));
    await A.ev(() => window.__w.game.save()); const s = await A.ev(() => [JSON.parse(sessionStorage.getItem('secret-garden:present')), sessionStorage.getItem('snooki-game:w1')]); expect(s[0]).toMatchObject({ opened: 7, seen: 7, heard: 1 }); expect(s[1]).not.toMatch(/present|هدية سرّية/);
    const x = await A.ev(() => window.__w.game.me.z); await A.p.keyboard.down('KeyS'); await A.p.waitForTimeout(900); await A.p.keyboard.up('KeyS'); expect(Math.abs(await A.ev(() => window.__w.game.me.z) - x)).toBeGreaterThan(0.3);
  }, 60000);

  it('after the page was closed it is there, unannounced, and opens without the network', async () => {
    await A.p.reload(); await A.p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); const asked = []; A.p.on('request', (r) => /\/present\/film\//.test(r.url()) && asked.push(r.url()));
    await go(); await until('ready'); if (!WK) expect(asked).toEqual([]); expect(await A.p.$('.w-news')).toBe(null);
  }, 120000);

  it('the phone’s Back closes it, also in the middle, and the game is itself again', async () => {
    await inside().click('.p-gift', { force: true }); await rolls(); await A.ev(() => dispatchEvent(new PopStateEvent('popstate'))); await A.until(() => { const g = window.__w.game; return !document.querySelector('.w-presentf') && g.freeOn && !g.paused && !g.covered && !g.busy; });
  }, 60000);

  it('says so when it cannot come, and comes when it is asked again', async () => {
    await A.ev(() => caches.delete('secret-garden-present')); await A.ctx.route(/\/present\/film\//, (r) => r.fulfill({ status: 404 })); await go(); await inside().waitForSelector('[data-p="again"]:visible'); expect(await inside().textContent('.p-say')).toMatch(/مو موجودة هسه/); expect(await inside().isDisabled('.p-gift')).toBe(true);
    await A.ctx.unroute(/\/present\/film\//); await inside().click('[data-p="again"]'); await until('ready'); await inside().click('[data-p="leave"]'); await A.until(() => !document.querySelector('.w-presentf'));
  }, 60000);

  it('a browser that reads no film out of its memory plays the same one from the site; one that plays none says so before the box is opened', async () => {
    await A.ctx.addInitScript(() => { const make = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => (b?.type === 'video/mp4' ? make(new Blob(['no film'], { type: 'video/mp4' })) : make(b)); }); await go(); await until('ready'); expect(await inside().evaluate(() => document.querySelector('video').src)).toMatch(/present-files\/film\.mp4\?v=/);
    const s = await through(() => inside().click('.p-gift', { force: true })); expect([s.ended, s.muted, s.film[0] < 0.3]).toEqual([true, false, true]); await inside().click('[data-p="leave"]'); await A.until(() => !document.querySelector('.w-presentf'));
    // neither out of memory nor out of the store: the server plays it to her
    if (!WK) { await A.ctx.route(/present-files\/film/, (r) => r.fulfill({ status: 404 })); await go(); await until('ready'); expect(await inside().evaluate(() => document.querySelector('video').src)).toMatch(/\/present\/film\/[0-9a-f]{12}\/film\.mp4$/); await inside().click('[data-p="leave"]'); await A.until(() => !document.querySelector('.w-presentf')); await A.ctx.unroute(/present-files\/film/); }
    // the pieces are kept, so only the film element itself asks the site now
    if (WK) return void expect(X.errors.splice(0)).toEqual([]); // its private window kept nothing, so the page would ask the site as well, and the two askings cannot be told apart here
    await A.ctx.route(/present-files\/film|\/film\.mp4$/, (r) => r.fulfill({ status: 200, contentType: 'video/mp4', body: 'no film either' })); await go(); await inside().waitForSelector('[data-p="again"]:visible'); expect(await inside().textContent('.p-say')).toMatch(/ما اشتغل على هالمتصفح/); expect(await inside().isDisabled('.p-gift')).toBe(true);
    await inside().click('[data-p="leave"]'); await A.until(() => !document.querySelector('.w-presentf')); expect(X.errors.splice(0)).toEqual([]);
  }, 90000);
});
