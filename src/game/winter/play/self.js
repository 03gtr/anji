/**
 * Whose device this is, and what that means in a story. The story is one, and it is written with a lead: a morning of
 * Ryan's, an evening of Anji's. The hands, though, are always the player's own: on her device Anji is played, on his Ryan,
 * whoever a scene is about. Where the two differ the lead comes along beside the one who is played (they are «tied»), does
 * and says what is written, and nothing of the story changes.
 *
 * Where somebody is written to be elsewhere, the player walks along unseen: beside the lead while hands are free, and out
 * of the picture while the scene speaks, so the scene looks as it always did.
 *
 * g.self: 'ryan' | 'anji' | null (nobody was named: then the lead is the one who is played, as before).
 */
import { toHer, toHim } from './speech.js';

/** Scenes in which one of the two is written to be somewhere else, from beginning to end. */
export const ELSEWHERE = { anji: ['dawn', 'market', 'dark', 'storm', 'count', 'jojo'], ryan: ['boxes', 'chain'] };
export const LEAD = { dawn: 'ryan', back: 'ryan', lanterns: 'ryan', boot: 'ryan', market: 'ryan', dark: 'ryan', storm: 'ryan', count: 'ryan', jojo: 'ryan', weight: 'anji', prints: 'anji', here: 'ryan', feast: 'anji', newyear: 'ryan', boxes: 'anji', chain: 'anji', calm: 'anji' };
const TITLES = { 'القرار إلچ': 'القرار لأنجي', 'منين تبدين؟': 'منين تبدي أنجي؟', 'شلون تحبيها؟': 'شلون تحبها أنجي؟' };
const UNSEEN = { anji: 'هاي حچاية ريان. تمشين وياه خطوة بخطوة، وهو ما يشوفچ.', ryan: 'هاي حچاية أنجي. تمشي وياها خطوة بخطوة، وهي ما تشوفك.' };

