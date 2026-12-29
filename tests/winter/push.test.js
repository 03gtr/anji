import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { KINDS, PREFS } from '../../server/pair/room.mjs';
import { createPush } from '../../src/game/winter/duo/push.js';
import { SETTLE, apart, askPlace, createGps, fromGame, heading, latOf, metres, sharp, spots } from '../../src/game/winter/duo/gps.js';
import { MISSIONS, PLANS } from '../../src/game/winter/duo/rules.js';
import { SITES } from '../../src/game/winter/world/places.js';
import { TOGETHER, HOW } from '../../src/game/winter/duo/watch.js';
import { SCENES } from '../../src/game/winter/story/index.js';

/** The worker's own code, run with a pretend browser around it. */
function worker(clients = []) {
  const on = {}, shown = [], opened = [];
  const self = { location: new URL('https://x.test/anji/sw.js'), addEventListener: (k, f) => { on[k] = f; }, skipWaiting() {}, registration: { showNotification: async (t, o) => shown.push([t, o]) }, clients: { matchAll: async () => clients, openWindow: async (u) => opened.push(u), claim: async () => {} } };
  new Function('self', 'caches', readFileSync('build/sw-template.js', 'utf8').replace('__CACHE_VERSION__', '"t"').replace('/*__PRECACHE_LIST__*/', '[]'))(self, {});
  const fire = async (k, e) => { let w; on[k]({ ...e, waitUntil: (p) => { w = p; } }); await w; };
  return { on, shown, opened, fire };
}

