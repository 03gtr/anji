/**
 * Sparring for laughs: soft gloves, snow and dizzy stars. Rules only: no picture, no clock of its own, no network.
 * Nobody is ever hurt: what a blow takes away is `poise`, how steady somebody stands, and it comes back by itself.
 *
 * One fighter is played by one device. A blow is decided by the device of the one it is aimed at (`take`), because only that
 * device knows for certain whether they had already dodged, or had their guard up.
 */
export const POISE = 100, WIND = 100, SPARK = 100;
/**
 * at: seconds until it lands; time: until the hands are free again; wind: what it costs; reach: metres between the two;
 * arc: half the angle in front; poise: what it shakes; shove: metres a second; rest: seconds before the same one again.
 */
export const MOVES = {
  jab: { at: 0.11, time: 0.34, wind: 7, reach: 1.25, arc: 1.0, poise: 7, shove: 0.8, rest: 0 },
  cross: { at: 0.12, time: 0.38, wind: 8, reach: 1.3, arc: 1.0, poise: 9, shove: 1.1, rest: 0 },
  flourish: { at: 0.2, time: 0.62, wind: 12, reach: 1.45, arc: 1.4, poise: 16, shove: 2.6, rest: 0 },
  heavy: { at: 0.36, time: 0.86, wind: 24, reach: 1.5, arc: 0.9, poise: 24, shove: 3.6, rest: 0.9 },
  dodge: { time: 0.44, wind: 15, safe: [0.03, 0.34], rest: 0.25 },
  grab: { at: 0.2, time: 0.55, wind: 18, reach: 1.1, arc: 0.8, grip: true, rest: 1.1 },
  special: { at: 0.42, time: 1.05, wind: 10, spark: SPARK, reach: 1.9, arc: Math.PI, poise: 34, shove: 4.6, through: true, rest: 2 },
};
/** What a grip that was not shaken off turns into. The way the stick is held picks one; the same on both devices. */
export const HOLDS = {
  shove: { time: 0.6, poise: 14, shove: 4.4 }, // pushed away, straight into the snow
  swing: { time: 0.95, poise: 20, shove: 3.2 }, // round once, and let go
  trip: { time: 0.8, poise: 22, shove: 1.2 }, // a leg behind the leg, laid down softly
};
/** The move of that name, and nothing else: names come from the other device too. */
const moveOf = (k) => (typeof k === 'string' && Object.hasOwn(MOVES, k) ? MOVES[k] : null);
export const PERFECT = 0.18; // the guard went up this short a time before the blow
export const OPENING = 0.9; // and this long the other one stands open afterwards
export const WRIGGLE = 0.6; // seconds in which a grip can be shaken off
export const CHAIN = 0.42; // seconds after a blow in which the next one belongs to it
const DOWN = 1.5, STAGGER = 0.38;

export const createFighter = (who = '') => ({
  who, poise: POISE, wind: WIND, spark: 0, act: null, t: 0, struck: false, rest: {}, chain: 0, chainT: 9, guard: false, guardT: 0,
  state: 'ready', stateT: 0, idle: 9, open: 0, soft: 0, combo: 0, comboT: 9, downs: 0, stats: { landed: 0, dodged: 0, perfect: 0, shaken: 0, best: 0 },
});
/** Free to do something new. */
export const able = (f) => f.state === 'ready' && (!f.act || f.act === 'open');
const set = (f, state, t) => { f.state = state; f.stateT = t; f.act = null; f.guard = false; };

