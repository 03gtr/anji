// @vitest-environment node
/** The room of two (server/pair/room.mjs) with real keys and real signatures, a memory store and a clock we hold. */
import { beforeEach, describe, expect, it } from 'vitest';
import { b64, createRoom, LIMITS, quietNow, said, sha, PREFS } from '../../server/pair/room.mjs';
import { MISSIONS, PLANS, act, cleanBody, freshDoc, openSteps, secrets } from '../../src/game/winter/duo/rules.js';

const OWNER = 'a-long-owner-code-for-tests', DAY = 86400000;
let T, room, store, list, pushed, pushAnswer;
const memory = () => { const m = new Map(); return { m, get: (k) => structuredClone(m.get(k)), put: (k, v) => void m.set(k, structuredClone(v)), del: (ks) => ks.forEach((k) => m.delete(k)), list: (p) => new Map([...m].filter(([k]) => k.startsWith(p)).sort(([a], [b]) => (a < b ? -1 : 1))) }; };
const make = () => createRoom({ store, conns: () => list.filter((c) => !c.gone), now: () => T, owner: OWNER, push: async (sub, m) => { pushed.push([sub.endpoint, m]); return pushAnswer; } });
beforeEach(() => { T = 1.8e12; store = memory(); list = []; pushed = []; pushAnswer = 'ok'; room = make(); });

async function device() {
  const s = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']), b = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  const raw = async (k) => b64(await crypto.subtle.exportKey('raw', k.publicKey));
  const sign = await raw(s), box = await raw(b);
  return { sign, box, id: await sha(sign), by: async (...p) => b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, s.privateKey, said(...p))) };
}
async function connect(ip = '1.1.1.1') {
  const c = { meta: { ip }, got: [], closed: null, gone: false, keep() {}, send(m) { this.got.push(structuredClone(m)); }, close(code, why) { this.closed = [code, why]; this.gone = true; } };
  list.push(c); await room.open(c);
  // a letter names the phone it is sealed for and a taking back is signed, as the game's own page does it
  const whole = (m) => { const o = store.m.get('state')?.devices?.[c.meta.who === 'ryan' ? 'anji' : 'ryan']; return m.t === 'letter' && !('to' in m) ? { ...m, to: o?.id } : m.t === 'unsend' && !('sig' in m) ? { ...m, sig: 'QUJD' } : m; };
  c.say = async (m) => { await room.message(c, JSON.stringify(whole(m))); await room.settled(); };
  c.last = (t) => c.got.filter((m) => m.t === t).at(-1);
  c.leave = async () => { c.gone = true; await room.close(c); };
  return c;
}
/** What his device makes of the password he chose (keys.js, panelKey): the room only ever sees this. */
const SALT = 's'.repeat(43), KEY = 'k'.repeat(43), reopen = async (c, key = KEY) => { await c.say({ t: 'panel-open', key }); return c.last('panel'); };
/** His device, with his panel open as after choosing its password; `bare`: before that. */
const asOwner = async (d, code = OWNER, o = {}) => { const c = await bare(d, code, o); if (c.last('you')) await c.say({ t: 'panel-set', salt: SALT, key: KEY }); return c; };
const bare = async (d, code = OWNER, o = {}) => { const c = await connect(o.ip); await c.say({ t: 'owner', code, sign: d.sign, box: d.box, sig: await d.by('owner', c.meta.n, d.sign, d.box), again: o.again }); return c; };
const enter = async (d) => { const c = await connect(); await c.say({ t: 'in', id: d.id, sig: await d.by('in', c.meta.n, d.id) }); return c; };
/** The one link as his device makes it: keys for her, wrapped so that the room cannot read them (here: just some letters), and the hash of its secret. */
const WRAPPED = 'd3JhcHBlZA', link = async (r, auth = 'secret-1') => { const A = await device(); await r.say({ t: 'link', hash: await sha(auth), sign: A.sign, box: A.box, keys: WRAPPED }); return A; };
/** Whoever has the link opens it: the keys come out of it, and with them the way in. Nobody else is asked. */
const ask = async (auth, ip) => { const c = await connect(ip); await c.say({ t: 'keys', auth }); return c; };
const open = async (A, auth = 'secret-1', ip) => { const c = await ask(auth, ip); if (c.last('keys')) await c.say({ t: 'in', id: A.id, sig: await A.by('in', c.meta.n, A.id) }); return c; };
async function pair() {
  const R = await device(), r = await asOwner(R), A = await link(r);
  return { R, A, r, a: await open(A) };
}
/** A pair from before the one link: her phone made its own keys, and no link carries them. */
async function older() {
  const p = await pair(), s = store.m.get('state'); s.link = null; store.m.set('state', s); await p.r.leave(); await p.a.leave(); room = make();
  const r = await enter(p.R); await reopen(r); return { ...p, r, a: await enter(p.A) };
}
let n = 0;
const move = async (c, m, id = `move-${++n}-xx`) => { await c.say({ t: 'do', id, move: m }); return c.last('done'); };
const go = async (p) => { await p.r.say({ t: 'world', on: true, build: 'x' }); await p.a.say({ t: 'world', on: true, build: 'x' }); };

