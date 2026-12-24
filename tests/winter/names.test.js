// @vitest-environment node
/** Every part of the winter hangs its functions on one object `g`: a later part must not quietly take a name an earlier one uses. */
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

const ROOT = 'src/game/winter';
const files = readdirSync(ROOT, { recursive: true }).map((f) => `${ROOT}/${String(f).replaceAll('\\', '/')}`).filter((f) => f.endsWith('.js') && !f.includes('/assets/'));
/** Functions given to `g` in a file: g.name = (…) =>, g.name = async …, g.name = function */
const given = (f) => new Set([...readFileSync(f, 'utf8').matchAll(/\bg\.([a-zA-Z]\w*) = (?:async )?(?:\([^)]*\)|\w+|\(\{[^}]*\}[^)]*\)) =>/g)].map((m) => m[1]));

it('the phone’s own helpers take no name the engine or the story already has', () => {
  const mine = files.filter((f) => /\/ui\/(apps|device)\.js$/.test(f)); expect(mine).toHaveLength(2);
  const others = new Map(); for (const f of files.filter((x) => !mine.includes(x))) for (const n of given(f)) others.set(n, f);
  expect(others.has('face')).toBe(true); // the one that was once taken: turning somebody to face a place
  // `dispose` is a chain on purpose: each part keeps the one before it and calls it
  for (const f of mine) for (const n of given(f)) if (n !== 'dispose') expect([n, others.get(n)]).toEqual([n, undefined]);
});
