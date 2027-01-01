/**
 * The winter's own document (localStorage `snooki-game:w1`), in the same kind of store as the seasons (core/s2-store.js:
 * backup, recovery, "another tab wrote", "a newer build wrote"). Nothing here ever writes to the game's other saves.
 * Everything the winter remembers sits under `w`; `clean` lets nothing malformed in, and keeps what it does not know.
 */
import { createSeasonStore } from '../../core/s2-store.js';
import { rested } from './day.js';
import { cleanGrow } from './grow.js';
import { cleanQuests } from './quests.js';
import { cleanFeed } from './feed.js';
import { cleanTrail } from '../trail/keep.js';
import { cleanCoop } from '../coop/keep.js';
import { cleanDrift } from '../drift/keep.js';
import { cleanMail } from './mail.js';
import { cleanKeys } from '../engine/input.js';
import { FLEET, INFO, RIMS, SEAMS, VEHICLES, colourOf } from '../vehicles/fleet.js';

export const W_KEY = 'snooki-game:w1';
export const W_SETTINGS = 'snooki-game:winter-settings';
/** What is true of this device and of no other: who plays on it, what its browser was asked. Never part of a copy that is put back somewhere else. */
export const W_HERE = 'snooki-game:winter-device', HERE = ['self', 'asked', 'push', 'geo'];
export const W_ALBUM = 'snooki-game:w1:album';
export const W_KEEPSAKE = 'snooki-game:w1:keepsake';
export const W_VERSION = 1;
/** W_MIGRATIONS[n] turns the `w` part of version n into n+1. Never edit one that was released. */
export const W_MIGRATIONS = {};

const each = (f) => Object.fromEntries(VEHICLES.map((id) => [id, f(id)]));
/** The phone's memory: messages, what was already sent, calls, notifications; `next`: the hour a letter may come. */
export const noPhone = () => ({ log: [], sent: [], calls: [], notes: [], next: 0, seen: 0, meet: null, order: 0, last: 0, after: -1, woke: false });
export const fresh = () => ({
  v: W_VERSION, scene: null, done: [], hour: 8.5, weather: 'cloudy', who: 'ryan', free: false,
  at: {}, cars: {}, colour: each(colourOf), look: {}, ride: 'zefiro',
  clues: [], items: [], places: [], memories: [], notes: [], home: {}, gifts: {}, meals: {}, dogs: {}, trips: {}, best: {}, shots: [], hunt: {}, picks: {}, day: 0, apart: false, needs: rested(), phone: noPhone(), dreams: [], km: each(() => 0), seen: [], grow: cleanGrow(null), quests: cleanQuests(null), feed: cleanFeed(null), trail: cleanTrail(null), coop: cleanCoop(null), drift: cleanDrift(null), mail: cleanMail(null), left: null,
});
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const list = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string'))].slice(0, 400) : []);
const num = (v, d, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const spot = (v) => (Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) && Math.abs(v[0]) < 20000 && Math.abs(v[1]) < 20000 ? v : null);
const map = (v, f) => Object.fromEntries(Object.entries(isObj(v) ? v : {}).map(([k, x]) => [k, f(x)]).filter(([, x]) => x !== null && x !== undefined));
const flat = (x) => (typeof x === 'string' || typeof x === 'boolean' || Number.isFinite(x) ? x : null);

const text = (v, n = 400) => (typeof v === 'string' ? v.slice(0, n) : '');
const items = (v, n, f) => (Array.isArray(v) ? v.filter(isObj).map(f).filter(Boolean).slice(-n) : []);
const cleanPhone = (raw) => {
  const p = isObj(raw) ? raw : {}, T = (v) => num(v, 0, 0, 1e6);
  return {
    log: items(p.log, 120, (m) => (typeof m.w === 'string' && typeof m.t === 'string' ? { w: m.w, t: text(m.t), at: T(m.at), ...(m.me === true ? { me: true } : {}), ...(m.new === true ? { new: true } : {}), ...(Array.isArray(m.r) ? { r: m.r.filter((x) => typeof x === 'string').slice(0, 4) } : {}) } : null)),
    sent: (Array.isArray(p.sent) ? p.sent : []).filter((x) => typeof x === 'string').slice(-200),
    calls: items(p.calls, 40, (m) => (typeof m.w === 'string' ? { w: m.w, k: ['out', 'in', 'missed', 'none'].includes(m.k) ? m.k : 'out', at: T(m.at) } : null)),
    notes: items(p.notes, 40, (m) => (typeof m.t === 'string' ? { k: text(m.k, 20), t: text(m.t), at: T(m.at), ...(m.new === true ? { new: true } : {}) } : null)),
    next: T(p.next), seen: num(p.seen, 0, 0, 9e15), meet: isObj(p.meet) && typeof p.meet.site === 'string' ? { site: p.meet.site, until: T(p.meet.until) } : null, order: T(p.order), last: T(p.last), after: num(p.after, -1, -1, 1e5), woke: p.woke === true,
  };
};

