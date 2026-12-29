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
  const cycle = ((0.75 + 0.5 * Math.min(speed, 2.4)) * k * (1 - run) + (1.5 + 0.3 * speed) * k * run) / (c.G?.cadence ?? 1); // metres per two steps
  s.phase = (s.phase + (speed * dt) / Math.max(0.35, cycle)) % 1;
  // standing, it waits in the middle of a step: one foot under the body, the other free to go first
  if (speed < 0.04) s.phase += ((s.phase < 0.56 ? 0.31 : 0.81) - s.phase) * Math.min(1, dt * 6);
  c.phase = s.phase; c.run = run; c.moving = moving;
  const half = (cycle * stance) / 2;
  for (let i = 0; i < 2; i++) {
    const p = (s.phase + (i ? 0.5 : 0)) % 1;
    let z, y = 0, pit = 0;
    if (c.stance) c.stance[i] = p < stance;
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

/** Whose walk it is: he goes from the shoulders and leans into it; she goes from the hips, quicker, lighter, elbows in. */
function character(c, m, r, a) {
  const G = c.G, sw = (0.36 + 0.42 * r) * m * C(a), k = G.arms - 1 + 0.3 * c.brisk;
  c.add('armL', sw * k, 0, -0.05 * G.elbows * m); c.add('armR', -sw * k, 0, 0.05 * G.elbows * m);
  c.add('foreL', -(G.elbows + 0.35 * c.brisk) * m * (1 - r)); c.add('foreR', -(G.elbows + 0.35 * c.brisk) * m * (1 - r));
  c.add('hips', 0, 0, 0.035 * S(a) * m * (G.sway - 1)); c.add('spine', 0, 0, -0.03 * S(a) * m * (G.sway - 1));
  c.add('chest', 0, 0.07 * C(a) * m * (1.2 - G.sway * 0.6), 0);
  c.hipsY += S(a * 2 - 0.4) * 0.011 * (G.bounce - 1) * m;
}
/** What moving does to a body: leaning into it, holding back, taking a bend, leaving the ground and meeting it again. */
function body(c, m, r) {
  const G = c.G, up = c.air, go = Math.max(-1, Math.min(1, c.push / 9)), q = c.squat;
  const lean = (go > 0 ? 0.17 : 0.1 * Math.max(m, 0.3)) * go * G.lean, bend = Math.max(-0.2, Math.min(0.2, c.bank * 0.017)) * (0.4 + 0.6 * r);
  c.add('hips', lean * 0.55, 0, -bend * 0.7); c.add('spine', lean * 0.45 + 0.03 * c.brisk, 0, -bend * 0.3); c.add('neck', -lean * 0.6, 0, bend * 0.6);
  if (go < 0) { c.hipsY += go * 0.05 * m; c.add('armL', -go * 0.12, 0, -go * 0.2); c.add('armR', -go * 0.12, 0, go * 0.2); } // braking sits back, arms out
  if (up > 0.001) {
    const rise = Math.max(-1, Math.min(1, c.vy / 3.6)), tuck = (1 - Math.abs(rise) * 0.55) * G.tuck, first = c.phase < 0.5 ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      const lead = G.tuck > 1 ? 0.7 : i === first ? 1 : 0.25, z = G.tuck > 1 ? -0.1 : i === first ? 0.24 : -0.22;
      c.feet[i].x += ((i ? -1 : 1) * c.b.hipX * 1.08 - c.feet[i].x) * up;
      c.feet[i].y += (c.b.ankle + (0.08 + 0.24 * lead * tuck) * 1 - c.feet[i].y) * up;
      c.feet[i].z += (z * (0.5 + 0.5 * tuck) - c.feet[i].z) * up;
      c.pitch[i] += ((rise > 0 ? 0.55 : 0.12) - c.pitch[i]) * up;
    }
    const open = (0.45 + 0.4 * (1 - rise)) * up;
    c.add('armL', -0.35 * up * (0.4 + rise * 0.6), 0, open * (G.tuck > 1 ? 1.15 : 0.8)); c.add('armR', -0.35 * up * (0.4 + rise * 0.6), 0, -open * (G.tuck > 1 ? 1.15 : 0.8));
    c.add('foreL', -0.45 * up); c.add('foreR', -0.45 * up);
    c.add('hips', 0.06 * up); c.add('spine', (0.1 - 0.12 * rise) * up); c.add('neck', (0.12 - 0.1 * rise) * up); c.add('hair', -0.25 * rise * up);
  }
  if (c.guard > 0.001) { // gloves up before the face, elbows in, knees soft
    const w = c.guard; for (const [k, d] of [['L', 1], ['R', -1]]) { c.add(`arm${k}`, -0.72 * w, 0, 0.16 * d * w); c.add(`fore${k}`, -1.75 * w, -0.35 * d * w, 0); }
    c.hipsY -= 0.045 * w; c.add('hips', 0.06 * w); c.add('spine', 0.1 * w); c.add('neck', 0.06 * w);
  }
  if (q > 0.001) {
    const e = S(Math.min(1, q) * Math.PI * 0.5);
    c.hipsY -= 0.2 * e * (c.b.height / 1.86); c.hipsZ -= 0.05 * e;
    c.add('hips', 0.24 * e); c.add('spine', 0.14 * e); c.add('neck', -0.22 * e); c.add('armL', -0.25 * e, 0, 0.35 * e); c.add('armR', -0.25 * e, 0, -0.35 * e); c.add('foreL', -0.35 * e); c.add('foreR', -0.35 * e);
  }
}

