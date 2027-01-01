// @vitest-environment node
/**
 * The door is Ryan's, and everything behind it is hers as much as his: who may let a phone in or shut one out, a new phone
 * for the same Anji, and the sealed copy of her game that comes back on it. Real clients, the real room, real sockets.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startHost } from '../../server/pair/host.mjs';
import { createLink } from '../../src/game/winter/duo/link.js';
import { createVault, gather, isSecret, judge, KEPT, newSecret, pack, readSecret, showSecret, UNDO, unpack } from '../../src/game/winter/duo/vault.js';
import { memoryBox } from '../../src/game/winter/duo/box.js';
import { newDevice, sha, signed } from '../../src/game/winter/duo/keys.js';
import { createSaveManager, defaultState, SAVE_KEY, SAVE_VERSION } from '../../src/game/core/save.js';
import { createProgress, W_ALBUM, W_KEEPSAKE, W_KEY, W_SETTINGS } from '../../src/game/winter/play/save.js';
import { createS2Store, S2_KEY, S3_KEY } from '../../src/game/core/s2-store.js';
import { LOCAL_KEY } from '../../src/game/memories/registry.js';

const CODE = 'local-owner-code-for-tests', DAY = 86400000;
let host, links, vaults, ahead;
beforeEach(async () => { ahead = 0; host = await startHost({ now: () => Date.now() + ahead }); links = []; vaults = []; });
afterEach(async () => { vaults.forEach((v) => v.stop()); links.forEach((l) => l.stop()); await host.stop(); });
const until = async (f, what = 'it', ms = 8000) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) throw new Error(`waited for ${what}`); await new Promise((r) => setTimeout(r, 10)); } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const state = () => host.kv.get('state');
const shop = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) }; };
/** One phone: its keys, its letters, its saves. */
const phone = async ({ box = memoryBox(), store = shop() } = {}) => {
  const l = createLink({ server: host.url, box, page: 'https://game.example/' }); links.push(l);
  const v = createVault({ L: l, box, store }); vaults.push(v); await v.load(); await l.start();
  return Object.assign(l, { box, store, v });
};
const WORDS = 'ثلج وفانوس ٧';
const unlocked = async (r) => { expect(await r.panelSet(WORDS)).toBe('ok'); return r; };
const owner = async (o) => { const r = await phone(o); await r.asOwner(CODE); await until(() => r.state === 'on', 'his line'); return unlocked(r); };
/** She opens the one link: that is all, and the seat is hers with the keys in it. */
const linkOf1 = async (r) => { if (!r.panelOn()) expect(await r.panelOpen(WORDS)).toBe('ok'); /* a page opened again asks for his password again */ return (await until(() => r.invite?.ok && r.invite, 'the link')).link; };
const into = async (r, a) => { const link = await linkOf1(r); expect(await a.enter(link)).toBe('in'); await until(() => a.paired && a.state === 'on' && r.paired && !r.locked && r.mate?.sign === state().devices.anji.sign, 'the pair'); return link; };
/**
 * A pair from before the one link: her phone made its own keys. That is how the two of them may stand today, and the one
 * case where the keys of her seat change under everything that is on its way; the link's own keys stay the same on every phone.
 */
async function pair(o = {}) {
  const r = await owner(o.ryan), box = o.anji?.box ?? memoryBox(), k = await newDevice(); r.panelShut(); const s = state(); s.link = null; s.devices.anji = { id: k.id, sign: k.pub.sign, box: k.pub.box, at: Date.now() + ahead, in: 0 }; host.kv.set('state', s);
  await box.put('me', k); await box.put('who', { role: 'anji', mate: (await r.box.get('me')).pub, share: { read: true, typing: true } });
  r.mate = k.pub; await r.box.put('who', { ...(await r.box.get('who')), mate: k.pub }); host.forget(); r.nudge();
  const a = await phone({ ...o.anji, box }); await until(() => a.paired && r.paired && a.state === 'on' && r.state === 'on' && state().devices.anji.in, 'the pair, and the room has written down that she came'); return { r, a };
}
/** A pair that came together by the link. */
async function linked() { const r = await owner(), a = await phone(), link = await into(r, a); return { r, a, link }; }
/** A game that was really played: the main story, a season, the winter, the album. */
const played = (store, name, more = 0) => {
  const m = createSaveManager({ storage: store }), s = { ...defaultState(1000), flags: { who: name, more }, collected: [`${name}-1`, `${name}-2`] }; m.load(); expect(m.save(s).ok).toBe(true);
  const s2 = createS2Store({ storage: store }), d = s2.load(1000).state; d.flags.case = name; expect(s2.save(d).ok).toBe(true);
  const w = createProgress({ storage: store, owner: 1000 }); w.w.done = ['back', 'lanterns']; w.w.colour.zefiro = '#123456'; w.w.km.gtr = 42; expect(w.save().ok).toBe(true);
  store.setItem(W_ALBUM, JSON.stringify([{ src: 'data:image/jpeg;base64,QUJD', id: null, t: name, at: '' }])); store.setItem(W_SETTINGS, JSON.stringify({ quality: 'low' }));
};
const main = (store) => createSaveManager({ storage: store }).load().state;
const sealedAway = (who, slot = 'game') => state().saves[who][slot];
const backed = (p) => until(() => sealedAway(p.role) && p.v.st === 'on' && !p.v.busy && p.saves.game, 'the copy');

describe('only he opens and shuts the door', () => {
  it('she cannot make a link, stop one, shut out or end the pair, whatever her page sends', async () => {
    const { r, a } = await pair(), before = state().devices, link = state().link, refused = []; a.on('refused', (w) => refused.push(w));
    for (const m of [{ t: 'link', hash: '0'.repeat(64), sign: a.mate.sign, box: a.mate.box, keys: 'QUJD' }, { t: 'unlink' }, { t: 'invite', hash: '0'.repeat(64), again: true }, { t: 'lock' }, { t: 'unpair' }]) a.say(m);
    await until(() => refused.length === 5); expect(new Set(refused)).toEqual(new Set(['other'])); expect(state().devices).toEqual(before); expect(state().link).toEqual(link);
    expect(a.unpair()).toBe(false); expect(await a.lock()).toBe(false); expect(a.dropInvite()).toBe(false); expect(r.paired && a.paired).toBe(true);
  });
  it('and what is not the door asks nobody: she writes, moves, plays, decides and copies without a word from him', async () => {
    const { r, a } = await pair(); r.stop(); await until(() => !a.theirs().on);
    a.world('x'); await until(() => a.online.anji.world); expect(await a.act({ do: 'clock', day: 1, hour: 9 })).toMatchObject({ ok: true }); expect(await a.act({ do: 'seat', car: 'hers', seat: 'driver' })).toMatchObject({ ok: true });
    expect(await a.act({ do: 'prefer', k: 'snow', on: false })).toMatchObject({ ok: true }); expect(await a.act({ do: 'plan', k: 'walk', place: 'garden' })).toMatchObject({ ok: true }); await a.write('وحدي'); await until(() => a.letters[0].st === 'sent'); a.status('busy'); await until(() => a.as() === 'busy');
    played(a.store, 'anji'); expect(await a.v.run()).toBe('ok');
  });
  it('a stranger has no way to ask, and learns nothing: only the link opens', async () => {
    const x = await phone(), { r } = await pair(); let heard = 0; r.on('door', () => heard++);
    expect(await x.enter('https://game.example/#nothing')).toBe('link'); expect(await x.enter(`https://game.example/#sg-${'A'.repeat(43)}.${'0'.repeat(32)}`)).toBe('invite'); await pause(60); expect(heard).toBe(0); expect(x.role).toBeNull(); expect(Object.keys(state().devices)).toEqual(['ryan', 'anji']);
  });
  it('she may leave with her own phone, and that does not end the pair or lose her place', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); await a.v.run(); a.leave(); await until(() => a.role === null && r.locked); expect(a.problem).toBe('left'); expect(r.door.why).toBe('left'); expect(r.paired).toBe(true);
    expect(main(a.store).flags.who).toBe('anji'); expect(sealedAway('anji')).toBeTruthy(); const n = await phone(); await into(r, n); expect(n.role).toBe('anji');
  });
});

