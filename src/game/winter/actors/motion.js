/**
 * How a player's body gets about: which gear it is in, when it leaves the ground, how it comes back to it. A state machine with
 * no DOM, no three.js and no clock of its own, so the same rules run in the game and in the tests.
 *
 *   on the ground: idle → start → walk → brisk → run → sprint → stop → idle, and pivot (turning right round at speed)
 *   off it:        jump → fall → land | tumble (a hard landing, a comic one, and up again), and vault (over something low)
 *
 * Ryan and Anji are two people: each has a gait of their own, in numbers here and in the way it is drawn (poses.js).
 */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Speeds in m/s, forces in m/s². `cadence`: steps for the same way; `sway`, `bounce`, `arms`, `lean`: how it looks. */
export const GAIT = {
  ryan: { walk: 1.6, brisk: 2.25, run: 4.3, sprint: 5.7, push: 11, brake: 10, turn: 8, up: 3.75, cadence: 1, sway: 0.75, bounce: 0.9, arms: 1.12, lean: 1.1, elbows: 0, tuck: 0.75 },
  anji: { walk: 1.5, brisk: 2.15, run: 4.0, sprint: 5.3, push: 12, brake: 11, turn: 9.5, up: 3.6, cadence: 1.13, sway: 1.45, bounce: 1.2, arms: 0.8, lean: 0.85, elbows: 0.22, tuck: 1.15 },
};
export const gaitOf = (id) => GAIT[id] ?? GAIT.ryan;
export const GRAVITY = 12.4;
/** A step this high is walked; more than that and there is nothing under the foot. */
export const DROP = 0.42, HARD = 7.4;
const COYOTE = 0.1, BUFFER = 0.14, REST = 0.16;
export const VAULT = { low: 0.3, high: 1.12, deep: 1.25, time: 0.62 };
export const LAND = { soft: 0.2, hard: 0.95 };

export const createMotion = () => ({ state: 'idle', t: 0, vy: 0, air: false, since: 9, ask: 0, off: 9, steady: 0, wind: 1, spent: false, vault: null, squat: 0, fell: 0, jumps: 0 });
const to = (m, state) => { if (m.state !== state) { m.state = state; m.t = 0; } };
/** Is the body its own master now: no jump, no blow, no roll that has to end first? */
export const free = (m) => !m.air && !m.vault && m.state !== 'tumble';

/**
 * One frame. `i`: { want 0…1 how far the stick is pushed, run, sprint, jump (pressed this frame), off: radians still to turn,
 * v: the speed now, y: where the feet are, under: the height that would hold them there, slow: 0…1 (tired, or a tight room), tame: no jumping here }.
 * Answers { speed: what the legs are after, push, brake, y, on: [what happened] }.
 */
export function advance(m, i, G, dt) {
  const on = [];
  m.t += dt; m.since += dt; m.ask = i.jump ? BUFFER : Math.max(0, m.ask - dt); m.squat = Math.max(0, m.squat - dt / 0.28);
  let y = i.y;

  if (m.vault) {
    const q = m.vault, k = clamp(m.t / VAULT.time, 0, 1);
    y = q.y0 + (q.y1 - q.y0) * k + Math.max(0, q.top + 0.12 - Math.max(q.y0, q.y1)) * Math.sin(k * Math.PI) ** 0.8;
    if (k >= 1) { m.vault = null; y = q.y1; m.squat = 0.5; m.since = 0; to(m, 'land'); on.push({ k: 'land', v: 2 }); }
    return { speed: q.v, push: G.push, brake: G.brake, y, on };
  }

  // ── off the ground ──
  if (m.air) {
    m.vy -= GRAVITY * dt; y += m.vy * dt; m.off += dt; m.fell = Math.max(m.fell, m.top - y);
    if (m.vy < 0 && m.state === 'jump') to(m, 'fall');
    if (m.vy <= 0 && y <= i.under) {
      const v = -m.vy; y = i.under; m.air = false; m.vy = 0; m.since = 0;
      m.squat = clamp(v / 6, 0.25, 1);
      to(m, v > HARD ? 'tumble' : 'land'); on.push({ k: m.state, v });
    } else return { speed: i.want * G.run, push: 2.2, brake: 0.6, y, on, air: true }; // in the air there is little to push against
  } else if (i.under < y - DROP) { m.air = true; m.vy = 0; m.off = 0; m.top = y; m.fell = 0; to(m, 'fall'); on.push({ k: 'edge' }); return { speed: i.want * G.run, push: 2.2, brake: 0.6, y, on, air: true }; } else { m.off = 9; y += (i.under - y) * (1 - Math.exp(-18 * dt)); }

  if (m.state === 'tumble') {
    if (m.t < LAND.hard) return { speed: m.t < 0.55 ? 1.6 : 0, push: G.push, brake: 5, y, on };
    to(m, 'idle'); on.push({ k: 'up' });
  }
  if (m.ask > 0 && !i.tame && m.since > REST) return { ...leap(m, i, G, y, on), y, on };

  // ── on it ──
  const w = clamp(i.want, 0, 1), slow = i.slow ?? 1, moving = w > 0.05;
  // wind: running flat out spends it, everything else gives it back; once out of it, it has to come back a good way first
  const flat = moving && i.run && i.sprint && slow >= 1 && !m.spent;
  m.wind = clamp(m.wind + (flat && i.v > G.run * 0.8 ? -dt / 6.5 : dt / (moving ? 11 : 5)), 0, 1);
  if (m.wind <= 0) (m.spent = true), on.push({ k: 'spent' }); else if (m.wind > 0.35) m.spent = false;
  m.steady = moving && !i.run && w > 0.92 && Math.abs(i.off) < 0.35 && slow >= 1 && !i.tame ? m.steady + dt : 0;
  const gear = !moving ? 'idle' : i.run && slow >= 1 ? (flat ? 'sprint' : 'run') : m.steady > 1.7 ? 'brisk' : 'walk';
  let speed = moving ? G[gear] * (gear === 'walk' || gear === 'run' ? w : 1) * slow : 0;
  // nobody runs sideways: right round at speed means braking first
  const round = Math.abs(i.off);
  if (moving) speed *= clamp(Math.cos(round) * 0.75 + 0.35, 0.05, 1);
  if (m.state === 'land' && m.t < LAND.soft) speed *= 0.72;
  else if (moving && round > 1.9 && i.v > 1.9) to(m, 'pivot');
  else if (m.state === 'pivot' && moving && round > 0.5 && m.t < 0.5) { /* until it faces the other way */ } else if (!moving) to(m, i.v > 0.35 ? 'stop' : 'idle');
  else to(m, i.v < speed * 0.55 && !['walk', 'brisk', 'run', 'sprint'].includes(m.state) ? 'start' : gear);
  return { speed, push: gear === 'walk' || gear === 'idle' ? G.push * 0.6 : G.push, brake: G.brake * (m.state === 'pivot' ? 1.7 : 1), y, on };
}

