/** Development only: plays the winter like a player and photographs it. node scripts/winter/play.mjs <script.mjs> <outDir> */
import { createServer } from 'vite';
import { chromium, webkit } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [script, out] = process.argv.slice(2);
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const up = await fetch('http://localhost:5391/dev/winter.html').then((r) => r.ok, () => false);
const server = up ? null : await createServer({ mode: 'test', logLevel: 'silent', server: { port: 5400 + (process.pid % 300), hmr: false, watch: null } });
await server?.listen();
const url = up ? 'http://localhost:5391/' : server.resolvedUrls.local[0];
const wk = process.env.BROWSER === 'webkit';
const browser = wk ? await webkit.launch() : await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const mod = await import(pathToFileURL(path.resolve(script)).href);
const run = async (name, fn, i) => {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: Boolean(process.env.TOUCH), isMobile: Boolean(process.env.TOUCH) && !wk });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors.push(`${name}: ${e.message}`); console.log('PAGE', name, e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); });
  const seen = new Set();
  page.on('console', (m) => { const k = m.text().slice(0, 90); if (seen.has(k)) return; seen.add(k); if (['error', 'warning'].includes(m.type()) && !/404|GPU stall|GL Driver/.test(m.text())) { errors.push(`${name}: ${m.text()}`); console.log('CONSOLE', name, m.text().slice(0, 700)); } });
  const p = {
    page, name, log: (...a) => console.log(`[${name}]`, ...a), url,
    open: async (q = '') => { await page.goto(`${url}dev/winter.html?${q}`); await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 }); },
    shot: (n) => page.screenshot({ path: `${out}/${n}.${process.env.JPG ? 'jpg' : 'png'}` }),
    wait: (ms) => page.waitForTimeout(ms),
    hold: async (keys, ms) => { for (const k of [keys].flat()) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of [keys].flat()) await page.keyboard.up(k); },
    g: (f, a) => page.evaluate(`(async()=>{const w=window.__w,g=w.game;const a=${JSON.stringify(a ?? null)};return await (${f})(g,a)})()`),
  };
  try { await fn(p); } catch (e) { errors.push(`${name}: ${e.message}`); console.log('FAIL', name, e.message.split('\n')[0]); await p.shot(`fail-${name}`).catch(() => {}); }
  await ctx.close(); void i;
};
const only = process.env.ONLY?.split(',');
const list = Object.entries(mod).filter(([n]) => !only || only.includes(n));
if (process.env.SERIAL) for (const [i, [n, f]] of list.entries()) await run(n, f, i); else await Promise.all(list.map(([n, f], i) => run(n, f, i)));
console.log(errors.length ? `${errors.length} problem(s)` : 'clean');
await browser.close(); await server?.close();
process.exit(errors.length ? 1 : 0);
