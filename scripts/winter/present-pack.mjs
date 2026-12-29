/**
 * Lays what waits for her where the dev server and scripts/pair/present-put.mjs look for it (private/present/, never
 * committed): the owner's two files, unchanged, and their list with his words (words.json).
 *   node scripts/winter/present-pack.mjs <page.html> <film.mp4> <words.json> [folder]
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { PIECE } from '../../server/pair/present.mjs';

const [page, film, words, out = 'private/present'] = process.argv.slice(2);
if (!page || !film || !words) { console.error('present-pack: <page.html> <film.mp4> <words.json> [folder]'); process.exit(1); }
mkdirSync(out, { recursive: true });
const lay = (from, name) => {
  const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex'), was = sha(from), to = join(out, name);
  if (resolve(from) !== resolve(to)) copyFileSync(from, to);
  if (sha(to) !== was) throw new Error(`${name}: the copy is not the original`);
  return { size: readFileSync(to).length, piece: PIECE, sha: was };
};
const list = { scene: lay(page, 'scene.html'), film: lay(film, 'film.mp4'), words: JSON.parse(readFileSync(words, 'utf8')) };
writeFileSync(join(out, 'present.json'), `${JSON.stringify(list, null, 2)}\n`);
console.log(JSON.stringify({ scene: list.scene, film: list.film }));
