// @vitest-environment node
/**
 * The 3D winter in a REAL browser: opened from the title, played with real keys, left again. Uses an installed Edge or
 * Chrome; where neither can be launched, or nothing but the processor draws (lib-gl.js), the suite is skipped and says why.
 * Kept on Light quality so that a modest graphics card can run it too.
 */
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { skipped } from './lib-engines.js';
import { GL_ARGS, noCard, saySkipped } from './lib-gl.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
let server;
let base;
let browser;
let why = '';
for (const channel of ['msedge', 'chrome']) {
  try {
    browser = await chromium.launch({ channel, headless: true, args: GL_ARGS });
    why = '';
    break;
  } catch (e) {
    why = `${channel}: ${String(e.message).split('\n')[0]}`;
  }
}
if (browser) {
  why = await noCard(browser);
  if (why) {
    await browser.close();
    browser = null;
  }
}
if (!browser) saySkipped('the winter in a browser', why);

beforeAll(async () => {
  if (!browser) return;
  server = await createServer({ root: ROOT, configFile: `${ROOT}vite.config.js`, mode: 'test', logLevel: 'silent', server: { port: 5260, strictPort: false, hmr: false } });
  await server.listen();
  base = server.resolvedUrls.local[0];
}, 60000);
afterAll(async () => {
  await browser?.close();
  await server?.close();
}, 60000);

const contexts = [];
afterEach(async () => {
  while (contexts.length) await contexts.pop().close().catch(() => {});
}, 60000);

/** `self`: whose device it is. The game opens for nobody until it knows. */
async function title({ w = 900, h = 520, touch = false, self = 'ryan' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  contexts.push(ctx);
  await ctx.addInitScript((self) => {
    if (localStorage.getItem('snooki-game:winter-settings')) return;
    localStorage.setItem('snooki-game:settings', JSON.stringify({ tips: false }));
    localStorage.setItem('snooki-game:winter-device', JSON.stringify({ asked: true, self })); /* the first page has its own test: hero.browser.test.js */
    localStorage.setItem('snooki-game:winter-settings', JSON.stringify({ quality: 'low', sound: false }));
  }, self);
  const page = await ctx.newPage();
  const errors = [];
  const asked = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => asked.push(r.url()));
  // on her device the game asks the pairing server one thing (docs/winter/PRESENT.md); a test never reaches the real one
  await ctx.route((u) => u.origin !== new URL(base).origin, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: 'null' }));
  await page.goto(base);
  await page.waitForSelector('[data-act="winter"]');
  return { page, errors, asked };
}
const enter = async (page) => {
  await page.click('[data-act="winter"]');
  await page.waitForSelector('.w-menu', { timeout: 60000 });
};
const save = async (page) => {
  await page.click('[data-w="pause"]');
  await page.click('[data-p="save"]');
  const at = await page.evaluate(() => JSON.parse(localStorage.getItem('snooki-game:w1')).w.at.ryan);
  await page.click('[data-p="go"]');
  return at;
};

