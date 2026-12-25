/**
 * The one room two devices meet in. Everything a client says is checked here; nothing about the host (Cloudflare, Node)
 * is known here, so the same code is tested and deployed.
 *
 * createRoom({ store, conns, now, push, owner }) → { open, message, close, alarm, announce }
 *   store  { get(key), put(key, value), del(keys[]), list(prefix) } — asynchronous or not
 *   conns  () → every open connection. A connection: { send(object), close(code, why), meta, keep() }; `meta` is a plain
 *          object that survives the room being put to sleep once keep() was called. Optional seen(): when the host last
 *          heard anything on it, for a line that died without a word.
 *   push   (subscription, { k }) → 'ok' | 'gone' | 'error': a kind, never words
 *   settled() resolves when everything that was started (saving, knocking) is done
 *   owner  the owner's code, from the host's secret store
 */
import { act, cleanBody, freshDoc, gone, other, PROTOCOL, ROLES } from '../../src/game/winter/duo/rules.js';

const MIN = 60000, DAY = 86400000;
export const LIMITS = { invite: 30 * MIN, claim: 10 * MIN, letters: 500, letter: 12000, keep: 30 * DAY, frame: 16000, strangers: 24, each: 4, code: 20, patience: 40000, grace: 20000, silent: 150000, tries: 5, lock: 15 * MIN, session: 12 * 3600000, notes: 1000, part: 120000, parts: 16, wish: 10 * MIN, ring: 60 * MIN, panel: 30 * MIN };
/** What a device may put aside here, sealed with a key the room never has: the saves of the game, the letters, the pictures. */
export const SLOTS = ['game', 'letters', 'album'];
/** Where a browser's push address may point: the browsers' own services, so the room cannot be made to call anybody else. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^(updates|[a-z0-9-]+\.updates)\.push\.services\.mozilla\.com$/, /^[a-z0-9.-]+\.push\.apple\.com$/, /^[a-z0-9.-]+\.notify\.windows\.com$/];
export const KINDS = ['letter', 'world', 'plan', 'mission', 'story', 'season', 'update', 'system'];
/** Knocks that go by the switch of another kind. */
const UNDER = { claim: 'system', joined: 'system', door: 'system', activity: 'plan' };
export const STATUS = ['free', 'busy', 'away'];
/** What happens in the shared world that is worth a knock on a device nobody is looking at. */
const WORTH = { plan: 'plan', accepted: 'activity', ask: 'activity', gift: 'activity' };
export const PREFS = Object.freeze({ letter: true, world: true, plan: true, mission: true, story: true, season: true, update: true, system: true, quiet: null, tz: 0 });

const te = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? te.encode(s) : s));
const same = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const isKey = (k) => typeof k === 'string' && /^[A-Za-z0-9_-]{87}$/.test(k); // 65 bytes: a point on P-256
const isId = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(s);
const isStretched = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{43}$/.test(s); // 32 bytes
const sealed = (s, max) => typeof s === 'string' && s.length > 0 && s.length <= max && /^[A-Za-z0-9_-]+$/.test(s);
export const said = (...parts) => te.encode(['sg-pair-1', ...parts].join('|'));
async function signedBy(key, sig, bytes) {
  try { const k = await crypto.subtle.importKey('raw', unb64(key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, unb64(sig), bytes); } catch { return false; }
}

/** Do the two halves of the notification key belong together? A setup that was cut off can leave a new one beside an old one. */
export async function samePair(pub, priv) {
  try {
    const raw = unb64(pub), alg = { name: 'ECDSA', namedCurve: 'P-256' }, how = { name: 'ECDSA', hash: 'SHA-256' }, t = te.encode('sg');
    if (raw.length !== 65 || !priv) return false;
    const k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64(raw.slice(1, 33)), y: b64(raw.slice(33)), d: priv }, alg, false, ['sign']);
    return await crypto.subtle.verify(how, await crypto.subtle.importKey('raw', raw, alg, false, ['verify']), await crypto.subtle.sign(how, k, t), t);
  } catch { return false; }
}

/** Whose line it is, for counting: an address, or the /64 a whole house has with IPv6. */
const net = (ip) => {
  const s = String(ip ?? '');
  if (!s.includes(':')) return s;
  if (s.includes('.')) return s.slice(s.lastIndexOf(':') + 1);
  const [h, t] = s.split('::'), a = h ? h.split(':') : [], b = t ? t.split(':') : [];
  return (t === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b]).slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':');
};
const cleanPrefs = (p) => {
  const o = { ...PREFS };
  if (typeof p !== 'object' || p === null) return o;
  for (const k of KINDS) if (typeof p[k] === 'boolean') o[k] = p[k];
  if (Array.isArray(p.quiet) && p.quiet.length === 2 && p.quiet.every((h) => Number.isInteger(h) && h >= 0 && h < 24) && p.quiet[0] !== p.quiet[1]) o.quiet = p.quiet.slice();
  if (Number.isInteger(p.tz) && Math.abs(p.tz) <= 840) o.tz = p.tz;
  return o;
};
/** Is it inside somebody's quiet hours? `tz`: minutes east of UTC. */
export const quietNow = (p, now) => { if (!p.quiet) return false; const h = new Date(now + p.tz * MIN).getUTCHours(), [a, b] = p.quiet; return a < b ? h >= a && h < b : h >= a || h < b; };
const cleanSub = (s) => {
  try {
    const u = new URL(s.endpoint);
    if (u.protocol !== 'https:' || u.port || s.endpoint.length > 1000 || !PUSH_HOSTS.some((r) => r.test(u.hostname)) || !isKey(s.keys.p256dh) || !/^[A-Za-z0-9_-]{22}$/.test(s.keys.auth)) return null;
    return { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } };
  } catch { return null; }
};
/** What passes between two bodies and is kept nowhere. */
const cleanFx = (e) => {
  const n = (v, m) => Number.isFinite(v) && Math.abs(v) <= m;
  if (typeof e !== 'object' || e === null) return null;
  if (e.k === 'throw') return n(e.x, 2e4) && n(e.y, 3e3) && n(e.z, 2e4) && n(e.vx, 40) && n(e.vy, 40) && n(e.vz, 40) && isId(e.id) ? { k: 'throw', id: e.id, x: e.x, y: e.y, z: e.z, vx: e.vx, vy: e.vy, vz: e.vz } : null;
  if (['wave', 'call', 'heart', 'laugh', 'point', 'horn', 'whistle', 'boo'].includes(e.k)) return { k: e.k };
  return null;
};

