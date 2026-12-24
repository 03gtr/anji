/** Small tools the scenes share. */
import { route, pathLength } from '../world/map.js';
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';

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
