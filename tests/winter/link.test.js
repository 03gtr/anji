// @vitest-environment node
/** Two real clients (duo/link.js) against the real room over real sockets on this computer: pairing, sealed letters, a line that breaks. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startHost } from '../../server/pair/host.mjs';
import { createLink } from '../../src/game/winter/duo/link.js';
import { memoryBox } from '../../src/game/winter/duo/box.js';
import { macOf, newDevice, newToken, numberOf, open, printOf, readLink, seal } from '../../src/game/winter/duo/keys.js';

const CODE = 'local-owner-code-for-tests';
let host, links;
beforeEach(async () => { host = await startHost(); links = []; });
afterEach(async () => { links.forEach((l) => l.stop()); await host.stop(); });
const until = async (f, what = 'it', ms = 8000) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) throw new Error(`waited for ${what}`); await new Promise((r) => setTimeout(r, 10)); } };
const client = async (box = memoryBox()) => { const l = createLink({ server: host.url, box, page: 'https://game.example/' }); links.push(l); await l.start(); l.box = box; return l; };
const WORDS = 'ثلج وفانوس ٧';
/** His panel opens with a password he chooses; without it he can invite nobody and let nobody in. */
const unlocked = async (r) => { expect(await r.panelSet(WORDS)).toBe('ok'); return r; };
const owner = async () => { const r = await client(); await r.asOwner(CODE); await until(() => r.state === 'on', 'his line'); return unlocked(r); };
/** Both screens show the same number, and he presses yes to the device he sees. */
const yes = (r, a) => { expect(r.claim.number).toBe(a.number); return r.approve(r.claim.sign); };
async function pair() {
  const r = await owner(), a = await client(), v = await r.newInvite();
  await until(() => host.kv.get('state').invite, 'the invitation'); await a.accept(v.link);
  await until(() => a.number && r.claim, 'the number'); expect(await yes(r, a)).toBe('ok');
  await until(() => a.paired && r.paired, 'the pair');
  return { r, a };
}

describe('pairing two devices', () => {
  it('link, number, pair; the room never saw the link’s secret', async () => {
    const r = await owner(), a = await client(), v = await r.newInvite(); await until(() => host.kv.get('state').invite);
    expect(readLink(v.link).token).toHaveLength(43); expect(JSON.stringify([...host.kv])).not.toContain(readLink(v.link).token);
    await a.accept(v.link); await until(() => a.number && r.claim);
    expect(a.number).toMatch(/^\d{6}$/); expect(r.claim.number).toBe(a.number); expect(await r.approve('some-other-device')).toBe('gone'); await new Promise((q) => setTimeout(q, 100)); expect(a.paired).toBe(false);
    expect(await r.approve(r.claim.sign)).toBe('ok'); await until(() => a.paired && r.paired); expect([a.role, r.role]).toEqual(['anji', 'ryan']);
  });
  it('his panel: a weak word is refused here, the right one opens it, and a page opened again asks for it', async () => {
    const r = await client(); await r.asOwner(CODE); await until(() => r.state === 'on'); expect(r.panel.set).toBe(false); expect(await r.newInvite()).toBeNull();
    for (const w of ['short', 'aaaaaaaaaa', 'someone@example.com', '']) expect(await r.panelSet(w), w).toBe('weak'); expect(r.panel.set).toBe(false);
    expect(await r.panelSet(WORDS)).toBe('ok'); expect(JSON.stringify([...host.kv])).not.toContain(WORDS); r.panelShut(); expect(r.panelOn()).toBe(false); expect(r.unpair()).toBe(false); expect(await r.newInvite()).toBeNull(); expect(host.kv.get('state').invite).toBeNull();
    expect(await r.panelOpen('كلمة ثانية')).toBe('wrong'); expect(r.panelOn()).toBe(false); r.stop(); const again = await client(r.box); await until(() => again.state === 'on'); expect(again.panelOn()).toBe(false); expect(await again.panelOpen(WORDS)).toBe('ok'); expect(await again.newInvite()).toBeTruthy();
    expect(JSON.stringify([await again.box.get('who'), await again.box.get('invite')])).not.toContain(WORDS); again.panelShut(); expect(await again.panelReset('not the code')).toBe('code'); expect(await again.panelReset(CODE)).toBe('ok'); expect(again.panel.set).toBe(false);
  });
  it('his panel stays open over a broken line, without asking him again', async () => {
    const r = await owner(); host.conns().find((c) => c.meta.who === 'ryan').cut(); await until(() => r.state !== 'on'); expect(r.panelOn()).toBe(true); await until(() => r.state === 'on'); const v = await r.newInvite(); expect(v).toBeTruthy(); await until(() => host.kv.get('state').invite, 'the room took it'); expect(r.panelOn()).toBe(true);
  });
  it('a link opened, or the owner’s code typed, before this device has read what it remembers: neither is lost', async () => {
    const r = await owner(), v = await r.newInvite(); await until(() => host.kv.get('state').invite);
    // a phone whose storage answers late: the page asks while it is still reading
    const slow = (box, ms = 60) => ({ ...box, get: async (k) => { await new Promise((q) => setTimeout(q, ms)); return box.get(k); } }), early = (box) => { const l = createLink({ server: host.url, box: slow(box), page: 'https://game.example/' }); links.push(l); return l; };
    const a = early(memoryBox()), seen = a.look(v.link); await new Promise((q) => setTimeout(q, 20)); a.start(); expect(await seen).toBe('ok');
    const b = early(memoryBox()); b.start(); expect(await b.accept(v.link)).toBe(true); await until(() => b.number && r.claim, 'her yes'); expect(await yes(r, b)).toBe('ok'); await until(() => b.paired && r.paired);
    const mine = memoryBox(); for (const k of ['me', 'who']) await mine.put(k, await r.box.get(k)); r.stop(); const again = early(mine); again.start(); expect(await again.look(v.link)).toBe('already'); // his own device, before it knew that it is his
  });
  it('no yes, no pair: he says no and the link is over for good', async () => {
    const r = await owner(), a = await client(), v = await r.newInvite(); await until(() => host.kv.get('state').invite); await a.accept(v.link); await until(() => a.number && r.claim);
    const { sign } = r.claim; await r.refuse(); await until(() => a.problem === 'refused'); expect(a.paired).toBe(false); expect(await r.approve(sign)).toBe('gone');
    const b = await client(); await b.accept(v.link); await until(() => b.problem === 'invite'); expect(host.kv.get('state').devices.anji).toBeUndefined();
  });
  it('somebody else who took the link first shows another number than hers would be, and she is told that the link is used', async () => {
    const r = await owner(), thief = await client(), a = await client(), v = await r.newInvite(); await until(() => host.kv.get('state').invite); await thief.accept(v.link); await until(() => thief.number && r.claim);
    await a.accept(v.link); await until(() => a.problem === 'invite'); expect(a.number).toBeNull(); await r.refuse(); await until(() => thief.problem === 'refused'); expect(r.paired).toBe(false);
  });
  it('a wrong owner’s code, a used link, a broken link and one’s own link each say so', async () => {
    const x = await client(); await x.asOwner('not-the-owner-code'); await until(() => x.problem === 'code');
    const { r } = await pair(); expect(await r.newInvite()).toBeNull();
    const y = await client(); expect(await y.accept('https://game.example/#sg-short')).toBe(false); expect(y.problem).toBe('link');
    await y.accept(`https://game.example/#sg-${newToken()}.${'0'.repeat(32)}`); await until(() => y.problem === 'invite'); expect(y.role).toBeNull();
  });
  it('a room that hands over other keys than the link’s is not believed', async () => {
    const r = await owner(), a = await client(), v = await r.newInvite(); await until(() => host.kv.get('state').invite);
    await a.accept(v.link.replace(/\.[0-9a-f]{32}$/, `.${'a'.repeat(32)}`)); await until(() => a.problem === 'keys'); expect(a.number).toBeNull();
  });
  it('keys that change behind their backs stop everything', async () => {
    const { a } = await pair(), evil = await newDevice(), s = host.kv.get('state'); s.devices.ryan.box = evil.pub.box; host.kv.set('state', s); host.forget();
    await until(() => a.state === 'changed', 'the alarm'); const l = await a.write('سر'); await new Promise((q) => setTimeout(q, 150)); expect(l.st).toBe('wait'); expect([...host.kv.keys()]).toEqual(['state']);
  });
  it('survives closing the page, and a new phone means a new link', async () => {
    const { r, a } = await pair(); a.stop(); const back = await client(a.box); await until(() => back.paired); expect(back.role).toBe('anji');
    r.unpair(); await until(() => back.problem === 'unpaired' && !back.role); await until(() => !r.paired && r.state === 'on'); const v = await r.newInvite(), b = await client(); await until(() => host.kv.get('state').invite); await b.accept(v.link); await until(() => b.number && r.claim); await yes(r, b); await until(() => b.paired);
  });
  it('opened twice, the newer page has it and the older says where it went', async () => { const { a } = await pair(), two = await client(a.box); await until(() => two.state === 'on' && a.state === 'elsewhere'); a.here(); await until(() => a.state === 'on' && two.state === 'elsewhere'); });
});

