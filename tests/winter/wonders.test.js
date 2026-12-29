import { describe, it, expect } from 'vitest';
import { PERCH, idleOf } from '../../src/game/winter/play/wonders.js';
import { DOGS, RECALLS, answerOf } from '../../src/game/winter/play/wits.js';
import { QUESTS } from '../../src/game/winter/play/quests-data.js';
import { SITES } from '../../src/game/winter/world/places.js';
import { POSES } from '../../src/game/winter/actors/poses.js';

describe('the living village', () => {
  it('never lets anybody do the same thing twice in a row, and only what a body can do', () => {
    for (const who of ['ryan', 'anji']) for (const cover of [0, 1]) for (const night of [0, 1]) { let last = ''; for (let i = 0; i < 40; i++) { const x = idleOf({ who, cover, night, last, r: (i * 0.37) % 1 }); expect(POSES.gestures[x], x).toBeTruthy(); expect(x).not.toBe(last); last = x; } }
  });
  it('shivers only in the snow', () => { for (let r = 0; r < 1; r += 0.05) expect(idleOf({ cover: 0, r })).not.toBe('shiver'); });
  it('has its crows at places that are there', () => { for (const [s] of PERCH) expect(SITES[s], s).toBeTruthy(); });
  it('has dogs that answer near things only, each in its own way, and not every moment', () => {
    for (const k of Object.keys(DOGS.snooki)) { expect(answerOf('snooki', k, { d: 3 }), k).toBeTruthy(); expect(answerOf('snooki', k, { d: 40 })).toBe(null); expect(answerOf('husky', k, { d: 3, since: 1 })).toBe(null); expect(DOGS.husky[k]).not.toEqual(DOGS.snooki[k]); }
    expect(answerOf('snooki', 'constructor')).toBe(null);
  });
  it('remembers only what can have happened, and says it in both voices', () => { const ids = new Set([...QUESTS.map((q) => q.id), 'prank', 'won', 'lost']); for (const [k, l] of Object.entries(RECALLS)) { expect(ids.has(k), k).toBe(true); expect(l).toHaveLength(2); expect(l[0]).not.toBe(l[1]); } });
});
