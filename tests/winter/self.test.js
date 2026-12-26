import { describe, it, expect } from 'vitest';
import { ELSEWHERE, LEAD } from '../../src/game/winter/play/self.js';
import { SCENES } from '../../src/game/winter/story/index.js';
import { createWinterSettings, W_HERE, W_SETTINGS } from '../../src/game/winter/play/save.js';
import { KEPT } from '../../src/game/winter/duo/vault.js';
import { toHer, toHim } from '../../src/game/winter/play/speech.js';

const box = (o = {}) => { const m = new Map(Object.entries(o)); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

describe('whose device this is', () => {
  it('every scene has a written lead, and nobody is elsewhere in a scene of their own', () => {
    expect(Object.keys(LEAD).sort()).toEqual(SCENES.map((s) => s.id).sort());
    for (const [id, l] of Object.entries(ELSEWHERE)) for (const s of l) expect(LEAD[s], `${id} ${s}`).not.toBe(id);
  });
  it('is kept, with what the browser was asked, apart from the settings that travel with a copy', () => {
    const s = box(), a = createWinterSettings({ storage: s }); expect([a.get().self, a.get().asked]).toEqual(['', false]);
    a.set({ self: 'anji', asked: true, push: true, geo: 'on', music: 0.3 });
    expect(JSON.parse(s.getItem(W_HERE))).toEqual({ self: 'anji', asked: true, push: true, geo: 'on' }); expect(s.getItem(W_SETTINGS)).not.toMatch(/self|asked|push|geo/); expect(KEPT).not.toContain(W_HERE);
    expect(createWinterSettings({ storage: s }).get()).toMatchObject({ self: 'anji', asked: true, push: true, geo: 'on', music: 0.3 });
  });
  it('a copy from another device names nobody here, and older settings are read as they were', () => {
    const s = box({ [W_SETTINGS]: JSON.stringify({ quality: 'low', music: 0.2, self: 'ryan', asked: true, push: true }) }), v = createWinterSettings({ storage: s }).get();
    expect(v).toMatchObject({ quality: 'low', music: 0.2, self: '', asked: false, push: false });
  });
  it('takes nothing else for a name', () => { for (const self of ['jojo', 7, null]) expect(createWinterSettings({ storage: box({ [W_HERE]: JSON.stringify({ self, geo: 'where' }) }) }).get()).toMatchObject({ self: '', geo: '' }); });
  it('speaks to each of them as they are spoken to', () => {
    expect(toHer('اصعد شگد ما تگدر')).toBe('اصعدي شگد ما تگدرين'); expect(toHer('اركب زفيرو وارجع ليورا، على كيفك')).toBe('اركبي زفيرو وارجعي ليورا، على كيفچ');
    expect(toHim('امشي على كيفچ. لمن توصلين يمها يطلعلچ «انزلي يمها».')).toBe('امشِ على كيفك. لمن توصل يمها يطلعلك «انزل يمها».');
  });
});