/** Asks for a move. Returns the move that begins ('jab' may become 'cross' or 'flourish'), or '' and why not in f.no. */
export function begin(f, want) {
  f.no = '';
  if (f.state === 'held') { f.no = 'held'; return ''; }
  if (!able(f)) { f.no = 'busy'; return ''; }
  let k = want;
  if (want === 'jab') k = f.chainT < CHAIN ? ['jab', 'cross', 'flourish'][f.chain % 3] : 'jab';
  const m = moveOf(k); if (!m) { f.no = 'none'; return ''; }
  if ((f.rest[k] ?? 0) > 0) { f.no = 'rest'; return ''; }
  if (m.spark && f.spark < m.spark) { f.no = 'spark'; return ''; }
  if (f.wind < m.wind) { f.no = 'wind'; return ''; }
  f.wind -= m.wind; if (m.spark) f.spark -= m.spark;
  f.rest[k] = m.time + m.rest; f.act = k; f.t = 0; f.struck = false; f.guard = false;
  if (want === 'jab') { f.chain = k === 'jab' ? 1 : k === 'cross' ? 2 : 0; f.chainT = -m.time; } else f.chain = 0;
  return k;
}
/** One step of time. `block`: is the guard asked for? Returns what happens now: [{ k: 'strike', move } | { k: 'up' } | { k: 'thrown' }]. */
export function tick(f, dt, block = false) {
  const on = [];
  for (const k in f.rest) if (f.rest[k] > 0) f.rest[k] -= dt;
  f.chainT += dt; f.comboT += dt; if (f.comboT > 2) f.combo = 0;
  if (f.open > 0) f.open -= dt; if (f.soft > 0) f.soft -= dt;
  if (f.act) {
    const m = MOVES[f.act]; f.t += dt;
    if (m.at !== undefined && !f.struck && f.t >= m.at) { f.struck = true; on.push({ k: 'strike', move: f.act }); }
    if (f.t >= m.time) f.act = null;
  }
  if (f.state !== 'ready') { f.stateT -= dt; if (f.stateT <= 0) { const was = f.state; f.state = 'ready'; if (was === 'held') on.push({ k: 'thrown' }); else if (was === 'down') { f.poise = Math.max(f.poise, 60); f.soft = 0.8; on.push({ k: 'up' }); } } }
  const guard = Boolean(block) && f.state === 'ready' && !f.act && f.wind > 1;
  if (guard && !f.guard) f.guardT = 0; else if (guard) f.guardT += dt;
  f.guard = guard; f.idle = f.act || guard ? 0 : f.idle + dt; // breath comes back a moment after the last effort
  f.wind = Math.min(WIND, Math.max(0, f.wind + (guard ? -5 : f.act || f.idle < 0.35 ? 0 : 15) * dt));
  if (f.state === 'ready' && f.comboT > 1.6) f.poise = Math.min(POISE, f.poise + 5 * dt);
  return on;
}
/** Would it reach? `d`: metres between them; `off`: how far from straight ahead, radians. */
export const reaches = (move, d, off) => { const m = moveOf(move); return Boolean(m?.reach) && d <= m.reach && Math.abs(off) <= m.arc; };
const dodging = (f) => f.act === 'dodge' && f.t >= MOVES.dodge.safe[0] && f.t <= MOVES.dodge.safe[1];
/**
 * A blow arrives at `f`. `front`: does f face it? Returns { k, poise, shove, down }:
 * 'dodged', 'perfect' (thrown back on the one who struck), 'blocked', 'hit', 'held' (gripped: shake it off), 'none' (cannot be struck now).
 */
export function take(f, move, { front = true, strong = 1 } = {}) {
  const m = moveOf(move);
  if (!m || m.at === undefined || f.state === 'down' || f.state === 'held' || f.soft > 0) return { k: 'none', poise: 0, shove: 0 };
  if (dodging(f)) { f.stats.dodged++; f.spark = Math.min(SPARK, f.spark + 14); return { k: 'dodged', poise: 0, shove: 0 }; }
  if (m.grip) { set(f, 'held', WRIGGLE); return { k: 'held', poise: 0, shove: 0 }; }
  if (f.guard && front && !m.through) {
    if (f.guardT <= PERFECT) { f.stats.perfect++; f.spark = Math.min(SPARK, f.spark + 26); f.wind = Math.min(WIND, f.wind + 12); return { k: 'perfect', poise: 0, shove: 0 }; }
    f.wind = Math.max(0, f.wind - m.poise * 0.9); f.spark = Math.min(SPARK, f.spark + 4);
    if (f.wind > 0) return { k: 'blocked', poise: 0, shove: m.shove * 0.35 };
  }
  return shaken(f, m.poise * strong * (f.open > 0 ? 1.6 : 1), m.shove * (f.open > 0 ? 1.25 : 1), 'hit');
}
function shaken(f, poise, shove, k) {
  f.poise = Math.max(0, f.poise - poise); f.spark = Math.min(SPARK, f.spark + poise * 0.5); f.comboT = 0;
  const down = f.poise <= 0; if (down) { f.downs++; set(f, 'down', DOWN); } else set(f, 'stagger', STAGGER);
  return { k, poise, shove, down };
}
/** Held: any move shakes it off, if it comes in time. */
export function wriggle(f) { if (f.state !== 'held') return false; f.state = 'ready'; f.stateT = 0; f.soft = 0.35; f.stats.shaken++; return true; }
/** The grip was not shaken off. */
export function thrown(f, hold = 'shove') { const h = Object.hasOwn(HOLDS, hold) ? HOLDS[hold] : HOLDS.shove; f.state = 'ready'; return shaken(f, h.poise, h.shove, 'thrown'); }
/** What the other device (or the snowman) answered to one's own blow. */
export function answered(f, r) {
  if (r.k === 'perfect') { set(f, 'stagger', 0.5); f.open = OPENING; f.combo = 0; return; }
  if (r.k !== 'hit' && r.k !== 'thrown') return;
  f.stats.landed++; f.combo = f.comboT < 2 ? f.combo + 1 : 1; f.comboT = 0; f.stats.best = Math.max(f.stats.best, f.combo);
  f.spark = Math.min(SPARK, f.spark + 9 + f.combo * 2);
}
/** Which hold the stick asks for: forward pushes, sideways swings, and still or back trips. */
export const holdOf = (x, y) => (y > 0.45 ? 'shove' : Math.abs(x) > 0.45 ? 'swing' : 'trip');