describe('looking at an invitation and saying no', () => {
  it('a look spends nothing and makes no key; the device that made the link is recognised', async () => {
    const r = await owner(), v = await r.newInvite(), a = await client(); await until(() => host.kv.get('state').invite);
    expect(await a.look(v.link)).toBe('ok'); expect(a.invited.link).toBe(v.link); expect(await a.box.get('me')).toBeUndefined(); expect(a.state).toBe('off');
    expect(await a.look(v.link.replace(/\.[0-9a-f]{32}$/, `.${'a'.repeat(32)}`))).toBe('keys'); expect(a.invited).toBeNull();
    expect(await a.look('https://x/#nothing')).toBe('link'); await a.accept(v.link); await until(() => a.number && r.claim);
  });
  it('a no reaches him, ends the link, and leaves nothing on her device', async () => {
    const r = await owner(), v = await r.newInvite(), a = await client(); let told = 0; r.on('declined', () => told++); await until(() => host.kv.get('state').invite);
    expect(await a.look(v.link)).toBe('ok'); expect(await a.decline(v.link)).toBe('ok'); await until(() => told === 1); expect(r.invite).toBeNull(); expect(r.declined).toBeGreaterThan(0); expect(await a.box.get('me')).toBeUndefined();
    expect(await a.look(v.link)).toBe('invite'); const w = await r.newInvite(); expect(r.declined).toBe(0); await until(() => host.kv.get('state').invite); await a.accept(w.link); await until(() => a.number && r.claim); await yes(r, a); await until(() => a.paired);
  });
});

