/**
 * What waits for her on the bench (docs/winter/PRESENT.md): the owner's files and his words, given out to the game's own pages.
 * They are here, and not in the repository or on the public site, so that he can take them away again at any time. This is
 * not a lock: whoever knows the address and says that they are the game gets them. The owner decided so on 2026-12-29.
 * The same code answers on Cloudflare and in the tests.
 *
 * answer({ path, method, origin, allowed, range, get }) → { status, headers, body } or null when the path is not one of these
 *   get (key, 'json' | 'stream' | 'arrayBuffer') → from the store, null when it is not there
 */
export const PIECE = 2 * 1024 * 1024, LIST = 'list';
/** Named by what is in it, so that files that are replaced never mix with the ones before them. */
export const pieceKey = (name, sha, i) => `${name}:${sha.slice(0, 12)}:${i}`;

/** The film as a player asks for it: a part of what was asked is an answer too, and it asks for the rest. For a browser that plays none out of its own memory. */
async function film(sha, range, headers, get) {
  const f = (await get(LIST, 'json'))?.film, m = /^bytes=(\d{1,10})-(\d{0,10})$/.exec(range ?? ''); if (!f?.sha?.startsWith(sha) || !m) return { status: 404, headers, body: null };
  const { size, piece } = f, a = Number(m[1]); if (a >= size) return { status: 416, headers: { ...headers, 'Content-Range': `bytes */${size}` }, body: null };
  const i = Math.floor(a / piece), p = await get(pieceKey('film', sha, i), 'arrayBuffer'); if (!p) return { status: 404, headers, body: null };
  const body = new Uint8Array(p).slice(a - i * piece, m[2] ? Number(m[2]) + 1 - i * piece : undefined); if (!body.length) return { status: 416, headers: { ...headers, 'Content-Range': `bytes */${size}` }, body: null };
  return { status: 206, headers: { ...headers, 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': String(body.length), 'Content-Range': `bytes ${a}-${a + body.length - 1}/${size}` }, body };
}

export async function answer({ path, method, origin, allowed, range, get }) {
  if (!path.startsWith('/present/')) return null;
  const whole = /^\/present\/film\/([0-9a-f]{12})\/film\.mp4$/.exec(path); // a phone's own player asks for this one, and says nothing of the page it plays for
  if (!allowed && !(whole && !origin)) return { status: 403, headers: {}, body: null };
  const headers = { ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}), Vary: 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }; // her page keeps what it fetched, in a store of its own
  if (method !== 'GET') return { status: 405, headers, body: null };
  if (whole) return film(whole[1], range, headers, get);
  const [, name, sha, i] = /^\/present\/(scene|film)\/([0-9a-f]{12})\/(\d{1,3})$/.exec(path) ?? [], all = path === '/present/list';
  const body = all ? await get(LIST, 'stream') : name ? await get(pieceKey(name, sha, Number(i)), 'stream') : null;
  return body ? { status: 200, headers: { ...headers, 'Content-Type': all ? 'application/json' : 'application/octet-stream' }, body } : { status: 404, headers, body: null };
}
