import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { createLoader, cleanList, nameOf, pieces } from '../../src/game/present/load.js';
import { FILE, isApple, keepFilm, shares } from '../../src/game/present/keep.js';
import { P_KEY, addPresent, cleanPresent, isDawn, keyOf } from '../../src/game/winter/play/present.js';
import { presentFrom } from '../../build/present-plugin.js';
import { answer, pieceKey } from '../../server/pair/present.mjs';
import { piecesOf, put } from '../../scripts/pair/present-put.mjs';

const ROOT = process.cwd(), read = (f) => readFileSync(join(ROOT, f), 'utf8');
const DATA = Uint8Array.from({ length: 1000 }, (_, i) => (i * 37 + (i >> 3)) & 255), SHA = createHash('sha256').update(DATA).digest('hex');
const FILM = { size: 1000, sha: SHA, piece: 300 }, WORDS = JSON.parse(read('tests/fixtures/present/words.json')), LIST = { scene: { size: 10, sha: 'a'.repeat(64), piece: 300 }, film: FILM, words: WORDS };
/** A server and a store as a browser has them, with what goes wrong on the way. */
function world({ fail = () => false, bytes = DATA, full = false, list = LIST } = {}) {
  const asked = [], kept = new Map();
  const get = async (url) => {
    const p = new URL(url).pathname; if (p === '/present/list') return list === 'line' ? Promise.reject(new TypeError('Failed to fetch')) : list ? { ok: true, status: 200, blob: async () => new Blob([JSON.stringify(list)]) } : { ok: false, status: 404 };
    const [, sha, i] = /^\/present\/film\/([0-9a-f]{12})\/(\d+)$/.exec(p); if (!SHA.startsWith(sha)) return { ok: false, status: 404 }; asked.push(Number(i));
    const f = fail(asked.length); if (f === 404) return { ok: false, status: 404 }; if (f) throw new TypeError('Failed to fetch');
    return { ok: true, status: 200, blob: async () => new Blob([bytes.slice(i * 300, i * 300 + 300)]) };
  };
  const box = { match: async (k) => kept.get(k) && { blob: async () => kept.get(k) }, put: async (k, r) => { if (full) throw new Error('QuotaExceededError'); kept.set(k, await r.blob()); }, delete: async (k) => kept.delete(k) };
  const digest = async (b) => Uint8Array.from(createHash('sha256').update(new Uint8Array(b)).digest()).buffer;
  const W = { asked, kept, say(l) { list = l; }, loader: () => createLoader({ base: 'https://x.test/anji/present-files/', at: 'https://pair.test/present/', get, stores: { open: async () => box }, digest, waits: [1, 1] }) }; return W;
}
const bytesOf = async (b) => [...new Uint8Array(await b.arrayBuffer())];

