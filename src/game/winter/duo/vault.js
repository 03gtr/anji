/**
 * «النسخة الاحتياطية»: what one of them has done in the game, put aside for the day the phone is lost.
 *
 *   sealed on this device, with a key made here (AES-256-GCM, the key stretched with HKDF, both the browser's own)
 *   the room keeps the sealed copy and never has the key; the other one's phone keeps the key and can never ask for the copy
 *   on a new phone that he has let in, the key comes back from his phone (sealed for the new one), or is typed from paper
 *
 * A copy belongs to one of the two: hers does not open as his. It is checked whole before anything here is written over,
 * and what was here is put on a side first. docs/winter/TOGETHER.md says what comes back and what does not.
 */
import { b64, sha, unb64 } from './keys.js';
import { SAVE_KEY, SAVE_VERSION, migrate, normalize } from '../../core/save.js';
import { S2_KEY, S2_VERSION, S3_KEY } from '../../core/s2-store.js';
import { SETTINGS_KEY } from '../../core/settings.js';
import { W_ALBUM, W_KEY, W_SETTINGS, W_VERSION } from '../play/save.js';
import { STORAGE_KEY } from '../../../config.js';

export const SLOTS = ['game', 'letters', 'album'];
export const FORMAT = 1;
export const UNDO = 'snooki-game:before-restore';
const PART = 120000, PARTS = 16, EVERY = 180000, SOON = 60000, LETTERS = 900000;
/** Every place the game keeps progress in. The family picture and the private memories stay out: she was told that they never leave the device. */
const DOCS = [SAVE_KEY, S2_KEY, S3_KEY, W_KEY], ASIDE = [`${S2_KEY}:previous`, `${S3_KEY}:previous`, `${W_KEY}:previous`], PLAIN = [SETTINGS_KEY, W_SETTINGS, STORAGE_KEY];
export const KEPT = [...DOCS, ...ASIDE, ...PLAIN];

// ── the key: 160 random bits, written as eight groups of four letters nobody can misread ──
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newSecret = () => [...crypto.getRandomValues(new Uint8Array(32))].map((x) => ABC[x & 31]).join('');
export const isSecret = (s) => typeof s === 'string' && s.length === 32 && [...s].every((c) => ABC.includes(c));
export const readSecret = (s) => { const t = String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return isSecret(t) ? t : null; };
export const showSecret = (s) => s.replace(/(.{4})(?=.)/g, '$1 ');
const te = new TextEncoder(), td = new TextDecoder();
const about = (role, slot) => te.encode(`sg-copy-${FORMAT}|${role}|${slot}`);
const keyOf = async (secret, salt, role, slot, use) => crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: about(role, slot) }, await crypto.subtle.importKey('raw', te.encode(secret), 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [use]);
/** A key of its own for every copy: the salt is new each time. */
export async function pack(secret, role, slot, value) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: about(role, slot) }, await keyOf(secret, salt, role, slot, 'encrypt'), te.encode(JSON.stringify(value)))), out = new Uint8Array(28 + ct.length);
  out.set(salt); out.set(iv, 16); out.set(ct, 28); return b64(out);
}
/** Throws when it was sealed with another key, for the other one, for another shelf, or was touched on the way. */
export async function unpack(secret, role, slot, text) {
  const b = unb64(text);
  return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28), additionalData: about(role, slot) }, await keyOf(secret, b.slice(0, 16), role, slot, 'decrypt'), b.slice(28))));
}

const obj = (t) => { try { const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; } };
const revOf = (t) => { const o = obj(t); return Number.isInteger(o?.rev) && o.rev > 0 ? o.rev : 0; };
/** What of it is progress, without the clockwork every save changes: a copy goes out when something happened. */
const still = (keys) => Object.fromEntries(Object.entries(keys).map(([k, t]) => { const o = DOCS.includes(k) ? obj(t) : null; if (!o) return [k, t]; const { rev, updatedAt, playMs, ...rest } = o; void rev; void updatedAt; void playMs; return [k, rest]; }));

