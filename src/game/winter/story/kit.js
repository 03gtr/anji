/** Small tools the scenes share. */
import { route, pathLength } from '../world/map.js';
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { col, K } from '../world/batch.js';

/** A point so many metres along a way: [x, z, yaw]. */
export function along(path, d) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l || i === path.length - 1) { const t = l ? Math.min(1, d / l) : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])]; }
    d -= l;
  }
  return [path[0][0], path[0][1], 0];
}
export const way = (a, b) => { const P = (s) => (Array.isArray(s) ? s : SITES[s].road); return route(...P(a), ...P(b)); };
export const wayLength = pathLength;
/** Drives there and gets out: resolves when the player stands within `r` of the place, out of the car. */
export async function arrive(g, site, { r = 30, on = true, out = true } = {}) {
  const s = SITES[site];
  await g.until(() => g.dist(g.who, [s.x, s.z]) < s.r + r - 14 && (!g.me.car || Math.abs(g.me.car.d.v) < 14));
  if (out && g.me.car) { g.hud.toast(g.who === 'anji' ? 'وصلتي. وگّفي وانزلي.' : 'وصلت. وگّف وانزل.', 'hint', 3000); await g.until(() => !g.me.car); }
  void on;
}
/** Sits somebody on a bench: b = [lx, lz, yaw] in the site's frame, k −1 | 1 which end. */
export const BENCH = { path: ['garden', -5.4, 9.5, Math.PI / 2], pergola: ['garden', -12.3, -8.2, 0], church: ['church', -9, 8, 0], school: ['school', 11, 4, 0], squareL: ['meeting', -6.5, 1.5, 0.5], squareR: ['meeting', 6.5, 1.5, -0.5] };
export function benchSpot(name, k) {
  const [site, bx, bz, by] = BENCH[name], s = SITES[site], c = Math.cos(by), n = Math.sin(by);
  const [x, z] = local(s, bx + k * 0.4 * c + 0.03 * n, bz - k * 0.4 * n + 0.03 * c);
  return [x, z, s.yaw + by];
}
export async function sitOn(g, id, name, k, { walk = true } = {}) {
  const [x, z, yaw] = benchSpot(name, k), a = g.actors[id];
  if (walk) await g.walk(id, x + Math.sin(yaw) * 0.55, z + Math.cos(yaw) * 0.55, { near: 0.3, timeout: 9 });
  if (walk) { a.aim = { yaw, t: 0.5 }; await g.sleep(0.55); }
  Object.assign(a, { x, z, yaw, v: 0, goal: null, aim: null });
  a.y = g.space.height(x, z) + 0.05;
  a.h.pose('sit', { time: walk ? 0.8 : 0.01 });
  if (walk) await g.sleep(0.85);
}
export async function standUp(g, id) { const a = g.actors[id]; if (a.h.state.pose === 'stand') return; const yaw = a.yaw; a.h.pose('stand', { time: 0.7 }); await g.sleep(0.4); a.x += Math.sin(yaw) * 0.55; a.z += Math.cos(yaw) * 0.55; await g.sleep(0.35); }
export async function crouch(g, id, s = 1.3) { const a = g.actors[id]; a.v = 0; a.h.pose('crouch', { time: 0.45 }); await g.sleep(s); a.h.pose('stand', { time: 0.45 }); await g.sleep(0.4); }
/** A countdown the player can see: { s, label, tick(left) } → stop(). */
export function timer(g, s, label, onEnd) {
  let left = s, dead = false;
  const off = g.each((dt) => { if (g.paused || g.cinema || dead) return; left -= dt; g.hud.meter({ label: `${label} ${Math.max(0, Math.ceil(left)).toLocaleString('ar-IQ')}`, value: left / s, tone: left < s * 0.2 ? 'bad' : '' }); if (left <= 0) { stop(); onEnd?.(); } });
  function stop() { if (dead) return; dead = true; off(); g.hud.meter(null); }
  return { stop, get left() { return left; } };
}
export const easier = (g, e, n, h) => ({ easy: e, normal: n, hard: h })[g.settings.get().assist];
/** Sits somebody anywhere: a point, a facing. */
export async function sitAt(g, id, x, z, yaw, { walk = true, step = 0.6 } = {}) {
  const a = g.actors[id];
  if (walk) { await g.walk(id, x + Math.sin(yaw) * step, z + Math.cos(yaw) * step, { near: 0.3, timeout: 8 }); a.aim = { yaw, t: 0.45 }; await g.sleep(0.5); }
  Object.assign(a, { x, z, yaw, v: 0, goal: null, aim: null, follow: null }); a.y = g.space.floor(x, z);
  a.h.pose('sit', { time: walk ? 0.8 : 0.01 });
  if (walk) await g.sleep(0.85);
}
/** The same way, kept to the right-hand side. */
export const rightLane = (path, off = 1.9) => path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / l) * off, p[1] + ((b[0] - a[0]) / l) * off]; });
/** The part of a way between two distances. */
export function stretch(path, from, to, step = 14) { const out = []; for (let d = from; d < to; d += step) out.push(along(path, d).slice(0, 2)); out.push(along(path, to).slice(0, 2)); return out; }
/** Whether the player holds a phone or tablet: the words that teach a control name the one that is there. */
export const thumbs = (g) => g.hud.el.classList.contains('is-touch');
/** What each hand is called, said to him or to her. */
/** What somebody reads or is told in a quiet scene goes into their own book, and no notice of it stands in the picture. */
export const learns = (g, ...ids) => { for (const id of ids) if (!g.w.clues.includes(id)) g.w.clues.push(id); };
const SKILLS = {
  walk: (t) => (t ? ['حرّك العصا اللي عاليسار وامشِ', 'حرّكي العصا اللي عاليسار وامشي'] : ['W A S D حتى تمشي', 'W A S D حتى تمشين']),
  look: (t) => (t ? ['اسحب الشاشة بإصبعك حتى تباوع', 'اسحبي الشاشة بإصبعچ حتى تباوعين'] : ['اسحب الماوس حتى تباوع حواليك', 'اسحبي الماوس حتى تباوعين حواليچ']),
  act: (t) => (t ? ['من تقرب من شي يطلع زر باسمه: اضغطه', 'من تقربين من شي يطلع زر باسمه: اضغطيه'] : ['من تقرب من شي يطلع اسمه: اضغط E', 'من تقربين من شي يطلع اسمه: اضغطي E']),
  whistle: (t) => (t ? ['زر «نداء» يصفّر للكلاب', 'زر «نداء» يصفّر للكلاب'] : ['Q تصفّر للكلاب', 'Q تصفّرين للكلاب']),
  drive: (t) => (t ? ['«بنزين» و«بريك» عاليمين، والعصا للستيرن', '«بنزين» و«بريك» عاليمين، والعصا للستيرن'] : ['W بنزين، S بريك وراجع، A و D للستيرن', 'W بنزين، S بريك وراجع، A و D للستيرن']),
};
/**
 * One control, taught in the moment it is needed: the words stay until it has been done once, then go and never come back.
 * `done`: true once the player has done it. Not awaited by the scene: nobody is held up by a lesson. One that comes up while
 * another is still open is shown instead of it, and the older one again after it.
 */
