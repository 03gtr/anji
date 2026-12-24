/**
 * How a body holds itself. Each pose writes joint angles (radians: x nod/forward, y turn, z tilt), the hips' height and
 * where the feet go; actors/human.js blends between them. Arms hang from the rest pose (a little out from the body), so
 * "down at the side" is z ≈ ∓0.22. Movements are kept small and human.
 */
const S = Math.sin;
const C = Math.cos;
const TAU = Math.PI * 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/**
 * Feet for walking and running. During its stance a foot travels backward exactly as fast as the body goes forward, so it
 * never slides on the ground; the cycle's length grows with speed.
 */
export function walkFeet(c, s, speed, dt) {
  const run = ease(2.1, 3.6, speed);
  const k = c.b.height / 1.86;
  const moving = ease(0.02, 0.5, speed);
  const stance = 0.62 - 0.26 * run;
  const cycle = (0.75 + 0.5 * Math.min(speed, 2)) * k * (1 - run) + (1.5 + 0.3 * speed) * k * run; // metres per two steps
  s.phase = (s.phase + (speed * dt) / Math.max(0.35, cycle)) % 1;
  if (speed < 0.04) s.phase += ((s.phase < 0.25 || s.phase > 0.75 ? Math.round(s.phase) : 0.5) - s.phase) * Math.min(1, dt * 4);
  c.phase = s.phase; c.run = run; c.moving = moving;
  const half = (cycle * stance) / 2;
  for (let i = 0; i < 2; i++) {
    const p = (s.phase + (i ? 0.5 : 0)) % 1;
    let z, y = 0, pit = 0;
    if (p < stance) {
      const u = p / stance;
      z = half - u * 2 * half;
      pit = -0.32 * (1 - ease(0, 0.16, u)) * (1 - run * 0.6) + 0.62 * ease(0.66, 1, u);
      y = 0.052 * ease(0.66, 1, u);
    } else {
      const u = (p - stance) / (1 - stance);
      const e = u * u * (3 - 2 * u);
      z = -half + e * 2 * half;
      y = (0.05 + 0.055 * (1 - run) + 0.2 * run) * S(u * Math.PI) ** 0.9 + 0.052 * (1 - ease(0, 0.4, u));
      pit = 0.62 * (1 - ease(0, 0.55, u)) - 0.32 * ease(0.6, 1, u) * (1 - run * 0.6) + run * 0.5 * S(u * Math.PI);
    }
    const x = (i ? -1 : 1) * c.b.hipX * (1.05 - 0.38 * moving);
    c.feet[i].set(x, c.b.ankle + y * moving, -0.018 + z * moving);
    c.pitch[i] = pit * moving;
  }
}

const breathe = (c, k = 1) => { const b = S(c.t * 1.45) * 0.014 * k; c.add('chest', -b); c.add('clavL', 0, 0, b * 0.8); c.add('clavR', 0, 0, -b * 0.8); c.add('neck', b * 0.6); };
const armsDown = (c, l = 0, r = 0) => {
  const z = c.kind !== 'anji' ? 0.17 : 0.2;
  c.set('armL', l, 0, -z); c.set('armR', r, 0, z);
  c.set('foreL', -0.2, 0, -0.02); c.set('foreR', -0.2, 0, 0.02);
  c.set('fingL', 0, 0, -0.18); c.set('fingR', 0, 0, 0.18);
};