describe('a new phone, the same Anji', () => {
  it('takes her seat; the world, his phone, his key and his save stay as they were; the old one is shut out', async () => {
    const { r, a } = await pair(); played(r.store, 'ryan'); const his = new Map(r.store.m), hisDevice = state().devices.ryan;
    a.world('x'); r.world('x'); await until(() => a.online.ryan.world && a.online.anji.world); await a.act({ do: 'clock', day: 3, hour: 20 }); await a.act({ do: 'mission', id: 'halves' }); await until(() => r.doc.mission);
    const n = await phone(); await into(r, n); expect(r.again).toBe(true); expect(n.role).toBe('anji'); expect(r.mate.sign).toBe((await n.box.get('me')).pub.sign);
    expect(n.doc.mission.id).toBe('halves'); expect(n.doc.clock.day).toBe(3); expect(Object.keys(state().devices)).toEqual(['ryan', 'anji']); expect(state().devices.ryan.id).toBe(hisDevice.id); expect(new Map(r.store.m)).toEqual(his);
    await until(() => a.problem === 'moved'); expect([a.role, a.paired]).toEqual([null, false]); expect(await a.box.get('me')).toBeUndefined();
    await n.write('أنا نفسي'); await until(() => r.letters.some((l) => l.t === 'أنا نفسي')); await r.write('أهلاً'); await until(() => n.letters.some((l) => l.t === 'أهلاً'));
  });
  it('the old phone goes on for as long as nobody opens the link, and a link that is stopped changes nothing', async () => {
    const { r, a } = await pair(), link = await linkOf1(r); await a.write('بعدني'); await until(() => r.letters.length === 1);
    ahead += 7 * DAY; a.lost(); r.lost(); await until(() => a.state !== 'on' && r.state !== 'on'); await until(() => a.paired && a.state === 'on' && r.state === 'on', 'both, after the jump of the clock'); await host.room.alarm(); expect(state().link).toBeTruthy(); expect(r.invite.link).toBe(link);
    expect(await r.panelOpen(WORDS)).toBe('ok'); r.dropInvite(); await until(() => r.invite?.ok && r.invite.link !== link); const n = await phone(); expect(await n.enter(link)).toBe('invite'); await a.act({ do: 'prefer', k: 'snow', on: true }); expect(a.paired && a.state === 'on').toBe(true); expect(state().devices.anji.locked).toBeUndefined();
  });
  it('letters under way on both sides arrive once, though the keys changed between', async () => {
    const { r, a } = await pair(); r.stop(); await until(() => !a.theirs().on); await a.write('من القديم'); await until(() => a.letters[0].st === 'sent');
    const r2 = await phone(r), n = await phone(); await until(() => r2.state === 'on'); a.stop(); await until(() => !r2.theirs().on); await r2.write('للجديد'); await until(() => r2.letters.at(-1).st === 'sent');
    await into(r2, n); await until(() => n.letters.length === 1 && r2.letters.some((l) => l.t === 'من القديم')); expect(n.letters[0].t).toBe('للجديد'); expect(r2.letters.some((l) => l.bad)).toBe(false); await until(() => r2.letters.find((l) => l.me).st === 'got');
  });
  it('he is away when she opens the link on her new phone, and the old one had written to him: she is in at once, and he reads it when he is back', async () => {
    const { r, a } = await pair(), link = await linkOf1(r), n = await phone(); r.stop(); r.v.stop(); await until(() => !a.theirs().on); await a.write('آخر رسالة'); await until(() => a.letters[0].st === 'sent');
    expect(await n.enter(link)).toBe('in'); await until(() => a.problem === 'moved'); await n.write('وصلت'); await until(() => n.letters[0].st === 'sent');
    const r2 = await phone(r); await until(() => r2.paired && r2.letters.length === 2); expect(r2.letters.map((l) => [l.t, l.bad])).toEqual([['آخر رسالة', undefined], ['وصلت', undefined]]); await until(() => n.letters[0].st === 'got');
  });
  it('the word that she came in lost: his device knows the keys it put into the link, and takes no others', async () => {
    const { r } = await pair(), n = await phone(); await into(r, n); const box = r.box, mate = r.mate; r.stop();
    // as if «paired» had never been heard: the old phone's keys still on his device, the link's only agreed to
    const w = await box.get('who'); await box.put('who', { ...w, mate: { sign: 'x'.repeat(87), box: 'y'.repeat(87) }, agreed: mate }); const r2 = await phone({ box }); await until(() => r2.paired); expect(r2.mate.sign).toBe(mate.sign);
    r2.stop(); await box.put('who', { ...w, mate: { sign: 'x'.repeat(87), box: 'y'.repeat(87) }, agreed: null }); const r3 = await phone({ box }); await until(() => r3.state === 'changed');
  });
});

describe('the same link, on every phone of hers', () => {
  it('her next phone has the key of her copy out of the link itself: her game comes back with him away', async () => {
    const { r, a, link } = await linked(); played(a.store, 'anji', 3); await a.write('كلمة'); await until(() => a.letters[0].st === 'got'); expect(await a.v.run()).toBe('ok'); a.stop(); a.v.stop(); r.stop(); r.v.stop(); await until(() => host.conns().length === 0);
    const n = await phone(); expect(await n.enter(link)).toBe('in'); await until(() => n.v.st === 'offer' && n.v.key); expect(gather(n.store)).toBeNull(); // nothing comes back without her word
    expect((await n.v.restore()).ok).toBe(true); expect(main(n.store).flags).toMatchObject({ who: 'anji', more: 3 }); expect(n.letters.map((l) => l.t)).toEqual(['كلمة']);
  });
  it('opening the link changes nothing of the game that is on the phone, his or hers', async () => {
    const r = await phone(); played(r.store, 'ryan', 1); const his = new Map(r.store.m); await r.asOwner(CODE); await until(() => r.state === 'on'); await unlocked(r); const a = await phone(); played(a.store, 'anji', 2); const hers = new Map(a.store.m), link = await into(r, a); await until(() => sealedAway('anji') && sealedAway('ryan'));
    expect(new Map(a.store.m)).toEqual(hers); expect(await a.enter(link)).toBe('in'); a.leave(); await until(() => a.role === null); expect(await a.enter(link)).toBe('in'); expect(new Map(a.store.m)).toEqual(hers); expect(new Map(r.store.m)).toEqual(his);
  });
  it('his lost phone: the key of his copy is on whichever phone she opened the link last', async () => {
    const { r, link } = await linked(); played(r.store, 'ryan'); await r.v.run(); const n = await phone(); expect(await n.enter(link)).toBe('in'); await until(() => n.v.holds); r.stop(); r.v.stop();
    const m = await phone(); await m.asOwner(CODE, true); await until(() => m.state === 'on' && n.role === null); await unlocked(m); await until(() => m.v.st === 'offer'); await into(m, n); await until(() => m.v.key); expect((await m.v.restore()).ok).toBe(true); expect(main(m.store).flags.who).toBe('ryan');
  });
});

