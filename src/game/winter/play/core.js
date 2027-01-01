/**
 * The winter as a place you are in: who is where, what they stand on, what they can reach, who is driving. Story scenes
 * (story/) and activities (play/) are written on top of this and know nothing about meshes or frames.
 */
import { toHer } from './speech.js';
import { Stopped, addWaits } from './waits.js';
import { Group, PointLight, SpotLight, Vector3 } from 'three';
import { createCells } from '../world/cells.js';
import { createLights } from '../world/lights.js';
import { createHorizon, createSky } from '../world/sky.js';
import { BOUNDS, nearestStreet, roadAt, roadEdge } from '../world/map.js';
import { height } from '../world/terrain.js';
import { SITES, REGION_NAMES, density, regionOf } from '../world/places.js';
import { local } from '../world/buildings.js';
import { world } from '../engine/materials.js';
import { createCamera } from '../engine/camera.js';
import { openModel } from '../engine/model-open.js';
import { pushOut } from '../engine/collide.js';
import { createHuman } from '../actors/human.js';
import { advance, createMotion, gaitOf, late, leapLate, overWhat, support, vault, VAULT } from '../actors/motion.js';
import { createDog } from '../actors/dog.js';
import { createCarModel } from '../vehicles/car-model.js';
import { CARS, createDrive, gripOf } from '../vehicles/drive.js';
import { VEHICLES } from '../vehicles/fleet.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const LIFT = { 3: 0.1, 2: 0.085, 1: 0.07, 0: 0.05, '-1': 0.035 };
export { Stopped };

/** What the feet are on, out in the world: road, pavement, a place's paving or bare ground. */
export function floorAt(x, z) {
  const h = height(x, z);
  for (const s of Object.values(SITES)) if (Math.abs(s.x - x) < s.r && Math.abs(s.z - z) < s.r && s.kind !== 'cliff' && Math.hypot(s.x - x, s.z - z) < s.r * 0.86) return h + 0.05;
  const r = roadAt(x, z);
  if (!r) return h;
  const e = r.d - r.s.r.half;
  if (e <= 0) return h + LIFT[r.s.r.k];
  return e < 1.5 && r.s.r.k >= 1 && density(x, z) > 0.12 ? h + 0.19 : h;
}