describe('letters', () => {
  it('arrive, are marked, and the room holds nothing readable or anything at all afterwards', async () => {
    const { r, a } = await pair(); const seen = []; const put = host.kv.set.bind(host.kv); host.kv.set = (k, v) => { seen.push(JSON.stringify(v)); return put(k, v); };
    const l = await r.write('الجو بارد، بس چاي أمي حار'); await until(() => a.letters.length === 1); expect(a.letters[0].t).toBe('الجو بارد، بس چاي أمي حار');
    await until(() => r.letters.find((x) => x.id === l.id).st === 'got'); await a.seen(); await until(() => r.letters[0].st === 'read'); expect(seen.join()).not.toContain('بارد'); expect([...host.kv.keys()]).toEqual(['state']);
  });
  it('read with no network: he hears of it when the line is back, and once', async () => {
    const { r, a } = await pair(); const l = await r.write('هلا'); await until(() => a.letters.length === 1 && r.letters[0].st === 'got');
    host.conns().find((c) => c.meta.who === 'anji').cut(); await until(() => a.state !== 'on'); await a.seen(); expect(a.letters[0].owe).toBe('read'); await until(() => r.letters.find((x) => x.id === l.id).st === 'read'); await until(() => !a.letters[0].owe); await until(() => !host.kv.get('state').notes.ryan.read?.length);
  });
  it('taken back with no network, it is taken back when the line returns', async () => {
    const { r, a } = await pair(); const l = await r.write('غلط'); await until(() => a.letters.length === 1); host.conns().find((c) => c.meta.who === 'ryan').cut(); await until(() => r.state !== 'on'); await r.remove(l.id, true); await r.wipe();
    await until(() => a.letters[0].gone); await until(() => !r.letters.some((x) => x.owe));
  });
  it('an old sealed copy sent again by the room is not a new letter, also after everything was wiped', async () => {
    const { r, a } = await pair(); let old = null; const put = host.kv.set.bind(host.kv); host.kv.set = (k, v) => { if (k.startsWith('l:anji:')) old = structuredClone(v); return put(k, v); };
    await r.write('أول'); await until(() => a.letters.length === 1); const back = () => host.conns().find((c) => c.meta.who === 'anji').send({ t: 'letter', ...old, seq: 999, at: Date.now() });
    back(); await a.idle(); expect(a.letters).toHaveLength(1); await a.wipe(); back(); await a.idle(); await new Promise((q) => setTimeout(q, 60)); await a.idle(); expect(a.letters).toHaveLength(0);
    a.stop(); const b = await client(a.box); await until(() => b.state === 'on'); back(); await new Promise((q) => setTimeout(q, 80)); expect(b.letters).toHaveLength(0); await r.write('ثاني'); await until(() => b.letters.length === 1); expect(b.letters[0].t).toBe('ثاني');
  });
  it('says free, busy or away as the person chose, on the other device', async () => { const { r, a } = await pair(); a.status('busy'); await until(() => r.theirs().as === 'busy'); expect(a.as()).toBe('busy'); a.eyes(false); a.status('free'); await until(() => r.theirs().as === 'away'); a.stop(); await until(() => r.theirs().as === 'off'); });
  it('without read receipts he only knows that it arrived', async () => { const { r, a } = await pair(); await a.sharing({ read: false }); await r.write('هلا'); await until(() => a.letters.length); await a.seen(); await new Promise((q) => setTimeout(q, 150)); expect(r.letters[0].st).toBe('got'); });
  it('written with no line, they leave when it is back, once and in order', async () => {
    const { r, a } = await pair(); host.forget(); for (const t of ['واحد', 'اثنين', 'ثلاثة']) await r.write(t); expect(r.letters.every((l) => l.st === 'wait')).toBe(true);
    await until(() => a.letters.length === 3); expect(a.letters.map((l) => l.t)).toEqual(['واحد', 'اثنين', 'ثلاثة']); await until(() => r.letters.every((l) => l.st === 'got')); expect(a.letters).toHaveLength(3);
  });
  it('wait for somebody whose page is closed', async () => { const { r, a } = await pair(); a.stop(); await until(() => !r.online.anji.on); await r.write('من ترجعين'); await until(() => r.letters[0].st === 'sent'); const b = await client(a.box); await until(() => b.letters.length === 1); expect(b.letters[0].t).toBe('من ترجعين'); });
  it('taken back from both; removed from one', async () => { const { r, a } = await pair(); const l = await r.write('غلط'), k = await r.write('يبقى'); await until(() => a.letters.length === 2); await r.remove(l.id, true); await until(() => a.letters.find((x) => x.id === l.id).gone); expect(a.letters.find((x) => x.id === l.id).t).toBeUndefined(); await a.remove(k.id); expect(r.letters.find((x) => x.id === k.id).t).toBe('يبقى'); });
  it('one that was tampered with, or is somebody else’s, does not open', async () => {
    const R = await newDevice(), A = await newDevice(), X = await newDevice(), s = await seal(R, A.pub, 'letter', 'id-000001', { t: 'هلا' });
    expect((await open(A, R.pub, 'letter', 'id-000001', s)).t).toBe('هلا');
    for (const f of [() => open(A, X.pub, 'letter', 'id-000001', s), () => open(X, R.pub, 'letter', 'id-000001', s), () => open(A, R.pub, 'letter', 'id-000002', s), () => open(A, R.pub, 'where', 'id-000001', s), () => open(A, R.pub, 'letter', 'id-000001', `${s.slice(0, -3)}${s.endsWith('AAA') ? 'BBB' : 'AAA'}`)]) await expect(f()).rejects.toThrow();
    expect((await seal(R, A.pub, 'letter', 'i', { t: 'إي' })).length).toBe((await seal(R, A.pub, 'letter', 'i', { t: 'لا، مو اليوم، غير يوم' })).length); // lengths tell nothing
  });
});

