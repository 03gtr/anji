/**
 * A person in the winter world: the sculpted model on the shared skeleton, a face that can feel something, and an
 * animator that blends one way of standing, walking, sitting or driving into the next (no cut between two poses).
 * Legs are always solved from where the feet are, so a planted foot stays planted.
 */
import { Bone, BufferAttribute, Euler, Group, Matrix4, Mesh, Quaternion, Skeleton, SkinnedMesh, SphereGeometry, Uint8BufferAttribute, Vector3 } from 'three';
import { BODY, BONES, B, PARENT, joints } from './rig.js';
import { LOOKS } from './looks.js';
import { merge, unpack } from '../engine/meshpack.js';
import { clothMaterial, eyeMaterial, faceMaterial, glassMaterial, hairMaterial } from '../engine/materials.js';
import { POSES, walkFeet } from './poses.js';
import { gaitOf } from './motion.js';
import { createPlant } from './plant.js';

const PART = { cap: 0, coat: 0, knit: 1, trousers: 2, boots: 3, handL: 4, handR: 4 };
export const FEELINGS = ['blink', 'smile', 'sad', 'open', 'browUp', 'frown', 'squint'];
const gauss = (v, w) => Math.exp(-((v / w) ** 2));
const st = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far a point of the face (head space) moves for a feeling at full strength. */
export function faceMove(name, x, y, z, L, out) {
  const ax = Math.abs(x), k = x < 0 ? -1 : 1;
  const front = st(0.0, 0.045, z);
  let dx = 0, dy = 0, dz = 0;
  const my = y - L.mouthY;
  if (name === 'blink') {
    const ex = (ax - L.eyeX) / L.eyeW;
    if (Math.abs(ex) < 1.12 && z > 0.06) {
      const op = Math.max(0, 1 - ex * ex);
      const up = L.eyeUp * op ** 0.62 + ex * L.eyeTilt, lo = -L.eyeLo * op ** 0.75 + ex * L.eyeTilt;
      const top = up + 0.0085;
      if (y > lo + (up - lo) * 0.45 && y < top) {
        const ny = lo + 0.0004 + ((Math.max(y, up - 0.0006) - up + 0.0006) / (top - up + 0.0006)) * (top - lo);
        dy = Math.min(0, ny - y);
        const r = 0.0142, d = r * r - (ax - L.eyeX) ** 2 - (y + dy) ** 2;
        if (d > 0) dz = Math.max(0, L.eyeZ + Math.sqrt(d) - z) * st(top, up + 0.003, y);
      }
    }
  } else if (name === 'smile') {
    const c = gauss(ax - L.mouthW, 0.015) * gauss(my, 0.014) * front;
    dx = k * 0.0052 * c; dy = 0.0062 * c; dz = -0.0024 * c;
    dy -= 0.0011 * gauss(ax, 0.012) * gauss(my, 0.01) * front;
    const ch = gauss(ax - 0.041, 0.02) * gauss(y + 0.03, 0.018) * front;
    dy += 0.0036 * ch; dz += 0.0034 * ch; dx += k * 0.0012 * ch;
    dy += 0.0011 * gauss(ax - L.eyeX, 0.016) * gauss(y + 0.0075, 0.0035) * front;
  } else if (name === 'sad') {
    const c = gauss(ax - L.mouthW, 0.013) * gauss(my, 0.013) * front;
    dy = -0.0042 * c; dx = -k * 0.0008 * c;
    dy += 0.0011 * gauss(ax, 0.013) * gauss(my + 0.006, 0.009) * front;
    dy += 0.0052 * gauss(ax - 0.014, 0.012) * st(0.008, 0.02, y) * st(0.05, 0.03, y) * front;
    dy -= 0.0016 * gauss(ax - 0.05, 0.012) * gauss(y - 0.018, 0.01) * front;
  } else if (name === 'open') {
    const low = st(0.0006, -0.0012, my) * st(-0.16, -0.12, y) * st(-0.035, 0.03, z);
    dy = -0.0135 * low * (1 - 0.45 * st(0.012, 0.05, ax)); dz = -0.004 * low;
    dx = -k * 0.0022 * gauss(ax - L.mouthW, 0.01) * gauss(my, 0.012) * front;
    dy += 0.0012 * gauss(ax, 0.016) * st(-0.0004, 0.0012, my) * gauss(my, 0.009) * front;
  } else if (name === 'browUp') {
    dy = 0.0062 * st(0.006, 0.02, y) * st(0.062, 0.03, y) * front * st(0.075, 0.05, ax);
  } else if (name === 'frown') {
    const c = gauss(ax - 0.016, 0.014) * st(0.006, 0.016, y) * st(0.045, 0.026, y) * front;
    dy = -0.0042 * c; dx = -k * 0.0034 * c; dz = 0.0008 * c;
  } else if (name === 'squint') {
    const c = gauss(ax - L.eyeX, 0.016) * front;
    dy = 0.0021 * c * gauss(y + 0.006, 0.0042) - 0.0016 * c * gauss(y - 0.007, 0.004);
  }
  out[0] = dx; out[1] = dy; out[2] = dz;
}