export function createRoom({ store, conns, now = Date.now, push = async () => 'error', owner = '', wake = () => {} }) {
  let S = null, saving = Promise.resolve(), due = 0;
  const blank = () => ({ v: 1, devices: {}, invite: null, claim: null, doc: freshDoc(), acts: { ryan: [], anji: [] }, notes: { ryan: {}, anji: {} }, where: {}, seq: 0, left: {}, pushed: {}, status: {}, declined: 0, wish: null, bars: {}, pass: { ryan: {}, anji: {} }, saves: { ryan: {}, anji: {} }, up: { ryan: {}, anji: {} }, gen: 0, sigs: { ryan: {}, anji: {} }, panel: null });
  const load = async () => { S ??= { ...blank(), ...(await store.get('state')) }; return S; };
  const save = () => { const copy = structuredClone(S); saving = saving.catch(() => {}).then(() => store.put('state', copy)); return saving; }; // one that failed does not stop the next
  // one thing at a time: a check and what follows from it are never interrupted by the other device's message
  let line = Promise.resolve();
  const turn = (f) => { const r = line.then(f); line = r.catch(() => {}); return r; };
  const tasks = new Set();
  const task = (p) => { const q = p.catch(() => {}).finally(() => tasks.delete(q)); tasks.add(q); return q; };
  const tries = new Map(); // address → { n, at }: forgotten when the room sleeps; the owner's own count is stored
  const buckets = new WeakMap();
  /** A tap that lets `rate` through each second, `burst` at once. */
  const may = (c, k, rate, burst) => { const all = buckets.get(c) ?? buckets.set(c, {}).get(c), b = (all[k] ??= { n: burst, at: now() }); b.n = Math.min(burst, b.n + ((now() - b.at) / 1000) * rate); b.at = now(); if (b.n < 1) return false; b.n--; return true; };
  /** What the two of them write by asking has one measure for each person, whatever the number of their lines: a stolen phone cannot use up the day's writes. */
  const PEN = { ryan: {}, anji: {} }, pen = (who) => may(PEN[who], 'pen', 0.5, 120), WRITES = ['eyes', 'prefs', 'push-on', 'push-off', 'where-on', 'where-off', 'world', 'drop-saves', 'uninvite', 'read', 'panel-set', 'panel-open', 'panel-reset'];
  const at = (who) => [...conns()].find((c) => c.meta.who === who && !c.meta.over && c.meta.dev === S.devices[who]?.id) ?? null;
  const tell = (who, m) => { const c = at(who); if (c) c.send(m); return Boolean(c); };
  const both = (m) => ROLES.forEach((w) => tell(w, m));
  /** The last sign of life. A page says «ping» every 20 seconds, once a minute behind another one: past `silent` nobody is there. */
  const heard = (c) => (c.seen ? Math.max(c.seen(), c.heard ?? 0, c.meta.in ?? 0) : Infinity);
  const inWorld = (who) => Boolean(at(who)?.meta.world);
  const shut = (c, code, why) => { c.meta.over = true; c.keep(); try { c.close(code, why); } catch { /* already closed */ } };
  const paired = () => Boolean(S.devices.ryan && S.devices.anji);
  const mate = (who) => { const d = S.devices[other(who)]; return d ? { sign: d.sign, box: d.box } : null; };
  /** 'busy' only because that person said so; 'away' by their word, or while the page is open and nobody looks at it. */
  const as = (w) => { const c = at(w); if (!c) return 'off'; const s = S.status?.[w] ?? 'free'; return s === 'free' && !c.meta.eyes ? 'away' : s; };
  const online = () => Object.fromEntries(ROLES.map((w) => [w, { on: Boolean(at(w)), world: inWorld(w), build: at(w)?.meta.build ?? null, as: as(w), said: S.status?.[w] ?? 'free' }]));
  const where = () => Object.fromEntries(ROLES.map((w) => [w, S.where[w] > now() ? S.where[w] : 0]));
  const presence = () => both({ t: 'online', online: online() });
  const later = () => { const t = [S.invite?.until, S.claim?.until, ...Object.values(S.left).map((l) => l.at + LIMITS.grace), ...Object.values(S.where), S.sweep, S.ended ? S.ended + LIMITS.keep : 0].filter((x) => x > 0); for (const c of conns()) if (!c.meta.over) { if (!c.meta.who) { if (!c.meta.claiming) t.push((c.meta.since ?? 0) + LIMITS.patience); } else if (Number.isFinite(heard(c))) t.push(Math.max(heard(c) + LIMITS.silent, now() + 1)); } if (!t.length) return; const w = Math.max(now() + 250, Math.min(...t) + 20); if (due > now() && due <= w) return; /* what is due already is never put off by somebody at the door */ due = w; wake(w); };

  /** Knocks on a device that is not looking. Never twice for the same kind within a minute, never in quiet hours. */
  function knock(who, k) {
    const d = S.devices[who];
    const kind = UNDER[k] ?? k;
    if (!d?.push || !KINDS.includes(kind)) return 'off';
    if (at(who)?.meta.eyes) return 'seen';
    const p = d.prefs ?? PREFS;
    if (!p[kind]) return 'off';
    if (quietNow(p, now())) return 'quiet';
    const key = `${who}:${k}`;
    if (now() - (S.pushed[key] ?? 0) < MIN) return 'soon';
    S.pushed[key] = now();
    task(save());
    const sub = d.push; // the push service may be slow: nobody waits for it
    return task(push(sub, { k }).then((r) => { if (r === 'gone') return turn(async () => { if (S.devices[who]?.push?.endpoint === sub.endpoint) { delete S.devices[who].push; tell(who, { t: 'push-gone' }); await save(); } return r; }); return r; }));
  }

  /**
   * The door, which is Ryan's alone: which phone is hers and since when, whether it is locked out, and whether somebody asks
   * for a new one. `sure`: asked from her own signed-in phone; otherwise anybody at all may have pressed that button.
   */
  const door = () => { const d = S.devices.anji; return { at: d?.at ?? 0, locked: d?.locked ?? 0, why: d?.why ?? null, wish: S.wish?.at ?? 0, sure: S.wish?.sure === true, moving: S.claim?.yes === true }; };
  const tellDoor = () => tell('ryan', { t: 'door', door: door() });
  /**
   * His panel. Holding his phone is not enough to invite, to let a phone in, or to end the pair: this line must also have
   * given the password he chose, not longer ago than `LIMITS.panel`. The room has a hash of a key his device stretched from
   * it, never the password. The count of wrong ones is stored, so neither sleep nor another network starts it again.
   */
  const opened = (c) => (c.meta.panel ?? 0) > now();
  const panel = (c, why) => ({ set: Boolean(S.panel), salt: S.panel?.salt ?? null, open: opened(c) ? c.meta.panel : 0, ...(why ? { why } : {}) });
  /** `q`: which question this answers, so that a late answer is not taken for the one to the next. */
  const answer = (c, m, why) => c.send({ t: 'panel', q: Number.isInteger(m.q) ? m.q : 0, ...panel(c, why) });
  const unlock = (c) => { c.meta.panel = now() + LIMITS.panel; c.keep(); }, relock = (c) => { c.meta.panel = 0; c.keep(); };
  /** A key that was shut out stays out, and is told why when it comes again. The last forty are remembered. */
  const bar = (d, why) => { if (d) S.bars = Object.fromEntries([...Object.entries(S.bars).filter(([id]) => id !== d.id), [d.id, why]].slice(-40)); };
  /** Why it is out; and where he shut it out as lost, his own signature on that: her phone erases nothing on the room's word alone. */
  const parting = (d) => (d.proof ? `${d.why} ${d.proof}` : d.why ?? 'moved');
  const dropUps = async (who) => { for (const [slot, u] of Object.entries(S.up[who])) await dropParts(who, slot, u.gen); S.up[who] = {}; };
  const dropSaves = async (who) => { S.saves[who] = {}; S.up[who] = {}; const l = await store.list(`s:${who}:`); if (l.size) await store.del([...l.keys()]); };
  /** Her phone is shut out: its lines, its knocks, its place on the real map. Her seat, and all that is hers, stays hers. */
  async function lock(why, proof = null) {
    const d = S.devices.anji; if (!d) return; if (d.locked) return save(); // said again: the first time it may not have been written down
    d.locked = now(); d.why = why; delete d.push; S.where = {}; /* his yes was for that phone too: the new one is a new question */ if (proof) d.proof = proof; bar(d, parting(d));
    // the lines first: they are cut also when nothing can be written down just now
    const mine = [...conns()].filter((x) => x.meta.who === 'anji' && !x.meta.over); for (const x of mine) { shut(x, 4003, parting(d)); if (x.meta.world) leaves('anji', x); }
    await save(); await dropUps('anji'); if (S.left.anji) await away('anji');
    both({ t: 'where-state', where: where() }); presence(); tellDoor();
  }
  /**
   * The new phone takes her seat. Not before his device has what the old one had written: those letters are sealed with the
   * old phone's key, and he could not open them once it is no longer hers. The rest waits for `got`.
   */
  async function move() {
    const cl = S.claim, old = S.devices.anji;
    if (!cl?.yes || Object.keys(S.pass.ryan).length || S.notes.ryan.unsend?.length || (await store.list('l:ryan:')).size) return false;
    bar(old, parting(old)); await dropUps('anji');
    S.devices.anji = { id: cl.id, sign: cl.sign, box: cl.box, at: now(), ...(old.prefs ? { prefs: old.prefs } : {}) };
    Object.assign(S, { claim: null, wish: null }); S.acts.anji = []; S.pass.anji = {}; // what waits for her was sealed for the old phone: his device seals it again
    const l = await store.list('l:anji:'); if (l.size) await store.del([...l.keys()]);
    await save();
    tell('ryan', { t: 'paired', mate: mate('ryan'), again: true, door: door() });
    for (const x of conns()) if (x.meta.claiming === cl.id && !x.meta.over) { x.meta.claiming = null; await welcome(x, 'anji'); }
    presence(); knock('ryan', 'joined');
    return true;
  }
  /** What is put aside for somebody: when, how much, never what. */
  const shelf = (who) => Object.fromEntries(Object.entries(S.saves[who]).map(([k, v]) => [k, { gen: v.gen, at: v.at, parts: v.parts, size: v.size, sum: v.sum, old: v.old ? { gen: v.old.gen, at: v.old.at, parts: v.old.parts, size: v.old.size, sum: v.old.sum } : null }]));
  const partsOf = async (who, slot, gen) => { const l = await store.list(`s:${who}:${slot}:${gen}:`); return l; };
  const dropParts = async (who, slot, gen) => { const l = await partsOf(who, slot, gen); if (l.size) await store.del([...l.keys()]); };

  const welcome = async (c, who) => {
    for (const x of conns()) if (x !== c && x.meta.who === who && !x.meta.over) { shut(x, 4001, 'elsewhere'); if (x.meta.world) leaves(who, x); }
    const seen = hide(who); // her yes was for the line before this one
    Object.assign(c.meta, { who, dev: S.devices[who].id, n: null, eyes: true, world: false, in: now(), panel: 0 }); c.keep();
    c.send({ t: 'you', who, v: PROTOCOL, now: now(), paired: paired(), mate: mate(who), invite: who === 'ryan' && S.invite ? S.invite.until : 0, ...(who === 'ryan' && S.invite ? { of: S.invite.hash } : {}), claim: who === 'ryan' && S.claim && !S.claim.yes ? { sign: S.claim.sign, box: S.claim.box, mac: S.claim.mac } : null, declined: who === 'ryan' ? S.declined ?? 0 : 0, push: Boolean(S.devices[who].push), prefs: S.devices[who].prefs ?? PREFS, where: where(), doc: S.doc, online: online(), saves: shelf(who), ...(who === 'ryan' ? { door: door(), panel: panel(c) } : {}) });
    for (const [k, p] of Object.entries(S.pass[who])) c.send({ t: 'pass', k, id: p.id, ct: p.ct });
    for (const [, l] of await store.list(`l:${who}:`)) c.send({ t: 'letter', id: l.id, seq: l.seq, at: l.at, ct: l.ct });
    for (const [t, ids] of Object.entries(S.notes[who])) for (let i = 0; i < ids.length; i += 200) c.send(note(who, t, ids.slice(i, i + 200)));
    looked(who);
    await save(); presence(); if (seen) tell(other(who), { t: 'where-state', where: where() }); later();
    if (who === 'ryan') await move(); // a move that was cut off after his yes goes on here
  };
  /** Their place in the world, and the car they drove, are kept for a moment. */
  const leaves = (who, c) => { const b = c.last; S.left[who] = { at: now(), pos: b?.c && b.p === 'drive' ? [b.c[1], b.c[2], b.c[3]] : null }; };
  /** Being seen on the real map ends with the line it was allowed on. */
  const hide = (who) => { const was = S.where[who] > now(); delete S.where[who]; return was; };
  /** Their line is gone, by closing or by silence. Their place in the world is kept for a moment. */
  async function broke(c) {
    const who = c.meta.who; c.meta.over = true;
    if (at(who)) return; // the same person, on a newer connection
    const seen = hide(who); if (c.meta.world) leaves(who, c); if (seen || c.meta.world) { await save(); later(); }
    presence(); if (seen) both({ t: 'where-state', where: where() });
  }
  /** They have seen what there is: the next thing may knock at once. */
  const looked = (who) => { for (const k of Object.keys(S.pushed)) if (k.startsWith(`${who}:`)) delete S.pushed[k]; };
  /** Something the other should know even if they are away: a letter was read, taken back, or never fetched. Kept until their device says it has it. */
  const note = (who, t, ids) => (t === 'unsend' ? { t, ids, sigs: Object.fromEntries(ids.map((id) => [id, S.sigs[who][id] ?? ''])) } : { t, ids });
  /** False where there is no room for it: then whoever sent it is not told «kept», and says it again another time. */
  const leaveNote = async (who, t, ids) => { const all = [...new Set([...(S.notes[who][t] ?? []), ...ids])], fits = all.length <= LIMITS.notes; tell(who, note(who, t, ids)); if (fits || t === 'got') { S.notes[who][t] = all.slice(-LIMITS.notes); await save(); } return fits; };
  const wipeLetters = async () => { for (const w of ROLES) { const l = await store.list(`l:${w}:`); if (l.size) await store.del([...l.keys()]); } };
  async function unpair(why) {
    const keep = S.doc; // what they finished together stays; who sat where does not
    delete S.devices.anji;
    Object.assign(S, { invite: null, claim: null, wish: null, pass: { ryan: {}, anji: {} }, notes: { ryan: {}, anji: {} }, sigs: { ryan: {}, anji: {} }, ended: now(), acts: { ryan: [], anji: [] }, where: {}, left: {}, pushed: {}, declined: 0, status: { ryan: S.status?.ryan ?? 'free' }, doc: { ...freshDoc(), rev: keep.rev + 1, finished: keep.finished, count: keep.count, told: keep.told ?? 0 } });
    await wipeLetters(); await dropUps('anji'); await save(); later(); // her sealed copy waits a month for her to come back, then it goes
    for (const c of conns()) if (c.meta.who === 'anji' || c.meta.claiming) { c.send({ t: 'unpaired', why }); shut(c, 4003, 'unpaired'); }
    tell('ryan', { t: 'unpaired', why, doc: S.doc, door: door() });
  }
  async function away(who) {
    const l = S.left[who];
    delete S.left[who];
    if (!inWorld(who)) { S.doc = gone(S.doc, who, l?.pos ?? null); await save(); both({ t: 'doc', doc: S.doc, say: { k: 'left', by: who } }); }
  }

  // ── before anybody is known ──
  const word = (s) => (typeof s === 'string' ? s : '');
  const strikes = (ip) => { const s = tries.get(ip); return s && now() - s.at < LIMITS.lock ? s.n : 0; };
  const strike = (ip) => { tries.set(ip, { n: strikes(ip) + 1, at: now() }); if (tries.size > 500) tries.delete(tries.keys().next().value); };
  /** `of`: which invitation, or which device, was refused; so that nothing else is taken for it. */
  const refuse = (c, why, of) => { c.send({ t: 'no', why, ...(typeof of === 'string' ? { of } : {}) }); return null; };
  /** The invitation this secret opens, or null with a strike. */
  const invited = async (c, m) => {
    const ip = net(c.meta.ip), v = S.invite;
    if (strikes(ip) >= LIMITS.tries) return refuse(c, 'wait');
    if (!v || v.until <= now() || !same(await sha(word(m.auth)), v.hash)) { strike(ip); return refuse(c, 'invite'); }
    return v;
  };
  const STRANGER = {
    /** The owner's own device, the first time or after a lost phone. A second time ends the pair and starts it again. */
    async owner(c, m) {
      const ip = net(c.meta.ip);
      // long enough that nobody guesses it, so no count is kept for everybody together: strangers could use that to lock him out
      if (owner.length < LIMITS.code) return refuse(c, 'closed');
      if (strikes(`own ${ip}`) >= LIMITS.tries) return refuse(c, 'wait'); // counted by itself: a wrong link opened on the same network does not shut him out
      if (!isKey(m.sign) || !isKey(m.box) || !(await signedBy(m.sign, m.sig, said('owner', c.meta.n, m.sign, m.box)))) return refuse(c, 'bad');
      if (!same(await sha(word(m.code)), await sha(owner))) { strike(`own ${ip}`); return refuse(c, 'code'); }
      if (S.devices.ryan && m.again !== true) return refuse(c, 'exists');
      if (Object.hasOwn(S.bars, await sha(m.sign))) return refuse(c, 'old'); // a phone he moved away from comes back with new keys, or not at all
      if (S.devices.ryan) { await unpair('restarted'); if (S.devices.ryan.sign !== m.sign) bar(S.devices.ryan, 'replaced'); await dropUps('ryan'); for (const x of conns()) if (x.meta.who === 'ryan') shut(x, 4003, 'replaced'); }
      S.devices.ryan = { id: await sha(m.sign), sign: m.sign, box: m.box, at: now() }; S.panel = null; // whoever has the owner's code chooses the panel's password afresh
      await save();
      return welcome(c, 'ryan');
    },
    /** She opened the link and only looks: is it still good, and whose device made it. Nothing is spent, nothing is kept. */
    async peek(c, m) {
      const v = await invited(c, m); if (v) c.send({ t: 'peeked', until: v.until, mate: mate('anji') });
    },
    /** «لا»: the link is over, and he is told so. No key and no name is asked of whoever said it. */
    async decline(c, m) {
      if (!(await invited(c, m))) return;
      S.invite = null; S.declined = now(); await save();
      c.send({ t: 'declined' });
      tell('ryan', { t: 'declined', at: S.declined }); knock('ryan', 'claim');
    },
    /** She said yes: the link's secret is spent, whoever she is, and he is asked. */
    async claim(c, m) {
      const ip = net(c.meta.ip);
      if (strikes(ip) >= LIMITS.tries) return refuse(c, 'wait');
      if (!isKey(m.sign) || !isKey(m.box) || !sealed(m.mac, 64) || !(await signedBy(m.sign, m.sig, said('claim', c.meta.n, m.sign, m.box)))) return refuse(c, 'bad');
      // the same device again: the line broke before she heard that her yes was taken
      const cl = S.claim;
      if (cl && cl.until > now() && cl.sign === m.sign && cl.box === m.box && cl.mac === m.mac) { c.meta.claiming = cl.id; c.keep(); return c.send({ t: 'claimed', mate: mate('anji'), until: cl.until, ...(cl.n ? { n: cl.n, sig: cl.sig } : {}) }); }
      // he said yes while her line was down, before she heard that hers was taken: the seat is this device's already
      const d = S.devices.anji; if (d && !d.locked && d.sign === m.sign && d.box === m.box && pen('anji')) { c.send({ t: 'claimed', mate: mate('anji'), until: now() }); return welcome(c, 'anji'); }
      const v = S.invite;
      if (!v || v.until <= now() || !same(await sha(word(m.auth)), v.hash)) { strike(ip); return refuse(c, 'invite'); }
      if (m.sign === S.devices.ryan?.sign) return refuse(c, 'self'); // his own device opened it: the link stays good
      if (m.sign === S.devices.anji?.sign || Object.hasOwn(S.bars, await sha(m.sign))) return refuse(c, 'old'); // a phone that was shut out comes back with new keys, or not at all
      S.invite = null;
      S.claim = { id: await sha(m.sign), sign: m.sign, box: m.box, mac: m.mac, until: now() + LIMITS.claim, ...(v.again ? { again: true } : {}) };
      await save();
      c.meta.claiming = S.claim.id; c.keep();
      c.send({ t: 'claimed', mate: mate('anji'), until: S.claim.until });
      tell('ryan', { t: 'claim', claim: { sign: m.sign, box: m.box, mac: m.mac } }); knock('ryan', 'claim');
      later();
    },
    async in(c, m) {
      if (typeof m.id !== 'string') return refuse(c, 'bad');
      const who = ROLES.find((w) => S.devices[w]?.id === m.id), cl = S.claim?.id === m.id && S.claim.until > now() ? S.claim : null, d = who ? S.devices[who] : cl;
      if (!who && !cl && Object.hasOwn(S.bars, m.id)) return refuse(c, S.bars[m.id]);
      if (!d || !(await signedBy(d.sign, m.sig, said('in', c.meta.n, m.id)))) return refuse(c, 'unknown');
      if (who && d.locked) return refuse(c, parting(d));
      if (who) return pen(who) ? welcome(c, who) : shut(c, 4008, 'busy');
      c.meta.claiming = cl.id; c.keep();
      c.send({ t: 'claimed', mate: mate('anji'), until: cl.until, ...(cl.n ? { n: cl.n, sig: cl.sig } : {}) });
      await move();
    },
    /**
     * «تلفون جديد»: somebody without a device here asks him for a link. It opens nothing and says nothing back: the same
     * word whether there is a pair or not. Anybody can press it, so he hears of one in ten minutes, his phone rings for one
     * in an hour, and he can switch it off for a day.
     */
    async wish(c) { await wished(false); c.send({ t: 'wished' }); },
  };
  async function wished(sure) {
    if (!paired() || (!sure && (S.hush ?? 0) > now())) return;
    if (S.wish && !sure && (S.wish.sure || now() - S.wish.at < LIMITS.wish)) return; // what her own phone asked is not covered by what a stranger asks
    if (S.wish?.sure && now() - S.wish.at < LIMITS.wish) return;
    S.wish = { at: now(), sure }; const ring = sure || now() - (S.rang ?? 0) >= LIMITS.ring; if (ring) S.rang = now();
    await save(); tellDoor(); if (ring) knock('ryan', 'door');
  }

  // ── the two of them ──
  const KNOWN = {
    async invite(c, who, m) {
      if (who !== 'ryan') return refuse(c, 'other');
      if (!opened(c)) return refuse(c, 'panel', m.hash);
      if (S.claim?.yes) return refuse(c, 'gone', m.hash); // her new phone has his yes, and the old one is out: that comes first
      if (S.devices.anji && m.again !== true) return refuse(c, 'paired', m.hash); // hers is taken: only a link meant for her new phone may move it
      if (typeof m.hash !== 'string' || !/^[0-9a-f]{64}$/.test(m.hash) || !may(c, 'invite', 0.1, 6)) return refuse(c, 'bad', m.hash);
      S.claim = null; S.declined = 0; S.invite = { hash: m.hash, until: now() + LIMITS.invite, ...(S.devices.anji ? { again: true } : {}) };
      await save(); later();
      c.send({ t: 'invited', until: S.invite.until, of: m.hash });
    },
    async uninvite(c, who) { if (who !== 'ryan') return refuse(c, 'other'); const of = S.invite?.hash; S.invite = null; await save(); c.send({ t: 'invited', until: 0, of }); },
    /** His device has seen who asks, and gives its part of the number, signed for those keys. */
    async nonce(c, who, m) {
      const cl = S.claim;
      if (who !== 'ryan') return refuse(c, 'other');
      if (!cl || cl.until <= now() || cl.sign !== m.sign || !sealed(m.n, 64) || !sealed(m.sig, 120)) return refuse(c, 'gone');
      cl.n = m.n; cl.sig = m.sig; await save();
      for (const x of conns()) if (x.meta.claiming === cl.id && !x.meta.over) x.send({ t: 'claimed', mate: mate('anji'), until: cl.until, n: cl.n, sig: cl.sig });
    },
    /** His yes to the very device he was shown, from his opened panel. */
    async approve(c, who, m) {
      if (who !== 'ryan') return refuse(c, 'other');
      if (!opened(c)) return refuse(c, 'panel', m.sign);
      const cl = S.claim;
      if (!cl || cl.until <= now() || cl.sign !== m.sign || Boolean(S.devices.anji) !== Boolean(cl.again)) return refuse(c, 'gone', m.sign);
      if (cl.again) { // her new phone: the old one is shut out this instant, and the seat moves as soon as nothing of it is under way
        cl.yes = true; cl.until = now() + LIMITS.keep; await lock('moved'); await save();
        if (!(await move())) tellDoor();
        return;
      }
      S.devices.anji = { id: cl.id, sign: cl.sign, box: cl.box, at: now() };
      S.claim = null; delete S.ended; await save();
      c.send({ t: 'paired', mate: mate('ryan'), door: door() });
      for (const x of conns()) if (x.meta.claiming === cl.id && !x.meta.over) { x.meta.claiming = null; await welcome(x, 'anji'); }
      presence(); knock('ryan', 'joined'); // her browser cannot have said yes to knocks before this
    },
    async refuse(c, who) {
      if (who !== 'ryan') return refuse(c, 'other');
      if (S.claim?.yes) return refuse(c, 'gone'); // he has said yes to it, and the old one is out already
      const id = S.claim?.id; S.claim = null; await save();
      for (const x of conns()) if (id && x.meta.claiming === id) { x.send({ t: 'no', why: 'refused' }); shut(x, 4003, 'refused'); }
      c.send({ t: 'refused' });
    },
    /** The end of the pair is his to say. She may leave with her own phone whenever she likes: `leave`. */
    async unpair(c, who) { if (who !== 'ryan') return refuse(c, 'other'); return opened(c) ? unpair(who) : refuse(c, 'panel'); },
    /** The first password, or another one while the panel is open. */
    async 'panel-set'(c, who, m) {
      if (who !== 'ryan') return refuse(c, 'other');
      if (S.panel && !opened(c)) return refuse(c, 'panel');
      if (!isStretched(m.salt) || !isStretched(m.key)) return refuse(c, 'bad');
      S.panel = { salt: m.salt, hash: await sha(m.key), n: 0, at: 0 }; await save(); unlock(c); answer(c, m);
    },
    async 'panel-open'(c, who, m) {
      if (who !== 'ryan') return refuse(c, 'other');
      const p = S.panel; if (!p) return answer(c, m);
      if (p.n >= LIMITS.tries) { if (now() - p.at < LIMITS.lock) { relock(c); return answer(c, m, 'wait'); } p.n = 0; }
      if (same(await sha(word(m.key)), p.hash)) { if (p.n) { p.n = 0; await save(); } unlock(c); return answer(c, m); }
      p.n++; p.at = now(); await save(); relock(c); answer(c, m, p.n >= LIMITS.tries ? 'wait' : 'wrong');
    },
    /** Forgotten: the owner's code clears it. The pair, the letters and the saves are not touched. */
    async 'panel-reset'(c, who, m) {
      if (who !== 'ryan') return refuse(c, 'other');
      const ip = `own ${net(c.meta.ip)}`;
      if (strikes(ip) >= LIMITS.tries) return answer(c, m, 'wait');
      if (owner.length < LIMITS.code || !same(await sha(word(m.code)), await sha(owner))) { strike(ip); return answer(c, m, 'code'); }
      S.panel = null; relock(c); await save(); answer(c, m);
    },
    'panel-close'(c, who, m) { if (who !== 'ryan') return refuse(c, 'other'); relock(c); answer(c, m); },
    /**
     * A lost or stolen phone: shut out for good. Her seat waits for the next one. It opens nothing to anybody and carries his
     * device's own signature, so it does not wait for the panel: an order given with no line goes out with the next one.
     */
    async lock(c, who, m) {
      if (who !== 'ryan') return refuse(c, 'other');
      const d = S.devices.anji; if (!d || m.sign !== d.sign) return refuse(c, 'gone'); // meant for a phone that is not hers any more
      if (!sealed(m.sig, 120) || !(await signedBy(S.devices.ryan.sign, m.sig, said('lock', d.sign)))) return refuse(c, 'bad');
      await lock('revoked', m.sig); tellDoor();
    },
    async leave(c, who) { if (who !== 'anji') return refuse(c, 'other'); await lock('left'); },
    async wish(c, who) { if (who !== 'anji') return refuse(c, 'other'); await wished(true); c.send({ t: 'wished' }); },
    async 'wish-no'(c, who) { if (who !== 'ryan') return refuse(c, 'other'); S.hush = now() + DAY; S.wish = null; await save(); tellDoor(); },

    // ── what each one's own device put aside, for the day it is lost. Only ever their own: nobody can ask for the other's ──
    async keep(c, who, m) {
      if (!SLOTS.includes(m.slot) || !Number.isInteger(m.parts) || m.parts < 1 || m.parts > LIMITS.parts || !/^[0-9a-f]{64}$/.test(word(m.sum)) || !may(c, 'keep', 0.2, 12)) return c.send({ t: 'keep-no', slot: m.slot, why: 'bad' });
      if ((S.saves[who][m.slot]?.gen ?? 0) !== m.base) return c.send({ t: 'keep-no', slot: m.slot, why: 'newer', saves: shelf(who) }); // it does not know what is here: nothing is written over
      const was = S.up[who][m.slot]; if (was) await dropParts(who, m.slot, was.gen);
      S.up[who][m.slot] = { gen: ++S.gen, parts: m.parts, sum: m.sum, ...(m.aside === true ? { aside: true } : {}), ...(m.clean === true ? { clean: true } : {}) }; await save();
      c.send({ t: 'keep-ok', slot: m.slot, gen: S.gen });
    },
    async 'keep-part'(c, who, m) {
      const u = SLOTS.includes(m.slot) ? S.up[who][m.slot] : null;
      if (!u || u.gen !== m.gen || !Number.isInteger(m.i) || m.i < 0 || m.i >= u.parts || !sealed(m.d, LIMITS.part) || !may(PEN[who], 'part', 0.5, 120)) return c.send({ t: 'keep-no', slot: m.slot, why: 'bad' });
      await store.put(`s:${who}:${m.slot}:${u.gen}:${String(m.i).padStart(3, '0')}`, m.d);
      c.send({ t: 'keep-got', slot: m.slot, gen: u.gen, i: m.i });
    },
    /** All of it is here and whole: only now does it take the place of the one before. An earlier one stays beside it for a day at least; `aside`: this very one does, `clean`: none does (she wiped what is in it). */
    async 'keep-done'(c, who, m) {
      const u = SLOTS.includes(m.slot) ? S.up[who][m.slot] : null;
      if (!u || u.gen !== m.gen) return c.send({ t: 'keep-no', slot: m.slot, why: 'bad' });
      const all = [...(await partsOf(who, m.slot, u.gen)).values()], text = all.join('');
      delete S.up[who][m.slot];
      if (all.length !== u.parts || (await sha(text)) !== u.sum) { await save(); await dropParts(who, m.slot, u.gen); return c.send({ t: 'keep-no', slot: m.slot, why: 'broken' }); }
      const cur = S.saves[who][m.slot], lay = cur ? { gen: cur.gen, at: cur.at, parts: cur.parts, size: cur.size, sum: cur.sum } : null, { aside: want, clean, ...mine } = u, aside = cur && !clean && (want || !cur.old || now() - (cur.old.since ?? 0) >= DAY), drop = clean ? [lay, cur?.old] : [aside ? cur.old : lay];
      S.saves[who][m.slot] = { ...mine, at: now(), size: text.length, old: clean ? null : aside ? { ...lay, since: now() } : cur?.old ?? null };
      await save(); for (const x of drop) if (x) await dropParts(who, m.slot, x.gen);
      c.send({ t: 'kept', slot: m.slot, gen: u.gen, saves: shelf(who) });
    },
    async fetch(c, who, m) {
      const v = SLOTS.includes(m.slot) ? S.saves[who][m.slot] : null, g = [v, v?.old].find((x) => x && x.gen === m.gen);
      const d = g && Number.isInteger(m.i) && m.i >= 0 && m.i < g.parts && may(c, 'fetch', 4, 60) ? await store.get(`s:${who}:${m.slot}:${g.gen}:${String(m.i).padStart(3, '0')}`) : null;
      c.send(d ? { t: 'part', slot: m.slot, gen: m.gen, i: m.i, d } : { t: 'part', slot: m.slot, gen: m.gen, i: m.i, why: 'gone' });
    },
    /** «امسح نسختي»: nothing of it stays here. */
    async 'drop-saves'(c, who) { await dropSaves(who); await save(); c.send({ t: 'saves', saves: shelf(who) }); },
    /** The key of one's own copy, sealed for the other's device to keep; or the other's own key, given back to their new phone. */
    async pass(c, who, m) {
      if (!paired() || S.devices[other(who)].locked) return refuse(c, 'alone');
      if (!['hold', 'yours'].includes(m.k) || !isId(m.id) || !sealed(m.ct, 2000) || !may(c, 'pass', 0.2, 8)) return refuse(c, 'bad');
      S.pass[other(who)][m.k] = { id: m.id, ct: m.ct }; await save();
      c.send({ t: 'pass-ok', k: m.k, id: m.id }); tell(other(who), { t: 'pass', k: m.k, id: m.id, ct: m.ct });
    },
    async passed(c, who, m) { const p = S.pass[who]; if (typeof m.k !== 'string' || !Object.hasOwn(p, m.k) || p[m.k].id !== m.id) return; delete p[m.k]; await save(); if (who === 'ryan') await move(); },

    async letter(c, who, m) {
      if (!paired()) return refuse(c, 'alone');
      if (!isId(m.id) || !sealed(m.ct, LIMITS.letter)) return refuse(c, 'bad');
      if (S.devices[other(who)].locked) return c.send({ t: 'letter-no', id: m.id, why: 'locked' }); // sealed for a phone nobody should read it on: it waits on his device
      if (m.to !== S.devices[other(who)].id) return c.send({ t: 'letter-no', id: m.id, why: 'slow' }); // sealed for the phone before this one: he seals it again
      if (!may(c, 'letter', 1, 30)) return c.send({ t: 'letter-no', id: m.id, why: 'slow' });
      const to = other(who), had = await store.list(`l:${to}:`);
      const again = [...had.values()].find((l) => l.id === m.id);
      if (again) return c.send({ t: 'letter-ok', id: m.id, at: again.at });
      if (had.size >= LIMITS.letters) return c.send({ t: 'letter-no', id: m.id, why: 'full' });
      S.last = Math.max(now(), (S.last ?? 0) + 1); // two in one instant still have an order
      S.seq = Math.max(S.seq, ...[...had.values()].map((x) => x.seq)) + 1; // what is stored counts, also when the last number was not written down
      const l = { id: m.id, seq: S.seq, at: S.last, ct: m.ct };
      await store.put(`l:${to}:${String(l.seq).padStart(12, '0')}`, l); S.sweep ??= l.at + LIMITS.keep + 1; await save(); later();
      c.send({ t: 'letter-ok', id: l.id, at: l.at });
      tell(to, { t: 'letter', ...l });
      knock(to, 'letter');
    },
    /** Delivered: the sealed copy here is deleted. */
    async got(c, who, m) {
      if (!Array.isArray(m.seqs) || m.seqs.length > 200 || !m.seqs.every(Number.isSafeInteger)) return refuse(c, 'bad');
      const all = await store.list(`l:${who}:`), hit = [...all].filter(([, l]) => m.seqs.includes(l.seq));
      if (!hit.length) return;
      await store.del(hit.map(([k]) => k));
      await leaveNote(other(who), 'got', hit.map(([, l]) => l.id));
      if (who === 'ryan') await move();
    },
    async read(c, who, m) { if (!Array.isArray(m.ids) || !m.ids.length || m.ids.length > 200 || !m.ids.every(isId) || !paired()) return refuse(c, 'bad'); if (await leaveNote(other(who), 'read', m.ids)) c.send({ t: 'read-ok', ids: m.ids }); },
    async unsend(c, who, m) {
      if (!isId(m.id) || !paired() || !sealed(m.sig, 120)) return refuse(c, 'bad');
      if (!may(c, 'unsend', 5, 200)) return; // said again on the next line
      const to = other(who); S.sigs[to][m.id] = m.sig;
      for (const [k, l] of await store.list(`l:${to}:`)) if (l.id === m.id) { await store.del([k]); }
      if (await leaveNote(to, 'unsend', [m.id])) c.send({ t: 'unsend-ok', id: m.id }); else { delete S.sigs[to][m.id]; await save(); } // no signature without its note: neither grows without end
    },
    /** Their device has written down what a note said: it is not needed here any more. */
    async noted(c, who, m) {
      const l = S.notes[who][m.k];
      if (!['got', 'read', 'unsend', 'expired'].includes(m.k) || !Array.isArray(m.ids) || m.ids.length > 200 || !l?.some((id) => m.ids.includes(id))) return;
      S.notes[who][m.k] = l.filter((id) => !m.ids.includes(id)); if (m.k === 'unsend') for (const id of m.ids) if (isId(id)) delete S.sigs[who][id]; await save();
      if (who === 'ryan') await move();
    },
    typing(c, who, m) { if (may(c, 'typing', 1, 4)) tell(other(who), { t: 'typing', on: m.on === true }); },
    async eyes(c, who, m) { const on = m.on === true; if (c.meta.eyes === on) return; c.meta.eyes = on; c.keep(); if (on) { looked(who); await save(); } presence(); },
    /** Free, busy or away: said by the person, never guessed for them. */
    async status(c, who, m) { if (!STATUS.includes(m.s) || !may(c, 'status', 0.5, 6)) return refuse(c, 'bad'); (S.status ??= {})[who] = m.s; await save(); presence(); },

    async world(c, who, m) {
      if (!paired()) return refuse(c, 'alone');
      const was = c.meta.world, on = m.on === true;
      if (on && typeof m.build === 'string') c.meta.build = m.build.slice(0, 40);
      c.meta.world = on; c.keep();
      if (on) { delete S.left[who]; await save(); c.send({ t: 'doc', doc: S.doc }); } else if (was) { S.left[who] = { at: now(), pos: null }; await away(who); }
      presence();
      if (on && !was) knock(other(who), 'world');
    },
    b(c, who, m) {
      if (!c.meta.world || !may(c, 'b', 14, 20)) return;
      const b = cleanBody(m.b), o = at(other(who));
      if (!b) return;
      c.last = b;
      if (o?.meta.world) o.send({ t: 'b', b });
    },
    fx(c, who, m) {
      if (!c.meta.world || !may(c, 'fx', 4, 8)) return;
      const e = cleanFx(m.e), no = S.doc.no[other(who)];
      if (!e || (e.k === 'throw' ? no.snow : no.gesture)) return;
      tell(other(who), { t: 'fx', e });
    },
    async do(c, who, m) {
      if (!isId(m.id) || !may(c, 'do', 6, 20)) return c.send({ t: 'done', id: m.id, ok: false, why: 'slow' });
      const had = S.acts[who].find((a) => a.id === m.id);
      if (had) return c.send({ t: 'done', ...had });
      if (!c.meta.world && !['plan', 'answer', 'prefer'].includes(m.move?.do)) return c.send({ t: 'done', id: m.id, ok: false, why: 'outside' });
      if (!paired()) return c.send({ t: 'done', id: m.id, ok: false, why: 'alone' });
      const r = act(S.doc, who, m.move, now(), { other: inWorld(other(who)) }), a = { id: m.id, ok: r.ok, ...(r.why ? { why: r.why } : {}) };
      S.acts[who] = [...S.acts[who], a].slice(-64);
      if (r.ok) S.doc = r.doc;
      await save();
      c.send({ t: 'done', ...a });
      if (!r.ok) return;
      both({ t: 'doc', doc: S.doc, ...(r.say ? { say: r.say } : {}) });
      if (WORTH[r.say?.k]) knock(other(who), WORTH[r.say.k]);
    },
    /** A scene two of them play: what the leader's device passed, what the companion's device answered. */
    sc(c, who, m) {
      if (!S.doc.scene || m.n !== S.doc.scene.n || !may(c, 'sc', 30, 120)) return;
      if (!Array.isArray(m.e) || m.e.length > 64 || JSON.stringify(m.e).length > 8000) return;
      tell(other(who), { t: 'sc', n: m.n, e: m.e });
    },

    // ── where they really are: only while its owner says so, passed on and never kept ──
    async 'where-on'(c, who, m) {
      if (!paired() || ![15, 60, 240].includes(m.min)) return refuse(c, 'bad');
      S.where[who] = now() + m.min * MIN; await save(); later();
      both({ t: 'where-state', where: where() });
    },
    async 'where-off'(c, who) { delete S.where[who]; await save(); both({ t: 'where-state', where: where() }); },
    where(c, who, m) { if (!(S.where[who] > now()) || !sealed(m.ct, 2000) || !may(c, 'where', 0.5, 4)) return; tell(other(who), { t: 'where', ct: m.ct }); },

    // ── knocking ──
    async 'push-on'(c, who, m) {
      const sub = cleanSub(m.sub);
      if (!sub) return refuse(c, 'push');
      S.devices[who].push = sub; S.devices[who].prefs = cleanPrefs(m.prefs); await save();
      c.send({ t: 'push', on: true, prefs: S.devices[who].prefs });
    },
    async 'push-off'(c, who) { delete S.devices[who].push; await save(); c.send({ t: 'push', on: false, prefs: S.devices[who].prefs ?? PREFS }); },
    async prefs(c, who, m) { S.devices[who].prefs = cleanPrefs(m.prefs); await save(); c.send({ t: 'push', on: Boolean(S.devices[who].push), prefs: S.devices[who].prefs }); },
    /** «جرّب»: one real knock on her own device, so that nobody has to believe it works. */
    async 'push-test'(c, who) { const d = S.devices[who]; if (!d.push || !may(c, 'test', 0.05, 2)) return refuse(c, 'push'); task(push(d.push, { k: 'system' }).then((r) => c.send({ t: 'push-tested', r }))); },
  };

  const api = {
    async open(c) {
      await load();
      // a full doorway never keeps the two of them out: whoever stands there longest makes room, from the most crowded address first
      const idle = [...conns()].filter((x) => x !== c && !x.meta.who && !x.meta.claiming && !x.meta.over).sort((a, b) => (a.meta.since ?? 0) - (b.meta.since ?? 0)), from = Map.groupBy(idle, (x) => net(x.meta.ip)), mine = from.get(net(c.meta.ip)) ?? [];
      if (mine.length >= LIMITS.each) shut(mine[0], 4008, 'busy'); else if (idle.length >= LIMITS.strangers) shut([...from.values()].sort((a, b) => b.length - a.length)[0][0], 4008, 'busy');
      c.meta.n = b64(crypto.getRandomValues(new Uint8Array(24))); c.meta.since = now(); c.keep();
      c.send({ t: 'ask', v: PROTOCOL, n: c.meta.n, now: now() });
      later();
    },
    async message(c, raw) {
      await load();
      if (c.meta.over) return;
      c.heard = now();
      if (raw === 'ping') return c.send('pong');
      // one thing may be larger, and only from the two of them: a part of what their own device puts aside
      if (typeof raw !== 'string' || raw.length > (c.meta.who && raw.startsWith('{"t":"keep-part"') ? LIMITS.part + 400 : LIMITS.frame)) return shut(c, 4009, 'size');
      let m; try { m = JSON.parse(raw); } catch { return shut(c, 4009, 'form'); }
      if (typeof m !== 'object' || m === null || typeof m.t !== 'string') return shut(c, 4009, 'form');
      if (c.meta.who) {
        // not only who, but on which phone: a line that was open when its phone was shut out can do nothing more
        const d = S.devices[c.meta.who];
        if (!d || d.id !== c.meta.dev) return shut(c, 4003, S.bars[c.meta.dev] ?? 'unpaired');
        if (d.locked) return shut(c, 4003, parting(d));
        if (now() - c.meta.in > LIMITS.session) return shut(c, 4005, 'again'); // it signs in afresh by itself
        if (!may(c, 'all', 60, 1200) || (WRITES.includes(m.t) && !pen(c.meta.who))) return shut(c, 4008, 'busy'); // far above what playing needs; the page comes back by itself
        if (Object.hasOwn(KNOWN, m.t)) await KNOWN[m.t](c, c.meta.who, m);
        return;
      }
      if (!c.meta.n || !may(c, 'hello', 0.5, 6)) return shut(c, 4008, 'busy');
      if (Object.hasOwn(STRANGER, m.t)) await STRANGER[m.t](c, m);
    },
    async close(c) {
      await load();
      if (c.meta.who && !c.meta.over) await broke(c);
    },
    async alarm() {
      await load(); due = 0;
      const t = now();
      for (const c of conns()) if (!c.meta.who && !c.meta.claiming && !c.meta.over && t - (c.meta.since ?? 0) > LIMITS.patience) shut(c, 4008, 'quiet');
      // a phone that lost its network says nothing: it is not «there» for ever, and what waits for it knocks
      for (const c of [...conns()]) if (c.meta.who && !c.meta.over && t - heard(c) >= LIMITS.silent) { const who = c.meta.who; shut(c, 4010, 'silent'); await broke(c); if (!at(who) && (await store.list(`l:${who}:`)).size) knock(who, 'letter'); }
      if (S.invite && S.invite.until <= t) { const of = S.invite.hash; S.invite = null; tell('ryan', { t: 'invited', until: 0, of }); }
      if (S.wish && S.wish.at + DAY <= t) { S.wish = null; tellDoor(); }
      if (S.claim && S.claim.until <= t) { S.claim = null; tell('ryan', { t: 'refused', why: 'late' }); for (const c of conns()) if (c.meta.claiming) { c.send({ t: 'no', why: 'late' }); shut(c, 4003, 'late'); } }
      if (S.ended && t - S.ended >= LIMITS.keep) { delete S.ended; if (!S.devices.anji) await dropSaves('anji'); }
      let ended = false; for (const w of ROLES) if (S.where[w] && S.where[w] <= t) { delete S.where[w]; ended = true; }
      if (ended) both({ t: 'where-state', where: where() });
      for (const w of ROLES) if (S.left[w] && S.left[w].at + LIMITS.grace <= t) await away(w);
      let next = null;
      for (const w of ROLES) { const all = [...(await store.list(`l:${w}:`))], old = all.filter(([, l]) => t - l.at > LIMITS.keep); if (old.length) { await store.del(old.map(([k]) => k)); await leaveNote(other(w), 'expired', old.map(([, l]) => l.id)); } /* whoever wrote them is told, and can send them again */ for (const [, l] of all) if (t - l.at <= LIMITS.keep) next = Math.min(next ?? Infinity, l.at + LIMITS.keep + 1); }
      S.sweep = next; // the oldest one still waiting is what wakes the room next
      await move();
      await save(); later();
    },
    /** From the owner's own computer: a new chapter, an update. A kind only; the words are in the game. */
    async announce(code, k, from = '') {
      await load();
      const ip = `own ${net(from)}`;
      if (strikes(ip) >= LIMITS.tries) return { ok: false, why: 'wait' };
      if (owner.length < LIMITS.code || !same(await sha(word(code)), await sha(owner))) { strike(ip); return { ok: false, why: 'code' }; }
      if (!['mission', 'story', 'season', 'update', 'system'].includes(k)) return { ok: false, why: 'kind' };
      return { ok: true, wait: [knock('ryan', k), knock('anji', k)] };
    },
  };
  return {
    open: (c) => turn(() => api.open(c)), message: (c, raw) => turn(() => api.message(c, raw)), close: (c) => turn(() => api.close(c)), alarm: () => turn(() => api.alarm()),
    // the push services are waited for outside the turn
    announce: async (code, k, from) => { const { wait, ...r } = await turn(() => api.announce(code, k, from)); if (!wait) return r; const [ryan, anji] = await Promise.all(wait); return { ...r, ryan, anji }; },
    settled: async () => { await line; while (tasks.size) await Promise.all(tasks); await line; await saving; },
  };
}