describe('one world on two devices', () => {
  it('bodies pass, moves are decided once, a broken line repeats nothing', async () => {
    const { r, a } = await pair(); r.world('b1'); a.world('b1'); await until(() => r.theirs().world && a.theirs().world);
    const got = []; a.on('b', (b) => got.push(b)); r.body({ x: 1, z: 2, y: 3, r: 0, v: 1, s: 'world', p: 'stand', t: 1 }); await until(() => got.length); expect(got[0].x).toBe(1);
    host.forget(); const p = r.act({ do: 'mission', id: 'halves' }); expect((await p).ok).toBe(true); await until(() => a.doc.mission?.id === 'halves'); expect(host.kv.get('state').doc.mission.done).toEqual([]);
    expect((await a.act({ do: 'mission', id: 'star' })).why).toBe('busy');
  });
  it('a slow line still keeps order', async () => { const { r, a } = await pair(); host.delay(120); for (let i = 0; i < 5; i++) await r.write(`${i}`); await until(() => a.letters.length === 5); expect(a.letters.map((l) => l.t).join('')).toBe('01234'); });
  it('real places: only while shared, sealed, and gone when it stops', async () => {
    const { r, a } = await pair(), got = []; a.on('where', (p) => got.push(p)); await r.sendWhere({ x: 5 }); await new Promise((q) => setTimeout(q, 80)); expect(got).toHaveLength(0);
    r.whereOn(15); await until(() => a.where.ryan > 0); await r.sendWhere({ x: 5 }); await until(() => got.length); expect(got[0]).toEqual({ x: 5 }); r.whereOff(); await until(() => a.where.ryan === 0); await r.sendWhere({ x: 6 }); await new Promise((q) => setTimeout(q, 80)); expect(got).toHaveLength(1);
  });
});

describe('a room that lies', () => {
  const say = (who, m) => host.conns().find((c) => c.meta.who === who).send(m);
  it('cannot put other keys in the place of hers, before or after', async () => {
    const evil = (await newDevice()).pub, { r, a } = await pair(); say('ryan', { t: 'paired', mate: evil }); await until(() => r.state === 'changed', 'the alarm');
    expect(r.mate.sign).toBe(a.role && (await a.box.get('me')).pub.sign); await r.write('سر'); await new Promise((q) => setTimeout(q, 150)); expect(a.letters).toHaveLength(0);
    r.stop(); const back = await client(r.box); await until(() => back.state === 'on' && back.paired); expect(back.mate.box).toBe((await a.box.get('me')).pub.box); // her real keys again: all is well
  });
  it('cannot make him take a device whose number he never typed', async () => { const r = await owner(); say('ryan', { t: 'paired', mate: (await newDevice()).pub }); await until(() => r.state === 'changed'); expect([r.paired, r.mate]).toEqual([false, null]); });
  it('cannot give her a number his device did not sign for her, nor try many keys on him', async () => {
    const r = await owner(), v = await r.newInvite(), { token } = readLink(v.link), print = await printOf((await r.box.get('me')).pub); await until(() => host.kv.get('state').invite);
    const ask = async () => { const k = (await newDevice()).pub; say('ryan', { t: 'claim', claim: { ...k, mac: await macOf(token, k, print) } }); await r.idle(); await new Promise((q) => setTimeout(q, 30)); await r.idle(); return r.claim; };
    const seen = []; for (let i = 0; i < 3; i++) seen.push((await ask()).n); expect(new Set(seen).size).toBe(3); expect(await ask()).toBeNull(); expect(r.invite).toBeNull();
    const w = await r.newInvite(), a = await client(); await until(() => host.kv.get('state').invite); await a.accept(w.link); await until(() => a.number); const c = host.conns().find((x) => x.meta.claiming); c.send({ t: 'claimed', mate: (await r.box.get('me')).pub, n: newToken(), sig: host.kv.get('state').claim.sig }); await until(() => a.problem === 'keys'); expect(a.number).toBeNull();
  });
  it('cannot switch her place on, and a yes ends with the page or the word, not when the room says so', async () => {
    const { r, a } = await pair(), got = []; r.on('where', (p) => got.push(p)); const on = { ryan: 0, anji: Date.now() + 9e6 };
    say('anji', { t: 'where-state', where: on }); await a.idle(); await a.sendWhere({ la: 1, lo: 2 }); expect(a.where.anji).toBe(0);
    expect(a.whereOn(15)).toBe(true); await until(() => a.where.anji > 0); await a.sendWhere({ la: 3, lo: 4 }); await until(() => got.length === 1);
    // the line breaks, and the no is said while it is broken
    host.conns().find((c) => c.meta.who === 'anji').cut(); await until(() => a.state !== 'on'); a.whereOff(); await until(() => a.state === 'on'); await until(() => !host.kv.get('state').where.anji, 'taken back'); await a.sendWhere({ la: 5, lo: 6 });
    // the page is closed in the middle of it
    a.whereOn(240); await until(() => host.kv.get('state').where.anji); host.conns().find((c) => c.meta.who === 'anji').cut(); a.whereOff = () => {}; a.stop(); const b = await client(a.box); await until(() => b.state === 'on'); await until(() => !host.kv.get('state').where.anji, 'taken back again'); await b.sendWhere({ la: 7, lo: 8 });
    await new Promise((q) => setTimeout(q, 100)); expect(got.map((p) => p.la)).toEqual([3]);
  });
  it('a letter that cannot be read safely now is not thrown away', async () => {
    const { r, a } = await pair(); r.stop(); const w = await r.box.get('who'); await r.box.put('who', { ...w, mate: { ...w.mate, box: (await newDevice()).pub.box } }); await a.write('باقية'); await until(() => a.letters[0].st === 'sent');
    const c = await client(r.box); await until(() => c.state === 'changed'); await new Promise((q) => setTimeout(q, 150)); expect(c.letters).toHaveLength(0); expect([...host.kv.keys()].filter((k) => k.startsWith('l:'))).toHaveLength(1);
    say('ryan', { t: 'letter', id: '"><b>', seq: 1, at: 1, ct: 'QUJD' }); await c.idle(); expect(c.letters).toHaveLength(0);
  });
  it('his yes counts even if the line breaks before the answer', async () => {
    const r = await owner(), a = await client(), v = await r.newInvite(); await until(() => host.kv.get('state').invite); await a.accept(v.link); await until(() => a.number && r.claim);
    const c = host.conns().find((x) => x.meta.who === 'ryan'), send = c.send; c.send = (m) => { if (m.t === 'paired') c.cut(); else send(m); }; await yes(r, a); await until(() => a.paired && r.paired && r.state === 'on');
  });
});