const open1 = new WeakMap();
export function teach(g, ...steps) {
  g.safe((async () => {
    for (const [id, done] of steps) {
      const key = `know-${id}`; if (g.w.seen.includes(key)) continue;
      const all = open1.get(g) ?? open1.set(g, []).get(g), text = SKILLS[id](thumbs(g))[g.who === 'anji' ? 1 : 0], one = { text };
      all.push(one); g.hud.teach(text);
      try { await g.until(done); } finally { all.splice(all.indexOf(one), 1); g.hud.teach(all.at(-1)?.text ?? null); }
      if (!g.w.seen.includes(key)) g.w.seen.push(key);
      await g.sleep(0.5);
    }
  })());
}
/** Has walked / looked about, counted from now. */
export const walked = (g, m = 4) => { let from = null; return () => { if (g.busy || g.paused) return false; const p = g.pos(g.who); from ??= p; return g.dist(g.who, from) > m; }; };
export const looked = (g, r = 0.7) => { let sum = 0, was = null; return () => { if (g.busy || g.paused || g.cam.directed) return (was = null), false; const y = g.cam.state.yaw; if (was !== null) sum += Math.abs(Math.atan2(Math.sin(y - was), Math.cos(y - was))); was = y; return sum > r; }; };

/** Behind a black picture, and then the hands and the camera are the player's own. */
export const open = (g, set) => g.black(async () => { g.goal(null); await set(); if (!g.indoors) g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw); });
/** A lantern on an iron hook in the garden, or beside the road. */
export function hook(g, [x, z], { on = false, yaw = 0, s = 1.1, bare = false } = {}) {
  const y = g.space.floor(x, z), iron = col('#2b2a2c');
  const post = g.build((b, f) => { b.box(f, 0, 0, 0.05, 0.05, 0, 1.75, iron, K.metal); b.box(f, 0.15, 0, 0.32, 0.035, 1.72, 1.755, iron, K.metal); }, { x, z, yaw });
  const lamp = () => g.prop('lantern', { x: x + Math.cos(yaw) * 0.27, z: z - Math.sin(yaw) * 0.27, y: y + 1.2, yaw, on, s });
  let l = bare ? null : lamp();
  return { at: [x, z], hang() { l ??= lamp(); }, light(v = true) { on = v; l?.set({ on: v }); }, remove() { post.remove(); l?.remove(); } };
}
/** Something that does not like to be shaken, on a car: braking hard, turning fast and bumps wear it down; `slip` is what happens when it has had enough. */
export async function carry(g, { label, car, goal, until, slip }) {
  let left = 1, was = 0;
  const off = g.each((dt) => {
    const d = car().d; if (g.paused || g.busy || g.car !== car()) { was = d.v; return; }
    const hard = Math.max(0, Math.abs(d.v - was) / Math.max(dt, 1 / 120) - easier(g, 11, 7.5, 5.5)), turn = Math.max(0, Math.abs(d.steer * d.v) - easier(g, 6, 4, 3)); was = d.v;
    left = Math.max(0, Math.min(1, left + dt * 0.03 - dt * Math.min(0.5, hard * 0.05 + turn * 0.09)));
    g.hud.meter({ label, value: left, tone: left < 0.3 ? 'bad' : 'good' });
  });
  try {
    for (;;) { goal(); await Promise.race([g.until(until), g.until(() => left <= 0)]); if (left > 0) return; g.sound.play('hit', { v: 1 }); await slip(); left = 1; }
  } finally { off(); g.hud.meter(null); }
}