describe('his panel', () => {
  const links = async (c, s = 'x') => { const n = c.got.length; await link(c, s); return c.got.slice(n).map((m) => m.t === 'no' ? m.why : m.t)[0]; };
  it('his phone alone makes no link, stops none and ends nothing: the password he chose has to be given on that very line', async () => {
    const R = await device(), r = await bare(R); expect(r.last('you').panel).toEqual({ set: false, salt: null, open: 0 }); expect(await links(r)).toBe('panel'); expect(store.m.get('state').link).toBe(null);
    await r.say({ t: 'panel-set', salt: SALT, key: KEY }); expect(r.last('panel')).toMatchObject({ set: true, salt: SALT, open: T + LIMITS.panel }); expect(await links(r, 'secret-1')).toBe('linked');
    await r.leave(); const again = await enter(R); expect(again.last('you').panel).toEqual({ set: true, salt: SALT, open: 0 }); expect(await links(again, 'other')).toBe('panel'); await again.say({ t: 'unlink' }); expect(again.last('no').why).toBe('panel'); expect(store.m.get('state').link.hash).toBe(await sha('secret-1'));
    await reopen(again); const A = await link(again, 'secret-2'); expect((await open(A, 'secret-2')).last('you')).toMatchObject({ who: 'anji', paired: true });
    T += LIMITS.panel + 1; await again.say({ t: 'unpair' }); expect(again.last('no').why).toBe('panel'); expect(store.m.get('state').devices.anji).toBeTruthy(); // it closes by itself
    await reopen(again); await again.say({ t: 'panel-close' }); expect(await links(again)).toBe('panel');
  });
  it('five wrong ones shut it for a quarter of an hour, also for the right one, also from another network and after the room slept', async () => {
    const R = await device(), r = await asOwner(R); await r.say({ t: 'panel-close' }); const bad = 'b'.repeat(43);
    for (let i = 0; i < LIMITS.tries - 1; i++) expect((await reopen(r, bad)).why).toBe('wrong'); expect((await reopen(r, bad)).why).toBe('wait'); expect((await reopen(r)).why).toBe('wait');
    await r.leave(); room = make(); const again = await enter(R); expect((await reopen(again)).why).toBe('wait'); expect(await links(again)).toBe('panel');
    T += LIMITS.lock + 1; for (let i = 0; i < LIMITS.tries - 1; i++) expect((await reopen(again, bad)).why).toBe('wrong'); expect(await reopen(again)).toMatchObject({ set: true, open: T + LIMITS.panel }); expect(await reopen(again, bad)).toMatchObject({ why: 'wrong', open: 0 }); // the right one starts the count again; a wrong one shuts what was open
  });
  it('the room keeps no password and not even what his device made of it; without the old one it cannot be changed', async () => {
    const r = await asOwner(await device()); expect(JSON.stringify(store.m.get('state'))).not.toContain(KEY); await r.say({ t: 'panel-close' });
    const other1 = 'o'.repeat(43); await r.say({ t: 'panel-set', salt: SALT, key: other1 }); expect(r.last('no').why).toBe('panel'); expect((await reopen(r, other1)).why).toBe('wrong');
    await reopen(r); await r.say({ t: 'panel-set', salt: SALT, key: other1 }); await r.say({ t: 'panel-close' }); expect((await reopen(r)).why).toBe('wrong'); expect((await reopen(r, other1)).open).toBeGreaterThan(T);
    for (const m of [{ salt: SALT }, { salt: SALT, key: 'short' }, { key: KEY }, { salt: [], key: {} }]) { await r.say({ t: 'panel-set', ...m }); expect(r.last('no').why).toBe('bad'); } expect((await reopen(r, other1)).open).toBeGreaterThan(T);
  });
  it('forgotten: only the owner’s code clears it, five wrong codes wait, and the pair stays', async () => {
    const p = await pair(), r = p.r; await r.say({ t: 'panel-close' }); for (let i = 0; i < LIMITS.tries; i++) { await r.say({ t: 'panel-reset', code: 'wrong-wrong-wrong-wrong' }); expect(r.last('panel')).toMatchObject({ why: 'code', set: true }); }
    await r.say({ t: 'panel-reset', code: OWNER }); expect(r.last('panel').why).toBe('wait'); T += LIMITS.lock + 1; await r.say({ t: 'panel-reset', code: OWNER }); expect(r.last('panel')).toEqual({ t: 'panel', q: 0, set: false, salt: null, open: 0 });
    expect(store.m.get('state').devices.anji.sign).toBe(p.A.sign); expect(await links(r)).toBe('panel'); await r.say({ t: 'panel-set', salt: SALT, key: 'n'.repeat(43) }); expect((await reopen(r)).why).toBe('wrong');
  });
  it('a new device of his chooses its own; hers and a stranger’s have no panel at all', async () => {
    const p = await pair(); for (const m of [{ t: 'panel-set', salt: SALT, key: 'h'.repeat(43) }, { t: 'panel-open', key: KEY }, { t: 'panel-reset', code: OWNER }, { t: 'panel-close' }]) { await p.a.say(m); expect(p.a.last('no').why).toBe('other'); } expect(p.a.last('panel')).toBeUndefined(); expect(p.a.last('you').panel).toBeUndefined();
    const x = await connect('8.8.8.8'); await x.say({ t: 'panel-open', key: KEY }); await x.say({ t: 'panel-set', salt: SALT, key: KEY }); expect(x.got.map((m) => m.t)).toEqual(['ask']);
    expect((await reopen(p.r)).open).toBeGreaterThan(T); const n = await bare(await device(), OWNER, { again: true }); expect(n.last('you').panel).toEqual({ set: false, salt: null, open: 0 }); expect(p.r.closed[1]).toBe('replaced');
  });
  it('a lost phone is shut out without waiting for the password: his own signature is on the order', async () => {
    const p = await pair(); await p.r.say({ t: 'panel-close' }); await p.r.say({ t: 'lock', sign: p.A.sign, sig: 'QUJD' }); expect(p.r.last('no').why).toBe('bad'); await p.r.say({ t: 'lock', sign: p.A.sign, sig: await p.R.by('lock', p.A.sign) }); expect(p.a.closed[1]).toMatch(/^revoked /);
  });
});
describe('pairing', () => {
  it('opens only to the owner’s code, and stops listening after a few wrong ones', async () => {
    const X = await device();
    for (let i = 0; i < LIMITS.tries; i++) expect((await asOwner(X, 'wrong-wrong-wrong')).last('no').why).toBe('code');
    expect((await asOwner(X)).last('no').why).toBe('wait');
    T += LIMITS.lock + 1; expect((await asOwner(X)).last('you').who).toBe('ryan');
  });
  it('a room without a proper code is closed to everybody', async () => {
    room = createRoom({ store, conns: () => list, now: () => T, owner: 'short' });
    expect((await asOwner(await device(), 'short')).last('no').why).toBe('closed');
  });
  it('the link is the way in: no yes, no number, nobody else on any line; and the same one again, as often as she likes', async () => {
    const { a, r, R, A } = await pair(); expect(a.got.map((m) => m.t).slice(0, 3)).toEqual(['ask', 'keys', 'you']); expect(a.last('you')).toMatchObject({ who: 'anji', paired: true }); expect(a.last('keys')).toEqual({ t: 'keys', keys: WRAPPED, mate: { sign: R.sign, box: R.box } }); expect(r.last('paired').mate.sign).toBe(A.sign);
    await r.leave(); for (let i = 0; i < 12; i++) { const c = await open(A, 'secret-1', `4.4.4.${i}`); expect(c.last('you')).toMatchObject({ who: 'anji', paired: true }); expect(c.last('no')).toBeUndefined(); }
    expect(list.filter((c) => c.meta.who === 'anji' && !c.gone)).toHaveLength(1); expect(Object.keys(store.m.get('state').devices)).toEqual(['ryan', 'anji']); // two people, whatever the number of phones: the newest page has the line
  });
  it('the secret alone is only the wrapped keys: without what is in them nobody writes, enters or sees anything', async () => {
    const r = await asOwner(await device()), A = await link(r, 's'), X = await device(), c = await ask('s');
    for (const m of [{ t: 'world', on: true }, { t: 'letter', id: 'aaaaaaaa', ct: 'QUJD' }, { t: 'do', id: 'bbbbbbbb', move: { do: 'clock', day: 0, hour: 1 } }]) await c.say(m); expect(c.got.map((m) => m.t)).toEqual(['ask', 'keys']);
    await c.say({ t: 'in', id: A.id, sig: await X.by('in', c.meta.n, A.id) }); expect(c.last('no').why).toBe('unknown'); await c.say({ t: 'in', id: X.id, sig: await X.by('in', c.meta.n, X.id) }); expect(c.last('no').why).toBe('unknown'); expect(store.m.get('state').devices.anji).toBeUndefined();
  });
  it('the same link is as good after a week, a month and a year as on the first day, used or not, with him away and the room asleep in between', async () => {
    const R = await device(), r = await asOwner(R), A = await link(r, 'one'), hash = await sha('one'); await r.leave(); let day = 0;
    for (const days of [7, 31, 366]) {
      for (; day < days; day++) { T += DAY; if (day % 5 === 0) room = make(); await room.alarm(); } // the room wakes, sleeps and forgets its memory meanwhile
      const a = await open(A, 'one', `2.0.0.${days % 250}`); expect(a.last('you'), `${days} days`).toMatchObject({ who: 'anji', paired: true }); expect(store.m.get('state').link.hash).toBe(hash); await a.leave();
    }
    expect((await enter(R)).last('you').door).toMatchObject({ link: hash }); // no second one was ever made
  });
  it('without a link from him the public address opens nothing, and what a page from before the one link says opens nothing either', async () => {
    const r = await asOwner(await device()), X = await device(); expect((await ask('')).last('no').why).toBe('invite'); expect((await enter(X)).last('no').why).toBe('unknown'); await link(r);
    for (const m of [{ t: 'claim', auth: 'secret-1', sign: X.sign, box: X.box, mac: 'bWFj' }, { t: 'peek', auth: 'secret-1' }, { t: 'decline', auth: 'secret-1' }]) { const c = await connect('6.6.6.6'); await c.say(m); expect(c.got.map((x) => x.why ?? x.t)).toEqual(['ask', 'invite']); } expect(store.m.get('state').devices.anji).toBeUndefined(); expect(store.m.get('state').link).toBeTruthy();
    await r.say({ t: 'invite', hash: await sha('x') }); expect(r.last('no')).toEqual({ t: 'no', why: 'bad', of: await sha('x') });
  });
  it('what the room keeps of the link opens nothing: the hash of its secret, the wrapped keys and the public ones', async () => {
    await pair(); const s = store.m.get('state'); expect(Object.keys(s.link).sort()).toEqual(['box', 'hash', 'id', 'keys', 'sign']); expect(JSON.stringify(s)).not.toContain('secret-1'); expect((await ask(s.link.hash)).last('no').why).toBe('invite');
  });
  it('a request and a link from before are forgotten, and the two of them stay as they are', async () => {
    const p = await pair(); await p.r.leave(); await p.a.leave(); const s = store.m.get('state'); store.m.set('state', { ...s, link: undefined, invite: { hash: await sha('old') }, claim: { sign: 'x' }, declined: 5, wish: { at: 5 }, hush: 1, rang: 1 }); room = make();
    const a = await enter(p.A), r = await enter(p.R); expect([a.last('you').paired, r.last('you').paired]).toEqual([true, true]); expect(Object.keys(store.m.get('state')).filter((k) => ['invite', 'claim', 'declined', 'wish', 'hush', 'rang'].includes(k))).toEqual([]); expect((await ask('old')).last('no').why).toBe('invite');
  });
  it('the link ends when he stops it, and when a newer one is made; keys that were in one never come in another', async () => {
    const r = await asOwner(await device()), A = await link(r, 'two'); await r.say({ t: 'unlink' }); expect(r.last('door').door.link).toBe(null); expect((await open(A, 'two', '3')).last('no').why).toBe('invite');
    const B = await link(r, 'three'), C = await link(r, 'four'); expect((await open(B, 'three', '4')).last('no').why).toBe('invite'); expect((await enter(B)).last('no').why).toBe('unknown'); expect((await open(C, 'four', '5')).last('you').who).toBe('anji');
    await r.say({ t: 'link', hash: await sha('five'), sign: C.sign, box: C.box, keys: WRAPPED }); expect(r.last('no').why).toBe('bad'); await r.say({ t: 'lock', sign: C.sign, sig: await (async () => 'QUJD')() }); expect(r.last('no').why).toBe('bad');
    for (const m of [{ hash: 'x' }, { sign: 'x' }, { box: 5 }, { keys: '' }, { keys: 'x'.repeat(LIMITS.wrap + 1) }, { keys: '<b>' }]) { const D = await device(); T += 60000; await r.say({ t: 'link', hash: await sha('six'), sign: D.sign, box: D.box, keys: WRAPPED, ...m }); expect(r.last('no').why, JSON.stringify(m).slice(0, 40)).toBe('bad'); } expect(store.m.get('state').link.hash).toBe(await sha('four'));
  });
  it('stopped after it was used: every phone that came in with it is out, that link is over, and a new one is the way back to the same seat', async () => {
    const p = await pair(); await p.a.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); await p.r.say({ t: 'lock', sign: p.A.sign, sig: await p.R.by('lock', p.A.sign) }); expect(p.a.closed[1]).toMatch(/^revoked /); expect(p.r.last('door').door).toMatchObject({ why: 'revoked', link: null });
    expect((await open(p.A, 'secret-1', '9.1.1.1')).last('no').why).toBe('invite'); expect((await enter(p.A)).last('no').why).toMatch(/^revoked /); await p.r.say({ t: 'link', hash: await sha('again'), sign: p.A.sign, box: p.A.box, keys: WRAPPED }); expect(p.r.last('no').why).toBe('bad');
    const B = await link(p.r, 'secret-2'), b = await open(B, 'secret-2'); expect(b.last('you')).toMatchObject({ who: 'anji', paired: true }); expect(p.r.last('paired')).toMatchObject({ again: true, door: { locked: 0, back: true } }); await b.say({ t: 'here' }); expect(p.r.last('door').door.in).toBe(T);
  });
  it('she steps out by her own word: no knocks, no place on the map, her seat stays, and the same link brings her back', async () => {
    const p = await pair(); await p.a.say({ t: 'push-on', sub: { endpoint: 'https://fcm.googleapis.com/a', keys: { p256dh: b64(new Uint8Array(65).fill(4)), auth: b64(new Uint8Array(16)) } } }); await p.a.say({ t: 'where-on', min: 60 }); await p.a.say({ t: 'leave' }); expect(p.a.closed).toEqual([4003, 'left']); expect(p.r.last('door').door).toMatchObject({ left: T, locked: 0 }); expect(p.r.last('where-state').where.anji).toBe(0);
    await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); expect(pushed).toEqual([]); const b = await open(p.A); expect(b.last('you').who).toBe('anji'); expect(b.last('letter').id).toBe('letter-01'); expect(p.r.last('door').door.left).toBe(0);
  });
  it('a phone that is hers from before the one link stays in; when she opens the link its keys give way to the ones in it, and what it had written waits for him', async () => {
    const p = await older(), A = await link(p.r, 'new'); await p.r.leave(); await p.a.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); const a = await open(A, 'new'); expect(a.last('you')).toMatchObject({ who: 'anji', paired: true }); expect(p.a.closed).toEqual([4003, 'moved']); expect((await enter(p.A)).last('no').why).toBe('moved');
    const r = await enter(p.R); expect(r.last('you').mate.sign).toBe(A.sign); expect(r.last('letter').id).toBe('letter-01');
    store = memory(); list = []; room = make(); const q = await older(); await q.a.say({ t: 'leave' }); expect(q.a.closed).toEqual([4003, 'left']); expect((await enter(q.A)).last('no').why).toBe('left'); // no link carries those keys: they are over, the seat is not
  });
  it('strangers cannot fill the doorway or use up his tries', async () => {
    const { R } = await pair(); for (let i = 0; i < 60; i++) await connect(`7.7.${i % 6}.1`); expect((await enter(R)).last('you').who).toBe('ryan'); expect(list.filter((c) => !c.gone && !c.meta.who).length).toBeLessThanOrEqual(LIMITS.strangers);
    const X = await device(); for (let i = 0; i < 60; i++) await asOwner(X, 'wrong-wrong-wrong-wrong', { ip: `2001:db8:${i % 12}::${i}` }); expect((await asOwner(X, 'wrong-wrong-wrong-wrong', { ip: '2001:db8:1::ffff' })).last('no').why).toBe('wait'); expect((await asOwner(R, OWNER, { ip: '3.3.3.3', again: true })).last('you').who).toBe('ryan');
  });
  it('a gift changes hands only when it is taken', async () => {
    const p = await pair(); expect((await move(p.r, { do: 'gift', k: 'tea' })).why).toBe('outside'); await go(p);
    for (const k of ['constructor', 'gold', ['tea']]) expect((await move(p.r, { do: 'gift', k })).why).toBe('bad');
    await move(p.r, { do: 'gift', k: 'tea' }); expect((await move(p.r, { do: 'take', yes: true })).why).toBe('own'); expect((await move(p.a, { do: 'gift', k: 'star' })).why).toBe('busy'); await move(p.a, { do: 'take', yes: false }); expect(store.m.get('state').doc.got).toEqual({ ryan: {}, anji: {} });
    await move(p.r, { do: 'gift', k: 'tea' }); await move(p.a, { do: 'take', yes: true }); expect(store.m.get('state').doc.got).toEqual({ ryan: {}, anji: { tea: 1 } }); expect((await move(p.a, { do: 'take', yes: true })).why).toBe('gone');
    await move(p.a, { do: 'prefer', k: 'gesture', on: false }); expect((await move(p.r, { do: 'gift', k: 'tea' })).why).toBe('declined');
  });
  it('odd answers from a stranger are only refused', async () => { const X = await device(), c = await connect(); for (const code of [{ toString: 1 }, null, ['x']]) await c.say({ t: 'owner', code, sign: X.sign, box: X.box, sig: await X.by('owner', c.meta.n, X.sign, X.box) }); await c.say({ t: 'claim', auth: { toString: 1 }, sign: X.sign, box: X.box, mac: 'bWFj', sig: await X.by('claim', c.meta.n, X.sign, X.box) }); expect(c.got.filter((m) => m.t === 'no').map((m) => m.why)).toEqual(['code', 'code', 'code', 'invite']); });
  it('guessing is cut off', async () => {
    const r = await asOwner(await device()), A = await link(r, 'good');
    for (let i = 0; i < LIMITS.tries; i++) await open(await device(), `guess${i}`, '9.9.9.9');
    expect((await open(A, 'good', '9.9.9.9')).last('no').why).toBe('wait');
  });
  it('a third device gets nothing: not by key, not by another’s name, not by an old signature', async () => {
    const { R, A } = await pair(), X = await device();
    expect((await enter(X)).last('no').why).toBe('unknown');
    const c = await connect(); await c.say({ t: 'in', id: A.id, sig: await X.by('in', c.meta.n, A.id) }); expect(c.last('no').why).toBe('unknown');
    const first = await connect(), sig = await R.by('in', first.meta.n, R.id), second = await connect();
    await second.say({ t: 'in', id: R.id, sig }); expect(second.last('no').why).toBe('unknown'); expect(second.last('you')).toBeUndefined();
  });
  it('there is no third person: the seat is one, and whoever has the link sits in it instead of the page before', async () => { const p = await pair(); const b = await open(p.A, 'secret-1', '9.9.9.9'); expect(p.a.closed).toEqual([4001, 'elsewhere']); expect(b.last('you').who).toBe('anji'); expect(Object.keys(store.m.get('state').devices)).toEqual(['ryan', 'anji']); });
  it('unpairing shuts her out at once and deletes the waiting letters, but keeps what they finished', async () => {
    const p = await pair(); await go(p);
    await p.a.leave(); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' });
    const s = store.m.get('state'); s.doc.finished = { star: 1 }; store.m.set('state', s); room = make();
    const r = await enter(p.R), a = await enter(p.A);
    await r.say({ t: 'unpair' }); expect(r.last('no').why).toBe('panel'); expect(a.closed).toBeNull(); await reopen(r);
    await r.say({ t: 'unpair' });
    expect(a.closed[1]).toBe('unpaired'); expect((await enter(p.A)).last('no').why).toBe('unknown');
    expect([...store.m.keys()]).toEqual(['state']); expect(store.m.get('state').doc.finished).toEqual({ star: 1 });
  });
  it('a lost phone: the code starts again on a new device and ends the old one', async () => {
    const p = await pair(), N = await device();
    expect((await asOwner(N)).last('no').why).toBe('exists');
    const r = await asOwner(N, OWNER, { again: true }); expect(r.last('you')).toMatchObject({ who: 'ryan', paired: false });
    expect(p.r.closed).toBeTruthy(); expect((await enter(p.R)).last('no').why).toBe('replaced'); expect((await enter(p.A)).last('no').why).toBe('unknown');
  });
  it('two phones opening the same link at the same moment: one line, one seat, and neither is lost', async () => {
    const r = await asOwner(await device()), A = await link(r, 'once');
    const got = await Promise.all([open(A, 'once', '7'), open(A, 'once', '8')]);
    expect(got.every((c) => c.last('you')?.who === 'anji')).toBe(true); expect(got.filter((c) => !c.gone)).toHaveLength(1); expect(r.got.filter((m) => m.t === 'paired')).toHaveLength(1);
  });
  it('a sign-in ends after twelve hours, and the key opens it again', async () => { const p = await pair(); T += LIMITS.session + 1; await p.a.say({ t: 'typing', on: true }); expect(p.a.closed).toEqual([4005, 'again']); expect((await enter(p.A)).last('you').who).toBe('anji'); });
  it('the same device twice: the newer connection stays, the older is told', async () => { const p = await pair(), r2 = await enter(p.R); expect(p.r.closed).toEqual([4001, 'elsewhere']); expect(r2.last('online').online.anji.on).toBe(true); });
});

