// @vitest-environment node
/**
 * The full-screen phone in rough use, one test for each thing the review of 2026-12-23 found in it: many letters at once,
 * no network, a question of the browser nobody answers, Back, the caret and the focus, and every size of screen.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eventually, openPair, noPair } from './lib-pair.js';

const X = await openPair(5275), errors = X?.errors ?? [], KEY = `B${'A'.repeat(86)}`;
let R, A;
beforeAll(async () => { if (!X) return; await X.start(); [R, A] = await X.pair({ ryan: { q: `&push=${KEY}` }, anji: { w: 390, h: 844, hasTouch: true, isMobile: true } }); }, 120000);
afterAll(async () => { await X?.stop(); }, 60000);
const open = (d, p) => d.ev((x) => window.__w.game.duo.open(x), p), page = (d) => d.ev(() => document.querySelector('.w-ph-body')?.className.match(/is-(\w+)/)?.[1] ?? null), shut = async (d) => { await d.ev(() => document.querySelector('.w-device [data-x]')?.click()); await d.until(() => !document.querySelector('.w-device')); };
const marks = (d) => d.ev(() => window.__w.game.duo.link.letters.filter((l) => l.me).map((l) => l.st)), texts = (d) => d.ev(() => [...document.querySelectorAll('.w-chat .w-txt')].map((x) => x.textContent));
const write = (d, t) => d.ev((x) => window.__w.game.duo.link.write(x), t), left = (d) => d.ev(() => Boolean(document.body.dataset.exit));
const off = async (d, who) => { await d.ctx.setOffline(true); X.host.conns().find((c) => c.meta.who === who)?.cut(); await d.until(() => window.__w.game.duo.link.state !== 'on'); }, on = async (d) => { await d.ctx.setOffline(false); await d.until(() => window.__w.game.duo.link.state === 'on', null, 40000); };

describe.skipIf(!X)('the phone in rough use' + noPair(), () => {
  it('forty unread letters open at once: in order, drawn a few times, all read, and he is told', async () => {
    await R.ev(async () => { for (let i = 1; i <= 40; i++) await window.__w.game.duo.link.write(`رسالة ${i}`); }); await A.until(() => window.__w.game.duo.link.unread() === 40, null, 40000);
    const r = await A.ev(async () => {
      const g = window.__w.game, L = g.duo.link; let drawn = 0; g.duo.open('chat'); const seen = new MutationObserver(() => { drawn++; }); seen.observe(document.querySelector('.w-chat'), { childList: true });
      const t = performance.now(); while (L.unread() && performance.now() - t < 30000) await new Promise((k) => setTimeout(k, 10)); await new Promise((k) => setTimeout(k, 300)); seen.disconnect(); return { ms: performance.now() - t, drawn, unread: L.unread() };
    });
    expect(r.unread).toBe(0); expect(r.ms).toBeLessThan(5000); expect(r.drawn).toBeLessThan(8); // before: 860 drawings in 22 seconds
    expect(await texts(A)).toEqual(Array.from({ length: 40 }, (_, i) => `رسالة ${i + 1}`)); await eventually(async () => (await marks(R)).every((s) => s === 'read')); await shut(A);
  }, 90000);

  it('what comes while she reads older ones is counted on the arrow and is not «read» until she goes down to it', async () => {
    await open(A, 'chat'); await A.p.waitForTimeout(200); await A.ev(() => { document.querySelector('.w-chat').scrollTop = 0; }); await A.p.waitForTimeout(150); await write(R, 'شفتي هذي؟');
    await A.until(() => document.querySelector('.w-down em')?.textContent === '١'); await eventually(async () => (await marks(R)).at(-1) === 'got'); await R.p.waitForTimeout(500); expect((await marks(R)).at(-1)).toBe('got');
    await A.p.click('[data-down]'); await eventually(async () => (await marks(R)).at(-1) === 'read'); expect(await A.p.isVisible('.w-down')).toBe(false); await shut(A);
  }, 60000);

  it('written with the line down they wait, say so, and leave in order, once; hers come between his without a double', async () => {
    await open(R, 'chat'); await off(R, 'ryan'); for (const t of ['أول', 'ثاني', 'ثالث']) { await R.p.fill('[data-f="write"] textarea', t); await R.p.keyboard.press('Enter'); await R.until((x) => window.__w.game.duo.link.letters.at(-1).t === x, t); }
    expect(await R.ev(() => [...document.querySelectorAll('.w-tick')].slice(-3).map((x) => x.dataset.st))).toEqual(['wait', 'wait', 'wait']); expect(await R.p.textContent('.w-net')).toContain('الخط مقطوع'); expect((await texts(A)).length).toBe(0);
    await write(A, 'منها'); await on(R); await eventually(async () => (await marks(R)).slice(-3).every((s) => s === 'got')); await open(A, 'chat');
    const mine = (l) => l.filter((t) => ['أول', 'ثاني', 'ثالث', 'منها'].includes(t)); await eventually(async () => mine(await texts(A)).length === 4 && mine(await texts(R)).length === 4);
    for (const d of [R, A]) expect(mine(await texts(d)).filter((t) => t !== 'منها')).toEqual(['أول', 'ثاني', 'ثالث']); await eventually(async () => (await marks(R)).slice(-3).every((s) => s === 'read')); await shut(R); await shut(A);
  }, 90000);

  it('a network that dies without a word is seen here at once, and nobody is told that a letter went out', async () => {
    await open(R, 'chat'); X.host.conns().find((c) => c.meta.who === 'ryan').mute(); await R.ctx.setOffline(true); await R.until(() => window.__w.game.duo.link.state !== 'on', null, 2000); await R.p.fill('[data-f="write"] textarea', 'بلا شبكة'); await R.p.keyboard.press('Enter');
    await R.p.waitForTimeout(600); expect(await R.ev(() => [...document.querySelectorAll('.w-tick')].at(-1).dataset.st)).toBe('wait'); expect(await R.p.textContent('.w-net')).toContain('الخط مقطوع'); await on(R); await eventually(async () => (await marks(R)).at(-1) === 'got'); expect(await A.ev(() => window.__w.game.duo.link.letters.filter((l) => l.t === 'بلا شبكة').length)).toBe(1); await shut(R);
  }, 60000);

  it('taken back from both it is gone on both screens, also after the page is opened again', async () => {
    await open(R, 'chat'); await open(A, 'chat'); await write(R, 'غلطة كبيرة'); await A.p.waitForSelector('text=غلطة كبيرة'); await R.ev(() => [...document.querySelectorAll('.w-chat [data-del]')].at(-1).click()); await R.p.click('[data-rm2]');
    await A.until(() => !document.querySelector('.w-chat').textContent.includes('غلطة كبيرة')); await shut(R); await shut(A);
    const B = await X.device('anji again', { ctx: A.ctx }); await B.until(() => window.__w.game.duo.link.state === 'on'); await open(B, 'chat'); expect(await B.p.textContent('.w-chat')).not.toContain('غلطة كبيرة'); await A.until(() => window.__w.game.duo.link.state === 'elsewhere');
    await B.p.close(); await open(A, 'home'); await A.p.click('[data-a="here"]'); await A.until(() => window.__w.game.duo.link.state === 'on'); await shut(A);
  }, 90000);

  it('opened with no network, a paired device keeps its pair: its letters are there, nothing offers to end it, and «الغي» ends nothing', async () => {
    const B = await X.device('anji offline', { ctx: A.ctx, server: 'ws://127.0.0.1:59999/room' }); await open(B, 'home'); await B.until(() => window.__w.game.duo.link.loaded); expect(await page(B)).toBe('home'); expect(await B.p.$('[data-a="giveup"]')).toBe(null);
    // opened before the device has read whose it is: the page asked for comes, not the one for joining two devices
    expect(await B.ev(async () => { const g = window.__w.game, L = g.duo.link; document.querySelector('.w-device [data-x]').click(); const was = L.role; L.loaded = false; L.role = null; g.duo.open('chat'); const early = document.querySelector('.w-ph-body').textContent; L.role = was; L.loaded = true; L.sharing({}); await new Promise((k) => setTimeout(k, 100)); return [early, document.querySelector('.w-ph-body').className]; })).toEqual(['لحظة…', 'w-ph-body is-chat']);
    await open(B, 'chat'); expect(await page(B)).toBe('chat'); expect((await texts(B)).length).toBeGreaterThan(40); await B.p.fill('[data-f="write"] textarea', 'من غير نت'); await B.p.click('.w-send'); await B.until(() => window.__w.game.duo.link.letters.at(-1).st === 'wait');
    await open(B, 'pair'); expect(await B.p.isDisabled('[data-a="askleavepair"]')).toBe(true); await B.ev(() => window.__w.game.duo.link.giveUp()); expect(await B.ev(() => window.__w.game.duo.link.bound())).toBe(true); await B.p.close();
    const C = await X.device('anji', { ctx: A.ctx, w: 390, h: 844 }); await A.p.close(); A = C; await A.until(() => window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on'); expect(await A.ev(() => window.__w.game.duo.link.problem)).toBe(null);
    await A.ev(() => window.__w.game.duo.link.nudge()); await eventually(async () => (await R.ev(() => window.__w.game.duo.link.letters.at(-1).t)) === 'من غير نت');
  }, 120000);

  it('a question of the browser nobody answers holds up no other button', async () => {
    await A.ev(() => { Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition() { window.askedGps = (window.askedGps ?? 0) + 1; } } }); }); await open(A, 'welcome'); await A.p.click('[data-a="askgps"]'); await A.p.click('[data-a="askgps"]'); expect(await A.ev(() => window.askedGps)).toBe(1);
    await A.p.click('[data-go="home"]'); expect(await page(A)).toBe('home'); await A.p.click('[data-go="privacy"]'); await A.p.click('[data-mood="busy"]'); await R.until(() => window.__w.game.duo.link.theirs().as === 'busy'); await A.p.click('[data-mood="free"]'); await shut(A);
    // the notifications question: the same, and Tab reaches both of its buttons
    await R.ev(() => { window.Notification = class { static permission = 'default'; static requestPermission() { window.askedN = (window.askedN ?? 0) + 1; return new Promise(() => {}); } }; }); await open(R, 'alerts'); await R.p.waitForSelector('[data-a="pushon"]'); expect(await R.ev(() => window.askedN ?? 0)).toBe(0);
    await R.p.focus('.w-device [data-x]'); const seen = []; for (let i = 0; i < 4; i++) { await R.p.keyboard.press('Tab'); seen.push(await R.ev(() => document.activeElement.dataset.a ?? (document.activeElement.closest('.w-ph-body') && 'back' in document.activeElement.dataset ? 'later' : document.activeElement.tagName))); } expect(seen.slice(0, 3)).toEqual(['SUMMARY', 'pushon', 'later']);
    await R.p.click('[data-a="pushon"]'); await R.until(() => window.askedN === 1); await R.p.click('.w-ph-head [data-back]'); await R.p.click('[data-go="chat"]'); expect(await page(R)).toBe('chat'); await shut(R);
    // and the shared world opens while the place is still being asked for
    await open(A, 'welcome'); await A.p.click('[data-a="enter"]'); await A.until(() => window.__w.game.duo.on && window.__w.game.freeOn, null, 40000);
  }, 120000);

  it('in the world: putting it away gives back the camera, also after a photograph taken from inside it; Back goes page by page', async () => {
    const cam = () => A.ev(() => { const s = window.__w.game.cam.state; return [s.mode, s.yaw, s.pitch, s.dist].map((x) => (typeof x === 'number' ? Math.round(x * 100) / 100 : x)); });
    await A.until(() => !window.__w.game.busy && !window.__w.game.cam.directed); await A.ev(() => Object.assign(window.__w.game.cam.state, { pitch: 0.3, dist: 5 })); await A.p.waitForTimeout(300); const was = await cam(), spot = await A.ev(() => window.__w.game.pos('anji'));
    await open(A, 'home'); await A.until(() => window.__w.game.covered); await A.p.click('[data-go="privacy"]'); await A.p.click('[data-go="alerts"]'); expect(await page(A)).toBe('alerts');
    await A.p.goBack(); expect(await page(A)).toBe('privacy'); await A.p.goBack(); expect(await page(A)).toBe('home'); await A.p.click('[data-go="who"]'); await A.p.click('[data-go="chat"]'); await A.p.goBack(); expect(await page(A)).toBe('who'); await A.p.goBack(); expect(await page(A)).toBe('home');
    await A.p.goBack(); await A.until(() => !document.querySelector('.w-device') && !window.__w.game.cam.directed); expect(await A.ev(() => [window.__w.game.covered, window.__w.game.paused])).toEqual([false, false]); await A.p.waitForTimeout(700); expect(await cam()).toEqual(was); expect(await A.ev(() => window.__w.game.pos('anji'))).toEqual(spot);
    await open(A, 'home'); await A.p.click('[data-go="camera"]'); await A.until(() => window.__w.game.photoing); await A.ev(() => window.__w.game.photo(false)); await A.p.waitForTimeout(700); expect(await cam()).toEqual(was);
    await A.p.goBack(); await A.p.waitForSelector('.w-pause'); await A.p.goBack(); await A.until(() => !document.querySelector('.w-sheet')); expect(await left(A)).toBe(false);
  }, 90000);

  it('Back over the opening menu closes the phone, not the winter; a gesture is not offered where nobody sees it', async () => {
    expect(await R.ev(() => window.__w.game.inMenu)).toBe(true); await open(R, 'games'); expect(await R.ev(() => [...document.querySelectorAll('[data-fx]')].every((b) => b.disabled))).toBe(true);
    await R.p.goBack(); expect(await page(R)).toBe('home'); await R.p.goBack(); await R.until(() => !document.querySelector('.w-device')); expect([await left(R), await R.ev(() => window.__w.game.inMenu)]).toEqual([false, true]);
  }, 40000);

  it('a redraw takes neither the focus nor the caret, and a letter of the keyboard does not close the phone by accident', async () => {
    await open(R, 'home'); await R.p.focus('[data-go="games"]'); await R.ev(() => window.__w.game.duo.link.sharing({})); expect(await R.ev(() => document.activeElement.dataset.go)).toBe('games');
    await open(R, 'chat'); await R.ev(() => { const b = [...document.querySelectorAll('.w-chat [data-del]')].at(-1); b.focus(); b.click(); }); expect(await R.ev(() => 'del' in document.activeElement.dataset || Boolean(document.activeElement.closest('.w-chat')))).toBe(true); await R.p.keyboard.press('n'); expect(await page(R)).toBe('chat');
    await R.p.fill('[data-f="write"] textarea', 'نص نصه'); await R.ev(() => document.querySelector('[data-f="write"] textarea').setSelectionRange(2, 2)); await write(A, 'بنص كتابتك'); await R.p.waitForSelector('text=بنص كتابتك'); expect(await R.ev(() => { const i = document.querySelector('[data-f="write"] textarea'); return [i.value, i.selectionStart, document.activeElement === i]; })).toEqual(['نص نصه', 2, true]); await R.p.fill('[data-f="write"] textarea', ''); await shut(R);
  }, 40000);

  it('fills every size of screen, with the field, the send button and the way out on it, and writes on each', async () => {
    let n = 0;
    for (const [w, h] of [[1920, 1080], [1366, 768], [768, 1024], [412, 915], [390, 844], [360, 640], [320, 568], [844, 390], [915, 412]]) {
      await R.p.setViewportSize({ width: w, height: h }); await open(R, 'chat'); await R.until(() => window.__w.game.covered); await R.p.waitForTimeout(120); const at = `${w}×${h}`;
      const m = await R.ev(() => { const r = (q) => { const b = document.querySelector(q)?.getBoundingClientRect(); return b && [b.left, b.top, b.right, b.bottom].map(Math.round); }; return { phone: r('.w-device'), chat: r('.w-chat'), field: r('[data-f="write"] textarea'), send: r('.w-send'), x: r('.w-device [data-x]'), back: r('.w-ph-head [data-back]'), key: r('.w-keysb [data-c="م"]'), wide: document.querySelector('.w-ph').scrollWidth - document.querySelector('.w-ph').clientWidth }; });
      expect(m.phone, at).toEqual([0, 0, w, h]); for (const k of ['field', 'send', 'x', 'back', 'key', 'chat']) { expect(m[k], `${k} ${at}`).toBeTruthy(); expect(m[k][0], `${k} ${at}`).toBeGreaterThanOrEqual(0); expect(m[k][1], `${k} ${at}`).toBeGreaterThanOrEqual(0); expect(m[k][2], `${k} ${at}`).toBeLessThanOrEqual(w); expect(m[k][3], `${k} ${at}`).toBeLessThanOrEqual(h); }
      expect(m.wide, at).toBeLessThanOrEqual(0); expect(m.chat[3] - m.chat[1], `letters ${at}`).toBeGreaterThan(110); expect(m.key[3] - m.key[1], `key ${at}`).toBeGreaterThanOrEqual(33); expect(m.key[2] - m.key[0], `key ${at}`).toBeGreaterThanOrEqual(20); for (const k of ['send', 'x']) expect(Math.min(m[k][2] - m[k][0], m[k][3] - m[k][1]), `${k} ${at}`).toBeGreaterThanOrEqual(40);
      await R.p.click('.w-keysb [data-c="م"]'); await R.p.fill('[data-f="write"] textarea', `قياس ${++n}`); await R.p.click('.w-send'); await R.until((t) => window.__w.game.duo.link.letters.at(-1).t === t, `قياس ${n}`); await shut(R);
      await open(R, 'home'); await R.until(() => window.__w.game.covered); const apps = await R.ev(() => { const b = document.querySelector('.w-ph-body'); return [b.scrollWidth - b.clientWidth, [...document.querySelectorAll('.w-apps button')].every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width >= 40 && r.height >= 40; })]; }); expect(apps[0], at).toBeLessThanOrEqual(0); expect(apps[1], at).toBe(true); await shut(R);
    }
  }, 120000);

  it('the link can still be copied by hand when the browser refuses, and a share sheet left open blocks nothing', async () => {
    await shut(R).catch(() => {}); await R.ev(() => window.__w.game.duo.link.unpair()); await R.until(() => !window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on');
    await R.ev(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('no')) } }); Object.defineProperty(navigator, 'share', { configurable: true, value: () => new Promise(() => {}) }); }); await R.p.setViewportSize({ width: 760, height: 460 }); await open(R, 'pair'); await R.p.click('[data-a="invite"]'); await R.p.click('[data-a="copy"]'); await R.p.waitForTimeout(300);
    expect(await R.ev(() => { const i = document.querySelector('.w-linkbox'); return document.activeElement === i && i.value.slice(i.selectionStart, i.selectionEnd) === i.value && i.value.includes('#sg-'); })).toBe(true);
    await R.p.click('[data-a="share"]'); await R.p.click('[data-a="uninvite"]'); await R.p.waitForSelector('[data-a="invite"]'); expect(await R.ev(() => window.__w.game.duo.link.invite)).toBe(null);
  }, 60000);

  it('nothing went wrong on any page', () => { expect(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|WebSocket connection/.test(e))).toEqual([]); });
});