describe('a knock from outside', () => {
  it('has a sentence for every kind the room sends, and never more than the kind', async () => {
    const w = worker();
    for (const k of KINDS) await w.fire('push', { data: { json: () => ({ k, t: 'سر', from: 'ryan' }) } });
    expect(w.shown).toHaveLength(KINDS.length); expect(new Set(w.shown.map(([, o]) => o.body)).size).toBe(KINDS.length);
    expect(JSON.stringify(w.shown)).not.toMatch(/سر"|ryan|ريان|أنجي/);
  });
  it('says the owner’s own sentence where he sent one with the news, and with nothing else', async () => {
    const w = worker(); for (const d of [{ k: 'update', w: 'جملة منه' }, { k: 'letter', w: 'جملة منه' }, { k: 'update', w: 5 }]) await w.fire('push', { data: { json: () => d } }); const said = w.shown.map(([, o]) => o.body); expect(said[0]).toBe('جملة منه'); expect(said[1]).not.toContain('جملة'); expect(said[2]).not.toContain('5');
  });
  it('an answer to an invitation and a shared activity have a sentence of their own', async () => {
    const w = worker(); for (const k of ['joined', 'activity']) await w.fire('push', { data: { json: () => ({ k }) } });
    expect(w.shown.map(([, o]) => o.body)).toEqual(['أنجي دخلت الحديقة.', 'نشاط مشترك ينتظرك.']); expect(new Set(w.shown.map(([, o]) => o.tag)).size).toBe(2);
  });
  it('is still shown when what arrives is nonsense', async () => { const w = worker(); await w.fire('push', { data: { json: () => { throw new Error('x'); } } }); await w.fire('push', { data: null }); await w.fire('push', { data: { json: () => ({ k: 'constructor' }) } }); expect(w.shown).toHaveLength(3); });
  it('tells the pages that are open that it was shown, and only the kind', async () => {
    const told = [], page = (url) => ({ url, postMessage: (m) => told.push([url, m]) }), w = worker([page('https://x.test/anji/'), page('https://x.test/other')]);
    await w.fire('push', { data: { json: () => ({ k: 'letter', t: 'سر' }) } }); expect(w.shown).toHaveLength(1); expect(told).toEqual([['https://x.test/anji/', { type: 'shown', kind: 'letter' }]]);
  });
  it('opens the game, or the page that is open already', async () => {
    const note = { notification: { close() {} } }, a = worker(); await a.fire('notificationclick', note); expect(a.opened).toEqual(['https://x.test/anji/#sg-open-system']);
    const l = worker(); await l.fire('push', { data: { json: () => ({ k: 'letter' }) } }); await l.fire('notificationclick', { notification: { close() {}, data: l.shown[0][1].data } }); expect(l.opened).toEqual(['https://x.test/anji/#sg-open-letter']);
    const odd = worker(); await odd.fire('notificationclick', { notification: { close() {}, data: { kind: 'constructor' } } }); expect(odd.opened).toEqual(['https://x.test/anji/#sg-open-system']);
    const told = [];
    let f = 0; const b = worker([{ url: 'https://x.test/other', focus() { f = -9; } }, { url: 'https://x.test/anji/', focus() { f++; }, postMessage: (m) => told.push(m) }]); await b.fire('notificationclick', note); expect([f, b.opened.length]).toEqual([1, 0]); expect(told).toEqual([{ type: 'knock', kind: 'system' }]);
  });
});

describe('asking for knocks', () => {
  const key = Buffer.from(new Uint8Array(65).fill(4)).toString('base64url');
  const make = ({ permission = 'default', answer = 'granted', active = true, L = {}, noKey = false, wish = false, patience } = {}) => {
    const calls = { asked: 0, subs: 0, on: [], off: 0 };
    const N = function () {}; N.permission = permission; N.requestPermission = async () => { calls.asked++; N.permission = answer; };
    let sub = null; const pushManager = { getSubscription: async () => sub, subscribe: async (o) => { calls.subs++; sub = { options: { applicationServerKey: o.applicationServerKey }, toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'p', auth: 'a' } }), unsubscribe: async () => { sub = null; } }; return sub; } };
    const reg = { active, pushManager, showNotification: async () => {} }; let up; const ready = new Promise((r) => { up = () => { reg.active = true; r(reg); }; }); if (active) up();
    const asked = { on: wish, get: () => asked.on, set: (v) => { asked.on = v; } };
    const link = { state: 'on', push: false, prefs: { ...PREFS }, pushOn: (s, p) => { calls.on.push([s, p]); link.push = true; }, pushOff: () => { calls.off++; link.push = false; }, setPrefs: (p) => { link.prefs = p; }, ...L };
    return { calls, link, asked, up, lose: () => { sub = null; }, P: createPush({ L: link, key: noKey ? '' : key, wish: asked, ...(patience === undefined ? {} : { patience }), win: { Notification: N, PushManager: function () {}, navigator: { serviceWorker: { getRegistration: async () => reg, ready } } } }) };
  };
  it('asks the browser nothing until the button', async () => { const { calls, P } = make(); expect(P.state()).toBe('ask'); await P.renew(); await P.local('x', 'y'); expect([calls.asked, calls.subs]).toEqual([0, 0]); await P.on(); expect([calls.asked, calls.subs, calls.on.length, P.state()]).toEqual([1, 1, 1, 'on']); });
  it('takes no for an answer', async () => { const { calls, P } = make({ answer: 'denied' }); await P.on(); expect(P.state()).toBe('denied'); await P.on(); expect([calls.asked, calls.subs]).toEqual([1, 0]); });
  it('says what is missing instead of pretending', async () => { expect(make({ noKey: true }).P.state()).toBe('server'); const a = make({ active: false, patience: 5 }); await a.P.on(); expect(a.P.state()).toBe('later'); const b = make({ L: { state: 'connecting' } }); await b.P.on(); expect([b.P.state(), b.calls.subs]).toEqual(['line', 0]); });
  it('a press on a first visit is finished by itself once the worker works', async () => { const { calls, P, up } = make({ active: false, patience: 5 }); await P.on(); expect([P.state(), calls.subs]).toEqual(['later', 0]); up(); await new Promise((r) => setTimeout(r, 20)); expect([P.state(), calls.subs, calls.on.length]).toEqual(['on', 1, 1]); });
  it('a press with no line is finished when the line is back', async () => { const { calls, P, link } = make({ L: { state: 'connecting' } }); await P.on(); expect(P.state()).toBe('line'); link.state = 'on'; await P.renew(); expect([P.state(), calls.on.length]).toEqual(['on', 1]); });
  it('an address the browser lost is made anew, without asking again', async () => { const { calls, P, lose, link } = make(); await P.on(); lose(); link.push = false; await P.renew(); expect([calls.asked, calls.subs, P.state()]).toEqual([1, 2, 'on']); });
  it('a dead address is replaced, and not over and over', async () => { const { calls, P, link } = make(); await P.on(); link.push = false; await P.renew({ dead: true }); expect([calls.subs, calls.on.length, P.state()]).toEqual([2, 2, 'on']); link.push = false; await P.renew({ dead: true }); await P.renew({ dead: true }); expect(calls.subs).toBe(2); });
  it('what was turned off stays off, whatever comes back', async () => { const { calls, P, asked } = make(); await P.on(); await P.off(); expect(asked.on).toBe(false); await P.renew(); await P.renew({ dead: true }); expect([calls.subs, P.state()]).toEqual([1, 'off']); await P.on(); expect([calls.asked, P.state()]).toEqual([1, 'on']); });
  it('turned off with no line, it stays off when the line is back, and the room is told again', async () => { const { calls, P, link, asked } = make({ L: { pushOff: () => { calls.off++; } } }); await P.on(); link.state = 'connecting'; await P.off(); link.state = 'on'; link.push = true; await P.renew(); await P.renew(); expect([asked.on, calls.subs, calls.off]).toEqual([false, 1, 3]); });
  it('a device that had them before this was written down keeps them', async () => { const { calls, P, link, asked, lose } = make(); await P.on(); asked.on = false; link.push = true; await P.renew(); expect([asked.on, calls.subs, calls.off]).toEqual([true, 1, 0]); lose(); await P.renew(); expect(calls.subs).toBe(2); });
  it('a refusal is not a wish: nothing is tried behind it', async () => { const { calls, P, asked } = make({ answer: 'denied' }); await P.on(); await P.renew(); expect([asked.on, calls.subs]).toEqual([false, 0]); });
  it('can be turned off, there and here', async () => { const { calls, P, link } = make(); await P.on(); await P.off(); expect([calls.off, link.push, P.state()]).toEqual([1, false, 'off']); });
});