describe('what the review of the one link found', () => {
  it('the game is open already in one page when the link opens another: the first takes nothing away from the second, awake or asleep', async () => {
    for (const asleep of [false, true]) {
      const { r, a } = await pair(), link = await linkOf1(r); await r.write('قبل'); await until(() => a.letters.some((l) => l.t === 'قبل')); if (asleep) { host.refuse(true); a.lost(); await pause(50); host.refuse(false); }
      const b = await phone({ box: a.box }); await until(() => b.role === 'anji'); expect(await b.enter(link)).toBe('in'); if (asleep) a.nudge(); await until(() => a.state === 'elsewhere', 'the first page steps back'); await pause(80);
      expect((await a.box.get('who')).role).toBe('anji'); expect((await a.box.get('me')).pub.sign).toBe(state().devices.anji.sign); expect(b.paired && b.state === 'on').toBe(true);
      b.stop(); const c = await phone({ box: a.box }); await until(() => c.paired && c.state === 'on', 'opened again, with no link'); expect(c.letters.map((l) => l.t)).toContain('قبل'); c.stop(); await a.here(); await until(() => a.paired && a.state === 'on', 'and the first page can go on'); a.stop(); r.stop(); await host.stop(); host = await startHost({ owner: CODE, now: () => Date.now() + ahead });
    }
  });
  it('a stopped phone with a sleeping page: the new link in another page, and the old order does not erase what came with it', async () => {
    const { r, a } = await pair(); const first = await linkOf1(r); host.refuse(true); a.lost(); await pause(50); host.refuse(false); await r.lock(); await until(() => r.locked && r.invite?.ok && r.invite.link !== first); const b = await phone({ box: a.box }); expect(await b.enter(r.invite.link)).toBe('in'); await until(() => r.paired && !r.locked); await r.write('بعد'); await until(() => b.letters.some((l) => l.t === 'بعد')); a.nudge(); await until(() => a.state === 'elsewhere'); await pause(80);
    expect((await a.box.letters()).map((l) => l.t)).toContain('بعد'); expect((await a.box.get('who')).role).toBe('anji');
  });
  it('stopped as lost while something of hers is still on its way to the storage: no key is left there', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); await until(() => a.v.key && a.v.holds); const put = a.box.put, part = a.box.part; let held = null, late = 0;
    a.box.put = async (k, v) => { if (held && k === 'vault') { late++; await held; } return put(k, v); }; // a write that began before the erasing, and lands behind it
    a.box.part = async (...x) => { if (late) return part(...x); let go; held = new Promise((q) => { go = q; }); a.v.fresh().catch(() => {}); await until(() => late > 0); const y = await part(...x); go(); held = null; await pause(20); return y; };
    r.lock(); await until(() => a.role === null && a.problem === 'revoked'); await pause(150); expect(late).toBeGreaterThan(0); expect(await a.box.get('vault')).toBeUndefined(); expect(await a.box.get('me')).toBeUndefined(); expect(await a.box.letters()).toEqual([]);
  });
  it('he ends the pair and she opens the new link in another page: the sleeping page wakes, knows who it is, and can go on', async () => {
    const { r, a } = await pair(), first = await linkOf1(r); host.refuse(true); a.lost(); await pause(50); host.refuse(false); r.unpair(); const link = await until(() => r.invite?.ok && r.invite.link !== first && r.invite.link); const b = await phone({ box: a.box }); expect(await b.enter(link)).toBe('in'); a.nudge(); await until(() => a.state === 'elsewhere'); expect(a.role).toBe('anji'); await a.here(); await until(() => a.state === 'on' && a.paired);
  });
  it('he stops the link with no line, and somebody comes in with it before the line is back: the order is for them', async () => {
    const { r } = await pair(), link = await linkOf1(r); host.refuse(true); r.lost(); await pause(50); expect(await r.lock()).toBe(true); host.refuse(false); const x = await phone(); expect(await x.enter(link)).toBe('in'); r.nudge();
    await until(() => r.locked, 'stopped after all'); await until(() => x.role === null && x.problem === 'revoked'); await r.write('سر'); await pause(80); expect(x.letters).toEqual([]); const y = await phone(); expect(await y.enter(link)).toBe('invite');
  });
  it('his own lost phone, a new link, and then her next phone: the key in the link opens her copy', async () => {
    const { r, a, link } = await linked(); played(a.store, 'anji', 5); expect(await a.v.run()).toBe('ok'); r.stop(); r.v.stop();
    const m = await phone(); await m.asOwner(CODE, true); await until(() => m.state === 'on' && a.role === null); await unlocked(m); const l2 = await linkOf1(m); expect(l2).not.toBe(link); expect(await a.enter(l2)).toBe('in'); await until(() => a.v.st === 'on' && !a.v.busy); await pause(150); expect(await a.v.run()).toBe('ok'); a.stop(); a.v.stop(); m.stop(); m.v.stop();
    const n = await phone(); expect(await n.enter(l2)).toBe('in'); await until(() => n.v.st === 'offer'); expect((await n.v.restore()).ok).toBe(true); expect(main(n.store).flags).toMatchObject({ who: 'anji', more: 5 });
  });
  it('a copy sealed before with another key: it opens as soon as his phone has sent that one, and the next is sealed with the link’s', async () => {
    const { r, a } = await pair(); played(a.store, 'anji', 6); expect(await a.v.run()).toBe('ok'); const x = a.v.key; await until(() => r.v.holds); const link = await linkOf1(r), n = await phone(); expect(await n.enter(link)).toBe('in'); await until(() => n.v.st === 'offer'); const k = n.v.key;
    await until(async () => (await n.box.get('vault')).past.includes(x) || k === x, 'the key of before'); expect((await n.v.restore()).ok).toBe(true); expect(main(n.store).flags.more).toBe(6); expect(n.v.key).toBe(k); expect(await n.v.run()).toBe('ok'); const o = await phone(); n.stop(); n.v.stop(); expect(await o.enter(link)).toBe('in'); await until(() => o.v.st === 'offer'); expect((await o.v.restore()).ok).toBe(true);
  });
});

