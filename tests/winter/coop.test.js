// @vitest-environment node
/**
 * The missions for two, on two devices that share nothing but a line. Each has its own state, its own save and its own view;
 * the line between them loses, doubles, holds back and mixes up what it carries, and breaks. These are two simulated devices
 * in one process: that the pages do the same over a real room is tests/browser/duo-coop.browser.test.js.
 */
import { describe, it, expect } from 'vitest';
import { begin, bestOf, bridgeWays, mirrorWays, ray, cleanState, IDS, dueOf, kindOf, OTHER, PARTS, reduce, rng, viewOf, WHO } from '../../src/game/winter/coop/logic.js';
import { ASLEEP, AWAY, createSync } from '../../src/game/winter/coop/sync.js';
import { cleanCoop, freshCoop, finished, BADGES } from '../../src/game/winter/coop/keep.js';
import { ARCS, HINTS, MISSIONS, SAYS, WORDS } from '../../src/game/winter/coop/words.js';
import { clean, fresh } from '../../src/game/winter/play/save.js';

const CO = IDS.filter((id) => !['coDuel', 'coRelay'].includes(id));
/** Everything there is to press, by chance. */
const ALL = (r) => r.pick([{ do: 'fit', s: r.int(0, 2), c: r.int(0, 2) }, { do: 'lever', k: r.int(0, 5) }, { do: 'reply', m: r.int(0, 5) }, { do: 'turn', d: r.pick([1, -1]) }, { do: 'lift', h: r.int(0, 2) }, { do: 'dig' }, { do: 'lamp', m: r.int(0, 5) }, { do: 'turn', k: r.int(0, 4) }, { do: 'side' }, { do: 'open' }, { do: 'note', f: r.int(0, 4) }, { do: 'pump', n: r.int(1, 3) }, { do: 'vent' }, { do: 'lock' }, { do: 'ring', k: r.int(0, 3), d: 1 }, { do: 'go' }, { do: 'arm' }, { do: 'pull', d: r.pick([1, -1]) }, { do: 'take', i: r.int(0, 15) }, { do: 'lane', l: r.int(0, 2) }, { do: 'wave' }, { do: 'angle', v: r.int(1, 5) }, { do: 'power', v: r.int(1, 5) }, { do: 'load' }, { do: 'fire' }]);
/** Two devices and what lies between them. `loss`, `twice`, `mix`: how bad the line is. */
function pair(id, { saved = {}, seed = 4242, loss = 0, twice = 0, mix = 0, slow = 40, day = 0 } = {}) {
  const r = rng(seed, 5), W = { t: 1e6 + day * 864e5, cut: false, air: [], D: {}, log: { ryan: [], anji: [] }, no: [], said: [] };
  const open = (role, keep) => { W.D[role] = createSync({ id, role, lead: role === 'ryan', seed, saved: keep ?? null, name: `${W.t}`, now: () => W.t, send: (l) => { if (W.cut) return; const m = JSON.stringify(l); for (let k = r() < twice ? 2 : 1; k > 0; k--) if (r() >= loss) W.air.push({ to: OTHER[role], m, at: W.t + slow + r() * mix }); }, on: { change: (fx) => W.log[role].push(fx), no: (why, ev) => W.no.push([role, why, ev?.a]), say: (k) => W.said.push([role, k]) } }); };
  W.open = open; for (const w of WHO) open(w, saved[w]);
  W.run = (ms = 200) => { for (const end = W.t + ms; W.t < end;) { W.t += 20; const now = W.air.filter((x) => x.at <= W.t); W.air = W.air.filter((x) => x.at > W.t); for (const x of now) W.D[x.to]?.hear(JSON.parse(x.m)); for (const w of WHO) if (W.asleep !== w) W.D[w]?.step(!W.cut); } return W; };
  W.until = (f, ms = 60000) => { for (const end = W.t + ms; W.t < end;) { if (f()) return true; W.run(40); } return f(); };
  W.ready = () => { W.until(() => WHO.every((w) => W.D[w].met && W.D[w].open)); for (let k = 0; k < 8 && !(W.D.ryan.s.on && W.D.anji.s.on); k++) { for (const w of WHO) if (!W.D[w].s.up[w]) W.D[w].act(null, 'ready'); W.run(1500); } return W.D.ryan.s.on && W.D.anji.s.on; };
  /** Plays on as well as it can be played, `n` acts or to the end. */
  W.play = (n = 1e9) => { for (let k = 0; k < Math.min(n, 400) && !W.D.ryan.s.done; k++) { const [by, a, at] = bestOf(W.D.ryan.s), was = W.D.ryan.n; if (at) while (W.t < at) W.run(100); W.D[by].act(a); if (!W.until(() => W.D.ryan.n > was && W.D.anji.n === W.D.ryan.n, 20000)) throw new Error(`${id}: ${by} ${JSON.stringify(a)} was not heard`); } return W; };
  W.same = () => expect(W.D.anji.s).toEqual(W.D.ryan.s);
  return W;
}

