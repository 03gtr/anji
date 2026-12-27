/**
 * Ringing somebody, and somebody coming. The one who is called is really somewhere: he drives the real road to her, gets out
 * and walks up. The long middle of a journey is not simulated; the last stretch, which she can see, is.
 */
import { BoxGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { SITES } from '../world/places.js';
import { h, esc } from '../../ui/dom.js';
import { Stopped } from './waits.js';
import { rightLane, stretch, way, wayLength } from '../story/kit.js';

const ear = new Vector3();

export function addCompanion(g) {
  const { hud, sound } = g;
  let strip = null, held = null;
  const phone = new Mesh(new BoxGeometry(0.012, 0.145, 0.07), new MeshStandardMaterial({ color: '#15171c', roughness: 0.35 }));
  /** Held to the ear for as long as the line is open. */
  const hold = (on) => {
    const a = held ?? (on && !g.me.car ? g.me : null);
    if (on && a) { held = a; a.h.headBone.add(phone); phone.position.set(-0.092, 0.05, 0.025); phone.rotation.set(0.35, 0, -0.12); }
    if (!on && a) { phone.removeFromParent(); a.h.reach(null); held = null; }
  };
  g.each(() => { if (held) held.h.reach({ hand: 'R', point: held.h.headBone.localToWorld(ear.set(-0.125, -0.075, 0.07)) }); });

  /** The phone rings and is answered. While `g.onCall` is set the other voice comes through it. */
  g.ring = async (id = 'ryan', { rings = 2, answer = true } = {}) => {
    g.hang();
    const free = g.hold();
    try {
      strip = h(`<div class="w-call" role="status"><i aria-hidden="true"></i><b>${esc(g.names(id))}</b><span>يدگ…</span></div>`);
      hud.el.append(strip);
      hold(true);
      for (let n = 0; n < rings; n++) { sound.play('phone'); await g.sleep(1.5); }
      if (!answer) { if (strip) strip.querySelector('span').textContent = 'ما رد'; await g.sleep(1.1); return false; }
      sound.play('pick');
      if (strip) (strip.classList.add('is-on'), (strip.querySelector('span').textContent = 'عالخط'));
      g.onCall = id;
      return true;
    } finally { free(); }
  };
  g.hang = () => { hold(false); if (strip) { strip.remove(); strip = null; if (g.onCall) sound.play('click'); } g.onCall = null; };

  /** Somebody rings her: resolves true when it is taken, false when it is left or turned away. A story stopped while it rings ends there: that is no answer, and nothing rings on. */
  g.rung = (id = 'ryan', { s: secs = 11 } = {}) => new Promise((ok, no) => {
    g.hang();
    strip = h(`<div class="w-call is-in" role="alertdialog" aria-label="${esc(g.names(id))} يدگ"><i aria-hidden="true"></i><b>${esc(g.names(id))}</b><button type="button" class="w-b is-main" data-a="1">${id === 'ryan' ? 'ردّي' : 'رد'}</button><button type="button" class="w-b" data-a="">مو هسه</button></div>`);
    const el = strip;
    hud.el.append(el);
    let t = 0, beat = 0;
    const end = (v) => { off(); drop(); if (strip === el) { el.remove(); strip = null; } if (v) { g.onCall = id; sound.play('pick'); strip = h(`<div class="w-call is-on" role="status"><i aria-hidden="true"></i><b>${esc(g.names(id))}</b><span>عالخط</span></div>`); hud.el.append(strip); hold(true); } ok(v); };
    const off = g.each((dt) => { t += dt; beat -= dt; if (beat <= 0) { beat = 2.1; sound.play('phone'); } if (t > secs || !el.isConnected) end(false); });
    const drop = g.onHalt(() => { no(new Stopped()); end(false); });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) end(Boolean(b.dataset.a)); });
  });

  /** A place with a wall round it is entered by its gate. */
  const throughGate = async (who, [x, z]) => {
    const q = Object.values(SITES).find((k) => Math.hypot(k.x - x, k.z - z) < k.r + 6), p = g.pos(who);
    if (!q || Math.hypot(q.gate[0] - x, q.gate[1] - z) < 3 || Math.hypot(q.x - p[0], q.z - p[1]) < Math.hypot(q.x - q.gate[0], q.z - q.gate[1]) - 1.5) return;
    const d = Math.hypot(q.gate[0] - p[0], q.gate[1] - p[1]);
    if (d > 1.4) await g.walk(who, ...q.gate, { near: 1.1, speed: 2.4, timeout: 6 + d / 1.4, honest: true });
    // the gate is by the road: in through the opening first, and only then to one side
    const gx = q.x - q.gate[0], gz = q.z - q.gate[1], l = Math.hypot(gx, gz) || 1, k = Math.min(7, l * 0.5);
    if (Math.hypot(x - q.gate[0], z - q.gate[1]) > k) await g.walk(who, q.gate[0] + (gx / l) * k, q.gate[1] + (gz / l) * k, { near: 0.9, speed: 2.4, timeout: 9, honest: true });
  };
  /** How far off somebody on foot is first put on the road: too far to be seen appearing. Nearer only when their own gate is. */
  const AFAR = 90;
  /** Along the road, corner by corner, at a jog while far from the player. */
  const along = async (who, path, speed) => { for (const [x, z] of path.slice(1)) await g.walk(who, x, z, { speed: g.dist(who, g.who) > 26 ? Math.max(speed, 3.3) : speed, near: 1.6, timeout: 6 + g.dist(who, [x, z]) / 1.4, honest: true }); };
  const HOME = { ryan: 'ryanHome', anji: 'anjiHome' };
  /** The car somebody would take: his own choice, hers; null when the player is in it, or has it beside them. */
  const carOf = (id) => { const c = id === 'anji' ? 'hers' : g.out ?? 'zefiro', at = g.cars[c]; return !at || at.driver || at.show || (at.root.visible && g.dist(g.who, [at.d.x, at.d.z]) < 60) ? null : c; };
  const dogOf = { ryan: 'snooki', anji: 'husky' };
  const withDog = (id) => { if (!g.freeOn) return; const d = g.actors[dogOf[id]]; if (!d || d.car) return; d.space = g.actors[id].space; d.waits = false; if (d.space !== 'away') { const [x, z] = g.pos(id); if (g.dist(dogOf[id], id) > 12) g.put(dogOf[id], x - 1.1, z - 0.9, 0); g.dogFollow(dogOf[id]); } };

  /**
   * Somebody comes to where somebody is: by car over the last stretch of the real road, then on foot; on foot all the way
   * when their car is not to be had. Resolves when they stand beside them. The part nobody sees is only time passing. If the
   * road does not reach, or something is in the way, the end of the walk is a fade and never a jump.
   */
  g.comes = async (to = g.who, { who = 'ryan', car, from = 210, speed = 13, walk = 2.1 } = {}) => {
    const a = g.actors[who], [tx, tz] = g.pos(to);
    if (car === undefined) car = carOf(who);
    const full = rightLane(way(SITES[HOME[who]].road, [tx, tz])), L = wayLength(full);
    if (car) {
      const c = g.cars[car], start = Math.max(0, L - from), path = stretch(full, start, Math.max(start + 2, L - 5));
      a.follow = null; a.space = 'world';
      c.root.visible = true;
      g.putCar(car, path[0][0], path[0][1], Math.atan2(path[1][0] - path[0][0], path[1][1] - path[0][1]));
      await g.enter(who, car, 'driver', { quick: true });
      c.lamps = g.sky.night > 0.3; c.d.on = true;
      c.ai = { path, speed, i: 0 };
      let still = 0, t = 0;
      const off = g.each((dt) => { t += dt; still = Math.abs(c.d.v) < 0.4 && t > 3 ? still + dt : 0; });
      try { await g.until(() => (c.ai?.done && Math.abs(c.d.v) < 0.4) || still > 3.5 || t > 60); } finally { off(); }
      c.ai = null; c.d.v = 0;
      await g.leave(who);
    } else {
      const path = stretch(full, Math.max(0, L - AFAR), L), [x, z] = path[0];
      a.follow = null; g.put(who, x, z, path[1] ? Math.atan2(path[1][0] - x, path[1][1] - z) : 0);
      await along(who, path, 2.2);
    }
    const near = () => g.dist(who, to) < walk + 0.6;
    // she went in while he was on his way: he knocks, and waits outside until she comes out
    const outside = async () => { if (to !== g.who || !g.indoors) return; g.sound.play('house'); g.hud.subtitle('', `دگة على الباب. ${g.names(who)} برّه.`, 4200); await g.until(() => !g.indoors); };
    await outside();
    await throughGate(who, g.pos(to));
    for (let n = 0; n < 4 && !near(); n++) {
      await outside();
      const [x, z] = g.pos(to), [rx, rz] = g.pos(who), d = Math.hypot(x - rx, z - rz) || 1;
      await g.walk(who, x - ((x - rx) / d) * walk, z - ((z - rz) / d) * walk, { near: 0.4, speed: 2.4, timeout: 5 + d / 2, honest: true });
    }
    await outside();
    if (!near()) await g.black(async () => { const b = g.actors[to]; g.put(who, b.x + Math.sin(b.yaw + 0.5) * walk, b.z + Math.cos(b.yaw + 0.5) * walk, b.yaw + Math.PI); }, { hold: 0.6 });
    withDog(who);
    await g.facing(who, to);
  };

  /** Somebody leaves the way they came: to the car if it stands near, and off along the road; else on foot. Resolves out of sight. */
  g.goes = async (who = 'ryan') => {
    const a = g.actors[who], id = who === 'anji' ? 'hers' : g.out ?? 'zefiro', c = g.cars[id];
    a.follow = null;
    if (c?.root.visible && !c.driver && !c.show && a.space === 'world' && g.dist(who, [c.d.x, c.d.z]) < 45) {
      await g.enter(who, id);
      const dog = dogOf[who];
      if (g.actors[dog] && !g.actors[dog].car && g.dist(dog, who) < 30) g.dogIn(dog, c);
      const path = rightLane(way([c.d.x, c.d.z], SITES[HOME[who]].road));
      if (path.length > 1) { c.ai = { path: stretch(path, 6, Math.min(wayLength(path), 420)), speed: 12, i: 0 }; const t0 = g.time; await g.until(() => g.dist(g.who, [c.d.x, c.d.z]) > 130 || c.ai?.done || g.time - t0 > 40); c.ai = null; c.d.v = 0; }
      g.leaveSeat(who);
    } else if (a.space === 'world') {
      const at = Object.values(SITES).find((k) => g.dist(who, [k.x, k.z]) < k.r); if (at) await g.walk(who, ...at.gate, { speed: 1.9, near: 1.2, timeout: 24, honest: true });
      const [x, z] = g.pos(who), p = way([x, z], SITES[HOME[who]].road), [tx, tz] = stretch(p, 0, Math.min(wayLength(p), 60)).at(-1);
      await g.walk(who, tx, tz, { speed: 1.9, near: 1.5, timeout: 40, honest: true });
    }
  };
  /** Somebody turns up where the player already is, on their own business: along the road on foot, to their place. */
  g.walksIn = async (who, x, z, yaw) => {
    const p = way(SITES[HOME[who]].road, [x, z]), L = wayLength(p), a = g.actors[who], path = stretch(p, Math.max(0, L - AFAR), L), [sx, sz] = path[0];
    if (a.car) g.leaveSeat(who);
    a.follow = null; g.put(who, sx, sz, Math.atan2(x - sx, z - sz)); withDog(who);
    await along(who, path, 1.9);
    await throughGate(who, [x, z]);
    await g.walk(who, x, z, { speed: 1.5, near: 0.4, timeout: 22, face: yaw, honest: true });
  };
  g.withDog = withDog;
}