describe('sealed letters', () => {
  it('are passed on, confirmed, and deleted here once they arrive', async () => {
    const p = await pair();
    await p.r.say({ t: 'letter', id: 'letter-01', ct: 'c2VhbGVk' });
    const l = p.a.last('letter'); expect(l.ct).toBe('c2VhbGVk'); expect(store.list('l:anji:').size).toBe(1);
    await p.a.say({ t: 'got', seqs: [l.seq] });
    expect(store.list('l:').size).toBe(0); expect(p.r.last('got').ids).toEqual(['letter-01']);
  });
  it('wait for somebody who is away, also when the room was asleep in between', async () => {
    const p = await pair(); await p.a.leave();
    for (const i of [1, 2, 3]) await p.r.say({ t: 'letter', id: `letter-0${i}`, ct: 'QUJD' });
    await p.r.leave(); room = make();
    const a = await enter(p.A); expect(a.got.filter((m) => m.t === 'letter').map((m) => m.id)).toEqual(['letter-01', 'letter-02', 'letter-03']);
    await a.say({ t: 'got', seqs: a.got.filter((m) => m.t === 'letter').map((m) => m.seq) }); await a.say({ t: 'read', ids: ['letter-01'] });
    const r = await enter(p.R); expect(r.last('got')).toBeTruthy(); expect(r.last('read').ids).toEqual(['letter-01']);
  });
  it('taken back by the thousand while the other is away: neither the notes nor their signatures grow past the limit, and it is not answered as kept', async () => {
    const p = await pair(); await p.a.leave(); for (let i = 0; i < LIMITS.notes + 60; i++) { T += 250; await p.r.say({ t: 'unsend', id: `letter-${10000 + i}` }); }
    await p.r.say({ t: 'status', s: 'busy' }); // anything that is written down writes down all of it
    const s = store.m.get('state'); expect(s.notes.anji.unsend).toHaveLength(LIMITS.notes); expect(Object.keys(s.sigs.anji)).toHaveLength(LIMITS.notes); expect(p.r.got.filter((m) => m.t === 'unsend-ok')).toHaveLength(LIMITS.notes);
  }, 30000);
  it('sent twice is one letter', async () => { const p = await pair(); await p.a.leave(); for (let i = 0; i < 3; i++) await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); expect(store.list('l:anji:').size).toBe(1); });
  it('taken back before it arrived, it is gone from here', async () => { const p = await pair(); await p.a.leave(); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); await p.r.say({ t: 'unsend', id: 'letter-01' }); expect(store.list('l:').size).toBe(0); });
  it('nothing but sealed text is accepted, and nobody acknowledges somebody else’s letter', async () => {
    const p = await pair(); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'مرحبا' }); expect(p.r.last('no').why).toBe('bad');
    await p.a.leave(); await p.r.say({ t: 'letter', id: 'letter-02', ct: 'QUJD' }); await p.r.say({ t: 'got', seqs: [1, 2, 3] }); expect(store.list('l:anji:').size).toBe(1);
  });
  it('are not kept past thirty days', async () => { const p = await pair(); await p.a.leave(); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); T += LIMITS.keep + 1; await room.alarm(); expect(store.list('l:').size).toBe(0); });
  it('the oldest one left behind wakes the room by itself', async () => {
    let at = 0; room = createRoom({ store, conns: () => list.filter((c) => !c.gone), now: () => T, owner: OWNER, wake: (t) => { at = t; } }); const p = await pair(); await p.a.leave(); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); await p.r.leave();
    for (let i = 0; i < 5 && [...store.m.keys()].some((k) => k.startsWith('l:')); i++) { expect(at).toBeGreaterThan(T); T = at; at = 0; await room.alarm(); await room.settled(); } expect([...store.m.keys()]).toEqual(['state']); expect(T).toBeLessThan(1.8e12 + LIMITS.keep + 60000);
  });
  it('a plan with a poisoned name or something hidden in it is refused or cleaned', async () => { const p = await pair(); for (const k of ['constructor', ['walk'], { a: 1 }]) expect((await move(p.r, { do: 'plan', k, place: 'market' })).why).toBe('bad'); expect((await move(p.r, { do: 'plan', k: 'walk', place: 'market', id: { big: 'x' } })).ok).toBe(true); expect(store.m.get('state').doc.plan.id).toBeUndefined(); });
  it('letters of the same instant get times that rise, so their order survives a page opened again', async () => { const p = await pair(); for (let i = 0; i < 5; i++) await p.r.say({ t: 'letter', id: `letter-${100 + i}`, ct: 'QUJD' }); const at = p.a.got.filter((m) => m.t === 'letter').map((m) => m.at); expect(at.length).toBe(5); for (let i = 1; i < 5; i++) expect(at[i]).toBeGreaterThan(at[i - 1]); });
  it('too many at once are refused, not lost in silence', async () => { const p = await pair(); for (let i = 0; i < 40; i++) await p.r.say({ t: 'letter', id: `letter-${100 + i}`, ct: 'QUJD' }); expect(p.r.last('letter-no').why).toBe('slow'); });
});

