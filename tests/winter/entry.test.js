/** Where the first button leads: always the winter, by its own save, read and never written; the older stories wait in their page. */
import { afterEach, describe, expect, it } from 'vitest';
import { WINTER_DEVICE, WINTER_KEY, WINTER_SCENES, winterGlance } from '../../src/game/core/winter-glance.js';
import { SCENES } from '../../src/game/winter/story/index.js';
import { shelves } from '../../src/game/ui/archive.js';
import { createGame } from '../../src/game/core/game.js';
import { defaultState } from '../../src/game/core/save.js';
import { createGameApp } from '../../src/game/app.js';
import { memoryStorage } from '../helpers.js';

const kept = (w, self = 'ryan') => { const s = memoryStorage(); s.setItem(WINTER_KEY, typeof w === 'string' ? w : JSON.stringify({ v: 1, rev: 1, w })); if (self) s.setItem(WINTER_DEVICE, JSON.stringify({ self })); return s; };
const ALL = SCENES.map((s) => s.id);

describe('what the first screen says of the winter', () => {
  it('its list is the story’s own, in its order', () => { expect(WINTER_SCENES).toEqual(SCENES.map((s) => [s.id, s.title, !s.manual])); });
  it('never opened: the first scene; half played: that one; between chapters: the next one', () => {
    expect(winterGlance(kept({}))).toEqual({ started: false, self: 'ryan', next: 'قبل الفجر' }); expect(winterGlance(kept({ done: [], scene: 'dawn' }))).toEqual({ started: true, self: 'ryan', next: 'قبل الفجر' });
    expect(winterGlance(kept({ done: ['dawn', 'back'], scene: null })).next).toBe('ثلاثة فوانيس'); expect(winterGlance(kept({ done: ALL.slice(0, 5), scene: 'feast' })).next).toBe('البيت يضوي');
    expect(winterGlance(kept({ done: ALL.slice(0, 5), scene: 'back' })).next).toBe('انطفت القرية'); // told to its end: not half played, whatever is written beside it
  });
  it('each reads the title of their own side; a device nobody was named on is told no one’s', () => {
    const at = (id, self) => winterGlance(kept({ done: ALL.slice(0, ALL.indexOf(id)), scene: null }, self)).next;
    expect([at('dawn', 'anji'), at('dawn', 'ryan'), at('dawn', '')]).toEqual(['ضو الحديقة', 'قبل الفجر', null]); expect([at('weight', 'anji'), at('weight', 'ryan'), at('weight', '')]).toEqual(['ثقل الكلام', 'ثقل الكلام', 'ثقل الكلام']); expect(winterGlance(memoryStorage())).toEqual({ started: false, self: null, next: null });
  });
  it('a chapter that waits for her to begin it is not promised, unless it is half played; told to the end, nothing is', () => {
    const before = ALL.slice(0, ALL.indexOf('newyear')); expect(winterGlance(kept({ done: before, scene: null }))).toEqual({ started: true, self: 'ryan', next: null }); expect(winterGlance(kept({ done: before, scene: 'newyear' })).next).toBe('آخر ليلة بالسنة'); expect(winterGlance(kept({ done: ALL, scene: null }))).toEqual({ started: true, self: 'ryan', next: null });
  });
  it('a damaged save, one from later, or none at all breaks nothing, and nothing is ever written', () => {
    for (const bad of ['{"v":1,"w":{"do', 'null', '7', JSON.stringify({ v: 99, w: { done: 'x', scene: 5 } })]) { const s = kept(bad); expect(winterGlance(s).next).toBeTruthy(); expect(s.getItem(WINTER_KEY)).toBe(bad); } expect(winterGlance({ getItem() { throw new Error('denied'); } }).started).toBe(false);
  });
});

describe('the older stories’ page', () => {
  const game = (flags) => { const g = createGame({ saveManager: null, initial: { ...defaultState() } }); g.setFlags(flags); return g; };
  it('four stories in the order they were told; what is not open yet says when it opens', () => {
    const s = shelves(game([])); expect(s.map((x) => x.id)).toEqual(['garden', 'deep', 's2', 's3']); expect(s.map((x) => x.open)).toEqual([false, false, false, false].map((v, i) => (i ? v : s[0].open))); for (const x of s.slice(1)) expect(x.locked).toBeTruthy(); for (const x of s) expect(x.all).toBeGreaterThan(0);
  });
  it('begun: the first is open and counts its chapters; nothing is counted that was not done', () => { const [a] = shelves(game(['intro-done', 'map-open'])); expect(a.open).toBe(true); expect(a.done).toBeLessThan(a.all); });
});

describe('in the app', () => {
  let app, root; afterEach(() => { app?.destroy(); root?.remove(); });
  const front = async (storage) => { root = document.createElement('div'); document.body.append(root); app = createGameApp(root, { storage, reducedMotion: true }); await app.toTitle(); return (s) => root.querySelector(s); };
  it('the first button is the winter whether or not older stories were played, and says which chapter', async () => {
    const s = kept({ done: ['dawn', 'back'], scene: null }); s.setItem('snooki-game:save', JSON.stringify({ ...defaultState(), flags: { 'intro-done': true, 'map-open': true } })); const $ = await front(s);
    expect($('.title-actions .btn').dataset.act).toBe('play'); expect($('[data-act="play"]').textContent).toBe('كمّل المغامرة'); expect($('.title-objective').textContent).toContain('ثلاثة فوانيس'); expect($('.title-screen [data-act="continue"]')).toBe(null); expect($('.title-screen [data-act="new"]')).toBe(null);
  });
  it('on a device nobody is named on it calls nobody by a gender, and names no chapter that the two know by two names', async () => { const $ = await front(kept({ done: ['dawn', 'back', 'lanterns'], scene: null }, '')); expect($('[data-act="play"]').textContent).toBe('تكملة المغامرة'); expect($('.title-screen').textContent).not.toMatch(/وين نعلّگهم|الصندوق/); });
  it('a chapter that is told to its end is not «half way», whatever the save says beside it', async () => { const $ = await front(kept({ done: ['dawn', 'back'], scene: 'back' }, 'anji')); expect($('.title-objective').textContent).toContain('ثلاثة فوانيس'); });
  it('speaks to her as her, and shows her own chapter', async () => { const $ = await front(kept({ done: [], scene: 'dawn' }, 'anji')); expect($('[data-act="play"]').textContent).toBe('كمّلي المغامرة'); expect($('.title-objective').textContent).toContain('ضو الحديقة'); });
  it('opening the older stories’ page writes nothing in any save', async () => {
    const s = kept({ done: ['dawn'], scene: null }), was = JSON.stringify({ ...defaultState(), flags: { 'intro-done': true, 'map-open': true } }); s.setItem('snooki-game:save', was); const $ = await front(s); $('[data-act="archive"]').click(); await new Promise((r) => setTimeout(r, 30)); expect($('.archive [data-act="continue"]')).toBeTruthy(); $('.archive [data-close]').click(); await new Promise((r) => setTimeout(r, 30));
    expect(s.getItem('snooki-game:save')).toBe(was); expect(JSON.parse(s.getItem(WINTER_KEY)).w.done).toEqual(['dawn']);
  });
});
