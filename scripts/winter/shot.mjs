/** Development only: photographs lab pages. node scripts/winter/shot.mjs out.png "m=ryan&cam=face" "m=ryan&cam=face&a=40" … (one row) */
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [out, ...views] = process.argv.slice(2);
const W = +(process.env.W || 420), H = +(process.env.H || 560);
const up = await fetch('http://localhost:5391/dev/winter-lab.html').then((r) => r.ok, () => false);
const server = up ? null : await createServer({ mode: 'test', logLevel: 'silent', server: { port: 5390, strictPort: false, hmr: false, watch: null } });
await server?.listen();
const base = up ? 'http://localhost:5391/' : server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu'] });
// all views at once, each in its own page; a page error ends its wait at once
let printed = 0;
const say = (t) => printed++ < 6 && console.log(t.slice(0, 1400));
const shots = await Promise.all(views.map(async (v) => {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const failed = new Promise((done) => {
    page.on('pageerror', (e) => (say(`PAGE ${e.message} ${e.stack?.split('\n')[1] ?? ''}`), done()));
    page.on('console', (m) => m.type() === 'info' && console.log(m.text())), page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && (say(m.text()), done()));
  });
  await page.goto(`${base}dev/winter-lab.html?${v}`);
  await Promise.race([page.waitForFunction(() => window.__ready, null, { timeout: 30000 }).catch(() => say(`timeout ${v}`)), failed]);
  return (await page.screenshot()).toString('base64');
}));
const page = await browser.newPage();
await page.setViewportSize({ width: W * views.length, height: H });
await page.setContent(`<style>body{margin:0;display:flex}</style>${shots.map((s) => `<img src="data:image/png;base64,${s}">`).join('')}`);
await page.waitForTimeout(150);
fs.writeFileSync(out, await page.screenshot());
await browser.close(); await server?.close();