describe('the present comes whole, or it is said', () => {
  it('cuts a file into pieces that meet and end where it ends', () => {
    expect(pieces(1000, 300)).toEqual([[0, 299], [300, 599], [600, 899], [900, 999]]); expect(pieces(600, 300)).toEqual([[0, 299], [300, 599]]);
  });
  it('puts the very same bytes together and says how far it is', async () => {
    const W = world(), on = []; const b = await W.loader().bring('film', FILM, { on: (k) => on.push(k) });
    expect(await bytesOf(b)).toEqual([...DATA]); expect(b.type).toBe('video/mp4'); expect(on).toEqual([0.3, 0.6, 0.9, 1]);
  });
  it('tries a piece again on a weak line; when it gives up, the next time goes on from there', async () => {
    const W = world({ fail: (n) => n === 2 }); await W.loader().bring('film', FILM); expect(W.asked.length).toBe(5);
    const V = world({ fail: (n) => n >= 3 && n <= 5 }); await expect(V.loader().bring('film', FILM)).rejects.toMatchObject({ why: 'line' }); expect(V.kept.size).toBe(2);
    V.asked.length = 5; await V.loader().bring('film', FILM); expect(V.asked.slice(5)).toEqual([2, 3]);
  });
  it('asks the network for nothing once it is kept, also after the page was closed', async () => {
    const W = world(); await W.loader().bring('film', FILM); const n = W.asked.length; expect(await bytesOf(await W.loader().bring('film', FILM))).toEqual([...DATA]); expect(W.asked.length).toBe(n);
  });
  it('a line on which nothing more arrives is a broken one, also where it does not say so', async () => {
    vi.useFakeTimers(); try {
      let n = 0; const get = async (_u, { signal }) => ({ ok: true, status: 200, body: new ReadableStream({ start(c) { c.enqueue(DATA.slice(0, 10)); signal.addEventListener('abort', () => c.error(new Error('stopped'))); n++; } }) });
      const p = createLoader({ base: 'https://x.test/p/', at: 'https://pair.test/present/', get, stores: { open: async () => { throw new Error('none'); } }, waits: [1] }).bring('film', FILM).catch((e) => e); await vi.advanceTimersByTimeAsync(45000); expect(await p).toMatchObject({ why: 'line' }); expect(n).toBe(2);
    } finally { vi.useRealTimers(); }
  });
  it('does without a store that is full', async () => { const F = world({ full: true }); expect(await bytesOf(await F.loader().bring('film', FILM))).toEqual([...DATA]); expect(F.kept.size).toBe(0); });
  it('knows what waits by the server’s word; without a line, or once it is taken away there, by what is kept here', async () => {
    const W = world(); expect(await W.loader().list()).toEqual(LIST); W.say('line'); expect(await W.loader().list()).toEqual(LIST);
    for (const k of ['scene', 'film']) for (let i = 0; i < (k === 'film' ? 4 : 1); i++) W.kept.set(`https://x.test/anji/present-files/${nameOf(k, LIST[k])}&piece=${i}`, new Blob(['x'])); W.say(null); expect(await W.loader().list()).toEqual(LIST);
    W.kept.delete(`https://x.test/anji/present-files/${nameOf('film', FILM)}&piece=2`); expect(await W.loader().list()).toBe(null); W.say('line'); await expect(W.loader().list()).rejects.toMatchObject({ why: 'line' }); // taken away before all of it was here: nothing is promised that cannot come
    expect(await world({ list: null }).loader().list()).toBe(null); await expect(world({ list: 'line' }).loader().list()).rejects.toMatchObject({ why: 'line' }); expect(await world({ list: { scene: {}, film: FILM, words: WORDS } }).loader().list()).toBe(null);
  });
  it('takes nothing malformed for a list, and nothing that was not asked for', () => {
    for (const l of [null, 1, {}, { ...LIST, film: { ...FILM, sha: 'x' } }, { ...LIST, film: { ...FILM, piece: 0 } }, { ...LIST, words: { ...WORDS, news: 7 } }]) expect(cleanList(l)).toBe(null);
    const c = cleanList({ ...LIST, more: 1, words: { ...WORDS, lines: ['x', 5, null], count: -3, more: 1 } }); expect(c.more).toBe(undefined); expect(c.words).toMatchObject({ lines: ['x'], count: 0 }); expect(c.words.more).toBe(undefined);
  });
  it('never hands out something else than what was given, and keeps none of it', async () => {
    const W = world({ bytes: DATA.map((x) => x ^ 1) }); await expect(W.loader().bring('film', FILM)).rejects.toMatchObject({ why: 'damaged' }); expect(W.kept.size).toBe(0);
  });
  it('says at once that it is not there, without asking again', async () => { const W = world({ fail: () => 404 }); await expect(W.loader().bring('film', FILM)).rejects.toMatchObject({ why: 'gone' }); expect(W.asked.length).toBe(1); });
});