function leap(m, i, G) {
  m.ask = 0; m.air = true; m.off = 0; m.vy = G.up * (i.v > 2.4 ? 1.07 : 1); m.top = i.y; m.fell = 0; m.jumps++; to(m, 'jump');
  return { speed: i.v, push: 2.2, brake: 0.6, air: true, leapt: true };
}
/** A walker who has just run off an edge may still jump for a moment. */
export const late = (m) => m.air && m.state === 'fall' && m.off < COYOTE && m.ask > 0;
export function leapLate(m, G) { m.ask = 0; m.vy = G.up; m.off = COYOTE; to(m, 'jump'); }
/** Over something low: { y0, y1, top, v }. */
export function vault(m, q) { m.ask = 0; m.vault = q; m.air = false; m.vy = 0; to(m, 'vault'); }

/** Is the point inside a solid (grown by `pad`)? Pure, the shapes of engine/collide.js. */
export function within(s, x, z, pad = 0) {
  const dx = x - s.x, dz = z - s.z;
  if (s.r !== undefined) return dx * dx + dz * dz < (s.r + pad) ** 2;
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  return Math.abs(dx * c - dz * n) < s.w / 2 + pad && Math.abs(dx * n + dz * c) < s.d / 2 + pad;
}
/** The height that holds somebody at a point: the ground, or the top of something low enough to stand on. */
export function support(floor, solids, x, z, y) {
  let h = floor;
  for (const s of solids) if (s.h !== undefined && s.kind !== 'car' && s.h > h && s.h <= y + 0.1 && s.h - floor < 1.6 && within(s, x, z, 0.02)) h = s.top ?? s.h;
  return h;
}
/**
 * Something low right ahead, thin enough to go over and with room behind it: { x, z, y, top } where the feet come down, or null.
 * `clear(x, z)`: is there room to stand; `floor(x, z)`: the ground there.
 */
export function overWhat({ x, z, y, yaw, v }, solids, floor, clear) {
  const sx = Math.sin(yaw), sz = Math.cos(yaw), list = [...solids], reach = 0.75 + Math.min(0.55, v * 0.13);
  let s = null, a = 0;
  for (let d = 0.2; d <= reach + 0.3 && !s; d += 0.08) { s = list.find((q) => q.kind !== 'car' && q.kind !== 'rail' && q.h !== undefined && q.h > y + VAULT.low && within(q, x + sx * d, z + sz * d)) ?? null; a = d; }
  if (!s || s.h > y + VAULT.high) return null;
  let b = a; while (b - a <= VAULT.deep && within(s, x + sx * b, z + sz * b, 0.32)) b += 0.08;
  if (within(s, x + sx * b, z + sz * b, 0.3)) return null; // too deep to clear
  const px = x + sx * (b + 0.12), pz = z + sz * (b + 0.12), f = floor(px, pz);
  if (Math.abs(f - y) > 0.7 || !clear(px, pz)) return null;
  return { x: px, z: pz, y: f, top: s.h };
}