describe('a phone that was lost', () => {
  it('is shut out at once, on the line it has open and on every other; its letters and keys go when it comes', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); await r.write('سر'); await until(() => a.letters.length === 1); a.pushOn({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) } }, {}); await until(() => state().devices.anji.push);
    const keys = await a.box.get('me'), who = await a.box.get('who'); r.lock(); await until(() => r.locked && a.role === null); expect(a.problem).toBe('revoked'); expect(state().devices.anji.push).toBeUndefined();
    expect(a.letters).toEqual([]); expect(await a.box.letters()).toEqual([]); expect(await a.box.get('me')).toBeUndefined(); expect(await a.box.get('vault')).toBeUndefined(); expect(main(a.store).flags.who).toBe('anji'); // the game itself is not touched
    // a copy of everything it knew does not help
    const box = memoryBox(); await box.put('me', keys); await box.put('who', who); const thief = await phone({ box }); await until(() => thief.problem === 'revoked'); expect(thief.paired).toBe(false); expect(await thief.write('أنا أنجي')).toBeNull(); expect(host.pushed.filter((m) => m.k === 'letter')).toEqual([]);
    const b2 = memoryBox(); await b2.put('me', keys); await b2.put('who', who); const again = await phone({ box: b2 }); await until(() => again.problem === 'revoked'); expect(await again.enter(await linkOf1(r))).toBe('in'); // the shut-out keys never; the new link brings its own
  });
  it('its page killed in the middle of the erasing: the next time it is opened, it is told again and erases what is left', async () => {
    const { r, a } = await pair(); await r.write('سر'); await until(() => a.letters.length === 1); await until(() => a.v.key && a.v.holds);
    a.box.part = () => new Promise(() => {}); r.lock(); await until(() => r.locked); await pause(80); a.stop(); a.v.stop(); delete a.box.part; const all = memoryBox(); for (const k of ['me', 'who', 'vault', 'spent']) { const v = await a.box.get(k); if (v) await all.put(k, v); } for (const l of await a.box.letters()) await all.keep(l);
    expect(await all.letters()).toHaveLength(1); const b = await phone({ box: all }); await until(() => b.problem === 'revoked'); await until(async () => (await all.letters()).length === 0); expect(await all.get('me')).toBeUndefined(); expect(b.v.key).toBeNull(); expect(b.v.holds).toBe(false); expect((await all.get('vault'))?.mine ?? null).toBeNull();
  });
  it('what he writes meanwhile waits on his device, sealed for nobody, and goes to her new phone', async () => {
    const { r, a } = await pair(); a.stop(); r.lock(); await until(() => r.locked); const l = await r.write('من ترجعين'); await pause(120); expect(r.letters[0].st).toBe('wait'); expect([...host.kv.keys()].filter((k) => k.startsWith('l:'))).toEqual([]);
    const n = await phone(); await into(r, n); await until(() => n.letters.length === 1); expect(n.letters[0].id).toBe(l.id);
  });
  it('real location ends with the phone, for both', async () => {
    const { r, a } = await pair(); a.whereOn(60); r.whereOn(60); await until(() => r.where.anji > 0 && a.where.ryan > 0); r.lock(); await until(() => r.where.anji === 0 && r.where.ryan === 0); expect(state().where).toEqual({}); expect(r.whereOn(60)).toBe(false);
    const n = await phone(); await into(r, n); expect(n.where).toEqual({ ryan: 0, anji: 0 }); let got = 0; n.on('where', () => got++); await r.sendWhere({ x: 1, z: 1 }); await pause(80); expect(got).toBe(0); /* his earlier yes was for the phone that is gone */ expect(n.whereOn(15)).toBe(true); // only by a new yes, on the new phone
  });
});

