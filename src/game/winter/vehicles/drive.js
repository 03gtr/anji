/**
 * How a car moves. Not a simulator: a car with weight, gears, springs and tyres that can let go, tuned so a thumb on a
 * phone can enjoy it. Pure (no three.js, no DOM): the tests drive it on a table.
 */
export const CARS = {
  // power, brake, grip: m/s²; top: m/s; tail: how willingly the back steps out; quick: how fast the front wheels answer;
  // trail 0…1: how little rough ground and snow trouble it; stiff: springs (1 = a coupe's); dogs: seats left for them
  zefiro: { name: 'زفيرو', wheelbase: 2.84, track: 1.6, mass: 1.68, power: 10.4, top: 58, brake: 10.5, grip: 9.2, tail: 0.55, steer: 0.58, quick: 3.4, gears: [3.0, 2.1, 1.55, 1.2, 0.95, 0.76], idle: 760, red: 6500, roll: 0.03, half: [0.95, 2.38], seat: 0.09, sz: -0.2, trail: 0.05, stiff: 1, voice: 'v8', cam: 6.6, dogs: [[0.32, 0.3, -1.02], [-0.32, 0.3, -1.02]] },
  gtr: { name: 'جي تي آر', wheelbase: 2.78, track: 1.61, mass: 1.75, power: 12.2, top: 66, brake: 12, grip: 11, tail: 0.14, steer: 0.58, quick: 4.1, gears: [3.4, 2.4, 1.75, 1.32, 1.02, 0.8], idle: 820, red: 7000, roll: 0.022, half: [0.95, 2.35], seat: 0.1, sz: -0.2, trail: 0.15, stiff: 1.25, voice: 'v6', cam: 6.6, dogs: [[0.32, 0.31, -1.04], [-0.32, 0.31, -1.04]] },
  lambo: { name: 'اللامبو', wheelbase: 2.69, track: 1.67, mass: 1.48, power: 13.4, top: 74, brake: 13, grip: 11.8, tail: 0.3, steer: 0.55, quick: 5, gears: [3.3, 2.35, 1.75, 1.36, 1.08, 0.88], idle: 980, red: 8500, roll: 0.012, half: [1.0, 2.3], seat: -0.03, sz: -0.14, trail: -0.35, stiff: 1.7, voice: 'v10', cam: 6.4, dogs: [] },
  rav4: { name: 'الراڤ فور', wheelbase: 2.69, track: 1.6, mass: 1.62, power: 7, top: 48, brake: 10, grip: 9.1, tail: 0.04, steer: 0.62, quick: 3.5, gears: [3.3, 2.05, 1.45, 1.1, 0.84], idle: 780, red: 6200, roll: 0.055, half: [0.93, 2.3], seat: 0.29, sz: -0.02, trail: 0.55, stiff: 0.72, voice: 'soft', cam: 7, dogs: [[0.32, 0.51, -0.94], [-0.32, 0.51, -0.94]] },
  hilux: { name: 'الهايلوكس', wheelbase: 3.08, track: 1.55, mass: 2.1, power: 5.9, top: 42, brake: 8.8, grip: 8.1, tail: 0.2, steer: 0.62, quick: 2.7, gears: [3.9, 2.3, 1.5, 1.08, 0.82], idle: 720, red: 4200, roll: 0.07, half: [0.93, 2.68], seat: 0.45, sz: 0.03, trail: 1, stiff: 0.6, voice: 'diesel', cam: 7.8, dogs: [[0.32, 0.66, -0.55], [-0.32, 0.66, -0.55]] },
  navara: { name: 'الناڤارا', wheelbase: 3.15, track: 1.57, mass: 1.98, power: 8.3, top: 43, brake: 8.7, grip: 8.5, tail: 0.28, steer: 0.61, quick: 3.1, gears: [3.6, 2.2, 1.5, 1.12, 0.86, 0.7], idle: 740, red: 4400, roll: 0.058, half: [0.94, 2.65], seat: 0.44, sz: 0.02, trail: 0.66, stiff: 0.75, voice: 'turbo', cam: 7.7, dogs: [[0.32, 0.65, -0.56], [-0.32, 0.65, -0.56]] },
  hers: { name: 'سيارة أنجي', wheelbase: 2.48, track: 1.47, mass: 1.15, power: 6.4, top: 42, brake: 10, grip: 9.6, tail: 0.08, steer: 0.64, quick: 4.2, gears: [3.5, 2.15, 1.5, 1.12, 0.88], idle: 860, red: 6200, roll: 0.045, half: [0.86, 1.95], seat: 0.14, sz: -0.12, trail: 0.05, stiff: 0.85, voice: 'four', cam: 6.2, dogs: [[0.32, 0.36, -1.12], [-0.32, 0.36, -1.12]] },
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/** How well tyres hold: { road, dirt } by weather, and by how much this car minds rough ground (`trail`, see CARS). */
export function gripOf({ road = true, wet = 0, snow = 0, trail = 0 } = {}) {
  return (road ? 1 : 0.72 + 0.2 * trail) * (1 - 0.2 * wet) * (1 - (road ? 0.3 : 0.42) * snow * (1 - 0.45 * trail));
}

/** What every car is given on the track, so that two people in two cars are measured by what they do. Weight, springs, gears and voice stay its own. */
const TRACK_SET = { wheelbase: 2.7, power: 9, top: 54, brake: 10.3, grip: 9.3, tail: 0.4, steer: 0.6, quick: 3.7 };
export function createDrive(id, { x = 0, z = 0, yaw = 0 } = {}) {
  const C = CARS[id], T = { ...C, ...TRACK_SET };
  const s = {
    id, spec: C, x, z, y: 0, yaw, v: 0, side: 0, rate: 0, steer: 0, gear: 1, rpm: C.idle, shift: 0, throttle: 0, brake: 0, reverse: false, slip: 0, spin: 0,
    pitch: 0, roll: 0, heave: 0, vp: 0, vr: 0, vh: 0, groundPitch: 0, groundRoll: 0, bump: 0, km: 0, on: false, slide: 0,
  };
  const ratio = (g) => C.gears[g - 1];
  s.place = (nx, nz, nyaw) => Object.assign(s, { slide: 0, x: nx, z: nz, yaw: nyaw, v: 0, side: 0, rate: 0, steer: 0, slip: 0, gear: 1, rpm: C.idle, reverse: false });
  /**
   * One step. input: { gas 0…1, brake 0…1, steer −1 (right) … 1 (left), hand, park } ; ground: height(x, z);
   * park: held still (nobody drives it, or the game is paused). It stops and stands: unlike the brake pedal, it never becomes reverse;
   * grip 0…1; push(p, r): moves p out of solids, answering the normal it was pushed along;
   * drift 0…1: on a track made for it the back may be held out (0, everywhere else, is the car as it always was).
   */
  s.step = (dt, input, { height = () => 0, grip = 1, rough = 0, push = null, drift = 0 } = {}) => {
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / n;
    s.bump = 0;
    for (let i = 0; i < n; i++) one(h, input, height, grip, rough, push, drift);
    return s;
  };
  /** Standing on show: the engine answers the pedal and the wheels the hands, and nothing moves. */
  s.rest = (dt, { gas = 0, brake = 0, steer = 0 } = {}) => {
    s.v = 0; s.side = 0; s.rate = 0; s.slip = 0; s.spin = 0; s.gear = 1;
    s.throttle = damp(s.throttle, s.on ? clamp(gas, 0, 1) : 0, 9, dt); s.brake = damp(s.brake, clamp(brake, 0, 1), 14, dt);
    s.steer = damp(s.steer, clamp(steer, -1, 1) * C.steer, 6, dt);
    s.rpm = damp(s.rpm, s.on ? C.idle + s.throttle * (C.red - C.idle) * 0.92 : 0, s.throttle > 0.3 ? 5 : 3, dt);
    // a big engine leans the body on its springs as it is revved
    s.vr += ((-s.throttle * 0.012 * (C.power / 10) - s.roll) * 80 * C.stiff - s.vr * 8) * dt; s.roll += s.vr * dt;
    s.pitch = damp(s.pitch, 0, 6, dt); s.heave = damp(s.heave, 0, 6, dt);
    return s;
  };
  /**
   * The back held out. The hand brake (or, less, power) lets it go; power keeps it out; the wheel says
   * how far: the angle settles where the hands hold it, comes home when they let go, and never turns the car round.
   */
  function held_out(dt, input, g, rate, drift) {
    const turn = clamp(input.steer || 0, -1, 1), sp = Math.hypot(s.v, s.side), beta = Math.atan2(s.side, s.v), out = Math.abs(beta) > 0.1;
    const want = sp < 4 ? 0 : input.hand ? 1 : s.throttle * (out ? 1 : T.tail * Math.abs(turn)) * (s.brake > 0.5 ? 0.6 : 1);
    s.slide = damp(s.slide, clamp(want * drift, 0, 1), want > s.slide ? 7 : 1.7, dt);
    const hold = 8 - 6.4 * s.slide, most = g * (1.04 - 0.2 * s.slide), force = clamp(-s.side * hold, -most, most), path = force / Math.max(4, sp);
    const aim = rate * (1 - s.slide) + s.slide * (path + 2.7 * beta + 2 * turn);
    s.rate = damp(s.rate, clamp(aim, -2.4, 2.4), 9, dt); s.yaw += s.rate * dt;
    // the way it goes is not turned by the nose alone: what the car had stays, and the tyres bend it
    const v = s.v + s.rate * s.side * dt, side = s.side + (force - s.rate * s.v) * dt; s.v = v + s.slide * s.throttle * Math.abs(Math.sin(beta)) * 5.5 * dt; s.side = clamp(side, -14, 14);
  }
  function one(dt, input, height, grip, rough, push, drift) {
    const C = drift ? T : CARS[id];
    const held = Boolean(input.park), driven = s.on && !held;
    let gas = driven ? clamp(input.gas || 0, 0, 1) : 0, brake = held ? 1 : clamp(input.brake || 0, 0, 1);
    // the brake pedal at a standstill becomes reverse, and gas brings the car forward again; only while somebody drives it
    if (!driven) s.reverse = false;
    if (driven && brake > 0.1 && s.v < 0.4 && gas < 0.05) s.reverse = true;
    if (gas > 0.05 && s.reverse && s.v > -0.5) s.reverse = false;
    if (s.reverse) [gas, brake] = [brake, gas];
    s.throttle = damp(s.throttle, gas, 9, dt); s.brake = damp(s.brake, brake, 14, dt);
    const sp = Math.abs(s.v), g = C.grip * grip;

    // steering: quick when slow, calm when fast; the wheel never asks for more than the tyres can give by much
    const most = C.steer / (1 + (sp / 13) ** 1.45);
    const want = clamp(input.steer || 0, -1, 1) * most;
    s.steer += clamp(want - s.steer, -C.quick * dt * (Math.abs(want) < Math.abs(s.steer) ? 1.5 : 1), C.quick * dt * (Math.abs(want) < Math.abs(s.steer) ? 1.5 : 1));

    // slope under the car
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), L = C.wheelbase / 2, W = C.track / 2;
    const hf = height(s.x + fx * L, s.z + fz * L), hb = height(s.x - fx * L, s.z - fz * L);
    const hl = height(s.x + fz * W, s.z - fx * W), hr = height(s.x - fz * W, s.z + fx * W);
    s.groundPitch = Math.atan2(hb - hf, C.wheelbase); s.groundRoll = Math.atan2(hl - hr, C.track);

    // engine: pulls hardest in the middle of its range, each gear a little less than the one before
    const wheelRpm = (sp / 2.1) * 60;
    if (s.shift > 0) s.shift -= dt;
    else if (!s.reverse) {
      const at = wheelRpm * ratio(s.gear) * 3.1;
      if (at > C.red * (0.62 + 0.3 * s.throttle) && s.gear < C.gears.length) (s.gear++, (s.shift = 0.16));
      else if (s.gear > 1 && wheelRpm * ratio(s.gear - 1) * 3.1 < C.red * (0.36 + 0.24 * s.throttle)) (s.gear--, (s.shift = 0.1));
    } else s.gear = 1;
    const aim = clamp(wheelRpm * ratio(s.gear) * 3.1, C.idle, C.red);
    const free = C.idle + s.throttle * 2600 * clamp(1 - sp / 7, 0, 1);
    s.rpm = damp(s.rpm, s.on ? Math.max(aim, free) + s.spin * 900 : 0, s.shift > 0 ? 10 : 16, dt);
    const curve = 1 - (Math.abs(sp / C.top) ** 1.7);
    let drive = s.shift > 0 ? 0 : s.throttle * C.power * Math.max(0, curve) * (s.reverse ? (sp > 8 ? 0 : 0.5) : 1);
    // tyres: more push than hold, and they spin
    s.spin = damp(s.spin, clamp((drive - g * 0.78) / 4, 0, 1) * (sp < 14 ? 1 : 0.4), 8, dt);
    drive = Math.min(drive, g * 0.92);
    let a = (s.reverse ? -1 : 1) * drive;
    const slopeForce = -9.81 * Math.sin(-s.groundPitch);
    a += slopeForce * (sp > 0.25 || drive > 1 ? 1 : 0);
    const stop = Math.min(C.brake * s.brake + (input.hand ? (drift ? 2.2 : 5) : 0), g) + 0.12 + 0.0032 * s.v * s.v + rough * (0.9 + sp * 0.09) * (1.95 - 1.6 * C.trail) + (s.throttle < 0.05 ? 0.55 + sp * 0.022 : 0);
    s.v += a * dt;
    s.v = Math.abs(s.v) <= stop * dt ? 0 : s.v - Math.sign(s.v) * stop * dt;

    // turning
    let rate = (s.v * Math.tan(s.steer)) / C.wheelbase;
    const cap = g / Math.max(2.5, sp);
    const over = Math.abs(rate) / cap;
    rate = clamp(rate, -cap, cap);
    if (drift && s.v > 1) held_out(dt, input, g, rate, drift);
    else {
      const loose = clamp((C.tail * s.throttle * (sp > 3 ? 1 : 0) * (1.25 - grip * 0.55) + (input.hand ? 0.85 : 0)) * clamp(Math.abs(s.steer) * 6, 0, 1), 0, 1);
      s.rate = damp(s.rate, rate * (1 + loose * 0.5), 9 - 4 * loose, dt);
      s.yaw += s.rate * dt;
      // the back steps out and comes home
      const push2 = -s.rate * s.v * (0.05 + 0.32 * loose + 0.1 * clamp(over - 1, 0, 1));
      s.side = damp(s.side, clamp(push2 * 0.9, -7, 7), 2.2 + 5 * grip * (1 - loose), dt);
    }
    s.slip = damp(s.slip, clamp(Math.abs(s.side) / 3 + s.spin * 0.8 + (s.brake > 0.8 && sp > 9 ? 0.45 : 0), 0, 1), 10, dt);

    const lx = Math.cos(s.yaw), lz = -Math.sin(s.yaw); // the car's left
    s.x += (Math.sin(s.yaw) * s.v + lx * s.side) * dt;
    s.z += (Math.cos(s.yaw) * s.v + lz * s.side) * dt;
    s.km += (sp * dt) / 1000;

    // walls: three circles along the car
    if (push) for (const k of [0.68, 0, -0.68]) {
      const p = { x: s.x + Math.sin(s.yaw) * C.half[1] * k, z: s.z + Math.cos(s.yaw) * C.half[1] * k }, ox = p.x, oz = p.z;
      const hit = push(p, C.half[0]);
      if (!hit) continue;
      s.x += p.x - ox; s.z += p.z - oz;
      const vx = Math.sin(s.yaw) * s.v + lx * s.side, vz = Math.cos(s.yaw) * s.v + lz * s.side, into = vx * hit.x + vz * hit.z;
      if (into < 0) {
        const bx = vx - hit.x * into * 1.18, bz = vz - hit.z * into * 1.18;
        s.v = (bx * Math.sin(s.yaw) + bz * Math.cos(s.yaw)) * 0.96; s.side = (bx * lx + bz * lz) * 0.5;
        s.rate += clamp((hit.x * lx + hit.z * lz) * k * -into * 0.22, -1.2, 1.2);
        s.bump = Math.max(s.bump, -into);
        s.vp += -into * 0.02;
      }
    }

    // springs
    s.y = (hf + hb + hl + hr) / 4;
    const acc = a - Math.sign(s.v) * stop * (sp > 0.3 ? 1 : 0);
    const K = C.stiff, D = Math.sqrt(K), soft = 1 / K;
    const tp = clamp(-acc * 0.0055 * soft, -0.06, 0.07), tr = clamp(s.rate * s.v * C.roll * 0.12, -0.09, 0.09);
    const jolt = rough * Math.min(1, sp / 9) * (1.15 - 0.45 * C.trail) * (Math.sin(s.x * 3.1 + s.z * 2.3) + Math.sin(s.x * 1.3 - s.z * 4.7));
    s.vp += ((tp - s.pitch) * 90 * K - s.vp * 9 * D + jolt * 0.5) * dt; s.pitch += s.vp * dt;
    s.vr += ((tr - s.roll) * 80 * K - s.vr * 8 * D + jolt * 0.6) * dt; s.roll += s.vr * dt;
    s.vh += (-s.heave * 130 * K - s.vh * 10 * D + jolt * 1.4) * dt; s.heave += s.vh * dt;
    if (!s.on && Math.abs(s.v) < 0.05) s.v = 0;
  }
  return s;
}