// ── the one who practises with you ──
export const PARTNERS = {
  easy: { name: 'هادئ', think: 0.62, guard: 0.18, dodge: 0.05, wriggle: 0.2, heavy: 0.2, strong: 0.6 },
  normal: { name: 'عادي', think: 0.42, guard: 0.4, dodge: 0.14, wriggle: 0.45, heavy: 0.28, strong: 0.85 },
  hard: { name: 'عنيد', think: 0.26, guard: 0.62, dodge: 0.26, wriggle: 0.7, heavy: 0.32, strong: 1 },
};
export const createMind = (level = 'normal', rnd = Math.random) => ({ ...PARTNERS[level] ?? PARTNERS.normal, wait: 0.8, block: 0, saw: null, rnd });
/** What it wants now: { go: -1…1 (nearer or away), side, block, move }. It sees a blow only once it has begun, and needs a moment to think. */
export function think(mind, me, foe, { d }, dt) {
  const r = mind.rnd, out = { go: 0, side: 0, block: false, move: '' };
  mind.wait -= dt; mind.block -= dt;
  if (foe.act && foe.act !== mind.saw && MOVES[foe.act].at !== undefined && d < 2) { mind.saw = foe.act; const v = r(); if (v < mind.dodge) out.move = 'dodge'; else if (v < mind.dodge + mind.guard) mind.block = 0.5; }
  if (!foe.act) mind.saw = null;
  if (me.state === 'held') { if (mind.held === undefined) mind.held = r() < mind.wriggle; out.move = mind.held && me.stateT < WRIGGLE * 0.45 ? 'wriggle' : ''; return out; }
  mind.held = undefined;
  if (me.state !== 'ready') return out;
  out.block = mind.block > 0;
  if (foe.state === 'down') { out.go = d < 2.2 ? -1 : 0; return out; } // it waits for you to get up, always
  out.go = d > 1.25 ? 1 : d < 0.75 ? -0.6 : 0; out.side = d < 2.4 ? 0.35 * Math.sin(mind.wait * 2) : 0;
  if (!out.move && !out.block && mind.wait <= 0 && d < 1.45 && able(me)) {
    mind.wait = mind.think * (0.7 + r() * 0.9); const v = r();
    out.move = me.spark >= SPARK && v < 0.5 ? 'special' : foe.guard && v < 0.6 ? 'grab' : v < mind.heavy ? 'heavy' : v > 0.93 ? 'grab' : 'jab';
  }
  return out;
}

// ── lessons ──
/** Each is one thing, done `n` times. `see(e, f)`: does this event count? e: { k, move, by: 'me' | 'foe', r }. */
export const LESSONS = [
  { id: 'combo', title: 'ثلاثية', say: ['اضرب ثلاث مرات ورا بعض', 'اضربي ثلاث مرات ورا بعض'], n: 2, see: (e) => e.k === 'landed' && e.move === 'flourish' },
  { id: 'heavy', title: 'الثقيلة', say: ['ضربة ثقيلة: أبطأ، بس تهز', 'ضربة ثقيلة: أبطأ، بس تهز'], n: 2, see: (e) => e.k === 'landed' && e.move === 'heavy' },
  { id: 'dodge', title: 'المراوغة', say: ['راوغ بالوگت اللي يضرب بيه', 'راوغي بالوگت اللي يضرب بيه'], n: 3, see: (e) => e.k === 'taken' && e.r === 'dodged' },
  { id: 'perfect', title: 'الصد بوگته', say: ['صد بآخر لحظة، ينفتح إلك', 'صدّي بآخر لحظة، ينفتح إلچ'], n: 2, see: (e) => e.k === 'taken' && e.r === 'perfect' },
  { id: 'throw', title: 'المسكة', say: ['امسك اللي يصد: الصد ما يفيده', 'امسكي اللي يصد: الصد ما يفيده'], n: 2, see: (e) => e.k === 'landed' && e.move === 'grab' },
  { id: 'special', title: 'الخاصة', say: ['امتلى الشرار؟ هسه الخاصة', 'امتلى الشرار؟ هسه الخاصة'], n: 1, see: (e) => e.k === 'landed' && e.move === 'special' },
];
