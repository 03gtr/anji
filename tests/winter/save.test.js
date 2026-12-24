import { describe, it, expect } from 'vitest';
import { clean, createProgress, createWinterSettings, DEFAULTS, fresh, W_KEY, W_MIGRATIONS, W_SETTINGS } from '../../src/game/winter/play/save.js';

const mem = (init = {}) => { const m = new Map(Object.entries(init)); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) }; };
const open = (storage, now = () => 5) => createProgress({ storage, owner: 1, now });

describe('the winter save', () => {
  it('comes back exactly as it was left', () => {
    const s = mem(), a = open(s);
    expect(a.started).toBe(false);
    Object.assign(a.w, { done: ['dawn', 'back'], who: 'anji', hour: 19.25, free: true, at: { ryan: [1, 2, 3] }, home: { tree: 'classic' }, notes: ['ملاحظة'], best: { coffee: 88 } });
    expect(a.save().ok).toBe(true);
    const b = open(s);
    expect(b.started).toBe(true);
    expect(b.w).toEqual(a.w);
  });
  it('never writes to any other key of the game', () => {
    const before = { 'snooki-game:save': '{"v":3}', 'snooki-game:s2': '{"v":1}', 'snooki-game:s3': '{"v":1}', other: 'x' };
    const s = mem(before), a = open(s);
    a.save(); a.w.done.push('dawn'); a.save(); a.restart(); a.save();
    for (const [k, v] of Object.entries(before)) expect(s.getItem(k)).toBe(v);
    expect([...s.m.keys()].filter((k) => !(k in before)).every((k) => k.startsWith(W_KEY))).toBe(true);
  });
  it('recovers from a broken file, and keeps the broken one', () => {
    const s = mem(), a = open(s);
    a.w.done = ['dawn']; a.save(); a.w.done = ['dawn', 'back']; a.save(); a.save();
    s.setItem(W_KEY, '{"v":1,"w":{"done":["da');
    const b = open(s);
    expect(b.status).toBe('recovered');
    expect(b.w.done).toContain('dawn');
    expect(s.getItem(`${W_KEY}:broken`)).toContain('"da');
    expect(b.save().ok).toBe(true);
    expect(open(s).w.done).toContain('dawn');
  });
  it('starts clean, without throwing, when nothing can be read', () => {
    const s = mem({ [W_KEY]: 'not json', [`${W_KEY}:backup`]: '[1,2' });
    const a = open(s);
    expect(a.w).toEqual(fresh());
    expect(a.save().ok).toBe(true);
  });
  it('reads a newer build’s progress but never writes over it', () => {
    const s = mem(), a = open(s);
    a.save();
    const doc = JSON.parse(s.getItem(W_KEY)); doc.w.v = 99; doc.w.done = ['later']; s.setItem(W_KEY, JSON.stringify(doc));
    const text = s.getItem(W_KEY), b = open(s);
    expect(b.status).toBe('future');
    expect(b.problem).toBe('future');
    b.w.done = [];
    expect(b.save()).toEqual({ ok: false, error: 'readonly' });
    expect(s.getItem(W_KEY)).toBe(text);
  });
  it('carries an old version forward step by step', () => {
    const s = mem(), a = open(s);
    a.save();
    const doc = JSON.parse(s.getItem(W_KEY)); doc.w = { v: 0, finished: ['dawn'] }; s.setItem(W_KEY, JSON.stringify(doc));
    W_MIGRATIONS[0] = (w) => ({ ...w, done: w.finished });
    try { const b = open(s); expect(b.w.done).toEqual(['dawn']); expect(b.w.v).toBe(1); } finally { delete W_MIGRATIONS[0]; }
  });
  it('throws out nonsense and keeps what it does not know', () => {
    const w = clean({ done: ['dawn', 5, 'dawn'], hour: 'noon', who: 'jojo', at: { ryan: [1, 2], anji: [NaN, 0, 0], snooki: [5, 6, 0.1], husky: [1e9, 0, 0] }, colour: { zefiro: 'url(x)' }, notes: ['a'.repeat(900), 7], km: { zefiro: -4 }, home: { tree: { x: 1 }, door: 'pine' }, someday: { kept: true } });
    expect(w.done).toEqual(['dawn']);
    expect(w.hour).toBe(8.5); expect(w.who).toBe('ryan');
    expect(w.at).toEqual({ snooki: [5, 6, 0.1] });
    expect(w.colour.zefiro).toBe('#1f4fd1');
    expect(w.notes).toHaveLength(1); expect(w.notes[0]).toHaveLength(400);
    expect(w.km.zefiro).toBe(0); expect(w.home).toEqual({ door: 'pine' });
    expect(w.someday).toEqual({ kept: true });
    for (const bad of [null, 5, 'x', []]) expect(clean(bad)).toEqual(fresh());
  });
  it('«من البداية» leaves the old progress in the backup', () => {
    const s = mem(), a = open(s);
    a.w.done = ['dawn', 'back', 'lanterns']; a.save(); a.restart();
    expect(open(s).w.done).toEqual([]);
    expect(s.getItem(`${W_KEY}:backup`)).toContain('lanterns');
  });
  it('says so when the device has no room', () => {
    const s = mem(); s.setItem = () => { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; };
    expect(open(s).save()).toEqual({ ok: false, error: 'quota' });
  });
});
describe('the winter settings', () => {
  it('keeps sane values only, and tells who listens', () => {
    const s = mem({ [W_SETTINGS]: '{"master":9,"quality":"ultra","text":0.1,"sound":"no","assist":"hard"}' }), a = createWinterSettings({ storage: s });
    expect(a.get()).toEqual({ ...DEFAULTS, master: 1, text: 0.85, assist: 'hard' });
    let got = null; a.subscribe((v) => (got = v)); a.set({ look: 2 });
    expect(got.look).toBe(2); expect(JSON.parse(s.getItem(W_SETTINGS)).look).toBe(2);
  });
  it('survives a broken file', () => expect(createWinterSettings({ storage: mem({ [W_SETTINGS]: '{{' }) }).get()).toEqual(DEFAULTS));
  it('the garage: the chosen car, its colour, its looks and its road are kept; what the garage does not know is not let in', () => {
    const w = clean({ ride: 'navara', colour: { navara: '#112233', gtr: 'red' }, look: { navara: { rim: 'bronze', seam: 'nope' }, tank: { rim: 'dark' }, gtr: 7 }, cars: { navara: [1, 2, 3], hilux: 'x' }, km: { navara: 12.5, lambo: -4 } });
    expect(w.ride).toBe('navara'); expect(w.colour.navara).toBe('#112233'); expect(w.colour.gtr).toBe(fresh().colour.gtr);
    expect(w.look).toEqual({ navara: { rim: 'bronze', seam: 'gold' } }); expect(w.cars).toEqual({ navara: [1, 2, 3] }); expect(w.km.navara).toBe(12.5); expect(w.km.lambo).toBe(0);
    expect(clean({ ride: 'hers' }).ride).toBe('zefiro'); expect(clean({ colour: { zefiro: '#abcdef', hers: '#b8433f' }, km: { zefiro: 3, hers: 1 } })).toMatchObject({ ride: 'zefiro', colour: { zefiro: '#abcdef' }, km: { zefiro: 3, hers: 1, gtr: 0 } });
  });
});
