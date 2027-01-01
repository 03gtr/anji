/**
 * «استدعاء سيارتي»: brings one's own car to a free place on the street close by. It is always the one car that is already
 * there, moved: nothing is made, nobody's car is touched but one's own, and where there is no room it says so and stays.
 */
import { CARS } from '../vehicles/drive.js';
import { nearestStreet, roadEdge } from '../world/map.js';
import { pushOut } from '../engine/collide.js';

export const NEAR = 13, AT = 1.1, REACH = 46, STEP = 3, LANE = 1.9;
export const WHY = {
  mission: 'مو بنص المهمة. اطلع منها أول، أو كمّلها.', race: 'مو وقتها: أكو سباق شغّال.', inside: 'اطلع لبرّه أول.', busy: 'لحظة، وبعدها.', sits: ['گوم أول، وبعدها السيارة.', 'گومي أول، وبعدها السيارة.'], drives: 'السيارة بيها أحد هسه.', driving: 'إنت بالسيارة أصلاً.',
  street: 'ماكو شارع قريب توصل له السيارة. تقرّب من الطريق ونادها.', room: 'ماكو مكان فارغ توگف بيه هنا. امشِ شوية ونادها مرة ثانية.', line: 'الخط بينكم مقطوع هسه. ثواني وتنادي.', other: 'هاي مو سيارتك.',
};
/** Whose car is whose. Ryan's is the one he has out. */
export const carOf = (who, out = 'zefiro') => (who === 'anji' ? 'hers' : out && out !== 'hers' ? out : 'zefiro');

/** Does a car of this size stand here, on the road, touching nothing? */
export function fits(x, z, yaw, [hw, hl], { solids, height, people = [], edge = roadEdge, skip = null }) {
  const s = Math.sin(yaw), c = Math.cos(yaw), n = Math.max(2, Math.ceil(hl / hw));
  for (let i = -n; i <= n; i++) {
    const q = { x: x + s * hl * (i / n), z: z + c * hl * (i / n) };
    if (edge(q.x, q.z) > -hw * 0.6) return false; // on the street, not half in somebody's garden
    if (pushOut(q, hw + 0.25, height(q.x, q.z), solids(q.x, q.z), skip)) return false;
    if (people.some(([px, pz]) => Math.hypot(px - q.x, pz - q.z) < hw + 1)) return false;
  }
  if (Math.abs(height(x + s * hl, z + c * hl) - height(x - s * hl, z - c * hl)) > hl * 0.7) return false;
  // and its door can be reached
  const d = { x: x + c * (hw + 0.45), z: z - s * (hw + 0.45) };
  return !pushOut(d, 0.3, height(d.x, d.z), solids(d.x, d.z), skip);
}
/** The way on foot to the driver's door: straight there from its own side, else round the nearer end of the car, or the `other` one. `p` and `door` are in the car's own measure: x to the driver's side, z to its nose. */
export function wayRound([x, z], [hw, hl], door, other = false) {
  if (x > hw + 0.2) return [door];
  const end = Math.abs(hl - z) + Math.abs(hl - door[1]) <= Math.abs(-hl - z) + Math.abs(-hl - door[1]) !== other ? 1 : -1, e = end * (hl + 0.7), s = hw + 0.6, l = Math.min(x, -s);
  return [...(z * end < hl + 0.3 ? [...(l < x ? [[l, z]] : []), [l, e]] : []), [s, e], door];
}
/** The nearest free place on the right-hand side of the street, looking the way the lane goes. { x, z, yaw } or { why } */
export function placeFor([px, pz], size, world, street = nearestStreet) {
  const r = street(px, pz); if (!r || Math.hypot(r.x - px, r.z - pz) > REACH) return { why: 'street' };
  const l = [];
  for (let s = -REACH; s <= REACH; s += STEP) {
    const j = street(r.x + r.ux * s, r.z + r.uz * s); if (!j) continue; // the street bends: its own direction there
    for (const way of [1, -1]) for (const lane of [LANE, LANE * 0.6]) { const ux = j.ux * way, uz = j.uz * way, x = j.x - uz * lane, z = j.z + ux * lane, d = Math.hypot(x - px, z - pz); if (d >= 4 && d <= REACH) l.push({ x, z, yaw: Math.atan2(ux, uz), d }); }
  }
  l.sort((a, b) => a.d - b.d);
  const hit = l.find((q) => fits(q.x, q.z, q.yaw, size, world));
  return hit ? { x: hit.x, z: hit.z, yaw: hit.yaw } : { why: 'room' };
}

