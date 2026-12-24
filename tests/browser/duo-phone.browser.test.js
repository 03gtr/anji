// @vitest-environment node
/** The full-screen phone between two real devices: the invitation, her no, its own keyboard, and what the marks under a letter may say. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eventually, openPair, noPair } from './lib-pair.js';

const X = await openPair(5274), errors = X?.errors ?? [];
let R, A;
beforeAll(async () => { await X?.start(); }, 60000);
afterAll(async () => { await X?.stop(); }, 60000);
const PHONE = { w: 390, h: 844, hasTouch: true, isMobile: true };
const invite = async () => { await R.ev(() => window.__w.game.duo.link.newInvite()); const l = await R.ev(() => window.__w.game.duo.link.invite.link); return l.slice(l.indexOf('#')); };

describe.skipIf(!X)('the phone of two' + noPair(), () => {
  it('an invitation says who asks and asks nothing of the device; a no ends it, and he is told', async () => {
    R = await X.device('ryan'); await R.ev(() => window.__w.game.duo.link.asOwner('test-owner-code-for-tests')); await R.until(() => window.__w.game.duo.link.state === 'on');
    const hash = await invite();
    // the room's answers are held back: until they arrive the page says it is still looking, and invites nobody yet
    const ctx = await X.browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    let answer; const held = new Promise((ok) => { answer = ok; });
    await ctx.routeWebSocket(/./, (ws) => { const room = ws.connectToServer(); room.onMessage((m) => { held.then(() => ws.send(m)); }); });
    const B = await X.device('no', { hash, ctx });
    expect(await B.p.textContent('.w-ph-body')).toContain('نتأكد من الرابط'); expect(await B.p.$('form[data-f="accept"]')).toBe(null); answer();
    // the card itself: the page around it is called is-invite from the start
    await B.p.waitForSelector('.w-card1.is-invite'); expect(await B.p.textContent('.w-ph-body')).toContain('ريان دعاچ تدخلين الحديقة السرّية'); expect(await B.p.getAttribute('.w-card1.is-invite img', 'src')).toMatch(/^data:image\/jpeg/);
    expect(await B.ev(async () => [globalThis.Notification?.permission ?? 'not here', (await navigator.permissions.query({ name: 'geolocation' }).catch(() => null))?.state ?? 'not said'])).not.toContain('granted');
    await B.p.click('[data-a="decline"]'); await R.until(() => window.__w.game.duo.link.declined > 0); await B.until(() => !document.querySelector('.w-device'));
    expect(await R.ev(() => window.__w.game.duo.link.invite)).toBe(null); await B.ctx.close();
    // the same link again: it says so, and shows no invitation
    const C = await X.device('late', { hash, ...PHONE }); await C.p.waitForSelector('.is-bad:not(:empty)'); expect(await C.p.$('.w-card1.is-invite')).toBe(null); await C.ctx.close();
  }, 90000);

  it('her yes, the number, and only then «accepted» on his side; each permission has its own button', async () => {
    A = await X.device('anji', { hash: await invite(), ...PHONE }); await A.p.click('form[data-f="accept"] [type="submit"]');
    const n = (await A.p.textContent('.w-code')).replace(/\D/g, ''); await R.until(() => window.__w.game.duo.link.claim);
    expect(await R.ev(() => document.querySelector('.winter').textContent.includes('أنجي قبلت دعوتك'))).toBe(false);
    await R.ev(() => window.__w.game.duo.open('pair')); await R.p.fill('form[data-f="check"] [name="t"]', n); await R.p.click('form[data-f="check"] [type="submit"]');
    await R.p.waitForSelector('text=أنجي قبلت دعوتك'); await A.p.waitForSelector('text=دخلتِ عالم ريان المشترك'); await A.p.waitForSelector('[data-a="askgps"]');
    expect(await A.ev(() => window.__w.game.duo.link.where)).toEqual({ ryan: 0, anji: 0 }); // nothing is shared by being paired
  }, 90000);

  it('it fills the screen, the world is not drawn behind it, and its own keyboard writes where the caret is', async () => {
    await A.ev(() => window.__w.game.duo.open('chat')); await A.until(() => window.__w.game.covered);
    const box = await (await A.p.$('.w-ph')).boundingBox(); expect([box.x, box.y, box.width, box.height]).toEqual([0, 0, 390, 844]);
    const drawn = () => A.ev(() => window.__w.game.stage.renderer.info.render.frame), was = await drawn(); await A.p.waitForTimeout(400); expect(await drawn()).toBe(was);
    const key = (c) => A.p.click(`.w-keysb [data-c="${c}"]`), text = () => A.p.inputValue('[data-f="write"] textarea');
    for (const c of ['چ', 'ا', 'ي', ' ']) await key(c); await A.p.click('[data-l="faces"]'); await key('❤️'); expect(await text()).toBe('چاي ❤️');
    await A.p.click('[data-back1]'); expect(await text()).toBe('چاي '); await A.p.click('[data-l="ar"]');
    await A.ev(() => document.querySelector('[data-f="write"] textarea').setSelectionRange(0, 0)); await key('ه'); expect(await text()).toBe('هچاي ');
    expect(await A.p.getAttribute('[data-f="write"] textarea', 'inputmode')).toBe('none');
    // a letter that arrives does not touch what she is writing
    await R.ev(() => window.__w.game.duo.link.write('وصلت؟')); await A.p.waitForSelector('text=وصلت؟'); expect(await text()).toBe('هچاي ');
    await A.p.click('.w-send'); await R.until(() => window.__w.game.duo.link.letters.at(-1).t === 'هچاي'); expect(await text()).toBe('');
  }, 60000);

  it('words this device cannot keep are not lost: they come back to the field, and it says why', async () => {
    await A.ev(() => { const L = window.__w.game.duo.link; window.realWrite = L.write; L.write = async () => { throw new Error('full'); }; }); await A.p.fill('[data-f="write"] textarea', 'كلام مهم'); await A.p.click('.w-send');
    await A.p.waitForSelector('text=ما گدرنا نحفظ رسالتك'); expect(await A.p.inputValue('[data-f="write"] textarea')).toBe('كلام مهم'); await A.ev(() => { window.__w.game.duo.link.write = window.realWrite; }); await A.p.fill('[data-f="write"] textarea', '');
  }, 30000);

  it('says sent, delivered and read only when each has happened', async () => {
    const mark = () => R.ev(() => [...document.querySelectorAll('.w-tick')].at(-1).dataset.st);
    // she closes the game: the letter waits in the room, and nothing here says otherwise
    const url = A.p.url().split('#')[0]; await A.p.goto('about:blank'); // left as a person leaves it, and the browser itself closes her line
    await R.until(() => !window.__w.game.duo.link.theirs().on); await A.p.close(); // only now: close() kills the page, and in WebKit a goodbye still on its way died with it
    await R.ev(() => window.__w.game.duo.open('chat')); await R.p.fill('[data-f="write"] textarea', 'سطر أول'); await R.p.keyboard.press('Shift+Enter'); await R.p.keyboard.type('two'); await R.p.keyboard.press('Enter');
    await eventually(async () => (await mark()) === 'sent'); await R.p.waitForTimeout(700); expect(await mark()).toBe('sent'); expect(await R.p.textContent('.w-net')).toContain('مو متصلة');
    // she opens it again: it arrives, and is not «read» while she has not opened the letters
    const p = await A.ctx.newPage(); p.on('pageerror', (e) => errors.push(`anji again: ${e.message}`)); await p.goto(url); await p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60000 });
    await eventually(async () => (await mark()) === 'got'); await R.p.waitForTimeout(700); expect(await mark()).toBe('got');
    expect(await p.evaluate(() => window.__w.game.duo.link.letters.at(-1).t)).toBe('سطر أول\ntwo');
    await p.evaluate(() => window.__w.game.duo.open('chat')); await p.waitForSelector('.w-day.is-new'); await eventually(async () => (await mark()) === 'read');
    // busy is her own word, and he sees it; the letter goes all the same
    await p.evaluate(() => window.__w.game.duo.open('privacy')); await p.click('[data-mood="busy"]'); await R.until(() => document.querySelector('.w-net').textContent.includes('مشغولة'));
  }, 90000);

  it('nothing went wrong on either page', () => { expect(errors).toEqual([]); });
});