describe('the missions as puzzles', () => {
  it('there are sixteen in four arcs, each with its words for both, and three hints for each kind of part', () => {
    expect(CO).toHaveLength(16); expect(ARCS.map((a) => a.missions.length)).toEqual([4, 4, 4, 4]); for (const id of CO) expect(PARTS[id].length, `${id}: a chain, not one press`).toBeGreaterThan(1); expect(ARCS.flatMap((a) => a.missions)).toEqual(CO);
    for (const id of IDS) { const M = MISSIONS[id]; expect(id).toMatch(/^[a-zA-Z]{2,20}$/); for (const k of ['title', 'text', 'why', 'end']) expect(M[k], `${id}.${k}`).toBeTruthy(); for (const w of WHO) expect(M.role[w], `${id} ${w}`).toBeTruthy(); }
    for (const id of CO) PARTS[id].forEach((_, part) => { const k = kindOf(id, part), s = { ...begin(id, 9) }; expect(WORDS[k], k).toBeTruthy(); for (const w of WHO) { expect(WORDS[k].goal[w]).toBeTruthy(); for (let l = 0; l < 3; l++) expect(typeof HINTS[k](w, l, null), `${k} ${w} ${l}`).toBe('string'); } void s; });
    expect(Object.keys(SAYS).length).toBeGreaterThan(5);
  });
  it('from two hundred beginnings every part can be won, never by one of them alone, and the views never hold it all', () => {
    for (const id of CO) for (let seed = 1; seed <= 200; seed++) {
      let s = begin(id, seed * 7919), n = 0, at = 1000; for (const w of WHO) s = reduce(s, { id: `r${w}`, by: w, k: 'ready', at }).s; expect(s.on).toBe(true);
      const did = PARTS[id].map(() => new Set()), seen = PARTS[id].map(() => 0);
      while (!s.done && n < 400) { const [by, a, t] = bestOf(s), r = reduce(s, { id: `e${++n}`, by, k: 'act', a, at: t ?? (at += 700) }); if (t) at = t; expect(r.no, `${id} ${seed} ${JSON.stringify(a)}`).toBeUndefined(); expect(r.fx[0].k).not.toBe('slip'); did[s.part].add(by); seen[s.part]++; s = r.s; }
      expect(s.done, `${id} ${seed}`).toBe(true); expect(s.did.ryan * s.did.anji).toBeGreaterThan(0);
      // in every part both had something to do, except where they take turns by the part or only one speaks and the other acts
      expect(n, `${id}: enough to do`).toBeGreaterThanOrEqual(8);
      PARTS[id].forEach((_, k) => { if (!['manual', 'tones'].includes(kindOf(id, k))) expect(did[k].size, `${id} ${k} ${seed}`).toBe(2); });
    }
  });
  it('one player pressing everything there is, alone, does not finish a single part', () => {
    for (const id of CO) PARTS[id].forEach((_, part) => { if (['manual', 'tones'].includes(kindOf(id, part))) return; for (const who of WHO) { let s = { ...begin(id, 77), up: { ryan: true, anji: true }, on: true, part }; s.p = PARTS[id][part].make({ r: rng(77, part, 0), base: rng(77, 99) }, part); const r = rng(5, part); for (let n = 0; n < 1500; n++) { const x = reduce(s, { id: `a${n}`, by: who, k: 'act', a: ALL(r), at: n * 900 }); if (!x.no) s = x.s; expect(s.part, `${id} ${part} ${who}`).toBe(part); expect(s.done).toBe(false); } } });
  });
  it('where only one of them acts, what is needed stands on the other one’s screen and not on theirs', () => {
    for (let seed = 1; seed < 40; seed++) {
      let s = begin('coPlan', seed); expect(viewOf(s, 'ryan').half).toEqual(s.p.slots.map((x) => x.s)); expect(viewOf(s, 'anji').half).toEqual(s.p.slots.map((x) => x.c));
      s = begin('coLaunch', seed); expect(viewOf(s, 'ryan').rules).toBeUndefined(); expect(viewOf(s, 'anji').panel).toBeUndefined();
      s = begin('coTones', seed); expect(viewOf(s, 'ryan').hear.every((x) => x === null)).toBe(true); expect(viewOf(s, 'anji').hear).toEqual(s.p.pat);
      s = begin('coMirrors', seed); expect(Object.keys(viewOf(s, 'ryan')).sort()).toEqual(['lean', 'spots']); expect(viewOf(s, 'anji').lean).toBeUndefined();
      s = begin('coBaskets', seed); expect(viewOf(s, 'ryan').tell).toEqual(s.p.want.anji); expect(JSON.stringify(viewOf(s, 'ryan'))).not.toContain('want');
      s = begin('coCannon', seed); expect(viewOf(s, 'ryan').T).toBeUndefined(); expect(viewOf(s, 'anji').wind).toBeUndefined();
    }
  });
  it('in Snooky’s valley each is shown what the other one needs, and not what they need themselves', () => {
    for (let seed = 1; seed < 40; seed++) {
      let s = begin('coBridge', seed), r = viewOf(s, 'ryan'), a = viewOf(s, 'anji'); s.p.planks.forEach((v, i) => expect([r.planks[i], a.planks[i]]).toEqual(i % 2 ? [null, v] : [v, null])); s.p.wires.forEach((l, k) => expect([r.wires[k], a.wires[k]]).toEqual(k % 2 ? [l, null] : [null, l]));
      for (const w of bridgeWays(s.p)) for (const k of [0, 1]) expect(w.some((v, i) => i % 2 === k && v > 0), 'never the levers of one alone').toBe(true);
      s = begin('coSignal', seed); r = viewOf(s, 'ryan'); a = viewOf(s, 'anji'); expect(r.codes).toBeTruthy(); expect(r.blink).toBeUndefined(); expect(a.blink).toHaveLength(3); expect(a.codes).toBeUndefined();
      s = begin('coGuide', seed); r = viewOf(s, 'ryan'); a = viewOf(s, 'anji'); expect(r.wall).toEqual(s.p.wall); expect(r.x).toBeUndefined(); expect(a.wall ?? a.bones ?? a.goal).toBeUndefined(); expect([a.x, a.y, a.h]).toEqual([0, 5, 0]);
      s = begin('coSled', seed); expect(viewOf(s, 'ryan').tell).toBe(s.p.need[0][1]); expect(viewOf(s, 'anji').tell).toBe(s.p.need[0][0]); expect(JSON.stringify(viewOf(s, 'ryan'))).not.toContain('need');
    }
  });
  it('a wrong answer, a drift or a branch costs one step at most, and what was found stays found', () => {
    const on = (id, seed) => { let s = begin(id, seed); for (const w of WHO) s = reduce(s, { id: w, by: w, k: 'ready', at: 0 }).s; return s; }, go = (s, n = 1) => { for (let i = 0; i < n; i++) { const [by, a] = bestOf(s); s = reduce(s, { id: `g${s.seen.length}${i}`, by, k: 'act', a, at: 9 }).s; } return s; };
    let s = go(on('coSignal', 3), 2); const [by, a] = bestOf(s), bad = reduce(s, { id: 'b', by, k: 'act', a: { ...a, m: (a.m + 1) % 6 }, at: 9 }); expect(bad.fx[0].k).toBe('slip'); expect(bad.s.p.i).toBe(1); expect(bad.s.part).toBe(0);
    s = go(on('coSled', 3), 2); expect(s.p.i).toBe(1); let q = s; for (const [k, w] of WHO.entries()) q = reduce(q, { id: `w${w}`, by: w, k: 'act', a: { do: 'lift', h: (s.p.need[1][k] + 1) % 3 }, at: 9 }).s; expect(q.p.i).toBe(0); expect(q.p.pick).toEqual({}); expect(q.slips).toBe(1);
    s = on('coGuide', 5); while (!s.p.got.length) s = go(s); const got = s.p.got; const edge = { ...s, p: { ...s.p, x: 0, y: 0, h: 0 } }, hit = reduce(edge, { id: 'h', by: 'ryan', k: 'act', a: { do: 'go' }, at: 9 }); expect(hit.fx[0].k).toBe('slip'); expect(hit.s.p.got).toEqual(got); expect([hit.s.p.x, hit.s.p.y]).toEqual([0, 0]);
  });
  it('the quick count of the mirrors’ ways is the same as drawing each of them', () => {
    for (let seed = 1; seed < 60; seed++) { const p = begin('coMirrors', seed).p, all = []; for (let side = 0; side < 2; side++) for (let n = 0; n < 32; n++) { const q = { ...p, side, lean: [0, 1, 2, 3, 4].map((k) => (n >> k) & 1) }; if (ray(q).crossed.has(q.target)) all.push(q); } expect(mirrorWays(p)).toEqual(all); }
  });
  it('somebody else’s act is not done, a wrong one costs nothing that was won, and a part begins again on asking', () => {
    let s = begin('coBeacon', 5); for (const w of WHO) s = reduce(s, { id: w, by: w, k: 'ready', at: 0 }).s;
    expect(reduce(s, { id: 'x', by: 'anji', k: 'act', a: { do: 'pump', n: 3 }, at: 1 }).no).toBe('role'); expect(reduce(s, { id: 'x', by: 'ryan', k: 'act', a: { do: 'lock' }, at: 1 }).no).toBe('role'); expect(reduce(s, { id: 'x', by: 'room', k: 'ready', at: 1 }).no).toBe('bad'); expect(reduce(s, { id: 'x', by: 'nobody', k: 'act', a: {}, at: 1 }).no).toBe('bad');
    const slip = reduce(s, { id: 'l', by: 'anji', k: 'act', a: { do: 'lock' }, at: 2 }); expect(slip.fx[0].k).toBe('slip'); expect(slip.s.part).toBe(0); expect(slip.s.slips).toBe(1);
    const again = reduce(slip.s, { id: 'g', by: 'anji', k: 'again', at: 3 }).s; expect(again.part).toBe(0); expect(again.p.press).toBe(0); expect(again.on).toBe(true); expect(reduce(again, { id: 'g', by: 'anji', k: 'again', at: 3 }).no).toBe('twice');
  });
});

