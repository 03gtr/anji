/**
 * Snooki and Anji's husky. One skeleton, two characters: Snooki is Ryan's dog — amber eyes, navy collar, calm and
 * watchful, a dignified trot; hers has icy-blue eyes, a rose collar and a flower, and is quick, curious and playful.
 * Paws are placed like the people's feet: a paw on the ground does not slide.
 */
import { Bone, Euler, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Skeleton, SkinnedMesh, SphereGeometry, Vector3 } from 'three';
import { DOG_BONES, DOG_JOINTS as J, DOG_PARENT, D } from './dog-rig.js';
import { eyeMaterial, furMaterial, tintMaterial } from '../engine/materials.js';
import { unpack } from '../engine/meshpack.js';

export const DOGS = {
  snooki: { iris: '#b8722a', collar: '#1d2b5c', tag: '#3a72d8', scale: 1.04, wag: 6.5, energy: 0.55, ears: 0.9 },
  husky: { iris: '#6fc6f5', collar: '#a52a50', tag: '#f3c6d3', scale: 0.94, wag: 11, energy: 1, ears: 1.25, flower: true },
};
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const LEGS = ['FL', 'FR', 'BL', 'BR'];
const v0 = new Vector3(), v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), q0 = new Quaternion(), q1 = new Quaternion(), e0 = new Euler();

/** What each posture asks of the body: hips/chest height change, pitch, and where the paws go. */
const STANCES = {
  stand: () => ({}),
  sit: () => ({ hipsY: -0.27, hipsPitch: -0.62, chest: 0.1, neck: 0.3, back: { y: 0, z: 0.13, x: 0.03 }, front: { z: -0.055 }, tail: -1.1 }),
  lie: () => ({ hipsY: -0.315, hipsPitch: 0.0, chestDrop: 0, neck: -0.05, back: { z: 0.13, x: 0.075 }, front: { z: 0.2, x: 0.01 }, tail: -0.9 }),
  sleep: (t) => ({ hipsY: -0.335 + 0.004 * S(t * 1.2), hipsPitch: 0.02, neck: 0.92, head: -0.32, roll: 0.12, back: { z: 0.15, x: 0.09 }, front: { z: 0.2, x: 0.02 }, tail: -1.2, eyes: 1 }),
  sniff: (t) => ({ hipsY: -0.02, hipsPitch: 0.1, neck: 1.15 + 0.06 * S(t * 7), head: 0.25 + 0.07 * S(t * 9), yaw: 0.22 * S(t * 1.1) }),
  bow: (t) => ({ hipsY: 0, hipsPitch: 0.44, neck: -0.62, front: { z: 0.17 }, bounce: Math.abs(S(t * 5)) * 0.02 }),
  shake: (t) => ({ roll: 0.22 * S(t * 34), headRoll: 0.4 * S(t * 34 + 1) }),
  paw: (t) => ({ hipsY: -0.27, hipsPitch: -0.62, chest: 0.1, neck: 0.3, back: { z: 0.13, x: 0.03 }, front: { z: -0.055 }, lift: 0.17 + 0.02 * S(t * 5), tail: -1.0 }),
  spin: () => ({}),
};

