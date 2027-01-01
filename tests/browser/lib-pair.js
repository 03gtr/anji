/** Two separate browser profiles, each with its own keys and storage, and the real room between them. */
import { createServer } from 'vite';
import { chromium, webkit } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { startHost } from '../../server/pair/host.mjs';
import { skipped } from './lib-engines.js';
import { GL_ARGS, noCard, saySkipped } from './lib-gl.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const eventually = async (f, ms = 15000) => { const end = Date.now() + ms; for (;;) { const v = await f(); if (v) return v; if (Date.now() > end) throw new Error(`never: ${f}`); await new Promise((r) => setTimeout(r, 150)); } };

/** How a device stands, for a wait that ran out: its line, and whether the page still draws (a wait looks once a frame). */
const told = (p) => p.evaluate(async () => { const L = window.__w?.game?.duo?.link, t = performance.now(), frame = await Promise.race([new Promise((r) => requestAnimationFrame(() => r(Math.round(performance.now() - t)))), new Promise((r) => setTimeout(r, 3000, 'none in 3 s'))]); return JSON.stringify({ line: L?.state, problem: L?.problem, network: navigator.onLine, hidden: document.hidden, frame }); }).catch((x) => x.message);

/** The password of his panel in these tests. */
export const PANEL = 'ثلج وفانوس ٧';
let missing = '';
/** Why there is no pair, for the name of the suite it takes along; '' when there is one. */
export const noPair = () => skipped(missing);
/** null (and why, on the console) where there is no Edge or Chrome that draws with a graphics card (lib-gl.js). PAIR_BROWSER=webkit runs the same suites in the engine of every iPhone. */
export async function openPair(port) {
  let browser = null, why = 'no browser';
  if (process.env.PAIR_BROWSER === 'webkit') { try { browser = await webkit.launch({ headless: true }); } catch (e) { why = `webkit: ${String(e.message).split('\n')[0]}`; } } else for (const channel of ['msedge', 'chrome']) {
    try { browser = await chromium.launch({ channel, headless: true, args: GL_ARGS }); break; } catch (e) { why = `${channel}: ${String(e.message).split('\n')[0]}`; }
  }
  if (browser) {
    why = await noCard(browser);
    if (why) { await browser.close(); browser = null; }
  }
  if (!browser) { missing = why; saySkipped('two devices', why); return null; }
  const errors = [], X = { browser, errors, host: null, server: null, base: '' };
  X.start = async () => {
    X.host = await startHost({ owner: 'test-owner-code-for-tests' });
    process.env.PAIR_SERVER = X.host.url; // the game's own front page, too, knows this room and never the real one
    X.server = await createServer({ root: ROOT, configFile: `${ROOT}vite.config.js`, mode: 'test', logLevel: 'silent', server: { port, strictPort: false, hmr: false } });
    await X.server.listen(); X.base = X.server.resolvedUrls.local[0];
  };
  /** Each step by its name: a suite that cannot be shut down says which of them it was that hung, and does not only run out of its time. */
  X.stop = async () => {
    for (const [what, f] of [['the browser', () => browser.close()], ['the page server', () => X.server?.close()], ['the room', () => X.host?.stop()]]) {
      const t = Date.now(); let bell; const late = new Promise((_, no) => { bell = setTimeout(() => no(new Error(`${what} did not shut down in 45 s; pages left: ${browser.contexts().flatMap((c) => c.pages()).length}`)), 45000); });
      try { await Promise.race([f(), late]); } finally { clearTimeout(bell); } if (Date.now() - t > 8000) console.warn(`[pair] ${what} took ${Date.now() - t} ms to shut down`);
    }
  };
  X.device = async (name, { hash = '', w = 760, h = 460, tier = 'low', keep = false, ctx: old = null, server = X.host.url, q = '', ...ctxo } = {}) => {
    const ctx = old ?? await browser.newContext({ viewport: { width: w, height: h }, ...ctxo }), p = await ctx.newPage();
    // Playwright's WebKit says «offline» and lets every WebSocket through: there the room refuses new lines for as long
    if (!old && browser.browserType().name() === 'webkit') { const say = ctx.setOffline.bind(ctx); ctx.setOffline = (on) => { X.host.refuse(on); return say(on); }; }
    p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|WebSocket connection to '\S+' failed/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
    await p.goto(`${X.base}dev/winter.html?tier=${tier}${keep ? '&keep=1' : ''}&pair=${encodeURIComponent(server)}${q}${hash}`);
    await p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 });
    return { name, ctx, p, ev: (f, a) => p.evaluate(f, a), until: (f, a, timeout = 20000) => p.waitForFunction(f, a, { timeout }).catch(async (e) => { e.message += `\n${name}, when it gave up: ${await told(p)}; the room has ${X.host.conns().map((c) => `${c.meta.who}${c.meta.world ? ' in the world' : ''}`).join(', ')}`; throw e; }) };
  };
  /** His device, with his panel open. */
  X.owner = async (R) => {
    await R.ev(() => window.__w.game.duo.link.asOwner('test-owner-code-for-tests')); await R.until(() => window.__w.game.duo.link.state === 'on');
    const r = await R.ev((w) => window.__w.game.duo.link.panelSet(w), PANEL); if (r !== 'ok') throw new Error(`his panel: ${r}`);
  };
  /** The one link, as his panel hands it out: made by itself, and there as soon as the room has it. */
  X.link = async (R) => { await R.until(() => window.__w.game.duo.link.invite?.ok); return R.ev(() => window.__w.game.duo.link.invite.link); };
  /** The quick way in, for what comes after pairing: the same calls the pages make. */
  X.pair = async (o = {}) => {
    const [R, A] = await Promise.all([X.device('ryan', o.ryan), X.device('anji', o.anji)]);
    await X.owner(R);
    const link = await X.link(R); if ((await A.ev((l) => window.__w.game.duo.link.enter(l), link)) !== 'in') throw new Error('the link did not open');
    for (const d of [R, A]) await d.until(() => window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on');
    return [R, A];
  };
  /** What the link opens: the winter's story, by itself, with no page in front of it (or her earlier phone's copy, which waits for her word). */
  X.begun = async (d, { copy = false } = {}) => { await d.until((copy) => { const g = window.__w.game; return g.duo.link.paired && g.duo.link.state === 'on' && (copy ? g.duo.vault.st === 'offer' && document.querySelector('[data-a="askcopynew"]') : g.running && !document.querySelector('.w-device')); }, copy, 60000); };
  /** Into the shared garden by herself, out of whatever she was in the middle of; nothing of it holds her hands there. */
  X.walkIn = async (d) => { await d.ev(() => window.__w.game.duo.enter()); await d.until(() => { const g = window.__w.game; return g.duo.on && g.freeOn && !g.running && !g.busy && !document.querySelector('.w-device'); }); };
  X.world = async (...ds) => { await Promise.all(ds.map((d) => d.ev(() => window.__w.game.duo.enter()))); for (const d of ds) await d.until(() => window.__w.game.duo.there() && window.__w.game.freeOn); };
  return X;
}
