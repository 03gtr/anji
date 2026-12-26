// Performance numbers for the released 2D game's build in dist/ (Phase 0 baseline): node scripts/winter/baseline.mjs
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const server = await preview({ preview: { port: 4391, strictPort: false }, logLevel: 'silent' });
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'msedge', headless: true });
for (const [name, viewport, cpu] of [['desktop 1280x720', { width: 1280, height: 720 }, 1], ['phone 390x844, CPU 4x slower', { width: 390, height: 844 }, 4]]) {
  const ctx = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const t0 = Date.now();
  await page.goto(base);
  await page.waitForSelector('[data-act="archive"]');
  const title = Date.now() - t0;
  await page.click('[data-act="archive"]');
  await page.click('.archive [data-act="new"]');
  await page.waitForTimeout(2500);
  const fps = await page.evaluate(() => new Promise((done) => {
    const ts = [];
    const f = (t) => { ts.push(t); if (t - ts[0] < 4000) requestAnimationFrame(f); else done((ts.length - 1) / ((t - ts[0]) / 1000)); };
    requestAnimationFrame(f);
  }));
  const heap = await page.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576));
  const kb = await page.evaluate(() => Math.round(performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0) / 1024));
  console.log(`${name}: title ready ${title} ms, ${fps.toFixed(1)} fps after New Game, JS heap ${heap} MB, ${kb} KB fetched`);
  await ctx.close();
}
await browser.close();
await server.close();
