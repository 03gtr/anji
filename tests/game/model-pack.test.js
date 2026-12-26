// @vitest-environment node
/** The baked models travel smaller and arrive the same: every byte of every one, by the browser's inflater and by ours. */
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { modelPlugin, packModel } from '../../build/model-pack.js';
import { openModel } from '../../src/game/winter/engine/model-open.js';

const DIR = new URL('../../src/game/winter/assets/', import.meta.url), files = readdirSync(DIR).filter((f) => f !== 'map.js');
// as the file says it: an import here would already come through the build's own packing
const baked = Object.fromEntries(files.map((f) => { const t = readFileSync(new URL(f, DIR), 'utf8'); return [f, JSON.parse(t.slice(t.indexOf('export default ') + 15, t.lastIndexOf('}') + 1))]; }));
const same = async (m) => { const p = packModel(m), o = await openModel(p), was = Buffer.from(m.data, 'base64'); expect(o.meta).toBe(m.meta); expect(Buffer.compare(Buffer.from(o.data), was)).toBe(0); return p.z.length / m.data.length; };
afterEach(() => vi.unstubAllGlobals());

describe('packed models', () => {
  it('there are eleven, and the map is not one of them', () => { expect(files).toHaveLength(11); });
  it('each opens to the very bytes that were baked, and is well smaller on the way', async () => { for (const f of files) expect(await same(baked[f]), f).toBeLessThan(0.72); }, 60000);
  it('and does so with our own inflater, where the browser has none or not this kind', async () => {
    vi.stubGlobal('DecompressionStream', undefined); for (const f of files) await same(baked[f]);
    vi.stubGlobal('DecompressionStream', class { constructor() { throw new TypeError('unsupported'); } }); await same(baked['dog.js']);
  }, 60000);
  it('one that was never packed (development, tools) is taken as it is', async () => { expect((await openModel(baked['dog.js'])) === baked['dog.js']).toBe(true); });
  it('the build packs the models and nothing else', () => {
    const p = modelPlugin(), at = (n) => new URL(n, DIR).pathname, out = p.transform(readFileSync(new URL('dog.js', DIR), 'utf8'), at('dog.js')); expect(out.code).toContain('"z":'); expect(out.code.length).toBeLessThan(200000);
    expect(p.transform('export default {}', at('map.js'))).toBe(null); expect(p.transform('export default {}', '/src/game/winter/world/plan.js')).toBe(null); expect(() => p.transform('const x = 1', at('dog.js'))).toThrow(/baked model/);
  });
});
