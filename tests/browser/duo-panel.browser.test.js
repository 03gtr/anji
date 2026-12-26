// @vitest-environment node
/**
 * Ryan's panel, from where it is hidden: the game's own settings. Whose device sees it, what stands in front of it, and that
 * nothing of what is behind it is on the page before the password. The real front page, the real room, separate profiles.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eventually, noPair, openPair, PANEL } from './lib-pair.js';

const X = await openPair(5310), errors = X?.errors ?? [], CODE = 'test-owner-code-for-tests';
let ctx, R, A;
beforeAll(async () => { await X?.start(); }, 60000);
afterAll(async () => { await X?.stop(); }, 60000);

/** The game as anybody opens it, at its front page, with its settings open. */
const front = async (c) => {
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => { if (!localStorage.getItem('snooki-game:winter-device')) localStorage.setItem('snooki-game:winter-device', JSON.stringify({ asked: true })); /* the first page has its own test: hero.browser.test.js */ if (!localStorage.getItem('snooki-game:winter-settings')) localStorage.setItem('snooki-game:winter-settings', JSON.stringify({ quality: 'low', sound: false })); });
  await p.goto(X.base); return p;
};
const settings = async (p) => { await p.click('[data-act="settings"]', { timeout: 60000 }); await p.waitForSelector('[data-made]'); await p.waitForTimeout(400); };
const body = (p) => p.textContent('.w-ph-body');
const send = async (p, f, o) => { for (const [k, v] of Object.entries(o)) await p.fill(`form[data-f="${f}"] [name="${k}"]`, v); await p.click(`form[data-f="${f}"] [type="submit"]`); };