export function addSummon(g) {
  const { hud, sound, controls } = g; let on = false, last = -9;
  const id = () => carOf(g.who, g.duo?.on ? g.duo.link.doc.out : g.out), car = () => g.cars[id()];
  const why = () => {
    const c = car(), D = g.duo;
    if (g.me?.car) return 'driving';
    if (g.drift?.on || g.fight?.on || D?.bouts?.on || (D?.on && D.link.doc.game) || g.quests?.racing) return 'race';
    if (g.running || D?.coop?.on || D?.leads?.()) return 'mission';
    if (!g.freeOn || g.busy || g.paused || g.photoing || g.asleep || g.dreams?.on || g.moving) return 'busy';
    if (g.indoors) return 'inside';
    if (g.sits()) return 'sits';
    if (!c || c.show || g.mayDrive?.(id()) === false) return 'busy';
    if (c.driver || c.riders.length || c.ai || c.remote || (D?.on && Object.values(D.link.doc.seats[id()] ?? {}).some(Boolean)) /* a car once sat in keeps an empty list */) return 'drives';
    if (D?.on && D.link.state !== 'on') return 'line';
    return '';
  };
  const S = (g.summon = {
    id, why,
    /** Close enough to simply get in. */
    near: () => { const c = car(); return Boolean(c?.root.visible && g.space.name === 'world' && Math.hypot(c.d.x - g.me.x, c.d.z - g.me.z) < NEAR); },
    async call() {
      const no = why(); if (no) { hud.toast(g.her(WHY[no]), 'hint', 2800); return { ok: false, why: no }; }
      if (on) return { ok: false, why: 'soon' };
      on = true;
      try {
        if (S.near()) { // on their own feet to the door; where a wall or a fence is in the way, the car comes round instead
          const c = car(), sn = Math.sin(c.d.yaw), cs = Math.cos(c.d.yaw), at = g.doorOf(id()), own = ([x, z]) => { const dx = x - c.d.x, dz = z - c.d.z; return [dx * cs - dz * sn, dx * sn + dz * cs]; }, door = () => Math.hypot(at[0] - g.me.x, at[1] - g.me.z);
          if (door() > AT) {
            const free = g.hold();
            try { for (const other of [false, true]) { if (other && door() <= AT) break; const l = wayRound(own([g.me.x, g.me.z]), CARS[c.from].half, own(at), other); for (const [i, [a, b]] of l.entries()) { const x = c.d.x + a * cs + b * sn, z = c.d.z - a * sn + b * cs, d = Math.hypot(x - g.me.x, z - g.me.z); await g.walk(g.who, x, z, { speed: 2.4, near: 0.5, timeout: 2 + d / 1.6, honest: true, giveUp: 1.4 }); if (g.dead) return { ok: false, why: 'busy' }; if (i < l.length - 1 && Math.hypot(x - g.me.x, z - g.me.z) > 1.2) break; /* no way through there: the other end */ } } } finally { free(); }
            const now = why(); if (now) return { ok: false, why: now };
          }
          if (door() <= AT) { await g.enter(g.who, id()); return g.me?.car ? { ok: true, in: true } : { ok: false, why: why() || 'busy' }; }
        }
        if (g.time - last < 1.2) return { ok: false, why: 'soon' };
        const k = id(), c = car(), people = Object.values(g.actors).filter((a) => !a.car && a.space === 'world' && a.root.visible).map((a) => [a.x, a.z]);
        const world = { height: g.space.height, people, skip: c.solid, solids: (x, z) => [...g.solids(x, z)] }, p = placeFor([g.me.x, g.me.z], CARS[c.from].half, world);
        if (p.why) { hud.toast(g.her(WHY[p.why]), 'hint', 3200); return { ok: false, why: p.why }; }
        const at = [p.x, p.z, p.yaw];
        if (g.duo?.on) { // the room keeps where each car stands: taken and left there, so the other device sees the same car in the same place
          const r = await g.duo.bring(k, at); if (!r.ok) { hud.toast(g.duo.why(r.why), 'hint', 2800); return { ok: false, why: r.why }; }
          if (g.dead || !g.duo.on || !g.freeOn) return { ok: false, why: 'busy' };
        }
        last = g.time; c.d.v = 0; g.putCar(k, ...at); c.root.visible = true; g.w.cars[k] = at; g.save();
        sound.play('starter'); hud.toast(`${CARS[c.from].name} ${g.her(['يمك، على يمين الشارع.', 'يمچ، على يمين الشارع.'])}`, 'good', 2800);
        return { ok: true, at };
      } finally { on = false; }
    },
  });
  let t = 0; g.each((dt) => { if ((t += dt) < 0.3) return; t = 0; const show = Boolean(g.freeOn && !g.me.car && g.space.name === 'world' && !g.indoors && !g.photoing && !g.asleep && !g.dreams?.on && !g.drift?.on && !g.fight?.on && !g.quests.racing && !g.duo?.coop?.on && !g.duo?.bouts?.on && !g.inMenu); hud.car(show, show && S.near()); });
  controls.on('summon', () => { if (!g.inMenu && !hud.sheets.childElementCount) g.safe(S.call()); });
  return S;
}