describe.skipIf(!browser)(`the winter in a browser${skipped(why)}`, () => {
  it('is fetched only when its door is opened, plays, saves to its own place, and leaves nothing behind', async () => {
    const { page, errors, asked } = await title();
    expect(asked.some((u) => /game\/winter|three/.test(u))).toBe(false);
    const others = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => !/w1|winter/.test(k)).sort()));
    const before = await others();
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('[data-w="pause"]');
    await page.waitForTimeout(2500);
    const a = await save(page);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1600);
    await page.keyboard.up('KeyW');
    const b = await save(page);
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(0.7);
    await page.click('[data-w="pause"]');
    await page.click('[data-p="menu"]');
    await page.waitForSelector('[data-m="continue"]');
    await page.click('[data-m="exit"]');
    await page.waitForSelector('[data-act="winter"]');
    expect(await others()).toBe(before);
    expect(await page.$$('.w-canvas')).toHaveLength(0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyE');
    expect(errors).toEqual([]);
  }, 120000);

  it('the garage holds six cars; one is walked up to, opened, painted, chosen, and is still his after a reload', async () => {
    const { page, errors, asked } = await title();
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('[data-w="pause"]');
    await page.waitForTimeout(1500);
    await page.click('[data-w="pause"]');
    await page.click('[data-p="garage"]');
    const prompt = (t) => page.waitForFunction((x) => document.querySelector('.w-prompt:not([hidden])')?.textContent.includes(x), t, { timeout: 45000 });
    await page.waitForFunction(() => document.querySelector('.winter')?.textContent.includes('تقرّب من أي سيارة'), null, { timeout: 45000 });
    for (const id of ['zefiro', 'gtr', 'lambo', 'rav4', 'hilux', 'navara']) expect(asked.some((u) => u.includes(`car-${id}`)), id).toBe(true);
    await page.keyboard.down('KeyW');
    await page.keyboard.down('KeyD');
    await prompt('شوف');
    await page.keyboard.up('KeyW');
    await page.keyboard.up('KeyD');
    await page.keyboard.press('KeyE');
    await page.waitForSelector('.w-bay');
    expect(await page.$$('.w-bay [data-cmp] option')).toHaveLength(6);
    const panel = await (await page.$('.w-bay')).boundingBox();
    expect(panel.width).toBeGreaterThan(240);
    expect(panel.width).toBeLessThan(700);
    await page.click('[data-g="engine"]');
    expect(await page.getAttribute('[data-g="engine"]', 'aria-pressed')).toBe('true');
    const hex = await page.evaluate(() => [...document.querySelectorAll('.w-bay [data-c]')].at(-1).dataset.c);
    await page.click(`[data-c="${hex}"]`);
    await page.click('[data-g="mine"]');
    await page.click('[data-g="x"]');
    const kept = () => page.evaluate(() => {
      const { ride, colour } = JSON.parse(localStorage.getItem('snooki-game:w1')).w;
      return [ride, colour[ride]];
    });
    const mine = await kept();
    expect(mine[1]).toBe(hex);
    await page.reload();
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('[data-w="pause"]');
    await page.waitForTimeout(1500);
    await save(page);
    expect(await kept()).toEqual(mine);
    expect(errors).toEqual([]);
  }, 150000);

  it('her phone: letters answered, nothing asked of the browser unless she presses, a refusal kept, a dream left at will, a night slept', async () => {
    const { page, errors, asked } = await title({ self: 'anji' });
    await page.context().addInitScript(() => { window.asks = 0; class N { constructor(t) { (window.shown ??= []).push(t); } static permission = 'default'; static async requestPermission() { window.asks++; N.permission = 'denied'; return 'denied'; } } Object.defineProperty(window, 'Notification', { value: N, configurable: true }); });
    await page.reload();
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('[data-w="pause"]');
    await page.waitForTimeout(2000);
    await save(page);
    await page.click('[data-w="pause"]'); await page.click('[data-p="menu"]'); await page.waitForSelector('[data-m="exit"]'); await page.click('[data-m="exit"]');
    await page.waitForSelector('[data-act="winter"]');
    // a save of our own: she is the one played, worn out, late in the evening, with every dream already in her journal
    const day = await page.evaluate(() => { const f = JSON.parse(localStorage.getItem('snooki-game:w1')), w = f.w; w.who = 'anji'; w.hour = 21; w.needs = { food: 0.6, sleep: 0.15, energy: 0.2 }; w.dreams = ['lamps', 'road', 'garden', 'dogs', 'talk', 'echo', 'hope']; localStorage.setItem('snooki-game:w1', JSON.stringify(f)); return w.day; });
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('.w-phb:not([hidden])', { timeout: 30000 });
    await page.waitForFunction(() => !document.querySelector('.w-fade.is-on'));
    const phone = async (p) => { await page.click('.w-phb'); /* it opens on what waits; the page with everything is one or two steps back */ for (let i = 0; i < 3 && !(await page.$(`.w-ph [data-go="${p}"]`)); i++) await page.click('.w-ph [data-back]'); await page.click(`[data-go="${p}"]`); };
    expect(await page.evaluate(() => window.asks)).toBe(0);
    // an answer she picks, and what he was written to say; there is no field where the game would answer her own words
    await phone('chats'); await page.click('[data-chat="ryan"]');
    expect(await page.$('.w-ph input, .w-ph textarea')).toBe(null); expect(await page.textContent('.w-replies')).toContain('من الحچاية');
    const picked = (await page.textContent('[data-r="ok"]')).trim(); await page.click('[data-r="ok"]');
    await page.waitForFunction(() => document.querySelectorAll('.w-chat p.is-me').length === 1 && document.querySelector('.w-chat p:last-child:not(.is-me):not(.is-typing)'), null, { timeout: 15000 });
    await page.click('[data-back]'); await page.click('[data-back]');
    // the browser is asked once, by her own press, and never again after its no
    await page.click('[data-go="notes"]'); expect(await page.$('[data-alert="allow"]')).toBeTruthy(); expect(await page.evaluate(() => window.asks)).toBe(0);
    await page.click('[data-alert="allow"]'); await page.waitForFunction(() => window.asks === 1);
    await page.waitForFunction(() => !document.querySelector('[data-alert]')); await page.click('[data-back]'); await page.click('[data-go="setup"]');
    expect(await page.textContent('.w-ph-body')).toContain('المتصفح مانعها'); expect(await page.$('[data-alert]')).toBe(null);
    // back into a dream, and out of it from the pause menu
    await page.click('[data-back]'); await page.click('[data-go="dreams"]'); await page.click('[data-dream="garden"]');
    await page.waitForSelector('.w-ui.is-dream', { timeout: 20000 }); await page.waitForFunction(() => !document.querySelector('.w-fade.is-on')); await page.waitForTimeout(600);
    await page.click('[data-w="pause"]'); await page.click('[data-p="wake"]');
    await page.waitForFunction(() => !document.querySelector('.is-dream') && !document.querySelector('.w-fade.is-on'), null, { timeout: 20000 });
    // and a night at home
    await page.waitForSelector('.w-phb:not([hidden])'); await phone('me'); await page.click('[data-home]');
    await page.waitForFunction((d) => JSON.parse(localStorage.getItem('snooki-game:w1')).w.day === d + 1, day, { timeout: 60000 });
    const w = await page.evaluate(() => JSON.parse(localStorage.getItem('snooki-game:w1')).w);
    expect(w.needs.sleep).toBeGreaterThan(0.9); expect(w.dreams).toHaveLength(7); expect(w.done).toEqual([]);
    expect(w.phone.log.some((m) => m.me && m.t === picked)).toBe(true);
    expect(await page.evaluate(() => [window.asks, window.shown ?? null])).toEqual([1, null]);
    const out = asked.filter((u) => !u.startsWith(base) && !/^(data|blob):/.test(u)); expect([...new Set(out.map((u) => new URL(u).pathname + new URL(u).search))]).toEqual(['/present/list']); expect(out.length).toBeLessThanOrEqual(2); // once each time she came in, and nothing about her is in it
    expect(errors).toEqual([]);
  }, 180000);

  it('Back closes what is open, then pauses, and only leaves from the opening menu; pause can be reached during a talk', async () => {
    const { page, errors } = await title({ w: 390, h: 844, touch: true });
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('[data-w="pause"]');
    await page.waitForFunction(() => !document.querySelector('.w-fade.is-on'));
    await page.click('[data-w="pause"]');
    await page.waitForSelector('.w-pause');
    await page.goBack();
    await page.waitForFunction(() => !document.querySelector('.w-sheet'));
    expect(await page.$('.w-canvas')).toBeTruthy();
    await page.goBack();
    await page.waitForSelector('.w-pause');
    // a tip stands above the page it belongs to, not under it
    const z = await page.evaluate(() => ['.w-toasts', '.w-sheets'].map((q) => Number(getComputedStyle(document.querySelector(q)).zIndex) || 0));
    expect(z[0]).toBeGreaterThan(z[1]);
    await page.click('[data-p="menu"]');
    await page.waitForSelector('.w-menu');
    // stopped under its title card, a chapter does not go on behind the menu
    await page.click('[data-m="new"]');
    if (await page.$('[data-y]')) await page.click('[data-y]');
    await page.waitForSelector('.w-card.is-on', { timeout: 30000 });
    await page.click('[data-w="pause"]');
    await page.waitForSelector('.w-pause');
    await page.click('[data-p="menu"]');
    await page.waitForSelector('.w-menu');
    await page.waitForTimeout(4000);
    expect(await page.$('.w-talk:not([hidden])')).toBe(null);
    expect(await page.$('.w-card.is-on')).toBe(null);
    // the two apart, and a call: while the bars are on, the pause button is on the screen and works
    await page.click('[data-m="exit"]');
    await page.waitForSelector('[data-act="winter"]');
    await page.evaluate(() => { const f = JSON.parse(localStorage.getItem('snooki-game:w1')); f.w.apart = true; f.w.hour = 15; f.w.free = true; f.w.scene = null; localStorage.setItem('snooki-game:w1', JSON.stringify(f)); });
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('[data-w="pause"]');
    await page.waitForFunction(() => !document.querySelector('.w-fade.is-on'));
    await page.click('[data-w="pause"]');
    await page.click('[data-p="ring"]');
    await page.waitForSelector('.has-bars', { timeout: 60000 });
    const box = await (await page.$('[data-w="pause"]')).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
    expect(box.y).toBeGreaterThanOrEqual(0);
    await page.click('[data-w="pause"]');
    await page.waitForSelector('.w-pause');
    await page.click('[data-p="menu"]');
    await page.waitForSelector('.w-menu');
    await page.waitForTimeout(2500);
    expect(await page.$('.w-talk:not([hidden])')).toBe(null);
    await page.goBack();
    await page.waitForSelector('[data-act="winter"]');
    expect(await page.$('.w-canvas')).toBe(null);
    expect(errors).toEqual([]);
  }, 180000);

  it('Back while it is still loading goes home at once, and it opens again as if nothing had been', async () => {
    const { page, errors } = await title({ w: 390, h: 844, touch: true });
    let free; const held = new Promise((ok) => { free = ok; });
    await page.route(/\.glb(\?|$)/, async (r) => { await held; await r.continue().catch(() => {}); });
    const before = await page.evaluate(() => history.length);
    await page.click('[data-act="winter"]');
    await page.waitForFunction(() => document.querySelector('.w-canvas') && parseFloat(document.querySelector('.w-load u')?.style.width) >= 12);
    await page.goBack();
    await page.waitForSelector('[data-act="winter"]'); expect(await page.$('.winter')).toBe(null);
    free(); await page.waitForTimeout(1500); expect(await page.$('.winter')).toBe(null); expect(await page.evaluate(() => history.state?.winter ?? 0)).toBe(0);
    await enter(page); expect(await page.evaluate(() => history.length - 1)).toBeGreaterThanOrEqual(before);
    await page.goBack(); await page.waitForSelector('[data-act="winter"]');
    // reloaded inside it: the title opens, and Back has nothing of the winter left to go through
    await enter(page); expect(await page.evaluate(() => history.state.winter)).toBeGreaterThan(1); await page.reload(); await page.waitForSelector('[data-act="winter"]'); await page.waitForFunction(() => !history.state?.winter);
    await enter(page); await page.goBack(); await page.waitForSelector('[data-act="winter"]'); expect(errors).toEqual([]);
  }, 120000);

  it('in her phone Back goes picture → album → home, one page at a time, with nothing touched in between', async () => {
    const { page, errors } = await title({ w: 390, h: 844, touch: true, self: 'anji' });
    const px = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#ff00ff'; x.fillRect(0, 0, 32, 32); return c.toDataURL('image/jpeg'); });
    await page.evaluate((src) => localStorage.setItem('snooki-game:w1:album', JSON.stringify([{ src, id: null, t: 'لقطة', at: '' }])), px);
    const out = async () => { await enter(page); await page.click('[data-m="explore"]'); await page.waitForSelector('[data-w="pause"]'); await page.waitForFunction(() => !document.querySelector('.w-fade.is-on')); };
    await out(); await page.click('[data-w="pause"]'); await page.click('[data-p="menu"]'); await page.waitForSelector('.w-menu'); await page.click('[data-m="exit"]'); await page.waitForSelector('[data-act="winter"]');
    await page.evaluate(() => { const f = JSON.parse(localStorage.getItem('snooki-game:w1')); Object.assign(f.w, { apart: true, hour: 15, free: true, scene: null, who: 'anji' }); localStorage.setItem('snooki-game:w1', JSON.stringify(f)); });
    await out(); await page.waitForSelector('.w-phb:not([hidden])', { timeout: 15000 }); await page.evaluate(() => { for (const m of window.__w.game.w.phone.log) delete m.new; for (const m of window.__w.game.w.phone.notes) delete m.new; }).catch(() => {}); await page.click('.w-phb'); for (let i = 0; i < 3 && !(await page.$('.w-ph-body [data-go="album"]')); i++) await page.click('.w-ph [data-back]'); await page.click('.w-ph-body [data-go="album"]'); await page.click('.w-ph-body [data-shot]');
    // the entries were laid by touches, before: Chrome skips the ones a page adds by itself
    expect(await page.evaluate(() => history.state.winter)).toBeGreaterThanOrEqual(5);
    const seen = () => page.evaluate(() => [Boolean(document.querySelector('.w-ph')), document.querySelector('.w-ph-title')?.textContent ?? null, Boolean(document.querySelector('.w-ph-body [data-shotask]'))]);
    const album = (await seen())[1]; expect((await seen())[2]).toBe(true);
    await page.goBack(); expect(await seen()).toEqual([true, album, false]); await page.goBack(); expect((await seen())[1]).not.toBe(album); await page.goBack(); await page.waitForFunction(() => !document.querySelector('.w-ph'));
    expect(errors).toEqual([]);
  }, 120000);

  it('the family photograph stays on the wall and out of every picture that is taken; the real map speaks of the other player only where there can be one', async () => {
    const ctx = await browser.newContext({ viewport: { width: 900, height: 520 } }); contexts.push(ctx); const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
    const open = async (pair) => { await page.goto(`${base}dev/winter.html?tier=low&pair=${encodeURIComponent(pair)}`); await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); }; await open(''); // said outright, whatever pair.config.json holds: no shared world
    const r = await page.evaluate(async () => {
      const g = window.__w.game; g.w.done = ['dawn']; g.menu.close(); await g.free({ from: 'menu' }); const H = g.house, cam = g.stage.camera;
      const c = document.createElement('canvas'); c.width = 200; c.height = 140; const x = c.getContext('2d'); x.fillStyle = '#ff00ff'; x.fillRect(0, 0, 200, 140);
      await g.setKeepsake(await new Promise((ok) => c.toBlob(ok, 'image/png'))); while (!g.keepsakeImg()) await new Promise((q) => setTimeout(q, 20));
      H.open(); H.pictures();
      const look = () => { cam.position.set(H.X - 4.4, 2.02, H.Z + 2); cam.lookAt(H.X - 6, 2.02, H.Z + 2); cam.updateMatrixWorld(); };
      const pink = (im) => { const k = document.createElement('canvas'); k.width = 480; k.height = 270; const y = k.getContext('2d'); y.drawImage(im, 0, 0, 480, 270); const d = y.getImageData(0, 0, 480, 270).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 90 && d[i + 2] > 90 && d[i + 1] < d[i] * 0.55) n++; return n; };
      const onWall = () => { look(); g.stage.render(); return pink(g.stage.renderer.domElement); };
      const before = onWall(); g.photo(true); look(); document.querySelector('.w-shotui [data-s]').click(); const after = onWall(), i = new Image(); i.src = g.album().at(-1).src; await i.decode();
      return { before, after, taken: pink(i), photos: g.album().length };
    });
    expect(r.before).toBeGreaterThan(5000); expect(r.after).toBeGreaterThan(5000); expect(r.photos).toBe(1); expect(r.taken).toBe(0);
    await page.evaluate(() => { window.__w.game.photo(false); window.__w.game.realMap(); }); const words = await page.textContent('.w-real'); expect(words).toContain('موقعك يبقى على هذا الجهاز'); expect(words).not.toMatch(/اللاعب الآخر|other player/);
    // and with one: it says that being found shares nothing
    await open('wss://room.example/room'); await page.evaluate(() => window.__w.game.realMap()); expect(await page.textContent('.w-real')).toContain('لن تتم مشاركة موقعك مع اللاعب الآخر إلا إذا وافقت على ذلك بشكل مستقل'); expect(errors).toEqual([]);
  }, 120000);

  it('opens also when the graphics driver never says that its shaders are ready', async () => {
    const { page, errors } = await title();
    await page.evaluate(() => {
      const P = WebGL2RenderingContext.prototype, ask = P.getProgramParameter;
      P.getProgramParameter = function (program, name) { if (name !== 0x91b1) return ask.call(this, program, name); window.__asked = (window.__asked ?? 0) + 1; return false; }; // COMPLETION_STATUS_KHR
    });
    await enter(page);
    expect(await page.evaluate(() => window.__asked)).toBeGreaterThan(10);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('[data-w="pause"]');
    await page.waitForFunction(() => !document.querySelector('.w-load'));
    expect(errors).toEqual([]);
  }, 180000);

  it('drives with two thumbs on a narrow phone, and a save made at the wheel is where the car is', async () => {
    for (const [w, h] of [[390, 844], [360, 640], [844, 390]]) {
      const { page, errors } = await title({ w, h, touch: true });
      await enter(page);
      await page.click('[data-m="explore"]');
      await page.waitForSelector('[data-w="pause"]');
      await page.waitForTimeout(2000);
      await save(page);
      await page.click('[data-w="pause"]');
      await page.click('[data-p="menu"]');
      await page.waitForSelector('[data-m="exit"]');
      await page.click('[data-m="exit"]');
      await page.waitForSelector('[data-act="winter"]');
      // our own save: he stands by his car
      await page.evaluate(() => {
        const f = JSON.parse(localStorage.getItem('snooki-game:w1')), c = f.w.cars.zefiro;
        f.w.who = 'ryan';
        f.w.at.ryan = [c[0] + Math.cos(c[2]) * 2, c[1] - Math.sin(c[2]) * 2, c[2]];
        localStorage.setItem('snooki-game:w1', JSON.stringify(f));
      });
      await enter(page);
      await page.click('[data-m="explore"]');
      await page.waitForFunction(() => document.querySelector('.w-prompt:not([hidden])')?.textContent.includes('اركب') && !document.querySelector('.w-fade.is-on'), null, { timeout: 30000 });
      await page.tap('.w-walkpads [data-w="act"]');
      await page.waitForSelector('.is-driving', { timeout: 30000 });
      await page.waitForTimeout(800);
      const boxes = await page.evaluate(() => [...document.querySelectorAll('.w-stick, .w-carpads .w-pad, .w-speed, [data-w="pause"]')].filter((e) => e.offsetParent).map((e) => {
        const r = e.getBoundingClientRect();
        return { n: `${e.className} ${e.dataset.w ?? e.dataset.p ?? ''}`, x: r.left, y: r.top, r: r.right, b: r.bottom };
      }));
      expect(boxes.length).toBeGreaterThan(6);
      for (const a of boxes) {
        expect(a.x, a.n).toBeGreaterThanOrEqual(-1);
        expect(a.r, a.n).toBeLessThanOrEqual(w + 1);
        expect(a.b, a.n).toBeLessThanOrEqual(h + 1);
      }
      for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
        const over = Math.min(a.r, b.r) - Math.max(a.x, b.x) > 2 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 2;
        expect(over, `${w}x${h}: ${a.n} over ${b.n}`).toBe(false);
      }
      const gas = await (await page.$('.w-gas')).boundingBox();
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: gas.x + gas.width / 2, y: gas.y + gas.height / 2 }] });
      await page.waitForTimeout(2600);
      const fast = await page.textContent('.w-speed b');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      expect(fast).not.toBe('٠');
      await page.click('[data-w="pause"]');
      await page.click('[data-p="save"]');
      const [me, car] = await page.evaluate(() => {
        const f = JSON.parse(localStorage.getItem('snooki-game:w1')).w;
        return [f.at.ryan, f.cars.zefiro];
      });
      expect(Math.hypot(me[0] - car[0], me[1] - car[1])).toBeLessThan(2.5);
      expect(errors).toEqual([]);
    }
  }, 240000);

  it('a car wedged between walls stands on the street again after she has really tried, and drives on', async () => {
    const TRAP = [1552.72, -1452.99, -0.73]; // by the lookout: forwards and back it moved less than a metre
    const { page, errors } = await title();
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('[data-w="pause"]');
    await page.waitForTimeout(2000);
    await save(page);
    await page.click('[data-w="pause"]');
    await page.click('[data-p="menu"]');
    await page.waitForSelector('[data-m="exit"]');
    await page.click('[data-m="exit"]');
    await page.waitForSelector('[data-act="winter"]');
    await page.evaluate(([x, z, yaw]) => {
      const f = JSON.parse(localStorage.getItem('snooki-game:w1'));
      f.w.who = 'ryan';
      f.w.cars.zefiro = [x, z, yaw];
      f.w.at.ryan = [x + Math.cos(yaw) * 2, z - Math.sin(yaw) * 2, yaw];
      localStorage.setItem('snooki-game:w1', JSON.stringify(f));
    }, TRAP);
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForFunction(() => document.querySelector('.w-prompt:not([hidden])')?.textContent.includes('اركب') && !document.querySelector('.w-fade.is-on'), null, { timeout: 30000 });
    await page.keyboard.press('KeyE');
    await page.waitForSelector('.is-driving', { timeout: 30000 });
    await page.waitForTimeout(800);
    const back = () => page.evaluate(() => document.querySelector('.w-toasts')?.textContent.includes('السيارة رجعت للشارع') ?? false);
    const t0 = Date.now();
    let tries = 0;
    for (; tries < 30 && !(await back()); tries++) {
      const key = tries % 2 ? 'KeyS' : 'KeyW';
      await page.keyboard.down(key);
      await page.waitForFunction(() => document.querySelector('.w-toasts')?.textContent.includes('السيارة رجعت للشارع'), null, { timeout: 2200 }).catch(() => {});
      await page.keyboard.up(key);
    }
    expect(await back()).toBe(true);
    expect(Date.now() - t0).toBeGreaterThan(6000); // not at the first touch of a wall
    const car = async () => {
      await save(page);
      return page.evaluate(() => JSON.parse(localStorage.getItem('snooki-game:w1')).w.cars.zefiro);
    };
    const [x, z] = await car();
    const { roadEdge } = await import('../../src/game/winter/world/map.js');
    expect(Math.hypot(x - TRAP[0], z - TRAP[1])).toBeGreaterThan(3);
    expect(roadEdge(x, z)).toBeLessThan(0.5);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(2500);
    await page.keyboard.up('KeyW');
    const [x2, z2] = await car();
    expect(Math.hypot(x2 - x, z2 - z)).toBeGreaterThan(5);
    expect(errors).toEqual([]);
  }, 180000);

  it('a car stays where it was left: paused at the wheel, under the phone, and parked after a full stop on the brake (REGRESSION: it drove off backwards by itself)', async () => {
    const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
    contexts.push(ctx);
    // 30 frames a second, as on an ordinary phone
    await ctx.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      let last = 0;
      window.requestAnimationFrame = (f) => raf(function wait(t) { if (t !== last && t - last < 30) return raf(wait); last = t; f(t); });
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}dev/winter.html?tier=low`);
    await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
    const s = (await import('../../src/game/winter/world/map.js')).nearestStreet(-99, 3000); // the open road
    await page.evaluate(async ({ x, z, yaw }) => {
      const g = window.__w.game;
      g.w.done = ['dawn'];
      g.menu.close();
      await g.free({ from: 'menu' });
      g.setWho('anji'); // the telephone is hers, so she drives, and her own car
      const d = g.cars.hers.d;
      g.putCar('hers', x, z, yaw);
      g.settle(x, z);
      g.put('anji', d.x + Math.cos(d.yaw) * 1.7, d.z - Math.sin(d.yaw) * 1.7, d.yaw);
      await g.enter('anji', 'hers', 'driver', { quick: true });
    }, { x: s.x, z: s.z, yaw: Math.atan2(s.ux, s.uz) });
    const car = () => page.evaluate(() => { const d = window.__w.game.cars.hers.d; return { x: d.x, z: d.z, v: d.v, on: d.on }; });
    const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const drive = async () => {
      await page.keyboard.down('KeyW');
      await page.waitForFunction(() => window.__w.game.cars.hers.d.v > 5, null, { timeout: 20000 });
      await page.keyboard.up('KeyW');
    };
    // she stops on the brake and, like anybody, lets go a moment after it stands
    const halt = async () => {
      await page.keyboard.down('KeyS');
      await page.waitForFunction(() => window.__w.game.cars.hers.d.v < 0.05, null, { timeout: 15000, polling: 'raf' });
      await page.waitForTimeout(250);
      await page.keyboard.up('KeyS');
      await page.waitForFunction(() => Math.abs(window.__w.game.cars.hers.d.v) < 0.05, null, { timeout: 15000 });
    };
    const stays = async (what) => {
      await page.waitForFunction(() => Math.abs(window.__w.game.cars.hers.d.v) < 0.05, null, { timeout: 8000 }).catch(() => {}); // one that never stops is told by how far it goes
      const a = await car();
      await page.waitForTimeout(5000);
      const b = await car();
      expect(far(a, b), `${what}: ${JSON.stringify([a, b])}`).toBeLessThan(0.3);
    };
    await drive();
    await page.click('[data-w="pause"]');
    await page.waitForSelector('[data-p="save"]');
    await stays('the pause menu');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.__w.game.paused);
    await drive();
    await page.evaluate(() => window.__w.game.phone.open());
    expect(await page.evaluate(() => window.__w.game.paused), 'no telephone while the car moves').toBe(false);
    await halt();
    await page.evaluate(() => window.__w.game.phone.open());
    await page.waitForFunction(() => window.__w.game.paused);
    await stays('under the phone');
    await page.evaluate(() => window.__w.game.phone.close());
    await page.waitForFunction(() => !window.__w.game.paused);
    // and gets out with her own key while it still creeps back a little, which the game allows
    await drive();
    await halt();
    await page.keyboard.down('KeyS');
    await page.waitForFunction(() => window.__w.game.cars.hers.d.v < -0.3 && document.querySelector('.w-prompt:not([hidden])')?.textContent.includes('انزل'), null, { timeout: 15000, polling: 'raf' });
    await page.keyboard.press('KeyE');
    await page.keyboard.up('KeyS');
    await page.waitForFunction(() => !window.__w.game.car && !window.__w.game.busy, null, { timeout: 15000 });
    expect((await car()).on).toBe(false);
    await stays('parked');
    expect(errors).toEqual([]);
  }, 180000);

  it('goes on from its last good copy when its file was damaged', async () => {
    const { page, errors } = await title();
    await enter(page);
    await page.click('[data-m="explore"]');
    await page.waitForSelector('[data-w="pause"]');
    await page.waitForTimeout(2500);
    await save(page);
    await save(page);
    await page.click('[data-w="pause"]');
    await page.click('[data-p="menu"]');
    await page.waitForSelector('[data-m="exit"]');
    await page.click('[data-m="exit"]');
    await page.waitForSelector('[data-act="winter"]');
    await page.evaluate(() => localStorage.setItem('snooki-game:w1', '{"v":1,"w":{"do'));
    await enter(page);
    expect(await page.$('[data-m="continue"]')).toBeTruthy();
    expect(await page.evaluate(() => localStorage.getItem('snooki-game:w1:broken'))).toContain('{"do');
    expect(errors).toEqual([]);
  }, 120000);

  it('fits a phone both ways: every button inside the screen and big enough for a thumb', async () => {
    for (const [w, h] of [[390, 844], [844, 390]]) {
      const { page, errors } = await title({ w, h, touch: true });
      await enter(page);
      const boxes = (sel) => page.$$eval(sel, (l) => l.filter((e) => e.offsetParent).map((e) => {
        const r = e.getBoundingClientRect();
        return { t: e.textContent.trim().slice(0, 20) || e.className, x: r.left, r: r.right, w: r.width, h: r.height };
      }));
      const items = await boxes('.w-menu [data-m]');
      expect(items.length).toBeGreaterThan(4);
      for (const b of items) {
        expect(b.x, b.t).toBeGreaterThanOrEqual(0);
        expect(b.r, b.t).toBeLessThanOrEqual(w + 1);
        expect(b.h, b.t).toBeGreaterThanOrEqual(28);
      }
      await page.click('[data-m="explore"]');
      await page.waitForSelector('[data-w="pause"]');
      await page.waitForTimeout(2500);
      const hud = await boxes('[data-w]');
      expect(hud.length).toBeGreaterThan(0);
      for (const b of hud) {
        expect(b.x, b.t).toBeGreaterThanOrEqual(-1);
        expect(b.r, b.t).toBeLessThanOrEqual(w + 1);
        expect(Math.min(b.w, b.h), b.t).toBeGreaterThanOrEqual(38);
      }
      expect(errors).toEqual([]);
    }
  }, 180000);
});
