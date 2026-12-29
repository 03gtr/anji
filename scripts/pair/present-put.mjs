/**
 * Puts what waits for her (private/present/, laid there by scripts/winter/present-pack.mjs) into the pairing server's store,
 * from the owner's own computer and Cloudflare account: node scripts/pair/present-put.mjs [--dry-run | --take-away]
 * The pieces go first and the list that names them last, so that nobody is ever told of something that is not all there.
 * --take-away empties the store: from then on nobody new is told; what is on her phone already stays on her phone.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LIST, pieceKey } from '../../server/pair/present.mjs';
import { packStore } from '../../build/present-plugin.js';
import { cleanList } from '../../src/game/present/load.js';
import { Stop, wranglerIn } from './setup.mjs';

/** Every piece as the store takes it. */
export function piecesOf(store) {
  const out = [];
  for (const name of ['scene', 'film']) for (let i = 0; i * store.list[name].piece < store.list[name].size; i++) { const key = pieceKey(name, store.list[name].sha, i); out.push({ key, value: store.get(key).toString('base64'), base64: true }); }
  return out;
}
export async function put({ root, args = [], run = wranglerIn(root), print = console.log }) {
  const unknown = args.filter((a) => !['--dry-run', '--take-away'].includes(a)); if (unknown.length) throw new Stop(`Not known: ${unknown.join(' ')}.`);
  const dir = mkdtempSync(join(tmpdir(), 'sg-present-')), file = join(dir, 'bulk.json'), at = ['--binding', 'PRESENT', '--remote'];
  const go = (a, what) => { const r = run(a); if (!r.ok) throw new Stop(`Cloudflare did not take ${what}:\n${r.out}`); return r.text ?? r.out; }; // what it printed, without what it only remarked
  try {
    if (args.includes('--take-away')) {
      const keys = JSON.parse(/^\[[\s\S]*\]/m.exec(go(['kv', 'key', 'list', ...at], 'the question'))[0]).map((k) => k.name); if (!keys.length) return print('There is nothing there.');
      if (keys.includes(LIST)) go(['kv', 'key', 'delete', LIST, ...at], 'that'); writeFileSync(file, JSON.stringify(keys.filter((k) => k !== LIST))); go(['kv', 'bulk', 'delete', file, '--force', ...at], 'that'); return print(`Taken away: ${keys.length} entries.`);
    }
    const store = packStore(join(root, 'private/present')); if (!cleanList(store.list)) throw new Stop('private/present/present.json is not whole. Run scripts/winter/present-pack.mjs again.');
    const all = piecesOf(store); print(`${all.length} pieces, ${store.list.scene.size + store.list.film.size} bytes.`); if (args.includes('--dry-run')) return print('Nothing was sent.');
    writeFileSync(file, JSON.stringify(all)); go(['kv', 'bulk', 'put', file, ...at], 'the pieces');
    writeFileSync(file, JSON.stringify([{ key: LIST, value: JSON.stringify(store.list) }])); go(['kv', 'bulk', 'put', file, ...at], 'the list'); return print('It is there.');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await put({ root: fileURLToPath(new URL('../../', import.meta.url)), args: process.argv.slice(2) }); } catch (e) { if (!(e instanceof Stop)) throw e; console.error(`\n${e.message}`); process.exitCode = 1; }
}