export function clean(raw) {
  const d = fresh();
  if (!isObj(raw)) return d;
  const hex = (c, e) => (/^#[0-9a-f]{6}$/i.test(c) ? c : e);
  return {
    ...raw,
    v: Number.isInteger(raw.v) ? raw.v : W_VERSION,
    scene: typeof raw.scene === 'string' ? raw.scene : null,
    done: list(raw.done), hour: num(raw.hour, d.hour, 0, 24), weather: typeof raw.weather === 'string' ? raw.weather : d.weather,
    who: raw.who === 'anji' ? 'anji' : 'ryan', free: raw.free === true,
    at: map(raw.at, spot), cars: map(raw.cars, spot),
    colour: each((id) => hex(raw.colour?.[id], d.colour[id])),
    // `ride`: the car he takes out; `look`: rims and stitching, only the kinds the garage knows
    ride: FLEET.includes(raw.ride) ? raw.ride : d.ride,
    look: Object.fromEntries(VEHICLES.filter((id) => isObj(raw.look?.[id])).map((id) => { const l = raw.look[id]; return [id, { rim: Object.hasOwn(RIMS, l.rim) ? l.rim : INFO[id].rim, seam: Object.hasOwn(SEAMS, l.seam) ? l.seam : INFO[id].seam }]; })),
    clues: list(raw.clues), items: list(raw.items), places: list(raw.places), memories: list(raw.memories), shots: list(raw.shots), seen: list(raw.seen),
    notes: (Array.isArray(raw.notes) ? raw.notes : []).filter((n) => typeof n === 'string').map((n) => n.slice(0, 400)).slice(0, 60),
    home: map(raw.home, flat), gifts: map(raw.gifts, flat), meals: map(raw.meals, flat), dogs: map(raw.dogs, flat), trips: map(raw.trips, flat), hunt: map(raw.hunt, flat), picks: map(raw.picks, flat), best: map(raw.best, flat),
    day: num(raw.day, 0, 0, 1e5), apart: raw.apart === true, needs: Object.fromEntries(Object.entries(d.needs).map(([k, v]) => [k, num(raw.needs?.[k], v, 0, 1)])), phone: cleanPhone(raw.phone), dreams: list(raw.dreams), grow: cleanGrow(raw.grow), quests: cleanQuests(raw.quests), feed: cleanFeed(raw.feed), trail: cleanTrail(raw.trail), coop: cleanCoop(raw.coop), drift: cleanDrift(raw.drift), mail: cleanMail(raw.mail), left: typeof raw.left === 'string' ? raw.left : null,
    km: each((id) => num(raw.km?.[id], 0, 0, 1e7)),
  };
}

export function createProgress({ storage, owner, now } = {}) {
  const store = createSeasonStore({ storage, key: W_KEY, now });
  const got = store.load(owner);
  let doc = got.state;
  const up = (w) => { let cur = w; while (isObj(cur) && Number.isInteger(cur.v) && cur.v < W_VERSION && W_MIGRATIONS[cur.v]) cur = { ...W_MIGRATIONS[cur.v](structuredClone(cur)), v: cur.v + 1 }; return cur; };
  // a document whose winter part was written by a newer build is shown, never written
  const newer = Number.isInteger(doc.w?.v) && doc.w.v > W_VERSION;
  const api = {
    w: clean(up(doc.w)),
    status: newer ? 'future' : got.status,
    get problem() { return newer ? 'future' : store.reason; },
    started: got.status !== 'new' && isObj(doc.w),
    save() {
      if (newer) return { ok: false, error: 'readonly' };
      doc.w = api.w;
      const r = store.save(doc);
      if (r.ok) api.started = true;
      return r;
    },
    /** «من البداية»: the old progress stays in the store's backup. */
    restart() { api.w = fresh(); return api.save(); },
  };
  return api;
}

export const DEFAULTS = Object.freeze({ quality: 'auto', master: 0.8, music: 0.6, fx: 0.8, ambient: 0.7, sound: true, look: 1, steer: 1, camera: 1, vibration: true, keys: Object.freeze({}), invert: false, text: 1, subtitles: true, map: true, help: true, assist: 'normal', motion: 'system', needs: true, near: true, preview: false, letters: 'normal', alerts: false, alertsLater: false, ownKeys: false, self: '', asked: false, push: false, geo: '' });
export function createWinterSettings({ storage } = {}) {
  let ls = null;
  try { ls = storage ?? globalThis.localStorage ?? null; } catch { ls = null; }
  const sane = (r) => {
    const o = { ...DEFAULTS };
    if (!isObj(r)) return o;
    for (const k of ['sound', 'invert', 'subtitles', 'map', 'help', 'needs', 'alerts', 'alertsLater', 'near', 'preview', 'ownKeys', 'asked', 'push', 'vibration']) if (typeof r[k] === 'boolean') o[k] = r[k];
    for (const [k, a, b] of [['master', 0, 1], ['music', 0, 1], ['fx', 0, 1], ['ambient', 0, 1], ['look', 0.4, 2.2], ['steer', 0.5, 1.6], ['camera', 0.5, 2], ['text', 0.85, 1.5]]) o[k] = num(r[k], o[k], a, b);
    for (const [k, l] of [['quality', ['auto', 'low', 'balanced', 'high']], ['assist', ['easy', 'normal', 'hard']], ['motion', ['system', 'reduce', 'full']], ['letters', ['normal', 'few', 'off']], ['self', ['', 'ryan', 'anji']], ['geo', ['', 'on', 'off']]]) if (l.includes(r[k])) o[k] = r[k];
    o.keys = cleanKeys(r.keys);
    return o;
  };
  let value;
  const read = (k) => { try { const o = JSON.parse(ls?.getItem(k) || 'null'); return isObj(o) ? o : {}; } catch { return {}; } };
  const part = (o, here) => Object.fromEntries(Object.entries(o).filter(([k]) => HERE.includes(k) === here));
  value = sane({ ...part(read(W_SETTINGS), false), ...part(read(W_HERE), true) });
  const subs = new Set();
  return {
    get: () => value,
    set(p) { value = sane({ ...value, ...p }); const some = (here) => Object.keys(p).some((k) => HERE.includes(k) === here); try { if (some(false)) ls?.setItem(W_SETTINGS, JSON.stringify(part(value, false))); if (some(true)) ls?.setItem(W_HERE, JSON.stringify(part(value, true))); } catch { /* not kept, still used */ } subs.forEach((f) => f(value)); },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
  };
}
