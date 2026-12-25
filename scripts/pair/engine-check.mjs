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
  ok('and invites nobody before his panel has a password', (await L(R, () => window.__w.game.duo.link.newInvite())) === null && (await L(R, () => window.__w.game.duo.link.panelSet('ثلج وفانوس ٧'))) === 'ok');
  const link = await L(R, async () => (await window.__w.game.duo.link.newInvite()).link), hash = link.slice(link.indexOf('#'));
  const A = await device(hash); await A.waitForSelector('.w-card1.is-invite'); ok('the invitation is shown before anything is accepted', await L(R, () => !window.__w.game.duo.link.claim));
  await A.click('form[data-f="accept"] [type="submit"]'); await until(A, () => window.__w.game.duo.link.number); await until(R, () => window.__w.game.duo.link.claim);
  const same = async (p) => (await L(R, () => window.__w.game.duo.link.claim.number)) === (await L(p, () => window.__w.game.duo.link.number)), yes = () => L(R, () => { const l = window.__w.game.duo.link; return l.approve(l.claim.sign); });
  ok('the same number on both, and no pair before his yes', (await same(A)) && (await L(A, () => !window.__w.game.duo.link.paired))); await yes(); for (const p of [R, A]) await until(p, () => window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on'); ok('two devices are paired', true);
  const T = await device(hash); await T.waitForSelector('.is-bad:not(:empty)'); ok('a third device with the same link stays out', await L(T, () => !window.__w.game.duo.link.paired && !document.querySelector('.w-card1.is-invite'))); await T.context().close();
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
  const link2 = await L(R, async () => (await window.__w.game.duo.link.newInvite(true)).link), N = await device(link2.slice(link2.indexOf('#'))); await N.waitForSelector('.w-card1.is-invite'); await N.click('form[data-f="accept"] [type="submit"]'); await until(N, () => window.__w.game.duo.link.number); await until(R, () => window.__w.game.duo.link.claim);
  await yes(); await until(N, () => window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on'); ok('her new phone has her seat', await L(N, () => window.__w.game.duo.link.role === 'anji'));
  await until(N, () => window.__w.game.duo.vault.st === 'offer' && window.__w.game.duo.vault.key); const back = await L(N, async () => { const r = await window.__w.game.duo.vault.restore(); return [r.ok, r.missed?.length, JSON.parse(sessionStorage.getItem('snooki-game:save') || '{}').flags?.who, (sessionStorage.getItem('snooki-game:w1:album') || '').length]; });
  ok('and her game comes back whole', back[0] === true && back[1] === 0 && back[2] === 'engine' && back[3] > 300000, back.join(' '));
  await L(N, () => window.__w.game.duo.link.write('ثلاثة')); await until(R, () => window.__w.game.duo.link.letters.at(-1)?.t === 'ثلاثة'); ok('and she writes to him from it', true);
  const foreign = await b.newPage(); await foreign.goto('data:text/html,<p>x'); ok('a page from another place cannot open the room', await foreign.evaluate((u) => new Promise((r) => { const s = new WebSocket(u); s.onopen = () => r(false); s.onerror = () => r(true); }), room));
} catch (e) { ok(`stopped: ${e.message.slice(0, 300)}`, false); } finally { await b?.close(); await vite.close(); await w.stop().catch(() => {}); }
console.log(bad.length ? `engine-check: ${bad.length} failed` : 'engine-check: all passed'); process.exit(bad.length ? 1 : 0);
