/**
 * The present in the built site, as a host serves it: strict policy, relative paths, the offline worker. She opens it, then
 * the network is taken away, the page is opened anew, and she opens it again. It builds the public game against a pairing
 * server on this computer, which holds the owner's files (private/present/); the device is not paired with anybody.
 *   node scripts/winter/present-dist.mjs [edge|webkit] [shots folder]
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { chromium, webkit } from 'playwright-core';
import { packStore } from '../../build/present-plugin.js';
import { startHost } from '../../server/pair/host.mjs';
import { SITES } from '../../src/game/winter/world/places.js';
import { local } from '../../src/game/winter/world/buildings.js';

const [engine = 'edge', shots = null] = process.argv.slice(2), dir = `test-results/dist-present-${engine}`, room = await startHost({ present: packStore('private/present') });
process.env.PAIR_SERVER = room.url; await build({ logLevel: 'error', build: { outDir: dir, emptyOutDir: true } });
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', mp4: 'video/mp4', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const host = createServer((q, r) => {
  const f = join(resolve(dir), decodeURIComponent(q.url.split('?')[0]).replace(/^\/anji\/?/, '') || 'index.html'); if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  const n = statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? ''), a = m ? +m[1] : 0, z = m?.[2] ? Math.min(+m[2], n - 1) : n - 1; r.writeHead(m ? 206 : 200, { 'content-type': TYPES[f.split('.').pop()] ?? 'application/octet-stream', 'content-length': z - a + 1, 'accept-ranges': 'bytes', ...(m ? { 'content-range': `bytes ${a}-${z}/${n}` } : {}) }); return createReadStream(f, { start: a, end: z }).pipe(r);
}); await new Promise((r) => host.listen(0, r)); const url = `http://localhost:${host.address().port}/anji/`;
let bad = 0; const ok = (t, y, more = '') => { if (!y) bad++; console.log(`${y ? 'ok  ' : 'FAIL'} ${t}${more ? `  (${more})` : ''}`); };
const list = JSON.parse(/const PRECACHE = \/\*__PRECACHE_LIST__\*\/(\[.*?\]);/s.exec(readFileSync(join(dir, 'sw.js'), 'utf8'))[1]); ok('the game’s own download does not carry the present', list.length > 20 && !list.some((f) => f.startsWith('present-files') || f.endsWith('.mp4')), `${list.length} files`);
const wk = engine === 'webkit', b = wk ? await webkit.launch() : await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu'] }), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, ...(wk ? {} : { isMobile: true }) }), p = await ctx.newPage(), errs = [];
let now = 'start'; p.on('pageerror', (e) => errs.push(`${e.message} [during: ${now}] ${(e.stack ?? '').split('\n').slice(0, 3).join(' < ').slice(0, 300)}`)); p.on('console', (m) => m.type() === 'error' && !/favicon|interactive-widget|ERR_INTERNET|WebSocket/.test(`${m.text()}${m.location().url}`) && errs.push(`${m.text().slice(0, 240)} ${m.location().url.slice(-60)}`));
const inside = () => p.frames().find((f) => /present\.html$/.test(f.url())), at = () => inside()?.evaluate(() => document.getElementById('present')?.dataset.at).catch(() => null), until = async (w, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if ((await at()) === w) return true; await p.waitForTimeout(100); } return false; };
const s = SITES.garden, [x, z] = local(s, -5.4 + 0.9, 9.6), spot = [x, z, s.yaw - Math.PI / 2];
const enter = async () => { await p.waitForSelector('[data-act="winter"]', { timeout: 30000 }); await p.click('[data-act="winter"]'); await p.waitForSelector('.w-menu', { timeout: 90000 }); await p.click('[data-m="explore"]'); await p.waitForFunction(() => document.querySelector('.w-ui.is-open') && !document.querySelector('.w-hud').hidden, null, { timeout: 30000 }); };
const open = async (name) => {
  await p.waitForFunction(() => /الهدية/.test(document.querySelector('.w-prompt span').textContent) && !document.querySelector('.w-prompt').hidden, null, { timeout: 30000 }); now = `${name}: opening the box`; await p.click('.w-prompt'); const t = Date.now(); ok(`${name}: it is here`, await until('ready', 60000), `${((Date.now() - t) / 1000).toFixed(1)} s, film from ${await inside()?.evaluate(() => document.querySelector('video').src.split(':')[0])}`);
  now = `${name}: ready`; if (shots) await p.screenshot({ path: `${shots}/dist-${engine}-${name}.png` }); await inside().click('.p-gift', { force: true }); ok(`${name}: the page plays`, await until('scene', 15000)); ok(`${name}: his words after it`, await until('words', 40000)); ok(`${name}: and then the film`, await until('film', 45000), `the page ended «${await inside().evaluate(() => document.getElementById('present').dataset.scene)}»`); ok(`${name}: to its end`, await until('end', 50000) && await inside().evaluate(() => document.querySelector('video').ended)); now = `${name}: leaving`; await inside().click('[data-p="leave"]'); await p.waitForFunction(() => !document.querySelector('.w-presentf')); now = `${name}: left`;
};
try {
  await p.goto(url); await p.evaluate(() => localStorage.setItem('snooki-game:winter-device', JSON.stringify({ asked: true, self: 'anji' }))); await p.reload(); await enter();
  await p.click('[data-w="pause"]'); await p.click('[data-p="save"]'); await p.waitForTimeout(400); await p.goto(`${url}gift.html`);
  await p.evaluate((at) => { const o = JSON.parse(localStorage.getItem('snooki-game:w1')); o.w.at.anji = at; localStorage.setItem('snooki-game:w1', JSON.stringify(o)); }, spot);
  await p.goto(url); await enter(); await open('online'); const keys = (await p.evaluate(() => Object.keys(localStorage))).filter((k) => !k.startsWith('snooki-game:')); ok('one key of its own, and nothing of it in her save', keys.join() === 'secret-garden:present' && !/present|هدية سر/.test(await p.evaluate(() => localStorage.getItem('snooki-game:w1'))), keys.join());
  if (!wk) { ok('the offline worker is in charge', await p.evaluate(() => Boolean(navigator.serviceWorker?.controller))); const n = room.asked.length; await ctx.setOffline(true); await p.reload(); await enter(); await open('offline'); ok('offline: the server was asked for nothing', room.asked.length === n); await ctx.setOffline(false); }
} catch (e) { bad++; console.log('FAIL', e.message.split('\n').slice(0, 3).join(' | '), await at()); if (shots) await p.screenshot({ path: `${shots}/dist-${engine}-fail.png` }).catch(() => {}); }
if (errs.length) { bad++; console.log('ERRORS', [...new Set(errs)].slice(0, 6)); }
console.log(bad ? 'NOT GOOD' : 'GOOD', engine); await b.close(); host.close(); await room.stop(); process.exit(bad ? 1 : 0);
