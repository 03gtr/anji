/**
 * Feet that stay where they are put. The walk (poses.js) says where each foot would like to be; here a foot that stands is held
 * to its place in the world until it is lifted, and one that is left behind when the body stops or turns comes after it with a
 * small step. So nothing slides: not when setting off, not when stopping, not when turning on the spot. Pure but for the vectors.
 */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const FAR = 0.34, STEP = 0.2;

export function createPlant() {
  // off: from where the walk wants it to where it is, in the world; yaw: which way it points
  const foot = () => ({ x: 0, z: 0, yaw: 0, on: false, ox: 0, oz: 0, step: 0, fx: 0, fz: 0, fy: 0 });
  const F = [foot(), foot()], out = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], twist = [0, 0];
  let live = false, lx = 0, lz = 0;
  return {
    out, twist,
    clear() { live = false; },
    /** `feet`: where the walk wants them (the body's frame, changed nowhere here); `stance[i]`: does it carry; `loose[i]`: a blow or a kick has it. */
    update(dt, body, feet, stance, speed, loose) {
      const c = Math.cos(body.yaw), n = Math.sin(body.yaw);
      if (live && Math.hypot(body.x - lx, body.z - lz) > 0.9) live = false; // carried off, not walked
      lx = body.x; lz = body.z;
      for (let i = 0; i < 2; i++) {
        const f = F[i], q = feet[i], wx = body.x + q.x * c + q.z * n, wz = body.z - q.x * n + q.z * c, other = F[1 - i];
        if (!live) { Object.assign(f, { x: wx, z: wz, yaw: body.yaw, on: true, ox: 0, oz: 0, step: 0 }); }
        let lift = 0;
        if (loose[i]) { f.ox *= Math.exp(-12 * dt); f.oz *= Math.exp(-12 * dt); f.x = wx + f.ox; f.z = wz + f.oz; f.on = false; f.step = 0; f.yaw += wrap(body.yaw - f.yaw) * (1 - Math.exp(-14 * dt)); } else if (speed > 0.3) {
          if (stance[i]) {
            f.on = true; f.step = 0;
            const ex = f.x - wx, ez = f.z - wz, e = Math.hypot(ex, ez);
            if (e > FAR) { f.x = wx + (ex / e) * FAR; f.z = wz + (ez / e) * FAR; } // the leg is no longer than it is
          } else {
            if (f.on) { f.on = false; f.ox = f.x - wx; f.oz = f.z - wz; f.u = 0; }
            f.u += dt; const k = Math.exp(-dt * 13); f.ox *= k; f.oz *= k; f.x = wx + f.ox; f.z = wz + f.oz;
            f.yaw += wrap(body.yaw - f.yaw) * (1 - Math.exp(-16 * dt));
          }
        } else if (f.step > 0) {
          f.step = Math.min(1, f.step + dt / STEP); const k = smooth(f.step);
          f.x = f.fx + (wx - f.fx) * k; f.z = f.fz + (wz - f.fz) * k; f.yaw = f.fy + wrap(body.yaw - f.fy) * k; lift = Math.sin(f.step * Math.PI) * 0.055;
          if (f.step >= 1) { f.step = 0; f.on = true; }
        } else if (!(other.step > 0)) {
          const e = Math.hypot(f.x - wx, f.z - wz), t = Math.abs(wrap(body.yaw - f.yaw));
          if (!f.on || e > 0.075 || t > 0.42) { const eo = Math.hypot(other.x - (body.x + feet[1 - i].x * c + feet[1 - i].z * n), other.z - (body.z - feet[1 - i].x * n + feet[1 - i].z * c)) + Math.abs(wrap(body.yaw - other.yaw)) * 0.2; if (e + t * 0.2 >= eo - 1e-6) { f.step = 1e-3; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; } } // the one that is further out goes first
        }
        const ax = f.x - body.x, az = f.z - body.z;
        out[i].x = ax * c - az * n - q.x; out[i].z = ax * n + az * c - q.z; out[i].y = lift;
        twist[i] = Math.max(-0.7, Math.min(0.7, wrap(f.yaw - body.yaw)));
      }
      live = true;
    },
  };
}