describe('what an independent review found', () => {
  /** What the room says to one of them, held back, dropped or made up. */
  const line = (who) => host.conns().find((c) => c.meta.who === who && !c.meta.over);
  const game = (o) => ({ [SAVE_KEY]: JSON.stringify({ ...defaultState(1000), ...o }) });

  it('the line breaks in the middle of a restore: nothing is written, nothing counts as restored, and it works the next time', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); await a.write('باقية'); await until(() => a.letters[0].st === 'got'); expect(await a.v.run()).toBe('ok'); await until(() => r.v.holds); a.stop(); a.v.stop(); const g = sealedAway('anji', 'letters').gen;
    const n = await phone(); await into(r, n); await until(() => n.v.st === 'offer' && n.v.key); const say = n.say; n.say = (m) => { if (m.t === 'fetch' && m.slot === 'album') { n.lost(); return false; } return say(m); };
    expect(await n.v.restore()).toEqual({ ok: false, why: 'line' }); n.say = say; expect(n.v.st).toBe('offer'); expect(gather(n.store)).toBeNull(); expect(n.letters.some((l) => l.t === 'باقية')).toBe(false); await until(() => n.state === 'on'); await pause(60); expect(sealedAway('anji', 'letters').gen).toBe(g);
    expect((await n.v.restore()).ok).toBe(true); expect(n.letters.some((l) => l.t === 'باقية')).toBe(true); expect(n.store.getItem(W_ALBUM)).toBeTruthy();
  });
  it('a letter that left while the seat was changing hands is not delivered to a phone that cannot open it: he seals it again', async () => {
    const { r, a } = await pair(); const n = await phone(), link = await linkOf1(r);
    const c = line('ryan'), send = c.send, held = []; c.send = (m) => { held.push(m); }; expect(await n.enter(link)).toBe('in'); await until(() => n.paired); // she is in; his device has not heard it yet
    const l = await r.write('بالنص'); await until(() => held.some((m) => m.t === 'letter-no' && m.id === l.id)); expect(n.letters).toEqual([]); expect(r.letters[0].st).toBe('wait');
    c.send = send; held.forEach((m) => send(m)); await until(() => n.letters.length === 1); expect(n.letters[0]).toMatchObject({ t: 'بالنص' }); expect(n.letters[0].bad).toBeUndefined(); await until(() => r.letters[0].st === 'got'); expect(a.role).toBeNull();
  });
  it('one that could not be opened gives way to the same one when it can', async () => {
    const { r, a } = await pair(); const seq = 900, id = 'bad-letter-01'; line('anji').send({ t: 'letter', id, seq, at: Date.now(), ct: 'QUJD' }); await until(() => a.letters[0]?.bad); await a.idle();
    let ct; const say = r.say; void say; const { seal } = await import('../../src/game/winter/duo/keys.js'); ct = await seal(await r.box.get('me'), r.mate, 'letter', id, { t: 'مقروءة', w: 1 }); line('anji').send({ t: 'letter', id, seq: seq + 1, at: Date.now(), ct }); await until(() => a.letters[0].t === 'مقروءة'); expect(a.letters).toHaveLength(1);
  });
  it('«shut it out» said into a line that has died is not taken for done, and is done as soon as there is one', async () => {
    const { r, a } = await pair(); const c = line('ryan'), on = host.room.message; host.room.message = async (x, raw) => (x === c ? undefined : on(x, raw)); // his words go nowhere, and nothing says so
    expect(await r.lock()).toBe(true); await pause(120); expect([r.locked, r.locking]).toEqual([false, true]); expect(state().devices.anji.locked).toBeUndefined(); await r.write('لا تطلع'); await pause(60); expect(r.letters[0].st).toBe('wait');
    host.room.message = on; r.stop(); const r2 = await phone(r); await until(() => r2.locked); expect(r2.locking).toBe(false); await until(() => a.problem === 'revoked'); expect(await r2.box.get('lock')).toBeUndefined();
    const n = await phone(); await into(r2, n); await until(() => n.letters.length === 1); await pause(60); expect(n.paired).toBe(true); expect(state().devices.anji.locked).toBeUndefined(); // the old order does not touch the new phone
  });
  it('he can take the order back while it has not been carried out', async () => {
    const { r, a } = await pair(); r.lost(); expect(await r.lock()).toBe(true); await r.lock(false); await until(() => r.state === 'on'); await pause(80); expect([r.locking, r.locked, a.paired]).toEqual([false, false, true]);
  });
  it('the old copy stays a full day beside the new ones, however long ago it was made', async () => {
    const { r, a } = await pair(); played(a.store, 'anji', 1); await a.v.run(); await until(() => r.v.holds); const old = sealedAway('anji').gen; a.stop(); a.v.stop(); ahead += 3 * DAY; r.lost(); await until(() => r.state === 'on');
    const n = await phone(); played(n.store, 'new', 1); await into(r, n); await until(() => n.v.st === 'offer' && n.v.key); await n.v.fresh(); await until(() => sealedAway('anji').gen > old && !n.v.busy);
    for (const i of [2, 3, 4]) { played(n.store, 'new', i); expect(await n.v.run()).toBe('ok'); } expect(sealedAway('anji').old.gen).toBe(old); // and she can still have it
    expect(await n.v.restore(null, true)).toMatchObject({ ok: true, older: true }); expect(main(n.store).flags.who).toBe('anji');
    ahead += DAY + 1000; n.lost(); r.lost(); await until(() => n.state === 'on' && !n.v.busy); played(n.store, 'new', 9); expect(await n.v.run()).toBe('ok'); expect(sealedAway('anji').old.gen).toBeGreaterThan(old);
  });
  it('his page killed before it wrote down that she came in: the letter of her old phone still opens for him', async () => {
    const { r, a } = await pair(), link = await linkOf1(r), n = await phone(), before = {}; for (const k of ['me', 'who', 'vault', 'link']) before[k] = await r.box.get(k);
    r.box.keep = async () => { throw new Error('full'); }; await a.write('معلّقة'); await until(() => a.letters[0].st === 'sent'); expect(await n.enter(link)).toBe('in'); await until(() => r.paired && r.mate.sign === state().devices.anji.sign); r.stop(); r.v.stop(); const box = memoryBox(); for (const [k, v] of Object.entries(before)) if (v) await box.put(k, v);
    const r2 = await phone({ box }); await until(() => r2.paired && r2.letters.length === 1); expect(r2.letters[0]).toMatchObject({ t: 'معلّقة' }); expect(r2.letters[0].bad).toBeUndefined();
  });
  it('a room that makes things up can shut a phone out, and cannot make it erase anything', async () => {
    const { r, a } = await pair(); await r.write('لها'); await a.write('له'); await until(() => a.letters.length === 2 && r.letters.length === 2 && a.letters.every((l) => l.st !== 'sent' && l.st !== 'wait'));
    const id = a.letters.find((l) => !l.me).id; for (const sigs of [undefined, {}, { [id]: 'QUJD' }, { [id]: await signed(await newDevice(), 'unsend', id) }]) line('anji').send({ t: 'unsend', ids: [id], ...(sigs ? { sigs } : {}) }); await pause(80); expect(a.letters.find((l) => l.id === id).t).toBe('لها');
    line('ryan').send({ t: 'no', why: 'revoked' }); await pause(80); expect(r.letters).toHaveLength(2); expect(await r.box.get('me')).toBeTruthy(); expect(r.role).toBe('ryan'); await until(() => r.state === 'on' && r.paired);
    line('anji').send({ t: 'no', why: `revoked ${await signed(await newDevice(), 'lock', 'x')}` }); await until(() => a.role === null); expect(a.problem).toBe('unpaired'); expect(a.letters).toHaveLength(2); expect(await a.box.letters()).toHaveLength(2);
  });
  it('and a real taking back still works, also when its phone is replaced before he hears of it', async () => {
    const { r, a } = await pair(); await a.write('غلط'); await until(() => r.letters.length === 1 && a.letters[0].st === 'got'); r.stop(); await until(() => !a.theirs().on); await a.remove(a.letters[0].id, true); await until(() => state().notes.ryan.unsend?.length === 1);
    const r2 = await phone(r); await until(() => r2.letters[0].gone); await until(() => !state().notes.ryan.unsend.length); expect(state().sigs.ryan).toEqual({});
  });
  it('the answer to «off» was lost: the copy is made again, and is not called newer for ever', async () => {
    const { a } = await pair(); played(a.store, 'anji', 1); expect(await a.v.run()).toBe('ok'); const c = line('anji'), send = c.send; c.send = (m) => { if (m.t !== 'saves') send(m); }; const p = a.v.off(); await until(() => !sealedAway('anji')); a.lost(); expect(await p).toBe(false); await until(() => a.state === 'on' && !a.v.busy && sealedAway('anji')); expect(a.v.st).toBe('on'); expect(a.v.problem).toBeNull();
    played(a.store, 'anji', 2); expect(await a.v.run()).toBe('ok');
  });
  it('wiping the letters wipes the copies of them, the earlier one too; with no line it is done with the next', async () => {
    const { r, a } = await pair(); await a.write('واحد'); await until(() => a.letters[0].st === 'got'); await a.v.run(); await a.write('اثنين'); await until(() => a.letters[1].st === 'got'); await a.v.run(); await until(() => r.v.holds); const key = a.v.key, before = sealedAway('anji', 'letters').gen;
    a.stop(); const b = await phone(a); await until(() => b.state === 'on' && !b.v.busy); b.lost(); await b.wipe(); await until(() => b.state === 'on' && sealedAway('anji', 'letters').gen > before && !b.v.busy); expect(sealedAway('anji', 'letters').old).toBeNull();
    const parts = [...host.kv.keys()].filter((k) => k.startsWith('s:anji:letters:')); expect(parts).toHaveLength(1); expect((await unpack(key, 'anji', 'letters', host.kv.get(parts[0]))).letters).toEqual([]);
  });
  it('the wipe is over once it is done: the copies after it keep the one before them again', async () => {
    const { a } = await pair(); await a.write('قبل'); await until(() => a.letters[0].st === 'got'); await a.v.run(); const before = sealedAway('anji', 'letters').gen; await a.wipe(); await until(() => sealedAway('anji', 'letters').gen > before && !a.v.busy); const wiped = sealedAway('anji', 'letters'); expect(wiped.old).toBeNull();
    await a.write('بعد'); await until(() => a.letters[0]?.st === 'got'); expect(await a.v.run()).toBe('ok'); await until(() => !a.v.busy); expect(sealedAway('anji', 'letters').old?.gen).toBe(wiped.gen);
  });
  it('after the end of the pair her sealed copy waits a month for her, and then goes; a new pair keeps it', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); await a.v.run(); expect(await r.panelOpen(WORDS)).toBe('ok'); r.unpair(); await until(() => !r.paired && !a.paired); ahead += 29 * DAY; await host.room.alarm(); expect(sealedAway('anji')).toBeTruthy(); ahead += 2 * DAY; await host.room.alarm(); expect(sealedAway('anji')).toBeUndefined(); expect([...host.kv.keys()].filter((k) => k.startsWith('s:anji:'))).toEqual([]);
    r.lost(); await until(() => r.state === 'on'); const n = await phone(); await into(r, n); played(n.store, 'anji'); await n.v.run(); expect(state().ended).toBeUndefined(); ahead += 40 * DAY; await host.room.alarm(); expect(sealedAway('anji')).toBeTruthy();
  });
  it('a restore leaves nothing of the other game standing, and the way back leaves nothing of hers', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); await a.v.run(); await until(() => r.v.holds); a.stop(); a.v.stop(); const n = await phone(); for (const [k, t] of Object.entries(game({ flags: { who: 'قبل' } }))) n.store.setItem(k, t); n.store.setItem(S3_KEY, JSON.stringify({ v: 1, rev: 3 })); n.store.setItem(`${S3_KEY}:backup`, JSON.stringify({ v: 1, rev: 2 }));
    await into(r, n); await until(() => n.v.st === 'offer' && n.v.key); expect((await n.v.restore()).ok).toBe(true); expect(n.store.getItem(S3_KEY)).toBeNull(); expect(n.store.getItem(`${S3_KEY}:backup`)).toBeNull(); expect(n.store.getItem(S2_KEY)).toBeTruthy();
    expect(n.v.undo()).toBe(true); expect(main(n.store).flags.who).toBe('قبل'); expect(n.store.getItem(S3_KEY)).toBeTruthy(); for (const k of [S2_KEY, W_KEY, W_ALBUM]) expect(n.store.getItem(k), k).toBeNull();
  });
  it('«go on without it», and the answer to the first new copy is lost: the old one still stays its day', async () => {
    const { r, a } = await pair(); played(a.store, 'anji', 1); await a.v.run(); await until(() => r.v.holds); const old = sealedAway('anji').gen; a.stop(); a.v.stop(); const n = await phone(); played(n.store, 'new', 1); await into(r, n); await until(() => n.v.st === 'offer' && n.v.key);
    const send = new WeakSet(); let lost = false; const t = setInterval(() => { const c = line('anji'); if (!c || send.has(c)) return; send.add(c); const s = c.send; c.send = (m) => { if (m.t === 'kept' && m.slot === 'game' && !lost) { lost = true; return n.lost(); } s(m); }; }, 1);
    await n.v.fresh(); await until(() => lost); await until(() => n.state === 'on' && !n.v.busy && sealedAway('anji').gen > old); await pause(100); await n.v.run(); clearInterval(t); expect(sealedAway('anji').old.gen).toBe(old);
  });
  it('his own copy waits for his decision: that does not hold up her coming in', async () => {
    const { r, a } = await pair(); await a.write('ترجع'); await until(() => a.letters[0].st === 'got'); r.hold = true; const n = await phone(), link = await linkOf1(r); await a.remove(a.letters[0].id, true); await until(() => r.letters[0].gone || state().notes.ryan.unsend?.length, 'her taking back, at the room'); expect(await n.enter(link)).toBe('in'); await until(() => n.paired && !r.locked); await until(() => r.letters[0].gone);
  });
  it('the way back has the safety copies too', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); await a.v.run(); await until(() => r.v.holds); a.stop(); a.v.stop(); const n = await phone(), old = { [S3_KEY]: '{"v":1,"rev":3}', [`${S3_KEY}:backup`]: '{"v":1,"rev":2}', [`${S3_KEY}:previous`]: '{"v":1,"rev":1}' }; n.store.setItem(`${S3_KEY}:backup`, old[`${S3_KEY}:backup`]); n.store.setItem(`${S3_KEY}:previous`, old[`${S3_KEY}:previous`]);
    await into(r, n); await until(() => n.v.st === 'offer' && n.v.key); expect((await n.v.restore()).ok).toBe(true); expect(n.store.getItem(`${S3_KEY}:backup`)).toBeNull(); expect(n.v.undo()).toBe(true); expect(Object.fromEntries(n.store.m)).toEqual({ [`${S3_KEY}:backup`]: old[`${S3_KEY}:backup`], [`${S3_KEY}:previous`]: old[`${S3_KEY}:previous`] });
  });
  it('letters wiped while the old copy still waits do not come back with it', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); await a.write('ممسوحة'); await until(() => a.letters[0].st === 'got'); await a.v.run(); await until(() => r.v.holds); a.stop(); a.v.stop(); const n = await phone(); await into(r, n); await until(() => n.v.st === 'offer' && n.v.key); await n.wipe(); await pause(40);
    expect(await n.v.restore()).toMatchObject({ ok: true, missed: [] }); expect(n.letters).toEqual([]); expect(await n.v.run()).toBe('ok'); expect(sealedAway('anji', 'letters').old).toBeNull(); expect((await unpack(n.v.key, 'anji', 'letters', host.kv.get(`s:anji:letters:${sealedAway('anji', 'letters').gen}:000`))).letters).toEqual([]);
  });
  it('an order that outlived its pair does not touch the next one', async () => {
    const { r, a } = await pair(); r.stop(); a.stop(); await until(() => host.conns().length === 0); await r.box.put('lock', { sign: a.mate ? (await a.box.get('me')).pub.sign : '', sig: 'QUJD' }); const s = state(); delete s.devices.anji; host.kv.set('state', s); host.forget(); const r2 = await phone(r); await until(() => r2.state === 'on'); await r2.idle(); expect(r2.locking).toBe(false); expect(await r2.box.get('lock')).toBeUndefined();
  });
  it('leaving with the copy deleted is not a no for the next time', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); await a.v.run(); expect(await a.v.off(true)).toBe(true); a.leave(); await until(() => a.role === null); expect(sealedAway('anji')).toBeUndefined(); await into(r, a); await until(() => sealedAway('anji')); expect(a.v.st).toBe('on');
  });
  it('a copy cut off half way leaves nothing behind when the phone is shut out or replaced', async () => {
    const { r, a } = await pair(); await until(() => a.v.key && !a.v.busy); a.say({ t: 'keep', slot: 'game', base: 0, parts: 2, sum: '0'.repeat(64) }); await until(() => state().up.anji.game); a.say({ t: 'keep-part', slot: 'game', gen: state().up.anji.game.gen, i: 0, d: 'QUJD' }); await until(() => [...host.kv.keys()].some((k) => k.startsWith('s:anji:game:')));
    await r.lock(); await until(() => r.locked); await until(() => ![...host.kv.keys()].some((k) => k.startsWith('s:anji:game:')));
  });
});

