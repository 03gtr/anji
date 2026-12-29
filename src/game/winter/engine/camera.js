/**
 * One camera, many jobs: over a walker's shoulder, behind a car, in the driver's seat, across a conversation, on a slow
 * establishing move, around a dog, or in the hands of someone taking a photograph. It eases between them, comes closer
 * instead of going through a wall, and can always be put back behind the player.
 */
import { MathUtils, Quaternion, Vector3 } from 'three';
import { sight } from './collide.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const v = new Vector3(), w = new Vector3(), q = new Quaternion();
export const LIMITS = { walk: [1.7, 6.5, 3.4], chase: [4.2, 12, 6.6], photo: [1.2, 14, 3.4], dog: [1.4, 5, 2.4] };

export function createCamera(camera, { height, solids, ceiling = () => null, reduced = () => false, follow = () => 1 }) {
  const s = { mode: 'walk', yaw: 0, pitch: 0.16, dist: 3.4, idle: 0, shake: 0, fov: 55, blend: 1, t: 0, clear: 1 };
  const from = { p: new Vector3(), q: new Quaternion(), fov: 55 };
  const aim = new Vector3(), pos = new Vector3(), smooth = new Vector3();
  let shot = null, dur = 0.8, first = true;
  const begin = (time) => { from.p.copy(camera.position); from.q.copy(camera.quaternion); from.fov = camera.fov; s.blend = first || !time ? 1 : 0; dur = time || 0.001; first = false; };
  /** A place for the camera that nothing hides: pulled in along its own line. */
  function clear(ax, ay, az, bx, by, bz, dt) {
    const near = [];
    for (const o of solids(ax, az)) if (Math.abs(o.x - ax) < 22 && Math.abs(o.z - az) < 22) near.push(o);
    const t = sight(ax, ay, az, bx, by, bz, near);
    const want = Math.max(0.12, t < 1 ? t - 0.05 : 1);
    s.clear = want < s.clear ? damp(s.clear, want, 22, dt) : damp(s.clear, want, 3, dt);
    pos.set(ax + (bx - ax) * s.clear, ay + (by - ay) * s.clear, az + (bz - az) * s.clear);
    const g = height(pos.x, pos.z) + 0.28;
    if (pos.y < g) pos.y = g;
    const top = ceiling();
    if (top !== null && pos.y > top - 0.25) pos.y = top - 0.25;
  }
  const api = {
    state: s, camera,
    /** 'walk' | 'chase' | 'cockpit' | 'photo' | 'dog' */
    mode(m, { time = 0.7, yaw = null, far = 0 } = {}) {
      if (s.mode === m && !shot) return;
      begin(reduced() ? 0 : time);
      shot = null; s.mode = m;
      if (yaw !== null) s.yaw = yaw;
      if (LIMITS[m]) s.dist = m === 'chase' && far ? far : LIMITS[m][2];
      s.pitch = m === 'chase' ? 0.2 : m === 'cockpit' ? 0 : 0.14;
      s.clear = 1;
    },
    /**
     * A directed shot: { from: [x,y,z], to: [x,y,z], look: [x,y,z] | () => Vector3, lookTo, fov, time (s of the move), ease (s to get there) }.
     * Positions may be functions, so a shot can follow somebody.
     */
    shot(def, { ease = 0.9 } = {}) { begin(reduced() ? 0 : ease); shot = { ...def, t: 0 }; },
    get directed() { return Boolean(shot); },
    /** A picture composed by hand (a lantern, a tree, a road), not a face: it may well have nobody in it. */
    get staged() { return Boolean(shot?.staged); },
    recentre(yaw) { s.yaw = yaw; s.pitch = 0.16; s.idle = 0; },
    shake(v2) { if (!reduced()) s.shake = Math.max(s.shake, v2); },
    cut() { first = true; s.blend = 1; },
    /** focus: { x, y, z, yaw, speed, eye: Vector3 (cockpit), lean } */
    update(dt, input, focus) {
      s.t += dt;
      s.shake = damp(s.shake, 0, 5, dt);
      let fov = 55;
      if (shot) {
        shot.t += dt;
        const k = shot.time ? MathUtils.smootherstep(Math.min(1, shot.t / shot.time), 0, 1) : 1;
        const P = (p) => (typeof p === 'function' ? p() : p);
        const a = P(shot.from), b = P(shot.to ?? shot.from), l = P(shot.look), l2 = P(shot.lookTo ?? shot.look);
        const g = (o, i) => (Array.isArray(o) ? o[i] : o.getComponent(i));
        pos.set(g(a, 0) + (g(b, 0) - g(a, 0)) * k, g(a, 1) + (g(b, 1) - g(a, 1)) * k, g(a, 2) + (g(b, 2) - g(a, 2)) * k);
        aim.set(g(l, 0) + (g(l2, 0) - g(l, 0)) * k, g(l, 1) + (g(l2, 1) - g(l, 1)) * k, g(l, 2) + (g(l2, 2) - g(l, 2)) * k);
        if (!reduced()) { pos.x += Math.sin(s.t * 0.7) * 0.006; pos.y += Math.sin(s.t * 0.9 + 1) * 0.006; }
        fov = shot.fov ?? 38;
        const floor = height(pos.x, pos.z) + 0.2;
        if (pos.y < floor) pos.y = floor;
      } else if (s.mode === 'cockpit') {
        s.yaw = damp(s.yaw, 0, Math.abs(input.lookX) > 0 ? 0 : 1.6, dt); s.pitch = damp(s.pitch, 0, 1.6, dt);
        s.yaw = MathUtils.clamp(s.yaw - input.lookX, -2.2, 2.2); s.pitch = MathUtils.clamp(s.pitch + input.lookY * 0.7, -0.4, 0.5);
        pos.copy(focus.eye);
        const yaw = focus.yaw + s.yaw + focus.lean * 0.4;
        aim.set(pos.x + Math.sin(yaw) * 10, pos.y - 1.25 - s.pitch * 10 - (focus.pitch || 0) * 9, pos.z + Math.cos(yaw) * 10);
        fov = 62 + Math.min(9, focus.speed * 0.2);
      } else {
        const L = LIMITS[s.mode];
        s.dist = MathUtils.clamp(s.dist + input.zoom, L[0], L[1]);
        const moved = Math.abs(input.lookX) + Math.abs(input.lookY) > 1e-4;
        s.idle = moved ? 0 : s.idle + dt;
        s.yaw = wrap(s.yaw - input.lookX);
        s.pitch = MathUtils.clamp(s.pitch + input.lookY * 0.8, s.mode === 'photo' ? -0.5 : -0.28, 1.15);
        // comes round behind on its own, unless the player is looking somewhere
        const chase = s.mode === 'chase';
        const behind = chase ? focus.yaw + (focus.reverse ? Math.PI : 0) : focus.yaw;
        const pull = s.mode === 'photo' ? 0 : chase ? (s.idle > 1.2 ? Math.min(3.2, 0.6 + focus.speed * 0.16) : 0) : s.idle > 1.6 && focus.speed > 0.6 ? 0.9 * Math.max(0, Math.cos(wrap(behind - s.yaw) / 2)) : 0;
        s.yaw = wrap(s.yaw + wrap(behind - s.yaw) * (1 - Math.exp(-pull * follow() * dt)));
        const dist = s.dist * (chase ? 1 + Math.min(0.26, focus.speed * 0.007) : 1 + 0.08 * (s.rush ?? 0));
        const up = chase ? focus.high ?? 1.25 : s.mode === 'dog' ? 0.55 : focus.eyeY ?? 1.52;
        smooth.set(damp(smooth.x, focus.x, 30, dt), damp(smooth.y, focus.y, 9, dt), damp(smooth.z, focus.z, 30, dt));
        if (Math.abs(smooth.x - focus.x) + Math.abs(smooth.z - focus.z) > 4) smooth.set(focus.x, focus.y, focus.z);
        const c = Math.cos(s.pitch);
        const sx = s.mode === 'walk' ? -Math.cos(s.yaw) * 0.32 : 0, sz = s.mode === 'walk' ? Math.sin(s.yaw) * 0.32 : 0;
        // running flat out the picture opens a little and falls back a little; never while motion is asked to be calm
        const rush = chase || s.mode !== 'walk' || reduced() ? 0 : MathUtils.clamp((focus.speed - 2.6) / 3, 0, 1); s.rush = damp(s.rush ?? 0, rush, 2.6, dt);
        const ax = focus.x + sx, ay = smooth.y + up, az = focus.z + sz;
        clear(ax, ay, az, ax - Math.sin(s.yaw) * c * dist, ay + Math.sin(s.pitch) * dist + (chase ? 0.75 : 0.05), az - Math.cos(s.yaw) * c * dist, dt);
        aim.set(ax, ay + (chase ? 0.1 : 0), az);
        fov = chase ? 56 + Math.min(12, focus.speed * 0.28) : s.mode === 'photo' ? 46 : 55 + 6 * (s.rush ?? 0);
      }
      if (camera.aspect < 0.8) fov = Math.min(78, fov * (shot?.staged ? 1.6 : 1.22)); // an upright phone sees less to the sides; a staged picture has more in it than one face
      camera.position.copy(pos);
      if (s.shake > 0.002) { camera.position.x += Math.sin(s.t * 47) * s.shake * 0.05; camera.position.y += Math.sin(s.t * 61) * s.shake * 0.05; }
      camera.up.set(0, 1, 0);
      camera.lookAt(aim);
      if (s.mode === 'cockpit' && !shot) camera.rotateZ((focus.roll || 0) * 0.8);
      s.fov = damp(s.fov, fov, 5, dt);
      let F = s.fov;
      if (s.blend < 1) {
        s.blend = Math.min(1, s.blend + dt / dur);
        const e = MathUtils.smootherstep(s.blend, 0, 1);
        v.copy(camera.position); q.copy(camera.quaternion);
        camera.position.lerpVectors(from.p, v, e);
        camera.quaternion.slerpQuaternions(from.q, q, e);
        F = from.fov + (F - from.fov) * e;
        const g = height(camera.position.x, camera.position.z) + 0.25;
        if (camera.position.y < g) camera.position.y = g;
      }
      if (Math.abs(camera.fov - F) > 0.01) (camera.fov = F), camera.updateProjectionMatrix();
    },
  };
  void w;
  return api;
}