it('the number depends on every key, so nobody in between can keep it the same', async () => {
  const t = newToken(), R = await newDevice(), A = await newDevice(), X = await newDevice(), n = await numberOf(t, R.pub, A.pub);
  expect(await numberOf(t, R.pub, A.pub)).toBe(n); expect(new Set([n, await numberOf(t, X.pub, A.pub), await numberOf(t, R.pub, X.pub), await numberOf(newToken(), R.pub, A.pub)]).size).toBeGreaterThan(2);
  expect(await macOf(t, A.pub, await printOf(R.pub))).not.toBe(await macOf(t, X.pub, await printOf(R.pub)));
});

describe('what the review of 2026-12-23 found', () => {
  const state = () => host.kv.get('state'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  it('her yes counts though the answer to it never reached her', async () => {
    const r = await owner(), v = await r.newInvite(); await until(() => state().invite);
    let cut = 0; class Broken extends WebSocket { set onmessage(f) { super.onmessage = (e) => { if (/"claimed"/.test(e.data) && !cut++) { this.close(); return; } f(e); }; } }
    const a = createLink({ server: host.url, box: memoryBox(), page: 'https://game.example/', Socket: Broken }); links.push(a); await a.start(); await a.accept(v.link);
    await until(() => a.number && r.claim, 'the number, on the second line'); expect(cut).toBeGreaterThan(0); expect(await yes(r, a)).toBe('ok'); await until(() => a.paired && r.paired);
    // and somebody else's device with the same link gets nothing by saying it again
    const x = await client(); await x.accept(v.link); await until(() => x.problem === 'invite');
  });
  it('a seat is free again when she reloaded and did not come back into the world', async () => {
    const { r, a } = await pair(); r.world('b'); a.world('b'); await until(() => r.theirs().world && a.theirs().world);
    expect((await a.act({ do: 'seat', car: 'gtr', seat: 'driver' })).ok).toBe(true); a.stop(); await until(() => state().left.anji, 'the leaving'); const b = await client(a.box); await until(() => b.state === 'on');
    expect(state().left.anji).toBeTruthy(); // still counted as gone from the world: the room lets go of the seat when the time is up
  });
  it('a letter this device could not write down is not confirmed, and comes again', async () => {
    const { r, a } = await pair(), keepIt = a.box.keep; let broken = true; a.box.keep = async (l) => { if (broken) throw new Error('no room'); return keepIt(l); };
    const l = await r.write('ما تضيع'); await wait(120); const held = () => [...host.kv.keys()].filter((k) => k.startsWith('l:')).length;
    host.conns().find((c) => c.meta.who === 'anji').cut(); await until(() => a.state !== 'on'); a.nudge(); await until(() => a.state === 'on'); await wait(120);
    expect(held()).toBe(1); expect(r.letters.find((x) => x.id === l.id).st).toBe('sent'); expect(a.letters).toHaveLength(0);
    broken = false; a.stop(); const b = await client(a.box); await until(() => b.letters.length === 1); await until(() => r.letters.find((x) => x.id === l.id).st === 'got'); expect(held()).toBe(0);
  });
  it('taken back while a screen full is being marked as read, it stays taken back; and the page is told once', async () => {
    const { r, a } = await pair(); let x; for (let i = 0; i < 20; i++) x = await r.write(`m${i}`); await until(() => r.letters.every((l) => l.st === 'got'));
    const keepIt = a.box.keep; a.box.keep = async (l) => { await wait(3); return keepIt(l); }; let told = 0; const off = a.on('letters', () => { told++; });
    const p = Promise.all([a.seen(), a.seen(), a.seen()]); await r.remove(x.id, true); await p; expect(told).toBeLessThanOrEqual(2); off();
    await until(() => a.letters.find((l) => l.id === x.id).gone); await wait(150); expect(a.letters.find((l) => l.id === x.id)).toMatchObject({ gone: true }); expect((await a.box.letters()).find((l) => l.id === x.id).t).toBeUndefined();
  });
  it('his page reloaded after the half hour still knows the link somebody said yes to in time', async () => {
    const r = await owner(), v = await r.newInvite(); await until(() => state().invite); const a = await client(); await a.accept(v.link); await until(() => a.number && r.claim);
    r.stop(); const i = await r.box.get('invite'); i.until = Date.now() - 1; await r.box.put('invite', i); const again = await client(r.box); await until(() => again.claim); expect(await again.approve(again.claim.sign)).toBe('panel'); expect(await again.panelOpen(WORDS)).toBe('ok'); expect(await yes(again, a)).toBe('ok'); await until(() => a.paired && again.paired);
  });
  it('giving up on a try with no network does not end the pair', async () => {
    const { r, a } = await pair(); a.stop(); const b = createLink({ server: 'ws://127.0.0.1:9/room', box: a.box, page: 'https://game.example/' }); links.push(b); await b.start(); expect(b.bound()).toBe(true); expect(b.paired).toBe(false);
    await b.giveUp(); b.stop(); expect((await a.box.get('who')).mate).toBeTruthy(); const c = await client(a.box); await until(() => c.paired && c.state === 'on'); expect(c.problem).toBe(null); expect(r.paired).toBe(true);
  });
  it('what waited in the room for his lost phone reaches the new one', async () => {
    const { r, a } = await pair(); r.stop(); await until(() => !a.theirs().on); const l = await a.write('للتلفون الجديد'); await until(() => a.letters[0].st === 'sent');
    const n = await client(); await n.asOwner(CODE, true); await until(() => n.state === 'on' && !a.paired); await unlocked(n); const v = await n.newInvite(); await until(() => state().invite); await a.accept(v.link); await until(() => a.number && n.claim); await yes(n, a);
    await until(() => n.letters.length === 1, 'the letter'); expect(n.letters[0]).toMatchObject({ id: l.id, t: 'للتلفون الجديد' }); await until(() => a.letters[0].st === 'got');
  });
  it('wiping loses nothing that arrives meanwhile', async () => {
    const { r, a } = await pair(); await r.write('قديمة'); await until(() => a.letters.length === 1);
    const put = a.box.put; a.box.put = async (k, v) => { if (k === 'spent') { await r.write('جديدة'); await wait(80); } return put(k, v); }; await a.wipe(); a.box.put = put;
    await until(() => a.letters.length === 1); expect(a.letters[0].t).toBe('جديدة'); expect((await a.box.letters()).map((l) => l.t)).toEqual(['جديدة']);
  });
  it('her page closed between her yes and the answer: opened again, it goes on by itself with the same link', async () => {
    const r = await owner(), v = await r.newInvite(); await until(() => state().invite); const box = memoryBox();
    class Deaf extends WebSocket { set onmessage(f) { super.onmessage = (e) => { if (!/"claimed"/.test(e.data)) f(e); }; } }
    const a = createLink({ server: host.url, box, page: 'https://game.example/', Socket: Deaf }); links.push(a); await a.start(); await a.accept(v.link); await until(() => state().claim, 'her yes in the room'); await wait(60); expect(a.number).toBeNull(); a.stop();
    const b = await client(box); await until(() => b.number && r.claim, 'the number after opening again'); expect(await yes(r, b)).toBe('ok'); await until(() => b.paired && r.paired);
  });
  it('a yes that was never heard is not repeated for ever: an ended link says so, once', async () => {
    const r = await owner(), v = await r.newInvite(); await until(() => state().invite); const box = memoryBox(), a = createLink({ server: 'ws://127.0.0.1:9/room', box, page: 'https://game.example/' }); links.push(a); await a.start(); await a.accept(v.link); a.stop(); await r.dropInvite(); await until(() => !state().invite);
    const b = await client(box); await until(() => b.problem === 'invite'); b.stop(); const d = await client(box); await wait(120); expect([d.state, d.role, d.problem]).toEqual(['off', null, null]);
  });
  it('taken back while it was still being sealed, its text never leaves the device', async () => {
    const { r, a } = await pair(), sent = [];
    const got = host.kv.set.bind(host.kv); host.kv.set = (k, x) => { if (k.startsWith('l:')) sent.push(k); return got(k, x); };
    const keepIt = r.box.keep; let go; const gate = new Promise((ok) => { go = ok; }); let first = true; r.box.keep = async (l) => { await keepIt(l); if (first) { first = false; go(l.id); } };
    const w = r.write('غلطة'), id = await gate; await r.remove(id, true); await w; await until(() => !r.letters.some((l) => l.owe), 'the word that it was taken back'); await wait(120);
    expect(sent).toEqual([]); expect(a.letters.filter((l) => !l.gone)).toEqual([]); expect(r.letters.find((l) => l.id === id).gone).toBe(true);
  });
});

describe('the order of letters', () => {
  /** A line on which the room finds the letter with this place in the row too fast, once. */
  const hasty = (nth) => { let n = 0; return class extends WebSocket { send(raw) { let m = null; try { m = JSON.parse(raw); } catch { /* ping */ } if (m?.t === 'letter' && ++n === nth) return void setTimeout(() => this.onmessage?.({ data: JSON.stringify({ t: 'letter-no', id: m.id, why: 'slow' }) }), 5); super.send(raw); } }; };
  it('one the room found too fast is not overtaken by the ones after it', async () => {
    const { r, a } = await pair(); r.stop(); const b = createLink({ server: host.url, box: r.box, Socket: hasty(3) }); links.push(b); await b.start(); await until(() => b.state === 'on');
    const want = ['1', '2', '3', '4', '5', '6']; for (const t of want) await b.write(t); await until(() => a.letters.length === 6 && b.letters.every((l) => l.st === 'got')); expect(a.letters.map((l) => l.t)).toEqual(want); expect(b.letters.map((l) => l.t)).toEqual(want);
  });
  it('a long row written without a line arrives in order, and never jumps about on his own screen', async () => {
    const { r, a } = await pair(), want = Array.from({ length: 33 }, (_, i) => `${i + 1}`), seen = new Set(); r.lost(); for (const t of want) await r.write(t); r.on('letters', () => seen.add(r.letters.map((l) => l.t).join())); host.delay(5);
    await until(() => a.letters.length === 33 && r.letters.every((l) => l.st === 'got'), 'all of them', 15000); host.delay(0); expect(a.letters.map((l) => l.t)).toEqual(want); expect([...seen]).toEqual([want.join()]);
  }, 20000);
});

describe('a line that dies without a word', () => {
  const his = (who) => host.conns().filter((c) => c.meta.who === who), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  it('when the device says there is no network it is over at once, and what was written meanwhile arrives once', async () => {
    const { r, a } = await pair(); his('ryan')[0].mute(); await r.write('بالفراغ'); await wait(80); expect([r.state, a.letters.length]).toEqual(['on', 0]); // nobody told this page
    r.lost(); expect(r.state).toBe('connecting'); await until(() => r.state === 'on'); await until(() => r.letters[0].st === 'got'); expect(a.letters.map((l) => l.t)).toEqual(['بالفراغ']);
  });
  it('a page that comes back asks the old line for a word: a dead one is left, a living one stays', async () => {
    const { r, a } = await pair(); r.stop(); const b = createLink({ server: host.url, box: r.box, beat: 250 }); links.push(b); await b.start(); await until(() => b.state === 'on'); const mine = his('ryan')[0]; let lost = 0; b.on('lost', () => { lost++; });
    b.nudge(); b.nudge(); await wait(400); expect([lost, his('ryan')[0] === mine]).toEqual([0, true]); mine.mute(); b.nudge(); await until(() => lost === 1, 'the silence to be noticed', 2000); await until(() => b.state === 'on' && a.theirs().on); expect(his('ryan').some((c) => c !== mine)).toBe(true);
  });
});

describe('what a mark under a letter is worth', () => {
  const held = () => [...host.kv.keys()].filter((k) => k.startsWith('l:')).length, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  it('«delivered» goes out only after the letter is written down on the other device', async () => {
    const { r, a } = await pair(), order = [], keepIt = a.box.keep; a.box.keep = async (l) => { await wait(60); await keepIt(l); order.push('stored'); };
    const c = host.conns().find((x) => x.meta.who === 'ryan'), send = c.send; c.send = (m) => { if (m.t === 'got') order.push('delivered'); send(m); };
    await r.write('ترتيب'); await until(() => r.letters[0].st === 'got'); expect(order).toEqual(['stored', 'delivered']); expect((await a.box.letters())[0].t).toBe('ترتيب');
  });
  it('the old phone gets nothing after the move: no line, no letter, no way back in', async () => {
    const { r, a } = await pair(); await a.write('قبل'); await until(() => r.letters.length === 1); const old = r.box; r.stop();
    const n = await client(); await n.asOwner(CODE, true); await until(() => n.state === 'on'); await unlocked(n); const v = await n.newInvite(); await until(() => host.kv.get('state').invite); await a.accept(v.link); await until(() => a.number && n.claim); await yes(n, a); await until(() => a.paired && n.paired);
    const back = await client(old); await until(() => back.problem === 'replaced'); await a.write('بعد'); await until(() => n.letters.some((l) => l.t === 'بعد')); expect([back.role, back.mate, back.paired]).toEqual([null, null, false]); expect(back.letters.map((l) => l.t)).toEqual(['قبل']); expect(await back.write('أنا القديم')).toBeNull();
    // and what she wrote to the new phone is not sealed for the old one
    expect(a.mate.box).toBe((await n.box.get('me')).pub.box);
  });
  it('whatever breaks and in whatever order, both end with the same letters: none twice, none back, none marked wrongly', async () => {
    let seed = 20261223; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
    const { r, a } = await pair(), D = [r, a], back = new Set(), all = new Map();
    for (const d of D) { const keepIt = d.box.keep; d.box.keep = async (l) => { if (rnd(3) === 0) await wait(rnd(4)); return keepIt(l); }; }
    for (let i = 0; i < 140; i++) {
      const d = D[rnd(2)], k = rnd(10);
      if (k < 5) { const l = await d.write(`n${i}`); all.set(l.id, { t: l.t, by: d.role }); } else if (k < 7) { const mine = d.letters.filter((l) => l.me && !l.gone); if (mine.length) { const l = mine[rnd(mine.length)]; back.add(l.id); void d.remove(l.id, true); } } else if (k < 8) void d.seen(); else if (k < 9) host.conns().find((c) => c.meta.who === d.role)?.cut(); else await wait(rnd(25));
      if (i === 70) host.forget();
    }
    const calm = async () => { for (const d of D) { d.nudge(); await d.seen(); } return D.every((d) => d.state === 'on' && !d.letters.some((l) => l.owe || ['wait', 'sent', 'full'].includes(l.st) && l.me && !l.gone)) && !held(); };
    await until(calm, 'both to be quiet', 25000); await wait(150); await until(calm, 'both to be quiet still', 5000);
    for (const d of D) {
      expect(new Set(d.letters.map((l) => l.id)).size).toBe(d.letters.length); expect(await d.box.letters()).toHaveLength(d.letters.length);
      for (const [id, { t, by }] of all) { const l = d.letters.find((x) => x.id === id); if (back.has(id)) { expect(l === undefined || (l.gone && l.t === undefined), `${id} came back`).toBe(true); continue; } expect(l, `${t} is missing at ${d.role}`).toBeTruthy(); expect([l.t, l.me]).toEqual([t, by === d.role]); if (l.me) expect(l.st).toBe('read'); }
    }
    expect(back.size).toBeGreaterThan(5); expect(all.size).toBeGreaterThan(40);
  }, 60000);
});

describe('what the review before the release found', () => {
  it('her place is not sent again by itself after a line that broke: the yes was for that line', async () => {
    const { r, a } = await pair(); const got = []; r.on('where', (p) => got.push(p)); expect(a.whereOn(240)).toBe(true); await until(() => a.where.anji > 0 && r.where.anji > 0); await a.sendWhere({ la: 1, lo: 1 }); await until(() => got.length === 1);
    a.lost(); await until(() => r.where.anji === 0, 'his page to hear that it ended'); await until(() => a.state === 'on'); expect(a.where.anji).toBe(0); await a.sendWhere({ la: 2, lo: 2 }); await new Promise((q) => setTimeout(q, 150)); expect(got).toHaveLength(1);
  });
  it('«go on here» goes on with what the other page wrote down meanwhile', async () => {
    const { r, a } = await pair(), two = await client(a.box); await until(() => a.state === 'elsewhere'); await r.write('بالصفحة الثانية'); await until(() => two.letters.length === 1); expect(a.letters).toHaveLength(0);
    await two.wipe(); await r.write('بعدها'); await until(() => two.letters.length === 1); await a.here(); await until(() => a.state === 'on'); expect(a.letters.map((l) => l.t)).toEqual(['بعدها']);
  });
  it('a letter nobody fetched for thirty days no longer says «sent», and can be sent again', async () => {
    const { r, a } = await pair(); a.stop(); await until(() => !r.theirs().on); const l = await r.write('سلام'); await until(() => r.letters[0].st === 'sent'); const k = [...host.kv.keys()].find((x) => x.startsWith('l:anji:')), v = host.kv.get(k); host.kv.set(k, { ...v, at: v.at - 31 * 86400000 });
    await host.room.alarm(); await until(() => r.letters[0].st === 'full', 'the word that it is gone'); await r.retry(l.id); await until(() => r.letters[0].st === 'sent'); const b = await client(a.box); await until(() => b.letters.length === 1); expect(b.letters[0].t).toBe('سلام');
  });
});

describe('what the review of his panel found', () => {
  const invited = () => until(() => host.kv.get('state')?.invite, 'the invitation'), nap = (ms) => new Promise((q) => setTimeout(q, ms));
  const asks = async (r) => { const v = await r.newInvite(), a = await client(); await invited(); await a.accept(v.link); await until(() => a.number && r.claim, 'her yes'); return { v, a }; };
  it('a link that is used up is not shown to him as good: after his no, and after the ten minutes', async () => {
    const r = await owner(); await asks(r); await r.refuse(); expect(r.invite).toBeNull(); await until(() => !r.claim); await nap(50); expect(r.invite).toBeNull(); expect(await r.box.get('invite')).toBeUndefined();
    await asks(r); const s = host.kv.get('state'); s.claim.until = Date.now() - 1; host.kv.set('state', s); host.forget(); await until(() => r.state === 'on' && !r.claim); await host.room.alarm(); await until(() => !r.invite && !r.claim, 'nothing left of it');
    expect(await r.newInvite()).toBeTruthy(); await invited(); await nap(50); expect(r.invite).toBeTruthy(); // and the next one stays
  });
  it('his yes while her line is down, before she heard that hers was taken: she comes in all the same', async () => {
    const r = await owner(), v = await r.newInvite(); await invited(); const box = memoryBox(), a = await client(box);
    const deaf = setInterval(() => { for (const c of host.conns()) if (!c.meta.who && !c.deaf) { c.deaf = true; const send = c.send; c.send = (m) => { if (m.t !== 'claimed') send(m); }; } }, 1);
    await a.accept(v.link); await until(() => r.claim, 'her yes'); a.stop(); clearInterval(deaf); expect((await box.get('who')).claiming.sent).toBe(false); expect(await r.approve(r.claim.sign)).toBe('ok'); await until(() => r.paired);
    const back = await client(box); await until(() => back.paired && back.state === 'on', 'her, back'); expect([back.role, back.problem]).toEqual(['anji', null]); await back.write('وصلت'); await until(() => r.letters.length === 1);
  });
  it('when her keys are not the agreed ones he is warned, and he can still open his panel and end it', async () => {
    const { r } = await pair(), evil = await newDevice(), s = host.kv.get('state'); s.devices.anji.box = evil.pub.box; host.kv.set('state', s); r.stop(); host.forget(); const again = await client(r.box); await until(() => again.state === 'changed', 'the alarm');
    expect(again.panel.set).toBe(true); expect(await again.panelOpen(WORDS)).toBe('ok'); expect(again.unpair()).toBe(true); await until(() => again.state === 'on' && !again.paired && !again.mate, 'the end of it'); expect(await again.newInvite()).toBeTruthy();
  });
  it('an invitation the room refused is not shown', async () => {
    const r = await owner(); for (let i = 0; i < 6; i++) { await r.newInvite(); await r.dropInvite(); } await r.newInvite(); await until(() => r.problem === 'often'); expect(r.invite).toBeNull(); expect(await r.box.get('invite')).toBeUndefined(); expect(host.kv.get('state').invite).toBeNull();
  });
  it('cancelled and made again in one breath, on a slow line: the new one stays, and is the one the room has', async () => {
    const r = await owner(); host.delay(80); await r.newInvite(); await nap(200); await r.dropInvite(); const v = await r.newInvite(); await nap(400); expect(r.invite?.link).toBe(v.link); host.delay(0); const a = await client(); expect(await a.look(v.link)).toBe('ok');
  });
  it('a refusal of something else takes no good link away', async () => {
    const r = await owner(), v = await r.newInvite(); await invited(); r.say({ t: 'panel-close' }); r.unpair(); await until(() => !r.panelOn()); await nap(50); expect(r.invite?.link).toBe(v.link);
  });
  it('cancelled with no line: the room hears of it with the next one', async () => {
    const r = await owner(), v = await r.newInvite(); await invited(); host.refuse(true); r.lost(); await r.dropInvite(); expect(host.kv.get('state').invite).toBeTruthy(); host.refuse(false); r.nudge(); await until(() => !host.kv.get('state').invite, 'cancelled there too'); const a = await client(); expect(await a.look(v.link)).toBe('invite');
  });
  it('a yes the room did not take is no yes later', async () => {
    const r = await owner(); await asks(r); r.say({ t: 'panel-close' }); expect(await r.approve(r.claim.sign)).toBe('ok'); await until(() => !r.panelOn()); await nap(50); expect((await r.box.get('who')).agreed).toBeNull(); expect(host.kv.get('state').devices.anji).toBeUndefined();
  });
  it('her phone shut out from a page that is no longer the open one: the order goes out at once', async () => {
    const { r, a } = await pair(), two = await client(r.box); await until(() => two.state === 'on' && r.state === 'elsewhere'); expect(await r.lock()).toBe(true); await until(() => a.role === null, 'her phone is out'); expect(host.kv.get('state').devices.anji.locked).toBeGreaterThan(0);
  });
});