describe('two devices and a line', () => {
  for (const id of IDS) it(`${id}: played to its end on both, each with its own state`, () => { const W = pair(id); expect(W.ready()).toBe(true); W.play(); W.until(() => W.D.anji.s.done); expect(W.D.ryan.s.done && W.D.anji.s.done).toBe(true); W.same(); expect(W.D.ryan.s).not.toBe(W.D.anji.s); expect(W.log.anji.filter((f) => f.k === 'done')).toHaveLength(1); expect(W.log.ryan.filter((f) => f.k === 'done')).toHaveLength(1); });
  for (const id of CO) it(`${id}: goes wrong, is tried again, breaks off in the middle, comes back, and is finished`, () => {
    const W = pair(id, { seed: 99 }); W.ready();
    // wrong first, where a wrong act can be made: nothing that was won goes, and it can be begun again by either
    W.D.anji.act(null, 'again'); W.run(400); expect(W.D.ryan.s.tries).toBe(1); W.same();
    W.play(2); const was = { part: W.D.ryan.s.part, n: W.D.ryan.n, p: structuredClone(W.D.ryan.s.p) };
    // the line goes: neither can go on, neither pretends, and nothing of it is lost
    W.cut = true; W.air = []; W.run(AWAY + 1500); for (const w of WHO) { expect(W.D[w].open).toBe(false); expect(W.D[w].act({ do: 'go' })).toBe(false); expect(W.D[w].act(bestOf(W.D[w].s)[1])).toBe(false); } expect(W.D.ryan.n).toBe(was.n);
    W.cut = false; expect(W.until(() => WHO.every((w) => W.D[w].met))).toBe(true); W.run(1500); W.same(); expect(W.D.ryan.s.part).toBe(was.part); expect(W.D.ryan.s.p).toEqual(was.p); expect(W.D.ryan.s.on).toBe(false); // both have to say they are back
    expect(W.ready()).toBe(true); W.play(); W.until(() => W.D.anji.s.done); W.same(); expect(W.D.anji.s.done).toBe(true);
  });
  for (const id of CO) it(`${id}: both close the game half way and go on another day from what each had kept, whoever leads`, () => {
    const W = pair(id, { seed: 31 }); W.ready(); W.play(3); if (W.D.ryan.s.done) return; const a = JSON.parse(JSON.stringify(W.D.ryan.keep())), b = JSON.parse(JSON.stringify(W.D.anji.keep()));
    const V = pair(id, { seed: 555, saved: { ryan: a, anji: b } }); expect(V.ready()).toBe(true); expect(V.D.ryan.s.run).toBe(31); expect(V.D.ryan.s.part).toBe(a.s.part); expect(V.D.ryan.s.p).toEqual(a.s.p); V.play(); expect(V.D.ryan.s.done).toBe(true);
    // only the one who does not lead had kept it
    const U = pair(id, { seed: 556, saved: { anji: b } }); expect(U.ready()).toBe(true); expect(U.D.ryan.s.run).toBe(31); expect(U.D.ryan.s.p).toEqual(b.s.p); U.play(); expect(U.D.anji.s.done || U.until(() => U.D.anji.s.done)).toBe(true);
  });
  it('over a line that loses a third, doubles and mixes up the rest, both still end with the same, and nothing counts twice', () => {
    for (const id of CO) for (const seed of [11, 12]) { const W = pair(id, { seed, loss: 0.3, twice: 0.4, mix: 400 }); expect(W.ready(), id).toBe(true); W.play(); expect(W.until(() => W.D.anji.s.done), id).toBe(true); W.same(); expect(W.log.ryan.filter((f) => f.k === 'done')).toHaveLength(1); expect(W.log.anji.filter((f) => f.k === 'done').length + Number(W.D.anji.s.done && W.log.anji.at(-1).k === 'all')).toBeGreaterThan(0); }
  });
  it('a line that breaks at the very last act: the other one is given the end when it is back, and the lead knows that it was not there yet', () => {
    for (const id of ['coLens', 'coCannon', 'coFestival']) {
      const W = pair(id); W.ready(); for (let k = 0; k < 400; k++) { const t = structuredClone(W.D.ryan.s), [by, a, at] = bestOf(t); if (reduce(t, { id: 'x', by, k: 'act', a, at: at ?? W.t }).s.done) break; W.play(1); }
      const [by, a, at] = bestOf(W.D.ryan.s); if (at) while (W.t < at) W.run(100); W.D[by].act(a); if (by === 'anji') W.run(60); W.cut = true; W.air = []; W.run(15000); expect(W.D.ryan.s.done, id).toBe(true); expect(W.D.anji.s.done).toBe(false); expect(W.D.ryan.told).toBe(false);
      const n = W.log.anji.length; W.cut = false; expect(W.until(() => W.D.anji.s.done)).toBe(true); W.run(2500); expect(W.D.ryan.told).toBe(true); expect(W.log.anji.slice(n).some((f) => f.k === 'done' || f.k === 'all')).toBe(true); W.same();
    }
  });
  it('four rounds that were not enough, and then a break: the longer race goes on for both, also from what was kept', () => {
    const W = pair('coRelay'), low = () => { const [by] = bestOf(W.D.ryan.s), n = W.D.ryan.n; W.D[by].act({ do: 'lap', v: 100 }); expect(W.until(() => W.D.ryan.n > n && W.D.anji.n === W.D.ryan.n)).toBe(true); }; W.ready(); for (let i = 0; i < 4; i++) low(); expect(W.D.ryan.s.p.of).toBe(6);
    W.cut = true; W.air = []; W.run(AWAY + 1500); W.cut = false; expect(W.until(() => WHO.every((w) => W.D[w].met), 8000)).toBe(true); W.same(); expect(W.ready()).toBe(true); low();
    const [a, b] = WHO.map((w) => JSON.parse(JSON.stringify(W.D[w].keep()))), V = pair('coRelay', { seed: 7, day: 1, saved: { ryan: a, anji: b } }); expect(V.ready()).toBe(true); expect(V.D.ryan.s.p.lap).toBe(5); V.play(); V.until(() => V.D.anji.s.done); V.same(); expect(V.D.anji.s.done).toBe(true);
    for (const of of [3, 5, 2, 9999, -4]) expect(cleanState({ ...V.D.ryan.s, p: { ...V.D.ryan.s.p, of } })).toBeNull();
  });
  it('what no game could have reached is not taken: rounds tried again half way, a counter past its list, an end in the first part, a number beyond all missions', () => {
    for (const id of ['coDuel', 'coRelay']) { let s = begin(id, 5); for (const w of WHO) s = reduce(s, { id: w, by: w, k: 'ready', at: 0 }).s; expect(reduce(s, { id: 'g', by: 'anji', k: 'again', at: 1 }).no).toBe('bad'); const n = reduce(s, { id: 'g', by: 'anji', k: 'anew', at: 1 }).s; expect(cleanState(JSON.parse(JSON.stringify(n)))?.p).toEqual(n.p); }
    for (const [id, part, k, list] of [['coPlan', 0, 'k', 'slots'], ['coTones', 0, 'at', 'pat'], ['coSignal', 0, 'i', 'msg'], ['coSled', 0, 'i', 'need'], ['coLaunch', 0, 'i', 'panels']]) { const s = JSON.parse(JSON.stringify(begin(id, 9))), n = s.p[list].length; expect(s.part).toBe(part); expect(cleanState({ ...s, p: { ...s.p, [k]: n - 1 } }), id).not.toBeNull(); expect(cleanState({ ...s, p: { ...s.p, [k]: n } }), id).toBeNull(); }
    for (const id of IDS) if (PARTS[id].length > 1) expect(cleanState({ ...JSON.parse(JSON.stringify(begin(id, 9))), done: true }), id).toBeNull();
    const far = JSON.parse(JSON.stringify(begin('coLens', 31))), W = pair('coLens', { seed: 31, saved: { anji: { n: 999999998, s: far } } }); expect(W.ready()).toBe(true); expect(W.D.anji.n).toBeLessThan(1000); W.play(); expect(W.until(() => W.D.anji.s.done)).toBe(true); W.same();
  });
  it('whatever is pressed, right or wrong, the state stays one the other device takes', () => {
    const r = rng(77, 1); for (const id of IDS) for (const seed of [5, 6, 7]) { let s = begin(id, seed), at = 1e12; for (const w of WHO) s = reduce(s, { id: `r${w}`, by: w, k: 'ready', at }).s; for (let n = 0; n < 160 && !s.done; n++) { const good = bestOf(s), [by, a, t] = r() < 0.4 && good ? good : [r.pick(WHO), ALL(r)]; const q = reduce(s, { id: `e${n}`, by, k: 'act', a: id === 'coRelay' && a.do === 'lap' ? { do: 'lap', v: r.int(0, 900) } : a, at: t ?? (at += 700) }); if (q.no) continue; if (t) at = t; s = q.s; expect(cleanState(JSON.parse(JSON.stringify(s)))?.p, `${id} ${s.part} ${JSON.stringify(s.p)}`).toEqual(s.p); } }
  });
  it('a page that is behind another one gets its mail and plays nothing: it is away, once, and here again when it is looked at', () => {
    for (const who of WHO) { const W = pair('coPipes'); W.ready(); W.play(2); const other = OTHER[who], seen = []; W.asleep = who; W.run(ASLEEP + AWAY + 1500); expect(W.D[other].open).toBe(false); for (let k = 0; k < 120; k++) { W.run(500); seen.push(W.D[other].open); } expect(seen.every((x) => !x), who).toBe(true); W.asleep = null; expect(W.ready()).toBe(true); W.play(); W.run(1500); W.same(); }
  });
  it('every state on the way is one that is taken from the other device, and none with something strange in it', () => {
    for (const id of IDS) for (const seed of [3, 41]) {
      let s = begin(id, seed), n = 0, at = 1e12; for (const w of WHO) s = reduce(s, { id: `r${w}`, by: w, k: 'ready', at }).s;
      while (!s.done && n < 400) {
        const c = cleanState(JSON.parse(JSON.stringify(s))); expect(c, `${id} ${s.part} ${JSON.stringify(s.p)}`).not.toBeNull(); expect(c.p).toEqual(s.p);
        for (const [k, v] of Object.entries(s.p)) for (const bad of [5e8, 'x'.repeat(50), { a: 1 }, [[1]], Array(5000).fill(1), NaN]) { if (k === 't0' && bad === 5e8) continue; expect(cleanState({ ...s, p: { ...s.p, [k]: bad } }), `${id} ${k} ${typeof v}`).toBeNull(); }
        const [by, a, t] = bestOf(s) ?? [], r = reduce(s, { id: `e${++n}`, by, k: 'act', a, at: t ?? (at += 700) }); if (r.no) break; if (t) at = t; s = r.s;
      }
      expect(n).toBeGreaterThan(1);
    }
    const l = begin('coLens', 5); for (const p of [{ lamp: 77 }, { order: [9, 9, 9, 9] }]) expect(cleanState({ ...l, p: { ...l.p, ...p } })).toBeNull(); const b = begin('coBaskets', 5); expect(cleanState({ ...b, p: { ...b.p, shelf: { ryan: [99], anji: [] } } })).toBeNull();
    for (const p of [{ k: 9 }, { lamp: -3 }]) expect(cleanState({ ...l, p: { ...l.p, ...p } })).toBeNull(); for (const [id, bad] of [['coParade', { flag: 9 }], ['coBeacon', { r: 9 }]]) { const q = begin(id, 5); expect(Object.keys(q.p)).toContain(Object.keys(bad)[0]); expect(cleanState({ ...q, p: { ...q.p, ...bad } }), id).toBeNull(); } expect(cleanState({ ...l, p: { ...l.p, extra: '<b>' } }).p).toEqual(l.p); // what is not of the game is not kept
  });
  it('the same event twice, an old one, one from the future and one that is not theirs change nothing', () => {
    const W = pair('coPipes'); W.ready(); W.D.ryan.act({ do: 'turn', k: 0 }); W.run(400); const n = W.D.anji.n, s = structuredClone(W.D.anji.s), ev = { id: 'old.1', by: 'ryan', k: 'act', a: { do: 'turn', k: 0 }, at: W.t };
    W.D.anji.hear([['ev', n, ev], ['ev', 1, ev], ['ev', n, ev]]); expect(W.D.anji.s).toEqual(s); W.D.anji.hear([['ev', n + 3, ev]]); expect(W.D.anji.s).toEqual(s); W.run(1500); W.same();
    // her device asks for something that is his to do, asks as him, and asks twice for something of hers
    const m = W.D.ryan.n; W.D.ryan.hear([['ask', { id: 'bad.1', by: 'anji', k: 'act', a: { do: 'turn', k: 1 }, at: W.t }], ['ask', { id: 'bad.2', by: 'ryan', k: 'act', a: { do: 'turn', k: 1 }, at: W.t }], ['ask', { id: 'bad.3', by: 'room', k: 'act', a: { do: 'late' }, at: W.t }]]); expect(W.D.ryan.n).toBe(m);
    const good = { id: 'ok.1', by: 'anji', k: 'act', a: { do: 'pump', n: 1 }, at: W.t }; W.D.ryan.hear([['ask', good], ['ask', good], ['ask', good]]); expect(W.D.ryan.n).toBe(m + 1); W.run(800); W.same();
    for (const junk of [null, 5, 'x', [null], [['ev']], [['all', 1, { id: 'coPipes' }]], [['hi', { id: 'coLens', run: 1 }]], [['ask', null]], [['zzz', 1]]]) for (const w of WHO) W.D[w].hear(junk); W.run(800); W.same();
  });
  it('alone nobody is told the other one is here, and nothing can be done', () => { const W = pair('coLens'); W.cut = true; W.air = []; W.D.anji.close(); W.run(9000); expect(W.D.ryan.open).toBe(false); expect(W.D.ryan.met).toBe(false); expect(W.D.ryan.act(null, 'ready')).toBe(false); expect(W.D.ryan.s.up).toEqual({ ryan: false, anji: false }); });
  it('one of them opens the page anew in the middle: it is given everything, and both say ready again', () => {
    for (const who of WHO) { const W = pair('coCannon', { seed: 8 }); W.ready(); W.play(4); const n = W.D.ryan.n, kept = JSON.parse(JSON.stringify(W.D[who].keep())), p = structuredClone(W.D.ryan.s.p); W.D[who].close(); W.run(700); W.open(who, kept); W.run(3000); expect(W.D[who].met, who).toBe(true); W.same(); expect(W.D.ryan.s.p).toEqual(p); expect(W.D.ryan.n).toBeGreaterThanOrEqual(n); expect(W.ready(), who).toBe(true); W.play(); W.until(() => W.D.anji.s.done); W.same(); }
  });
  it('the words between them are few, short and not kept', () => { const W = pair('coLens'); W.ready(); expect(W.D.anji.say('ready')).toBe(true); expect(W.D.anji.say('ready')).toBe(false); W.run(300); expect(W.said).toEqual([['ryan', 'ready']]); expect(JSON.stringify(W.D.ryan.keep())).not.toContain('say'); });
  it('a moment pressed together has five seconds of room, and a slow line does not take it away', () => {
    const W = pair('coBeacon', { seed: 3, slow: 1200, mix: 600 }); W.ready(); while (W.D.ryan.s.part < 2) W.play(1); for (let k = 0; k < 3; k++) { W.D.ryan.act({ do: 'go' }); W.run(3000); W.D.anji.act({ do: 'go' }); W.run(3200); } expect(W.D.ryan.s.done).toBe(true); expect(W.D.ryan.s.slips).toBe(0);
  });
  it('a step pressed by one waits from that press, not from the beginning of the part; one who waits armed waits as long as it takes', () => {
    const W = pair('coBeacon'); W.ready(); while (kindOf('coBeacon', W.D.ryan.s.part) !== 'spark') W.play(1); expect(dueOf(W.D.ryan.s, W.D.ryan.partAt)).toBe(Infinity); W.run(40000); expect(W.D.ryan.s.slips).toBe(0);
    const [by, a] = bestOf(W.D.ryan.s); W.D[by].act(a); W.run(400); const due = dueOf(W.D.ryan.s, W.D.ryan.partAt); expect(due - W.t).toBeGreaterThan(5000); expect(due - W.t).toBeLessThan(7000); expect(W.D.anji.act(bestOf(W.D.ryan.s)[1])).toBe(true); W.run(600); expect(W.D.ryan.s.slips).toBe(0); W.same();
    const l = { ...begin('coLaunch', 3), part: PARTS.coLaunch.length - 1 }; l.p = PARTS.coLaunch[l.part].make({ r: rng(3, 1), base: rng(3, 2) }, l.part); expect(l.p.t0).toBeNull(); expect(dueOf(l, 5)).toBe(Infinity); expect(dueOf({ ...l, p: { ...l.p, t0: 9000 } }, 5)).toBeGreaterThan(12000); expect(dueOf(begin('coLens', 3), 5)).toBe(Infinity);
  });
  it('the clock of a round begins again with the round: after a wrong wave there is as much time as before it', () => {
    const W = pair('coParade'); W.ready(); W.run(30000); const was = W.D.ryan.partAt, right = bestOf(W.D.ryan.s)[1].l; W.D.ryan.act({ do: 'lane', l: (right + 1) % 3 }); W.run(300); W.D.anji.act({ do: 'wave' }); W.run(600); expect(W.D.ryan.s.slips).toBe(1); expect(W.D.ryan.s.part).toBe(0);
    for (const w of WHO) expect(W.D[w].partAt).toBeGreaterThan(was + 25000); expect(dueOf(W.D.ryan.s, W.D.ryan.partAt) - W.t).toBeGreaterThan(40000);
  });
  it('only the lead’s device can say that a time is over, and only of the round it was', () => {
    const W = pair('coParade', { seed: 6 }); W.ready(); expect(dueOf(W.D.ryan.s, 1000)).toBeGreaterThan(21000); expect(W.D.anji.late({ r: 0 })).toBe(false); expect(W.D.ryan.late({ r: 5 })).toBe(false); expect(W.D.ryan.late({ r: 0 })).toBe(true); W.run(400); W.same(); expect(W.D.anji.s.p.round).toBe(1); expect(W.D.anji.s.part).toBe(0);
  });
});