/** The game's saves on this device, or null where nothing was begun yet. */
export function gather(store) {
  const keys = {}; for (const k of KEPT) { const t = store.getItem(k); if (typeof t === 'string') keys[k] = t; }
  return DOCS.some((k) => keys[k]) ? { keys } : null;
}
/** 'ok', 'newer' (written by a later version of the game than this one) or 'broken'. Nothing is written before every part of it is known to be good. */
export function judge(v) {
  if (!v?.keys || typeof v.keys !== 'object' || Array.isArray(v.keys)) return 'broken';
  const top = { [SAVE_KEY]: SAVE_VERSION, [S2_KEY]: S2_VERSION, [S3_KEY]: S2_VERSION, [W_KEY]: S2_VERSION };
  let any = false;
  for (const [k, t] of Object.entries(v.keys)) {
    if (!KEPT.includes(k) || typeof t !== 'string') return 'broken';
    const o = obj(t); if (!o) return 'broken';
    if (Object.hasOwn(top, k)) { any = true; if (Number.isInteger(o.v) && o.v > top[k]) return 'newer'; }
    if (k === W_KEY && Number.isInteger(o.w?.v) && o.w.v > W_VERSION) return 'newer';
    if (k === SAVE_KEY) { try { normalize(migrate(o)); } catch { return 'broken'; } }
  }
  return any ? 'ok' : 'broken';
}
/** Writes them all or none. A page that is still open with the old ones sees a later number on them, and does not write over. */
function write(store, keys, { drop = [], gone = [] } = {}) {
  const was = {}, put = {};
  for (const [k, t] of Object.entries(keys)) {
    if (!DOCS.includes(k)) { put[k] = t; continue; }
    const shadow = `${SAVE_KEY}:shadow`, rev = Math.max(revOf(t), revOf(store.getItem(k)), k === SAVE_KEY ? revOf(store.getItem(shadow)) : 0) + 1;
    put[k] = JSON.stringify({ ...obj(t), rev }); if (k === SAVE_KEY) put[shadow] = put[k];
  }
  for (const k of [...Object.keys(put), ...gone]) was[k] = store.getItem(k);
  try { for (const k of gone) store.removeItem(k); for (const [k, t] of Object.entries(put)) store.setItem(k, t); return true; } catch {
    // all that was new goes first, the copy of the old ones too: then there is as much room as when they were written
    for (const k of [...Object.keys(put), ...drop]) store.removeItem(k);
    for (const [k, t] of Object.entries(was)) if (t !== null) store.setItem(k, t);
    return false;
  }
}
const pictures = (t) => { try { const l = JSON.parse(t); return Array.isArray(l) && l.every((s) => typeof s?.src === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s.src)); } catch { return false; } };

