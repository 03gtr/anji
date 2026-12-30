/**
 * Brings the present onto the phone: in pieces that are kept as they come, so that a weak line, or a page that was closed
 * half way, goes on from where it was. What comes out is the owner's file to the last byte (its SHA-256 is compared), or an
 * error. Kept in a store of its own, beside the game's: an update of the game does not throw it away, and what is here once
 * needs neither network nor server any more. The pieces come from the pairing server (server/pair/present.mjs).
 */
export const KEPT = 'secret-garden-present';
const WAITS = [700, 2000, 5000, 9000], TYPES = { scene: ['scene.html', 'text/html'], film: ['film.mp4', 'video/mp4'] };
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class LoadError extends Error { constructor(why) { super(why); this.why = why; } }

/** The pieces of a file of this size: [from, to] with both ends in it. */
export const pieces = (size, n) => Array.from({ length: Math.ceil(size / n) }, (_, i) => [i * n, Math.min(size, (i + 1) * n) - 1]);
/** The name a file is kept under. The offline worker (build/sw-template.js) finds the film by it, and asks nobody. */
export const nameOf = (what, file) => `${TYPES[what][0]}?v=${file.sha.slice(0, 12)}`;

/** What waits, as the server says it: two files and his words. Anything that is not whole is nothing. */
export function cleanList(l) {
  const file = (f) => (f && Number.isInteger(f.size) && f.size > 0 && f.size < 1e9 && Number.isInteger(f.piece) && f.piece > 0 && /^[0-9a-f]{64}$/.test(f.sha ?? '') ? { size: f.size, piece: f.piece, sha: f.sha } : null);
  const w = l?.words, s = (v, m) => (typeof v === 'string' ? v.slice(0, m) : ''), all = (v, n, m) => (Array.isArray(v) ? v.slice(0, n).map((x) => s(x, m)).filter(Boolean) : []), scene = file(l?.scene), film = file(l?.film);
  if (!scene || !film || !s(w?.news, 200)) return null;
  return { scene, film, words: { news: s(w.news, 200), mark: s(w.mark, 60), dawn: s(w.dawn, 200), count: Number.isInteger(w.count) && w.count > 0 && w.count < 1e7 ? w.count : 0, title: s(w.title, 80), lines: all(w.lines, 8, 300), love: s(w.love, 80), from: s(w.from, 40), code: all(w.code, 40, 90) } };
}

/** `base`: this site's own present-files/, which is only a name here; `at`: where the pieces come from. */
export function createLoader({ base, at, get = (...a) => fetch(...a), stores = globalThis.caches, digest = (b) => crypto.subtle.digest('SHA-256', b), waits = WAITS } = {}) {
  let box;
  // private windows and full phones have no cache to give: then it is only not kept
  const store = () => (box ??= Promise.resolve().then(() => stores.open(KEPT)).catch(() => null));
  const kept = async (url) => { try { const r = await (await store())?.match(url); return r ? await r.blob() : null; } catch { return null; } };
  const keep = async (url, blob) => { try { await (await store())?.put(url, new Response(blob, { headers: { 'Content-Type': blob.type || 'application/octet-stream' } })); } catch { /* not kept, then */ } };
  const drop = async (urls) => { try { const s = await store(); for (const u of urls) await s?.delete(u); } catch { /* nothing to drop */ } };

  /** One answer, read as it comes: a line on which nothing arrives for `wait` is a broken one, also where it does not say so. */
  async function say(path, { signal, wait = 20000 } = {}) {
    const quit = new AbortController(), stop = () => quit.abort(); let t = setTimeout(stop, wait); signal?.addEventListener('abort', stop);
    try {
      const r = await get(new URL(path, at).href, { signal: quit.signal, cache: 'no-store', credentials: 'omit' }); if (!r.ok) return { status: r.status };
      if (!r.body?.getReader) return { status: r.status, blob: await r.blob() };
      const rd = r.body.getReader(), parts = [];
      for (;;) { const { done, value } = await rd.read(); if (done) return { status: r.status, blob: new Blob(parts) }; parts.push(value); clearTimeout(t); t = setTimeout(stop, wait); }
    } finally { clearTimeout(t); signal?.removeEventListener('abort', stop); }
  }
  async function ask(path, size, signal) {
    for (let i = 0; ; i++) {
      try {
        const { status, blob: b } = await say(path, { signal });
        if (!b) throw new LoadError(status === 404 ? 'gone' : 'line');
        if (b.size !== size) throw new LoadError('line');
        return b;
      } catch (e) {
        if (signal?.aborted) throw e;
        if (e.why === 'gone' || i >= waits.length) throw e instanceof LoadError ? e : new LoadError('line');
        await sleep(waits[i]);
      }
    }
  }
  const stem = (what, file) => `${new URL(nameOf(what, file), base).href}&piece=`;
  /** Is every piece of it on this phone? */
  async function whole(l) {
    try { const s = await store(); for (const w of ['scene', 'film']) for (let i = pieces(l[w].size, l[w].piece).length - 1; i >= 0; i--) if (!(await s.match(stem(w, l[w]) + i))) return false; return true; } catch { return false; }
  }
  /** What waits, by the server's word. Where it was taken away there, it is gone here too, unless all of it is on this phone: then it was given to her. null: nothing; 'line': it could not be asked, and nothing is known here. */
  async function list() {
    const url = new URL('list', base).href; let old = null, l = null, why = null;
    try { old = cleanList(JSON.parse(await (await kept(url))?.text())); } catch { /* nothing is kept */ }
    const here = Boolean(old) && await whole(old);
    try { const { status, blob } = await say('list', { wait: here ? 4000 : 15000 }); if (blob) l = cleanList(JSON.parse(await blob.text())); else if (status !== 404) why = 'line'; } catch { why = 'line'; }
    if (l) { await keep(url, new Blob([JSON.stringify(l)], { type: 'application/json' })); return l; }
    if (why && !old) throw new LoadError(why);
    if (why || here) return old;
    if (old) await drop([url]);
    return null;
  }
  /** The whole file as a Blob; `on` hears how much of it is here, 0 to 1. */
  async function bring(what, file, { on = () => {}, signal } = {}) {
    const type = TYPES[what][1], url = stem(what, file), parts = pieces(file.size, file.piece);
    for (const again of [false, true]) {
      const have = []; let here = 0;
      for (let i = 0; i < parts.length; i++) {
        if (signal?.aborted) throw new LoadError('stopped');
        const size = parts[i][1] - parts[i][0] + 1;
        let b = await kept(url + i);
        if (b?.size !== size) { b = new Blob([await ask(`${what}/${file.sha.slice(0, 12)}/${i}`, size, signal)], { type }); await keep(url + i, b); }
        have.push(b); here += size; on(here / file.size);
      }
      const all = new Blob(have, { type });
      if (hex(await digest(await all.arrayBuffer())) === file.sha) return all;
      await drop(parts.map((_, i) => url + i)); // never something else than what was given; once more from the beginning, and then it is said
      if (again) throw new LoadError('damaged');
    }
    return null;
  }
  return { bring, list };
}
