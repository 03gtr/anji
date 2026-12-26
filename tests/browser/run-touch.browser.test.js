// @vitest-environment node
/**
 * The run button of the older stories, under real thumbs where the engine lets a test have them (lib-fingers.js): there and
 * free on every size, faster for as long as it is held, together with the walk, a jump and the button of a thing beside her.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { openEngines, skipped } from './lib-engines.js';
import { PHONES, centre, crowding, fingers } from './lib-fingers.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), engines = await openEngines(), WALK = 155, RUN = 245; // physics.js MOVE
let server, base;
beforeAll(async () => { server = await createServer({ root: ROOT, configFile: `${ROOT}vite.config.js`, mode: 'test', logLevel: 'silent', server: { port: 5350, strictPort: false, hmr: false } }); await server.listen(); base = server.resolvedUrls.local[0]; }, 60000);
afterAll(async () => { for (const e of Object.values(engines)) await e.browser?.close(); await server?.close(); }, 60000);

for (const [name, { browser, reason }] of Object.entries(engines)) describe.skipIf(!browser)(`running by thumb, ${name}${skipped(reason)}`, () => {
  const open = async (touch, w = 390, h = 844) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, ...(touch ? { isMobile: true } : {}) }), errors = []; await ctx.addInitScript(() => localStorage.setItem('snooki-game:settings', JSON.stringify({ tips: false })));
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(`${base}?scene=garden&flags=intro-done,map-open,met-snooki`); await p.waitForFunction(() => window.__game?.screen?.world?.mode === 'play', null, { timeout: 30000 }); await p.waitForTimeout(700); return { ctx, p, errors };
  };
  const vx = (p, v) => p.waitForFunction((v) => window.__game.screen.world.player.vx === v, v, { timeout: 12000, polling: 'raf' });

  it('is on every phone and tablet: big enough, on the glass, on nothing else', async () => {
    const { ctx, p, errors } = await open(true), wrong = [];
    for (const [w, h] of PHONES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300); const { wrong: bad, seen } = await crowding(p, '.explore, .screen', '.pad-btn, .hud button'); wrong.push(...bad.map((b) => `${w}×${h}: ${b}`)); expect(seen.some((s) => /ركض/.test(s)), `${w}×${h}: ${seen}`).toBe(true); }
    expect(wrong).toEqual([]); expect(errors).toEqual([]); await ctx.close();
  }, 60000);

  it('held with a direction she runs, let go she walks, a jump on the way works, and a cancelled touch leaves nothing held', async () => {
    const { ctx, p, errors } = await open(true), hand = await fingers(p), R = await centre(p, '.pad-btn[data-input="right"]'), F = await centre(p, '.pad-btn[data-input="run"]'), J = await centre(p, '.pad-btn[data-input="jump"]');
    await hand.down(1, ...R); await vx(p, WALK); await hand.down(2, ...F); await vx(p, RUN); await hand.up(2); await vx(p, WALK);
    await hand.down(2, ...F); await vx(p, RUN); await hand.down(3, ...J); await p.waitForFunction(() => !window.__game.screen.world.player.onGround, null, { polling: 'raf' }); await hand.up(3); await p.waitForFunction(() => window.__game.screen.world.player.onGround, null, { polling: 'raf' }); await vx(p, RUN);
    await hand.cancel(); await vx(p, 0); await hand.down(2, ...F); await p.waitForTimeout(300); expect(await p.evaluate(() => window.__game.screen.world.player.vx)).toBe(0); await hand.up(2); expect(await p.evaluate(() => document.querySelector('.pad-run').classList.contains('is-down'))).toBe(false);
    expect(errors).toEqual([]); await ctx.close();
  }, 90000);

  it('on a computer the keys do what they did', async () => {
    const { ctx, p, errors } = await open(false, 1280, 720); await p.keyboard.down('ArrowRight'); await vx(p, WALK); await p.waitForTimeout(400); expect(await p.evaluate(() => window.__game.screen.world.player.vx)).toBe(WALK); await p.keyboard.press('Space'); await p.waitForFunction(() => !window.__game.screen.world.player.onGround, null, { polling: 'raf' }); await p.keyboard.up('ArrowRight'); await vx(p, 0); expect(errors).toEqual([]); await ctx.close();
  }, 60000);
});
