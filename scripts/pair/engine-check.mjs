/**
 * The real Worker in Cloudflare's own engine (workerd), on this computer only: node scripts/pair/engine-check.mjs
 * Needs `npm install` in server/pair. No account, nothing is put online, and every key and code here is made up for the run.
 * Two browser devices pair, write, lose the engine and find it again; a third device and a foreign page stay out; a lost phone
 * is shut out, and her game comes back on a new one from the sealed copy.
 */
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { webcrypto as c } from 'node:crypto';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

process.env.WRANGLER_SEND_METRICS = 'false';
const at = (p) => fileURLToPath(new URL(`../../${p}`, import.meta.url)), need = createRequire(at('server/pair/package.json'));
const { unstable_dev } = await import(pathToFileURL(need.resolve('wrangler')).href);
const CODE = 'engine-check-owner-code', PORT = 8799, keep = mkdtempSync(join(tmpdir(), 'sg-engine-')), bad = [];
const ok = (n, v, more = '') => { console.log(`${v ? '  ok ' : '  ✗  '} ${n}${more ? ` (${more})` : ''}`); if (!v) bad.push(n); };
const k = await c.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), VAPID_PUBLIC = Buffer.from(await c.subtle.exportKey('raw', k.publicKey)).toString('base64url'), VAPID_PRIVATE = (await c.subtle.exportKey('jwk', k.privateKey)).d;
const vite = await createServer({ root: at(''), configFile: at('vite.config.js'), mode: 'test', logLevel: 'silent', server: { port: 5392, strictPort: false, hmr: false, watch: null } }); await vite.listen();
const base = vite.resolvedUrls.local[0];
const engine = () => unstable_dev(at('server/pair/worker.mjs'), { config: at('server/pair/wrangler.toml'), port: PORT, ip: '127.0.0.1', local: true, persistTo: keep, logLevel: 'error', vars: { ORIGINS: new URL(base).origin, OWNER_CODE: CODE, VAPID_PRIVATE, VAPID_PUBLIC }, experimental: { disableExperimentalWarning: true, testMode: true } });
let w = await engine(), b = null;
const room = `ws://127.0.0.1:${PORT}/room`, http = `http://127.0.0.1:${PORT}`;
try {
  const h = await (await fetch(`${http}/health`)).json(); ok('it says it is ready, notifications too', h.ok && h.ready && h.push, JSON.stringify(h));
  ok('the room is for sockets only', (await fetch(`${http}/room`)).status === 426);
  ok('no other address answers', (await fetch(`${http}/anything`)).status === 404);
  b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu'] });
  const device = async (hash = '') => { const x = await b.newContext({ viewport: { width: 760, height: 460 } }), p = await x.newPage(); p.setDefaultTimeout(15000); await p.goto(`${base}dev/winter.html?tier=low&keep=1&pair=${encodeURIComponent(room)}${hash}`); await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 40000 }); return p; };
  const L = (p, f, a) => p.evaluate(f, a), until = (p, f, a) => p.waitForFunction(f, a);
  const R = await device(); await L(R, (code) => window.__w.game.duo.link.asOwner(code), CODE); await until(R, () => window.__w.game.duo.link.state === 'on'); ok('the owner’s code opens it', true);
  await R.waitForTimeout(800); ok('and there is no link before his panel has a password', !(await L(R, () => window.__w.game.duo.link.invite)) && (await L(R, () => window.__w.game.duo.link.panelSet('ثلج وفانوس ٧'))) === 'ok');
  const linkOf = async () => { await until(R, () => window.__w.game.duo.link.invite?.ok); return L(R, () => window.__w.game.duo.link.invite.link); }, link = await linkOf(), hash = link.slice(link.indexOf('#'));
  const inside = (p) => until(p, () => (window.__w.game.running || window.__w.game.duo.vault.st === 'offer') && window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on' && (window.__w.game.duo.vault.st === 'offer' || !document.querySelector('.w-device'))).then(() => true, () => false);
  // his page is closed, and the engine itself has been away: the link needs neither
  const his = R.url(); await R.goto('about:blank'); await w.stop(); w = await engine();
  let A = await device(hash); ok('the one link opens her winter, with his page closed and after a restart of the engine', await inside(A));
  const T = await device(hash); ok('and opens it again on another phone', await inside(T)); await T.context().close(); { const c = A.context(); await A.goto('about:blank'); await A.goto(`${his}${hash}`); await A.waitForFunction(() => document.body.dataset.ready, null, { timeout: 40000 }); ok('and again on the first', await inside(A)); void c; }
  await L(A, () => window.__w.game.duo.enter()); await until(A, () => window.__w.game.duo.on && window.__w.game.freeOn); ok('and from the story the shared garden is there for her', true); await L(A, () => window.__w.game.duo.leave()); await R.goto(his); await R.waitForFunction(() => document.body.dataset.ready, null, { timeout: 40000 }); await until(R, () => window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on'); ok('he comes back to a pair', true); await L(R, () => window.__w.game.duo.link.panelOpen('ثلج وفانوس ٧')); ok('and to the same link', (await linkOf()) === link);
  const last = (p, t) => until(p, (x) => window.__w.game.duo.link.letters.at(-1)?.t === x, t), st = (p, s) => until(p, (x) => window.__w.game.duo.link.letters.at(-1)?.st === x, s);
  await L(R, () => window.__w.game.duo.link.write('واحد')); await last(A, 'واحد'); await st(R, 'got'); ok('a letter arrives, and only then says so', true);
  await w.stop(); await until(R, () => window.__w.game.duo.link.state !== 'on'); await L(R, () => window.__w.game.duo.link.write('اثنين')); await R.waitForTimeout(400); ok('with the engine gone a letter waits here', await L(R, () => window.__w.game.duo.link.letters.at(-1).st === 'wait'));
  w = await engine(); for (const p of [R, A]) { await L(p, () => window.__w.game.duo.link.nudge()); await until(p, () => window.__w.game.duo.link.state === 'on'); } ok('after a restart both are still paired', await L(A, () => window.__w.game.duo.link.paired));
  await last(A, 'اثنين'); await st(R, 'got'); ok('the waiting letter arrives once', await L(A, () => window.__w.game.duo.link.letters.filter((l) => l.t === 'اثنين').length === 1));
  // the sealed copy, a lost phone, and the new one
  const copied = await L(A, async () => { const S = sessionStorage, g = window.__w.game; S.setItem('snooki-game:save', JSON.stringify({ v: 3, createdAt: 1, rev: 1, flags: { who: 'engine' }, collected: ['x'], journal: [], seen: [], records: {}, inventory: {} })); S.setItem('snooki-game:w1:album', JSON.stringify([{ src: `data:image/jpeg;base64,${'QUJD'.repeat(75000)}`, id: null, t: '', at: '' }])); const r = await g.duo.vault.run(), s = g.duo.link.saves; return [r, s.game?.parts, s.album?.parts]; });
  ok('her game and pictures are put aside, sealed, in parts', copied[0] === 'ok' && copied[1] >= 1 && copied[2] >= 3, copied.join(' ')); await until(R, () => window.__w.game.duo.vault.holds);
  ok('she cannot open or shut the door', await L(A, () => new Promise((r) => { const l = window.__w.game.duo.link; l.on('refused', (why) => r(why === 'other')); l.say({ t: 'lock' }); setTimeout(() => r(false), 5000); })));
  await L(R, () => window.__w.game.duo.link.lock()); await until(A, () => window.__w.game.duo.link.role === null); ok('a lost phone is shut out on its open line, and its letters go', await L(A, () => window.__w.game.duo.link.problem === 'revoked' && window.__w.game.duo.link.letters.length === 0));
  await w.stop(); w = await engine(); await L(R, () => window.__w.game.duo.link.nudge()); await until(R, () => window.__w.game.duo.link.state === 'on'); ok('and stays out after a restart of the engine', await L(R, () => window.__w.game.duo.link.locked)); await R.waitForTimeout(300); ok('his panel is open still, by the room’s word too', await L(R, () => window.__w.game.duo.link.panelOn()));
  const D = await device(hash); await D.waitForSelector('.is-bad:not(:empty)'); ok('the stopped link opens nothing', await L(D, () => !window.__w.game.duo.on && !window.__w.game.duo.link.role)); await D.context().close();
  const link2 = await linkOf(); ok('there is a new link, and it is another one', link2 !== link); const N = await device(link2.slice(link2.indexOf('#'))); ok('her new phone is in the garden with it', await inside(N) && await L(N, () => window.__w.game.duo.link.role === 'anji'));
  await until(N, () => window.__w.game.duo.vault.st === 'offer' && window.__w.game.duo.vault.key); const back = await L(N, async () => { const r = await window.__w.game.duo.vault.restore(); return [r.ok, r.missed?.length, JSON.parse(sessionStorage.getItem('snooki-game:save') || '{}').flags?.who, (sessionStorage.getItem('snooki-game:w1:album') || '').length]; });
  ok('and her game comes back whole', back[0] === true && back[1] === 0 && back[2] === 'engine' && back[3] > 300000, back.join(' '));
  await L(N, () => window.__w.game.duo.link.write('ثلاثة')); await until(R, () => window.__w.game.duo.link.letters.at(-1)?.t === 'ثلاثة'); ok('and she writes to him from it', true);
  const foreign = await b.newPage(); await foreign.goto('data:text/html,<p>x'); ok('a page from another place cannot open the room', await foreign.evaluate((u) => new Promise((r) => { const s = new WebSocket(u); s.onopen = () => r(false); s.onerror = () => r(true); }), room));
} catch (e) { ok(`stopped: ${e.message.slice(0, 300)}`, false); } finally { await b?.close(); await vite.close(); await w.stop().catch(() => {}); }
console.log(bad.length ? `engine-check: ${bad.length} failed` : 'engine-check: all passed'); process.exit(bad.length ? 1 : 0);
