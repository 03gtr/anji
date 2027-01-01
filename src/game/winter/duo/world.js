/**
 * Two devices, one village. Each moves its own person, dog and (when driving) car; the other's are drawn a moment behind,
 * smoothly, from what arrives. Whatever counts (a seat, a step of a mission, a hit) is asked of the room and happens when
 * the room says so. Alone, or with no line, nothing here runs and the game is the one it always was.
 */
import { Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { floorAt } from '../play/core.js';
import { CARS as SPECS } from '../vehicles/drive.js';
import { num } from '../ui/hud.js';
import { benchSpot, sitOn, standUp, BENCH } from '../story/kit.js';
import { BOUTS, SPEAKS } from './bouts.js';
import { POSES } from '../actors/poses.js';
import { CARS, GAMES, GIFTS, MISSIONS, PLANS, PROTOCOL, hourAt, mayDo, openSteps, other, secrets, skyAt } from './rules.js';
import { newId } from './keys.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const mix = (a, b, k) => a + (b - a) * k;
const turnTo = (a, b, k) => wrap(a + wrap(b - a) * k);
const DOG = { ryan: 'snooki', anji: 'husky' };
/** What belongs to being alone: put aside while the two are together, and put back after. */
const ALONE = ['who', 'at', 'cars', 'apart', 'day', 'hour', 'weather', 'free', 'scene', 'ride', 'phone', 'needs']; // the shared days run faster, so what is counted in days stays behind too
const FLAGS = { lamps: 1, left: 2, right: 4, brake: 8, on: 16 };
export const FX = { wave: ['لوّح', 'wave'], call: ['نادى', 'open'], heart: ['حط إيده على گلبه', 'heart'], laugh: ['ضحك', 'nod'], point: ['أشّر', 'explain'], horn: ['دگ الهورن', null], whistle: ['صفّر', null], boo: ['بخخ', 'open'] };
const FXHER = { wave: 'لوّحت', call: 'نادت', heart: 'حطت إيدها على گلبها', laugh: 'ضحكت', point: 'أشّرت', horn: 'دگت الهورن', whistle: 'صفّرت', boo: 'بخخ' };

/** What arrives, kept for a moment and read a little late, so it can be drawn between two known places. */
export function createTrail(limit = 40) {
  const buf = []; let lag = 160;
  return {
    get last() { return buf.at(-1) ?? null; },
    get lag() { return lag; },
    clear() { buf.length = 0; },
    add(b, now) {
      const l = buf.at(-1); if (l && b.t <= l.t) return false; // an old one that came late
      buf.push({ ...b, got: now }); if (buf.length > limit) buf.shift();
      const late = Math.min(900, Math.max(0, now - b.t)); lag = late > lag ? late : mix(lag, late, 0.03); // quick to wait longer, slow to hurry again
      return true;
    },
    /** Between which two, and how far; past the last one only a little, then it stands. */
    at(now) {
      if (!buf.length) return null;
      const t = now - lag - 130; let i = buf.length - 1; while (i > 0 && buf[i].t > t) i--;
      const a = buf[i], b = buf[i + 1];
      if (!b) return { a, b: a, k: 0, over: Math.min(0.25, Math.max(0, (t - a.t) / 1000)) };
      return { a, b, k: Math.min(1, Math.max(0, (t - a.t) / Math.max(1, b.t - a.t))), over: 0 };
    },
  };
}

/** Movements of the whole body that are shown on the other device as they are made here: their name travels with the body. */
const OWN = new Set(Object.entries(POSES.gestures).filter(([, x]) => x.own).map(([k]) => k));

export function addDuo(g, L) {
  const { hud, sound, controls, sky, cam } = g, offs = [];
  const D = (g.duo = { on: false, link: L, shelf: null, watch: null, told: {} });
  const role = () => L.role, mate = () => other(L.role), name = (id) => g.names(id), toast = (t, k = '', ms = 3200) => hud.toast(t, k, ms);
  const he = (m, f) => (mate() === 'ryan' ? m : f);
  const trail = createTrail();
  let shelved = null, sent = 0, still = 0, lastSent = '', t = 0, asked = false, satAt = 0, busyOut = false, things = [], props = [], built = '', wasThere = false, seatTry = 0;
  /** Is the other one in the world now, and heard from. */
  D.there = () => D.on && L.state === 'on' && Boolean(L.theirs().world);
  D.near = () => { const a = g.actors[mate()]; return D.there() && a && a.space === g.space.name ? g.dist(role(), mate()) : null; };
  const seatOf = (who) => { for (const [car, s] of Object.entries(L.doc.seats)) for (const seat of ['driver', 'front']) if (s[seat] === who) return { car, seat }; return null; };
  D.seatOf = seatOf;
  const act = async (move) => { if (L.state !== 'on') return { ok: false, why: 'line' }; return L.act(move); };
  D.act = act;
  const WHY = { line: 'الخط مقطوع هسه. نحاول نرجعه.', taken: 'المكان مأخوذ.', empty: 'ماكو أحد ورا الستيرن.', late: 'الشبكة بطيئة. جرّب مرة ثانية.', wrong: 'مو هذا. اسألوا بعض.', apart: 'لازم اثنينكم بنفس السيارة.', busy: 'أكو شي مفتوح بينكم. خلصوه أول.', alone: 'الثاني مو هنا هسه.', other: 'هذي مو إلك. الثاني يگدر.', closed: 'هذي بعدها.', waiting: 'أكو دعوة تنتظر جوابك.', outside: 'ادخلوا حديقة أنجي أول.' };
  D.why = (w) => (w === 'declined' ? `${name(mate())} ${he('ما يريد', 'ما تريد')} هالشي هسه. وعادي.` : g.her(WHY[w] ?? 'ما صارت هالمرة.'));
  const no = (r) => { if (!r.ok && !['same', 'soon', 'gone', 'own'].includes(r.why)) toast(D.why(r.why), 'hint', 2800); return r.ok; };

  // ── the save: the place where she left off alone is not touched by where the two of them go ──
  const pick = () => structuredClone(Object.fromEntries(ALONE.map((k) => [k, g.w[k]])));
  const told = () => { if (shelved.scene && g.w.done.includes(shelved.scene)) shelved.scene = null; }; // a chapter left half way alone, and finished here meanwhile, is finished
  const shelfRun = (f) => { told(); const live = pick(); Object.assign(g.w, structuredClone(shelved)); try { return f(); } finally { Object.assign(g.w, live); } };

  // ── in and out ──
  D.alone = ALONE;
  D.enter = async () => {
    if (D.on || busyOut) return false;
    if (!(L.state === 'on' && L.paired)) { toast(D.why('line'), 'hint'); return false; }
    if (g.dreams.on || g.asleep) return false;
    if (!g.inMenu) g.save(); // where she stands this minute, not where the last save was
    g.menu.close();
    shelved = pick(); if (g.running) { g.stopStory(); await new Promise((ok) => setTimeout(ok, 0)); if (g.dead) return false; } // out of the middle of a chapter: it stops whole, and waits on the shelf
    D.shelf = shelfRun; D.on = true; asked = false; trail.clear(); wasThere = false;
    g.w.who = role(); g.w.apart = true;
    L.world(`p${PROTOCOL}.${SPEAKS}`);
    D.arriving = true; try { await g.free({ from: 'menu' }); } finally { D.arriving = false; }
    if (g.dead || !D.on) return false;
    toast(L.theirs().world ? `${name(mate())} ${he('هنا وياچ', 'هنا وياك')}.` : `إنت بحديقة أنجي. ${name(mate())} ${he('يوصله', 'يوصلها')} خبر، ${he('ويدخل', 'وتدخل')} من ${he('يريد', 'تريد')}.`, 'good', 4200);
    return true;
  };
  /** Out of the shared world. What belongs to being alone is back in place, and returned. */
  function end() {
    if (!D.on) return null;
    up(); L.world(null); D.on = false; free(); clear();
    for (const b of balls_) b.m.removeFromParent(); balls_.length = 0;
    told();
    const kept = shelved; Object.assign(g.w, structuredClone(kept)); shelved = null; D.shelf = null;
    hud.meter(null);
    return kept;
  }
  D.leave = async () => {
    if (!D.on || busyOut) return;
    busyOut = true;
    try {
      if (g.running) { g.stopStory(); await D.leading; await new Promise((ok) => setTimeout(ok, 0)); } // a chapter played again puts back what it changed before anything is written
      if (g.me.car) await leave0(g.who, { quick: true });
      if (g.dead) return;
      const kept = end(); if (!kept) return;
      // until she stands where she left off, a save writes that place, not the one she is leaving
      const hold = () => { Object.assign(g.w, structuredClone(kept)); return g.progress.save(); };
      hold();
      if (kept.scene || !kept.free) open0(); // she came from the opening menu, perhaps with a chapter half played: back to it
      else { D.shelf = hold; try { await g.free({ from: 'menu' }); } finally { D.shelf = null; } }
      if (!g.dead) toast('رجعت لعالمك وحدك. تقدمك مثل ما چان.', '', 3200);
    } finally { busyOut = false; }
  };
  const open0 = g.menu.open; g.menu.open = (...a) => { end(); return open0(...a); };
  const free0 = g.free;
  g.free = async (o = {}) => {
    if (!D.on) return free0(o);
    if (busyOut) return; // on the way out already: whatever was stopped for it does not take her anywhere
    up();
    if (o.from !== 'activity' || g.who !== role()) { g.w.who = role(); g.w.apart = true; o = { from: 'menu' }; } // whoever a scene was about, this device is still its own person
    await free0(o);
    if (D.on && !g.dead) { g.together = false; g.w.apart = true; for (const id of [mate(), DOG[mate()]]) g.actors[id].follow = null; cars(true); }
  };
  const take0 = g.takeOut;
  g.takeOut = async (id = g.w.ride) => {
    if (!D.on) return take0(id);
    if (role() === 'ryan' && id !== L.doc.out) { const r = await act({ do: 'out', car: id }); if (!r.ok && r.why !== 'same') { no(r); id = L.doc.out; } } else if (role() === 'anji' && id !== L.doc.out && g.space.name === 'garage') toast('ريان هو اللي يطلّع سياراته. گوليله، وتسوقينها.', 'hint', 3600);
    return take0(role() === 'ryan' ? id : L.doc.out);
  };

  // ── seats ──
  // ── a bench for two: each has an end of it, so neither takes the other one's place ──
  let sat = null;
  const up = () => { if (!sat) return; sat = null; g.rise = null; const a = g.actors[role()]; if (a && a.h.state.pose === 'sit') a.h.pose('stand', { time: 0.01 }); };
  const side = () => (role() === 'ryan' ? -1 : 1);
  const bench = () => { let best = null, d = 2.4; for (const k of Object.keys(BENCH)) { const [x, z] = benchSpot(k, side()), q = g.dist(role(), [x, z]); if (q < d) { d = q; best = k; } } return best; };
  D.sit = async (k = bench()) => {
    if (!D.on || !g.freeOn || g.busy || sat || g.me.car || !k) return;
    g.busy++; try { await sitOn(g, role(), k, side()); sat = k; } finally { g.busy--; }
    if (sat && D.on) g.rise = () => D.stand(); else up();
  };
  D.stand = async () => { if (!sat || g.busy) return; g.rise = null; g.busy++; try { await standUp(g, role()); } finally { g.busy--; sat = null; } };
  D.sat = () => sat; D.getUp = up; // at once, for whoever is taken somewhere else
  g.thing({ id: 'duo-bench', r: 2.6, when: () => D.on && !g.me.car && !L.doc.game, at: () => { const k = sat ?? bench(); return k ? benchSpot(k, side()) : null; }, label: () => (sat ? 'گوم' : D.near() !== null && D.near() < 6 ? `اگعد يم ${name(mate())}` : 'اگعد'), act: () => (sat ? D.stand() : D.sit()) });

  const enter0 = g.enter, leave0 = g.leave;
  g.enter = async (id, car, seat = 'driver', o = {}) => {
    if (!D.on || !g.freeOn || id !== role() || !CARS.includes(car)) return enter0(id, car, seat, o);
    if (!o.quick && g.sits()) return;
    const r = await act({ do: 'seat', car, seat });
    if (!no(r) || g.dead || !D.on) return;
    satAt = g.time;
    await enter0(id, car, seat, o);
    satAt = g.time;
  };
  /** One's own car to another place: the room has it taken and left there. Between the two words it says that they sit in it; `cars` must not put that right, or the car goes back to where it stood. */
  D.bring = async (car, at) => {
    satAt = Infinity;
    try { for (const m of [{ do: 'seat', car, seat: 'driver' }, { do: 'leave', at }]) { const r = await act(m); if (!r.ok) return r; } return { ok: true }; } finally { satAt = g.time; }
  };
  g.leave = async (id = g.who, o) => {
    const c = g.actors[id]?.car, mine = D.on && id === role() && c && CARS.includes(c.id);
    if (mine && Math.abs(c.d.v) > 1.5) return toast('مو والسيارة تمشي.', 'hint', 1800);
    if (mine) { satAt = g.time + 3; act({ do: 'leave', at: [c.d.x, c.d.z, c.d.yaw] }); }
    await leave0(id, o);
    if (mine) satAt = g.time;
  };
  g.thing({ id: 'duo-ride', r: 3.4, at: () => { const s = D.there() && seatOf(mate()); const c = s && s.seat === 'driver' && g.cars[s.car]; return c && !L.doc.seats[s.car].front && Math.abs(c.d.v) < 1.6 ? [c.d.x, c.d.z] : null; }, label: () => `اركب يم ${name(mate())}`, act: () => g.enter(role(), seatOf(mate()).car, 'front') });
  g.thing({ id: 'duo-out', car: true, r: 99, at: () => g.pos(g.who), when: () => D.on && g.me.seat === 'front' && Math.abs(g.me.car.d.v) < 1.6, label: 'انزل من السيارة', act: () => g.leave() });

  /** The other one's body, dog and car, when they are where this one can see. */
  function foot(a, dt) {
    const s = trail.at(L.now()), b = s?.b, here = b && D.there() && g.freeOn;
    if (a.car) { a.space = g.space.name; a.h.update(dt, { wheel: a.seat === 'driver' ? a.car.d.steer * 2.2 : 0 }); a.root.visible = !g.indoors; look(a, dt); return; }
    if (!here || b.s !== g.space.name || b.p === 'drive' || b.p === 'ride') { a.space = 'away'; a.root.visible = false; return; }
    const { a: p, k, over } = s, v = mix(p.v, b.v, k), jump = Math.hypot(b.x - p.x, b.z - p.z) > 12;
    a.space = g.space.name;
    const yaw = jump ? b.r : turnTo(p.r, b.r, k), x = jump ? b.x : mix(p.x, b.x, k) + Math.sin(yaw) * v * over, z = jump ? b.z : mix(p.z, b.z, k) + Math.cos(yaw) * v * over;
    a.turn = mix(a.turn, wrap(yaw - a.yaw) / Math.max(dt, 1e-3), 0.25); a.yaw = yaw; a.x = x; a.z = z; a.v = a.real = v;
    // off the ground, over a wall, or right over: the body's own height is the one that was sent
    const air = ['jump', 'fall', 'vault'].includes(b.m); if (a.does !== b.m) { if (OWN.has(b.m)) a.h.gesture(b.m); if (a.does && ['jump', 'fall'].includes(a.does) && !air) a.sank = 0.6; a.does = b.m; }
    a.sank = Math.max(0, (a.sank ?? 0) - dt / 0.28); a.h.forces = air || a.sank ? { air: air && b.m !== 'vault' ? 1 : 0, vy: b.m === 'jump' ? 2 : -2, squat: a.sank } : b.m === 'guard' ? { guard: 1 } : null;
    a.y = air ? mix(p.y, b.y, k) : b.p === 'stand' ? mix(a.y, g.space.floor(x, z), Math.min(1, dt * 16)) : mix(p.y, b.y, k); if (Math.abs(a.y - b.y) > 3) a.y = b.y;
    if (a.h.state.pose !== b.p) a.h.pose(b.p, { time: 0.4 });
    a.root.position.set(a.x, a.y, a.z); a.root.rotation.set(0, a.yaw, 0); a.root.visible = true;
    look(a, dt);
    if (b.p === 'stand') g.tread(a, dt); else a.h.update(dt, {});
  }
  let gaze = 0;
  function look(a, dt) {
    gaze -= dt; if (gaze > 0) return; gaze = 0.4;
    const d = a.car ? (g.me.car === a.car ? 1 : 99) : g.dist(a.id, g.who), b = trail.last;
    a.h.lookAt(d < 5 ? g.headOf(g.who) : null); a.h.feel(d < 3 ? { smile: 0.4, squint: 0.15 } : {});
    if (b?.m === 'phone' && !a.h.state.gesture && !a.car) a.h.gesture('phone');
  }
  function dog(a, dt) {
    const s = trail.at(L.now()), b = s?.b, o = g.actors[mate()];
    a.follow = null; a.goal = null;
    if (a.car) { if (o.car !== a.car) g.leaveNow(a.id); a.h.update(dt, {}); a.root.visible = !g.indoors; return; }
    if (o.car && !b?.d) { if (g.dogIn(a.id, o.car) === false) { a.space = 'away'; a.root.visible = false; } return; }
    if (!b?.d || !D.there() || !g.freeOn || b.s !== g.space.name) { a.space = 'away'; a.root.visible = false; return; }
    const q = s.a.d ?? b.d, x = mix(q[0], b.d[0], s.k), z = mix(q[1], b.d[1], s.k), v = Math.hypot(x - a.x, z - a.z) / Math.max(dt, 1e-3);
    a.space = g.space.name; a.v = a.real = Math.min(6, mix(a.v, v, 0.25)); if (a.v < 0.05) a.v = a.real = 0;
    a.x = x; a.z = z; a.yaw = turnTo(q[2], b.d[2], s.k); a.y = g.space.floor(x, z);
    const st = a.v > 0.3 ? 'stand' : b.d[3]; if (a.h.state.stance !== st) a.h.stance(st);
    a.root.position.set(a.x, a.y, a.z); a.root.rotation.set(0, a.yaw, 0); a.root.visible = true;
    g.tread(a, dt);
  }
  function wheels(c, dt) {
    const s = trail.at(L.now()), d = c.d, B = s?.b.c, on = B && B[0] === c.id;
    c.ai = null;
    if (!on) { d.v = mix(d.v, 0, Math.min(1, dt * 3)); return; }
    const A = s.a.c?.[0] === c.id ? s.a.c : B, m = (i) => mix(A[i], B[i], s.k), far = Math.hypot(A[1] - B[1], A[2] - B[2]) > 40;
    d.yaw = far ? B[4] : turnTo(A[4], B[4], s.k); d.v = m(5);
    d.x = far ? B[1] : m(1) + Math.sin(d.yaw) * d.v * s.over; d.z = far ? B[2] : m(2) + Math.cos(d.yaw) * d.v * s.over; d.y = far ? B[3] : m(3);
    d.steer = m(6); d.rpm = m(7);
    const f = B[8]; c.lamps = Boolean(f & FLAGS.lamps); c.signal = f & FLAGS.left ? 1 : f & FLAGS.right ? -1 : 0; d.on = Boolean(f & FLAGS.on); d.brake = f & FLAGS.brake ? 1 : 0; d.reverse = d.v < -0.5;
    // the lean of the ground under it, read here: it is the same ground
    const [w, l] = SPECS[c.from].half, sn = Math.sin(d.yaw), cs = Math.cos(d.yaw), h = (a, b) => floorAt(d.x + a * cs + b * sn, d.z - a * sn + b * cs), e = Math.min(1, dt * 8);
    d.groundPitch = mix(d.groundPitch, Math.atan2(h(0, -l) - h(0, l), l * 2), e); d.groundRoll = mix(d.groundRoll, Math.atan2(h(w, 0) - h(-w, 0), w * 2), e);
    d.pitch = mix(d.pitch, 0, e); d.roll = mix(d.roll, Math.max(-0.05, Math.min(0.05, d.steer * d.v * 0.004)), e); d.heave = 0;
  }
  function free() { for (const a of Object.values(g.actors)) a.remote = null; for (const c of Object.values(g.cars)) c.remote = null; }

  let farAt = 0;
  /** Seats and cars as the room has them. */
  function cars(now = false) {
    const m = g.actors[mate()], want = D.there() ? seatOf(mate()) : null, mine = seatOf(role()), c = g.me.car;
    if (m.car && (!want || m.car.id !== want.car || m.seat !== want.seat)) { const k = m.car, s = m.seat; g.leaveNow(mate()); k.m.door(s, 1); setTimeout(() => !g.dead && k.m.door(s, 0), 500); sound.play('door'); }
    // a car that is called is taken and left again within a moment, by one who stands far from it (play/summon.js): nobody is seen to jump into it
    const k0 = want && g.cars[want.car], far = Boolean(k0) && !m.car && !now && Math.hypot(k0.d.x - m.x, k0.d.z - m.z) > 8; if (!far) farAt = 0; else farAt ||= g.time; const soon = far && g.time - farAt < 1.2;
    if (want && !m.car && k0 && !soon) { const k = g.cars[want.car]; if (!now) { k.m.door(want.seat, 1); setTimeout(() => !g.dead && k.m.door(want.seat, 0), 550); sound.play('doorOpen'); } g.seatNow(mate(), k, want.seat); if (want.seat === 'driver' && c === k) g.chase(k); }
    for (const k of Object.values(g.cars)) {
      if (!CARS.includes(k.id) || k.show) continue;
      const s = L.doc.seats[k.id], p = L.doc.parked[k.id];
      k.remote = D.there() && s?.driver === mate() && !(soon && k === k0) ? wheels : null;
      // where it was left by whichever of them had it last
      if (!k.driver && !k.remote && p && Math.hypot(k.d.x - p[0], k.d.z - p[1]) > 0.6) g.putCar(k.id, ...p);
    }
    // the room and this device do not agree about this one's own seat: ask once, then believe the room
    const off = c && CARS.includes(c.id) ? !(mine && mine.car === c.id && mine.seat === g.me.seat) : Boolean(mine);
    if (!off || L.state !== 'on' || g.busy || g.time - satAt < 1.5) { if (!off) seatTry = 0; return; }
    satAt = g.time;
    if (!c) { const k = g.cars[mine.car]; act({ do: 'leave', ...(k && mine.seat === 'driver' ? { at: [k.d.x, k.d.z, k.d.yaw] } : {}) }); return; }
    if (g.me.seat === 'front' || seatTry++) { const rode = g.me.seat === 'front'; leave0(role(), { quick: true }); toast(rode ? 'وگفت السيارة ونزلتوا.' : D.why('taken'), 'hint', 2600); seatTry = 0; return; }
    act({ do: 'seat', car: c.id, seat: 'driver' });
  }

  // ── telling the other one ──
  function tell() {
    const me = g.me, c = me.car, d = c?.d, away = !g.freeOn || !['world', 'home'].includes(g.space.name), own = g.actors[DOG[role()]];
    const b = { x: me.car ? d.x : me.x, z: me.car ? d.z : me.z, y: me.car ? d.y : me.y, r: wrap(me.car ? d.yaw : me.yaw), v: me.real ?? me.v ?? 0, s: away ? 'away' : g.space.name, p: ['sit', 'crouch', 'drive', 'ride'].includes(me.h.state.pose) ? me.h.state.pose : 'stand', t: Math.round(L.now()) };
    if (c && me.seat === 'driver' && CARS.includes(c.id)) b.c = [c.id, d.x, d.z, d.y, wrap(d.yaw), d.v, d.steer, d.rpm, (c.lamps ? 1 : 0) | (c.signal === 1 ? 2 : 0) | (c.signal === -1 ? 4 : 0) | (d.brake > 0.1 ? 8 : 0) | (d.on ? 16 : 0)];
    if (!c && own && !own.car && own.space === g.space.name) b.d = [own.x, own.z, wrap(own.yaw), own.h.state.stance ?? 'stand'];
    if (hud.sheets.childElementCount) b.m = 'phone'; else if (!c && ['jump', 'fall', 'vault', 'tumble'].includes(me.m?.state)) b.m = me.m.state; else if (!c && OWN.has(me.h.state.gesture)) b.m = me.h.state.gesture; else if (!c && me.guard) b.m = 'guard';
    const { t: _, ...rest } = b, key = JSON.stringify(rest, (k, v) => (typeof v === 'number' ? Math.round(v * 50) : v));
    still = key === lastSent ? still + 1 : 0; lastSent = key;
    if (still > 2 && still % 10) return; // standing: once a second is enough
    L.body(b);
  }

  // ── every frame ──
  offs.push(g.each((dt) => {
    if (!D.on) return;
    const live = g.freeOn && !g.dreams.on, m = g.actors[mate()], dg = g.actors[DOG[mate()]];
    m.remote = live ? foot : null; dg.remote = live ? dog : null;
    clock();
    balls(dt);
    if (live) { t -= dt; if (t <= 0) { t = 0.12; cars(); steps(); game(); D.join?.(); } } else for (const c of Object.values(g.cars)) c.remote = null;
    sent -= dt; if (sent <= 0) { sent = 0.1; if (L.state === 'on') tell(); }
    const there = D.there(); if (there !== wasThere) { wasThere = there; D.ui?.(); if (!there) trail.clear(); }
  }));
  function clock() {
    const c = L.doc.clock;
    if (!c) { if (!asked && L.state === 'on' && L.theirs) { asked = true; act({ do: 'clock', day: g.w.day, hour: sky.state.hour }); } return; }
    if (!g.freeOn) return;
    const { day, hour } = hourAt(c, L.now()), w = skyAt(c, L.now());
    g.w.day = day; sky.setHour(hour); if (sky.state.name !== w && !g.dreams.on) sky.setWeather(w);
  }

  // ── snow, waving, calling ──
  const balls_ = [], ballGeo = new SphereGeometry(0.055, 8, 6), ballMat = new MeshStandardMaterial({ color: '#f3f7ff', roughness: 0.9 });
  const puff = (p) => { for (let i = 0; i < 7; i++) { const q = new Mesh(ballGeo, ballMat); q.scale.setScalar(0.3 + Math.random() * 0.3); q.position.copy(p); g.scene.add(q); balls_.push({ m: q, v: new Vector3((Math.random() - 0.5) * 2.4, Math.random() * 2, (Math.random() - 0.5) * 2.4), life: 0.5, bit: true }); } sound.play('step', { on: 'snow' }); };
  const fly = (e, mine) => { const m = new Mesh(ballGeo, ballMat); m.position.set(e.x, e.y, e.z); g.scene.add(m); balls_.push({ m, v: new Vector3(e.vx, e.vy, e.vz), life: 4, mine }); sound.play('throw'); };
  function balls(dt) {
    for (let i = balls_.length - 1; i >= 0; i--) {
      const b = balls_[i], p = b.m.position; b.life -= dt; b.v.y -= 9.8 * dt; p.addScaledVector(b.v, dt);
      let dead = b.life <= 0;
      if (!b.bit && !dead) {
        const who = b.mine ? mate() : role(), a = g.actors[who];
        if (a && !a.car && a.space === g.space.name && Math.hypot(a.x - p.x, a.z - p.z) < 0.42 && p.y > a.y + 0.1 && p.y < a.y + 1.85) { dead = true; puff(p); if (!b.mine) act({ do: 'hit' }); } else if (p.y < g.space.floor(p.x, p.z)) { dead = true; puff(p); }
      }
      if (dead) { b.m.removeFromParent(); balls_.splice(i, 1); }
    }
  }
  let thrown = 0;
  D.throw = () => {
    if (!D.on || !g.freeOn || g.busy || g.me.car || sat || g.indoors || g.time - thrown < 0.6) return;
    thrown = g.time;
    const me = g.me, h = g.headOf(role()), yaw = cam.state.yaw, foe = g.actors[mate()], close = D.near();
    let dx = Math.sin(yaw), dz = Math.cos(yaw), up = 3.4;
    // thrown roughly at somebody goes roughly at them
    if (close !== null && close < 22 && !foe.car) { const ex = foe.x - me.x, ez = foe.z - me.z, l = Math.hypot(ex, ez) || 1; if ((ex * dx + ez * dz) / l > 0.86) { dx = ex / l; dz = ez / l; up = 4.9 * (l / 13) + (foe.y + 1.1 - h.y) / Math.max(0.15, l / 13); } }
    me.aim = { yaw: Math.atan2(dx, dz), t: 0.25 }; me.h.gesture('explain');
    const e = { k: 'throw', id: newId(), x: h.x + dx * 0.45, y: h.y + 0.1, z: h.z + dz * 0.45, vx: dx * 13, vy: up, vz: dz * 13 };
    fly(e, true); if (D.there()) L.fx(e);
  };
  D.fx = (k) => { if (!D.on || !FX[k]) return; const a = g.me; if (FX[k][1] && !a.car) a.h.gesture(FX[k][1]); if (k === 'horn') sound.play('phone'); if (k === 'whistle') sound.play('whistle'); if (D.there()) L.fx({ k }); };
  offs.push(L.on('fx', (e) => {
    if (!D.on || !g.freeOn) return;
    if (e.k === 'throw') return fly(e, false);
    const a = g.actors[mate()]; if (FX[e.k]?.[1] && !a.car) a.h.gesture(FX[e.k][1]);
    if (e.k === 'whistle' || e.k === 'call') sound.play('whistle');
    hud.subtitle('', `${name(mate())} ${he(FX[e.k][0], FXHER[e.k])}.`, 2200);
  }));
  offs.push(L.on('b', (b) => { if (D.on) trail.add(b, L.now()); }));
  controls.on('snow', () => D.throw());

  // ── missions: the same steps on both devices, each seeing what is theirs ──
  const siteOf = (s) => { const a = s.road ? null : Array.isArray(s.at) ? s.at : s.at[role()]; return a ? local(SITES[a[0]], a[1], a[2]) : SITES[s.road].road; };
  D.step = () => { const l = openSteps(L.doc.mission); return l.find((s) => mayDo(s, role()) && !(s.who === 'both' && L.doc.mission.held[role()]?.id === s.id && L.now() - L.doc.mission.held[role()].at < s.within * 1000)) ?? l[0] ?? null; };
  /** What this one found out and the other one has not: to be said, not shown. */
  D.found = () => { const m = L.doc.mission, d = m && MISSIONS[m.id]; if (!d) return []; const s = secrets(m.seed); return d.steps.filter((q) => q.tell && q.who === role() && m.done.includes(q.id)).map((q) => q.tell.replace(/\{(\w+)\}/, (_, k) => s[k])); };
  D.goal = () => {
    const m = L.doc.mission, on = L.doc.on, s = m && D.step();
    if (s) {
      const mine = mayDo(s, role()), blind = s.blind && g.me.seat === 'driver';
      return { text: blind ? s.blind : mine ? g.her(s.goal) : `${name(mate())}: ${s.goal}`, at: blind || !mine ? null : () => siteOf(s), hint: [`«${MISSIONS[m.id].title}»: ${MISSIONS[m.id].text}`, ...(mine ? D.found().map((x) => `${x}. گولها.`) : [`${name(mate())} ${he('يشوف', 'تشوف')} شي ما تشوفه إنت. اسأل.`])] };
    }
    if (on) return { text: `${PLANS[on.k].title}: ${SITES[on.place].name}`, at: on.place, hint: on.there[role()] ? `${name(mate())} بالطريق.` : 'امشوا للمكان، كل واحد من وين ما هو. لو سوة بالسيارة.' };
    return null;
  };
  const LOOK = { halves: { 'r-half': 'crate', 'a-half': 'crate', lock: 'gift' }, wires: { 'r-box': 'switchbox', 'a-pick': 'switchbox' }, star: { sh: 'cairn', tq: 'cairn', 'a-count': 'ornament', 'r-set': 'ornament' } };
  function clear() { things.forEach((f) => f()); props.forEach((p) => p.remove()); things = []; props = []; built = ''; }
  D.clear = clear;
  function steps() {
    const m = L.doc.mission, on = L.doc.on, key = m ? `${m.id}|${m.at}|${m.done.length}|${m.held[role()]?.at ?? ''}` : on ? `${on.k}|${on.at}|${Boolean(on.there[role()])}` : '';
    if (key !== built) {
      clear(); built = key;
      if (m) {
        for (const s of MISSIONS[m.id].steps) { const l = LOOK[m.id]?.[s.id]; if (l && !s.road) { const a = Array.isArray(s.at) ? s.at : s.at.ryan, [x, z] = local(SITES[a[0]], a[1], a[2]); props.push(g.prop(l, { x, z, yaw: SITES[a[0]].yaw })); } }
        for (const s of openSteps(m)) if (mayDo(s, role()) && !s.pass) things.push(g.thing({ id: `duo-${s.id}`, car: Boolean(s.ride), lean: s.ride ? 1 : 0, at: s.ride ? () => g.pos(role()) : siteOf(s), r: s.ride ? 99 : 2.4, when: () => D.on && (!s.ride || (g.me.car && g.me.car.riders.concat(g.me.car.driver).includes(mate()) && D.there())), label: s.label ?? 'هنا', act: () => D.doStep(s) }));
      }
      g.freeGoal();
    }
    // the driver passes the place the other one was naming
    if (m) for (const s of openSteps(m)) if (s.pass && g.me.seat === 'driver' && g.time > (D.passed ?? 0) && g.dist(role(), siteOf(s)) < s.pass) { D.passed = g.time + 2; act({ do: 'step', id: s.id }); }
    if (on && !on.there[role()] && g.time > (D.came ?? 0) && !g.indoors && g.dist(role(), on.place) < SITES[on.place].r + 6) { D.came = g.time + 2; act({ do: 'there' }); }
  }
  D.doStep = async (s, answer) => {
    if (s.code && answer === undefined) return D.askCode?.(s);
    const r = await act({ do: 'step', id: s.id, ...(answer !== undefined ? { answer: String(answer) } : {}) });
    if (r.ok) sound.play(s.who === 'both' ? 'tick' : 'clue'); else (sound.play('wrong'), no(r));
    return r.ok;
  };

  // ── hide and seek, and tag ──
  function game() {
    const q = L.doc.game; if (!q) { if (D.gauge) (hud.meter(null), (D.gauge = false)); return; }
    if (q.k === 'snow') { hud.meter({ label: `ثلج: إنت ${num(q.score[role()])} · ${name(mate())} ${num(q.score[mate()])}` }); D.gauge = true; return; }
    const now = L.now(), left = Math.max(0, Math.ceil((q.until - now) / 1000)), it = q.it === role(), shut = q.k === 'hide' && now < q.open;
    hud.meter({ label: shut ? (it ? `غمّض. ${num(Math.ceil((q.open - now) / 1000))}` : `اختل! ${num(Math.ceil((q.open - now) / 1000))}`) : it ? (q.k === 'hide' ? `دوّر. ${num(left)}` : `الحگ! ${num(left)}`) : q.k === 'hide' ? `ساكت… ${num(left)}` : `اهرب! ${num(left)}`, value: left / GAMES[q.k].s }); D.gauge = true;
    g.el.classList.toggle('is-blind', shut && it);
    const near = D.near();
    if (it && !shut && near !== null && near < (q.k === 'hide' ? 2.2 : 1.35) && g.time > (D.tagged ?? 0)) { D.tagged = g.time + 0.8; act({ do: 'caught' }); }
    if (now > q.until + (it ? 0 : 1500) && g.time > (D.tagged ?? 0)) { D.tagged = g.time + 2; act({ do: 'time-up' }); }
  }
  offs.push(L.on('doc', () => { if (!L.doc.game) g.el.classList.remove('is-blind'); if (D.on && g.freeOn) g.freeGoal(); }));

  // ── what the room says happened ──
  const me_ = (by) => by === role();
  const hand = (from) => { for (const [id, k] of [[from, 'explain'], [other(from), 'heart']]) { const a = g.actors[id]; if (a && !a.car && a.space === g.space.name) a.h.gesture(k); } };
  offs.push(L.on('doc', (e) => {
    if (!e) return;
    const them = name(mate()), P = (k) => PLANS[k]?.title ?? '';
    const T = {
      plan: () => !me_(e.by) && [`${them} ${he('يعزمچ', 'تعزمك')}: ${P(L.doc.plan?.k)}`, 'good', 'message'], declined: () => !me_(e.by) && [`${them}: مو هسه. غير مرة.`, ''], withdrawn: () => !me_(e.by) && [`${them} ${he('سحب', 'سحبت')} الدعوة.`, ''],
      accepted: () => [e.plan === 'story' && D.coop?.is(L.doc.scene?.id) ? `${D.coop.title(L.doc.scene.id)}: ${D.on && D.there() ? 'تبدي هسه.' : 'تبدي أول ما تكونون اثنينكم بحديقة أنجي.'}` : e.plan === 'story' && Object.hasOwn(BOUTS, L.doc.scene?.id ?? '') ? `${BOUTS[L.doc.scene.id].title}: ${D.on && D.there() ? 'التقوا يم العلامة.' : 'تبدي أول ما تكونون اثنينكم بحديقة أنجي.'}` : e.plan === 'story' ? (D.on && D.there() ? 'صارت. الفصل يبدي هسه.' : `صارت. الفصل يبدي أول ما تكونون اثنينكم بحديقة أنجي.`) : me_(e.by) ? 'صارت. العلامة بالخريطة.' : `${them} ${he('وافق', 'وافقت')}: ${P(e.plan)}`, 'good', 'done'], together: () => [`اثنينكم هنا: ${P(e.plan)}.`, 'good', 'done'], dropped: () => !me_(e.by) && [`${them} ${he('غيّر', 'غيّرت')} الخطة. عادي.`, ''],
      mission: () => [`مهمة لاثنين: ${MISSIONS[e.id].title}`, 'good', 'clue'], step: () => [me_(e.by) ? (D.found().at(-1) ? `${D.found().at(-1)}. گولها ل${them}.` : 'انحلت.') : `${them} ${he('خلّص', 'خلّصت')} خطوة.`, 'good', 'clue'], hold: () => !me_(e.by) && [`${them} ${he('ينتظرچ', 'تنتظرك')}. هسه!`, 'good', 'tick'],
      finished: () => [`خلصت سوة: ${MISSIONS[e.id].title}`, 'good', 'done'], quit: () => [me_(e.by) ? 'انتركت المهمة. تنفتح من جديد متى ما تحبون.' : `${them} ${he('ترك', 'تركت')} المهمة.`, ''],
      ask: () => !me_(e.by) && [`${them}: ${GAMES[e.game].title}؟`, 'good', 'message'], 'not-now': () => !me_(e.by) && [`${them}: مو هسه.`, ''], game: () => [e.game === 'hide' ? (me_(e.by) ? 'غمّض وعد لحد عشرين.' : 'عندك عشرين ثانية. اختل!') : GAMES[e.game].title, 'good', 'done'],
      gift: () => !me_(e.by) && [`${them} ${he('جايبلچ', 'جايبتلك')} ${GIFTS[e.gift]}. تاخذه؟`, 'good', 'message'], gifted: () => { hand(e.by); return [me_(e.by) ? `${them} ${he('أخذ', 'أخذت')} ${GIFTS[e.gift]}.` : `عندك ${GIFTS[e.gift]} من ${them}.`, 'good', 'done']; },
      hit: () => [me_(e.by) ? 'بالنص!' : 'أكلت وحدة.', me_(e.by) ? 'good' : '', 'hit'], won: () => [me_(e.by) ? 'فزت بحرب الثلج!' : `${them} ${he('فاز', 'فازت')}. هالمرة.`, 'good', 'done'], tagged: () => [me_(e.by) ? 'لحگت! اهرب هسه.' : 'لحگوك! دورك تلحگ.', 'good', 'tick'],
      found: () => [me_(e.by) ? `لگيت${he('ه', 'ها')}! ${num(e.s)} ثانية.` : `${them} ${he('لگاچ', 'لگتك')} بـ${num(e.s)} ثانية.`, 'good', 'done'], over: () => [me_(e.won) ? 'خلص الوقت. فزت!' : `خلص الوقت. ${them} ${he('فاز', 'فازت')}.`, 'good', 'done'], peace: () => [me_(e.by) ? 'هدنة.' : `${them}: هدنة.`, ''],
      'scene-over': () => null,
    }[e.k]?.();
    if (!T) return;
    if (D.on || ['plan', 'accepted', 'declined'].includes(e.k)) { if (!D.reading?.() || ['won', 'finished', 'found', 'over'].includes(e.k)) toast(g.her(T[0]), T[1], 3800); if (T[2]) sound.play(T[2], {}); }
  }));

  // ── the line ──
  offs.push(L.on('lost', () => { if (D.on) { toast('انقطع الخط. تگدر تكمّل وحدك، ونرجع نوصل بينكم.', 'hint', 4200); trail.clear(); } }));
  offs.push(L.on('ready', () => { if (!D.on) return; trail.clear(); asked = false; if (satAt !== Infinity /* a car is being brought: `bring` ends that itself */) satAt = Math.min(satAt, g.time - 1); if (L.doc.out !== g.out && g.freeOn && !g.me.car) take0(L.doc.out); }));
  // put out of the shared world from inside it: her own world comes back first, and then the phone says why
  offs.push(L.on('unpaired', async () => { if (!D.on) return; await D.leave(); if (!g.dead && !D.on && L.problem) D.open?.('pair'); }));
  let swapping = false;
  offs.push(L.on('doc', async () => { if (!D.on || swapping || !g.freeOn || L.doc.out === g.out || g.me.car?.id === g.out) return; swapping = true; try { await take0(L.doc.out); } finally { swapping = false; } }));
  const seen = () => L.eyes(!document.hidden); document.addEventListener('visibilitychange', seen);
  const nudge = () => L.nudge(), lost = () => L.lost(); globalThis.addEventListener('online', nudge); globalThis.addEventListener('offline', lost);

  const old = g.dispose;
  g.dispose = () => { document.removeEventListener('visibilitychange', seen); globalThis.removeEventListener('online', nudge); globalThis.removeEventListener('offline', lost); offs.forEach((f) => f()); L.world(null); for (const b of balls_) b.m.removeFromParent(); ballGeo.dispose(); ballMat.dispose(); L.stop(); old(); };
  D.end = end; D.trail = trail; D.name = () => name(mate()); D.he = he; D.no = no; D.toast = toast;
  return D;
}