export function createDog(id, model, eyeAt, { tier = 'balanced', shadows = true } = {}) {
  const look = DOGS[id];
  const root = new Group();
  root.name = id;
  const inner = new Group();
  root.add(inner);
  const rest = DOG_BONES.map((n) => new Vector3(...J[n]));
  const bones = DOG_BONES.map((n) => Object.assign(new Bone(), { name: n }));
  DOG_BONES.forEach((n, i) => {
    bones[i].position.copy(rest[i]);
    const p = DOG_PARENT[n];
    if (p) (bones[i].position.sub(rest[D[p]]), bones[D[p]].add(bones[i]));
  });
  inner.add(bones[0]);
  root.updateMatrixWorld(true);
  const skeleton = new Skeleton(bones);
  inner.scale.setScalar(look.scale); // after the bind pose is taken
  const parts = unpack(model);
  const mats = { fur: furMaterial(tier), nose: tintMaterial(tier, '#ffffff', { roughness: 0.25 }), collar: tintMaterial(tier, look.collar), tag: tintMaterial(tier, look.tag, { roughness: 0.3, metalness: 0.5 }) };
  for (const [n, { geometry }] of parts) {
    const m = new SkinnedMesh(geometry, mats[n]);
    m.castShadow = shadows && n === 'fur'; m.receiveShadow = shadows; m.frustumCulled = false;
    inner.add(m);
    m.bind(skeleton, new Matrix4());
  }
  const eyeMat = eyeMaterial(tier, look.iris);
  const eyeG = new SphereGeometry(0.0158, 14, 10);
  const lidG = new SphereGeometry(0.0168, 14, 8, 0, TAU, 0, Math.PI / 2);
  const lidM = new MeshStandardMaterial({ color: '#e9e6ea', roughness: 0.95 });
  const lids = [];
  for (const k of [1, -1]) {
    const e = new Mesh(eyeG, eyeMat);
    e.position.set(k * eyeAt[0], eyeAt[1], eyeAt[2] - 0.0045).sub(rest[D.head]);
    const lid = new Mesh(lidG, lidM);
    lid.position.copy(e.position);
    lids.push(lid);
    bones[D.head].add(e, lid);
  }
  if (look.flower) {
    const g = new Group();
    const petal = new SphereGeometry(0.011, 8, 6);
    const pm = new MeshStandardMaterial({ color: '#f2a7bd', roughness: 0.7 }), cm = new MeshStandardMaterial({ color: '#f6d06a', roughness: 0.6 });
    for (let i = 0; i < 5; i++) { const p = new Mesh(petal, pm); p.position.set(C((i / 5) * TAU) * 0.0135, S((i / 5) * TAU) * 0.0135, 0); p.scale.set(1, 1, 0.45); g.add(p); }
    const c = new Mesh(petal, cm); c.scale.setScalar(0.6); c.position.z = 0.004; g.add(c);
    g.position.set(0.064, 0.8, 0.352).sub(rest[D.head]); g.rotation.y = 0.5;
    bones[D.head].add(g);
  }

  const s = { stance: 'stand', w: {}, t: Math.random() * 9, phase: 0, speed: 0, wag: 0.4, happy: 0.4, look: null, yaw: 0, pitch: 0, blinkAt: 2, blink: 0, pant: 0, ear: 0, trotting: 0 };
  const now = { hipsY: 0, hipsPitch: 0, neck: 0, head: 0, chest: 0, roll: 0, headRoll: 0, yaw: 0, tail: 0, bounce: 0, eyes: 0, lift: 0, bz: 0, bx: 0, fz: 0, fx: 0 };
  const paw = LEGS.map(() => new Vector3());
  const curl = [0, 0, 0, 0];
  const hipsQ = new Quaternion(), chestQ = new Quaternion(), qT = new Quaternion(), dir = new Vector3(), pole = new Vector3();

  function leg(i, parentQ, parentPos) {
    const L = LEGS[i], back = L[0] === 'B';
    const iU = D[`up${L}`], iL = D[`lo${L}`], iP = D[`paw${L}`];
    v0.copy(bones[iU].position).applyQuaternion(parentQ).add(parentPos);
    const l1 = rest[iU].distanceTo(rest[iL]), l2 = rest[iL].distanceTo(rest[iP]);
    v1.copy(paw[i]);
    let d = v0.distanceTo(v1);
    const max = (l1 + l2) * 0.998;
    if (d > max) (v1.sub(v0).multiplyScalar(max / d).add(v0), (d = max));
    d = Math.max(d, Math.abs(l1 - l2) + 0.004);
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    dir.copy(v1).sub(v0).normalize();
    pole.set(0, 0, back ? 1 : -1).applyQuaternion(parentQ);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    v2.copy(v0).addScaledVector(dir, a).addScaledVector(pole, h);
    v3.copy(rest[iL]).sub(rest[iU]).normalize();
    q0.setFromUnitVectors(v3, dir.copy(v2).sub(v0).normalize());
    bones[iU].quaternion.copy(q1.copy(parentQ).invert().multiply(q0));
    qT.copy(q0);
    v3.copy(rest[iP]).sub(rest[iL]).normalize();
    q0.setFromUnitVectors(v3, dir.copy(v1).sub(v2).normalize());
    bones[iL].quaternion.copy(q1.copy(qT).invert().multiply(q0));
    bones[iP].quaternion.copy(q1.copy(q0).invert()).multiply(q0.setFromEuler(e0.set(curl[i], 0, 0)));
  }

  const setRot = (n, x, y = 0, z = 0) => bones[D[n]].quaternion.setFromEuler(e0.set(x, y, z, 'YXZ'));
  return {
    id, root, state: s, look, headBone: bones[D.head],
    stance(n) { if (STANCES[n]) s.stance = n; },
    /** 0 still … 1 delighted: tail and ears. */
    mood(v) { s.happy = v; },
    lookAt(p) { s.look = p; },
    mouth(out = new Vector3()) { return bones[D.head].localToWorld(out.set(0, 0.68, 0.5).sub(rest[D.head])); },
    update(dt, { speed = 0, ground = null } = {}) {
      s.t += dt;
      s.speed = damp(s.speed, speed, 8, dt);
      const v = s.speed / look.scale;
      const st = STANCES[s.stance](s.t);
      const k = 7;
      const to = (n, val) => (now[n] = damp(now[n], val ?? 0, k, dt));
      to('hipsY', st.hipsY); to('hipsPitch', st.hipsPitch); to('neck', st.neck); to('head', st.head); to('chest', st.chest); to('tail', st.tail); to('bounce', st.bounce); to('eyes', st.eyes); to('lift', st.lift); to('yaw', st.yaw);
      now.roll = damp(now.roll, st.roll ?? 0, 30, dt); now.headRoll = damp(now.headRoll, st.headRoll ?? 0, 30, dt);
      to('bz', st.back?.z); to('bx', st.back?.x); to('fz', st.front?.z); to('fx', st.front?.x);

      // gait: a walk (four beats), a trot (diagonal pairs), a gallop
      const move = ease(0.03, 0.4, v), trot = ease(1.0, 1.7, v), run = ease(3.0, 4.4, v);
      const stance = 0.64 - 0.16 * trot - 0.16 * run;
      const cycle = 0.42 + 0.3 * v;
      s.phase = (s.phase + (v * dt) / cycle) % 1;
      const half = (cycle * stance) / 2;
      const walkOff = [0.25, 0.75, 0, 0.5], trotOff = [0.5, 0, 0, 0.5], runOff = [0.56, 0.46, 0, 0.1];
      for (let i = 0; i < 4; i++) {
        const off = walkOff[i] * (1 - trot) + trotOff[i] * trot;
        const p = (s.phase + off * (1 - run) + runOff[i] * run) % 1;
        const r = rest[D[`paw${LEGS[i]}`]];
        let z, y = 0, c = 0;
        if (p < stance) z = half - (p / stance) * 2 * half;
        else { const u = (p - stance) / (1 - stance), e = u * u * (3 - 2 * u); z = -half + e * 2 * half; y = (0.045 + 0.035 * trot + 0.05 * run) * S(u * Math.PI); c = 1.0 * S(u * Math.PI) * (1 - e * 0.5); }
        const back = i > 1, side = r.x > 0 ? 1 : -1;
        const near = 1 - 0.32 * trot;
        paw[i].set(r.x * (1 - move + move * near) + side * (back ? now.bx : now.fx), r.y + y * move, r.z + z * move + (back ? now.bz : now.fz));
        if (i === 0) (paw[i].y += now.lift, (paw[i].z += now.lift * 0.75));
        if (ground) paw[i].y += ground(paw[i].x * look.scale, paw[i].z * look.scale) / look.scale;
        curl[i] = c * move + (i === 0 ? now.lift * 4 : 0) + (now.hipsY < -0.2 && back ? 0 : 0);
      }
      const a = s.phase * TAU;
      const bob = S(a * 2) * 0.012 * trot * (1 - run) + S(a) * 0.035 * run;
      // body
      bones[0].position.set(0, rest[0].y + now.hipsY + bob + now.bounce - 0.012 * move, rest[0].z + (now.hipsY < -0.2 && now.hipsPitch < -0.3 ? 0.03 : 0));
      const breathe = S(s.t * (s.pant > 0.3 ? 9 : 2)) * 0.012;
      setRot('hips', now.hipsPitch + S(a + 0.6) * 0.13 * run, S(a) * 0.05 * move * (1 - run), now.roll + S(a) * 0.03 * move);
      setRot('spine', -0.3 * now.hipsPitch * (now.hipsPitch < 0 ? 0 : 0) + S(a + 2) * 0.16 * run + breathe * 0.3, -S(a) * 0.05 * move, now.roll * 0.4);
      setRot('chest', now.chest + S(a + 2.6) * 0.1 * run + breathe, -S(a) * 0.03 * move, 0);
      hipsQ.copy(bones[0].quaternion);
      // head: level however the body leans, turned to what holds its attention
      let ly = now.yaw, lp = 0;
      if (s.look) {
        bones[D.neck].getWorldPosition(v1);
        v0.copy(s.look).sub(v1).applyQuaternion(root.getWorldQuaternion(q0).invert());
        ly += Math.max(-1.15, Math.min(1.15, Math.atan2(v0.x, v0.z)));
        lp = Math.max(-0.75, Math.min(0.5, -Math.atan2(v0.y - 0.1, Math.hypot(v0.x, v0.z))));
      } else if (!s.speed) ly += 0.3 * S(s.t * 0.5 * look.energy) * S(s.t * 0.21);
      s.yaw = damp(s.yaw, ly, 6, dt); s.pitch = damp(s.pitch, lp, 6, dt);
      setRot('neck', now.neck * 0.7 + s.pitch * 0.4 + 0.1 * move + 0.2 * run - now.hipsPitch * (now.hipsPitch < 0 ? 0.55 : 0.2), s.yaw * 0.5, 0);
      setRot('head', now.neck * 0.3 + now.head + s.pitch * 0.6 - now.hipsPitch * (now.hipsPitch < 0 ? 0.4 : 0) - 0.06 * run + bob, s.yaw * 0.5, now.headRoll + (s.stance === 'stand' && !s.speed && s.look ? 0.1 * S(s.t * 0.35) * look.energy : 0));
      const wantPant = Math.max(run, trot * 0.6, s.happy > 0.8 ? 0.5 : 0) * (1 - now.eyes);
      s.pant = damp(s.pant, wantPant, 2, dt);
      setRot('jaw', s.pant * (0.3 + 0.06 * S(s.t * 14)) + (s.bark > 0 ? 0.42 * S(Math.min(1, s.bark * 5) * Math.PI) : 0));
      if (s.bark > 0) s.bark -= dt;
      const flick = S(s.t * 0.9 * look.ears) > 0.97 ? 0.3 : 0;
      s.ear = damp(s.ear, run * -0.55 + now.eyes * -0.35, 6, dt);
      setRot('earL', s.ear + flick, 0, 0); setRot('earR', s.ear + (S(s.t * 1.1 * look.ears + 2) > 0.97 ? 0.3 : 0), 0, 0);
      // the tail says how it feels
      s.wag = damp(s.wag, s.happy * (1 - now.eyes), 3, dt);
      const w = S(s.t * look.wag) * 0.55 * s.wag;
      setRot('tail1', now.tail * 0.75 - run * 0.5, w * 0.7, w * 0.5); setRot('tail2', now.tail * 0.3 - run * 0.4, w * 0.4, w * 0.4); setRot('tail3', now.tail * 0.2, w * 0.3, 0);

      // paws last
      v3.copy(bones[0].position);
      const hp = new Vector3().copy(v3);
      leg(2, hipsQ, hp); leg(3, hipsQ, hp);
      chestQ.copy(hipsQ).multiply(bones[1].quaternion);
      const cp = new Vector3().copy(bones[1].position).applyQuaternion(hipsQ).add(hp);
      cp.add(v2.copy(bones[2].position).applyQuaternion(chestQ));
      chestQ.multiply(bones[2].quaternion);
      leg(0, chestQ, cp); leg(1, chestQ, cp);
      // eyes
      s.blinkAt -= dt;
      if (s.blinkAt < 0) (s.blinkAt = 2 + Math.random() * 4), (s.blink = 1);
      s.blink = Math.max(0, s.blink - dt * 6);
      const shut = Math.max(now.eyes, S(s.blink * Math.PI));
      for (const l of lids) l.rotation.x = -1.0 + shut * 1.9;
      eyeMat.userData.gaze.set(0.25 * S(s.yaw), 0.02, 1).normalize();
    },
    bark() { s.bark = 0.45; },
    dispose() {
      root.removeFromParent();
      root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      skeleton.dispose();
    },
  };
}
