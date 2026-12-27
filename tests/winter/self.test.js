import { describe, it, expect, vi } from 'vitest';
import { addPlayer, otherOf } from '../../src/game/winter/play/self.js';
import { addStory, SCENES } from '../../src/game/winter/story/index.js';
import { createWinterSettings, W_HERE, W_SETTINGS } from '../../src/game/winter/play/save.js';
import { KEPT } from '../../src/game/winter/duo/vault.js';
import { toHer, toHim } from '../../src/game/winter/play/speech.js';

const box = (o = {}) => { const m = new Map(Object.entries(o)); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

describe('whose device this is', () => {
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

/** As much of the game as the person of a device is made of. */
function world({ self = null, ask = null, ...o } = {}) {
  const ticks = [], g = { who: 'ryan', w: { who: 'ryan', done: [], scene: null, notes: {} }, actors: { ryan: {}, anji: {} }, each: (f) => ticks.push(f), said: [], ran: [], freed: [], save: vi.fn(), leaveFree: vi.fn(), stopStory: vi.fn(() => { g.running = null; }), safe: (p) => p, hud: { toast: (t) => g.said.push(t) }, menu: { open: vi.fn(() => { g.inMenu = true; }) }, ...o };
  Object.defineProperty(g, 'me', { get: () => g.actors[g.who] }); g.setWho = (id) => { g.who = id; g.w.who = id; }; g.switchTo = vi.fn((id) => g.setWho(id)); g.free = async (x) => { g.freed.push(x.from); };
  g.run = async (fn, id) => { if (g.self) expect(g.who).toBe(g.self); g.ran.push([id, SCENES.find((s) => s.id === id)?.play.ryan === fn ? 'ryan' : 'anji']); return false; };
  g.first = { ask: vi.fn(async () => { if (ask) g.setSelf(ask); }) };
  addPlayer(g); addStory(g); if (self) g.setSelf(self); g.tick = () => ticks.forEach((f) => f(0.02)); return g;
}
describe('the person of a device', () => {
  it('has one pair of hands: whoever is asked for, a named device moves its own person', () => {
    for (const id of ['ryan', 'anji']) { const g = world({ self: id }); g.setWho(otherOf(id)); expect([g.who, g.w.who]).toEqual([id, id]); expect([g.player.id, g.player.other, g.player.known, g.player.may(id), g.player.may(otherOf(id))]).toEqual([id, otherOf(id), true, true, false]); }
  });
  it('is nobody until it is said; a name that is no one’s changes nothing', () => { const g = world(); expect([g.self, g.player.known, g.player.other]).toEqual([null, false, null]); g.setSelf('jojo'); g.setSelf(''); expect(g.self).toBe(null); });
  it('every chapter opens on that person’s own side, whoever was played here before', async () => {
    for (const id of ['ryan', 'anji']) for (const s of SCENES) { const g = world({ self: id }); g.w.who = otherOf(id); await g.story.from(s.id); await g.story.replay(s.id); expect(g.ran, `${id} ${s.id}`).toEqual([[s.id, id], [s.id, id]].map(([a, b]) => [a, s.play.ryan === s.play.anji ? 'ryan' : b])); }
  });
  it('no chapter opens on a device nobody was named on: it asks, and without an answer nothing starts and nothing is written', async () => {
    const g = world(); await g.story.from('dawn'); await g.story.replay('dawn'); expect(g.first.ask).toHaveBeenCalledTimes(2); expect(g.ran).toEqual([]); expect(g.w).toMatchObject({ done: [], scene: null }); expect(g.said[0]).toMatch(/منو يلعب/); expect(g.menu.open).toHaveBeenCalledTimes(1); expect(g.save).not.toHaveBeenCalled();
    const a = world({ ask: 'anji' }); await a.story.from('dawn'); expect(a.ran).toEqual([['dawn', 'anji']]); expect([a.who, a.w.who]).toEqual(['anji', 'anji']); // REGRESSION: her side was told while the hands were still his
  });
  it('a changed person takes over once the page is shut: in the village by the hands, in a chapter from its beginning on the right side', () => {
    const g = world({ self: 'ryan', freeOn: true }); g.paused = true; g.setSelf('anji'); g.tick(); expect(g.who).toBe('ryan'); g.paused = false; g.tick(); expect(g.who).toBe('anji');
    const c = world({ self: 'ryan' }); c.running = 'boot'; c.story.again = vi.fn(); c.setSelf('anji'); c.tick(); expect(c.story.again).toHaveBeenCalledWith('boot');
  });
  it('titles, notes and the way of speaking are that person’s', () => {
    const r = world({ self: 'ryan' }), a = world({ self: 'anji' }); expect([r.story.by('dawn').title, a.story.by('dawn').title]).toEqual(['قبل الفجر', 'ضو الحديقة']); expect(a.story.next().id).toBe('dawn');
    for (const g of [r, a]) for (const c of g.story.chapters) expect(typeof c.note).toBe('string');
  });
});
