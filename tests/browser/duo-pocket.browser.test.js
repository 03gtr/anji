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
    await open(A, 'home'); await A.p.click('[data-go="privacy"]'); await A.p.click('[data-mood="busy"]'); await R.until(() => window.__w.game.duo.link.theirs().as === 'busy'); await A.p.click('[data-mood="free"]'); await shut(A);
    // the notifications question, and Tab reaches both of its buttons
    await R.ev(() => { window.Notification = class { static permission = 'default'; static requestPermission() { window.askedN = (window.askedN ?? 0) + 1; return new Promise(() => {}); } }; }); await open(R, 'alerts'); await R.p.waitForSelector('[data-a="pushon"]'); expect(await R.ev(() => window.askedN ?? 0)).toBe(0);
    await R.p.focus('.w-device [data-x]'); const seen = []; for (let i = 0; i < 4; i++) { await R.p.keyboard.press('Tab'); seen.push(await R.ev(() => document.activeElement.dataset.a ?? (document.activeElement.closest('.w-ph-body') && 'back' in document.activeElement.dataset ? 'later' : document.activeElement.tagName))); } expect(seen.slice(0, 3)).toEqual(['SUMMARY', 'pushon', 'later']);
    await R.p.click('[data-a="pushon"]'); await R.until(() => window.askedN === 1); await R.p.click('.w-ph-head [data-back]'); await R.p.click('[data-go="chat"]'); expect(await page(R)).toBe('chat'); await shut(R);
    // and the garden opens
    await open(A, 'home'); await A.p.click('[data-a="enter"]'); await A.until(() => window.__w.game.duo.on && window.__w.game.freeOn, null, 40000);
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

  it('a letter that arrives while a finger is on a button does not swallow the press, in his phone, hers, or the one of the story (REGRESSION)', async () => {
    const press = async (d, sel, during) => { await d.p.waitForSelector(sel); await d.p.waitForTimeout(800); /* the phone has come up */ const b = await (await d.p.$(sel)).boundingBox(); await d.p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await d.p.mouse.down(); await during(); await d.p.mouse.up(); await d.p.waitForTimeout(250); };
    for (const [d, other] of [[A, R], [R, A]]) {
      await open(d, 'home'); const n = await d.ev(() => window.__w.game.duo.link.letters.length); await press(d, '.w-ph-body [data-go="chat"]', async () => { await write(other, 'بنص الضغطة'); await d.until((x) => window.__w.game.duo.link.letters.length > x, n); await d.p.waitForTimeout(150); });
      expect(await page(d)).toBe('chat'); expect((await texts(d)).at(-1)).toBe('بنص الضغطة'); await shut(d);
    }
    const S = await X.device('alone'); await S.p.click('[data-m="explore"]'); await S.until(() => window.__w.game.freeOn && !window.__w.game.busy); await S.ev(() => { if (window.__w.game.who !== 'anji') window.__w.game.switchTo('anji'); }); await S.until(() => window.__w.game.who === 'anji' && !window.__w.game.busy); await S.ev(() => window.__w.game.phone.open('chats')); await press(S, '[data-chat="ryan"]', () => S.ev(() => window.__w.game.phone.write('ryan', 'سطر من القصة')));
    expect(await page(S)).toBe('chat'); expect(await S.p.textContent('.w-chat')).toContain('سطر من القصة');
    // and what came during a press on nothing is shown as soon as the finger is up
    await S.p.click('[data-back]'); await press(S, '.w-ph-title', () => S.ev(() => window.__w.game.phone.write('ryan', 'سطر ثاني'))); expect(await S.p.textContent('[data-chat="ryan"]')).toContain('سطر ثاني'); await S.ctx.close();
  }, 90000);

  it('in the browser’s own storage: a page whose keys are over takes nothing from the page that came in with new ones', async () => {
    const S = await X.device('storage'); const r = await S.ev(`(async () => { // as text: the test runner would rewrite an import() that stands in a function
      const { openBox } = await import('/src/game/winter/duo/box.js'), b = await openBox(), who = { role: null }, out = []; if (!b.kept) return 'not kept';
      const fill = async () => { await b.put('me', { id: 'new' }); await b.put('who', { role: 'anji' }); await b.put('vault', 1); await b.keep({ id: 'l1' }); }, look = async () => [(await b.get('me'))?.id ?? null, (await b.get('who')).role, (await b.get('vault')) ?? null, (await b.letters()).length];
      await fill(); out.push(await b.part('old', { erase: true, who }), await look()); out.push(await b.part('new', { key: true, who }), await look()); await fill(); out.push(await b.part('new', { who }), await look()); await fill(); out.push(await b.part('new', { erase: true, who }), await look()); await b.erase(); return out;
    })()`);
    expect(r).toEqual([false, ['new', 'anji', 1, 1], true, ['new', null, 1, 1], true, [null, null, 1, 1], true, [null, null, null, 0]]); await S.ctx.close();
  }, 60000);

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

  it('the link can still be copied by hand when the browser refuses; stopped, it is another one', async () => {
    await shut(R).catch(() => {}); await R.ev(() => window.__w.game.duo.link.unpair()); await R.until(() => !window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on');
    await R.ev(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('no')) } }); }); await R.p.setViewportSize({ width: 760, height: 460 }); await open(R, 'pair'); expect(await R.p.$('.w-linkbox')).toBe(null); await R.p.click('[data-a="copy"]:not([disabled])'); await R.p.waitForSelector('.w-linkbox');
    expect(await R.ev(() => { const i = document.querySelector('.w-linkbox'); return document.activeElement === i && i.value.slice(i.selectionStart, i.selectionEnd) === i.value && i.value.includes('#sg-'); })).toBe(true);
    const was = await X.link(R); await R.p.click('[data-a="asklock"]'); await R.p.click('[data-a="lock"]'); await R.until((l) => window.__w.game.duo.link.invite?.ok && window.__w.game.duo.link.invite.link !== l, was); expect(await R.p.$('.w-linkbox')).toBe(null);
  }, 60000);
  it('nothing went wrong on any page', () => { expect(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|WebSocket connection/.test(e))).toEqual([]); });
});