export const POSES = {
  stand: {
    walks: true,
    apply(c) {
      const m = c.moving, r = c.run, a = c.phase * TAU;
      armsDown(c);
      breathe(c, 1 - 0.5 * m);
      // weight shifts slowly from one leg to the other when nobody is going anywhere
      const w = S(c.t * 0.37) * (1 - m);
      c.hipsX = 0.016 * w - 0.014 * C(a) * m * (1 - r);
      c.add('hips', 0, 0, -0.022 * w); c.add('spine', 0, 0, 0.03 * w);
      const bob = S(a * 2 + 0.6);
      c.hipsY = -0.012 - m * (0.024 - 0.016 * bob) * (1 - r) - r * (0.062 - 0.036 * S(a * 2 - 0.9));
      c.add('hips', 0.03 * m + 0.1 * r, -0.1 * C(a) * m, 0.035 * S(a) * m * (1 - r * 0.5));
      c.add('spine', 0.02 * m + 0.1 * r, 0.09 * C(a) * m, 0);
      c.add('chest', 0, 0.12 * C(a) * m, -0.03 * S(a) * m);
      c.add('neck', -0.03 * m - 0.1 * r, -0.09 * C(a) * m, 0);
      const sw = (0.36 + 0.42 * r) * m * C(a);
      c.add('armL', sw - 0.05 * m); c.add('armR', -sw - 0.05 * m);
      c.add('foreL', -(0.16 + 1.25 * r) * m + Math.min(0, sw) * 0.55); c.add('foreR', -(0.16 + 1.25 * r) * m + Math.min(0, -sw) * 0.55);
      c.add('spine', 0, 0, -c.turn * 0.05 * m);
      c.add('hair', 0.06 * S(a * 2) * m + 0.12 * r, 0, 0.05 * S(a) * m);
      c.splay = 0.13 * (1 - m) + 0.05;
    },
  },
  /** On a bench or a low wall (seat at 0.46 m). */
  sit: {
    grounded: false,
    apply(c) {
      armsDown(c, -0.52, -0.5);
      breathe(c);
      c.set('foreL', -0.82, 0.34, 0); c.set('foreR', -0.86, -0.38, 0);
      c.hipsY = 0.5 - c.b.hips + 0.055; c.hipsZ = -0.02;
      c.add('hips', -0.1); c.add('spine', 0.12); c.add('chest', 0.06); c.add('neck', -0.03);
      for (let i = 0; i < 2; i++) (c.feet[i].set((i ? -1 : 1) * c.b.hipX * 1.2, c.b.ankle, 0.42 * (c.b.height / 1.86) + (i ? 0.05 : 0)), (c.pitch[i] = 0));
      c.splay = 0.12;
    },
  },
  /** At the wheel: both hands on it, turning with it. */
  drive: {
    grounded: false,
    apply(c) {
      armsDown(c, -0.9, -0.9);
      breathe(c, 0.6);
      c.hipsY = 0.31 - c.b.hips; c.hipsZ = 0;
      c.add('hips', -0.34); c.add('spine', 0.1); c.add('chest', 0.06); c.add('neck', 0.14);
      c.add('chest', 0, 0.05 * c.wheel, -0.03 * c.wheel);
      for (let i = 0; i < 2; i++) (c.feet[i].set((i ? -1 : 1) * 0.13, 0.16, 0.74 * (c.b.height / 1.86)), (c.pitch[i] = -0.5));
      c.set('fingL', 0.5, 0, 0.3); c.set('fingR', 0.5, 0, -0.3);
    },
    hands(c, side, out) {
      const k = side === 'L' ? 1 : -1;
      const a = c.wheel * 0.9 + (k > 0 ? 0.25 : Math.PI - 0.25);
      const r = 0.165;
      out.set(C(a) * r, 0.83 + S(a) * r * 0.88, 0.47 - S(a) * r * 0.42);
    },
  },
  ride: {
    grounded: false,
    apply(c) {
      armsDown(c, -0.55, -0.55);
      breathe(c);
      c.set('foreL', -0.8, 0.4, 0); c.set('foreR', -0.8, -0.4, 0);
      c.hipsY = 0.31 - c.b.hips;
      c.add('hips', -0.34); c.add('spine', 0.1); c.add('chest', 0.05); c.add('neck', 0.14);
      for (let i = 0; i < 2; i++) (c.feet[i].set((i ? -1 : 1) * 0.12, 0.15, 0.7 * (c.b.height / 1.86)), (c.pitch[i] = -0.35));
    },
  },
  /** Down on one knee beside a dog. */
  crouch: {
    grounded: false,
    apply(c) {
      armsDown(c, -0.7, -0.35);
      breathe(c);
      c.set('foreL', -0.75, 0.2, 0); c.set('foreR', -0.5, 0, 0);
      c.hipsY = 0.36 * (c.b.height / 1.86) - c.b.hips + 0.07; c.hipsZ = -0.06;
      c.add('hips', 0.06); c.add('spine', 0.22); c.add('chest', 0.14); c.add('neck', -0.2);
      c.feet[0].set(c.b.hipX * 1.25, c.b.ankle, 0.27); c.pitch[0] = 0;
      c.feet[1].set(-c.b.hipX * 1.15, c.b.ankle + 0.045, -0.3); c.pitch[1] = 0.95;
    },
  },
  /** Head down, arms close: the pose for hard news. */
  heavy: {
    walks: true,
    apply(c) {
      POSES.stand.apply(c);
      c.add('spine', 0.05); c.add('chest', 0.07); c.add('neck', 0.13); c.add('head', 0.1);
      c.add('clavL', 0, 0.08, 0.03); c.add('clavR', 0, -0.08, -0.03);
      c.set('armL', -0.32, 0.1, -0.22); c.set('armR', -0.34, -0.1, 0.24);
      c.set('foreL', -1.0, 0.62, 0); c.set('foreR', -1.05, -0.66, 0);
    },
  },
  gestures: {
    explain: { time: 1.6, apply(c, k, t) { c.add('armR', -0.5 * k, 0, -0.1 * k); c.add('foreR', -0.85 * k + 0.1 * S(t * 6) * k, -0.25 * k); c.add('fingR', -0.2 * k); c.add('head', 0.05 * k * S(t * 5)); } },
    open: { time: 1.8, apply(c, k) { c.add('armR', -0.4 * k, 0, -0.18 * k); c.add('armL', -0.4 * k, 0, 0.18 * k); c.add('foreR', -0.8 * k, 0.35 * k); c.add('foreL', -0.8 * k, -0.35 * k); } },
    nod: { time: 0.9, apply(c, k, t) { c.add('head', 0.16 * k * Math.abs(S(t * 7))); } },
    shake: { time: 1.1, apply(c, k, t) { c.add('head', 0.02, 0.2 * k * S(t * 9)); } },
    heart: { time: 2.2, apply(c, k) { c.add('armR', -0.42 * k, 0, 0.05 * k); c.add('foreR', -1.6 * k, -0.75 * k); c.add('neck', 0.05 * k); } },
    wave: { time: 1.7, apply(c, k, t) { c.add('armR', -0.3 * k, 0, -1.7 * k); c.add('foreR', -0.75 * k, 0, -0.5 * k + 0.3 * k * S(t * 10)); } },
    phone: { time: 2.4, apply(c, k) { c.add('armR', -0.55 * k); c.add('foreR', -1.25 * k, -0.3 * k); c.add('neck', 0.2 * k); } },
  },
};
