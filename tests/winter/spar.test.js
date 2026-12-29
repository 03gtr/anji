/** The rules of sparring (play/spar.js): what beats what, what it costs, and that nobody can be kept down. */
import { describe, expect, it } from 'vitest';
import { CHAIN, LESSONS, MOVES, OPENING, PARTNERS, PERFECT, POISE, SPARK, WRIGGLE, able, answered, begin, createFighter, createMind, holdOf, reaches, take, think, thrown, tick, wriggle } from '../../src/game/winter/play/spar.js';

const DT = 1 / 60;
const pass = (f, s, block = false) => { const on = []; for (let t = 0; t < s; t += DT) on.push(...tick(f, DT, block)); return on; };
const seeded = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };

describe('one fighter', () => {
  it('three quick blows are a chain, a late one begins again, and each lands once', () => {
    const f = createFighter(), got = [];
    for (let i = 0; i < 3; i++) { got.push(begin(f, 'jab')); expect(begin(f, 'jab')).toBe(''); expect(pass(f, MOVES[got.at(-1)].time + 0.03).filter((e) => e.k === 'strike')).toHaveLength(1); }
    expect(got).toEqual(['jab', 'cross', 'flourish']); expect(begin(f, 'jab')).toBe('jab'); pass(f, MOVES.jab.time + CHAIN + 0.05); expect(begin(f, 'jab')).toBe('jab');
  });
  it('breath runs out, says so, and comes back', () => {
    const f = createFighter(); let n = 0; while (n < 30) { if (!begin(f, 'heavy')) { if (f.no === 'wind') break; pass(f, 0.1); } else n++; }
    expect(n).toBeGreaterThan(2); expect(n).toBeLessThan(9); pass(f, 3); expect(begin(f, 'heavy')).toBe('heavy');
  });
  it('the special wants a full spark, and spends it', () => { const f = createFighter(); expect(begin(f, 'special')).toBe(''); expect(f.no).toBe('spark'); f.spark = SPARK; expect(begin(f, 'special')).toBe('special'); expect(f.spark).toBe(0); });
  it('nothing can be asked for that does not exist', () => { for (const k of ['', 'nope', 'constructor', '__proto__']) expect(begin(createFighter(), k)).toBe(''); });
});

describe('what beats what', () => {
  it('a guard stops blows from the front, not from behind, and a grip goes through it', () => {
    const f = createFighter(); pass(f, 0.5, true); expect(f.guard).toBe(true); expect(take(f, 'jab').k).toBe('blocked'); expect(f.poise).toBe(POISE);
    expect(take(f, 'jab', { front: false }).k).toBe('hit'); const h = createFighter(); pass(h, 0.5, true); expect(take(h, 'grab').k).toBe('held'); const s = createFighter(); pass(s, 0.5, true); expect(take(s, 'special').k).toBe('hit');
  });
  it('a guard raised in the last moment opens the other one, who is then shaken more', () => {
    const a = createFighter(), b = createFighter(); tick(b, DT, true); expect(b.guardT).toBeLessThan(PERFECT); const r = take(b, 'heavy'); expect(r.k).toBe('perfect'); answered(a, r); expect(a.open).toBe(OPENING); expect(able(a)).toBe(false);
    const open = take(a, 'jab').poise; expect(open).toBeGreaterThan(MOVES.jab.poise * 1.5);
  });
  it('a dodge is safe in its middle and not at its end', () => {
    const f = createFighter(); begin(f, 'dodge'); pass(f, 0.1); expect(take(f, 'heavy').k).toBe('dodged'); pass(f, 0.28); expect(take(f, 'heavy').k).toBe('hit');
  });
  it('a grip can be shaken off in time; if not, it is a throw', () => {
    const f = createFighter(); take(f, 'grab'); expect(begin(f, 'jab')).toBe(''); expect(wriggle(f)).toBe(true); expect(f.poise).toBe(POISE); expect(wriggle(f)).toBe(false);
    pass(f, 1); take(f, 'grab'); expect(pass(f, WRIGGLE + 0.05).map((e) => e.k)).toEqual(['thrown']); expect(thrown(f, 'swing').poise).toBe(20); expect(f.poise).toBe(80);
  });
  it('whoever is down is left alone, gets up by themselves, and has a moment', () => {
    const f = createFighter(); f.poise = 5; expect(take(f, 'heavy')).toMatchObject({ k: 'hit', down: true }); expect(take(f, 'heavy').k).toBe('none'); expect(take(f, 'grab').k).toBe('none');
    expect(pass(f, 1.6).map((e) => e.k)).toEqual(['up']); expect(f.poise).toBeGreaterThanOrEqual(60); expect(take(f, 'heavy').k).toBe('none'); pass(f, 0.9); expect(take(f, 'heavy').k).toBe('hit');
  });
  it('reach is distance and direction, and the stick chooses the hold', () => {
    expect(reaches('jab', 1, 0)).toBe(true); expect(reaches('jab', 1.6, 0)).toBe(false); expect(reaches('jab', 1, 2)).toBe(false); expect(reaches('special', 1.6, 3)).toBe(true); expect(reaches('dodge', 0, 0)).toBe(false);
    expect([holdOf(0, 1), holdOf(1, 0), holdOf(0, 0), holdOf(0, -1)]).toEqual(['shove', 'swing', 'trip', 'trip']);
  });
});

describe('the one who practises with you', () => {
  /** Two minds against each other for a while; how often each went down. */
  function bout(la, lb, seed, secs = 90) {
    const rnd = seeded(seed), A = createFighter('a'), B = createFighter('b'), ma = createMind(la, rnd), mb = createMind(lb, rnd); let d = 2, waited = true;
    for (let t = 0; t < secs; t += DT) for (const [f, foe, m, k] of [[A, B, ma, PARTNERS[la].strong], [B, A, mb, PARTNERS[lb].strong]]) {
      const w = think(m, f, foe, { d }, DT); if (w.move === 'wriggle') wriggle(f); else if (w.move) { if (foe.state === 'down') waited = false; begin(f, w.move); } d = Math.max(0.5, Math.min(4, d - w.go * 1.4 * DT));
      for (const e of tick(f, DT, w.block)) { if (e.k === 'thrown') { answered(foe, thrown(f, 'trip')); } if (e.k === 'strike' && reaches(e.move, d, 0)) answered(f, take(foe, e.move, { strong: k })); }
    }
    return { a: A.downs, b: B.downs, waited, A };
  }
  it('is beaten more easily when it is gentle, and never strikes somebody who is down', () => {
    let easy = 0, hard = 0; for (let s = 1; s < 9; s++) { const e = bout('normal', 'easy', s * 97), h = bout('normal', 'hard', s * 97); easy += e.b - e.a; hard += h.b - h.a; expect(e.waited && h.waited).toBe(true); }
    expect(easy).toBeGreaterThan(hard + 4); expect(easy).toBeGreaterThan(0);
  });
  it('every lesson can be passed with what the game tells it', () => {
    const E = [{ k: 'landed', move: 'flourish' }, { k: 'landed', move: 'heavy' }, { k: 'taken', r: 'dodged' }, { k: 'taken', r: 'perfect' }, { k: 'landed', move: 'grab' }, { k: 'landed', move: 'special' }];
    expect(LESSONS.map((l, i) => l.see(E[i]))).toEqual(E.map(() => true)); expect(LESSONS.every((l) => l.say.length === 2 && l.n > 0)).toBe(true); for (const [i, l] of LESSONS.entries()) expect(E.filter((e, j) => j !== i && l.see(e))).toEqual([]);
  });
});