describe('the sealed copy', () => {
  it('the old phone is gone: her game, her letters and her pictures come back; the room never saw a word or a key', async () => {
    const seen = []; const put = host.kv.set.bind(host.kv); host.kv.set = (k, v) => { seen.push(JSON.stringify(v)); return put(k, v); };
    const { r, a } = await pair(); played(a.store, 'anji', 7); await a.write('كلمة سر بيننا'); await until(() => a.letters[0].st === 'got'); expect(await a.v.run()).toBe('ok'); const key = a.v.key, old = a.letters[0]; await until(() => r.v.holds); a.stop(); a.v.stop();
    const n = await phone(); await into(r, n); await until(() => n.v.st === 'offer' && n.v.key === key, 'the key from his phone'); expect(gather(n.store)).toBeNull(); // nothing comes back without her word
    expect(await n.v.restore()).toEqual({ ok: true, older: false, missed: [] }); expect(main(n.store)).toMatchObject({ createdAt: 1000, flags: { who: 'anji', more: 7 }, collected: ['anji-1', 'anji-2'] });
    const w = createProgress({ storage: n.store, owner: 1000 }); expect(w.w.done).toEqual(['back', 'lanterns']); expect(w.w.km.gtr).toBe(42); expect(createS2Store({ storage: n.store }).load(1000).state.flags.case).toBe('anji'); expect(n.store.getItem(W_ALBUM)).toBe(a.store.getItem(W_ALBUM));
    expect(n.letters.find((l) => l.id === old.id).t).toBe('كلمة سر بيننا'); await n.box.letters().then((l) => expect(l.some((x) => x.id === old.id)).toBe(true));
    const all = seen.join('\n'); for (const x of ['كلمة سر', 'anji-1', 'lanterns', '#123456', key, showSecret(key)]) expect(all).not.toContain(x);
    // and this phone's copies go on from there
    played(n.store, 'anji', 8); expect(await n.v.run()).toBe('ok'); expect(sealedAway('anji').gen).toBeGreaterThan(1);
  });
  it('hers never opens as his: another key, another name on it, and the room gives each one only their own', async () => {
    const { r, a } = await pair(); played(a.store, 'anji'); played(r.store, 'ryan'); await a.v.run(); await r.v.run(); const his = new Map(r.store.m), g = sealedAway('anji').gen;
    const got = []; r.on('vault', (m) => got.push(m)); r.say({ t: 'fetch', slot: 'game', gen: g, i: 0 }); await until(() => got.length); expect(got[0].d).toBeUndefined(); expect(got[0].why).toBe('gone');
    const text = host.kv.get(`s:anji:game:${g}:000`); await expect(unpack(a.v.key, 'ryan', 'game', text)).rejects.toThrow(); await expect(unpack(a.v.key, 'anji', 'album', text)).rejects.toThrow(); await expect(unpack(r.v.key, 'anji', 'game', text)).rejects.toThrow();
    // a room that swaps them: his phone finds it does not open, and writes nothing
    const s = state(); s.saves.ryan.game = { ...s.saves.anji.game }; host.kv.set('state', s); for (const [k, v] of [...host.kv]) if (k.startsWith('s:anji:game:')) host.kv.set(k.replace('anji', 'ryan'), v); host.forget(); await until(() => r.v.st === 'offer');
    expect((await r.v.restore()).why).toBe('key'); expect((await r.v.restore(a.v.key)).why).toBe('key'); expect(new Map(r.store.m)).toEqual(his);
  });
  it('a damaged one, one from a later version and one that does not fit leave this phone exactly as it was', async () => {
    const { a, r } = await pair(); played(a.store, 'anji'); await a.v.run(); await until(() => r.v.holds); const key = a.v.key; a.stop(); a.v.stop(); const n = await phone(); played(n.store, 'هنا قبل', 1); const was = new Map(n.store.m); await into(r, n); await until(() => n.v.st === 'offer' && n.v.key);
    const at = `s:anji:game:${sealedAway('anji').gen}:000`, good = host.kv.get(at), as = async (text) => { await until(() => r.state === 'on' && n.state === 'on', 'both lines'); /* one that is just coming in makes the room write down what it knew, over what is put there by hand */ const s = state(); s.saves.anji.game = { ...s.saves.anji.game, sum: await sha(text) }; host.kv.set(at, text); host.kv.set('state', s); host.forget(); await until(() => n.state === 'on' && n.saves.game.sum === s.saves.anji.game.sum, 'the changed copy'); };
    host.kv.set(at, `${good.slice(0, 60)}${good[60] === 'A' ? 'B' : 'A'}${good.slice(61)}`); expect((await n.v.restore()).why).toBe('broken'); // changed on the way
    host.kv.delete(at); expect((await n.v.restore()).why).toBe('broken'); // a part of it lost
    await as(await pack(key, 'anji', 'game', { f: 1, role: 'anji', slot: 'game', keys: { [SAVE_KEY]: JSON.stringify({ ...defaultState(1), v: SAVE_VERSION + 1 }) } })); expect((await n.v.restore()).why).toBe('newer');
    await as(await pack(key, 'anji', 'game', { f: 2, role: 'anji', slot: 'game', keys: {} })); expect((await n.v.restore()).why).toBe('newer');
    await as(await pack(key, 'anji', 'game', { f: 1, role: 'anji', slot: 'game', keys: { 'something-else': '{}' } })); expect((await n.v.restore()).why).toBe('broken');
    expect(new Map(n.store.m)).toEqual(was); await as(good);
    // a browser with room for what is here and the copy of it, and not for all that comes: full half way, and everything is back
    const set = n.store.setItem, size = () => [...n.store.m].reduce((t, [k, v]) => t + k.length + v.length, 0), most = [], cap = size() * 2 + 600; n.store.setItem = (k, v) => { if (size() - (n.store.getItem(k)?.length ?? 0) + v.length > cap) throw new Error('QuotaExceededError'); most.push(k); set(k, v); };
    const wide = JSON.stringify({ ...defaultState(1000), flags: { who: 'anji' } }), text = await pack(key, 'anji', 'game', { f: 1, role: 'anji', slot: 'game', keys: { [SAVE_KEY]: wide, [W_KEY]: JSON.stringify({ v: 1, w: { notes: ['x'.repeat(cap)] } }) } }); await as(text);
    expect((await n.v.restore()).why).toBe('room'); expect(most).toContain(SAVE_KEY); expect(new Map(n.store.m)).toEqual(was); n.store.setItem = set; await as(good);
    expect((await n.v.restore()).ok).toBe(true); expect(main(n.store).flags.who).toBe('anji');
    // what was here can still come back, over a page that is open with the other one
    const open1 = createSaveManager({ storage: n.store }), st = open1.load().state; expect(n.v.canUndo()).toBe(true); expect(n.v.undo()).toBe(true); expect(open1.save(st)).toMatchObject({ ok: false, error: 'other-tab' }); expect(main(n.store).flags.who).toBe('هنا قبل'); expect(n.v.canUndo()).toBe(false);
  });
  it('the newest is damaged: the earlier one that is kept beside it comes back, and she is told', async () => {
    const { a, r } = await pair(); played(a.store, 'anji', 1); await a.v.run(); ahead += DAY + 1000; a.lost(); r.lost(); await until(() => a.state === 'on' && r.state === 'on'); played(a.store, 'anji', 2); expect(await a.v.run()).toBe('ok'); played(a.store, 'anji', 3); expect(await a.v.run()).toBe('ok'); const c = sealedAway('anji'); expect(c.old).toBeTruthy(); expect([...host.kv.keys()].filter((k) => k.startsWith('s:anji:game:'))).toHaveLength(2);
    await until(() => r.v.holds); a.stop(); a.v.stop(); host.kv.set(`s:anji:game:${c.gen}:000`, 'QUJD'); const n = await phone(); await into(r, n); await until(() => n.v.key && n.v.st === 'offer'); expect(await n.v.restore()).toMatchObject({ ok: true, older: true }); expect(main(n.store).flags.more).toBe(1);
  });
  it('his phone cannot give the key: hers from paper does, and a wrong one changes nothing', async () => {
    const { a, r } = await pair(); played(a.store, 'anji'); await a.v.run(); const paper = showSecret(a.v.key); a.stop(); a.v.stop(); const w = await r.box.get('vault'); r.stop(); r.v.stop(); await until(() => host.conns().length === 0); await r.box.put('vault', { ...w, held: null });
    const r2 = await phone(r), n = await phone(); await until(() => r2.state === 'on'); await into(r2, n); await until(() => n.v.st === 'offer'); expect((await n.v.restore()).why).toBe('wait'); expect((await n.v.restore('ABCD')).why).toBe('code'); expect((await n.v.restore(newSecret())).why).toBe('key'); expect(gather(n.store)).toBeNull();
    expect((await n.v.restore(` ${paper.toLowerCase()} `)).ok).toBe(true); expect(main(n.store).flags.who).toBe('anji');
  });
  it('a new phone writes nothing over the old copy before she has chosen; going on without it is her word too', async () => {
    const { a, r } = await pair(); played(a.store, 'anji'); await a.v.run(); const g = sealedAway('anji').gen; a.stop(); a.v.stop(); const n = await phone(); played(n.store, 'جديد'); await into(r, n); await until(() => n.v.st === 'offer'); expect(await n.v.run()).toBe('off'); expect(sealedAway('anji').gen).toBe(g);
    n.say({ t: 'keep', slot: 'game', base: 0, parts: 1, sum: '0'.repeat(64) }); await pause(80); expect(sealedAway('anji').gen).toBe(g); // nor when the page does not know better
    await n.v.fresh(); await until(() => sealedAway('anji').gen > g, 'the new one'); expect(main(n.store).flags.who).toBe('جديد');
  });
  it('a copy cut off half way does not count, and an answer that was lost is not a second copy', async () => {
    const { a } = await pair(); await until(async () => (await a.box.get('vault'))?.gave); await pause(40); played(a.store, 'anji', 1); expect(await a.v.run()).toBe('ok'); const g = sealedAway('anji').gen; played(a.store, 'anji', 2); const say = a.say; let cut = false;
    a.say = (m) => { if (m.t === 'keep-done' && !cut) { cut = true; a.lost(); return false; } return say(m); }; expect(await a.v.run()).toBe('line'); a.say = say; expect(sealedAway('anji').gen).toBe(g); await until(() => a.state === 'on' && sealedAway('anji').gen > g, 'after the break'); expect([...host.kv.keys()].filter((k) => k.startsWith('s:anji:game:')).length).toBeLessThanOrEqual(2);
    // the room had it all, and the page never heard so: it recognises its own, and does not take it for another phone's
    const now1 = sealedAway('anji').gen; await until(() => !a.v.busy); const v = await a.box.get('vault'); a.stop(); a.v.stop(); await a.box.put('vault', { ...v, gen: { ...v.gen, game: g }, had: {} }); const b = await phone(a); await until(() => b.state === 'on' && !b.v.busy && b.v.st === 'on'); await until(async () => (await b.box.get('vault')).gen.game >= now1); expect(b.v.st).toBe('on');
  });
  it('his own lost phone: the code, her yes, and his game comes back from the key her phone kept', async () => {
    const { r, a } = await pair(); played(r.store, 'ryan'); await r.v.run(); await until(() => a.v.holds); r.stop(); r.v.stop(); const hers = new Map(a.store.m);
    const n = await phone(); await n.asOwner(CODE, true); await until(() => n.state === 'on' && !a.paired && a.role === null); await unlocked(n); await until(() => n.v.st === 'offer'); await into(n, a); await until(() => n.v.key); expect((await n.v.restore()).ok).toBe(true); expect(main(n.store).flags.who).toBe('ryan'); expect(new Map(a.store.m)).toEqual(hers);
  });
  it('switched off, nothing of it is left in the room', async () => {
    const { a } = await pair(); played(a.store, 'anji'); await a.v.run(); expect(await a.v.off()).toBe(true); expect([...host.kv.keys()].filter((k) => k.startsWith('s:anji'))).toEqual([]); expect(state().saves.anji).toEqual({}); played(a.store, 'anji', 5); expect(await a.v.run()).toBe('off'); await a.v.turnOn(); expect(sealedAway('anji')).toBeTruthy();
  });
  it('an album of the largest size goes out in parts and comes back whole', async () => {
    const { a, r } = await pair(); played(a.store, 'anji'); const big = JSON.stringify(Array.from({ length: 18 }, (_, i) => ({ src: `data:image/jpeg;base64,${String.fromCharCode(65 + i).repeat(52000)}`, id: null, t: '', at: '' }))); a.store.setItem(W_ALBUM, big); expect(await a.v.run()).toBe('ok'); expect(sealedAway('anji', 'album').parts).toBeGreaterThan(8);
    await until(() => r.v.holds); a.stop(); a.v.stop(); const n = await phone(); await into(r, n); await until(() => n.v.key && n.v.st === 'offer'); expect((await n.v.restore()).ok).toBe(true); expect(n.store.getItem(W_ALBUM)).toBe(big);
  }, 20000);
  it('a letter is in the copy within a minute without anybody asking for one', async () => {
    const { r, a } = await pair(); await until(async () => (await a.box.get('vault'))?.gave); let T = Date.now(); const v = createVault({ L: a, box: a.box, store: a.store, now: () => T, beat: 20 }); vaults.push(v); a.v.stop(); await v.load(); await pause(60);
    await r.write('جديدة'); await until(() => a.letters.length === 1); await pause(80); expect(sealedAway('anji', 'letters')).toBeUndefined(); T += 61000; await until(() => sealedAway('anji', 'letters'), 'the copy with the letter');
  });
  it('nothing happened, nothing goes out; and what was promised to stay on the device is not in it', async () => {
    const { a } = await pair(); played(a.store, 'anji'); a.store.setItem(W_KEEPSAKE, 'data:image/jpeg;base64,QUJD'); a.store.setItem(LOCAL_KEY, '[]'); await a.v.run(); const g = sealedAway('anji').gen; const w = createProgress({ storage: a.store, owner: 1000 }); w.save(); w.save(); expect(await a.v.run()).toBe('ok'); expect(sealedAway('anji').gen).toBe(g);
    expect(Object.keys(gather(a.store).keys)).not.toContain(W_KEEPSAKE); expect(KEPT).not.toContain(W_KEEPSAKE); expect(KEPT).not.toContain(LOCAL_KEY); for (const k of [SAVE_KEY, S2_KEY, S3_KEY, W_KEY]) expect(KEPT).toContain(k);
  });
  it('the key is written and read without mistakes, and only a real save is taken for one', () => {
    const k = newSecret(); expect(isSecret(k)).toBe(true); expect(readSecret(showSecret(k).toLowerCase())).toBe(k); expect(readSecret('')).toBeNull(); expect(readSecret(`${k}A`)).toBeNull(); expect(new Set(Array.from({ length: 50 }, newSecret)).size).toBe(50);
    expect(judge({ keys: {} })).toBe('broken'); expect(judge(null)).toBe('broken'); expect(judge({ keys: { [SAVE_KEY]: '{' } })).toBe('broken'); expect(judge({ keys: { [SAVE_KEY]: JSON.stringify(defaultState(1)) } })).toBe('ok'); expect(judge({ keys: { [W_KEY]: JSON.stringify({ v: 1, w: { v: 99 } }) } })).toBe('newer');
  });
});