describe('one world', () => {
  const body = { x: 1, z: 2, y: 3, r: 0.5, v: 1.4, s: 'world', p: 'stand', t: 5 };
  it('passes a body on only between two who are in it', async () => {
    const p = await pair(); await p.r.say({ t: 'world', on: true }); await p.r.say({ t: 'b', b: body }); expect(p.a.last('b')).toBeUndefined();
    await p.a.say({ t: 'world', on: true }); await p.r.say({ t: 'b', b: { ...body, evil: '<b>' } }); expect(p.a.last('b').b).toEqual(body);
  });
  it('drops a malformed body', () => { for (const b of [null, {}, { ...body, x: NaN }, { ...body, x: 1e9 }, { ...body, c: ['tank', 1, 2, 3, 4, 5, 6, 7, 8] }, { ...body, m: '<x>' }]) expect(cleanBody(b)).toBeNull(); });
  it('one driver to a car; a repeated move counts once', async () => {
    const p = await pair(); await go(p);
    expect((await move(p.r, { do: 'seat', car: 'gtr', seat: 'driver' }, 'same-move-1')).ok).toBe(true);
    const rev = store.m.get('state').doc.rev; await move(p.r, { do: 'seat', car: 'gtr', seat: 'driver' }, 'same-move-1'); expect(store.m.get('state').doc.rev).toBe(rev);
    expect((await move(p.a, { do: 'seat', car: 'gtr', seat: 'driver' })).why).toBe('taken');
    expect((await move(p.a, { do: 'seat', car: 'zefiro', seat: 'front' })).why).toBe('empty');
    expect((await move(p.a, { do: 'seat', car: 'gtr', seat: 'front' })).ok).toBe(true);
    await move(p.r, { do: 'leave', at: [5, 6, 1] }); expect(store.m.get('state').doc).toMatchObject({ seats: { gtr: {} }, parked: { gtr: [5, 6, 1] } });
  });
  it('a dropped line keeps the seat for a moment, then frees it', async () => {
    const p = await pair(); await go(p); await move(p.r, { do: 'seat', car: 'gtr', seat: 'driver' });
    await p.r.leave(); T += 5000; await room.alarm(); expect(store.m.get('state').doc.seats.gtr.driver).toBe('ryan');
    const r = await enter(p.R); await r.say({ t: 'world', on: true }); T += LIMITS.grace; await room.alarm(); expect(store.m.get('state').doc.seats.gtr.driver).toBe('ryan');
    await r.leave(); T += LIMITS.grace + 1; await room.alarm(); expect(store.m.get('state').doc.seats.gtr.driver).toBeUndefined();
  });
  it('nothing is done from outside the world, except asking and answering', async () => { const p = await pair(); expect((await move(p.r, { do: 'ask', k: 'snow' })).why).toBe('outside'); expect((await move(p.r, { do: 'plan', k: 'walk', place: 'market' })).ok).toBe(true); });
  it('what somebody declines does not reach them', async () => {
    const p = await pair(); await go(p); await move(p.a, { do: 'prefer', k: 'snow', on: false });
    await p.r.say({ t: 'fx', e: { k: 'throw', id: 'ball-0001', x: 0, y: 1, z: 0, vx: 1, vy: 2, vz: 3 } }); expect(p.a.last('fx')).toBeUndefined(); expect((await move(p.r, { do: 'ask', k: 'snow' })).why).toBe('declined');
  });
  it('a duel is counted by the one who was hit', async () => {
    const p = await pair(); await go(p); await move(p.r, { do: 'ask', k: 'snow' }); expect((await move(p.r, { do: 'reply', yes: true })).why).toBe('own'); await move(p.a, { do: 'reply', yes: true });
    for (let i = 0; i < 5; i++) { T += 1000; await move(p.a, { do: 'hit' }); }
    expect(p.r.last('doc').say).toEqual({ k: 'won', by: 'ryan', score: { ryan: 5, anji: 0 } });
  });
});

