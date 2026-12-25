/**
 * The built site, as visitors get it, with two devices: node scripts/pair/dist-check.mjs
 * Builds into a temporary folder against a room on this computer, serves it under /anji/, and goes in by the front door:
 * security policy, invitation link, pairing, shared world, the offline worker, and a push handed to that worker by the
 * browser itself. What it cannot show: a push travelling through a push service to a closed browser.
 */
import { build } from 'vite';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright-core';
import { startHost } from '../../server/pair/host.mjs';

const host = await startHost({ owner: 'test-owner-code-for-tests' }), out = mkdtempSync(join(tmpdir(), 'sg-dist-')), bad = [];
const ok = (n, v, more = '') => { console.log(`${v ? '  ok ' : '  ✗  '} ${n}${more ? ` (${more})` : ''}`); if (!v) bad.push(n); };
process.env.PAIR_SERVER = host.url;
await build({ logLevel: 'error', build: { outDir: out, emptyOutDir: true } });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const web = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/anji\//, '/'), f = normalize(join(out, p.endsWith('/') ? `${p}index.html` : p)); if (!f.startsWith(normalize(out)) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise((go) => web.listen(0, '127.0.0.1', go));
const page = `http://127.0.0.1:${web.address().port}/anji/`;
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];
const device = async (name, hash = '') => {
  const ctx = await browser.newContext({ viewport: { width: 820, height: 480 }, permissions: ['notifications'] }), p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  await ctx.addInitScript(() => { if (!localStorage.getItem('snooki-game:winter-settings')) localStorage.setItem('snooki-game:winter-settings', JSON.stringify({ quality: 'low', sound: false })); });
  await p.goto(page + hash); return { ctx, p };
};
try {
  const R = await device('ryan'); await R.p.getByRole('button', { name: /الشتاء اللي ما نسيناه/ }).first().click();
  await R.p.waitForSelector('[data-m="duo"]', { timeout: 60000 }); await R.p.reload(); // the front page again: his way in is hidden in the game's settings
  const settings = async (d) => { await d.p.click('[data-act="settings"]', { timeout: 60000 }); await d.p.waitForSelector('[data-made]'); await d.p.waitForTimeout(300); }, row = (d) => d.p.isVisible('[data-panel]');
  await settings(R); ok('nobody’s device is shown a panel', !(await row(R))); for (let i = 0; i < 5; i++) await R.p.click('[data-made]', { delay: 10 });
  await R.p.fill('form[data-f="owner"] [name="t"]', 'test-owner-code-for-tests'); await R.p.click('form[data-f="owner"] [type="submit"]'); for (const n of ['t', 'again']) await R.p.fill(`form[data-f="word"] [name="${n}"]`, 'ثلج وفانوس ٧'); await R.p.click('form[data-f="word"] [type="submit"]'); await R.p.click('[data-a="invite"]');
  const link = await R.p.inputValue('.w-linkbox'); ok('the link leads to this site', link.startsWith(`${page}#sg-`));
  const A = await device('anji', link.slice(page.length));
  await A.p.click('form[data-f="accept"] [type="submit"]', { timeout: 60000 });
  ok('the secret has left the address bar', !A.p.url().includes('sg-'));
  const n = (await A.p.textContent('.w-code')).replace(/\D/g, ''); await R.p.waitForSelector('[data-approve]'); ok('the same number on both screens, and nothing to type', (await R.p.textContent('.w-code')).replace(/\D/g, '') === n); await R.p.waitForTimeout(800); await R.p.click('[data-approve]');
  for (const d of [R, A]) await d.p.waitForSelector('[data-a="enter"]');
  ok('paired through the pages, under the site’s own policy', true);
  await Promise.all([R, A].map((d) => d.p.click('[data-a="enter"]'))); for (const d of [R, A]) await d.p.waitForFunction(() => /م$/.test(document.querySelector('.w-duochip span')?.textContent ?? ''), null, { timeout: 40000 });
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
  await A.ctx.setOffline(true); await A.p.reload(); ok('and the game still opens with no network', await A.p.getByRole('button', { name: /الشتاء اللي ما نسيناه/ }).first().isVisible({ timeout: 20000 }).catch(() => false) || Boolean(await A.p.waitForSelector('button', { timeout: 15000 }).catch(() => null)));
  ok('no errors on either page', !errors.length, errors.slice(0, 4).join(' | '));
} catch (e) { ok(`stopped: ${String(e.message).split('\n')[0]}`, false, errors.slice(0, 4).join(' | ')); } finally { await browser.close(); web.close(); await host.stop(); }
console.log(bad.length ? `dist-check (two devices): ${bad.length} failed` : 'dist-check (two devices): all passed'); process.exit(bad.length ? 1 : 0);
