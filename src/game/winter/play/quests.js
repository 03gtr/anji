/**
 * Plays the tasks of play/quests-data.js in the free world. Each of the two has their own (`w.quests[id of the hero]`), every
 * step is kept as soon as it is done, and a task goes on where it was left: after the game was closed, after a chapter, on
 * another day. Several may be open; one is followed, and that one is the goal on the screen and on the map.
 */
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { col, K } from '../world/batch.js';
import { num } from '../ui/hud.js';
import { QUESTS, TYPES } from './quests-data.js';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const by = (id) => QUESTS.find((q) => q.id === id);
/** What was saved, with everything that cannot be true taken out. Unknown tasks of a newer game are kept as they are. */
export function cleanQuests(raw) {
  const one = (r) => {
    const o = { on: '', all: {} }; if (!isObj(r)) return o;
    for (const [id, v] of Object.entries(isObj(r.all) ? r.all : {}).slice(0, 200)) {
      if (!/^[a-z][a-z0-9-]{1,19}$/.test(id) || !isObj(v)) continue; const q = by(id), s = Number.isInteger(v.s) && v.s >= 0 ? v.s : 0;
      o.all[id] = { s: q ? Math.min(s, q.steps.length) : s, n: Number.isInteger(v.n) && v.n >= 0 ? Math.min(v.n, 1e6) : 0, got: Array.isArray(v.got) ? v.got.filter((x) => Number.isInteger(x) && x >= 0 && x < 40).slice(0, 40) : [], done: v.done === true, ...(typeof v.keep === 'string' ? { keep: v.keep.slice(0, 120) } : {}) };
    }
    if (typeof r.on === 'string' && o.all[r.on] && !o.all[r.on].done) o.on = r.on;
    return o;
  };
  return { ryan: one(raw?.ryan), anji: one(raw?.anji) };
}
/** 'done' · 'open' (begun) · 'ready' · 'shut' (something comes first) · 'hidden'. */
export function stateOf(q, mine, who) {
  if (q.only && q.only !== who) return 'none'; const v = mine.all[q.id];
  if (v?.done) return 'done'; if (v) return 'open'; if (q.secret) return 'hidden';
  return q.after && !mine.all[q.after]?.done ? 'shut' : 'ready';
}
/** How far: [steps done, steps]. */
export const far = (q, mine) => [mine.all[q.id]?.done ? q.steps.length : mine.all[q.id]?.s ?? 0, q.steps.length];

const LOOKS = {
  glove: (b, f) => { b.ball(f.x, f.y + 0.06, f.z, 0.09, 0.05, 0.12, col('#d2476a'), K.cloth, { seg: 8, lump: 0.1 }); b.ball(f.x + 0.09, f.y + 0.05, f.z + 0.02, 0.04, 0.03, 0.05, col('#d2476a'), K.cloth, { seg: 6, lump: 0 }); },
  track: (b, f) => { for (const [x, z] of [[-0.1, -0.3], [0.1, 0], [-0.1, 0.3]]) { b.ball(f.x + x, f.y + 0.012, f.z + z, 0.05, 0.012, 0.06, col('#53617d'), K.cloth, { seg: 7, lump: 0 }); for (const k of [-0.045, 0, 0.045]) b.ball(f.x + x + k, f.y + 0.012, f.z + z + 0.08, 0.018, 0.01, 0.022, col('#53617d'), K.cloth, { seg: 5, lump: 0 }); } },
  mound: (b, f) => { b.ball(f.x, f.y, f.z, 0.34, 0.16, 0.34, col('#e8edf6'), K.cloth, { seg: 9, lump: 0.18 }); b.ball(f.x + 0.2, f.y, f.z + 0.16, 0.16, 0.09, 0.16, col('#dfe6f2'), K.cloth, { seg: 7, lump: 0.2 }); },
  hat: (b, f) => { b.tube(f.x, f.y, f.y + 0.03, f.z, 0.24, 0.24, 14, col('#2a2320'), K.cloth); b.tube(f.x, f.y + 0.03, f.y + 0.24, f.z, 0.15, 0.14, 14, col('#2a2320'), K.cloth); },
  lanterns: (b, f) => { for (const [x, c] of [[-0.7, '#c8322b'], [0, '#2f63d8'], [0.7, '#2f9a55']]) { b.tube(f.x + x, f.y, f.y + 1.1, f.z, 0.035, 0.03, 6, [0.12, 0.1, 0.09], K.paint); b.ball(f.x + x, f.y + 1.24, f.z, 0.13, 0.16, 0.13, col(c), K.paint, { seg: 9, lump: 0 }); } b.box(f, 0, 0.12, 0.9, 0.04, 0.5, 0.86, [0.34, 0.23, 0.13], 4); },
};

