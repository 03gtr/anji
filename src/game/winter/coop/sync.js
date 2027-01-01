/**
 * One mission, held the same on two devices over a line that may break, double or mix up what it carries. One of the two leads:
 * it alone puts what happens in order and gives each a number; the other one asks, waits for the number, and plays what it is
 * told in that order. Nothing is ever shown as done before it has a number. What is sent (all small, all inside a scene's own line):
 *   ['hi', { id, run, n, name }]  I am here, and this is what I hold     ['ask', ev]     please put this in order (sent again until heard)
 *   ['ev', n, ev]                 this is number n                       ['no', id, why] it could not be
 *   ['want', n]                   I have up to n, give me the rest       ['all', n, s]   everything, as it stands
 *   ['at', n]                     still here, and I have up to n         ['say', k]      a short word (never part of the state)
 * Pure: the clock and the line are given to it, so the tests hold both ends in one hand.
 */
import { begin, cleanState, OTHER, reduce } from './logic.js';

export const BEAT = 1000, AWAY = 4500, AGAIN = 1600, ASLEEP = 2500;
const isN = (n) => Number.isInteger(n) && n >= 0 && n < 1e9, FAR = 1e6; // no mission is ever that long: a state that says so is not taken, and leaves room above it for the numbers to go on

/**
 * role: whose device; lead: does it order; saved: { n, s } or null, what this device had kept of it; send(list): to the other one;
 * now(): the clock both share; on: { change(fx, ev), say(k), line(open), no(why, ev) }.
 */
