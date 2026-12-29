/** The built site as visitors get it (strict CSP, relative paths): opens the winter from the title, plays a moment, leaves. node scripts/winter/dist-check.mjs <outDir> */
import { preview } from 'vite';
import { chromium, webkit } from 'playwright-core';
const out = process.argv[2];
const server = await preview({ logLevel: 'silent', preview: { port: 5460 + (process.pid % 100) } });
const url = server.resolvedUrls.local[0];
const RUNS = [
  { id: 'edge', kind: chromium, launch: { channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu'] }, ctx: { viewport: { width: 1280, height: 720 } } },
  { id: 'phone', kind: chromium, launch: { channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu'] }, ctx: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
  { id: 'upright', kind: chromium, launch: { channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu'] }, ctx: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
  { id: 'webkit', kind: webkit, launch: {}, ctx: { viewport: { width: 1000, height: 600 } } },
];
let bad = 0;
// one browser at a time: four 3D pages together starve each other on a laptop, and a page without frames answers no click
for (const R of RUNS.filter((r) => !process.env.ONLY || process.env.ONLY.split(',').includes(r.id))) {
  const b = await R.kind.launch({ headless: true, ...R.launch }), ctx = await b.newContext({ ...R.ctx, serviceWorkers: 'block' }), p = await ctx.newPage(), errs = [], got = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/interactive-widget/.test(m.text()) && errs.push(m.text().slice(0, 300)));
  p.on('response', (r) => got.push(r.url().split('/').pop()));
  const shot = (n) => p.screenshot({ path: `${out}/d-${R.id}-${n}.png` }), say = [];
  try {
    await p.goto(url); await p.waitForSelector('[data-act="winter"]'); await p.waitForTimeout(600); await shot('title');
    if (got.some((n) => /winter|ryan-|car-/.test(n) && n.endsWith('.js'))) throw new Error('the title screen already fetched the winter');
    const before = await p.evaluate(() => JSON.stringify(localStorage));
    const t0 = Date.now(); await p.click('[data-act="winter"]'); await p.waitForSelector('.w-menu', { timeout: 90000 }); say.push(`menu after ${((Date.now() - t0) / 1000).toFixed(1)} s`); await p.waitForTimeout(1200); await shot('menu');
    await p.click('[data-m="explore"]'); await p.click('[data-self="ryan"]'); await p.click('.w-first [data-x]'); /* a new device is asked whose it is and what it allows, once; nothing is allowed here */ await p.waitForTimeout(3500); await shot('free');
    const st = async () => p.evaluate(() => JSON.parse(localStorage.getItem('snooki-game:w1') || '{}').w?.at?.ryan);
    if (R.ctx.hasTouch) { const s = await p.$('.w-stick'); const r = s && (await s.boundingBox()); if (!r) throw new Error('no stick on a touch screen'); const cdp = await ctx.newCDPSession(p), x = r.x + r.width / 2, y = r.y + r.height / 2; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 45 }] }); await p.waitForTimeout(1500); await shot('touch'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else { await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); await p.keyboard.up('KeyW'); }
    await p.click('[data-w="pause"]'); await p.waitForTimeout(300); await shot('pause'); await p.click('[data-p="save"]'); await p.waitForTimeout(200); say.push(`at ${JSON.stringify(await st())}`);
    await p.click('[data-p="menu"]'); await p.waitForTimeout(900); await p.click('[data-m="exit"]'); await p.waitForSelector('[data-act="winter"]'); await p.waitForTimeout(300);
    const after = await p.evaluate(() => { const o = { ...localStorage }; for (const k of Object.keys(o)) if (/w1|winter/.test(k)) delete o[k]; return JSON.stringify(o); });
    if (after !== before) throw new Error(`the game's own storage changed: ${before.length} → ${after.length}`);
    if (await p.$('.w-canvas')) throw new Error('canvas left behind');
  } catch (e) { errs.push([e.message.split('\n')[0], /waiting for .*/.exec(e.message)?.[0]].filter(Boolean).join(' · ')); await shot('fail').catch(() => {}); }
  if (errs.length) bad++;
  console.log(`${errs.length ? 'FAIL' : 'ok  '} ${R.id}: ${say.join(', ')}${errs.length ? `\n     ${[...new Set(errs)].slice(0, 5).join('\n     ')}` : ''}`);
  await b.close();
}
await server.close(); process.exit(bad ? 1 : 0);
