// @vitest-environment node
/**
 * The door and a new phone, as two people meet them: Ryan's page of who may come in, a phone nobody knows,
 * a lost phone shut out, and Anji coming back on another one with her game. Simulated: separate browser profiles on one PC.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eventually, openPair, noPair, PANEL } from './lib-pair.js';

const X = await openPair(5291);
if (X) await X.start();
let R, A, N;
const open = async (d, p) => { await d.ev((q) => window.__w.game.duo.open(q), p); await d.p.waitForSelector(`.w-ph-body.is-${p}`, { timeout: 10000 }).catch(async (e) => { throw new Error(`asked for ${p}, found ${await d.ev(() => document.querySelector('.w-ph-body')?.className ?? 'no phone')}: ${e.message.slice(0, 80)}`); }); };
const press = (d, a) => d.p.click(`.w-ph-body [data-a="${a}"]:not([disabled])`);
const text = (d) => d.ev(() => document.querySelector('.w-ph-body')?.textContent ?? '');
const L = (d, f) => d.ev(f);
/** A save that was really played, in the storage the game reads. */
const play = (d, name) => d.ev((who) => {
  const s = sessionStorage, g = window.__w.game; s.setItem('snooki-game:save', JSON.stringify({ v: 3, createdAt: 1, rev: 4, flags: { who }, collected: [`${who}-1`], journal: [], seen: [], records: {}, inventory: {} }));
  g.keepsake = true; g.w.done = ['back', 'lanterns']; g.w.colour.zefiro = '#3a5a78'; return g.progress.save().ok;
}, name);
const main = (d) => d.ev(() => JSON.parse(sessionStorage.getItem('snooki-game:save') || 'null'));
const winter = (d) => d.ev(() => JSON.parse(sessionStorage.getItem('snooki-game:w1') || 'null')?.w ?? null);
const paired = (d) => d.until(() => window.__w.game.duo.link.paired && window.__w.game.duo.link.state === 'on' && !window.__w.game.duo.link.locked);
/** From his page to her new phone: he copies the one link, she opens it, and that is all. */
async function bring(name, o = {}) {
  await open(R, 'pair'); await R.p.waitForSelector('[data-a="copy"]:not([disabled])'); const link = await X.link(R);
  const d = await X.device(name, { hash: `#${link.split('#')[1]}`, keep: true, w: 390, h: 844, ...o }); await paired(d); await d.until(() => window.__w.game.duo.on && !document.querySelector('.w-device'), null, 60000); return d;
}