/** Several things to do in whatever order: [{ id, at, label, go(n) }]. `goal(left, done)` says what is left. */
export async function doAll(g, things, goal, { space, r = 2 } = {}) {
  const left = [...things];
  while (left.length) {
    goal(left, things.length - left.length);
    const hit = await Promise.race(left.map((t) => g.use({ id: t.id, at: t.at, r: t.r ?? r, label: t.label, ...(space ? { space } : {}) }).then(() => t)));
    for (const t of left) g.drop(t.id);
    left.splice(left.indexOf(hit), 1);
    await hit.go?.(things.length - left.length);
  }
  g.goal(null);
}

/**
 * A flame carried by hand. It is taken where one burns, lives so many seconds, fewer for somebody who runs, and gives itself
 * to each thing it reaches; whatever is lit can light the next. { from, to: [{ at, lit() }], s, take, light, goal(n), again, hints }
 */
export async function carryFlame(g, { from, to, s = 17, take, light, goal, again, hints, space, r = 2 }) {
  const full = easier(g, s * 1.8, s, s * 0.72), left = [...to], fires = [from];
  let life = 0;
  const off = g.each((dt) => {
    if (life <= 0 || g.busy || g.paused) return;
    const v = g.me.real ?? g.me.v;
    life = Math.max(0, life - dt * (v > 2.4 ? 3.4 : v > 0.3 ? 1 : 0.5));
    g.hud.meter(life ? { label: 'الشعلة', value: life / full, tone: life < full * 0.28 ? 'bad' : '' } : null);
  });
  const near = (l, f) => [...l].sort((a, b) => g.dist(g.who, f(a)) - g.dist(g.who, f(b)))[0];
  try {
    let out = false;
    while (left.length) {
      if (life <= 0) {
        const [x, z] = near(fires, (f) => f);
        g.goal(out ? again : take, [x, z], hints);
        await g.use({ id: 'flame', at: [x, z], r, label: take, ...(space ? { space } : {}) });
        g.sound.play('click'); life = full;
      }
      g.goal(goal(to.length - left.length), () => near(left, (t) => t.at)?.at, hints);
      const hit = await Promise.race([...left.map((t, i) => g.use({ id: `lit-${i}`, at: t.at, r, label: light, ...(space ? { space } : {}) }).then(() => t)), g.until(() => life <= 0).then(() => null)]);
      left.forEach((t, i) => g.drop(`lit-${i}`));
      if (hit) { left.splice(left.indexOf(hit), 1); fires.push(hit.at); life = full; g.sound.play('clue'); await hit.lit(to.length - left.length); } else { out = true; g.sound.play('wrong'); }
    }
  } finally { off(); g.hud.meter(null); }
  g.goal(null);
}
