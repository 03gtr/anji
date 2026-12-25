/** Outside the winter's folder on purpose: the game's settings ask this, and the front page loads nothing of the winter. */
export const NAME = 'snooki-game-duo';
/** Whose device this is ('ryan', 'anji' or null), for the game's own settings: asked without making anything where nothing is. */
export const whoHere = (idb = globalThis.indexedDB) => new Promise((ok) => {
  if (!idb) return ok(null);
  try {
    const r = idb.open(NAME);
    r.onupgradeneeded = () => r.transaction.abort(); // there was none: it stays so
    r.onerror = (e) => { e.preventDefault?.(); ok(null); };
    r.onsuccess = () => { const db = r.result, end = (v) => { db.close(); ok(v); }; try { const q = db.transaction('kv', 'readonly').objectStore('kv').get('who'); q.onsuccess = () => end(q.result?.role ?? null); q.onerror = () => end(null); } catch { end(null); } };
  } catch { ok(null); }
});