export function addSelf(g, self = null) {
  const { actors, hud } = g;
  let told = null, veiled = null, late = false, asked = false;
  g.self = null; g.lead = g.who; g.split = false; g.unseen = false;
  Object.defineProperty(g, 'star', { get: () => actors[g.lead] });
  /** The one who is played and the one the scene is about are two, and go together. `g.split`: a scene keeps them apart for a while. */
  Object.defineProperty(g, 'tied', { get: () => Boolean(g.running && g.self && g.lead !== g.who && !g.split) });
  const absent = () => ELSEWHERE[g.who]?.includes(g.running);

  const setWho = g.setWho;
  /** Names the lead. Who is played is the device's own person, where it has one. */
  g.setWho = (id) => { g.lead = id; g.split = false; setWho(g.self ?? id); g.unseen = g.tied && absent(); };
  /** The device was given to somebody, or changed hands: whatever is going on goes on with the right one. */
  g.setSelf = (id) => {
    if (id !== null && id !== 'ryan' && id !== 'anji') return;
    if (g.self === id) return;
    g.self = id; if (!id) return;
    if (g.inMenu) { const w = g.w.who; g.setWho(g.lead); g.w.who = w; } else late = true;
  };
  /** The settings are a page, and a page holds the hands; so may a car, or somebody on the way. It is done as soon as nothing does. */
  const take = () => {
    if (g.inMenu || g.busy || g.paused) return;
    if (g.running) { if (late && !g.me.car) { late = false; if (g.who !== g.self) g.setWho(g.lead); } return; }
    late = false; if (!g.freeOn || !g.self || g.who === g.self || g.duo?.on || g.moving) return void (asked = false);
    if (!g.me.car) g.switchTo(g.self); else if (!asked) { asked = true; g.switchTo(g.self); } // says, once, to get out first
  };

  /** Where the one beside belongs: the lead follows the hands, and when the scene takes over, the hands follow the lead. */
  g.tieOf = (a) => {
    if (!g.tied || a.car) return null;
    if (a.id === g.lead) return g.busy || a.h.state.pose === 'heavy' ? null : { of: g.who, side: 0.95, back: 0.4, gap: 1.7 };
    return a.id === g.who && g.busy ? { of: g.lead, side: 0.95, back: 0.5, gap: 2.6 } : null;
  };
  const far = () => { const m = g.me, l = g.star; return !m.car && !l.car && l.space !== 'away' && (m.space !== l.space || (g.busy > 0 && !g.paused && Math.hypot(m.x - l.x, m.z - l.z) > 30)); }; // while hands are free it is the lead who catches up
  /** Beside the lead at once, where the scene has just put them or left the other one far away. */
  function bring() {
    if (!g.tied || !far() || g.star.space !== g.space.name) return;
    const l = g.star, s = Math.sin(l.yaw), c = Math.cos(l.yaw);
    put(g.who, l.x + c * 0.95 - s * 0.35, l.z - s * 0.95 - c * 0.35, l.yaw);
    g.unseen = true;
  }
  const put = g.put;
  g.put = (id, ...a) => { put(id, ...a); if (g.tied && id === g.who) g.unseen = absent(); };
  const settle = g.settle;
  g.settle = (x, z) => { if (g.tied) { const [mx, mz] = g.pos(g.who); bring(); if (x === mx && z === mz) [x, z] = g.pos(g.who); } settle(x, z); };
  g.each(() => {
    take(); bring();
    // out of the picture while the scene is told
    const v = g.tied && g.unseen && g.cinema > 0 ? g.me : null;
    if (veiled && veiled !== v) { veiled.hidden = false; veiled = null; }
    if (v) { veiled = v; v.hidden = true; v.root.visible = false; }
    if (g.tied && g.unseen && told !== g.running && !g.busy && !g.paused) { told = g.running; hud.toast(UNSEEN[g.who], 'hint', 6000); }
    if (!g.running) told = null;
  });

  // ── in and out of cars: whoever is played has the wheel, the lead sits beside ──
  const enter = g.enter, leave = g.leave, dogsOf = g.dogsOf;
  g.enter = async (id, car, seat = 'driver', o = {}) => {
    if (!g.tied || ![g.who, g.lead].includes(id)) return enter(id, car, seat, o);
    const me = g.me, l = g.star, c = g.cars[car];
    if (me.car === c) return undefined;
    bring(); // from wherever the scene left the other one
    await enter(g.who, car, 'driver', o);
    if (g.tied && !l.car && l.space === me.space) await enter(g.lead, car, 'front', { quick: true });
    return undefined;
  };
  g.leave = (id = g.who, o) => leave(g.tied && id === g.lead && actors[id].car && actors[id].car === g.me.car ? g.who : id, o);
  /** Her dog is with her, his with him; the lead's come along with the two of them. */
  g.dogsOf = (id) => (g.tied && id === g.who ? [...new Set([...dogsOf(g.lead), ...(g.unseen ? [] : dogsOf(g.who))])] : dogsOf(id));

  // ── what the player reaches is done by the one it is written for ──
  const use = g.use;
  g.use = async (t) => {
    await use(t);
    const l = g.star;
    if (!g.tied || t.car || l.car || l.h.state.pose === 'sit') return;
    const p = typeof t.at === 'function' ? t.at() : t.at; if (!p) return;
    const near = Math.min(1.1, (t.r ?? 1.7) * 0.75);
    if (g.dist(g.lead, p) <= near + 0.4) return;
    const free = g.hold(); try { await g.walk(g.lead, p[0], p[1], { speed: 2.6, near, timeout: 4, honest: true }); } finally { free(); }
  };

  // ── words to the player ──
  g.her = (t) => (!t ? t : g.who === 'anji' ? toHer(t) : g.self === 'ryan' && g.running && g.lead === 'anji' ? toHim(t) : t);
  const choose = g.choose, goal = g.goal;
  g.choose = (list, o = {}) => choose(list, g.self && g.running && g.lead !== g.who ? { ...o, title: TITLES[o.title] ?? (o.title || (g.lead === 'ryan' ? 'شيگول ريان؟' : 'شتگول أنجي؟')) } : o);
  g.goal = (t, at, hint) => (g.self === 'ryan' && g.lead === 'anji' && g.running ? goal(toHim(t), at, hint && [hint].flat().map(toHim)) : g.self === 'anji' && g.lead === 'ryan' && g.running ? goal(toHer(t), at, hint && [hint].flat().map(toHer)) : goal(t, at, hint));
  const toast = hud.toast;
  hud.toast = (t, kind, ms) => toast(kind === 'hint' && g.self && g.running && g.lead !== g.who ? (g.self === 'anji' ? toHer : toHim)(t) : t, kind, ms);
  const run = g.run;
  g.run = async (fn, name) => { g.split = false; g.unseen = false; try { return await run((x) => { if (LEAD[name] && (g.lead !== LEAD[name] || g.who !== (g.self ?? LEAD[name]))) g.setWho(LEAD[name]); else g.unseen = g.tied && absent(); return fn(x); }, name); } finally { if (!g.running) { g.split = false; g.unseen = false; g.lead = g.who; } } };
  g.setSelf(self);
}