export function addQuests(g) {
  const { hud, sound } = g; let offs = [], props = [], run = null, still = 0;
  const own = () => { const w = g.w; w.quests = isObj(w.quests) ? w.quests : cleanQuests(null); return (w.quests[g.who] ??= { on: '', all: {} }); };
  const say = (t) => (Array.isArray(t) ? t[g.who === 'anji' ? 1 : 0] : g.her(t ?? ''));
  const spot = (at) => (at === 'trainer' ? g.fight.trainer.at : at ? local(SITES[at[0]], at[1], at[2]) : null);
  const step = (id) => { const v = own().all[id]; return v && !v.done ? by(id)?.steps[v.s] : null; };
  const total = (st) => (st.best ? g.w.best[`${g.who}-${st.best}`] ?? 0 : g.grow.own.stats[st.stat] ?? 0);
  const Q = (g.quests = {
    list: QUESTS, types: TYPES, get own() { return own(); }, state: (q) => stateOf(q, own(), g.who), far: (q) => far(q, own()), words: say,
    count: () => QUESTS.filter((q) => ['ready'].includes(stateOf(q, own(), g.who))).length,
    /** Takes a task, or follows one that is already open. */
    take(id) {
      const q = by(id), o = own(), s = q && stateOf(q, o, g.who); if (!q || !['ready', 'open', 'hidden'].includes(s)) return false;
      if (!o.all[id]) { o.all[id] = { s: 0, n: 0, got: [], done: false }; begin(id); hud.toast(`مهمة جديدة: ${q.title}`, 'good', 3200); sound.play('clue'); }
      o.on = id; stopRun(); g.way = null; g.save(); Q.refresh(); return true;
    },
    /** The step that leaves the game: the sheet that asks, and the player's own word when they are back. */
    async real(id) { const st = step(id); if (st?.do !== 'real') return false; const did = await g.real({ kind: st.kind, title: st.title, words: say(st.words), text: say(st.say) }); if (did && step(id) === st) next(id); return did; },
    /** Puts it aside: nothing of it is lost. */
    leave(id) { const o = own(); if (o.on === id) o.on = ''; stopRun(); g.save(); Q.refresh(); },
    /** Against the clock at this moment: nothing else is started into it. */
    get racing() { return Boolean(run); },
    /** Given up: it is again as if it had not been begun. One that is done stays done. */
    drop(id) { const o = own(), v = o.all[id]; if (!v || v.done) return false; const l = by(id)?.steps ?? [], n = l.slice(0, v.s).reduce((a, s) => a + (s.do === 'find' ? s.spots.length : 0), 0) + (l[v.s]?.do === 'find' ? v.got.length : 0); if (n) g.grow.count('finds', -Math.min(n, g.grow.own.stats.finds ?? 0)); /* they lie there again, and count when they are found */ if (o.on === id) o.on = ''; if (run?.id === id) stopRun(); delete o.all[id]; (g.saveNow ?? g.save)(); Q.refresh(); return true; },
    goal() {
      const o = own(), q = by(o.on), st = q && step(o.on); if (!st) return null; const v = o.all[o.on]; let at = null, text = say(st.text);
      if (st.who) at = () => { const a = g.actors[st.who]; return a?.space === g.space.name && !a.car ? [a.x, a.z] : null; };
      else if (st.at) at = spot(st.at); else if (st.do === 'find') { const i = st.spots.findIndex((_, k) => !v.got.includes(k)); at = i >= 0 && (st.order || st.spots.length === 1) ? spot(st.spots[i]) : null; if (at && st.look !== 'track') at = [at[0] + 5, at[1] - 4]; } else if (st.do === 'run') at = spot(st.gates[Math.min(run?.i ?? 0, st.gates.length - 1)]);
      if (st.do === 'find' && st.spots.length > 1) text += ` (${num(v.got.length)}/${num(st.spots.length)})`; if (st.do === 'stat' && st.n > 1) text += ` (${num(Math.max(0, Math.min(st.n, total(st) - v.n)))}/${num(st.n)})`;
      return { text, at, hint: [say(st.hint) || say(q.text)] };
    },
    install, remove, refresh() { if (g.freeOn) { remove(); install(); g.freeGoal(); } },
  });
  function begin(id) { const v = own().all[id], st = step(id); v.got = []; v.n = st?.do === 'stat' && !st.best && !(st.over && g.w.seen.includes(`${g.who}-${st.over}`)) ? total(st) : 0; }
  function stopRun() { if (run) { run.gate?.remove(); run = null; hud.meter(null); } still = 0; }
  /** One step is through. The next begins at once, and what was reached is in the save before anything is said. */
  function next(id) {
    const o = own(), v = o.all[id], q = by(id); if (!v || v.done) return; stopRun(); v.s++;
    if (v.s >= q.steps.length) { v.done = true; v.s = q.steps.length; if (o.on === id) o.on = ''; g.saveNow?.(); g.save(); g.grow.add(q.xp); g.grow.count('quests'); g.recall?.(id); hud.toast(`خلصت: ${q.title} · +${num(q.xp)} نقطة`, 'good', 4400); sound.play('done'); } else { begin(id); g.save(); sound.play('pick'); }
    Q.refresh();
  }
  /** Who can really say something: the other one only while they walk here, and never when a person is playing them. */
  const lines = (l) => { const m = g.mate(), here = g.withMe() && !g.duo?.on; return l.map((x) => ({ ...x, t: say(x.t), s: x.s === 'me' ? g.who : x.s === 'mate' ? m : x.s })).filter((x) => x.s !== m || here); };
  async function speak(st) { if (st.who) await g.facing(st.who, g.who); const l = lines(st.lines ?? []); if (l.length) await g.say(l); }

  function install() {
    remove(); const o = own();
    for (const [id, v] of Object.entries(o.all)) {
      const q = by(id), st = q && !v.done ? q.steps[v.s] : null; if (!st || (q.only && q.only !== g.who)) continue;
      const T = (t) => offs.push(g.thing({ r: 2, ...t, id: `quest-${id}-${t.id}` })), at = spot(st.at), put = (look, p) => { if (LOOKS[look]) props.push(g.build(LOOKS[look], { x: p[0], z: p[1] })); };
      const live = () => step(id) === st;
      if (st.look && at) put(st.look, [at[0], at[1] + 0.9]);
      if (st.do === 'talk') { const f = async () => { await speak(st); if (live()) next(id); }; T({ id: 'talk', r: st.r ?? (st.who ? 2.6 : 2), lean: 1, at: st.who ? () => g.pos(st.who) : st.at === 'trainer' ? () => g.fight.trainer.at ?? [1e6, 1e6] : at, label: say(st.label), when: () => live() && !g.fight.on && (!st.who || (g.actors[st.who]?.space === g.space.name && !(st.solo && g.duo?.on))), act: () => g.safe(f()) }); }
      if (st.do === 'find') for (const [i, s] of st.spots.entries()) {
        if (v.got.includes(i)) continue; const p = spot(s); put(st.look, p);
        T({ id: `find${i}`, at: p, r: 1.8, label: say(st.label), when: () => live() && (!st.order || v.got.length === i), act: () => { v.got.push(i); sound.play('pick'); g.burst(p[0], g.space.floor(...p) + 0.4, p[1], 10, st.look === 'mound' ? 'snow' : 'star'); g.grow.count('finds'); if (st.found) hud.toast(st.found[i], 'good', 3400); if (v.got.length >= st.spots.length) next(id); else { g.save(); Q.refresh(); } } });
      }
      if (st.do === 'ask') T({ id: 'ask', at, label: say(st.label), when: live, act: () => g.safe((async () => { const i = await g.choose(st.options, { title: st.title }); if (!live()) return; if (st.any || i === st.right) { if (st.keep) v.keep = st.options[i].slice(0, 120); next(id); } else { sound.play('wrong'); hud.toast(say(st.wrong), 'hint', 2600); } })()) });
      if (st.do === 'order') T({ id: 'order', at, label: say(st.label), when: live, act: () => g.safe((async () => {
        const got = []; hud.toast(st.note, 'hint', 9000);
        while (got.length < st.right.length) { const left = st.options.map((x, i) => [x, i]).filter(([, i]) => !got.includes(i)), k = await g.choose(left.map(([x]) => x), { title: `${st.title} (${num(got.length + 1)}/${num(st.right.length)})` }); if (!live()) return; got.push(left[k][1]); sound.play('tick'); }
        if (got.every((x, i) => x === st.right[i])) next(id); else { sound.play('wrong'); hud.toast(say(st.wrong), 'hint', 3200); }
      })()) });
    }
  }
  function remove() { offs.splice(0).forEach((f) => f()); props.splice(0).forEach((p) => p.remove()); }

  // ── what is done by being somewhere, by waiting, by running ──
  let t = 0; const sent = { at: 0, i: -1 };
  g.each((dt) => {
    if (!g.freeOn) { if (run) stopRun(); return; } if (g.paused || g.asleep || g.dreams?.on) return;
    const o = own();
    if (run) race(dt); t -= dt; if (t > 0) return; const d = 0.25 - t; t = 0.25;
    for (const [id, v] of Object.entries(o.all)) {
      const q = by(id), st = q && !v.done ? q.steps[v.s] : null; if (!st || (q.only && q.only !== g.who)) continue;
      if (st.do === 'stat') { const n = total(st) - v.n; if (v.shown !== undefined && n !== v.shown && o.on === id) g.freeGoal(); Object.defineProperty(v, 'shown', { value: n, writable: true, configurable: true, enumerable: false }); if (n >= st.n) next(id); continue; }
      if (st.do === 'go' && g.dist(g.who, spot(st.at)) < st.r) { next(id); continue; }
      if (st.do === 'stay' && o.on === id) wait(st, id, d);
      if (st.do === 'run' && o.on === id && !run && !g.me.car && !g.busy && !g.duo?.bouts?.on && !g.duo?.coop?.on && !g.fight.on) { const p = spot(st.gates[0]), near = g.dist(g.who, p) < 5; if (st.on === 'bread' ? !v.wait : near) start(st, id); }
      if (st.dog && o.on === id && !g.busy && !g.duo?.on) sniff(st, v, id);
    }
    // a secret is met, not listed: whoever stands there at the right time has begun it
    if (!g.busy && !g.duo?.bouts?.on && !g.duo?.coop?.on) for (const q of QUESTS) { if (!q.secret || o.all[q.id]) continue; const st = q.steps[0]; if ((!st.night || g.sky.night > 0.7) && !g.me.car && !g.indoors && g.dist(g.who, spot(st.at)) < st.r) Q.take(q.id); }
  });
  function wait(st, id, d) {
    const ok = (!st.night || g.sky.night > 0.7) && !g.me.car && !g.busy && g.dist(g.who, spot(st.at)) < st.r && (g.me.v ?? 0) < 0.15 && !g.me.m?.air; const was = still; still = ok ? still + d : 0;
    if (still > 0) hud.meter({ label: say('ساكت…'), value: Math.min(1, still / st.s) }); else if (was > 0) hud.meter(null);
    if (still >= st.s) { hud.meter(null); if (st.stat) g.grow.count(st.stat); if (st.show) g.wonder?.(st.show); next(id); }
  }
  function start(st, id) { run = { st, id, i: st.on === 'bread' ? 0 : 1, left: st.s, gate: null }; gate(); sound.play('ring', { f: 880 }); hud.toast('يلا!', 'good', 1200); g.freeGoal(); }
  function gate() { run.gate?.remove(); const l = run.st.gates, p = spot(l[run.i]), b = run.i ? spot(l[run.i - 1]) : [g.me.x, g.me.z]; run.gate = g.prop('gate', { x: p[0], z: p[1], yaw: Math.atan2(p[0] - b[0], p[1] - b[1]), w: 5, on: true }); }
  function race(dt) {
    const { st, id } = run, l = st.gates; if (step(id) !== st || own().on !== id) return stopRun(); if (g.busy) return;
    const easy = g.settings.get().assist === 'easy'; if (!easy) run.left -= dt; hud.meter({ label: `${l.length > 1 ? `${num(run.i)}/${num(l.length - 1)} · ` : ''}${easy ? 'بلا وقت' : `${num(Math.max(0, Math.ceil(run.left)))} ث`}`, value: easy ? run.i / l.length : Math.max(0, run.left / st.s), tone: run.left < 10 ? 'bad' : '' });
    if (g.me.car) { const v = own().all[id]; stopRun(); if (st.on === 'bread') { v.s = 0; begin(id); Q.refresh(); } return hud.toast('على الرجلين! نعيدها من البداية.', 'hint', 2600); }
    if (run.left <= 0) { const bread = st.on === 'bread', v = own().all[id]; stopRun(); sound.play('wrong'); if (bread) { v.s = 0; begin(id); Q.refresh(); } hud.toast(bread ? 'برد الصمون. العم حنّا عنده وجبة ثانية.' : g.her('خلص الوقت. ارجع للبوابة وجرّب مرة ثانية.'), 'hint', 3400); return g.freeGoal(); }
    const p = spot(l[run.i]); if (Math.hypot(g.me.x - p[0], g.me.z - p[1]) < 3.4) { run.i++; sound.play('pick'); if (run.i >= l.length) return next(id); gate(); g.freeGoal(); }
  }
  /** One's own dog knows. It runs ahead to the next place, and waits there. */
  function sniff(st, v, id) {
    const i = v.got.length, p = spot(st.spots[i]), dog = g.who === 'anji' ? 'husky' : 'snooki', a = g.actors[dog]; if (!p || !a || a.car || a.space !== g.space.name) return;
    const near = Math.hypot(g.me.x - p[0], g.me.z - p[1]); if (near > 26 || (sent.id === id && sent.i === i && g.time - sent.at < 14)) return;
    if (g.dist(dog, g.who) > 30) return; Object.assign(sent, { id, i, at: g.time }); a.follow = null; sound.play('bark');
    g.walk(dog, p[0] + 0.7, p[1] + 0.3, { speed: 3.4, near: 0.7, timeout: 10, honest: true }).catch(() => {}).finally(() => { if (g.dead || !g.freeOn) return; const back = () => !g.dead && g.freeOn && !a.waits && !a.car && !a.follow; if (!back()) return; a.h.stance('sit'); setTimeout(() => { if (back()) g.dogFollow(dog); }, 6000); });
  }
  const dispose = g.dispose; g.dispose = () => { stopRun(); remove(); dispose?.(); };
}