describe('the film onto her phone', () => {
  const file = { name: FILE }, iphone = (share) => ({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', share, canShare: () => true }), android = { userAgent: 'Mozilla/5.0 (Linux; Android 15)', share: vi.fn(), canShare: () => true };
  const page = () => { const a = { click: vi.fn(), remove: vi.fn() }; return { a, createElement: () => a, body: { append: vi.fn() } }; };
  const no = (name) => vi.fn(async () => { throw Object.assign(new Error(name), { name }); });
  it('is a download on Android, and the share sheet on an iPhone or iPad', async () => {
    const d = page(); expect(await keepFilm(file, 'blob:1', { n: android, doc: d })).toBe('began'); expect(d.a).toMatchObject({ href: 'blob:1', download: FILE }); expect(d.a.click).toHaveBeenCalledOnce(); expect(android.share).not.toHaveBeenCalled();
    const i = iphone(vi.fn(async () => {})), e = page(); expect(await keepFilm(file, 'blob:1', { n: i, doc: e })).toBe('shared'); expect(i.share).toHaveBeenCalledWith({ files: [file] }); expect(e.a.click).not.toHaveBeenCalled();
    expect(isApple({ userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 5 })).toBe(true); expect(isApple({ userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 0 })).toBe(false);
  });
  it('does not say saved when she closed the sheet, and downloads where the sheet refuses', async () => {
    const d = page(); expect(await keepFilm(file, 'blob:1', { n: iphone(no('AbortError')), doc: d })).toBe('left'); expect(d.a.click).not.toHaveBeenCalled();
    expect(await keepFilm(file, 'blob:1', { n: iphone(no('NotAllowedError')), doc: d })).toBe('began'); expect(d.a.click).toHaveBeenCalledOnce(); expect(shares(file, { userAgent: '' })).toBe(false);
  });
});

describe('the box in the garden', () => {
  const about = { id: SHA.slice(0, 12), news: WORDS.news, mark: WORDS.mark, dawn: WORDS.dawn }, NOON = new Date(2026, 11, 30, 14), DAWN = new Date(2026, 11, 30, 7);
  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: NOON })); afterEach(() => vi.useRealTimers());
  it('has a store of its own, and takes nothing malformed from it', () => {
    expect(P_KEY.startsWith('snooki-game')).toBe(false); const none = { opened: 0, seen: 0, heard: 0 };
    expect(cleanPresent(null)).toEqual(none); expect(cleanPresent({ opened: 3, seen: 'x', more: 1 })).toEqual({ ...none, opened: 3 }); expect(cleanPresent({ opened: -1, seen: 1.5, about: { id: 'x', news: 'y' } })).toEqual(none); expect(cleanPresent({ about }).about).toEqual(about);
  });
  /** As much of the game as the box needs. The unseen page that asks the server is there, and says what it is made to say. */
  const game = (o = {}) => {
    let frame = null; const each = [], T = vi.fn(), el = { append(f) { frame = f; f.remove = () => { frame = null; }; Object.defineProperty(f, 'contentWindow', { value: {} }); } }; // no page is loaded here
    const g = { self: 'anji', who: 'anji', el, storage: undefined, hud: { el: document.createElement('div'), sheets: { childElementCount: 0 } }, sound: { play: vi.fn() }, SITES: { garden: { yaw: 0, gate: [0, 0] } }, spot: () => [0, 0], each: (f) => each.push(f), build: vi.fn(() => ({ remove: vi.fn(), mesh: { position: { y: 1, set() {} }, scale: { setScalar() {} } } })), space: { name: 'world', height: () => 0 }, dist: () => 100, calm: () => true, dispose() {}, freeGoal: vi.fn(), freeOn: true, busy: 0, ...o };
    addPresent(g); g.present.install(T); return { g, T, run: (s) => { for (let i = 0; i < s * 10; i++) each.forEach((f) => f(0.1)); }, asking: () => frame, says: (m, from) => globalThis.dispatchEvent(new MessageEvent('message', { data: m, origin: location.origin, source: from })) };
  };
  const keep = () => { const kept = new Map(); vi.stubGlobal('localStorage', { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) }); return kept; };
  afterEach(() => vi.unstubAllGlobals());
  it('stands there with the update alone, on her own device: no pairing, no link', () => {
    keep(); const G = game(); expect(G.g.duo).toBe(undefined); G.run(1); const f = G.asking(); expect(f.src).toMatch(/present\.html\?list$/); expect(G.g.build).not.toHaveBeenCalled();
    G.says({ present: 'list', about }, {}); G.says({ present: 'list', about }, null); expect(G.g.present.state.about).toBe(undefined); // only the page that was asked may answer
    G.says({ present: 'list', about }, f.contentWindow); expect(G.asking()).toBe(null); G.run(2); expect(G.g.build).toHaveBeenCalled(); expect(G.g.hud.el.querySelector('.w-news').textContent).toBe(WORDS.news); expect(G.T.mock.calls[0][0].when()).toBe(true);
  });
  it('is not announced again once she touched the news or opened it; another one is news again', () => {
    keep(); const G = game(); G.run(1); G.says({ present: 'list', about }, G.asking().contentWindow); G.run(2); expect(G.g.present.told).toBe(1); G.g.hud.el.querySelector('.w-news').click(); expect(G.g.way.name).toBe(WORDS.mark);
    const H = game(); H.run(5); expect(H.g.present.told).toBe(0); expect(H.g.build).toHaveBeenCalled(); H.g.present.count('opened');
    const I = game(); I.run(1); I.says({ present: 'list', about: { ...about, id: 'b'.repeat(12) } }, I.asking().contentWindow); I.run(2); expect(I.g.present.told).toBe(1); expect(I.g.present.state).toMatchObject({ opened: 0, heard: 0 });
  });
  it('stays as it was without a line, and is asked for again', () => {
    const kept = keep(); kept.set(P_KEY, JSON.stringify({ opened: 1, seen: 1, about })); const G = game(); G.run(1); G.says({ present: 'list', about: undefined }, G.asking().contentWindow); expect(G.g.present.state).toMatchObject({ opened: 1, about }); expect(G.asking()).toBe(null); G.run(46); expect(G.asking()).not.toBe(null);
  });
  it('remembers that it was opened also in the published game, which hands no storage over', () => {
    const kept = keep(); game().g.present.count('opened'); expect(JSON.parse(kept.get(P_KEY))).toMatchObject({ opened: 1, seen: 0 }); expect(game().g.present.state).toMatchObject({ opened: 1, seen: 0 });
  });
  it('is his as it is hers: told, on the bench, with a way in from the menu; a device that nobody has named yet has nothing', () => {
    for (const self of ['anji', 'ryan']) { keep(); const G = game({ self, who: self }); G.run(1); G.says({ present: 'list', about }, G.asking().contentWindow); G.run(3); expect([G.g.present.told, G.g.build.mock.calls.length > 0, G.T.mock.calls[0][0].when(), G.g.present.there]).toEqual([1, true, true, true]); expect(G.T.mock.calls[0][0].label()).toEqual(['افتح الهدية', 'افتحي الهدية']); }
    const kept = keep(); kept.set(P_KEY, JSON.stringify({ about })); const G = game({ self: null }); G.run(60); expect([G.g.present.told, G.g.build.mock.calls.length, G.asking(), G.T.mock.calls[0][0].when(), G.g.present.there]).toEqual([0, 0, null, false, false]);
  });
  it('what one of them has seen or opened hides nothing from the other, also on one device', () => {
    const kept = keep(), G = game(); G.run(1); G.says({ present: 'list', about }, G.asking().contentWindow); G.run(2); G.g.present.count('opened'); G.g.present.count('seen'); const hers = kept.get(P_KEY); expect(JSON.parse(hers)).toMatchObject({ opened: 1, seen: 1, heard: 1 });
    G.g.self = G.g.who = 'ryan'; G.run(1); expect(G.g.present.state).toEqual({ opened: 0, seen: 0, heard: 0 }); G.says({ present: 'list', about }, G.asking().contentWindow); G.run(2); expect(G.g.present.told).toBe(2); expect(G.g.present.there).toBe(true); G.g.present.count('opened');
    expect(keyOf('anji')).toBe(P_KEY); expect(JSON.parse(kept.get(keyOf('ryan')))).toMatchObject({ opened: 1, seen: 0 }); expect(kept.get(P_KEY)).toBe(hers); G.g.self = G.g.who = 'anji'; G.run(1); expect(G.g.present.state).toMatchObject({ opened: 1, seen: 1, heard: 1 });
  });
  it('is told once each time they come in, and in the morning only by the clock of the device itself', () => {
    keep(); const G = game(); G.run(1); G.says({ present: 'list', about }, G.asking().contentWindow); G.run(120); expect(G.g.present.told).toBe(1); const n = G.g.hud.el.querySelector('.w-news'); expect([n.textContent, n.classList.contains('is-dawn')]).toEqual([WORDS.news, false]);
    vi.setSystemTime(DAWN); const H = game(); H.run(2); const m = H.g.hud.el.querySelector('.w-news'); expect([[m.querySelector('b').textContent, m.querySelector('span').textContent].join('\n'), m.classList.contains('is-dawn')]).toEqual([WORDS.dawn, true]);
    expect([3, 4, 11, 12, 23].map((h) => isDawn(new Date(2026, 0, 1, h)))).toEqual([false, true, true, false, false]);
  });
  it('other words about the same present are told also to somebody who has opened it, and the present stays theirs', () => {
    const kept = keep(); kept.set(P_KEY, JSON.stringify({ opened: 2, seen: 1, heard: 1, about: { id: about.id, news: 'خبر قديم', mark: about.mark } })); const G = game(); G.run(5); expect(G.g.present.told).toBe(0); const K = game(); K.run(1); K.says({ present: 'list', about }, K.asking().contentWindow); K.run(2); expect(K.g.present.told).toBe(1); expect(K.g.present.state).toMatchObject({ opened: 2, seen: 1, heard: 0 });
  });
});

