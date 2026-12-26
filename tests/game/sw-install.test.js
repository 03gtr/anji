/** The offline worker itself, run with caches and a network of its own: an update costs what changed, and nothing old is mixed in. */
import { describe, expect, it } from 'vitest';
import { renderServiceWorker } from '../../build/offline-plugin.js';

const AT = 'https://x.test/anji/';
function browser(files) {
  const stores = new Map(), asked = [];
  const open = async (n) => { if (!stores.has(n)) stores.set(n, new Map()); const s = stores.get(n); return { match: async (u) => { const r = s.get(String(u)); return r && { ...r }; }, put: async (u, r) => { s.set(String(u), r); } }; };
  const caches = { open, keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n) };
  const fetch = async (u, o) => { const p = String(u).slice(AT.length); asked.push([p, o?.cache]); return p in files ? { ok: true, status: 200, body: files[p] } : { ok: false, status: 404 }; };
  const run = (list, version) => {
    const on = {}, self = { location: new URL(`${AT}sw.js`), clients: { matchAll: async () => [], claim: async () => {} }, registration: {}, addEventListener: (t, f) => { on[t] = f; } };
    new Function('self', 'caches', 'fetch', renderServiceWorker(list, version))(self, caches, fetch);
    return (t) => { let p; on[t]({ waitUntil: (x) => { p = x; } }); return p; };
  };
  return { stores, asked, run, body: (n, p) => stores.get(`snooki-game-${n}`)?.get(AT + p)?.body };
}
const HTML = 'index.html', A = 'assets/main-AAAAAAAA.js', B = 'assets/main-BBBBBBBB.js', M = 'assets/ryan-CpEkwbVX.js';

describe('the offline worker', () => {
  it('a first visit asks for each file once; what the page has just loaded by its content’s name may come from the browser', async () => {
    const b = browser({ [HTML]: 'v1', [A]: 'a', [M]: 'm' }); await b.run([HTML, A, M], 'one')('install'); expect(b.asked).toEqual([[HTML, 'reload'], [A, 'default'], [M, 'default']]); expect(b.body('one', M)).toBe('m');
  });
  it('an update asks only for what changed; pages are always asked for anew', async () => {
    const files = { [HTML]: 'v1', [A]: 'a', [M]: 'm' }, b = browser(files); await b.run([HTML, A, M], 'one')('install'); b.asked.length = 0; Object.assign(files, { [HTML]: 'v2', [B]: 'b' });
    const two = b.run([HTML, B, M], 'two'); await two('install'); expect(b.asked).toEqual([[HTML, 'reload'], [B, 'default']]); expect([b.body('two', HTML), b.body('two', B), b.body('two', M)]).toEqual(['v2', 'b', 'm']);
    expect(b.body('one', HTML)).toBe('v1'); // the version she is playing stays whole until the new one takes over
    b.stores.set('another-game', new Map()); await two('activate'); expect([...b.stores.keys()].sort()).toEqual(['another-game', 'snooki-game-two']);
  });
  it('a file that is missing stops the update, and the version she has is untouched', async () => {
    const b = browser({ [HTML]: 'v1', [A]: 'a' }); await b.run([HTML, A], 'one')('install'); await expect(b.run([HTML, B], 'two')('install')).rejects.toThrow(/404/); expect(b.body('one', A)).toBe('a');
  });
});