export function createSync({ id, role, lead, seed, saved = null, name = '', send, now, on = {} }) {
  const mate = OTHER[role], mine = saved && cleanState(saved.s);
  let s = mine && mine.id === id && !mine.done ? mine : begin(id, seed), n = mine && s === mine && isN(saved.n) && saved.n < FAR ? saved.n : 0;
  let heard = -1e9, beat = -1e9, met = false, count = 0, asked = [], ahead = new Map(), wanted = -1e9, shut = false, open = false, since = now(), sayAt = -1e9, partAt = now(), known = '', refused = false, stepped = now(), theirs = 0;
  const nonce = `${role[0]}${Math.floor(now() % 1e9).toString(36)}${name}`;
  const put = (...m) => { if (!shut) send([m]); }, hi = () => put('hi', { id, run: s.run, n, me: nonce });
  const whole = () => put('all', n, s);
  function take(ev) {
    const r = reduce(s, ev); if (r.no) return r; const part = s.part; s = r.s; n++; if (s.part !== part || ev.k !== 'act' || ev.by === 'room' || r.fx.some((f) => f.k === 'slip')) partAt = now(); for (const f of r.fx) on.change?.(f, ev); return r;
  }
  /** Only the lead: gives it the next number and says so. */
  function order(ev) { const r = take(ev); if (r.no) return r; put('ev', n, ev); return r; }
  function caught() { for (;;) { const ev = ahead.get(n + 1); if (!ev) break; ahead.delete(n + 1); asked = asked.filter((x) => x.ev.id !== ev.id); if (take(ev).no) return want(); } for (const k of ahead.keys()) if (k <= n) ahead.delete(k); }
  const want = (f = false) => { if (f || now() - wanted > 700) { wanted = now(); put('want', n); } };
  function whole2(k, raw) { const c = cleanState(raw); if (!c || c.id !== id || !isN(k) || k >= FAR) return false; s = c; n = k; ahead.clear(); partAt = now(); on.change?.({ k: 'all' }); return true; }
  /** Both have said what they hold: the one that has gone further is right, and the lead's is right when neither has. */
  function agree(o) {
    const anew = !met || o.me !== known, further = isN(o.n) && o.n > 0 && (n === 0 || (o.run === s.run && o.n > n)); if (anew && further && !refused) return void put('want', -1);
    met = true; known = o.me; if (anew && (s.on || s.up.ryan || s.up.anji)) take({ id: `rest${nonce}${++count}`, by: 'room', k: 'rest', at: now() }); whole();
  }
  const S = {
    get s() { return s; }, get n() { return n; }, get open() { return open; }, get met() { return met; }, get waiting() { return asked.length; }, get partAt() { return partAt; }, /** Does the other device hold all that is held here? */ get told() { return met && theirs >= n; }, role, mate, lead,
    /** What this one does. False when it cannot be now: nothing is kept for later behind the player's back. */
    act(a, k = 'act') {
      if (shut || !open || !met) return false; const ev = { id: `${nonce}.${++count}`, by: role, k, ...(a ? { a } : {}), at: Math.round(now()) };
      if (lead) { const r = order(ev); if (r.no) on.no?.(r.no, ev); return !r.no; }
      if (asked.length > 5) return false; asked.push({ ev, t: now() }); put('ask', ev); return true;
    },
    /** A word from the list, at most three in two seconds. */
    say(k) { if (!open || now() - sayAt < 600) return false; sayAt = now(); put('say', k); return true; },
    /** The time of a step is over: only the lead's device may say so, and only while both are here. */
    late(a) { if (!lead || !open || !met || !s.on) return false; return !order({ id: `late${nonce}${++count}`, by: 'room', k: 'act', a: { do: 'late', ...a }, at: Math.round(now()) }).no; },
    /** Each frame or so: says it is alive, asks again, and notices silence. */
    step(line = true) {
      if (shut) return; stepped = now(); const t = now(), ok = line && t - heard < AWAY;
      if (ok !== open) { open = ok; if (!ok) { met = false; } on.line?.(ok); if (ok) hi(); }
      if (!line) return; if (t - beat > BEAT) { beat = t; if (met) put('at', n); else hi(); }
      for (const x of asked) if (t - x.t > AGAIN) { x.t = t; put('ask', x.ev); }
      if (!lead && ahead.size) want();
    },
    hear(list) {
      if (shut || !Array.isArray(list) || now() - stepped > ASLEEP) return; // a page behind another one still gets its mail but plays nothing: it is not here, and must not answer as if it were
      for (const m of list.slice(0, 64)) {
        if (!Array.isArray(m)) continue; const [k, a, b] = m; heard = now(); if (!open) { open = true; on.line?.(true); hi(); }
        if (k === 'hi') { if (a && a.id === id && Number.isFinite(a.run)) { if (isN(a.n)) theirs = a.n; if (lead) agree(a); else hi(); /* the lead has not heard what is held here */ } }
        else if (k === 'ask' && lead) { if (!a || typeof a !== 'object' || a.by !== mate || typeof a.id !== 'string' || !['ready', 'again', 'anew', 'act'].includes(a.k) || !Number.isFinite(a.at)) continue; if (!met) { hi(); continue; }
          const at = Math.min(now(), Math.max(now() - 4000, a.at)), r = order({ id: a.id.slice(0, 38), by: a.by, k: a.k, ...(a.a ? { a: a.a } : {}), at: Math.round(at) }); if (r.no === 'twice') put('did', a.id); else if (r.no) put('no', a.id, r.no); }
        else if (k === 'ev' && !lead) { if (!isN(a) || !b || typeof b !== 'object') continue; if (!met) { want(); continue; } if (a <= n) { asked = asked.filter((x) => x.ev.id !== b.id); continue; } if (ahead.size < 64) ahead.set(a, b); caught(); if (ahead.size) want(); }
        else if (k === 'did') asked = asked.filter((x) => x.ev.id !== a);
        else if (k === 'no') { const x = asked.find((q) => q.ev.id === a); if (x) { asked = asked.filter((q) => q !== x); on.no?.(typeof b === 'string' ? b : 'bad', x.ev); } }
        else if (k === 'want') { if (lead && met && a !== -1) whole(); else if (lead && !met) hi(); else if (!lead && a === -1) whole(); }
        else if (k === 'all') {
          if (!lead) { if (met && isN(a) && a < n && b?.run === s.run) continue; if (whole2(a, b)) { met = true; for (const x of asked.slice()) if (s.seen.includes(x.ev.id)) asked = asked.filter((q) => q !== x); if (!s.on) asked = asked.filter((x) => x.ev.k !== 'act'); } }
          else if (!met || n === 0) { if (!whole2(a, b)) { refused = true; continue; } met = true; take({ id: `rest${nonce}${++count}`, by: 'room', k: 'rest', at: now() }); whole(); }
        }
        else if (k === 'at' && isN(a)) { theirs = a; if (!lead && a > n) want(); else if (!lead && !met) want(); else if (lead && a < n && now() - since > 2500) { since = now(); whole(); } }
        else if (k === 'say' && typeof a === 'string') on.say?.(a);
      }
    },
    /** What is worth keeping on this device. */
    keep: () => ({ n, s: { ...s, up: { ryan: false, anji: false }, on: false } }),
    close() { shut = true; },
  };
  hi(); return S;
}