function addFeelings(g, eye, L) {
  const P = g.attributes.position;
  g.morphAttributes.position = [];
  g.morphTargetsRelative = true;
  const d = [0, 0, 0];
  for (const name of FEELINGS) {
    const a = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      faceMove(name, P.getX(i), P.getY(i) - eye[1], P.getZ(i) - eye[2], L, d);
      a.set(d, i * 3);
    }
    g.morphAttributes.position.push(new BufferAttribute(a, 3));
  }
}

const v0 = new Vector3(), v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), m0 = new Matrix4(), q0 = new Quaternion(), q1 = new Quaternion(), q2 = new Quaternion(), e0 = new Euler();
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDelta = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createHuman(id, model, { tier = 'balanced', shadows = true, bare = false, dye = null } = {}) {
  const b = BODY[id], J = joints(b), L = { ...LOOKS[id], eyeZ: { ryan: 0.0735, jojo: 0.0728, anji: 0.0722 }[id] };
  const root = new Group();
  root.name = id;
  const eye = [0, b.eye, b.headZ];

  // skeleton
  const bones = BONES.map((n) => Object.assign(new Bone(), { name: n }));
  const rest = BONES.map((n) => new Vector3(...J[n]));
  BONES.forEach((n, i) => {
    const p = PARENT[n];
    bones[i].position.copy(rest[i]);
    if (p) (bones[i].position.sub(rest[B[p]]), bones[B[p]].add(bones[i]));
  });
  root.add(bones[0]);
  root.updateMatrixWorld(true);
  const skeleton = new Skeleton(bones);

  // meshes
  const parts = unpack(model, (n) => PART[n] ?? 0);
  const take = (names) => merge(names.filter((n) => parts.has(n)).map((n) => parts.get(n).geometry));
  const skinned = (g, m) => {
    const s = new SkinnedMesh(g, m);
    s.castShadow = shadows; s.receiveShadow = shadows; s.frustumCulled = false;
    root.add(s);
    s.bind(skeleton, new Matrix4());
    return s;
  };
  const cloth = skinned(take([...(bare ? [] : ['cap']), 'coat', 'knit', 'trousers', 'boots', 'handL', 'handR']), clothMaterial(tier));
  const headG = parts.get('head').geometry;
  headG.setAttribute('aCol', headG.attributes.color);
  headG.deleteAttribute('color');
  headG.deleteAttribute('aPart');
  addFeelings(headG, eye, L);
  if (dye) cloth.material.color.set(dye);
  const face = skinned(headG, faceMaterial(tier, eye, L));
  const feeling = [face];
  for (const n of ['beard', 'hair']) {
    if (!parts.has(n)) continue;
    const g = parts.get(n).geometry;
    if (n === 'beard') addFeelings(g, eye, L);
    const m = skinned(g, hairMaterial(tier));
    if (n === 'beard') feeling.push(m);
  }
  if (parts.has('glasses')) {
    skinned(parts.get('glasses').geometry, clothMaterial(tier)).material.roughness = 0.35;
  }
  // eyes ride on the head bone
  const eyeMat = eyeMaterial(tier, L.iris);
  const eyeG = new SphereGeometry(0.0123, 20, 14);
  for (const k of [1, -1]) {
    const e = new Mesh(eyeG, eyeMat);
    e.position.set(k * L.eyeX, eye[1], eye[2] + L.eyeZ).sub(rest[B.head]);
    bones[B.head].add(e);
  }

  // ── the animator ──
  const N = BONES.length;
  const cur = new Float32Array(N * 3);
  const target = new Float32Array(N * 3);
  const s = {
    pose: 'stand', prev: 'stand', blend: 1, blendTime: 0.35, t: Math.random() * 10, phase: 0, speed: 0, turn: 0, yaw: 0, hipsY: 0, hipsZ: 0, lean: 0,
    feel: Object.fromEntries(FEELINGS.map((f) => [f, 0])), want: {}, blinkAt: 2, blink: 0, talk: 0, talking: false, look: null, gaze: new Vector3(0, 0, 1), headYaw: 0, headPitch: 0, reach: null, reachW: 0, wheel: 0, gesture: null, gestureT: 0,
  };
  const feet = [new Vector3(), new Vector3()], pitch = [0, 0];
  const from = { cur: new Float32Array(N * 3), hipsY: 0, hipsZ: 0, feet: [new Vector3(), new Vector3()], pitch: [0, 0] };
  const pole = new Vector3();

  /** Points bone i (whose rest direction is `restDir`) along `dir` (root space); parent rotation given. */
  function aim(i, restDir, dir, parentQ, twistFwd) {
    q0.setFromUnitVectors(restDir, dir);
    if (twistFwd) {
      // keep the knee cap / toes facing forward: remove the roll the shortest arc adds
      v3.set(0, 0, 1).applyQuaternion(q0);
      const w = v2.copy(twistFwd).addScaledVector(dir, -twistFwd.dot(dir)).normalize();
      const u = v3.addScaledVector(dir, -v3.dot(dir)).normalize();
      const a = Math.atan2(v0.crossVectors(u, w).dot(dir), u.dot(w));
      q0.premultiply(q1.setFromAxisAngle(dir, a));
    }
    bones[i].quaternion.copy(q1.copy(parentQ).invert().multiply(q0));
    return q2.copy(q0);
  }
  const hipsQ = new Quaternion(), thighDir = new Vector3(), shinDir = new Vector3(), hipP = new Vector3(), ankP = new Vector3(), kneeP = new Vector3(), fwd = new Vector3(), qT = new Quaternion(), qS = new Quaternion(), rT = new Vector3(), rS = new Vector3();
  function legIK(side, foot, pit, splay, twist = 0) {
    const S = side ? 'R' : 'L';
    const iT = B[`thigh${S}`], iS = B[`shin${S}`], iF = B[`foot${S}`];
    hipP.copy(rest[iT]).sub(rest[0]).applyQuaternion(hipsQ).add(bones[0].position);
    const l1 = rest[iT].distanceTo(rest[iS]), l2 = rest[iS].distanceTo(rest[iF]);
    ankP.copy(foot);
    let d = hipP.distanceTo(ankP);
    const max = (l1 + l2) * 0.9995;
    if (d > max) (ankP.sub(hipP).multiplyScalar(max / d).add(hipP), (d = max));
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const dir = v0.copy(ankP).sub(hipP).divideScalar(d);
    fwd.set(Math.sin(splay), 0, Math.cos(splay)).applyQuaternion(hipsQ);
    pole.copy(fwd).addScaledVector(dir, -fwd.dot(dir)).normalize();
    kneeP.copy(hipP).addScaledVector(dir, a).addScaledVector(pole, h);
    thighDir.copy(kneeP).sub(hipP).normalize();
    shinDir.copy(ankP).sub(kneeP).normalize();
    rT.copy(rest[iS]).sub(rest[iT]).normalize();
    rS.copy(rest[iF]).sub(rest[iS]).normalize();
    fwd.copy(pole);
    qT.copy(aim(iT, rT, thighDir, hipsQ, fwd));
    qS.copy(aim(iS, rS, shinDir, qT, fwd));
    q0.setFromEuler(e0.set(pit, splay + twist, 0, 'YXZ'));
    bones[iF].quaternion.copy(q1.copy(qS).invert().multiply(q0));
  }
  /** Bends an arm so the hand reaches a point (root space), elbow kept low and out. */
  const elbowPole = new Vector3(), chestQ = new Quaternion(), shP = new Vector3(), hq = new Quaternion();
  function armIK(S, point, w) {
    const k = S === 'L' ? 1 : -1;
    const iA = B[`arm${S}`], iF = B[`fore${S}`], iH = B[`hand${S}`];
    bones[iA].parent.updateWorldMatrix(true, false);
    m0.copy(root.matrixWorld).invert().multiply(bones[iA].parent.matrixWorld);
    chestQ.setFromRotationMatrix(m0);
    shP.copy(bones[iA].position).applyMatrix4(m0);
    const l1 = b.upper, l2 = b.fore;
    ankP.copy(point);
    let d = shP.distanceTo(ankP);
    const max = (l1 + l2) * 0.995;
    if (d > max) (ankP.sub(shP).multiplyScalar(max / d).add(shP), (d = max));
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const dir = v0.copy(ankP).sub(shP).divideScalar(d);
    elbowPole.set(k * 0.55, -1, -0.25);
    pole.copy(elbowPole).addScaledVector(dir, -elbowPole.dot(dir)).normalize();
    kneeP.copy(shP).addScaledVector(dir, a).addScaledVector(pole, h);
    thighDir.copy(kneeP).sub(shP).normalize();
    shinDir.copy(ankP).sub(kneeP).normalize();
    rT.copy(rest[iF]).sub(rest[iA]).normalize();
    rS.copy(rest[iH]).sub(rest[iF]).normalize();
    hq.copy(bones[iA].quaternion);
    qT.copy(aim(iA, rT, thighDir, chestQ));
    bones[iA].quaternion.copy(q0.copy(hq).slerp(bones[iA].quaternion, w));
    hq.copy(bones[iF].quaternion);
    aim(iF, rS, shinDir, qT);
    bones[iF].quaternion.copy(q0.copy(hq).slerp(bones[iF].quaternion, w));
  }

  const plant = createPlant();
  const spinQ = new Quaternion(), X = new Vector3(1, 0, 0);
  const ctx = { G: gaitOf(id), air: 0, vy: 0, squat: 0, push: 0, bank: 0, brisk: 0, guard: 0, spin: 0, spinY: 0.5, loose: [false, false], stance: [true, true], t: 0, phase: 0, speed: 0, run: 0, b, wheel: 0, gesture: null, g: 0, out: null, hipsY: 0, hipsZ: 0, feet, pitch, splay: 0.1, kind: id, set(bone, x = 0, y = 0, z = 0) { const i = B[bone] * 3; ctx.out[i] = x; ctx.out[i + 1] = y; ctx.out[i + 2] = z; }, add(bone, x = 0, y = 0, z = 0) { const i = B[bone] * 3; ctx.out[i] += x; ctx.out[i + 1] += y; ctx.out[i + 2] += z; } };

  const api = {
    id, root, bones, body: b, state: s,
    headBone: bones[B.head], hand: (side) => bones[B[`hand${side}`]], bone: (name) => bones[B[name]],
    /** Changes what the body is doing; the change is blended over `time` seconds. */
    pose(name, { time = 0.4 } = {}) {
      if (!POSES[name] || s.pose === name) return;
      from.cur.set(cur); from.hipsY = s.hipsY; from.hipsZ = s.hipsZ;
      for (let i = 0; i < 2; i++) (from.feet[i].copy(feet[i]), (from.pitch[i] = pitch[i]));
      s.prev = s.pose; s.pose = name; s.blend = 0; s.blendTime = time;
    },
    /** A feeling or several: api.feel({ smile: .6 }). Everything not named eases back to rest. */
    feel(want = {}) { s.want = want; },
    talk(on) { s.talking = on; },
    /** Looks at a world point (Vector3) or nothing (null). */
    lookAt(p) { s.look = p; },
    /** Reaches with a hand toward a world point: { hand: 'R', point } or null. */
    reach(r) { s.reach = r ?? null; if (r) s.lastReach = r; },
    /** A one-shot of the whole body, or `null` to let go of it. One that cuts into another is eased into, not jumped to. */
    gesture(name) { if (s.gesture && s.gestureT > 0.02 && s.blend >= 1) { from.cur.set(cur); from.hipsY = s.hipsY; from.hipsZ = s.hipsZ; for (let i = 0; i < 2; i++) (from.feet[i].copy(feet[i]), (from.pitch[i] = pitch[i])); s.blend = 0; s.blendTime = 0.09; } s.gesture = name; s.gestureT = 0; },
    /** What the body is up against: { air 0…1, vy, squat 0…1, push (m/s², + faster), bank (rad/s · speed), brisk, guard 0…1 (gloves up) }. */
    set forces(f) { s.forces = f; },
    set moving(v) { s.speed = v; },
    update(dt, { speed = 0, turn = 0, wheel = 0, ground = null } = {}) {
      s.t += dt;
      const F = s.forces, ease = (k, v, r) => { ctx[k] = damp(ctx[k], v, r, dt); };
      ease('air', F?.air ?? 0, F?.air ? 16 : 13); ease('vy', F?.vy ?? 0, 18); ctx.squat = F?.squat ?? 0; ease('push', F?.push ?? 0, 9); ease('bank', F?.bank ?? 0, 7); ease('brisk', F?.brisk ?? 0, 4); ease('guard', F?.guard ?? 0, 22);
      ctx.spin = 0; ctx.yaw = 0; ctx.loose[0] = ctx.loose[1] = false;
      s.speed = damp(s.speed, speed, 9, dt);
      s.turn = damp(s.turn, turn, 8, dt);
      s.wheel = damp(s.wheel, wheel, 10, dt);
      // pose → target angles, hips, feet
      target.fill(0);
      Object.assign(ctx, { t: s.t, speed: s.speed, turn: s.turn, wheel: s.wheel, out: target, hipsY: 0, hipsZ: 0, splay: 0.1 });
      const def = POSES[s.pose];
      if (def.walks) {
        walkFeet(ctx, s, s.speed, dt);
      } else for (let i = 0; i < 2; i++) (feet[i].set((i ? -1 : 1) * b.hipX * 1.05, b.ankle, -0.018), (pitch[i] = 0));
      def.apply(ctx);
      if (s.gesture) {
        s.gestureT += dt;
        const G = POSES.gestures[s.gesture];
        const k = !G ? 0 : G.own ? 1 : Math.sin(Math.min(1, s.gestureT / G.time) * Math.PI) ** 0.7;
        if (G) G.apply(ctx, k, s.gestureT);
        if (!G || s.gestureT >= G.time) s.gesture = null;
      }
      s.blend = Math.min(1, s.blend + dt / Math.max(0.01, s.blendTime));
      const e = s.blend * s.blend * (3 - 2 * s.blend);
      for (let i = 0; i < cur.length; i++) cur[i] = from.cur[i] + (target[i] - from.cur[i]) * e;
      if (e >= 1) cur.set(target);
      s.hipsY = from.hipsY + (ctx.hipsY - from.hipsY) * e;
      s.hipsZ = from.hipsZ + (ctx.hipsZ - from.hipsZ) * e;
      if (e < 1) for (let i = 0; i < 2; i++) { v0.copy(feet[i]); feet[i].lerpVectors(from.feet[i], v0, e); feet[i].y += Math.sin(Math.min(1, Math.max(0, e * 2 - i * 0.6)) * Math.PI) * 0.03; pitch[i] = from.pitch[i] + (pitch[i] - from.pitch[i]) * e; }

      // head and eyes toward what they look at
      let wy = 0, wp = 0, gx = 0, gy = 0;
      if (s.look) {
        bones[B.neck].getWorldPosition(v1);
        v0.copy(s.look).sub(v1).applyQuaternion(root.getWorldQuaternion(q0).invert());
        const yaw = Math.atan2(v0.x, v0.z), pit = -Math.atan2(v0.y - 0.16, Math.hypot(v0.x, v0.z));
        const chest = cur[B.spine * 3 + 1] + cur[B.chest * 3 + 1] + cur[1];
        const y = angDelta(yaw - chest);
        wy = Math.max(-1.05, Math.min(1.05, y)) * (Math.abs(yaw) > 2.5 ? 0 : 0.86);
        wp = Math.max(-0.55, Math.min(0.5, pit)) * 0.8;
        gx = Math.max(-0.42, Math.min(0.42, y - s.headYaw)); gy = Math.max(-0.26, Math.min(0.26, pit - s.headPitch));
      } else {
        gx = 0.12 * Math.sin(s.t * 0.7) * Math.sin(s.t * 0.23 + 1); gy = 0.05 * Math.sin(s.t * 0.4);
      }
      s.headYaw = damp(s.headYaw, wy, 5, dt);
      s.headPitch = damp(s.headPitch, wp, 5, dt);
      // small, quick eye movements
      const dart = (Math.sin(s.t * 1.9) > 0.96 ? 0.1 : 0) - (Math.sin(s.t * 1.3 + 2) > 0.97 ? 0.08 : 0);
      s.gaze.set(damp(s.gaze.x, Math.sin(gx + dart), 16, dt), damp(s.gaze.y, -Math.sin(gy) - 0.02, 16, dt), 1);
      eyeMat.userData.gaze.copy(s.gaze).normalize();

      // apply
      for (let i = 0; i < N; i++) bones[i].quaternion.setFromEuler(e0.set(cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2], 'YXZ'));
      bones[0].position.set(rest[0].x + (ctx.hipsX || 0) * e, rest[0].y + s.hipsY, rest[0].z + s.hipsZ);
      ctx.hipsX = 0;
      hipsQ.copy(bones[0].quaternion);
      q0.setFromEuler(e0.set(s.headPitch * 0.42, s.headYaw * 0.42, 0, 'YXZ')); bones[B.neck].quaternion.multiply(q0);
      q0.setFromEuler(e0.set(s.headPitch * 0.58, s.headYaw * 0.58, s.headYaw * -0.06, 'YXZ')); bones[B.head].quaternion.multiply(q0);
      // a foot that stands stays where it stands: the body goes over it, and it follows with a step (plant.js)
      const held = def.walks && ctx.air < 0.3 && !ctx.spin;
      if (held) plant.update(dt, { x: root.position.x, z: root.position.z, yaw: root.rotation.y }, feet, ctx.stance, s.speed, ctx.loose); else plant.clear();
      // right over: the body turns about its own middle, and the legs with it
      if (ctx.spin) { spinQ.setFromAxisAngle(X, ctx.spin); v1.set(0, ctx.spinY, 0); bones[0].position.sub(v1).applyQuaternion(spinQ).add(v1); bones[0].quaternion.premultiply(spinQ); hipsQ.copy(bones[0].quaternion); }
      // a foot rests on the ground it is over
      for (let i = 0; i < 2; i++) {
        v3.copy(feet[i]);
        if (held) v3.add(plant.out[i]);
        if (ctx.spin) v3.sub(v1.set(0, ctx.spinY, 0)).applyQuaternion(spinQ).add(v1);
        if (ground && def.grounded !== false && ctx.air < 0.5) v3.y += ground(v3.x, v3.z);
        legIK(i, v3, pitch[i] + ctx.spin, (i ? -1 : 1) * ctx.splay, (held ? plant.twist[i] : 0) + ctx.yaw);
      }
      // a hand on something
      s.reachW = damp(s.reachW, s.reach ? 1 : 0, 6, dt);
      if (s.reachW > 0.01 && s.lastReach) {
        v1.copy(s.lastReach.point);
        root.updateWorldMatrix(true, false);
        root.worldToLocal(v1);
        armIK(s.lastReach.hand || 'R', v1, s.reachW);
      }
      if (def.hands) for (const S of ['L', 'R']) { def.hands(ctx, S, v2); v1.copy(v2); armIK(S, v1, e); }

      // the face
      s.blinkAt -= dt;
      if (s.blinkAt < 0) (s.blinkAt = 1.8 + Math.random() * 3.6), (s.blink = 1);
      s.blink = Math.max(0, s.blink - dt * 6.5);
      s.talk = damp(s.talk, s.talking ? 0.32 + 0.3 * Math.sin(s.t * 13) + 0.22 * Math.sin(s.t * 21 + 1) : 0, 18, dt);
      for (let i = 0; i < FEELINGS.length; i++) {
        const f = FEELINGS[i];
        s.feel[f] = damp(s.feel[f], s.want[f] || 0, 5, dt);
        let v = s.feel[f];
        if (f === 'blink') v = Math.max(v, Math.sin(Math.min(1, s.blink) * Math.PI));
        if (f === 'open') v = Math.max(v, s.talk);
        for (const m of feeling) m.morphTargetInfluences[i] = v;
      }
    },
    dispose() {
      root.removeFromParent();
      root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      skeleton.dispose();
    },
  };
  void Uint8BufferAttribute; void glassMaterial; void cloth;
  return api;
}