export async function createCore({ stage, controls, sound, progress, settings, hud, reduced = () => false }) {
  // the five models every visit begins with: sent for at once, so that they travel while the village is being laid out
  for (const f of [() => import('../assets/ryan.js'), () => import('../assets/anji.js'), () => import('../assets/dog.js'), () => import('../assets/car-zefiro.js'), () => import('../assets/car-hers.js')]) f().catch(() => {}); // asked for again, and heard, where they are needed
  const { scene, camera, tier, spec } = stage;
  const g = { stage, scene, controls, sound, settings, hud, progress, tier, time: 0, SITES, local, paused: false, dead: false };
  Object.defineProperty(g, 'w', { get: () => progress.w });
  const cells = (g.cells = createCells(scene, { tier, shadows: spec.shadows }));
  const farLights = (g.farLights = createLights(scene, cells.plan));
  const sky = (g.sky = createSky(scene, stage.renderer, { tier, shadows: spec.shadows, far: spec.far }));
  g.horizon = createHorizon(scene, cells.material, BOUNDS);
  // ── the space the player is in: the open world, or a house's rooms ──
  /** Ground that was laid for something and is no road of the map: { floor(x, z) → height or null, wall(p, r) → the way it pushed or null, free(car) } (drift/index.js). */
  g.pave = null;
  const outdoors = { name: 'world', floor: (x, z) => g.pave?.floor(x, z) ?? floorAt(x, z), height, solids: (x, z) => cells.solids(x, z), ceiling: null };
  g.space = outdoors;
  g.setSpace = (s) => { g.space = s ?? outdoors; cells.group.visible = g.space === outdoors; g.horizon.visible = g.space === outdoors; sky.indoor = g.space !== outdoors; };
  Object.defineProperty(g, 'indoors', { get: () => g.space !== outdoors });
  /** Extra solid things a scene puts down (a fallen tree, a crate). */
  const extra = (g.extra = new Set());
  function* solids(x, z) { yield* g.space.solids(x, z); if (!g.indoors) { for (const e of extra) yield e; for (const c of Object.values(cars)) if (c.root.visible && !c.show) yield c.solid; } }
  g.solids = solids;
  const cam = (g.cam = createCamera(camera, { follow: () => settings.get().camera ?? 1, ceiling: () => g.space.ceiling ?? null, height: (x, z) => g.space.height(x, z), solids: (x, z) => [...solids(x, z)].filter((s) => s.kind !== 'car'), reduced }));

  // ── people and dogs ──
  const actors = (g.actors = {});
  /** One at a time for each name: asked for twice while it is still coming, it comes once. */
  const coming = new Map();
  const once = (k, f) => { if (!coming.has(k)) coming.set(k, f().finally(() => coming.delete(k))); return coming.get(k); };
  const LOADERS = { ryan: () => import('../assets/ryan.js'), anji: () => import('../assets/anji.js'), jojo: () => import('../assets/jojo.js') };
  g.load = (id, o) => actors[id] ? Promise.resolve(actors[id]) : once(id, () => person(id, o));
  const person = async (id, { from = id, ...opts } = {}) => {
    const h = createHuman(from, await openModel((await LOADERS[from]()).default), { tier, shadows: spec.shadows, ...opts });
    const a = { id, kind: 'human', h, root: h.root, x: 0, z: 0, y: 0, yaw: 0, v: 0, vy: 0, turn: 0, car: null, seat: null, goal: null, follow: null, still: false, step: 0, r: 0.3, space: 'world', m: createMotion() };
    scene.add(h.root);
    return (actors[id] = a);
  };
  g.unload = (id) => { actors[id]?.h.dispose(); delete actors[id]; };
  let dogKit = null;
  g.loadDog = async (id) => {
    dogKit ??= import('../assets/dog.js').then(async (m) => ({ model: await openModel(m.default), EYE: m.EYE }));
    const { model, EYE } = await dogKit.catch((e) => { dogKit = null; throw e; }); // the next asking tries again
    const h = createDog(id, model, EYE, { tier, shadows: spec.shadows });
    scene.add(h.root);
    return (actors[id] = { id, kind: 'dog', h, root: h.root, x: 0, z: 0, y: 0, yaw: 0, v: 0, turn: 0, car: null, goal: null, follow: null, still: false, r: 0.24, idle: 0, trick: null, space: 'world' });
  };
  // ── cars ──
  const cars = (g.cars = {});
  const CAR_LOADERS = {
    zefiro: () => import('../assets/car-zefiro.js'), hers: () => import('../assets/car-hers.js'), gtr: () => import('../assets/car-gtr.js'), lambo: () => import('../assets/car-lambo.js'),
    rav4: () => import('../assets/car-rav4.js'), hilux: () => import('../assets/car-hilux.js'), navara: () => import('../assets/car-navara.js'),
  };
  g.loadCar = async (id, { from = id, colour } = {}) => {
    const mod = await CAR_LOADERS[from](), model = await openModel(mod.default);
    const m = createCarModel(from, { ...mod, default: model }, { tier, colour: colour ?? g.w.colour[from], look: g.w.look[from], shadows: spec.shadows });
    scene.add(m.root);
    const d = createDrive(from);
    const c = { id, from, m, d, root: m.root, driver: null, riders: [], lamps: false, signal: 0, brake: 0, ai: null, spin: 0, solid: { x: 0, z: 0, yaw: 0, w: CARS[from].half[0] * 2, d: CARS[from].half[1] * 2, h: 99, kind: 'car' }, show: false, rev: 0 };
    return (cars[id] = c);
  };
  g.unloadCar = (id) => { const c = cars[id]; if (!c) return; for (const a of Object.values(actors)) if (a.car === c) leaveNow(a); sound.engineOff(c.from); c.m.root.removeFromParent(); c.m.dispose(); delete cars[id]; };
  g.putCar = (id, x, z, yaw) => { const c = cars[id]; c.d.place(x, z, yaw); c.d.step(0.001, {}, { height: carFloor }); poseCar(c, 0.016); };
  const carFloor = (x, z) => { const laid = g.pave?.floor(x, z); if (laid !== undefined && laid !== null) return laid; const r = roadAt(x, z); return height(x, z) + (r && r.d < r.s.r.half + 0.6 ? LIFT[r.s.r.k] : 0.03); };

  // a few real lights, always the same number (adding one would rebuild every material)
  const lampN = { low: 1, balanced: 2, high: 4 }[tier];
  const bulbs = Array.from({ length: lampN }, () => { const l = new PointLight('#ffc37a', 0, 15, 1.7); scene.add(l); return l; });
  const beam = new SpotLight('#fff0d2', 0, 62, 0.62, 0.55, 1.05);
  scene.add(beam, beam.target);
  g.rig = { bulbs, beam };

  // ── waiting: how a story written top to bottom shares the frame (waits.js) ──
  const runWaits = addWaits(g, hud);
  const tickers = new Set();
  g.each = (f) => { tickers.add(f); return () => tickers.delete(f); };

  // ── things within reach ──
  const things = (g.things = new Map());
  /** { id, at: [x, z] | () => [x, z], r, label, act, when, space } */
  g.thing = (t) => { things.set(t.id, { r: 1.7, space: 'world', ...t }); return () => things.delete(t.id); };
  g.drop = (id) => things.delete(id);
  /** Resolves when the player uses this thing. */
  g.use = (t) => { let done = false; const off = g.thing({ ...t, act: () => { done = true; t.act?.(); } }); return g.wait(() => done).finally(off); };
  let near = null;
  g.act = () => { if (!near || g.busy) return; const t = near; near = null; hud.prompt(null); controls.held; Promise.resolve(t.act?.(g)).catch((e) => { if (!(e instanceof Stopped)) throw e; }); };

  // ── who the player is ──
  /** Words to the player, as she or he is spoken to. */
  g.her = (t) => (Array.isArray(t) ? t[g.who === 'anji' ? 1 : 0] : t && g.who === 'anji' ? toHer(t) : t); // [to him, to her], or one that the table can turn
  g.who = 'ryan';
  Object.defineProperty(g, 'me', { get: () => actors[g.who] });
  Object.defineProperty(g, 'car', { get: () => (g.me?.car && g.me.seat === 'driver' ? g.me.car : null) });
  g.setWho = (id) => { g.who = id; g.w.who = id; const a = actors[id]; a.goal = null; a.follow = null; cam.recentre(a.yaw); };
  g.put = (id, x, z, yaw = 0) => { const a = actors[id]; if (a.car) leaveNow(a); Object.assign(a, { x, z, yaw, v: 0, goal: null, aim: null, still: false, space: g.space.name }); a.root.visible = true; a.y = g.space.floor(x, z); if (a.kind === 'human') (a.h.pose('stand', { time: 0.01 }), calmBody(a)); else (a.h.stance('stand'), (a.trick = null)); place(a); };
  g.putAt = (id, site, lx, lz, face = 0) => { const s = SITES[site], [x, z] = local(s, lx, lz); g.put(id, x, z, s.yaw + face); };
  g.show = (id, on) => { const a = actors[id] ?? cars[id]; if (a) a.root.visible = on; };
  g.pos = (id) => { const a = actors[id]; if (!a) return [0, 0]; return a.car ? [a.car.d.x, a.car.d.z] : [a.x, a.z]; };
  g.dist = (a, b) => { const p = Array.isArray(a) ? a : SITES[a] ? [SITES[a].x, SITES[a].z] : g.pos(a), q = Array.isArray(b) ? b : SITES[b] ? [SITES[b].x, SITES[b].z] : g.pos(b); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
  const headOf = (id, out = new Vector3()) => { const a = actors[id]; a.root.updateWorldMatrix(true, true); return a.h.headBone.getWorldPosition(out).add(new Vector3(0, a.kind === 'human' ? 0.07 : 0.05, 0)); };
  g.headOf = headOf;

  function place(a) {
    if (a.car) return;
    a.root.position.set(a.x, a.y, a.z);
    a.root.rotation.set(0, a.yaw, 0);
  }
  // ── walking ──
  const p0 = { x: 0, z: 0 };
  /** On its feet, with nothing left of a jump or a roll. */
  function calmBody(a) { if (!a.m) return; const wind = a.m.wind; a.m = createMotion(); a.m.wind = wind; a.near = null; a.h.forces = null; }
  g.calmBody = calmBody;
  let jump = false; // asked for since the last frame
  g.hands = () => g.raw ?? idleInput; g.mayMove = null; // a game or a blow may hold the legs for a moment: () => 0…1
  controls.on('jump', () => { if (!g.busy && !g.paused && g.me && !g.me.car) { if (['sit', 'crouch'].includes(g.me.h.state.pose)) g.rise?.(); else jump = true; } });
  /** The player's own body, by the rules of actors/motion.js. */
  function move(a, wantX, wantZ, hands, dt) {
    const m = a.m, G = gaitOf(a.id), hold = g.mayMove?.(a) ?? 1, want = Math.min(1, Math.hypot(wantX, wantZ)) * hold, off = want > 0.01 ? wrap(Math.atan2(wantX, wantZ) - a.yaw) : 0;
    const near = (a.near = [...solids(a.x, a.z)]), floor = g.space.floor, under = support(floor(a.x, a.z), near, a.x, a.z, a.y), was = a.v, state = m.state;
    const edge = (x, z) => !g.space.edge || g.space.edge(x, z), room = (x, z) => { const q = { x, z }; return edge(x, z) && !pushOut(q, a.r * 0.9, floor(x, z), solids(x, z)); };
    const tame = Boolean(g.tame) || !g.freeOn, asked = jump && !tame; jump = false; // a chapter's fences are fences
    if (asked && !m.air && !m.vault && m.state !== 'tumble' && g.pace >= 1 && want > 0.25) {
      const o = overWhat(a, near, floor, room);
      if (o) { vault(m, { x0: a.x, z0: a.z, x1: o.x, z1: o.z, y0: a.y, y1: o.y, top: o.top, v: Math.max(1.6, Math.min(3.4, a.v)) }); a.h.gesture('vault'); sound.play('step', { on: surfaceOf(a.x, a.z), run: true }); g.onMove?.('vault', a); }
    }
    const r = advance(m, { want, run: hands.run, sprint: hands.sprint, jump: asked && !m.vault, off, v: a.v, y: a.y, under, slow: g.pace, tame: tame || g.pace < 1 }, G, dt);
    if (late(m)) leapLate(m, G);
    const ox = a.x, oz = a.z;
    if (m.vault || (state === 'vault' && m.state === 'land')) {
      const q = m.vault, k = q ? Math.min(1, m.t / VAULT.time) : 1; if (q) { a.x = q.x0 + (q.x1 - q.x0) * k; a.z = q.z0 + (q.z1 - q.z0) * k; }
      a.v = r.speed; a.turn = 0;
    } else {
      if (want > 0.01 && hold > 0) { const rate = clamp(off * G.turn, -G.turn, G.turn) * (m.air ? 0.35 : 1); a.turn = damp(a.turn, rate, 16, dt); a.yaw = wrap(a.yaw + (Math.abs(a.turn * dt) > Math.abs(off) ? off : a.turn * dt)); } else a.turn = damp(a.turn, 0, 12, dt);
      a.v += clamp(r.speed - a.v, -r.brake * dt, r.push * dt); if (a.v < 0.02) a.v = 0;
      p0.x = a.x + Math.sin(a.yaw) * a.v * dt; p0.z = a.z + Math.cos(a.yaw) * a.v * dt;
      if (a.push) { p0.x += a.push.x * dt; p0.z += a.push.z * dt; const k = Math.exp(-6 * dt); a.push.x *= k; a.push.z *= k; if (Math.hypot(a.push.x, a.push.z) < 0.05) a.push = null; } // shoved by somebody
      pushOut(p0, a.r, a.y, near); if (!g.indoors && !m.air) g.pave?.wall(p0, a.r);
      const f = floor(p0.x, p0.z);
      if (f - a.y > 0.75 || !edge(p0.x, p0.z)) { p0.x = ox; p0.z = oz; }
      a.x = p0.x; a.z = p0.z;
    }
    a.y = r.y;
    a.real = damp(a.real ?? 0, Math.min(Math.max(a.v, 0), Math.hypot(a.x - ox, a.z - oz) / Math.max(dt, 1e-4)), 18, dt);
    for (const e of r.on) {
      if (e.k === 'land') { sound.play('step', { on: surfaceOf(a.x, a.z), run: e.v > 3 }); if (e.v > 5) cam.shake(0.25); g.onMove?.('land', a, e.v); }
      if (e.k === 'tumble') { a.h.gesture('tumble'); a.h.feel({ smile: 0.7, open: 0.3 }); sound.play('hit', { v: 2 }); cam.shake(0.8); g.onMove?.('tumble', a, e.v); }
      if (e.k === 'up') a.h.feel({}); if (e.k === 'spent') g.onMove?.('spent', a);
    }
    if (m.state === 'jump' && state !== 'jump') { sound.play('step', { on: surfaceOf(a.x, a.z), run: true }); g.onMove?.('jump', a); }
    a.h.forces = { air: m.air ? 1 : 0, vy: m.vy, squat: m.squat, push: (a.v - was) / Math.max(dt, 1e-3), bank: a.turn * a.v * (m.air ? 0 : 1), brisk: m.state === 'brisk' ? 1 : m.state === 'sprint' ? 0.6 : 0, guard: a.guard ?? 0 };
    a.root.position.set(a.x, a.y, a.z); a.root.rotation.y = a.yaw;
  }
  function stride(a, wantX, wantZ, speed, dt) {
    if (a.m && (a.near || a.m.air || a.m.vault || a.h.state.forces)) calmBody(a); // led by a scene or by somebody's side: plain walking
    const want = Math.hypot(wantX, wantZ);
    const target = want > 0.01 ? speed * Math.min(1, want) : 0;
    if (want > 0.01) {
      const yaw = Math.atan2(wantX, wantZ), d = wrap(yaw - a.yaw);
      const rate = clamp(d * 9, -7.5, 7.5);
      a.turn = damp(a.turn, rate, 14, dt);
      a.yaw = wrap(a.yaw + (Math.abs(a.turn * dt) > Math.abs(d) ? d : a.turn * dt));
      // does not run sideways: slows while turning round
      a.v = damp(a.v, target * clamp(Math.cos(d) * 0.75 + 0.35, 0.05, 1), a.kind === 'dog' ? 6 : 5, dt);
    } else { a.turn = damp(a.turn, 0, 10, dt); a.v = damp(a.v, 0, 8, dt); if (a.v < 0.02) a.v = 0; }
    p0.x = a.x + Math.sin(a.yaw) * a.v * dt; p0.z = a.z + Math.cos(a.yaw) * a.v * dt;
    const ox = a.x, oz = a.z;
    if (a.v > 0 || a.pushed) {
      pushOut(p0, a.r, a.y, solids(p0.x, p0.z));
      const f = g.space.floor(p0.x, p0.z);
      if (f - a.y > 0.75 || (g.space.edge && !g.space.edge(p0.x, p0.z))) { p0.x = ox; p0.z = oz; } // too steep a step
      a.x = p0.x; a.z = p0.z;
    }
    // nobody stands inside anybody: the one who is not being played gives way
    if (a !== g.me && !a.trick) for (const b of Object.values(actors)) {
      if (b === a || b.car || b.space !== a.space) continue;
      const need = a.kind === 'human' && b.kind === 'human' ? 0.62 : 0.5, ex = a.x - b.x, ez = a.z - b.z, e = Math.hypot(ex, ez);
      if (e < need && e > 1e-4 && !(b.kind === 'human' && b.h.state.pose === 'crouch')) { const k = Math.min(need - e, 1.4 * dt); p0.x = a.x + (ex / e) * k; p0.z = a.z + (ez / e) * k; pushOut(p0, a.r, a.y, solids(p0.x, p0.z)); a.x = p0.x; a.z = p0.z; }
    }
    a.y = damp(a.y, g.space.floor(a.x, a.z), 18, dt);
    // how fast the body really moved, so the feet match it against a wall too
    a.real = damp(a.real ?? 0, Math.min(a.v, Math.hypot(a.x - ox, a.z - oz) / Math.max(dt, 1e-4)), 14, dt);
    a.root.position.set(a.x, a.y, a.z);
    a.root.rotation.y = a.yaw;
  }
  const surfaceOf = (x, z) => { if (g.indoors) return 'wood'; if (world.uSnow.value > 0.45) return 'snow'; return roadEdge(x, z) < 1.5 || Object.values(SITES).some((s) => Math.hypot(s.x - x, s.z - z) < s.r * 0.8) ? 'stone' : 'dirt'; };
  const groundUnder = (a) => {
    if (g.indoors || a.m?.air) return null;
    const c = Math.cos(a.yaw), s = Math.sin(a.yaw), f = (lx, lz) => { const x = a.x + lx * c + lz * s, z = a.z - lx * s + lz * c, h = g.space.floor(x, z); return (a.near ? support(h, a.near, x, z, a.y) : h) - a.y; };
    return (lx, lz) => clamp(f(lx, lz), -0.24, 0.24);
  };

  /** Sends somebody somewhere on foot. */
  g.walk = (id, x, z, { speed = 1.45, near: stop = 0.25, face = null, timeout = 25, honest = false, giveUp = Infinity } = {}) => {
    const a = actors[id];
    a.goal = { x, z, speed, stop, face, t: 0, timeout, done: false, stuck: 0, honest, giveUp }; // honest: when it cannot be reached he stops where he is; giveUp: after so many seconds of getting no nearer
    const goal = a.goal;
    return g.wait(() => goal.done || a.goal !== goal);
  };
  g.walkTo = (id, site, lx, lz, o) => { const [x, z] = local(SITES[site], lx, lz); return g.walk(id, x, z, o); };
  g.face = (id, x, z, time = 0.5) => { const a = actors[id]; const yaw = Math.atan2(x - a.x, z - a.z); a.aim = { yaw, t: time }; return g.sleep(time); };
  /** Two people turn to each other. When one is the player on foot, she or he stands for it: a second of running would leave the talk behind. Nor does the other walk on while talking. */
  g.facing = async (a, b) => { if (actors[a]) actors[a].goal = null; const p = g.pos(b), free = (a === g.who || b === g.who) && g.me && !g.me.car ? g.hold() : null; try { return await g.face(a, p[0], p[1]); } finally { free?.(); } };
  function pursue(a, dt) {
    const q = a.goal, dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz);
    q.t += dt;
    if (d < q.stop || q.t > q.timeout || q.stuck > q.giveUp) {
      if (q.t > q.timeout && d > q.stop && !q.honest) { a.x = q.x; a.z = q.z; }
      if (q.face !== null) a.aim = { yaw: q.face, t: 0.5 };
      q.done = true; a.goal = null;
      return stride(a, 0, 0, 0, dt);
    }
    // round an obstacle: when the way does not get shorter, lean to one side for a moment
    q.best = Math.min(q.best ?? d, d);
    q.stuck = d < q.best + 0.02 && (a.real ?? 0) > 0.25 * q.speed ? Math.max(0, q.stuck - dt) : q.stuck + dt;
    const bend = q.stuck > 0.5 ? (Math.floor(q.stuck / 2.2) % 2 ? -1 : 1) * 1.15 : 0;
    const yaw = Math.atan2(dx, dz) + bend;
    stride(a, Math.sin(yaw), Math.cos(yaw), q.speed * clamp(d / 0.8, 0.4, 1), dt);
  }
  /** Keeps somebody by somebody: { of, side, back, gap, run } */
  function keepBy(a, dt, f = a.follow) {
    const L = actors[f.of];
    if (!L) return stride(a, 0, 0, 0, dt);
    const c = Math.cos(L.yaw), s = Math.sin(L.yaw);
    const tx = L.x + (f.side || 0) * c - (f.back ?? 1) * s, tz = L.z - (f.side || 0) * s - (f.back ?? 1) * c;
    const d = Math.hypot(tx - a.x, tz - a.z), dl = Math.hypot(L.x - a.x, L.z - a.z);
    if (dl > 45) { a.x = tx; a.z = tz; a.y = g.space.floor(tx, tz); }
    const go = d > (a.going ? 0.45 : f.gap ?? 1.3);
    a.going = go;
    if (!go) { a.idle = (a.idle || 0) + dt; return stride(a, 0, 0, 0, dt); }
    a.idle = 0;
    const most = a.kind === 'dog' ? 6.2 : 4.4;
    const sp = clamp(Math.max(L.v, 0.8) + (d - 0.8) * 1.1, 0.7, most);
    a.lost = (a.real ?? 0) < 0.25 * sp ? (a.lost || 0) + dt : 0;
    const yaw = Math.atan2(tx - a.x, tz - a.z) + (a.lost > 0.6 ? (Math.floor(a.lost / 1.6) % 2 ? -1 : 1) * 1.2 : 0);
    if (a.lost > 7) (a.x = tx), (a.z = tz), (a.lost = 0);
    stride(a, Math.sin(yaw), Math.cos(yaw), sp, dt);
  }

  // ── getting in and out ──
  const carPoint = (c, lx, ly, lz) => { c.root.updateWorldMatrix(true, true); return c.m.body.localToWorld(new Vector3(lx, ly, lz)); };
  const doorOf = (c, side) => { const p = carPoint(c, side * (CARS[c.from].half[0] + 0.42), 0, c.m.spec.hinge[2] - 0.98); return [p.x, p.z]; };
  g.doorOf = (id) => doorOf(cars[id], 1);
  const SEATS = { driver: [0.37, 1], front: [-0.37, -1] };
  const chase = (c, o = {}) => cam.mode(g.cockpit ? 'cockpit' : 'chase', { yaw: g.cockpit ? 0 : c.d.yaw, far: c.show ? 5.6 : CARS[c.from].cam, ...o });
  g.chase = chase;
  function seatNow(a, c, seat) {
    const [sx] = SEATS[seat] ?? SEATS.front;
    a.car = c; a.seat = seat; a.goal = null; a.v = 0;
    c.m.body.add(a.root);
    a.root.position.set(sx, CARS[c.from].seat, CARS[c.from].sz); a.root.rotation.set(0, 0, 0);
    a.h.pose(seat === 'driver' ? 'drive' : 'ride', { time: 0.45 });
    if (seat === 'driver') c.driver = a.id; else if (!c.riders.includes(a.id)) c.riders.push(a.id);
  }
  function leaveNow(a, side = null) {
    const c = a.car;
    if (!c) return;
    const s = side ?? (a.seat === 'driver' ? 1 : -1);
    const [x, z] = doorOf(c, s);
    // put out of it by whatever way: no wheel in her hands afterwards, and no engine running for nobody
    if (c.driver === a.id) { c.driver = null; c.d.on = false; c.lamps = false; sound.engineOff(c.from); }
    if (a.id === g.who) { controls.driving = false; hud.drive(false); c.m.cabin?.(false); }
    c.riders = c.riders.filter((r) => r !== a.id);
    a.car = null; a.seat = null;
    scene.add(a.root);
    Object.assign(a, { x, z, yaw: c.d.yaw, y: g.space.floor(x, z), v: 0 });
    if (a.kind === 'human') a.h.pose('stand', { time: 0.5 }); else a.h.stance('stand');
    place(a);
  }
  /** Out of a car at once, and the dogs that rode along (where nobody is looking). */
  g.leaveSeat = (id) => { const c = actors[id]?.car; if (!c) return; for (const r of [...c.riders]) if (actors[r]?.kind === 'dog') leaveNow(actors[r]); leaveNow(actors[id]); c.d.on = false; c.lamps = false; sound.engineOff(c.from); };
  /** Does the player sit, on a bench or by the fire? */
  g.sits = () => Boolean(g.me && !g.me.car && ['sit', 'crouch'].includes(g.me.h?.state.pose));
  /** Walks to the door, gets in, starts the engine. Dogs that belong to the travellers hop in the back. */
  g.enter = async (id, carId, seat = 'driver', { quick = false } = {}) => {
    const a = actors[id], c = cars[carId], me = id === g.who;
    if (me && !quick && g.sits()) return; // who sits does not walk: they get up first
    const free = me ? g.hold() : null;
    try {
      const k = SEATS[seat][1];
      if (!quick) {
        const [x, z] = doorOf(c, k);
        if (Math.hypot(a.x - x, a.z - z) < 14) await g.walk(id, x, z, { near: 0.35, timeout: 4 });
        a.aim = { yaw: wrap(c.d.yaw - (k * Math.PI) / 2), t: 0.3 };
        sound.play('doorOpen'); c.m.door(seat, 1);
        a.h.reach({ hand: k > 0 ? 'L' : 'R', point: carPoint(c, k * CARS[c.from].half[0], 0.8 + c.m.spec.up, c.m.spec.hinge[2] - 0.75) });
        await g.sleep(0.45);
        a.h.reach(null);
        // down onto the seat
        const from = a.root.position.clone(), to = new Vector3(), y0 = a.yaw;
        a.h.pose(seat === 'driver' ? 'drive' : 'ride', { time: 0.7 });
        a.still = true;
        const t0 = g.time;
        await g.wait(() => { const t = clamp((g.time - t0) / 0.7, 0, 1), e = t * t * (3 - 2 * t); to.copy(carPoint(c, SEATS[seat][0], CARS[c.from].seat, CARS[c.from].sz)); a.root.position.lerpVectors(from, to, e); a.root.rotation.y = y0 + wrap(c.d.yaw - y0) * e; return t >= 1; });
        a.still = false; c.m.door(seat, 0);
        sound.play('door');
      } else c.m.door(seat, 0, true);
      seatNow(a, c, seat);
      if (seat === 'driver') {
        let left = false;
        if (!c.show) for (const dog of g.dogsOf?.(id) ?? []) if (actors[dog] && !actors[dog].car && g.dist(dog, id) < 25) { if (g.dogIn(dog, c) === false) (left = true), g.dogWait(dog); }
        if (left) hud.toast('ماكو مكان للكلاب بهاي السيارة. ينتظرون هنا لحد ما ترجعون.', 'hint', 4200);
        if (!quick && !c.show) { sound.play('starter'); await g.sleep(0.6); }
        if (!c.show) c.d.on = true;
        c.lamps = sky.night > 0.3 || sky.state.w.haze > 0.3;
        if (me) { controls.driving = true; chase(c, { time: quick ? 0 : 1 }); hud.drive(true); }
      } else if (me) cam.mode('chase', { yaw: c.d.yaw, far: CARS[c.from].cam });
    } finally { free?.(); }
  };
  /** Onto the back seat; false when this car has no seat left for a dog. */
  g.dogIn = (dog, c) => { const a = actors[dog], at = CARS[c.from].dogs[c.riders.filter((r) => actors[r]?.kind === 'dog').length]; if (!at) return false; a.car = c; a.seat = 'back'; a.goal = null; a.waits = false; c.riders.push(dog); c.m.body.add(a.root); a.root.position.set(...at); a.root.rotation.set(0, 0, 0); a.h.stance('sit'); return true; };
  /** A dog with no seat sits where it is, and follows again when they come back (life.js). */
  g.dogWait = (dog) => { const a = actors[dog]; a.follow = null; a.goal = null; a.waits = true; a.h.stance('sit'); };
  g.leave = async (id = g.who, { quick = false } = {}) => {
    const a = actors[id], c = a.car, me = id === g.who;
    if (!c) return;
    const free = me ? g.hold() : null;
    try {
      if (a.seat === 'driver' && !c.show) { c.d.on = false; c.lamps = false; c.signal = 0; sound.engineOff(c.from); }
      const at = a.seat;
      if (!quick) (sound.play('doorOpen'), c.m.door(at, 1), await g.sleep(0.4));
      // the side that has room
      const side = a.seat === 'driver' ? 1 : -1;
      const [x, z] = doorOf(c, side), q = { x, z };
      const blocked = pushOut(q, 0.3, a.y, [...g.space.solids(x, z), ...extra]);
      leaveNow(a, blocked ? -side : side);
      if (!quick) sound.play('door');
      c.m.door(at, 0, quick);
      if (me) {
        for (const r of [...c.riders]) if (actors[r]) (leaveNow(actors[r], actors[r].kind === 'dog' ? side : -side), actors[r].kind === 'dog' && (actors[r].z += 0.8));
        controls.driving = false; hud.drive(false); c.m.cabin(false);
        cam.mode('walk', { yaw: a.yaw, time: quick ? 0 : 0.9 });
      }
      if (VEHICLES.includes(c.id)) g.w.cars[c.id] = [c.d.x, c.d.z, c.d.yaw];
    } finally { free?.(); }
  };
  g.leaveNow = (id) => leaveNow(actors[id]);
  g.seatNow = (id, c, seat) => seatNow(actors[id], c, seat);

  // ── cars on the road ──
  const push = (c) => (p, r) => { const n = pushOut(p, r, c.d.y, solids(p.x, p.z), c.solid), w = g.pave?.wall(p, r); return n ?? w; };
  function poseCar(c, dt) {
    const d = c.d, m = c.m;
    m.root.position.set(d.x, d.y, d.z);
    m.root.rotation.set(d.groundPitch, d.yaw, -d.groundRoll * 0 + Math.atan2(0, 1), 'YXZ');
    m.root.rotation.z = d.groundRoll;
    m.body.position.y = d.heave * 0.4;
    m.body.rotation.set(d.pitch, 0, -d.roll);
    m.update(dt);
    c.spin += (d.v / m.spec.R) * dt * (1 + d.spin * 1.5);
    for (const w of m.wheels) { w.hub.rotation.y = w.front ? d.steer : 0; w.spin.rotation.x = c.spin; }
    m.steer.rotation.z = -d.steer * 4.2;
    Object.assign(c.solid, { x: d.x, z: d.z, yaw: d.yaw });
    const blink = c.signal && Math.sin(g.time * 8.5) > 0 ? 1 : 0;
    if (c.signal && blink !== c.wasBlink && c.driver === g.who) sound.play('tick');
    c.wasBlink = blink;
    m.lights({ head: c.lamps ? 1 : 0, brake: d.on && (d.brake > 0.1 || d.v < -0.2) ? 1 : 0, left: c.signal === 1 ? blink : 0, right: c.signal === -1 ? blink : 0 });
  }
  /** A car that finds its own way along points: { path, speed, i, stop } */
  function pilot(c) {
    const a = c.ai, d = c.d;
    while (a.i < a.path.length - 1 && Math.hypot(a.path[a.i][0] - d.x, a.path[a.i][1] - d.z) < 5 + Math.abs(d.v) * 0.45) a.i++;
    const t = a.path[a.i], want = Math.atan2(t[0] - d.x, t[1] - d.z), off = wrap(want - d.yaw);
    const next = a.path[Math.min(a.path.length - 1, a.i + 1)], bend = Math.abs(wrap(Math.atan2(next[0] - t[0], next[1] - t[1]) - want));
    const last = a.i === a.path.length - 1, left = Math.hypot(t[0] - d.x, t[1] - d.z);
    if (last && left < 7) a.done = true;
    const sp = a.done || a.hold ? 0 : Math.min(a.speed, last ? 3 + left * 0.35 : 99, a.speed / (1 + Math.abs(off) * 1.6 + (left < 22 ? bend * 1.4 : 0)));
    return { steer: clamp(off * 2.1, -1, 1), gas: d.v < sp ? clamp((sp - d.v) * 0.4, 0.12, 0.9) : 0, brake: d.v > sp + 1 ? clamp((d.v - sp) * 0.2, 0.1, 1) : sp === 0 && d.v > 0.2 ? 0.5 : 0 };
  }
  g.gripAt = (x, z, trail = 0) => { const road = roadEdge(x, z) < 0.5; return gripOf({ road, trail, wet: world.uWet.value, snow: Math.min(1, world.uSnow.value * (road ? 0.75 : 1)) }); };

  /** The body over the feet, and one footstep for each foot that lands. */
  const tread = (g.tread = (a, dt) => {
    a.h.update(dt, { speed: a.real ?? a.v, turn: a.turn, ground: groundUnder(a) });
    if (a.kind === 'human' && (a.real ?? 0) > 0.4 && !a.m?.air && !a.m?.vault) { const n = Math.floor(a.h.state.phase * 2); if (n !== a.step) { a.step = n; if (a === g.me || g.dist(a.id, g.who) < 9) sound.play('step', { on: surfaceOf(a.x, a.z), run: a.v > 2.6 }); } }
  });
  // ── the frame ──
  const focus = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, eye: new Vector3(), lean: 0, pitch: 0, roll: 0, reverse: false };
  const idleInput = { x: 0, y: 0, run: false, sprint: false, block: false, gas: 0, brake: 0, steer: 0, hand: false, lookX: 0, lookY: 0, zoom: 0 };
  const v0 = new Vector3();
  // a car wedged between walls: she keeps trying and gets nowhere, so after a while it stands on the street again
  const wedge = { x: 0, z: 0, t: 0 };
  function freeCar(c, pedal, dt) {
    const d = c.d;
    if (Math.hypot(d.x - wedge.x, d.z - wedge.z) > 5) { wedge.x = d.x; wedge.z = d.z; wedge.t = 0; return; }
    if (pedal < 0.3 || Math.abs(d.v) > 1.5) return;
    if ((wedge.t += dt) < 9) return;
    wedge.t = 0; if (g.pave?.free(c)) return;
    const r = nearestStreet(d.x, d.z); if (!r) return;
    const way = Math.sin(d.yaw) * r.ux + Math.cos(d.yaw) * r.uz < 0 ? -1 : 1, ux = r.ux * way, uz = r.uz * way;
    for (let k = 0; k < 12; k++) { // the first spot along the right-hand lane with nothing standing on it
      const s = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 6, x = r.x - uz * 1.9 + ux * s, z = r.z + ux * 1.9 + uz * s, p = { x, z };
      if (roadEdge(x, z) > 0 || pushOut(p, 2.4, height(x, z), solids(x, z), c.solid)) continue;
      g.putCar(c.id, x, z, Math.atan2(ux, uz)); d.v = 0; g.settle(x, z); cam.recentre(d.yaw);
      hud.toast('السيارة رجعت للشارع.', '', 2600);
      return;
    }
  }
  g.pace = 1; // a story may slow the walk (tired) without taking it away
  g.update = (dt) => {
    g.time += dt;
    world.uTime.value += dt;
    const raw = (g.raw = controls.read()), hands = g.busy || g.paused ? { ...idleInput, lookX: g.busy ? 0 : raw.lookX, lookY: g.busy ? 0 : raw.lookY, zoom: raw.zoom } : raw;
    const me = g.me;
    for (const f of [...tickers]) f(dt);
    // people
    for (const a of Object.values(actors)) {
      if (a.remote) { a.remote(a, dt); continue; } // moved by somebody else's hands, on another device (duo/world.js)
      if (a.space !== g.space.name && !a.car) { a.root.visible = false; continue; }
      // somebody far off with nothing to do costs nothing
      const by = a.follow;
      if (!a.car && !a.goal && !by && a !== me && Math.abs(a.x - focus.x) + Math.abs(a.z - focus.z) > 160) { a.root.visible = false; continue; }
      if (a.kind === 'dog') a.root.visible = true;
      if (a.kind === 'human' && a.hidden !== true) a.root.visible = true;
      if (a.car) {
        if (a.kind === 'human') { a.h.update(dt, { wheel: a.seat === 'driver' ? a.car.d.steer * 2.2 : 0 }); a.root.visible = a.hidden !== true && !(a.id === g.who && cam.state.mode === 'cockpit' && !cam.directed && cam.state.blend > 0.8); } else (a.h.update(dt, {}), (a.root.visible = true));
        continue;
      }
      if (a.still) { a.h.update(dt, {}); continue; }
      const seated = a.kind === 'human' && ['sit', 'crouch'].includes(a.h.state.pose);
      if (a.aim) { const d = wrap(a.aim.yaw - a.yaw); a.turn = clamp(d * 7, -5, 5); a.yaw = wrap(a.yaw + (Math.abs(a.turn * dt) > Math.abs(d) ? d : a.turn * dt)); a.aim.t -= dt; if (a.aim.t <= 0 && Math.abs(d) < 0.03) a.aim = null; }
      if (seated && a === me && g.rise && !g.busy && !g.paused && (hands.x || hands.y)) g.rise(); // walking off is getting up
      if (seated) { a.v = 0; place(a); a.h.update(dt, {}); continue; }
      if (a.goal) pursue(a, dt);
      else if (a === me && !g.busy && !g.paused) {
        const c = Math.cos(cam.state.yaw), s = Math.sin(cam.state.yaw);
        const wx = -hands.x * c + hands.y * s, wz = hands.x * s + hands.y * c;
        if (wx || wz) a.aim = null;
        move(a, wx, wz, hands, dt);
      } else if (by && !g.paused && !(g.talking?.has(a.id) && !actors[by.of]?.goal && g.dist(a.id, by.of) < 4.5)) keepBy(a, dt, by); // who is in a talk stands for it, unless the one she or he goes with walks on
      else stride(a, 0, 0, 0, dt);
      tread(a, dt);
    }
    // cars
    for (const c of Object.values(cars)) {
      const d = c.d, mine = c.driver === g.who;
      if (c.remote) { c.remote(c, dt); poseCar(c, dt); if (d.on) sound.engine(Object.assign(d, { spec: CARS[c.from] }), me?.car === c ? 1 : clamp(1 - Math.hypot(d.x - focus.x, d.z - focus.z) / 90, 0, 0.8) ** 2, me?.car === c && cam.state.mode === 'cockpit'); continue; }
      if (c.show) { // on show in the garage: it can be heard and revved, never driven into the wall
        c.rev = Math.max(0, c.rev - dt);
        d.rest(dt, { gas: c.rev > 0 ? 1 : mine && !g.paused ? hands.gas : 0, brake: mine && !g.paused ? hands.brake : 0, steer: mine && !g.paused ? hands.steer : 0 });
        poseCar(c, dt);
        if (d.on) sound.engine(d, mine ? 0.8 : clamp(1 - Math.hypot(d.x - focus.x, d.z - focus.z) / 26, 0, 0.8), mine && cam.state.mode === 'cockpit');
        continue;
      }
      const input = c.ai ? pilot(c) : mine ? { ...hands, steer: hands.steer * settings.get().steer } : { park: 1 };
      if (!mine && !c.ai && Math.abs(d.v) < 0.05 && c.settled && Math.hypot(d.x - focus.x, d.z - focus.z) > 30) continue;
      const laid = (g.pave?.floor(d.x, d.z) ?? null) !== null; // swept and salted: the same grip whatever falls, for both of them
      const off = !laid && roadEdge(d.x, d.z) > 0.4 && !Object.values(SITES).some((s) => Math.hypot(s.x - d.x, s.z - d.z) < s.r);
      d.snowy = world.uSnow.value > 0.45;
      const before = d.v;
      d.step(dt, g.paused ? { park: 1 } : input, { height: carFloor, grip: laid ? 0.95 : g.gripAt(d.x, d.z, CARS[c.from].trail), rough: off ? 1 : 0, push: push(c), drift: laid && mine && !c.ai ? 1 : 0 });
      if (c.ai || mine) c.brakeNow = before > d.v;
      c.settled = !mine && !c.ai;
      poseCar(c, dt);
      if (mine) {
        g.w.km[c.from] += (Math.abs(d.v) * dt) / 1000;
        freeCar(c, g.paused || c.ai ? 0 : Math.max(input.gas || 0, input.brake || 0), dt);
        if (d.bump > 1.6) { sound.play('hit', { v: d.bump }); cam.shake(d.bump * 0.5); }
        sound.engine(Object.assign(d, { spec: CARS[c.from] }), 1, cam.state.mode === 'cockpit');
      } else if (c.ai && d.on) sound.engine(Object.assign(d, { spec: CARS[c.from] }), clamp(1 - Math.hypot(d.x - focus.x, d.z - focus.z) / 90, 0, 0.8) ** 2);
    }
    // what the camera is about
    if (me) {
      if (me.car) {
        const d = me.car.d;
        Object.assign(focus, { x: d.x, y: d.y, z: d.z, yaw: d.yaw, speed: Math.abs(d.v), lean: d.steer, high: 1.25 + me.car.m.spec.up * 0.9, pitch: d.groundPitch + d.pitch, roll: d.groundRoll - d.roll, reverse: d.v < -1 });
        me.root.updateWorldMatrix(true, true);
        const inside = cam.state.mode === 'cockpit' && !cam.directed && cam.state.blend > 0.55, k = me.car.m.cabin(inside);
        if (k) { k.update(d, world.uNight.value); k.root.getWorldPosition(focus.eye); } else me.h.headBone.getWorldPosition(focus.eye).add(v0.set(Math.sin(d.yaw) * 0.25, 0.05, Math.cos(d.yaw) * 0.25));
      } else Object.assign(focus, { x: me.x, y: me.m?.air ? me.y - Math.max(0, me.y - (me.near ? support(g.space.floor(me.x, me.z), me.near, me.x, me.z, me.y) : me.y)) * 0.6 : me.y, z: me.z, yaw: me.yaw, speed: me.v, eyeY: me.h.body?.eye ? me.h.body.eye - 0.2 : 1.5, reverse: false });
    }
    cam.update(dt, { ...hands, lookX: raw.lookX * (g.paused ? 0 : 1), lookY: raw.lookY * (g.paused ? 0 : 1) }, focus);
    sky.update(g.paused ? 0 : dt, { x: focus.x + Math.sin(cam.state.yaw) * 9, y: focus.y, z: focus.z + Math.cos(cam.state.yaw) * 9 }, camera, stage.heightPx);
    farLights.update(stage.heightPx);
    if (!g.indoors) g.ready = cells.update(camera.position.x * 0.3 + focus.x * 0.7, camera.position.z * 0.3 + focus.z * 0.7, 4) || g.ready;
    lights(dt);
    reach();
    const w = sky.state.w;
    sound.air({ wind: g.indoors ? 0.02 : 0.16 + w.snow * 0.5 + w.rain * 0.4 + clamp(focus.y / 160, 0, 0.4), rain: g.indoors ? w.rain * 0.2 : w.rain, snow: w.snow, village: g.indoors ? 0 : density(focus.x, focus.z), dt, bell: g.dist(g.who, 'church') < 260 });
    runWaits();
    if (!g.indoors) discover();
  };
  let lampT = 0;
  function lights(dt) {
    lampT -= dt;
    if (lampT <= 0) {
      lampT = 0.35;
      const list = g.indoors ? g.space.lamps ?? [] : [...(g.trail?.places?.lamps(focus.x, focus.z) ?? []), ...[...(g.lit ?? [])].flatMap((f) => f(focus.x, focus.z)), ...cells.lampsNear(focus.x, focus.z, lampN)].slice(0, lampN);
      bulbs.forEach((b, i) => { b.userData.to = list[i] ?? null; });
    }
    for (const b of bulbs) {
      const to = b.userData.to, on = to && (g.indoors ? to[3] ?? 1 : world.uNight.value * (g.dark ? 0 : 1));
      // a light never slides across the street: it fades out, moves, and fades in
      if (to && (b.userData.at !== to)) { b.intensity = damp(b.intensity, 0, 9, dt); if (b.intensity < 0.3) { b.position.set(to[0], g.indoors ? to[4] ?? 2.2 : height(to[0], to[1]) + 2.6, to[1]); b.userData.at = to; } } else b.intensity = damp(b.intensity, (on || 0) * (g.indoors ? 9 : 17), 6, dt);
    }
    const c = g.me?.car;
    const lit = c && c.lamps;
    beam.intensity = damp(beam.intensity, lit ? 210 * (0.12 + 0.88 * world.uNight.value) : g.torch ? 42 : 0, 10, dt);
    if (lit) { const d = c.d, s = Math.sin(d.yaw), k = Math.cos(d.yaw); const f = c.m.spec.front - 0.2; beam.angle = 0.62; beam.position.set(d.x + s * f, d.y + 0.74 + c.m.spec.up * 0.8, d.z + k * f); beam.target.position.set(d.x + s * 24, d.y - 0.6 - Math.sin(d.groundPitch) * 22, d.z + k * 24); } else if (g.torch && g.me) { const a = g.me, y = cam.state.yaw; beam.angle = 0.42; beam.position.set(a.x + Math.cos(y) * -0.25, a.y + 1.35, a.z + Math.sin(y) * 0.25); beam.target.position.set(a.x + Math.sin(y) * 9, a.y + 1.1 - cam.state.pitch * 7, a.z + Math.cos(y) * 9); }
    beam.target.updateMatrixWorld();
  }
  function reach() {
    if (g.busy || g.paused || !g.me) { if (near) (near = null), hud.prompt(null); return; }
    let best = null, bd = 1e9;
    const [x, z] = g.pos(g.who), inCar = Boolean(g.me.car);
    for (const t of things.values()) {
      if (t.space !== g.space.name || Boolean(t.car) !== inCar || (t.when && !t.when())) continue;
      const p = typeof t.at === 'function' ? t.at() : t.at;
      if (!p) continue;
      const d = Math.hypot(p[0] - x, p[1] - z) - (t.lean || 0);
      if (d < t.r && d < bd) (bd = d), (best = t);
    }
    const label = best && g.her(typeof best.label === 'function' ? best.label() : best.label); // compared as it is shown: the same button speaks otherwise to her
    if (best !== near || label !== reach.last) { near = best; reach.last = label; hud.prompt(best ? label : null); }
  }
  let seenT = 0;
  function discover() {
    if ((seenT += 1) % 20) return;
    const [x, z] = g.pos(g.who);
    for (const s of Object.values(SITES)) if (!g.w.places.includes(s.id) && Math.hypot(s.x - x, s.z - z) < s.r + 8) { g.w.places.push(s.id); if (!g.inMenu) hud.place(s.name); g.onPlace?.(s.id); }
    const r = regionOf(x, z);
    if (r !== g.region) { if (g.region && r !== 'road') hud.place(REGION_NAMES[r], true); g.region = r; }
  }
  /** Brings the streets round a point at once (behind a black screen). */
  g.settle = (x, z) => { cells.update(x, z, Infinity); g.ready = true; };
  g.dispose = () => {
    g.dead = true;
    g.halt();
    tickers.clear(); things.clear();
    for (const id of Object.keys(actors)) g.unload(id);
    for (const c of Object.values(cars)) c.m.dispose();
    farLights.dispose(); cells.dispose(); sky.dispose();
    g.horizon.geometry.dispose(); g.horizon.removeFromParent();
    beam.dispose(); bulbs.forEach((b) => b.dispose());
  };
  void Group;
  return g;
}