describe('the server gives it out, and can take it away', () => {
  const store = { list: { scene: { ...FILM, size: 10 }, film: FILM }, get: (k, t) => (k === 'list' ? (t === 'json' ? LIST : 'the list') : k === pieceKey('film', SHA, 1) ? 'piece 1' : null) }, ask = (path, o = {}) => answer({ path, method: 'GET', origin: 'https://x.test', allowed: true, get: store.get, ...o });
  it('to the game’s own pages, by a path of its own', async () => {
    expect(await ask('/room')).toBe(null); expect(await ask('/present/list')).toMatchObject({ status: 200, body: 'the list', headers: { 'Access-Control-Allow-Origin': 'https://x.test', 'Cache-Control': 'no-store' } });
    expect(await ask(`/present/film/${SHA.slice(0, 12)}/1`)).toMatchObject({ status: 200, body: 'piece 1' }); expect(await ask('/present/list', { method: 'POST' })).toMatchObject({ status: 405, body: null });
    const no = await ask('/present/list', { allowed: false, get: () => { throw new Error('asked'); } }); expect(no).toEqual({ status: 403, headers: {}, body: null });
  });
  it('the film also as a player asks for it, to the byte and never past a piece', async () => {
    const get = (k, t) => (k === 'list' ? LIST : t === 'arrayBuffer' && k.startsWith(`film:${SHA.slice(0, 12)}:`) && Number(k.split(':')[2]) < 4 ? DATA.slice(k.split(':')[2] * 300, k.split(':')[2] * 300 + 300).buffer : null), part = async (range, sha = SHA.slice(0, 12)) => { const r = await ask(`/present/film/${sha}/film.mp4`, { range, get }); return [r.status, r.headers['Content-Range'], r.body && [...r.body]]; };
    expect(await part('bytes=0-1')).toEqual([206, 'bytes 0-1/1000', [...DATA.slice(0, 2)]]); expect(await part('bytes=350-')).toEqual([206, 'bytes 350-599/1000', [...DATA.slice(350, 600)]]); expect(await part('bytes=250-700')).toEqual([206, 'bytes 250-299/1000', [...DATA.slice(250, 300)]]); expect(await part('bytes=900-5000')).toEqual([206, 'bytes 900-999/1000', [...DATA.slice(900)]]);
    expect((await part('bytes=1000-'))[0]).toBe(416); expect((await part('bytes=350-310'))[0]).toBe(416); expect((await part(undefined))[0]).toBe(404); expect((await part('bytes=0-1', 'b'.repeat(12)))[0]).toBe(404); expect((await ask(`/present/film/${SHA.slice(0, 12)}/film.mp4`, { range: 'bytes=0-1', get, allowed: false })).status).toBe(403);
    const bare = { range: 'bytes=0-1', get, allowed: false, origin: null }, own = await ask(`/present/film/${SHA.slice(0, 12)}/film.mp4`, bare); expect([own.status, 'Access-Control-Allow-Origin' in own.headers]).toEqual([206, false]); expect((await ask('/present/list', bare)).status).toBe(403); expect((await ask(`/present/film/${SHA.slice(0, 12)}/0`, bare)).status).toBe(403); // a phone's own player names no page
  });
  it('and nothing else out of the store', async () => { const asked = []; for (const p of ['/present/', '/present/OWNER_CODE', `/present/film/${SHA.slice(0, 12)}/9`, '/present/film/../list', `/present/words/${SHA.slice(0, 12)}/0`, `/present/film/${SHA}/0`]) expect((await ask(p, { get: (k) => { asked.push(k); return null; } })).status).toBe(404); expect(asked).toEqual([pieceKey('film', SHA, 9)]); });
  it('the pieces go up before the list that names them; what was refused is said; it can be taken away', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sg-put-')), pack = join(dir, 'private/present'); mkdirSync(pack, { recursive: true }); writeFileSync(join(pack, 'scene.html'), 'x'.repeat(10)); writeFileSync(join(pack, 'film.mp4'), DATA); writeFileSync(join(pack, 'present.json'), JSON.stringify(LIST));
    const sent = [], run = (a) => { if (a[1] === 'bulk') sent.push([a[2], JSON.parse(readFileSync(a[3], 'utf8')).map((x) => x.key ?? x), a.includes('--remote')]); return { ok: true, out: a[1] === 'key' && a[2] === 'list' ? 'a [note] first\n[{"name":"list"},{"name":"film:x:0"}]' : '' }; }, print = vi.fn();
    await put({ root: dir, args: ['--dry-run'], run, print }); expect(sent).toEqual([]); await put({ root: dir, run, print });
    expect(sent).toEqual([['put', [`scene:${'a'.repeat(12)}:0`, ...[0, 1, 2, 3].map((i) => pieceKey('film', SHA, i))], true], ['put', ['list'], true]]);
    await expect(put({ root: dir, run: () => ({ ok: false, out: 'no' }), print })).rejects.toThrow('did not take'); await expect(put({ root: dir, args: ['--x'], run, print })).rejects.toThrow('Not known');
    sent.length = 0; await put({ root: dir, args: ['--take-away'], run, print }); expect(sent).toEqual([['delete', ['film:x:0'], true]]);
    const all = piecesOf({ list: LIST, get: (k) => Buffer.from(DATA.slice(Number(k.split(':')[2]) * 300, Number(k.split(':')[2]) * 300 + 300)) }); expect(Buffer.concat(all.filter((x) => x.key.startsWith('film')).map((x) => Buffer.from(x.value, 'base64')))).toEqual(Buffer.from(DATA));
  });
});

