import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { KINDS, PREFS } from '../../server/pair/room.mjs';
import { createPush } from '../../src/game/winter/duo/push.js';
import { apart, createGps, fromGame, heading, latOf, metres, spots } from '../../src/game/winter/duo/gps.js';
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
  it('an answer to an invitation and a shared activity have a sentence of their own', async () => {
    const w = worker(); for (const k of ['claim', 'joined', 'activity']) await w.fire('push', { data: { json: () => ({ k }) } });
    expect(w.shown.map(([, o]) => o.body)).toEqual(['أكو جواب على دعوتك.', 'أنجي قبلت دعوتك.', 'نشاط مشترك ينتظرك.']); expect(new Set(w.shown.map(([, o]) => o.tag)).size).toBe(3);
  });
  it('is still shown when what arrives is nonsense', async () => { const w = worker(); await w.fire('push', { data: { json: () => { throw new Error('x'); } } }); await w.fire('push', { data: null }); await w.fire('push', { data: { json: () => ({ k: 'constructor' }) } }); expect(w.shown).toHaveLength(3); });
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
  const make = ({ permission = 'default', answer = 'granted', active = true, L = {}, noKey = false } = {}) => {
    const calls = { asked: 0, subs: 0, on: [], off: 0 };
    const N = function () {}; N.permission = permission; N.requestPermission = async () => { calls.asked++; N.permission = answer; };
    let sub = null; const pushManager = { getSubscription: async () => sub, subscribe: async (o) => { calls.subs++; sub = { options: { applicationServerKey: o.applicationServerKey }, toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'p', auth: 'a' } }), unsubscribe: async () => { sub = null; } }; return sub; } };
    const link = { state: 'on', push: false, prefs: { ...PREFS }, pushOn: (s, p) => { calls.on.push([s, p]); link.push = true; }, pushOff: () => { calls.off++; link.push = false; }, setPrefs: (p) => { link.prefs = p; }, ...L };
    return { calls, link, P: createPush({ L: link, key: noKey ? '' : key, win: { Notification: N, PushManager: function () {}, navigator: { serviceWorker: { getRegistration: async () => ({ active, pushManager, showNotification: async () => {} }) } } } }) };
  };
  it('asks the browser nothing until the button', async () => { const { calls, P } = make(); expect(P.state()).toBe('ask'); await P.renew(); await P.local('x', 'y'); expect([calls.asked, calls.subs]).toEqual([0, 0]); await P.on(); expect([calls.asked, calls.subs, calls.on.length, P.state()]).toEqual([1, 1, 1, 'on']); });
  it('takes no for an answer', async () => { const { calls, P } = make({ answer: 'denied' }); await P.on(); expect(P.state()).toBe('denied'); await P.on(); expect([calls.asked, calls.subs]).toEqual([1, 0]); });
  it('says what is missing instead of pretending', async () => { expect(make({ noKey: true }).P.state()).toBe('server'); const a = make({ active: false }); await a.P.on(); expect(a.P.state()).toBe('later'); const b = make({ L: { state: 'connecting' } }); await b.P.on(); expect([b.P.state(), b.calls.subs]).toEqual(['line', 0]); });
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
  it('invents nothing where there is no position', () => { const G = createGps({ geo: undefined }); expect(G.at).toBeNull(); });
});

describe('what the two may do together', () => {
  it('every plan and every step stands at a place that exists', () => { for (const [k, p] of Object.entries(PLANS)) for (const s of p.places) expect(SITES[s], `${k} ${s}`).toBeTruthy(); for (const [k, m] of Object.entries(MISSIONS)) for (const s of m.steps) for (const at of s.road ? [[s.road]] : Array.isArray(s.at) ? [s.at] : Object.values(s.at)) expect(SITES[at[0]], `${k} ${s.id}`).toBeTruthy(); });
  it('says of every chapter how it is for two', () => { expect(Object.keys(TOGETHER).sort()).toEqual(SCENES.map((s) => s.id).sort()); for (const h of Object.values(TOGETHER)) expect(HOW[h]).toBeTruthy(); });
});
