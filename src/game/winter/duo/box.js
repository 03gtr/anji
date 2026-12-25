/** What this device keeps of the two of them: its keys (which cannot be read out), who the other one is, and their letters. */
import { NAME } from '../../core/who-here.js';

/** The same thing in memory, for tests and for a browser that keeps nothing (then nothing survives closing the page). */
export function memoryBox() {
  const kv = new Map(), letters = new Map();
  return { kept: false, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), del: async (k) => void kv.delete(k), letters: async () => [...letters.values()].map((l) => ({ ...l })), keep: async (l) => void letters.set(l.id, { ...l }), wipe: async () => letters.clear(), erase: async () => { kv.clear(); letters.clear(); },
    part: async (id, { erase = false, key = false, who }) => { const m = kv.get('me'); if (m && m.id !== id) return false; if (erase) { kv.clear(); letters.clear(); } else if (!key) kv.delete('me'); kv.set('who', structuredClone(who)); return true; } };
}
export async function openBox(idb = globalThis.indexedDB) {
  if (!idb) return memoryBox();
  const wait = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  let db;
  try {
    const r = idb.open(NAME, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('letters', { keyPath: 'id' }); };
    db = await wait(r);
  } catch { return memoryBox(); }
  const on = (s, mode, f) => new Promise((ok, no) => { const t = db.transaction(s, mode), r = f(t.objectStore(s)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); });
  return {
    kept: true,
    get: (k) => on('kv', 'readonly', (s) => s.get(k)), put: (k, v) => on('kv', 'readwrite', (s) => s.put(v, k)), del: (k) => on('kv', 'readwrite', (s) => s.delete(k)),
    letters: () => on('letters', 'readonly', (s) => s.getAll()), keep: (l) => on('letters', 'readwrite', (s) => s.put(l)), wipe: () => on('letters', 'readwrite', (s) => s.clear()),
    /** This phone was shut out of the pair: its keys and its letters go, the game's own saves are not here. */
    erase: async () => { await on('letters', 'readwrite', (s) => s.clear()); await on('kv', 'readwrite', (s) => s.clear()); },
    /**
     * This page's keys are over. Another page of the same phone may have come in with new ones in this very moment: then what is
     * stored here is that one's, and nothing is touched (→ false). Looked at and done in one step, so neither can slip between.
     */
    part: (id, { erase = false, key = false, who }) => new Promise((ok, no) => {
      const t = db.transaction(['kv', 'letters'], 'readwrite'), kv = t.objectStore('kv'), r = kv.get('me'); let mine = true;
      r.onsuccess = () => { if (r.result && r.result.id !== id) { mine = false; return; } if (erase) { t.objectStore('letters').clear(); kv.clear(); } else if (!key) kv.delete('me'); kv.put(who, 'who'); };
      t.oncomplete = () => ok(mine); t.onerror = t.onabort = () => no(t.error);
    }),
    close: () => db.close(),
  };
}