describe.skipIf(!X)('the door is his, the garden is hers too' + noPair(), () => {
  beforeAll(async () => { [R, A] = await X.pair({ ryan: { keep: true }, anji: { keep: true, w: 390, h: 844 } });
    // «paired» is said after the device has written it down, and the key is made right after it
    for (const d of [R, A]) await d.until(() => window.__w.game.duo.vault.key); }, 200000);
  afterAll(async () => { await X?.stop(); });

  it('his page has the door; hers says that the same link opens a new phone, has a way out, and nothing of the door', async () => {
    await open(R, 'pair'); expect(await R.p.textContent('.w-ph-title')).toBe('لوحة ريان'); await R.p.waitForSelector('[data-a="copy"]:not([disabled])'); for (const a of ['copy', 'asklock', 'askunpair']) expect(await R.p.isEnabled(`[data-a="${a}"]`), a).toBe(true);
    await open(A, 'pair'); expect(await A.p.textContent('.w-ph-title')).toBe('هذا الجهاز'); for (const a of ['copy', 'asklock', 'lock', 'askunpair', 'unpair']) expect(await A.p.$(`.w-ph-body [data-a="${a}"]`), a).toBe(null);
    expect(await text(A)).toContain('افتحي نفس الرابط'); expect(await A.p.isEnabled('[data-a="askleavepair"]')).toBe(true);
    // a yes that was not meant can be taken back
    await press(R, 'asklock'); await press(R, 'calm'); expect(await R.p.$('[data-a="lock"]')).toBe(null); expect(await L(R, () => window.__w.game.duo.link.locked)).toBe(false);
  }, 60000);
  it('her copy goes out by itself, says so, and the key can be written down', async () => {
    expect(await play(A, 'anji')).toBe(true); await open(A, 'vault'); await press(A, 'copynow'); await A.p.waitForSelector('text=انحفظت نسخة.'); expect(await text(A)).toContain('الحچاية والتقدّم');
    await press(A, 'askcopykey'); const k = (await A.p.textContent('.w-code.is-key')).replace(/ /g, ''); expect(k).toMatch(/^[A-HJ-NP-Z2-9]{32}$/); await press(A, 'calm'); expect(await A.p.$('.w-code.is-key')).toBe(null);
    expect(JSON.stringify([...X.host.kv])).not.toContain(k); expect(JSON.stringify([...X.host.kv])).not.toContain('anji-1'); await R.until(() => window.__w.game.duo.vault.holds);
    const wide = await A.ev(() => { const b = document.querySelector('.w-ph-body'); return b.scrollWidth - b.clientWidth; }); expect(wide).toBeLessThanOrEqual(1);
  }, 60000);

  it('the door and the copy fit a small phone, a tall one and one on its side: nothing is cut, every button can be pressed', async () => {
    const bad = [];
    for (const [w, h] of [[320, 568], [360, 800], [430, 932], [844, 390]]) for (const [d, who] of [[R, 'his'], [A, 'hers']]) {
      await d.p.setViewportSize({ width: w, height: h });
      for (const pg of ['pair', 'vault']) {
        await open(d, pg); if (pg === 'vault') await press(d, 'askcopykey'); await d.p.waitForTimeout(80);
        bad.push(...await d.ev(([at]) => { const b = document.querySelector('.w-ph-body'), o = [], r = b.getBoundingClientRect(); if (b.scrollWidth - b.clientWidth > 1) o.push(`${at}: wider than the screen`);
          for (const x of b.querySelectorAll('button, .w-code, input')) { const q = x.getBoundingClientRect(); if (!q.width) continue; if (q.left < r.left - 1 || q.right > r.right + 1) o.push(`${at}: ${x.textContent.slice(0, 20) || x.name} is cut`); if (x.tagName === 'BUTTON' && q.height < 40) o.push(`${at}: ${x.textContent.slice(0, 20)} is ${Math.round(q.height)} high`); } return o; }, [`${who} ${pg} ${w}×${h}`]));
        if (pg === 'vault') await press(d, 'calm');
      }
    }
    expect(bad).toEqual([]); await R.p.setViewportSize({ width: 760, height: 460 }); await A.p.setViewportSize({ width: 390, height: 844 });
  }, 90000);

  it('a phone nobody knows has nothing to ask with: the game says what the garden is, and that the private link opens it', async () => {
    N = await X.device('unknown', { w: 390, h: 844 }); await open(N, 'pair'); expect(await text(N)).toContain('تنفتح بالرابط الخاص'); expect(await N.p.$$eval('.w-ph-body [data-a]', (l) => l.map((x) => x.dataset.a))).toEqual([]);
    await N.p.fill('[data-f="accept"] [name="t"]', 'https://example.com/'); await N.p.click('[data-f="accept"] [type="submit"]'); await N.p.waitForSelector('.is-bad:has-text("مو رابط حديقة أنجي")'); expect(await L(N, () => window.__w.game.duo.link.role)).toBe(null); await N.ctx.close(); expect(Object.keys(X.host.kv.get('state').devices)).toEqual(['ryan', 'anji']);
  }, 90000);
  it('a lost phone is shut out while it is open: its letters leave the screen, and his wait for her', async () => {
    await R.ev(() => window.__w.game.duo.link.write('قبل ما يضيع')); await A.until(() => window.__w.game.duo.link.letters.length === 1); expect(await A.ev(() => window.__w.game.duo.vault.run())).toBe('ok'); await open(A, 'chat'); await A.p.waitForSelector('text=قبل ما يضيع');
    // said with no line: the page does not claim it is done, and it is done when the line is back
    await open(R, 'pair'); await R.ctx.setOffline(true); await R.ev(() => window.__w.game.duo.link.lost()); X.host.refuse(true); await press(R, 'asklock'); await press(R, 'lock'); await R.p.waitForSelector('text=بعده ما توقف'); expect(await R.p.$('text=توقف الرابط القديم')).toBe(null); expect(await L(A, () => window.__w.game.duo.link.paired)).toBe(true);
    X.host.refuse(false); await R.ctx.setOffline(false); await R.ev(() => window.__w.game.duo.link.nudge()); await R.until(() => window.__w.game.duo.link.locked); await R.p.waitForSelector('text=توقف الرابط القديم'); await A.until(() => window.__w.game.duo.link.role === null); await A.p.waitForSelector('text=هذا الجهاز انقفل من ريان'); expect(await text(A)).not.toContain('قبل ما يضيع'); expect(await A.p.$('[data-f="write"]')).toBe(null);
    expect((await main(A)).flags.who).toBe('anji'); // the game on it is still whole
    await A.p.reload(); await A.p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); await open(A, 'pair'); expect(await A.p.$('[data-f="accept"]')).toBeTruthy(); expect(await L(A, () => [window.__w.game.duo.link.role, window.__w.game.duo.link.letters.length])).toEqual([null, 0]);
    await open(R, 'chat'); await R.p.fill('[data-f="write"] textarea', 'أنتظرچ'); await R.p.click('.w-send'); await R.until(() => window.__w.game.duo.link.letters.at(-1).st === 'wait'); await R.p.waitForSelector('.w-tick[data-st="wait"]');
  }, 120000);

  it('she comes back on another phone: the same Anji, her game after her own yes, his letter waiting, his save untouched', async () => {
    await play(R, 'ryan'); const his = await main(R);
    N = await bring('anji new'); await R.p.waitForSelector('text=أنجي رجعت بالرابط الجديد'); await N.until(() => window.__w.game.duo.vault.st === 'offer' && window.__w.game.duo.vault.key); expect(await main(N)).toBe(null);
    await open(N, 'home'); await N.p.waitForSelector('text=لگينا نسخة من لعبتچ'); await N.p.click('.w-ph-body [data-go="vault"]'); await N.p.waitForSelector('[data-a="copyback"]:not([disabled])'); const load = N.p.waitForEvent('load', { timeout: 30000 }); await press(N, 'copyback'); await N.p.waitForSelector('text=رجعت لعبتك كاملة'); await load;
    await N.p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); await paired(N);
    expect((await main(N)).flags.who).toBe('anji'); expect((await main(N)).collected).toEqual(['anji-1']); expect((await winter(N)).done).toEqual(['back', 'lanterns']); expect(await N.ev(() => window.__w.game.w.colour.zefiro)).toBe('#3a5a78'); // read by the game itself
    await N.until(() => { const l = window.__w.game.duo.link.letters.map((x) => x.t); return l.includes('أنتظرچ') && l.includes('قبل ما يضيع'); }); await R.until(() => window.__w.game.duo.link.letters.at(-1).st !== 'wait');
    expect(await main(R)).toEqual(his); expect(await L(N, () => window.__w.game.duo.link.role)).toBe('anji');
  }, 240000);

  it('she needs nobody’s yes inside: with his game closed she enters, moves, writes and copies', async () => {
    const url = R.p.url().split('#')[0]; await R.p.goto('about:blank'); await N.until(() => !window.__w.game.duo.link.theirs().on);
    await X.world(N).catch(async () => { await N.until(() => window.__w.game.duo.on && window.__w.game.freeOn); }); const p0 = await N.ev(() => [window.__w.game.me.x, window.__w.game.me.z]);
    await N.ev(() => document.activeElement?.blur()); await N.p.keyboard.down('KeyW'); await N.until((p) => Math.hypot(window.__w.game.me.x - p[0], window.__w.game.me.z - p[1]) > 1, p0); await N.p.keyboard.up('KeyW');
    await N.ev(() => window.__w.game.duo.link.write('مشيت وحدي')); await N.until(() => window.__w.game.duo.link.letters.at(-1).st === 'sent'); expect(await N.ev(() => window.__w.game.duo.vault.run())).toBe('ok');
    await R.p.goto(url); await R.p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); await R.until(() => window.__w.game.duo.link.letters.at(-1)?.t === 'مشيت وحدي');
  }, 240000);

  it('she leaves by her own hand, and her place stays', async () => {
    expect(await N.ev(() => window.__w.game.duo.on)).toBe(true); await open(N, 'pair'); await press(N, 'askleavepair'); await press(N, 'leavepair'); await N.until(() => !window.__w.game.duo.on && window.__w.game.inMenu); await N.p.waitForSelector('.w-ph-body.is-pair .is-bad:has-text("طلعتِ من حديقة أنجي")'); // from inside the shared world: she is back where she entered from (the opening menu), and the phone says why
     await R.until(() => window.__w.game.duo.link.door.left && window.__w.game.duo.link.paired); await open(R, 'pair'); expect(await text(R)).not.toContain('طلعت من تلفونها'); /* his page was opened again above: the panel is shut */ await R.p.fill('form[data-f="enter"] [name="t"]', PANEL); await R.p.click('form[data-f="enter"] [type="submit"]'); await R.p.waitForSelector('.w-ph-body :text("طلعت من تلفونها")'); await press(N, 'askwipe'); await press(N, 'wipe'); await N.until(() => window.__w.game.duo.link.letters.length === 0); expect(await N.p.$('[data-a="askwipe"]')).toBe(null); /* the old letters can still be erased from a phone that is out */ expect(X.host.kv.get('state').saves.anji.game).toBeTruthy();
  }, 60000);

  it('nothing went wrong in either page', async () => { await eventually(() => true); expect(X.errors).toEqual([]); });
});