describe('games', () => {
  const start = async (k) => { const p = await pair(); await go(p); await move(p.r, { do: 'ask', k }); expect(store.m.get('state').doc.game).toBeNull(); await move(p.a, { do: 'reply', yes: true }); return p; };
  it('a no is a no, and an old question is not answered', async () => {
    const p = await pair(); await go(p); await move(p.r, { do: 'ask', k: 'tag' }); await move(p.a, { do: 'reply', yes: false }); expect(p.r.last('doc').say).toMatchObject({ k: 'not-now' }); expect(store.m.get('state').doc.game).toBeNull();
    await move(p.r, { do: 'ask', k: 'tag' }); T += 61000; expect((await move(p.a, { do: 'reply', yes: true })).why).toBe('gone');
  });
  it('hide and seek: nobody is found while the eyes are still shut, nor by the one who hides', async () => { const p = await start('hide'); expect((await move(p.r, { do: 'caught' })).why).toBe('soon'); T += 21000; expect((await move(p.a, { do: 'caught' })).why).toBe('gone'); await move(p.r, { do: 'caught' }); expect(p.a.last('doc').say).toMatchObject({ k: 'found', by: 'ryan' }); });
  it('tag changes hands, and the clock ends it', async () => { const p = await start('tag'); expect((await move(p.r, { do: 'caught' })).why).toBe('soon'); T += 3000; await move(p.r, { do: 'caught' }); expect(store.m.get('state').doc.game.it).toBe('anji'); expect((await move(p.r, { do: 'time-up' })).why).toBe('soon'); T += 1e5; await move(p.r, { do: 'time-up' }); expect(p.a.last('doc').say).toEqual({ k: 'over', game: 'tag', won: 'ryan' }); });
  it('only he takes a car out, and not from under her', async () => { const p = await pair(); await go(p); expect((await move(p.a, { do: 'out', car: 'gtr' })).why).toBe('bad'); expect((await move(p.r, { do: 'out', car: 'gtr' })).ok).toBe(true); await move(p.a, { do: 'seat', car: 'gtr', seat: 'driver' }); expect((await move(p.r, { do: 'out', car: 'lambo' })).why).toBe('taken'); });
});

describe('plans and missions', () => {
  it('asked, answered with another idea, accepted, and done when both are there', async () => {
    const p = await pair(); await go(p);
    await move(p.r, { do: 'plan', k: 'walk', place: 'market' }); expect((await move(p.r, { do: 'answer', yes: true })).why).toBe('own');
    await move(p.a, { do: 'answer', instead: { k: 'sunset', place: 'lookout' } }); await move(p.r, { do: 'answer', yes: true });
    expect(store.m.get('state').doc.on).toMatchObject({ k: 'sunset', place: 'lookout' });
    await move(p.r, { do: 'there' }); expect(p.r.last('doc').say).toBeUndefined(); await move(p.a, { do: 'there' }); expect(p.r.last('doc').say).toEqual({ k: 'together', plan: 'sunset' });
  });
  it('silence is not a yes', async () => { const p = await pair(); await go(p); await move(p.r, { do: 'plan', k: 'walk', place: 'market' }); T += 31 * 60000; expect((await move(p.a, { do: 'answer', yes: true })).why).toBe('gone'); });
  it.each(Object.keys(MISSIONS))('«%s» needs both, in order, and can be finished', (id) => {
    let d = act(freshDoc(), 'ryan', { do: 'mission', id }, 1000).doc, now = 2000, used = new Set();
    const s = secrets(d.mission.seed);
    expect(act(d, 'ryan', { do: 'step', id: MISSIONS[id].steps.at(-1).id }, now)).toMatchObject({ ok: false, why: 'closed' });
    for (let i = 0; i < 40 && d.mission; i++) {
      const step = openSteps(d.mission)[0], who = step.who === 'anji' ? ['anji'] : step.who === 'ryan' ? ['ryan'] : step.who === 'both' ? ['ryan', 'anji'] : ['anji'];
      if (step.who === 'ryan' || step.who === 'anji') expect(act(d, step.who === 'ryan' ? 'anji' : 'ryan', { do: 'step', id: step.id, answer: s[step.code] }, now)).toMatchObject({ why: 'other' });
      if (step.ride && !d.seats.hers) { expect(act(d, 'anji', { do: 'step', id: step.id }, now)).toMatchObject({ why: 'apart' }); d = act(d, 'anji', { do: 'seat', car: 'hers', seat: 'driver' }, now).doc; expect(act(d, 'anji', { do: 'step', id: step.id }, now)).toMatchObject({ why: 'apart' }); d = act(d, 'ryan', { do: 'seat', car: 'hers', seat: 'front' }, now).doc; used.add('ryan'); }
      if (step.code) expect(act(d, who[0], { do: 'step', id: step.id, answer: 'no' }, now)).toMatchObject({ why: 'wrong' });
      for (const w of who) { used.add(w); const r = act(d, w, { do: 'step', id: step.id, answer: s[step.code] }, (now += 500)); expect(r.ok).toBe(true); d = r.doc; }
    }
    expect(d.mission).toBeNull(); expect(d.finished[id]).toBe(1); expect(used.size).toBe(2);
  });
  it('two hands too far apart in time do not count as together', () => {
    let d = freshDoc(); d.mission = { id: 'wires', seed: 7, done: ['r-box', 'a-pick'], held: {}, at: 0 };
    d = act(d, 'ryan', { do: 'step', id: 'both-up' }, 1000).doc; d = act(d, 'anji', { do: 'step', id: 'both-up' }, 5000).doc; expect(d.mission).toBeTruthy();
    d = act(d, 'ryan', { do: 'step', id: 'both-up' }, 6000).doc; expect(d.mission).toBeNull();
  });
  it('a mission goes on where it was after both have been away', async () => {
    const p = await pair(); await go(p); await move(p.r, { do: 'mission', id: 'halves' }); await move(p.r, { do: 'step', id: 'r-half' });
    await p.r.leave(); await p.a.leave(); T += 3 * 86400000; await room.alarm(); room = make();
    const r = await enter(p.R); expect(r.last('you').doc.mission).toMatchObject({ id: 'halves', done: ['r-half'] });
  });
});

describe('real places', () => {
  it('nothing passes before its owner says so, after they stop, or after the time they gave', async () => {
    const p = await pair(), send = () => p.r.say({ t: 'where', ct: 'cGxhY2U' }), count = () => p.a.got.filter((m) => m.t === 'where').length;
    expect(p.r.last('you').where).toEqual({ ryan: 0, anji: 0 }); await send(); expect(count()).toBe(0);
    await p.r.say({ t: 'where-on', min: 15 }); await send(); expect(count()).toBe(1);
    await p.r.say({ t: 'where-off' }); T += 3000; await send(); expect(count()).toBe(1); expect(p.a.last('where-state').where.ryan).toBe(0);
    await p.r.say({ t: 'where-on', min: 15 }); T += 15 * 60000 + 1; await send(); expect(count()).toBe(1);
  });
  it('one person’s yes is not the other’s, and nothing is stored', async () => { const p = await pair(); await p.r.say({ t: 'where-on', min: 60 }); await p.a.say({ t: 'where', ct: 'cGxhY2U' }); expect(p.r.last('where')).toBeUndefined(); await p.r.say({ t: 'where', ct: 'cGxhY2U' }); expect(JSON.stringify([...store.m])).not.toContain('cGxhY2U'); });
});