export function createVault({ L, box, store, build = '', save = () => {}, reload = () => {}, now = Date.now, beat = 15000 }) {
  const subs = new Set(), waits = [];
  /** st: 'on' | 'off' | 'offer' (a copy from an earlier phone waits for her word; nothing goes out before it) */
  let V = { st: 'on', mine: null, link: null, past: [], held: null, gen: {}, had: {}, tried: {}, gave: null, back: null, aside: {}, clean: false }, loaded = false, busy = '', last = 0, problem = null, queue = Promise.resolve();
  const emit = () => subs.forEach((f) => f()), keep = async () => { L.hold = V.st === 'offer'; await box.put('vault', V); };
  const load = async () => { if (loaded) return; const v = await box.get('vault'); if (v) V = { ...V, ...v }; L.hold = V.st === 'offer'; loaded = true; };
  L.onRecall = () => { loaded = false; return load(); }; // another page of this phone may have written to it
  const one = (f) => { const r = queue.then(f); queue = r.catch(() => {}); return r; };
  /** One question to the room, and its answer; null when the line went. */
  const ask = (m, types, ms = 20000) => new Promise((ok) => { const w = { f: (x) => types.includes(x.t) && (x.slot === undefined || x.slot === m.slot), end: (x) => { clearTimeout(t); const i = waits.indexOf(w); if (i >= 0) waits.splice(i, 1); ok(x); } }, t = setTimeout(() => w.end(null), ms); waits.push(w); if (!L.say(m)) w.end(null); });
  L.on('vault', (m) => { waits.find((w) => w.f(m))?.end(m); if (m.t === 'pass-ok') passes.get(m.id)?.(); });
  // shut out as lost: the keys leave the memory too, so that nothing writes them down again
  L.on('lost-phone', () => { V = { st: 'on', mine: null, link: null, past: [], held: null, gen: {}, had: {}, tried: {}, gave: null, back: null, aside: {}, clean: false }; emit(); });
  // «امسح كل الرسايل» means the copy of them too, and the earlier one beside it
  L.on('wiped', async () => { await load(); if (V.st === 'off' || !L.role) return; V.clean = true; await keep(); run(); });
  L.on('lost', () => [...waits].forEach((w) => w.end(null)));

  const album = () => store.getItem(W_ALBUM);
  const shelf = {
    game: () => { const v = gather(store); return v && { v, k: JSON.stringify(still(v.keys)) }; },
    letters() { const l = []; let n = 0; for (const x of [...L.letters].reverse()) { n += te.encode(JSON.stringify(x)).length; if (n > LETTERS) break; l.unshift(x); } const v = { letters: l, spent: L.spent() }; return l.length || v.spent.ids.length || V.clean ? { v, k: JSON.stringify(v) } : null; },
    album() { const t = album(); return t && t !== '[]' && pictures(t) ? { v: { album: t }, k: t } : null; },
  };
  async function out(slot) {
    const s = shelf[slot](); if (!s) return 'none';
    const clean = slot === 'letters' && V.clean, aside = Boolean(V.aside[slot]), h = await sha(s.k); if (!clean && V.had[slot] === h && L.saves[slot]?.gen === V.gen[slot]) return 'same';
    const text = await pack(V.mine, L.role, slot, { f: FORMAT, role: L.role, slot, at: now(), build, ...s.v }), sum = await sha(text), n = Math.ceil(text.length / PART);
    if (n > PARTS) return 'big';
    V.tried[slot] = sum; await keep();
    const a = await ask({ t: 'keep', slot, base: V.gen[slot] ?? 0, parts: n, sum, ...(aside ? { aside } : {}), ...(clean ? { clean } : {}) }, ['keep-ok', 'keep-no']); if (!a) return 'line';
    if (a.t === 'keep-no') return a.why;
    for (let i = 0; i < n; i++) { const g = await ask({ t: 'keep-part', slot, gen: a.gen, i, d: text.slice(i * PART, (i + 1) * PART) }, ['keep-got', 'keep-no']); if (!g) return 'line'; if (g.t === 'keep-no') return g.why; }
    const d = await ask({ t: 'keep-done', slot, gen: a.gen }, ['kept', 'keep-no']); if (!d) return 'line'; if (d.t === 'keep-no') return d.why;
    V.gen[slot] = d.gen; V.had[slot] = h; delete V.aside[slot]; if (clean) V.clean = false; await keep(); return 'ok';
  }
  /** The room's answer to the last one was lost: is what it has the very thing that was sent from here? */
  const caught = () => { for (const s of SLOTS) { const c = L.saves[s]; if (c && c.gen !== V.gen[s] && c.sum === V.tried[s]) { V.gen[s] = c.gen; delete V.aside[s]; } } }; // the one that had to be put aside is, already
  const stranger = () => SLOTS.some((s) => L.saves[s] && L.saves[s].gen !== V.gen[s]);
  const run = () => one(async () => {
    if (!loaded || V.st !== 'on' || !V.mine || L.state !== 'on') return 'off';
    last = now(); busy = 'out'; problem = null; emit(); const r = {};
    try { for (const s of SLOTS) { if (V.st !== 'on') break; r[s] = await out(s); if (r[s] === 'line') break; } } catch (e) { r.error = 'error'; console.error('[winter] copy', e.name); } finally { busy = ''; }
    problem = ['line', 'newer', 'big', 'broken', 'bad'].find((w) => Object.values(r).includes(w)) ?? (r.error ? 'error' : null); emit(); return problem ?? 'ok';
  });

  // ── the key, on his phone too ──
  const passes = new Map();
  const give = async () => {
    if (!L.paired || L.locked) return;
    const to = await L.matePrint(), mine = V.st === 'offer' || !V.mine ? null : `${to}|${await sha(V.mine)}`;
    const sent = async (k, v) => { if (!v) return true; const id = await L.pass(k, { s: v }); if (!id) return false; return new Promise((ok) => { const t = setTimeout(() => { passes.delete(id); ok(false); }, 15000); passes.set(id, () => { clearTimeout(t); passes.delete(id); ok(true); }); }); };
    // his key back first: a new phone needs it before anything else
    if (V.held && V.back !== to && (await sent('yours', V.held))) { V.back = to; await keep(); }
    if (mine && V.gave !== mine && (await sent('hold', V.mine))) { V.gave = mine; await keep(); }
  };
  L.onPass = async (k, v) => {
    await load(); if (!isSecret(v?.s)) return;
    // the phone that gave it has it; one's own is taken only where there is none yet, or where an old copy waits for it
    if (k === 'hold') { V.held = v.s; V.back = await L.matePrint(); } else if (V.link) older(v.s); else if (!V.mine || V.st === 'offer') V.mine = v.s; else return;
    await keep(); emit();
  };
  // the link carries both keys, so that every phone of hers has them without waiting for him: the one of her copy (which his phone holds, once she has one), and his own, which hers keeps for him
  L.forHer = async () => { await load(); return { copy: V.held ?? newSecret(), hold: V.st === 'offer' ? null : V.mine }; };
  /** Another key of hers, tried after the one of now: for copies that were sealed before. */
  const older = (s) => { if (isSecret(s) && s !== V.mine) V.past = [s, ...V.past.filter((x) => x !== s)].slice(0, 4); };
  // what is sealed from now on is sealed with the key of the link, for that is the one her next phone will have. The one before is kept, and the copies go out again
  L.fromHim = async (m) => { await load(); if (isSecret(m?.copy)) { V.link = m.copy; if (V.mine !== m.copy) { const had = V.mine; V.mine = m.copy; older(had); V.had = {}; V.gave = null; } } if (isSecret(m?.hold)) V.held ??= m.hold; await keep(); };
  const hello = async () => {
    await load(); caught();
    for (const s of SLOTS) if (!L.saves[s]) { delete V.gen[s]; delete V.had[s]; } // the room has none of it: the next one is the first
    if (V.st === 'on' && stranger()) V.st = 'offer';
    if (V.st === 'offer' && !Object.keys(L.saves).length) V.st = 'on'; // nothing is there any more to come back to
    if (V.st !== 'offer') V.mine ??= newSecret();
    await keep(); emit(); await give();
    if (V.st === 'on') await run();
  };
  L.on('hello', () => { hello().catch((e) => console.error('[winter] copy', e.name)); });
  // every three minutes when something happened, and within one when a letter came or went
  let news = false; L.on('letters', () => { news = true; });
  const tick = setInterval(() => { if (V.st === 'on' && now() - last > (news ? SOON : EVERY) && L.state === 'on') { news = false; run(); give(); } }, beat); tick.unref?.();

  /** One shelf, whole and opened, or why not. */
  async function read(slot, g, keys) {
    let text = '';
    for (let i = 0; i < g.parts; i++) { const p = await ask({ t: 'fetch', slot, gen: g.gen, i }, ['part']); if (!p) return { why: 'line' }; if (!p.d) return { why: 'broken' }; text += p.d; }
    if ((await sha(text)) !== g.sum) return { why: 'broken' };
    let v = null; for (const k of keys) { try { v = await unpack(k, L.role, slot, text); break; } catch { /* sealed with another */ } } if (!v) return { why: 'key' };
    if (v.f > FORMAT) return { why: 'newer' };
    if (v.role !== L.role || v.slot !== slot) return { why: 'broken' };
    if (slot === 'game') { const j = judge(v); if (j !== 'ok') return { why: j }; }
    if (slot === 'letters' && !Array.isArray(v.letters)) return { why: 'broken' };
    if (slot === 'album' && !pictures(v.album)) return { why: 'broken' };
    return { v };
  }
  /** The newest that is whole; the earlier one when that one is damaged, and the caller is told. */
  async function best(slot, keys, early) {
    const c = L.saves[slot]; if (!c) return { why: 'none' };
    if (early && c.old) return { ...(await read(slot, c.old, keys)), older: true };
    const a = await read(slot, c, keys); if (a.v || a.why === 'line' || a.why === 'newer' || !c.old) return a;
    const b = await read(slot, c.old, keys); return b.v ? { ...b, older: true } : a;
  }
  const api = {
    get st() { return V.st; }, get busy() { return busy; }, get problem() { return problem; }, get key() { return V.mine; }, get holds() { return Boolean(V.held); },
    on(f) { subs.add(f); return () => subs.delete(f); }, load, run: () => { save(); return run(); },
    /** Is there progress on this device already, that a copy would stand in for? */
    here: () => Boolean(gather(store)), canUndo: () => Boolean(store.getItem(UNDO)),
    /**
     * Her game back on this phone. `code`: from paper, when his phone cannot give the key. Everything is fetched, opened and
     * checked first; only then is anything written, and what was here is put aside. `early`: the one from before the newest. → { ok, older, missed } | { ok: false, why }
     */
    restore: (code = null, early = false) => one(async () => {
      await load(); const key = code === null ? V.mine : readSecret(code);
      if (L.state !== 'on') return { ok: false, why: 'line' }; if (!key) return { ok: false, why: code === null ? 'wait' : 'code' };
      busy = 'in'; emit();
      try {
        const got = {}; for (const s of SLOTS) got[s] = s === 'letters' && V.clean ? { why: 'none', wiped: true } : await best(s, code === null ? [key, ...V.past] : [key], early); // wiped by her own word since: they do not come back
        const cut = SLOTS.map((s) => got[s].why).find((w) => w === 'line' || w === 'newer'); if (cut) return { ok: false, why: cut }; // half of it is not a restore: all of it, another time
        if (code === null && !early && V.link && !V.past.length && SLOTS.some((s) => got[s].why === 'key')) return { ok: false, why: 'wait' }; // sealed before with a key that his phone has not sent yet
        const g = got.game, missed = SLOTS.filter((s) => s !== 'game' && L.saves[s] && !got[s].v && !got[s].wiped);
        if (g.why && g.why !== 'none') return { ok: false, why: g.why };
        if (SLOTS.every((s) => !got[s].v)) return { ok: false, why: missed.length ? got[missed[0]].why : 'none' };
        // the letters first: they are only added to, so when there is no room for them nothing of the game has been touched yet
        if (got.letters.v) { try { await L.adopt(got.letters.v.letters, got.letters.v.spent); } catch { return { ok: false, why: 'room' }; } }
        if (g.v || got.album.v) {
          const now1 = { ...(gather(store)?.keys ?? {}), ...(album() ? { [W_ALBUM]: album() } : {}) };
          const put = { ...(g.v?.keys ?? {}), ...(got.album.v ? { [W_ALBUM]: got.album.v.album } : {}) };
          // a season she never began on the old phone is not left standing here from somebody else's game
          const gone = g.v ? [...DOCS, ...ASIDE].filter((k) => !put[k]).flatMap((k) => [k, ...['backup', 'broken', 'shadow', 'alt'].map((x) => `${k}:${x}`)]).filter((k) => store.getItem(k) !== null) : [];
          const mirror = `${SAVE_KEY}:shadow`, side = Object.fromEntries(gone.filter((k) => !now1[k] && !(k === mirror && now1[SAVE_KEY])).map((k) => [k, store.getItem(k)])); // the safety copies too: nothing goes that cannot come back
          const add = [...Object.keys(put).filter((k) => !now1[k]), ...(put[SAVE_KEY] && store.getItem(mirror) === null ? [mirror] : [])];
          // a second copy brought back: what stood here before the first one stays under it, and comes back after it
          const before = store.getItem(UNDO), had = obj(before), { first: deep, ...top } = had?.keys ? had : {}, first = deep ?? (top.keys ? top : null);
          if (first) first.add = [...new Set([...(first.add ?? []), ...Object.keys(put)])].filter((k) => !first.keys[k]);
          if (Object.keys(now1).length || gone.length || first) { try { store.setItem(UNDO, JSON.stringify({ at: now(), keys: now1, side, add, ...(first ? { first } : {}) })); } catch { return { ok: false, why: 'room' }; } }
          if (!write(store, put, { drop: [UNDO], gone })) { try { if (before) store.setItem(UNDO, before); } catch { /* as full as it was */ } return { ok: false, why: 'room' }; }
        }
        V.mine = V.link ?? key; older(key); V.st = 'on'; V.gen = Object.fromEntries(SLOTS.filter((s) => L.saves[s]).map((s) => [s, L.saves[s].gen])); V.had = {}; V.aside = Object.fromEntries(missed.map((s) => [s, true])); await keep();
        return { ok: true, older: SLOTS.some((s) => got[s].older), missed };
      } finally { busy = ''; emit(); }
    }),
    /** What stood here before the copy came. After a second copy: first what stood before that one, then what stood before the first. */
    undo() { const u = obj(store.getItem(UNDO)); if (!u?.keys || !write(store, { ...u.keys, ...u.side }, { gone: (u.add ?? []).filter((k) => [...KEPT, W_ALBUM, `${SAVE_KEY}:shadow`].includes(k) && !u.keys[k] && !(k.endsWith(':shadow') && u.keys[SAVE_KEY])).flatMap((k) => ([...DOCS, ...ASIDE].includes(k) ? [k, `${k}:backup`, `${k}:shadow`, `${k}:alt`] : [k])) /* its safety copies too, or the season would come back out of one */ })) return false; store.removeItem(UNDO); if (u.first) { try { store.setItem(UNDO, JSON.stringify(u.first)); } catch { /* no room for it */ } } return true; },
    /** She goes on with what is on this phone. The old copy stays in the room until this phone's own is there, and a day longer. */
    fresh: async () => { await load(); V.mine ??= newSecret(); V.st = 'on'; V.gen = Object.fromEntries(SLOTS.filter((s) => L.saves[s]).map((s) => [s, L.saves[s].gen])); V.had = {}; V.aside = Object.fromEntries(SLOTS.map((s) => [s, true])); await keep(); emit(); L.lost(); /* on the new line the room says what was held back meanwhile, and the copy goes out */ },
    /** Off, and nothing of it left in the room. */
    off: (leaving = false) => one(async () => { /* after a copy that is on its way, so that none arrives behind it */ const r = await ask({ t: 'drop-saves' }, ['saves']); if (!r) return false; V = { ...V, st: leaving ? 'on' : 'off', gen: {}, had: {}, tried: {}, aside: {}, clean: false }; /* leaving is not a no for the next time */ await keep(); emit(); return true; }),
    turnOn: async () => { V.st = 'on'; V.mine ??= newSecret(); await keep(); emit(); await give(); return run(); },
    reload, stop() { clearInterval(tick); waits.forEach((w) => w.end(null)); },
  };
  return api;
}
