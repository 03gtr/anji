/**
 * What waits for her on the bench: two files of the owner's and his words, which are private. They never go into a build:
 * her phone gets them from the pairing server (server/pair/present.mjs, docs/winter/PRESENT.md). This is only for the dev
 * server on the owner's own computer: with the files in private/present/ (never committed; scripts/winter/present-pack.mjs
 * lays them there), the game run on its own shows them without that server. `PRESENT_PACK` names another folder.
 */
import { existsSync, openSync, readFileSync, readSync, closeSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { answer } from '../server/pair/present.mjs';

const FILES = { scene: 'scene.html', film: 'film.mp4' };
/** The folder as a store with the two calls that server/pair/present.mjs makes. */
export function packStore(dir) {
  const list = JSON.parse(readFileSync(join(dir, 'present.json'), 'utf8'));
  for (const k of Object.keys(FILES)) if (statSync(join(dir, FILES[k])).size !== list[k].size) throw new Error(`present.json: ${FILES[k]} is not the file it was made for`);
  return {
    list,
    get(key, type) {
      if (key === 'list') return type === 'json' ? structuredClone(list) : JSON.stringify(list);
      const [name, sha, i] = key.split(':'), f = list[name]; if (!f || !f.sha.startsWith(sha) || Number(i) * f.piece >= f.size) return null;
      const at = Number(i) * f.piece, b = Buffer.alloc(Math.min(f.piece, f.size - at)), fd = openSync(join(dir, FILES[name]), 'r');
      try { readSync(fd, b, 0, b.length, at); } finally { closeSync(fd); }
      return b;
    },
  };
}

export function presentFrom(root, command, mode) {
  if (command !== 'serve' || mode === 'test') return null;
  const dir = process.env.PRESENT_PACK ? resolve(root, process.env.PRESENT_PACK) : join(root, 'private/present');
  return existsSync(join(dir, 'present.json')) ? packStore(dir) : null;
}
export const presentPlugin = (store) => ({
  name: 'secret-garden-present',
  configureServer(server) {
    if (store) server.middlewares.use(async (req, res, next) => {
      const a = req.url.startsWith('/present/') ? await answer({ path: req.url.split('?')[0], method: req.method, origin: '*', allowed: true, range: req.headers.range, get: store.get }) : null;
      if (!a) return next();
      res.writeHead(a.status, a.headers); return res.end(a.body);
    });
    // no offline worker runs beside a dev server: the film out of its store (build/sw-template.js, fromKept) is answered here
    const film = () => store ?? (process.env.PRESENT_PACK ? packStore(process.env.PRESENT_PACK) : null);
    server.middlewares.use('/present-files/film.mp4', (req, res, next) => {
      const s = film(); if (!s) return next();
      const { size, sha, piece } = s.list.film, m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? ''), a = m ? Number(m[1]) : 0, i = Math.floor(a / piece);
      if (a >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
      const all = m ? s.get(`film:${sha}:${i}`).subarray(a - i * piece, m[2] ? Number(m[2]) + 1 - i * piece : undefined) : Buffer.concat(Array.from({ length: Math.ceil(size / piece) }, (_, k) => s.get(`film:${sha}:${k}`)));
      res.writeHead(m ? 206 : 200, { 'Content-Type': 'video/mp4', 'Content-Length': all.length, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store', ...(m ? { 'Content-Range': `bytes ${a}-${a + all.length - 1}/${size}` } : {}) }); return res.end(all);
    });
  },
});
