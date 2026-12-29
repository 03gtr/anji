import { describe, it, expect } from 'vitest';
import { QUESTS, TYPES } from '../../src/game/winter/play/quests-data.js';
import { cleanQuests, far, stateOf } from '../../src/game/winter/play/quests.js';
import { SITES } from '../../src/game/winter/world/places.js';
import { FEATS, UNLOCKS } from '../../src/game/winter/play/grow.js';
import { PRANKS } from '../../src/game/winter/play/pranks.js';
import { toHer } from '../../src/game/winter/play/speech.js';

const STATS = new Set([...FEATS.map((f) => f.stat), 'photos']), KINDS = ['go', 'stay', 'talk', 'find', 'stat', 'ask', 'order', 'run', 'real'];
const spots = (s) => [s.at, ...(s.spots ?? []), ...(s.gates ?? [])].filter((x) => x && x !== 'trainer');
describe('the tasks', () => {
  it('each has a name, a story, a known kind, a reward and steps that can be played', () => {
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length); expect(new Set(QUESTS.map((q) => q.type)).size).toBeGreaterThanOrEqual(9);
    for (const q of QUESTS) {
      expect(q.id).toMatch(/^[a-z][a-z0-9-]{1,19}$/); expect(TYPES[q.type], q.id).toBeTruthy(); expect(q.title && q.text, q.id).toBeTruthy(); expect(SITES[q.site], q.id).toBeTruthy(); expect(q.xp).toBeGreaterThan(0); if (q.after) expect(QUESTS.some((x) => x.id === q.after)).toBe(true);
      for (const s of q.steps) { expect(KINDS, q.id).toContain(s.do); expect(s.text, q.id).toBeTruthy(); for (const [site] of spots(s)) expect(SITES[site], `${q.id}: ${site}`).toBeTruthy(); if (s.do === 'stat') expect(s.best || STATS.has(s.stat), `${q.id}: ${s.stat}`).toBeTruthy(); if (s.do === 'ask' && !s.any) expect(s.options[s.right]).toBeTruthy(); if (s.do === 'order') expect([...s.right].sort()).toEqual(s.options.map((_, i) => i)); if (s.found) expect(s.found).toHaveLength(s.spots.length); }
    }
  });
  it('the board of the lanterns has one answer only, and it is the right one', () => {
    const fits = ([a, b, c]) => a !== 0 && c !== 2 && [a, b, c].indexOf(1) < [a, b, c].indexOf(2), all = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    expect(all.filter(fits)).toEqual([QUESTS.find((q) => q.id === 'lamps').steps[0].right]);
  });
  it('each of the two has their own, and one that is only for one is not shown to the other', () => {
    const c = cleanQuests({ ryan: { on: 'gloves', all: { gloves: { s: 1, got: [0, 2] } } } }); expect(c.anji).toEqual({ on: '', all: {} }); expect(stateOf(QUESTS.find((q) => q.id === 'gloves'), c.ryan, 'ryan')).toBe('open'); expect(stateOf(QUESTS.find((q) => q.id === 'gloves'), c.anji, 'anji')).toBe('ready');
    expect(stateOf(QUESTS.find((q) => q.id === 'note-r'), c.anji, 'anji')).toBe('none'); expect(stateOf(QUESTS.find((q) => q.id === 'spar2'), c.anji, 'anji')).toBe('shut'); expect(stateOf(QUESTS.find((q) => q.id === 'star'), c.anji, 'anji')).toBe('hidden'); expect(far(QUESTS.find((q) => q.id === 'gloves'), c.ryan)).toEqual([1, 3]);
  });
  it('mends a broken save and keeps what a newer game wrote', () => {
    expect(cleanQuests('x')).toEqual({ ryan: { on: '', all: {} }, anji: { on: '', all: {} } });
    const c = cleanQuests({ ryan: { on: 'legs', all: { legs: { s: 99, n: -4, got: ['a', 1], done: 'yes' }, 'BAD ID': {}, future: { s: 3, done: true } } } }).ryan; expect(c.all.legs).toEqual({ s: 3, n: 0, got: [1], done: false }); expect(c.all.future).toEqual({ s: 3, n: 0, got: [], done: true }); expect(Object.keys(c.all)).toEqual(['legs', 'future']); expect(cleanQuests({ ryan: { on: 'future', all: { future: { done: true } } } }).ryan.on).toBe('');
  });
  it('speaks to her as to her, and to him as to him', () => {
    // every word of the new texts that is said to the player; what the two say to each other is not among them
    const all = [...QUESTS.flatMap((q) => [q, ...q.steps].flatMap((x) => [x.text, x.hint, x.label, x.wrong, x.title, x.note].map((t) => [q.id, q.only, t]))), ...FEATS.flatMap((f) => [[f.id, null, f.name], [f.id, null, f.text]]), ...UNLOCKS.map((u) => [u.id, null, u.name]), ...Object.entries(PRANKS).map(([k, p]) => [k, null, p.text])].filter(([, , t]) => t);
    const word = (list) => new RegExp(`(^|[^\\p{L}\\p{M}])[وف]?(${list})(?=[^\\p{L}\\p{M}]|$)`, 'u');
    const him = word('إنت|اقفز|اركض|امشِ|اربح|راوغ|صد|خلّص|وصّل|اصبر|اضرب|اتبع|اقرا|شغّل|شغّلها|باوع|دوّر|رجّع|رجّعها|لبّسه|احفر|تقرّب|تخطّى|ابتعد|توگع|ما تگدر|اختار|اكتب|ارسل|سلّم|اوگف|بيك|گدامك|رجليك|تعرفك|صاحبك|كيفك|بوگتك|شفت'), hers = word('إنتِ|اقفزي|اركضي|امشي|اربحي|راوغي|صدّي|خلّصي|وصّلي|اصبري|اضربي|رجّعيها|لبّسيه|احفري|تقرّبي|ابتعدي|توگعين|تگدرين|ارسلي|بيچ|گدامچ|رجليچ|تعرفچ|صاحبچ|كيفچ|بوگتچ');
    const wrong = []; for (const [id, only, t] of all) { const [m, f] = Array.isArray(t) ? t : [t, toHer(t)]; if (only !== 'ryan' && him.test(f)) wrong.push([id, f]); if (only !== 'anji' && hers.test(m)) wrong.push([id, m]); }
    expect(wrong).toEqual([]);
  });
});