describe('the real map', () => {
  it('puts the public places back where they are', () => { for (const [id, lat, lon] of [['sharafiya', 36.689922, 43.096005], ['telskof', 36.6013272, 43.1070542], ['hormizd', 36.7491, 43.115]]) expect(apart(spots().find((s) => s.id === id).at, metres(lat, lon))).toBeLessThan(1); });
  it('is true to scale where the game is not', () => { expect(latOf(0)).toBeCloseTo(36.734772, 4); const a = fromGame(0, 0), b = fromGame(860.9, 6883.9); expect(apart(a, b)).toBeGreaterThan(14000); });
  it('names no home and no workplace', () => { for (const s of spots()) { expect(s.name, s.id).toBeTruthy(); expect(s.id).not.toMatch(/home|work|garden/i); } });
  it('knows which way is north', () => { expect([heading([0, 0], [0, -5]), heading([0, 0], [5, 0]), heading([0, 0], [-5, 5])]).toEqual(['شمال', 'شرق', 'جنوب غرب']); });
  it('asks only when started, passes on what the device says, and lets go', () => {
    let ok, no, cleared = 0; const seen = [], G = createGps({ geo: { watchPosition: (a, b) => { ok = a; no = b; return 7; }, clearWatch: () => cleared++ }, onChange: (g) => seen.push(g.state) });
    expect(ok).toBeUndefined(); G.start(); ok({ coords: { latitude: 36.7, longitude: 43.1, accuracy: 900 } }); expect(G.at).toMatchObject({ lat: 36.7, lon: 43.1, acc: 900 });
    no({ code: 3 }); expect(G.state).toBe('on'); no({ code: 1 }); expect([G.state, G.at, cleared]).toEqual(['denied', null, 1]);
    ok({ coords: { latitude: 1, longitude: 1, accuracy: 1 } }); expect(G.at).toBeNull(); G.start(); G.stop(); expect([G.state, cleared]).toEqual(['idle', 2]);
  });
  it('takes an answer that comes before the browser has given a number', () => { const G = createGps({ geo: { watchPosition: (ok) => { ok({ coords: { latitude: 2, longitude: 3, accuracy: 10 } }); return 1; }, clearWatch() {} } }); G.start(); expect(G.state).toBe('on'); expect(G.at).toMatchObject({ lat: 2, lon: 3 }); });
  it('asks once more for less where the exact answer does not come, and only then says so', () => {
    const asks = [], cleared = [], G = createGps({ geo: { watchPosition: (ok, no, o) => { asks.push({ ok, no, o }); return asks.length; }, clearWatch: (i) => cleared.push(i) } });
    G.start(); asks[0].no({ code: 3 }); expect([asks.length, asks[1].o.enableHighAccuracy, G.state]).toEqual([2, false, 'asking']); expect(cleared).toContain(1);
    asks[0].ok({ coords: { latitude: 9, longitude: 9, accuracy: 1 } }); expect(G.at).toBeNull(); // the first question is over
    asks[1].no({ code: 2 }); expect(G.state).toBe('missing'); asks[1].ok({ coords: { latitude: 2, longitude: 3, accuracy: 900 } }); expect(G.state).toBe('on');
  });
  it('one question from one press says yes or no, and never where', async () => {
    const geo = (f) => ({ getCurrentPosition: f });
    expect(await askPlace(geo((ok) => ok({ coords: { latitude: 2, longitude: 3 } })))).toBe('on');
    for (const [code, w] of [[1, 'denied'], [2, 'missing'], [3, 'late']]) expect(await askPlace(geo((ok, no) => no({ code })))).toBe(w);
  });
  it('a rough answer is never a point: it is waited on for a while, then said to be all there is', () => {
    expect([5, 60, 61, 500, 501, 4000, null].map(sharp)).toEqual(['exact', 'exact', 'about', 'about', 'rough', 'rough', 'about']);
    vi.useFakeTimers(); try {
      let ok; const G = createGps({ geo: { watchPosition: (f) => { ok = f; return 1; }, clearWatch() {} } }), at = (accuracy) => ok({ coords: { latitude: 2, longitude: 3, accuracy } });
      expect(G.better).toBe(false); G.start(); expect(G.better).toBe(false); at(2500); expect(G.better).toBe(true); at(12); expect(G.better).toBe(false); at(300); expect(G.better).toBe(true); vi.advanceTimersByTime(SETTLE * 1000); expect(G.better).toBe(false); expect(sharp(G.at.acc)).toBe('about');
    } finally { vi.useRealTimers(); }
  });
  it('invents nothing where there is no position', () => { const G = createGps({ geo: undefined }); expect(G.at).toBeNull(); });
});

describe('what the two may do together', () => {
  it('every plan and every step stands at a place that exists', () => { for (const [k, p] of Object.entries(PLANS)) for (const s of p.places) expect(SITES[s], `${k} ${s}`).toBeTruthy(); for (const [k, m] of Object.entries(MISSIONS)) for (const s of m.steps) for (const at of s.road ? [[s.road]] : Array.isArray(s.at) ? [s.at] : Object.values(s.at)) expect(SITES[at[0]], `${k} ${s.id}`).toBeTruthy(); });
  it('says of every chapter how it is for two', () => { expect(Object.keys(TOGETHER).sort()).toEqual(SCENES.map((s) => s.id).sort()); for (const h of Object.values(TOGETHER)) expect(HOW[h]).toBeTruthy(); });
});