describe('the secret of the link', () => {
  it('cannot be guessed: a few wrong ones and that network waits; the same old link pressed again and again is not guessing', async () => {
    const r = await asOwner(await device()), A = await link(r); for (let i = 0; i < 20; i++) expect((await ask('an-old-link', '7.7.7.7')).last('no').why).toBe('invite'); expect((await open(A, 'secret-1', '7.7.7.7')).last('you').who).toBe('anji');
    for (let i = 0; i < LIMITS.tries; i++) expect((await ask(`nope-${i}`, '8.8.8.8')).last('no').why).toBe('invite'); expect((await ask('secret-1', '8.8.8.8')).last('no').why).toBe('wait'); expect((await ask('nope-9', '8.8.8.8')).last('no').why).toBe('wait'); T += LIMITS.lock + 1; expect((await open(A, 'secret-1', '8.8.8.8')).last('you').who).toBe('anji');
  });
  it('he is knocked for once, when she is really in, and not at every opening', async () => {
    const r = await asOwner(await device()); await r.say({ t: 'push-on', sub: { endpoint: 'https://fcm.googleapis.com/r', keys: { p256dh: b64(new Uint8Array(65).fill(4)), auth: b64(new Uint8Array(16)) } } }); await r.say({ t: 'eyes', on: false }); const A = await link(r);
    await ask('secret-1'); await room.settled(); expect(pushed).toEqual([]); const a = await open(A); await room.settled(); expect(r.last('door')?.door.in ?? 0).toBe(0); await a.say({ t: 'here' }); expect(pushed.map(([, m]) => m.k)).toEqual(['joined']); expect(r.last('door').door.in).toBe(T);
    T += DAY; await (await open(A)).say({ t: 'here' }); expect(pushed).toHaveLength(1);
  });
});
describe('whether somebody is there', () => {
  it('busy only by their own word, away when nobody looks, off when gone; and it survives the line', async () => {
    const p = await pair(), as = () => p.r.last('online').online.anji.as; expect(as()).toBe('free');
    await p.a.say({ t: 'eyes', on: false }); expect(as()).toBe('away'); await p.a.say({ t: 'eyes', on: true }); expect(as()).toBe('free');
    await p.a.say({ t: 'status', s: 'busy' }); expect(as()).toBe('busy'); await p.a.say({ t: 'eyes', on: false }); expect(as()).toBe('busy');
    await p.a.say({ t: 'status', s: 'dancing' }); expect(as()).toBe('busy'); await p.a.leave(); expect(as()).toBe('off'); await enter(p.A); expect(as()).toBe('busy');
  });
  it('a letter to somebody busy is delivered all the same', async () => { const p = await pair(); await p.a.say({ t: 'status', s: 'busy' }); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); expect(p.a.last('letter').id).toBe('letter-01'); });
});
describe('what was read or taken back', () => {
  it('is repeated until the other device says it has it', async () => {
    const p = await pair(); await p.a.say({ t: 'read', ids: ['letter-01'] }); expect(p.a.last('read-ok').ids).toEqual(['letter-01']); expect(p.r.last('read').ids).toEqual(['letter-01']);
    await p.r.leave(); const again = await enter(p.R); expect(again.last('read').ids).toEqual(['letter-01']); await again.say({ t: 'noted', k: 'read', ids: ['letter-01'] }); await again.leave(); expect((await enter(p.R)).last('read')).toBeUndefined();
    await p.a.say({ t: 'noted', k: 'constructor', ids: ['x'] }); await p.a.say({ t: 'noted', k: 'got', ids: 5 }); await p.a.say({ t: 'unsend', id: 'letter-02' }); expect(p.a.last('unsend-ok').id).toBe('letter-02');
  });
});

describe('knocking', () => {
  const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } };
  const away = async (prefs = {}) => { const p = await pair(); await p.a.say({ t: 'push-on', sub, prefs: { ...PREFS, ...prefs } }); await p.a.leave(); return p; };
  it('says what kind, never what', async () => { const p = await away(); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'c2VjcmV0' }); expect(pushed).toEqual([[sub.endpoint, { k: 'letter' }]]); });
  it('not while she is looking, not for what she switched off, not in her quiet hours, not twice in a minute', async () => {
    const p = await pair(); await p.a.say({ t: 'push-on', sub, prefs: PREFS }); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); expect(pushed).toHaveLength(0);
    await p.a.say({ t: 'eyes', on: false }); await p.r.say({ t: 'letter', id: 'letter-02', ct: 'QUJD' }); await p.r.say({ t: 'letter', id: 'letter-03', ct: 'QUJD' }); expect(pushed).toHaveLength(1);
    T += 61000; await p.a.say({ t: 'prefs', prefs: { ...PREFS, letter: false } }); await p.r.say({ t: 'letter', id: 'letter-04', ct: 'QUJD' }); expect(pushed).toHaveLength(1);
  });
  it('once she has looked, the next one knocks again at once', async () => {
    const p = await away(); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); await p.r.say({ t: 'letter', id: 'letter-02', ct: 'QUJD' }); expect(pushed).toHaveLength(1);
    const a = await enter(p.A); await a.leave(); await p.r.say({ t: 'letter', id: 'letter-03', ct: 'QUJD' }); expect(pushed).toHaveLength(2);
  });
  it('a gift or a game waiting on a page nobody looks at knocks as an activity, under the switch for plans', async () => {
    const p = await pair(); await go(p); await p.a.say({ t: 'push-on', sub: { endpoint: 'https://fcm.googleapis.com/a', keys: { p256dh: b64(new Uint8Array(65).fill(4)), auth: b64(new Uint8Array(16)) } } }); await p.a.say({ t: 'eyes', on: false });
    await move(p.r, { do: 'ask', k: 'hide' }); expect(pushed.map(([, m]) => m)).toEqual([{ k: 'activity' }]); T += 120000; await p.a.say({ t: 'prefs', prefs: { ...PREFS, plan: false } }); await move(p.a, { do: 'reply', yes: false }); await move(p.r, { do: 'ask', k: 'hide' }); expect(pushed).toHaveLength(1);
  });
  it('quiet hours go past midnight and follow her clock', () => { const at = (h) => Date.UTC(2026, 11, 22, h); const p = { quiet: [22, 7], tz: 180 }; expect(quietNow(p, at(20))).toBe(true); expect(quietNow(p, at(3))).toBe(true); expect(quietNow(p, at(5))).toBe(false); expect(quietNow({ quiet: null, tz: 0 }, at(2))).toBe(false); });
  it('an address that is not a browser’s push service is refused', async () => { const p = await pair(); for (const e of ['http://fcm.googleapis.com/x', 'https://evil.example/x', 'https://fcm.googleapis.com.evil.example/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com:8443/x']) { await p.a.say({ t: 'push-on', sub: { ...sub, endpoint: e } }); expect(p.a.last('no').why).toBe('push'); } });
  it('an address that has died is forgotten', async () => { const p = await away(); pushAnswer = 'gone'; await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); expect(store.m.get('state').devices.anji.push).toBeUndefined(); });
  it('that something waits goes to each of the two, in the owner’s words and by each device’s own morning, and only with the code; where nothing waits, nobody is told', async () => {
    const p = await away(); await p.r.say({ t: 'push-on', sub: { ...sub, endpoint: 'https://fcm.googleapis.com/his' }, prefs: PREFS }); await p.r.leave(); expect(await room.announce(OWNER, 'present')).toEqual({ ok: false, why: 'none' });
    room = createRoom({ store, conns: () => list.filter((c) => !c.gone), now: () => T, owner: OWNER, push: async (s, m) => { pushed.push([s.endpoint, m]); return 'ok'; }, present: async () => ({ words: { news: 'خبر', dawn: 'صباح' } }) });
    expect(await room.announce('nope', 'present')).toEqual({ ok: false, why: 'code' }); expect(pushed).toEqual([]); expect(await room.announce(OWNER, 'present')).toEqual({ ok: true, ryan: 'ok', anji: 'ok' }); const w = () => Object.fromEntries(pushed.splice(0).map(([e, m]) => [e === sub.endpoint ? 'anji' : 'ryan', m])), noon = { k: 'update', w: 'خبر' }; w();
    // where it is morning for one of them it may be evening for the other
    const hour = new Date(T).getUTCHours(), east = (h) => ((h - hour + 36) % 24 - 12) * 60; for (const [his, hers] of [[8, 20], [20, 8], [3, 12]]) { const S = store.m.get('state'); S.devices.ryan.prefs = { ...PREFS, tz: east(his) }; S.devices.anji.prefs = { ...PREFS, tz: east(hers) }; T += 61000; room = createRoom({ store, conns: () => [], now: () => T, owner: OWNER, push: async (s, m) => { pushed.push([s.endpoint, m]); return 'ok'; }, present: async () => ({ words: { news: 'خبر', dawn: 'صباح' } }) }); await room.announce(OWNER, 'present'); expect(w()).toEqual({ ryan: his === 8 ? { k: 'update', w: 'صباح' } : noon, anji: hers === 8 ? { k: 'update', w: 'صباح' } : noon }); }
    expect(await room.announce(OWNER, 'present')).toEqual({ ok: true, ryan: 'soon', anji: 'soon' }); expect(pushed).toEqual([]);
  });
  it('and each device has its own answer: one that never switched notifications on does not keep it from the other', async () => {
    await away(); room = createRoom({ store, conns: () => [], now: () => T, owner: OWNER, push: async (s, m) => { pushed.push([s.endpoint, m]); return 'ok'; }, present: async () => ({ words: { news: 'خبر' } }) }); expect(await room.announce(OWNER, 'present')).toEqual({ ok: true, ryan: 'nosub', anji: 'ok' }); expect(pushed).toEqual([[sub.endpoint, { k: 'update', w: 'خبر' }]]);
  });
  it('news of the game needs the owner’s code', async () => { await away(); expect(await room.announce('nope', 'update')).toEqual({ ok: false, why: 'code' }); expect(await room.announce(OWNER, 'letter')).toEqual({ ok: false, why: 'kind' }); expect((await room.announce(OWNER, 'update')).anji).toBe('ok'); });
});