describe.skipIf(!X)('his panel' + noPair(), () => {
  it('nobody’s device: the settings show no panel and leave nothing behind; five taps on the last line ask for the owner’s code', async () => {
    ctx = await X.browser.newContext({ viewport: { width: 820, height: 480 } }); R = await front(ctx); await settings(R);
    expect(await R.isVisible('[data-panel]')).toBe(false); expect(await R.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).not.toContain('snooki-game-duo');
    for (let i = 0; i < 4; i++) await R.click('[data-made]'); await R.waitForTimeout(300); expect(await R.$('.winter')).toBe(null); await R.waitForTimeout(3000); // four, and a pause: the count starts again
    for (let i = 0; i < 5; i++) await R.click('[data-made]'); await R.waitForSelector('form[data-f="owner"]', { timeout: 90000 }); expect(await R.textContent('.w-ph-title')).toBe('جهاز ريان');
    await send(R, 'owner', { t: 'not-the-right-code-0000' }); await R.waitForSelector('text=الرمز مو صحيح'); expect(X.host.kv.get('state')?.devices?.ryan).toBeUndefined();
  }, 150000);

  it('the code makes it his; he chooses a password, and only then is there a link', async () => {
    await send(R, 'owner', { t: CODE }); await R.waitForSelector('form[data-f="word"]'); expect(await R.$('[data-a="copy"]')).toBe(null);
    await send(R, 'word', { t: PANEL, again: 'غيرها تماماً' }); await R.waitForSelector('text=الكلمتين مو نفس الشي'); await send(R, 'word', { t: 'me@example.com', again: 'me@example.com' }); await R.waitForSelector('text=ومو إيميل.');
    await send(R, 'word', { t: PANEL, again: PANEL }); await R.waitForSelector('[data-a="copy"]:not([disabled])'); expect(X.host.kv.get('state').link).toBeTruthy(); expect(await R.content()).not.toContain('#sg-'); // he copies it; it is not written on the page
    const boxes = await R.evaluate(async () => { const all = [], ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); for (const { name } of await indexedDB.databases()) { const db = await ask(indexedDB.open(name)); for (const s of db.objectStoreNames) all.push(name, await ask(db.transaction(s).objectStore(s).getAllKeys()), await ask(db.transaction(s).objectStore(s).getAll())); db.close(); } return JSON.stringify(all); });
    expect(boxes).toContain('snooki-game-duo'); expect(boxes).toContain('ryan'); // what it reads is really there
    for (const kept of [boxes, JSON.stringify([...X.host.kv]), await R.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]))]) { expect(kept).not.toContain(PANEL); expect(kept).not.toContain(CODE); }
  }, 120000);

  it('opened again, the panel is in his settings, shut: no link and no button before the password; five wrong ones wait', async () => {
    await R.close(); R = await front(ctx); await settings(R); expect(await R.isVisible('[data-panel]')).toBe(true); await R.click('[data-panel]'); await R.waitForSelector('form[data-f="enter"]', { timeout: 90000 });
    expect(await R.textContent('.w-ph-title')).toBe('لوحة ريان'); expect(await R.content()).not.toContain('#sg-'); for (const a of ['copy', 'askunpair', 'asklock']) expect(await R.$(`[data-a="${a}"]`), a).toBe(null);
    await send(R, 'enter', { t: 'مو هذي الكلمة' }); await R.waitForSelector('text=مو هذي الكلمة.'); expect(await R.inputValue('form[data-f="enter"] [name="t"]')).toBe(''); await send(R, 'enter', { t: PANEL }); await R.waitForSelector('[data-a="copy"]:not([disabled])');
    await R.click('[data-a="shutpanel"]'); await R.waitForSelector('form[data-f="enter"]'); expect(await R.$('[data-a="copy"]')).toBe(null);
    for (let i = 0; i < 5; i++) { const n = X.host.kv.get('state').panel.n; await send(R, 'enter', { t: `غلط رقم ${i}` }); await eventually(() => X.host.kv.get('state').panel.n > n); } await R.waitForSelector('text=انتظر ربع ساعة');
    const c = X.host.conns().find((x) => x.meta.who === 'ryan'), was = c.send, said = []; c.send = (m) => { if (m.t === 'panel') said.push(m); return was.call(c, m); };
    await send(R, 'enter', { t: PANEL }); await eventually(() => said.length); expect(said[0].open).toBe(0); expect(said[0].why).toBeTruthy(); c.send = was; await R.waitForTimeout(300); expect(await R.$('[data-a="copy"]')).toBe(null); // the right one, and the room itself says not now
  }, 150000);

  it('forgotten: the owner’s code clears it, he chooses another, and the link that was out is the same one and still opens the garden', async () => {
    const hash = X.host.kv.get('state').link.hash; await R.click('[data-a="askforgot"]'); await send(R, 'reset', { t: CODE }); await send(R, 'word', { t: 'كلمة ثانية ٩', again: 'كلمة ثانية ٩' }); await R.waitForSelector('[data-a="copy"]:not([disabled])'); expect(X.host.kv.get('state').link.hash).toBe(hash);
    await R.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.copied = t; } } }); }); await R.click('[data-a="copy"]'); await eventually(() => R.evaluate(() => window.copied)); const link = await R.evaluate(() => window.copied); expect(link.startsWith(`${X.base}garden.html#sg-`)).toBe(true);
    A = await X.device('anji', { hash: link.slice(link.indexOf('#')), w: 390, h: 844 }); await X.begun(A); await R.waitForSelector('text=أنجي دخلت الحديقة'); expect(X.host.kv.get('state').link.hash).toBe(hash);
  }, 150000);
  it('her device shows no panel, by the settings or by the taps', async () => {
    const p = await front(A.ctx); await settings(p); expect(await p.isVisible('[data-panel]')).toBe(false); for (let i = 0; i < 5; i++) await p.click('[data-made]'); await p.waitForSelector('.w-ph-title', { timeout: 90000 }); expect(await p.textContent('.w-ph-title')).toBe('حديقة أنجي'); expect(await p.$('form[data-f="owner"]')).toBe(null); expect(await p.$('form[data-f="enter"]')).toBe(null);
  }, 120000);

  it('no errors on any page', () => expect(errors).toEqual([]));
});