/** 0 → 1 between `from` and `a`, held until `b`, back to 0 at `end`. */
const arc = (t, a, b, end, from = 0) => ease(from, a, t) * (1 - ease(b, end, t));
/** One arm straight out from the shoulder with the body turning behind it; the other stays before the chin. */
function strike(c, side, k, power = 1, high = 0) {
  const d = side === 'L' ? 1 : -1, other = side === 'L' ? 'R' : 'L';
  c.add(`arm${side}`, (-1.42 + high) * k, 0, 0.16 * d * k); c.add(`fore${side}`, 0.16 * k + high * 0.6 * k); c.add(`clav${side}`, 0, -0.22 * d * k);
  c.add(`arm${other}`, -0.6 * k, 0, -0.12 * d * k); c.add(`fore${other}`, -1.7 * k);
  c.add('chest', 0, -0.34 * d * power * k); c.add('hips', 0.05 * power * k, -0.12 * d * power * k); c.add('spine', 0.06 * power * k); c.hipsZ += 0.05 * power * k;
}
function guardArms(c, w) { for (const [k, d] of [['L', 1], ['R', -1]]) { c.add(`arm${k}`, -0.7 * w, 0, 0.14 * d * w); c.add(`fore${k}`, -1.7 * w, -0.3 * d * w); } }
/** The whole body round itself, feet and all: `u` turns. */
function whirl(c, u) {
  const a = u * TAU; if (u <= 0 || u % 1 === 0) return; // looking ahead again
  c.add('hips', 0, a); const s = S(a), q = C(a);
  for (let i = 0; i < 2; i++) { const f = c.feet[i], x = f.x, z = f.z; f.x = x * q + z * s; f.z = -x * s + z * q; f.y += 0.05 * Math.abs(S(a + i * 1.5)); c.loose[i] = true; }
  c.yaw = a;
}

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
      if (c.G) (character(c, m, r, a), body(c, m, r));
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
    /** Over it goes and up again: a fall that ends in a laugh. `own`: it keeps its own time. */
    tumble: { time: 1.15, own: true, apply(c, _, t) {
      const u = clamp01(t / 0.5), over = u * u * (3 - 2 * u), rise = ease(0.55, 1.1, t), low = ease(0, 0.12, t) * (1 - rise);
      c.spin = over >= 1 ? 0 : over * TAU; c.spinY = 0.3;
      c.hipsY -= 0.62 * low * (c.b.height / 1.86); c.add('hips', 0.5 * low); c.add('spine', 0.55 * low); c.add('chest', 0.3 * low); c.add('neck', 0.35 * low * (1 - over));
      c.add('armL', -1.0 * low, 0, 0.1); c.add('armR', -1.0 * low, 0, -0.1); c.add('foreL', -1.3 * low); c.add('foreR', -1.3 * low);
      c.add('head', 0, 0.28 * S(t * 16) * ease(0.6, 0.75, t) * (1 - ease(0.95, 1.15, t))); // shakes the snow out of the hair
      c.loose[0] = c.loose[1] = over < 1;
    } },
    /** One hand down, both legs to the side. */
    vault: { time: 0.62, own: true, apply(c, _, t) {
      const k = S(clamp01(t / 0.62) * Math.PI);
      for (let i = 0; i < 2; i++) { c.feet[i].set((i ? -0.1 : 0.12) - 0.34 * k, c.b.ankle + 0.42 * k + (i ? 0.06 * k : 0), 0.12 - (i ? 0.2 : 0) * k); c.pitch[i] = 0.3 * k; c.loose[i] = true; }
      c.add('hips', 0.32 * k, 0, 0.42 * k); c.add('spine', 0.12 * k, 0, -0.3 * k); c.add('armL', -0.2 * k, 0, 0.5 * k); c.add('armR', -0.1 * k, 0, -1.0 * k); c.add('foreR', -0.4 * k);
    } },
    // ── sparring, all of it with soft gloves: quick out, slower back, and the whole body behind it ──
    jab: { time: 0.36, own: true, apply(c, _, t) { strike(c, 'L', arc(t, 0.11, 0.17, 0.36), 1); } },
    cross: { time: 0.4, own: true, apply(c, _, t) { strike(c, 'R', arc(t, 0.12, 0.18, 0.4), 1.25); } },
    flourish: { time: 0.64, own: true, apply(c, _, t) { const wind = arc(t, 0.08, 0.1, 0.2), k = arc(t, 0.2, 0.3, 0.64, 0.08); c.hipsY -= 0.09 * wind; c.add('hips', 0.1 * wind); strike(c, 'R', k, 1.1, -0.55); c.hipsY += 0.05 * k; } },
    heavy: { time: 0.88, own: true, apply(c, _, t) {
      const back = arc(t, 0.2, 0.28, 0.38), k = arc(t, 0.37, 0.48, 0.88, 0.27);
      c.add('chest', 0, -0.75 * back, 0); c.add('hips', 0, -0.25 * back, 0); c.add('armR', 0.75 * back, 0, -0.55 * back); c.add('foreR', -1.5 * back); c.hipsZ -= 0.05 * back; c.hipsY -= 0.04 * back;
      strike(c, 'R', k, 1.9); c.hipsZ += 0.12 * k; c.hipsY -= 0.05 * k;
    } },
    /** Under it and to the side. */
    dodge: { time: 0.44, own: true, apply(c, _, t) { const k = arc(t, 0.1, 0.24, 0.44); c.hipsY -= 0.2 * k * (c.b.height / 1.86); c.add('hips', 0.2 * k, 0, 0.22 * k); c.add('spine', 0.28 * k, 0, 0.16 * k); c.add('neck', -0.3 * k); guardArms(c, k * 0.8); } },
    grab: { time: 0.55, own: true, apply(c, _, t) { const k = arc(t, 0.2, 0.32, 0.55); c.add('hips', 0.14 * k); c.add('spine', 0.14 * k); for (const [n, d] of [['L', 1], ['R', -1]]) { c.add(`arm${n}`, -1.25 * k, 0, 0.42 * d * (1 - k * 0.6) * k); c.add(`fore${n}`, -0.35 * k, -0.4 * d * k); } c.hipsZ += 0.06 * k; } },
    shove: { time: 0.6, own: true, apply(c, _, t) { const back = arc(t, 0.12, 0.16, 0.26), k = arc(t, 0.24, 0.34, 0.6, 0.14); for (const n of ['L', 'R']) { c.add(`arm${n}`, -0.75 * back - 1.4 * k); c.add(`fore${n}`, -1.5 * back - 0.05 * k); } c.add('hips', 0.16 * k - 0.08 * back); c.add('spine', 0.16 * k); c.hipsZ += 0.1 * k - 0.05 * back; } },
    swing: { time: 0.95, own: true, apply(c, _, t) { const k = arc(t, 0.12, 0.72, 0.95); whirl(c, ease(0.05, 0.75, t)); for (const n of ['L', 'R']) { c.add(`arm${n}`, -1.25 * k); c.add(`fore${n}`, -0.25 * k); } c.add('spine', -0.12 * k); c.hipsY -= 0.05 * k; } },
    trip: { time: 0.8, own: true, apply(c, _, t) { const k = arc(t, 0.22, 0.4, 0.8); c.add('hips', 0.12 * k, -0.5 * k, 0.12 * k); c.add('chest', 0.2 * k, 0.5 * k); c.add('armR', -1.0 * k, 0, 0.35 * k); c.add('foreR', -0.5 * k); c.add('armL', -0.5 * k, 0, 0.6 * k); c.feet[1].z += 0.42 * k; c.feet[1].y += 0.16 * S(k * Math.PI); c.loose[1] = k > 0.05; } },
    /** His: round like a spinning top, gloves out. */
    storm: { time: 1.05, own: true, apply(c, _, t) { const k = arc(t, 0.4, 0.8, 1.05, 0.2); c.hipsY -= 0.12 * arc(t, 0.16, 0.24, 0.42); whirl(c, 2 * ease(0.3, 0.86, t)); c.add('armL', -0.12 * k, 0, 1.25 * k); c.add('armR', -0.12 * k, 0, -1.25 * k); c.add('head', 0, 0, 0.2 * S(t * 24) * ease(0.86, 0.9, t) * (1 - ease(0.98, 1.05, t))); } },
    /** Hers: both hands over the head, up on the toes, and down it comes. */
    pillow: { time: 1.05, own: true, apply(c, _, t) { const up = arc(t, 0.24, 0.34, 0.44), k = arc(t, 0.43, 0.56, 1.05, 0.33); for (const [n, d] of [['L', 1], ['R', -1]]) { c.add(`arm${n}`, -2.45 * up - 1.05 * k, 0, 0.12 * d); c.add(`fore${n}`, -0.45 * up - 0.1 * k, -0.2 * d * (up + k)); } c.hipsY += 0.05 * up - 0.12 * k; c.add('hips', -0.1 * up + 0.24 * k); c.add('spine', -0.16 * up + 0.3 * k); c.add('neck', 0.1 * up - 0.3 * k); } },
    /** Struck: back on the heels, arms going round to stay up. */
    stagger: { time: 0.42, own: true, apply(c, _, t) { const k = arc(t, 0.05, 0.12, 0.42); c.add('hips', -0.1 * k); c.add('spine', -0.24 * k); c.add('chest', -0.12 * k); c.add('neck', 0.3 * k); c.add('armL', -0.7 * k, 0, 0.8 * k); c.add('armR', -0.5 * k, 0, -0.8 * k); c.add('foreL', -0.5 * k); c.add('foreR', -0.5 * k); c.hipsZ -= 0.07 * k; c.hipsY -= 0.03 * k; } },
    /** Off the feet and onto the seat of the trousers; stars; up again. */
    flop: { time: 1.6, own: true, apply(c, _, t) {
      const k = ease(0, 0.26, t) * (1 - ease(1.12, 1.55, t)), dizzy = ease(0.4, 0.55, t) * (1 - ease(1.05, 1.2, t)), H = c.b.height / 1.86, hop = arc(t, 0.26, 0.28, 0.42) * 0.05;
      c.hipsY += (0.13 * H - c.b.hips - c.hipsY) * k + hop; c.hipsZ -= 0.3 * k; c.add('hips', -0.42 * k); c.add('spine', 0.3 * k); c.add('chest', 0.12 * k); c.add('neck', 0.12 * k);
      for (let i = 0; i < 2; i++) { const d = i ? -1 : 1; c.feet[i].x += (d * 0.2 - c.feet[i].x) * k; c.feet[i].z += (0.44 * H - c.feet[i].z) * k; c.feet[i].y += (c.b.ankle + 0.02 + 0.22 * arc(t, 0.16, 0.2, 0.4) - c.feet[i].y) * k; c.pitch[i] += (-0.75 - c.pitch[i]) * k; c.loose[i] = k > 0.02; }
      c.add('armL', 0.62 * k, 0, 0.4 * k); c.add('armR', 0.62 * k, 0, -0.4 * k); c.add('foreL', -0.25 * k); c.add('foreR', -0.25 * k); c.add('head', 0.1 * dizzy, 0.18 * S(t * 7) * dizzy, 0.26 * C(t * 7) * dizzy);
    } },
    /** Shaking off a grip. */
    wriggle: { time: 0.4, own: true, apply(c, _, t) { const k = arc(t, 0.08, 0.2, 0.4); c.add('chest', 0, 0.5 * S(t * 34) * k); c.add('hips', 0, -0.2 * S(t * 34) * k); c.add('armL', -0.5 * k, 0, 0.75 * k); c.add('armR', -0.5 * k, 0, -0.75 * k); c.add('foreL', -1.1 * k); c.add('foreR', -1.1 * k); } },
    // ── how one is glad, his and hers ──
    champ: { time: 2.2, own: true, apply(c, _, t) { const k = arc(t, 0.25, 1.85, 2.2), b = Math.abs(S(t * 6)); c.add('armL', -0.15 * k, 0, (2.35 + 0.15 * b) * k); c.add('armR', -0.15 * k, 0, -(2.35 + 0.15 * b) * k); c.add('foreL', -0.5 * k * b); c.add('foreR', -0.5 * k * b); c.add('chest', -0.12 * k); c.add('neck', -0.12 * k); c.hipsY += 0.035 * b * k; } },
    twirl: { time: 2.0, own: true, apply(c, _, t) { const k = arc(t, 0.2, 1.7, 2.0); whirl(c, ease(0.15, 0.95, t)); c.add('armL', -0.2 * k, 0, 0.95 * k); c.add('armR', -0.2 * k - 1.2 * k * ease(1.0, 1.2, t), 0, -0.95 * k); c.add('foreR', -1.3 * k * ease(1.0, 1.2, t)); c.add('hips', 0, 0, 0.1 * S(t * 7) * k); c.add('head', 0, 0, 0.14 * k * ease(1.0, 1.2, t)); } },
    dance: { time: 3.2, own: true, apply(c, _, t) { const k = arc(t, 0.3, 2.8, 3.2), w = S(t * 8), v = S(t * 8 + 1.3); c.hipsX += 0.05 * w * k; c.hipsY -= 0.035 * (1 + S(t * 16)) * k; c.add('hips', 0, 0.12 * v * k, 0.12 * w * k); c.add('spine', 0, 0, -0.14 * w * k); c.add('chest', 0, -0.2 * v * k); for (const [n, d] of [['L', 1], ['R', -1]]) { c.add(`arm${n}`, -(0.7 + 0.35 * d * w) * k, 0, 0.35 * d * k); c.add(`fore${n}`, -1.35 * k); } c.add('head', 0.06 * S(t * 16) * k, 0, 0.1 * w * k); } },
    bow: { time: 1.7, own: true, apply(c, _, t) { const k = arc(t, 0.5, 0.95, 1.7); c.add('hips', 0.38 * k); c.add('spine', 0.4 * k); c.add('neck', 0.2 * k); c.add('armR', -0.75 * k, 0, 0.35 * k); c.add('foreR', -1.35 * k, -0.7 * k); c.add('armL', 0.4 * k, 0, 0.35 * k); } },
    /** Cold water, or a fright: everything goes up at once. */
    startle: { time: 0.95, own: true, apply(c, _, t) { const k = arc(t, 0.07, 0.35, 0.95), q = S(t * 46) * k; c.hipsY += 0.05 * arc(t, 0.07, 0.1, 0.24); c.add('armL', -0.9 * k + 0.05 * q, 0, 0.75 * k); c.add('armR', -0.9 * k - 0.05 * q, 0, -0.75 * k); c.add('foreL', -1.45 * k); c.add('foreR', -1.45 * k); c.add('spine', -0.14 * k + 0.02 * q); c.add('neck', -0.05 * k); c.add('clavL', 0, 0, 0.2 * k); c.add('clavR', 0, 0, -0.2 * k); } },
    shiver: { time: 1.8, own: true, apply(c, _, t) { const k = arc(t, 0.2, 1.4, 1.8), q = S(t * 52) * k; for (const [n, d] of [['L', 1], ['R', -1]]) { c.add(`arm${n}`, -0.55 * k, 0, -0.1 * d * k); c.add(`fore${n}`, -1.5 * k, -1.0 * d * k); } c.add('spine', 0.16 * k + 0.012 * q); c.add('chest', 0.08 * k, 0.03 * q); c.add('neck', 0.12 * k); c.add('head', 0, 0.035 * q); } },
    /** On tiptoe, hands up like somebody who is certainly not there. */
    sneak: { time: 1.4, own: true, apply(c, _, t) { const k = arc(t, 0.25, 1.1, 1.4); c.hipsY -= 0.1 * k; c.add('hips', 0.14 * k); c.add('spine', 0.24 * k); c.add('neck', -0.24 * k); for (const [n, d] of [['L', 1], ['R', -1]]) { c.add(`arm${n}`, -(0.75 + 0.1 * S(t * 9 + d)) * k, 0, 0.12 * d * k); c.add(`fore${n}`, -1.35 * k); } } },
    // ── standing about ──
    stretch: { time: 2.8, own: true, apply(c, _, t) { const k = arc(t, 0.9, 1.7, 2.8); c.add('armL', -2.7 * k, 0, 0.1 * k); c.add('armR', -2.7 * k, 0, -0.1 * k); c.add('foreL', -0.5 * k, -0.5 * k); c.add('foreR', -0.5 * k, 0.5 * k); c.add('spine', -0.14 * k, 0, 0.1 * S(t * 2.2) * k); c.add('neck', -0.16 * k); c.hipsY += 0.012 * k; } },
    warm: { time: 2.6, own: true, apply(c, _, t) { const k = arc(t, 0.45, 2.1, 2.6), r = 0.07 * S(t * 15) * k; c.add('armL', -0.62 * k + r, 0, -0.06 * k); c.add('armR', -0.62 * k - r, 0, 0.06 * k); c.add('foreL', -1.55 * k, -0.62 * k); c.add('foreR', -1.55 * k, 0.62 * k); c.add('neck', 0.16 * k); c.add('spine', 0.06 * k); } },
    glance: { time: 2.4, own: true, apply(c, _, t) { const k = arc(t, 0.4, 1.9, 2.4), w = S(t * 2.5); c.add('chest', 0, 0.16 * w * k); c.add('neck', -0.04 * k, 0.25 * w * k); c.add('head', 0, 0.28 * w * k); } },
    explain: { time: 1.6, apply(c, k, t) { c.add('armR', -0.5 * k, 0, -0.1 * k); c.add('foreR', -0.85 * k + 0.1 * S(t * 6) * k, -0.25 * k); c.add('fingR', -0.2 * k); c.add('head', 0.05 * k * S(t * 5)); } },
    open: { time: 1.8, apply(c, k) { c.add('armR', -0.4 * k, 0, -0.18 * k); c.add('armL', -0.4 * k, 0, 0.18 * k); c.add('foreR', -0.8 * k, 0.35 * k); c.add('foreL', -0.8 * k, -0.35 * k); } },
    nod: { time: 0.9, apply(c, k, t) { c.add('head', 0.16 * k * Math.abs(S(t * 7))); } },
    shake: { time: 1.1, apply(c, k, t) { c.add('head', 0.02, 0.2 * k * S(t * 9)); } },
    heart: { time: 2.2, apply(c, k) { c.add('armR', -0.42 * k, 0, 0.05 * k); c.add('foreR', -1.6 * k, -0.75 * k); c.add('neck', 0.05 * k); } },
    wave: { time: 1.7, apply(c, k, t) { c.add('armR', -0.3 * k, 0, -1.7 * k); c.add('foreR', -0.75 * k, 0, -0.5 * k + 0.3 * k * S(t * 10)); } },
    phone: { time: 2.4, apply(c, k) { c.add('armR', -0.55 * k); c.add('foreR', -1.25 * k, -0.3 * k); c.add('neck', 0.2 * k); } },
  },
};