describe('what is kept', () => {
  it('a save from before it has it empty, an older game keeps it, and a broken one is not believed', () => {
    const old = fresh(); delete old.coop; old.done = ['dawn']; const w = clean(old); expect(w.coop).toEqual(freshCoop()); expect(w.done).toEqual(['dawn']);
    const c = cleanCoop({ done: { coLens: 2, nope: 3 }, paid: ['coLens', 'coLens', 7], at: { coPipes: { n: 4, s: begin('coPipes', 3) }, coLens: { n: 1, s: { id: 'coLens', run: 'x' } } }, later: { a: 1 } }); expect(c.done).toEqual({ coLens: 2 }); expect(c.paid).toEqual(['coLens']); expect(Object.keys(c.at)).toEqual(['coPipes']); expect(c.later).toEqual({ a: 1 });
    expect(clean({ ...fresh(), coop: 'broken' }).coop).toEqual(freshCoop()); for (const bad of [null, 4, { id: 'coLens' }, { ...begin('coLens', 1), part: 9 }, { ...begin('coLens', 1), p: {} }]) expect(cleanState(bad)).toBeNull();
  });
  it('an end is counted each time and given for once, and does not touch what else is open', () => {
    const w = clean(fresh()); w.done = ['dawn']; w.coop.at.coPipes = { n: 3, s: begin('coPipes', 3) }; const s = { ...begin('coLens', 1), done: true, slips: 2 };
    const a = finished(w.coop, s, 'ryan'); expect(a.first).toBe(true); const b = finished(w.coop, s, 'ryan'); expect(b.first).toBe(false); expect(b.badges).toEqual([]); expect(w.coop.done.coLens).toBe(1); /* the same run is one end, however often it is heard */ const c = finished(w.coop, { ...s, run: 2 }, 'ryan'); expect(c.first).toBe(false); expect(w.coop.done.coLens).toBe(2); expect(w.coop.at.coPipes).toBeTruthy(); expect(w.done).toEqual(['dawn']); expect(w.coop.paid).toEqual(['coLens']);
    for (const id of CO) finished(w.coop, { ...begin(id, 8), done: true }, 'ryan'); expect(BADGES.filter((x) => w.coop.badges.includes(x.id)).length).toBeGreaterThanOrEqual(4);
  });
});