describe('what the review before the release found', () => {
  const lost = async () => { const { r, a } = await pair(); played(a.store, 'anji', 1); await a.write('رسالة'); await until(() => a.letters[0].st !== 'wait'); await a.v.run(); await backed(a); a.stop(); a.v.stop(); await until(() => !r.theirs().on); const n = await phone(); played(n.store, 'mine', 9); await into(r, n); await until(() => n.v.st === 'offer' && n.v.key, 'the offer'); return { r, a, n }; };
  it('brought back twice, what was on the phone before the first time can still come back', async () => {
    const { n } = await lost(), mine = n.store.getItem(SAVE_KEY); expect((await n.v.restore()).ok).toBe(true); expect(main(n.store).flags.who).toBe('anji'); expect((await n.v.restore()).ok).toBe(true);
    expect(n.v.undo()).toBe(true); expect(main(n.store).flags.who).toBe('anji'); expect(n.v.canUndo()).toBe(true); expect(n.v.undo()).toBe(true); expect(main(n.store).flags.who).toBe('mine'); expect(JSON.parse(n.store.getItem(SAVE_KEY)).flags).toEqual(JSON.parse(mine).flags); expect(n.v.canUndo()).toBe(false);
  });
  it('no room for her letters: the game on the phone is not touched, it says so, and it works when there is room', async () => {
    const { n } = await lost(), was = n.store.getItem(SAVE_KEY), keep = n.box.keep; n.box.keep = async () => { throw new Error('full'); };
    expect(await n.v.restore()).toEqual({ ok: false, why: 'room' }); expect(n.store.getItem(SAVE_KEY)).toBe(was); expect(n.v.canUndo()).toBe(false); expect(n.v.st).toBe('offer'); n.box.keep = keep;
    expect((await n.v.restore()).ok).toBe(true); expect(main(n.store).flags.who).toBe('anji'); expect(n.letters.map((l) => l.t)).toContain('رسالة');
  });
  it('switched off while a copy is on its way: nothing of it arrives afterwards', async () => {
    const { a } = await pair(); played(a.store, 'anji', 1); await a.write('رسالة'); await until(() => a.v.st === 'on' && !a.v.busy); const go = a.v.run(), off = a.v.off(); await Promise.all([go, off]); await pause(60); expect(state().saves.anji).toEqual({}); expect(state().up.anji).toEqual({}); expect([...host.kv.keys()].filter((k) => k.startsWith('s:anji:'))).toEqual([]);
  });
});