describe('the owner’s files stay his', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('no build has any of it, and the folder it lies in is never committed', () => {
    vi.stubEnv('PRESENT_PACK', 'tests/fixtures/present'); expect(presentFrom(ROOT, 'build', 'production')).toBe(null); expect(presentFrom(ROOT, 'build', 'private')).toBe(null); expect(presentFrom(ROOT, 'serve', 'test')).toBe(null);
    expect(read('.gitignore')).toMatch(/^private\/$/m); expect(existsSync(join(ROOT, 'public/present-files'))).toBe(false);
  });
  it('the game’s own page cannot reach it; the page that shows it can, and the owner’s page inside that reaches nothing', () => {
    const c = read('vite.config.js'); expect(c).toContain(`"frame-src 'self' blob:"`); expect(c).toMatch(/present\\\.html\$\/\.test\(filename\) \? PRESENT_CSP : .*present-stage\\\.html\$\/\.test\(filename\) \? STAGE_CSP : CSP/); expect(/const STAGE_CSP = "([^"]+)"/.exec(c)[1]).toContain("connect-src 'none'");
  });
});

describe('the film out of its store, by the offline worker', () => {
  const PIECE = 300, key = (i) => `https://x.test/anji/present-files/${nameOf('film', FILM)}&piece=${i}`;
  const ask = async (range, { q = `?v=${SHA.slice(0, 12)}&size=1000&piece=300`, have = [0, 1, 2, 3] } = {}) => {
    const on = {}, self = { location: new URL('https://x.test/anji/sw.js'), addEventListener: (k, f) => { on[k] = f; } }, caches = { open: async (n) => ({ match: async (u) => { const i = have.find((k) => n === 'secret-garden-present' && key(k) === u); return i === undefined ? undefined : new Response(DATA.slice(i * PIECE, (i + 1) * PIECE)); } }) };
    new Function('self', 'caches', read('build/sw-template.js').replace('__CACHE_VERSION__', '"t"').replace('/*__PRECACHE_LIST__*/', '[]'))(self, caches);
    let r; on.fetch({ request: { method: 'GET', url: `https://x.test/anji/present-files/film.mp4${q}`, headers: new Headers(range ? { Range: range } : {}) }, respondWith: (p) => { r = p; } }); r = await r; return [r.status, r.headers.get('Content-Range'), [...new Uint8Array(await r.arrayBuffer())]];
  };
  it('any part of it, to the byte, across the pieces it is kept in', async () => {
    expect(await ask()).toEqual([200, null, [...DATA]]); expect(await ask('bytes=0-1')).toEqual([206, 'bytes 0-1/1000', [...DATA.slice(0, 2)]]); expect(await ask('bytes=250-700')).toEqual([206, 'bytes 250-700/1000', [...DATA.slice(250, 701)]]);
    expect(await ask('bytes=900-')).toEqual([206, 'bytes 900-999/1000', [...DATA.slice(900)]]); expect(await ask('bytes=100-')).toEqual([206, 'bytes 100-699/1000', [...DATA.slice(100, 700)]]);
  });
  it('and never half of what it says: a piece that is missing, a place past its end, no name', async () => { expect((await ask('bytes=0-', { have: [0] }))[0]).toBe(404); expect((await ask('bytes=1000-'))[0]).toBe(416); expect((await ask(null, { q: '' }))[0]).toBe(404); });
});