describe('what the review of 2026-12-23 found, in the room', () => {
  it('back only as far as the menu: the seat is let go when the time is up, and another may take it', async () => {
    const p = await pair(); await go(p); expect((await move(p.a, { do: 'seat', car: 'gtr', seat: 'driver' })).ok).toBe(true);
    await p.a.leave(); T += 3000; const a2 = await enter(p.A); expect(a2.last('you').who).toBe('anji'); expect((await move(p.r, { do: 'seat', car: 'gtr', seat: 'driver' })).why).toBe('taken');
    T += LIMITS.grace; await room.alarm(); await room.settled(); expect((await move(p.r, { do: 'seat', car: 'gtr', seat: 'driver' })).ok).toBe(true);
  });
  it('back in the world in time, the seat is still theirs', async () => {
    const p = await pair(); await go(p); await move(p.a, { do: 'seat', car: 'gtr', seat: 'driver' }); await p.a.leave(); T += 3000; const a2 = await enter(p.A); await a2.say({ t: 'world', on: true, build: 'x' });
    T += LIMITS.grace + 1; await room.alarm(); await room.settled(); expect((await move(p.r, { do: 'seat', car: 'gtr', seat: 'driver' })).why).toBe('taken');
  });
  it('a phone that lost its network without a word is not shown as there for ever: its seat goes, and what waits for it knocks', async () => {
    const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: `B${'A'.repeat(86)}`, auth: 'a'.repeat(22) } }, p = await pair(), alive = { r: T, a: T }; p.r.seen = () => alive.r; p.a.seen = () => alive.a; await go(p); await p.a.say({ t: 'push-on', sub }); await move(p.a, { do: 'seat', car: 'gtr', seat: 'driver' });
    // both pages say «ping» once a minute, hidden ones too: nobody is sent away
    for (let i = 0; i < 6; i++) { T += 60000; alive.r = alive.a = T; await room.alarm(); } expect(p.r.last('online').online.anji.on).toBe(true); expect([p.r.closed, p.a.closed]).toEqual([null, null]);
    await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); expect(pushed).toEqual([]); // she seemed to be looking
    for (let i = 0; i < 3; i++) { T += 60000; alive.r = T; await room.alarm(); await room.settled(); } expect(p.a.closed).toEqual([4010, 'silent']); expect(p.r.last('online').online.anji).toMatchObject({ on: false, as: 'off' }); expect(pushed).toEqual([[sub.endpoint, { k: 'letter' }]]);
    T += LIMITS.grace; await room.alarm(); expect((await move(p.r, { do: 'seat', car: 'gtr', seat: 'driver' })).ok).toBe(true); const back = await enter(p.A); expect(back.last('letter').id).toBe('letter-01');
  });
  it('a receipt or a taking-back there is no room for is not confirmed, so it is said again; what was kept arrives', async () => {
    const p = await pair(); await p.r.leave(); const id = (i) => `letter-${10000 + i}`;
    for (let i = 0; i < LIMITS.notes; i += 100) await p.a.say({ t: 'read', ids: Array.from({ length: 100 }, (_, k) => id(i + k)) });
    expect(p.a.got.filter((m) => m.t === 'read-ok').flatMap((m) => m.ids)).toHaveLength(LIMITS.notes); p.a.got.length = 0;
    await p.a.say({ t: 'read', ids: [id(LIMITS.notes)] }); expect(p.a.last('read-ok')).toBeUndefined();
    const r2 = await enter(p.R), had = r2.got.filter((m) => m.t === 'read').flatMap((m) => m.ids); expect(new Set(had).size).toBe(LIMITS.notes);
    for (let i = 0; i < had.length; i += 200) await r2.say({ t: 'noted', k: 'read', ids: had.slice(i, i + 200) }); await p.a.say({ t: 'read', ids: [id(LIMITS.notes)] }); expect(p.a.last('read-ok').ids).toEqual([id(LIMITS.notes)]);
  });
  it('he hears that she came in when her device has spoken from inside, once; the room opening the door is not yet that', async () => {
    const R = await device(), r = await asOwner(R), A = await link(r), a = await open(A); expect(r.last('paired').door.in).toBe(0); expect(r.got.some((m) => m.t === 'door' && m.door.in)).toBe(false); await a.leave();
    T += 3 * DAY; const b = await enter(A); expect(b.last('you').who).toBe('anji'); expect(r.got.some((m) => m.t === 'door' && m.door.in)).toBe(false); await b.say({ t: 'here' }); const at = T; expect(r.last('door').door).toMatchObject({ in: at, back: false });
    T += DAY; const n = r.got.filter((m) => m.t === 'door').length; await b.say({ t: 'here' }); await (await enter(A)).say({ t: 'here' }); expect(r.got.filter((m) => m.t === 'door')).toHaveLength(n); expect((await enter(R)).last('you').door.in).toBe(at);
  });
  it('a first phone that never came in and is replaced: the new one is a first coming in, not a return; an older pair’s is a return', async () => {
    for (const [make1, back] of [[(d) => d, false], [(d) => { delete d.in; return d; }, true]]) {
      store = memory(); list = []; room = make(); const p = await pair(); await p.a.leave(); const s = store.m.get('state'); make1(s.devices.anji); store.m.set('state', s); room = make(); const r = await enter(p.R); await reopen(r);
      const N = await link(r, 'new'), n = await open(N, 'new'); await n.say({ t: 'here' }); expect(r.last('door').door).toMatchObject({ in: T, back });
    }
  });
  it('inside, nothing of hers asks him: with his panel shut and his device away she comes in, looks around, looks for him, writes and leaves', async () => {
    const p = await pair(); await p.r.say({ t: 'panel-close' }); await p.r.leave(); await p.a.say({ t: 'world', on: true, build: 'x' }); expect(p.a.last('no')).toBeUndefined(); expect(p.a.last('online').online.anji.world).toBe(true); expect(p.a.last('online').online.ryan.on).toBe(false);
    expect((await move(p.a, { do: 'seat', car: 'gtr', seat: 'driver' })).ok).toBe(true); expect((await move(p.a, { do: 'plan', k: 'walk', place: PLANS.walk.places[0] })).ok).toBe(true); await p.a.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); expect(p.a.last('letter-ok').id).toBe('letter-01');
    const back = await enter(p.R); await back.say({ t: 'panel-open', key: KEY }); for (const t of ['move', 'teleport', 'control', 'world-off']) await back.say({ t, who: 'anji' }); expect(p.a.closed).toBe(null); expect(p.a.last('online').online.anji.world).toBe(true); await p.a.say({ t: 'world', on: false }); expect(p.a.last('no')).toBeUndefined();
  });
  it('«sent» is said only when the letter is stored, and one that could not be stored is not passed on', async () => {
    const p = await pair(), order = [], put = store.put; store.put = async (k, v) => { await Promise.resolve(); if (k.startsWith('l:')) { if (order.length === 0) { order.push('broken'); throw new Error('storage'); } order.push('stored'); } return put(k, v); };
    const send = p.r.send; p.r.send = function (m) { if (m.t === 'letter-ok') order.push('said'); return send.call(this, m); };
    await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }).catch(() => {}); expect(p.r.last('letter-ok')).toBeUndefined(); expect(p.a.last('letter')).toBeUndefined();
    await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); expect(order).toEqual(['broken', 'stored', 'said']); expect(p.a.got.filter((m) => m.t === 'letter')).toHaveLength(1);
  });
  it('the same message twice changes nothing the second time', async () => {
    const p = await pair(); await p.a.leave(); for (let i = 0; i < 2; i++) await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); const a = await enter(p.A), seq = a.last('letter').seq;
    for (let i = 0; i < 2; i++) await a.say({ t: 'got', seqs: [seq] }); expect(p.r.got.filter((m) => m.t === 'got')).toHaveLength(1); for (let i = 0; i < 2; i++) await a.say({ t: 'read', ids: ['letter-01'] }); expect(store.m.get('state').notes.ryan.read).toEqual(['letter-01']);
    for (let i = 0; i < 2; i++) await p.r.say({ t: 'unsend', id: 'letter-01' }); expect(store.m.get('state').notes.anji.unsend).toEqual(['letter-01']); for (let i = 0; i < 2; i++) await a.say({ t: 'noted', k: 'unsend', ids: ['letter-01'] }); expect(store.m.get('state').notes.anji.unsend).toEqual([]);
  });
  it('a third device can do none of it by name: every message of the two is deaf to a stranger', async () => {
    const p = await pair(), x = await connect('8.8.8.8'), was = JSON.stringify(store.m.get('state'));
    for (const m of [{ t: 'letter', id: 'letter-09', ct: 'QUJD' }, { t: 'got', seqs: [1] }, { t: 'unsend', id: 'letter-01' }, { t: 'link', hash: 'a'.repeat(64), sign: p.A.sign, box: p.A.box, keys: WRAPPED }, { t: 'unlink' }, { t: 'where-on', min: 60 }]) { T += 3000; await x.say(m); }
    expect(JSON.stringify(store.m.get('state'))).toBe(was); expect(x.got.map((m) => m.t)).toEqual(['ask']);
  });
});

