// @vitest-environment node
/**
 * The door and a new phone, as two people meet them: Ryan's page of who may come in, a request from a phone nobody knows,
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
/** From his page to her new phone, by hand. */
async function bring(name, o = {}) {
  await open(R, 'pair'); await press(R, 'replace'); await R.p.waitForSelector('.w-linkbox'); const link = await R.p.inputValue('.w-linkbox'); expect(link).toMatch(/#sg-/);
  const d = await X.device(name, { hash: `#${link.split('#')[1]}`, keep: true, w: 390, h: 844, ...o }); await d.p.waitForSelector('.w-card1.is-invite'); expect(await text(d)).toContain('إنتِ حرة');
  await d.p.click('text=أقبل الدعوة'); await d.p.waitForSelector('.w-code'); const n = await d.p.textContent('.w-code');
  await R.p.waitForSelector('[data-approve]'); expect(await text(R)).toContain('ينقفل فوراً'); expect(await R.p.textContent('.w-code')).toBe(n); await R.p.waitForTimeout(800); await R.p.click('[data-approve]'); await paired(d); return d;
}

describe.skipIf(!X)('the door is his, the garden is hers too' + noPair(), () => {
  beforeAll(async () => { [R, A] = await X.pair({ ryan: { keep: true }, anji: { keep: true, w: 390, h: 844 } });
    // «paired» is said after the device has written it down, and moves the door's page to the welcome: the key is made right after it
    for (const d of [R, A]) await d.until(() => window.__w.game.duo.vault.key); }, 200000);
  afterAll(async () => { await X?.stop(); });

  it('his page has the door; hers has a way to a new phone and a way out, and nothing of the door', async () => {
    await open(R, 'pair'); expect(await R.p.textContent('.w-ph-title')).toBe('لوحة ريان'); for (const a of ['replace', 'asklock', 'askunpair']) expect(await R.p.isEnabled(`[data-a="${a}"]`), a).toBe(true);
    await open(A, 'pair'); expect(await A.p.textContent('.w-ph-title')).toBe('ربط الجهازين'); for (const a of ['replace', 'asklock', 'lock', 'askunpair', 'unpair', 'invite', 'nowish']) expect(await A.p.$(`.w-ph-body [data-a="${a}"]`), a).toBe(null);
    for (const a of ['wish', 'askleavepair']) expect(await A.p.isEnabled(`[data-a="${a}"]`), a).toBe(true);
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

  it('a phone nobody knows asks; he is told, is warned that it may be anybody, and says no', async () => {
    N = await X.device('unknown', { w: 390, h: 844 }); await open(N, 'pair'); await press(N, 'wish'); await N.p.waitForSelector('text=الطلب انطلق'); expect(await L(N, () => window.__w.game.duo.link.role)).toBe(null);
    await open(R, 'home'); await R.p.waitForSelector('text=طلب تلفون جديد'); await R.p.click('.w-ph-body [data-go="pair"]'); await R.p.waitForSelector('[data-a="nowish"]'); expect(await text(R)).toContain('جهاز مو معروف');
    await press(R, 'nowish'); await R.until(() => !window.__w.game.duo.link.door.wish); expect(await R.p.$('[data-a="nowish"]')).toBe(null); await N.ctx.close(); expect(Object.keys(X.host.kv.get('state').devices)).toEqual(['ryan', 'anji']);
  }, 90000);

  it('a lost phone is shut out while it is open: its letters leave the screen, and his wait for her', async () => {
    await R.ev(() => window.__w.game.duo.link.write('قبل ما يضيع')); await A.until(() => window.__w.game.duo.link.letters.length === 1); expect(await A.ev(() => window.__w.game.duo.vault.run())).toBe('ok'); await open(A, 'chat'); await A.p.waitForSelector('text=قبل ما يضيع');
    // said with no line: the page does not claim it is done, and it is done when the line is back
    await open(R, 'pair'); await R.ctx.setOffline(true); await R.ev(() => window.__w.game.duo.link.lost()); X.host.refuse(true); await press(R, 'asklock'); await press(R, 'lock'); await R.p.waitForSelector('text=بعده ما انقفل'); expect(await R.p.$('text=انقفل تلفون أنجي.')).toBe(null); expect(await L(A, () => window.__w.game.duo.link.paired)).toBe(true);
    X.host.refuse(false); await R.ctx.setOffline(false); await R.ev(() => window.__w.game.duo.link.nudge()); await R.until(() => window.__w.game.duo.link.locked); await R.p.waitForSelector('text=انقفل تلفون أنجي.'); await A.until(() => window.__w.game.duo.link.role === null); await A.p.waitForSelector('text=هذا الجهاز انقفل من ريان'); expect(await text(A)).not.toContain('قبل ما يضيع'); expect(await A.p.$('[data-f="write"]')).toBe(null);
    expect((await main(A)).flags.who).toBe('anji'); // the game on it is still whole
    await A.p.reload(); await A.p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); await open(A, 'pair'); expect(await A.p.$('[data-f="accept"]')).toBeTruthy(); expect(await L(A, () => [window.__w.game.duo.link.role, window.__w.game.duo.link.letters.length])).toEqual([null, 0]);
    await open(R, 'chat'); await R.p.fill('[data-f="write"] textarea', 'أنتظرچ'); await R.p.click('.w-send'); await R.until(() => window.__w.game.duo.link.letters.at(-1).st === 'wait'); await R.p.waitForSelector('.w-tick[data-st="wait"]');
  }, 120000);

  it('she comes back on another phone: the same Anji, her game after her own yes, his letter waiting, his save untouched', async () => {
    await play(R, 'ryan'); const his = await main(R);
    N = await bring('anji new'); await R.p.waitForSelector('text=أنجي رجعت بتلفونها الجديد'); await N.until(() => window.__w.game.duo.vault.st === 'offer' && window.__w.game.duo.vault.key); expect(await main(N)).toBe(null);
    await N.p.waitForSelector('text=لگينا نسخة من لعبتچ'); await N.p.click('.w-ph-body [data-go="vault"]'); await N.p.waitForSelector('[data-a="copyback"]:not([disabled])'); const load = N.p.waitForEvent('load', { timeout: 30000 }); await press(N, 'copyback'); await N.p.waitForSelector('text=رجعت لعبتك كاملة'); await load;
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
    expect(await N.ev(() => window.__w.game.duo.on)).toBe(true); await open(N, 'pair'); await press(N, 'askleavepair'); await press(N, 'leavepair'); await N.until(() => !window.__w.game.duo.on && window.__w.game.inMenu); await N.p.waitForSelector('.w-ph-body.is-pair .is-bad:has-text("طلعتِ من العالم المشترك")'); // from inside the shared world: she is back where she entered from (the opening menu), and the phone says why
     await R.until(() => window.__w.game.duo.link.locked && window.__w.game.duo.link.paired); await open(R, 'pair'); expect(await text(R)).not.toContain('طلعت بإيدها'); /* his page was opened again above: the panel is shut */ await R.p.fill('form[data-f="enter"] [name="t"]', PANEL); await R.p.click('form[data-f="enter"] [type="submit"]'); await R.p.waitForSelector('.w-ph-body :text("طلعت بإيدها")'); await press(N, 'askwipe'); await press(N, 'wipe'); await N.until(() => window.__w.game.duo.link.letters.length === 0); expect(await N.p.$('[data-a="askwipe"]')).toBe(null); /* the old letters can still be erased from a phone that is out */ expect(X.host.kv.get('state').saves.anji.game).toBeTruthy();
  }, 60000);

  it('nothing went wrong in either page', async () => { await eventually(() => true); expect(X.errors).toEqual([]); });
});
