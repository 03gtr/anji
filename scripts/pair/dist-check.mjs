/**
 * The built site, as visitors get it, with two devices: node scripts/pair/dist-check.mjs
 * Builds into a temporary folder against a room on this computer, serves it under /anji/, and goes in by the front door:
 * security policy, the one link (Ryan away, a week later, twice, on two phones), the garden, the offline worker, and a push handed to that worker by the
 * browser itself. What it cannot show: a push travelling through a push service to a closed browser.
 */
import { build } from 'vite';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
import { startHost } from '../../server/pair/host.mjs';

let ahead = 0; const DAY = 864e5, host = await startHost({ owner: 'test-owner-code-for-tests', now: () => Date.now() + ahead }), out = mkdtempSync(join(tmpdir(), 'sg-dist-')), bad = [];
const ok = (n, v, more = '') => { console.log(`${v ? '  ok ' : '  ✗  '} ${n}${more ? ` (${more})` : ''}`); if (!v) bad.push(n); };
process.env.PAIR_SERVER = host.url;
await build({ logLevel: 'error', build: { outDir: out, emptyOutDir: true } });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const web = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/anji\//, '/'), f = normalize(join(out, p.endsWith('/') ? `${p}index.html` : p)); if (!f.startsWith(normalize(out)) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise((go) => web.listen(0, '127.0.0.1', go));
const page = `http://127.0.0.1:${web.address().port}/anji/`;
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];
const device = async (name, at = page) => {
  const ctx = await browser.newContext({ viewport: { width: 820, height: 480 }, permissions: ['notifications'] }), p = await ctx.newPage();
  p.on('response', (r) => { if (r.status() === 404) errors.push(`${name}: 404 ${new URL(r.url()).pathname}`); }); p.on('crash', () => errors.push(`${name}: crashed`)); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  await ctx.addInitScript(() => { if (location.protocol === 'about:') return; if (!localStorage.getItem('snooki-game:winter-settings')) localStorage.setItem('snooki-game:winter-settings', JSON.stringify({ quality: 'low', sound: false })); });
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.copied = t; } } }); }); // not the clipboard of this computer
  await p.goto(at); return { ctx, p };
};
try {
  const R = await device('ryan'); await R.p.click('[data-act="winter"]', { timeout: 60000 });
  await R.p.waitForSelector('[data-m="duo"]', { timeout: 60000 }); await R.p.reload(); // the front page again: his way in is hidden in the game's settings
  const settings = async (d) => { await d.p.click('[data-act="settings"]', { timeout: 60000 }); await d.p.waitForSelector('[data-made]'); await d.p.waitForTimeout(300); }, row = (d) => d.p.isVisible('[data-panel]');
  await settings(R); ok('nobody’s device is shown a panel', !(await row(R))); for (let i = 0; i < 5; i++) await R.p.click('[data-made]', { delay: 10 });
  await R.p.fill('form[data-f="owner"] [name="t"]', 'test-owner-code-for-tests'); await R.p.click('form[data-f="owner"] [type="submit"]'); for (const n of ['t', 'again']) await R.p.fill(`form[data-f="word"] [name="${n}"]`, 'ثلج وفانوس ٧'); await R.p.click('form[data-f="word"] [type="submit"]'); const copy = async () => { await R.p.click('[data-a="copy"]:not([disabled])'); await R.p.waitForFunction(() => window.copied); return R.p.evaluate(() => window.copied); };
  const link = await copy(); ok('one press copies one link, to the garden’s own page', link.startsWith(`${page}garden.html#sg-`) && !(await R.p.$('.w-linkbox')));
  // he closes his game, and a week goes by before she opens it
  await R.p.goto('about:blank'); ahead += 8 * DAY;
  const SAVE = JSON.stringify({ v: 3, createdAt: 1, rev: 7, flags: { mine: 1 }, collected: ['a', 'b'], journal: [], seen: [], records: {}, inventory: {} }), seed = (d) => d.ctx.addInitScript((s) => { if (location.protocol !== 'about:' && !localStorage.getItem('snooki-game:save')) localStorage.setItem('snooki-game:save', s); }, SAVE), saved = async (d) => { const s = JSON.parse(await d.p.evaluate(() => localStorage.getItem('snooki-game:save'))); return s.flags.mine === 1 && s.collected.join() === 'a,b'; };
  /** In the winter's story: its first scene. The only page before it is the one about the notes and the place, once on a device. */
  const inside = async (d, asks = false) => { if (asks) ok('this device is asked once what it may do', await d.p.click('.w-first [data-x]', { timeout: 60000 }).then(() => true, () => false)); return d.p.waitForFunction(() => JSON.parse(localStorage.getItem('snooki-game:w1') || 'null')?.w?.scene === 'dawn' && document.querySelector('.w-canvas') && !document.querySelector('.w-menu') && !document.querySelector('.w-device'), null, { timeout: 60000 }).then(() => true, () => false); };
  const her = async (name) => { const d = await device(name, 'about:blank'); await seed(d); await d.p.goto(link); return d; };
  const A = await her('anji'); ok('she opens it, a week later and with his game closed: her winter begins, after the one page that asks what this device may do', await inside(A, true));
  ok('the secret has left the address bar', !A.p.url().includes('sg-')); ok('the game she had on the phone is as it was', await saved(A));
  await A.p.goto('about:blank'); await A.p.goto(link); ok('the same link again on the same phone: the garden', await inside(A));
  const B = await her('anji, another phone'); ok('and on another phone of hers, which found the sealed copy and asks about it first', await B.p.waitForSelector('[data-a="askcopynew"]', { timeout: 60000 }).then(() => true, () => false)); await B.p.click('[data-a="askcopynew"]'); await B.p.click('[data-a="copynew"]'); ok('and then begins there too', await inside(B, true)); await B.ctx.close(); await A.p.goto('about:blank'); await A.p.goto(link); ok('and back on the first', await inside(A));
  const V = await device('a visitor', `${page}garden.html`); await V.p.waitForSelector('[data-act="settings"]', { timeout: 60000 }); await V.p.waitForTimeout(1500); ok('the address without the secret is the public game and opens nothing', !(await V.p.$('.winter')) && !(await V.p.evaluate(async () => (await indexedDB.databases()).some((x) => x.name === 'snooki-game-duo')))); await V.ctx.close();
  // he is back
  await R.p.goto(page); await settings(R); await R.p.click('[data-panel]'); await R.p.fill('form[data-f="enter"] [name="t"]', 'ثلج وفانوس ٧', { timeout: 60000 }); await R.p.click('form[data-f="enter"] [type="submit"]'); ok('his panel has the same link, not a second one', (await copy()) === link);
  ok('and says that she came in', /دخلت الحديقة/.test(await R.p.textContent('.w-ph-body'))); await R.p.click('.w-ph-head [data-back]'); await R.p.click('[data-a="enter"]'); await A.p.click('[data-w="pause"]'); await A.p.click('[data-p="duo"]'); await A.p.click('[data-a="enter"]'); for (const d of [R, A]) await d.p.waitForFunction(() => /م$/.test(document.querySelector('.w-duochip span')?.textContent ?? ''), null, { timeout: 40000 });
  ok('both see how far the other one is', true, await A.p.textContent('.w-duochip span'));
  // nothing but the room may be reached
  ok('the policy names the room and nothing else', (await A.p.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content')).includes(`connect-src ${new URL(host.url).origin};`));
  ok('any other address is refused', await A.p.evaluate(() => new Promise((r) => { let w; try { w = new WebSocket('ws://127.0.0.1:9/'); } catch { return r(true); } addEventListener('securitypolicyviolation', () => r(true)); setTimeout(() => r(false), 3000); void w; })));
  errors.splice(0, errors.length, ...errors.filter((e) => !e.includes('127.0.0.1:9')));
  const cdp = await A.ctx.newCDPSession(A.p); let reg = null; cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => { reg = e.registrations.find((x) => x.scopeURL.includes('/anji/')) ?? reg; }); await cdp.send('ServiceWorker.enable');
  await A.p.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated', null, { timeout: 60000 }); await A.p.waitForTimeout(300);
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: new URL(page).origin, registrationId: reg.registrationId, data: '{"k":"letter"}' }); await A.p.waitForTimeout(800);
  const shown = await A.p.evaluate(async () => (await (await navigator.serviceWorker.getRegistration()).getNotifications()).map((x) => [x.title, x.body]));
  ok('the worker shows a knock, and nothing private in it', shown.length === 1 && shown[0][1] === 'عندك رسالة.', JSON.stringify(shown));
  await R.p.evaluate(() => document.querySelector('.w-duochip').click()); await R.p.click('.w-ph-body [data-go="privacy"]'); await R.p.click('.w-ph-body [data-go="pair"]'); await R.p.click('[data-a="asklock"]'); await R.p.click('[data-a="lock"]'); await A.p.waitForSelector('.is-bad:not(:empty)', { timeout: 20000 });
  const C = await device('whoever had the link', link); await C.p.waitForSelector('.is-bad:not(:empty)', { timeout: 60000 }); ok('stopped by him, the link opens nothing more, on her phone or any other', !(await C.p.$('.w-duochip:not([hidden])')) || !/مو هنا|م$/.test(await C.p.textContent('.w-duochip span'))); await C.ctx.close(); ok('and the game she had is still as it was', await saved(A));
  ok('the garden’s page works offline too', readFileSync(join(out, 'sw.js'), 'utf8').includes('garden.html'));
  await A.ctx.setOffline(true); await A.p.reload(); ok('and the game still opens with no network', Boolean(await A.p.waitForSelector('[data-act="play"]', { timeout: 20000 }).catch(() => null)));
  // this room has nothing laid in it that waits for the two (server/pair/present.mjs), and says so with one 404 to each asking: those, and no other
  for (let i; (i = errors.findIndex((e) => e.endsWith(': 404 /present/list'))) >= 0;) { const who = errors.splice(i, 1)[0].split(':')[0], k = errors.findIndex((e) => e.startsWith(`${who}: Failed to load resource`) && e.includes('404')); if (k >= 0) errors.splice(k, 1); }
  ok('no errors on either page', !errors.length, errors.slice(0, 4).join(' | '));
} catch (e) { ok(`stopped: ${String(e.message).split('\n')[0]}`, false, errors.slice(0, 4).join(' | ')); } finally { await browser.close(); web.close(); await host.stop(); }
console.log(bad.length ? `dist-check (two devices): ${bad.length} failed` : 'dist-check (two devices): all passed'); process.exit(bad.length ? 1 : 0);