describe('rough hands', () => {
  it('a frame that is too big, not JSON or of an unknown kind does no harm', async () => {
    const p = await pair(); await p.r.say({ t: '__proto__' }); await p.r.say({ t: 'constructor' }); await p.r.say({ t: 'nothing' }); expect(p.r.closed).toBeNull();
    await room.message(p.r, '{'); expect(p.r.closed[1]).toBe('form'); await room.message(p.a, 'x'.repeat(LIMITS.frame + 1)); expect(p.a.closed[1]).toBe('size');
  });
  it('a stranger who says nothing is shown out', async () => { const c = await connect(); T += LIMITS.patience + 1; await room.alarm(); expect(c.closed[1]).toBe('quiet'); });
  it('a move with a poisoned name is refused', async () => { const p = await pair(); await go(p); expect((await move(p.r, { do: 'constructor' })).why).toBe('bad'); expect((await move(p.r, { do: 'mission', id: '__proto__' })).why).toBe('bad'); });
});

describe('what the review before the release found', () => {
  const kept = () => store.m.get('state');
  /** The host's storage refuses the next `k` writes of the state. */
  const refuseWrites = (k) => { const put = store.put; store.put = (key, v) => { if (key === 'state' && k-- > 0) return Promise.reject(new Error('quota')); return put(key, v); }; };
  it('a write the host refused does not stop the ones after it: her lost phone stays shut out when the room wakes', async () => {
    const p = await pair(); refuseWrites(1); await p.r.say({ t: 'status', s: 'busy' }).catch(() => {});
    await p.r.say({ t: 'lock', sign: p.A.sign, sig: await p.R.by('lock', p.A.sign) }); expect(p.a.closed[0]).toBe(4003); expect(kept().devices.anji.locked).toBeGreaterThan(0);
    room = make(); expect((await enter(p.A)).last('no').why).toMatch(/^revoked /);
  });
  it('a lock that could not be written down cuts the line all the same, is not confirmed to him, and is written when he says it again', async () => {
    const p = await pair(), order = { t: 'lock', sign: p.A.sign, sig: await p.R.by('lock', p.A.sign) }; refuseWrites(1);
    await p.r.say(order).catch(() => {}); expect(p.a.closed[0]).toBe(4003); expect(p.r.last('door')?.door.locked ?? 0).toBe(0); expect(kept().devices.anji.locked).toBeUndefined();
    await p.r.say(order); expect(kept().devices.anji.locked).toBeGreaterThan(0); expect(p.r.last('door').door.locked).toBeGreaterThan(0);
  });
  it('a letter never takes the number of one that is waiting, though the count was not written down', async () => {
    const p = await pair(); await p.a.leave(); refuseWrites(1);
    await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }).catch(() => {}); room = make(); const r = await enter(p.R); await r.say({ t: 'letter', id: 'letter-02', ct: 'QUJE' });
    expect([...store.list('l:anji:').values()].map((l) => l.id)).toEqual(['letter-01', 'letter-02']);
  });
  it('being seen on the real map ends with the line, by breaking or by a second page, and the other is told', async () => {
    const p = await pair(); await p.a.say({ t: 'where-on', min: 240 }); expect(p.r.last('where-state').where.anji).toBeGreaterThan(T);
    await p.a.leave(); await room.settled(); expect(p.r.last('where-state').where.anji).toBe(0); expect(kept().where.anji).toBeUndefined();
    const b = await enter(p.A), got = p.r.got.filter((m) => m.t === 'where').length; expect(b.last('you').where.anji).toBe(0); await b.say({ t: 'where', ct: 'cGxhY2U' }); expect(p.r.got.filter((m) => m.t === 'where')).toHaveLength(got);
    await b.say({ t: 'where-on', min: 60 }); const c = await enter(p.A); expect(c.last('you').where.anji).toBe(0); expect(p.r.last('where-state').where.anji).toBe(0);
  });
  it('one phone cannot use up the day’s writes, on one line or on many, and what it does costs the other nothing', async () => {
    const p = await pair(); let n = 0; const put = store.put; store.put = (k, v) => { n++; return put(k, v); };
    for (let i = 0; i < 400 && !p.a.closed; i++) await p.a.say({ t: 'eyes', on: i % 2 === 1 }); expect(p.a.closed).toEqual([4008, 'busy']); expect(n).toBeLessThan(130);
    n = 0; for (let i = 0; i < 20; i++) await enter(p.A); expect(n).toBeLessThan(5);
    await p.r.say({ t: 'eyes', on: false }); expect(p.r.closed).toBe(null); T += 60000; expect((await enter(p.A)).last('you').who).toBe('anji');
  });
  it('five hundred letters fetched at once are not taken for an attack', async () => {
    const p = await pair(); await p.a.leave(); for (let i = 0; i < LIMITS.letters; i++) { T += 1100; await p.r.say({ t: 'letter', id: `letter-${1000 + i}`, ct: 'QUJD' }); }
    const b = await enter(p.A); for (const l of b.got.filter((m) => m.t === 'letter')) await room.message(b, JSON.stringify({ t: 'got', seqs: [l.seq] })); await room.settled(); expect(b.closed).toBe(null); expect(store.list('l:anji:').size).toBe(0);
  }, 30000);
  it('her car is let go also when a second page takes her line and stays outside', async () => {
    const p = await pair(); await go(p); await move(p.a, { do: 'seat', car: 'zefiro', seat: 'driver' }); const seats = () => JSON.stringify(kept().doc.seats); expect(seats()).toContain('anji');
    await enter(p.A); T += LIMITS.grace + 1; await room.alarm(); expect(seats()).not.toContain('anji');
  });
  it('strangers at the door do not put off what is due', async () => {
    let at = 0; room = createRoom({ store, conns: () => list.filter((c) => !c.gone), now: () => T, owner: OWNER, wake: (t) => { at = t; } });
    const p = await pair(); await go(p); await p.a.leave(); T += LIMITS.grace + 30; for (let i = 0; i < 20; i++) { T += 10; await connect(`9.9.9.${i}`); } expect(at).toBeLessThanOrEqual(T + 250); T = Math.max(T, at); await room.alarm(); expect(kept().left).toEqual({});
  });
  it('a room whose link nobody has opened yet sleeps until there is something to do', async () => {
    let at = 0; room = createRoom({ store, conns: () => list.filter((c) => !c.gone), now: () => T, owner: OWNER, wake: (t) => { at = t; } });
    await link(await asOwner(await device())); T += LIMITS.patience + 1000; at = 0; await room.alarm(); expect(at).toBe(0); // a link has no time of its own: nothing wakes the room for it
  });
  it('wrong links from his own network do not shut him out of his own code', async () => {
    for (let i = 0; i < LIMITS.tries + 1; i++) await ask(`guess-${i}`, '5.5.5.5'); expect((await ask('guess', '5.5.5.5')).last('no').why).toBe('wait'); expect((await asOwner(await device(), OWNER, { ip: '5.5.5.5' })).last('you').who).toBe('ryan');
  });
  it('whoever wrote a letter that nobody fetched for thirty days is told, until their device has it', async () => {
    const p = await pair(); await p.a.leave(); await p.r.say({ t: 'letter', id: 'letter-01', ct: 'QUJD' }); T += LIMITS.keep + 1; await room.alarm(); await room.settled(); expect(kept().notes.ryan.expired).toEqual(['letter-01']);
    const r = await enter(p.R); expect(r.last('expired').ids).toEqual(['letter-01']); await r.say({ t: 'noted', k: 'expired', ids: ['letter-01'] }); expect(kept().notes.ryan.expired).toEqual([]);
  });
});
