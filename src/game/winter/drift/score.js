/**
 * What a slide is worth. Not the angle alone: how far the back is out, how fast, how near to the good line, how long without
 * a break and how calmly, and only while the car really goes round the track. Touching the wall gives nothing and breaks the
 * chain; what was already put away stays. The same measure for both of them, on every device. Pure.
 */
import { HALF, LENGTH, ahead, near, zoneAt, ZONES } from './track.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), D = 180 / Math.PI;
/** Under 9° it is only driving; 20° to 45° is the slide one wants; past 62° it is a spin. */
export const angleWorth = (deg) => (deg < 9 ? 0 : deg < 20 ? 0.35 + ((deg - 9) / 11) * 0.65 : deg <= 45 ? 1 : deg <= 62 ? 1 - ((deg - 45) / 17) * 0.7 : 0);
export const speedWorth = (v) => clamp((v - 5) / 9, 0, 1.25);
export const LINK = 1.7, SAFE = 5, MOST = 2.5, GOALS = { easy: 900, normal: 1500, hard: 2400 };

/** `hot`: the corner that counts double, or -1. */
export function createScore({ hot = -1 } = {}) {
  const S = { put: 0, chain: 0, mult: 1, best: 0, angle: 0, held: 0, zone: -1, zones: ZONES.map(() => 0), hits: 0, offs: 0, longest: 0, calm: 1, say: null };
  let quiet = 0, open = 0, s0 = null, steer = 0;
  const drop = (why) => { const had = S.chain > 30; S.chain = 0; S.mult = 1; S.held = 0; quiet = open = 0; if (had) S.say = why; };
  const bank = () => { if (S.chain > 0) { const v = Math.round(S.chain * S.mult); S.put += v; S.best = Math.max(S.best, v); S.say = v >= 60 ? ['put', v] : S.say; } S.chain = 0; S.mult = 1; S.held = 0; open = 0; };
  S.bank = bank; S.drop = () => drop('off');
  /** car: { x, z, v, side, bump, steer } of vehicles/drive.js. */
  S.step = (dt, car) => {
    S.say = null; const e = near(car.x, car.z), sp = Math.hypot(car.v, car.side); S.angle = sp > 3 ? Math.abs(Math.atan2(car.side, Math.abs(car.v))) * D : 0;
    const off = !e || Math.abs(e.d) > HALF + 0.9, went = e && s0 !== null ? ahead(s0, e.s) : 0; s0 = e ? e.s : null; S.zone = e ? zoneAt(e.s) : -1;
    if (car.bump > 1.2) { S.hits++; drop('hit'); return S; } if (off) { if (S.chain) S.offs++; drop('off'); return S; }
    // turning the wheel wildly is not control
    const jerk = Math.abs((car.steer ?? 0) - steer) / Math.max(dt, 0.004); steer = car.steer ?? 0; S.calm += (clamp(1.25 - jerk * 0.22, 0.55, 1) - S.calm) * Math.min(1, dt * 3);
    const along = clamp(went / Math.max(0.01, sp * dt), 0, 1), a = angleWorth(S.angle), v = speedWorth(sp);
    if (a > 0 && v > 0 && car.v > 0 && along > 0.25) {
      const q = ZONES[S.zone], line = 1.2 - Math.min(1, Math.abs(e.d / HALF - (q?.side ?? 0))) * 0.45;
      const n = 95 * a * v * line * S.calm * Math.min(1, along * 1.3) * (S.zone < 0 ? 0.3 : S.zone === hot ? 2 : 1) * dt; S.chain += n; if (S.zone >= 0) S.zones[S.zone] += n;
      S.held += dt; S.longest = Math.max(S.longest, S.held); S.mult = Math.min(MOST, 1 + Math.floor(S.held / 2.2) * 0.5); quiet = 0;
      if ((open += dt) >= SAFE) { const { held, mult } = S; bank(); Object.assign(S, { held, mult }); } // a long slide is put away as it goes: one touch never takes a whole lap
    } else if (S.chain > 0 && (quiet += dt) > LINK) bank();
    return S;
  };
  /** The end of a round: what is still open is put away. */
  S.end = () => { bank(); return { v: S.put, best: S.best, hits: S.hits, longest: Math.round(S.longest * 10) / 10 }; };
  return S;
}
/** Laps by the line: a lap is one when every quarter of it was driven, forward. */
export function createLap(from) {
  const L = { laps: 0, q: 0, s: null, back: 0 };
  L.step = (x, z) => { const e = near(x, z); if (!e) return false; const went = L.s === null ? 0 : ahead(L.s, e.s); L.s = e.s; if (Math.abs(went) > 20) return false; L.back = went < -0.01 ? L.back - went : went > 0.01 ? 0 : L.back; const d = (((e.s - from) % LENGTH) + LENGTH) % LENGTH; const q = Math.floor((d / LENGTH) * 4); if (q === L.q + 1) L.q = q; else if (q === 0 && L.q === 3) { L.q = 0; L.laps++; return true; } return false; };
  return L;
}
export const wrongWay = (lap) => lap.back > 12;
