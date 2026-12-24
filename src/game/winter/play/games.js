/** Things to do again and again: gates against the clock, a cup that must not spill, a ball, and five tricks. */
import { pathLength, route } from '../world/map.js';
import { SITES } from '../world/places.js';
import { along } from '../story/kit.js';
import { num } from '../ui/hud.js';
import { col, K } from '../world/batch.js';

const road = (...ids) => { const out = []; for (let i = 1; i < ids.length; i++) { const p = route(...SITES[ids[i - 1]].road, ...SITES[ids[i]].road); out.push(...(i > 1 ? p.slice(1) : p)); } return out; };
export const TRIALS = [
  { id: 'village', title: 'لفّة القرية', text: 'من بيت الحديقة للسوگ، وللكنيسة، وترجع.', path: () => road('garden', 'market', 'church', 'garden') },
  { id: 'sharafiya', title: 'طريق الشرفية', text: 'مستقيم وطويل، بس الثلج يغيّر كل شي.', path: () => road('fuel', 'meeting') },
  { id: 'mountain', title: 'درب الجبل', text: 'طلعة ولفّات، والمطل بآخرها.', path: () => road('garden', 'lookout') },
];
export const LEVEL = { easy: { t: 1.28, name: 'هادئ' }, normal: { t: 1, name: 'عادي' }, hard: { t: 0.86, name: 'صعب' } };
/** Seconds for gold, silver, bronze on a way this long. Pure. */
export const targets = (metres, level = 'normal') => [19, 15.5, 11.5].map((v) => Math.round((metres / v) * LEVEL[level].t));
export const medalOf = (t, [g, s, b]) => (t <= g ? 3 : t <= s ? 2 : t <= b ? 1 : 0);
export const MEDAL = ['وصلت', 'برونز', 'فضة', 'ذهب'];

/** In the car she always drives, or the one he chose in the garage. */
async function seated(g, path, { back = 0 } = {}) {
  await g.black(async () => { const car = g.who === 'anji' ? 'hers' : await g.takeOut(), [x, z, yaw] = along(path, back); g.putCar(car, x, z, yaw); g.put(g.who, x + 2, z, yaw); await g.enter(g.who, car, 'driver', { quick: true }); g.settle(x, z); });
}
export async function trial(g, id) {
  const T = TRIALS.find((t) => t.id === id), path = T.path(), len = pathLength(path), level = g.settings.get().assist, goal = targets(len, level);
  const gates = [];
  for (let d = 90; d < len - 40; d += 125) gates.push(along(path, d));
  gates.push(along(path, len - 6));
  const props = new Map();
  const show = (i) => { for (const k of [i, i + 1]) if (gates[k] && !props.has(k)) props.set(k, g.prop('gate', { x: gates[k][0], z: gates[k][1], yaw: gates[k][2], w: 9, on: k === i })); props.get(i)?.set({ on: true }); };
  await seated(g, path);
  g.mayLeave = () => false;
  try {
    g.sound.song('road');
    await g.card({ kicker: `تحدّي · ${LEVEL[level].name}`, title: T.title, text: `ذهب ${num(goal[0])} ث، فضة ${num(goal[1])} ث، برونز ${num(goal[2])} ث`, ms: 2600 });
    show(0);
    const free = g.hold();
    try { for (const n of [3, 2, 1]) { g.hud.place(num(n), true); g.sound.play('tick'); await g.sleep(0.9); } } finally { free(); }
    g.hud.place('انطلق!', true); g.sound.play('pick');
    let clock = 0; const tick = g.each((dt) => { if (!g.paused) clock += dt; }); // a pause is not driven
    try { for (let i = 0; i < gates.length; i++) {
      const [x, z] = gates[i];
      show(i);
      g.goal(`البوابة ${num(i + 1)} من ${num(gates.length)}`, [x, z], 'امشِ بين العمودين. لو فاتتك، ارجع لها.');
      const off = g.each(() => { if (g.paused) return; const t = clock; g.hud.meter({ label: `${num(Math.floor(t))} ث`, value: Math.max(0, 1 - t / goal[2]), tone: t < goal[0] ? 'good' : t > goal[1] ? 'bad' : '' }); });
      try { await g.until(() => Math.hypot(g.car.d.x - x, g.car.d.z - z) < 5.6); } finally { off(); }
      g.sound.play('pick'); props.get(i).remove(); props.delete(i);
    } } finally { tick(); }
    const t = Math.round(clock * 10) / 10, m = medalOf(t, goal), key = `trial-${id}-${level}`, old = g.w.best[key];
    const best = !old || t < old;
    if (best) g.w.best[key] = t;
    if (m > (g.w.best[`medal-${id}`] || 0)) g.w.best[`medal-${id}`] = m;
    g.sound.play('done'); g.hud.meter(null); g.goal(null);
    await g.card({ kicker: best ? 'أحسن وقت إلك' : `أحسن وقت: ${num(old)} ث`, title: MEDAL[m], text: `${num(t)} ثانية`, ms: 3200 });
  } finally { for (const p of props.values()) p.remove(); g.hud.meter(null); g.mayLeave = null; }
}

/** How much a cup loses in one step. a: m/s² felt. Pure. */
export const spill = (a, dt) => Math.max(0, a - 2.6) ** 1.35 * dt * 0.9;
export async function coffee(g) {
  const path = road('market', 'garden');
  await seated(g, path);
  g.mayLeave = () => false;
  let left = 100, v0 = 0, y0 = g.car.d.yaw, felt = 0;
  const off = g.each((dt) => {
    if (g.paused || !g.car || !dt) return;
    const d = g.car.d, turn = Math.atan2(Math.sin(d.yaw - y0), Math.cos(d.yaw - y0)) / dt, a = Math.hypot((d.v - v0) / dt, turn * d.v);
    v0 = d.v; y0 = d.yaw; felt += (Math.min(a, 25) - felt) * Math.min(1, dt * 5);
    left = Math.max(0, left - spill(felt, dt) * { easy: 0.6, normal: 1, hard: 1.5 }[g.settings.get().assist]);
    g.hud.meter({ label: `القهوة ${num(Math.round(left))}٪`, value: left / 100, tone: left < 35 ? 'bad' : left > 80 ? 'good' : '' });
  });
  try {
    g.sound.song('road');
    await g.card({ kicker: 'توصيلة', title: 'قهوة بلا ما تنچب', text: 'من السوگ لبيت الحديقة. خفّف قبل اللفّة، وبنزين على كيفك.', ms: 2600 });
    left = 100;
    g.goal('وصّل القهوة لبيت الحديقة', 'garden', 'كل بريك قوي أو لفّة سريعة تنقص منها.');
    await g.until(() => Math.hypot(g.car.d.x - SITES.garden.gate[0], g.car.d.z - SITES.garden.gate[1]) < 24 && Math.abs(g.car.d.v) < 1.5);
    const s = Math.round(left), old = g.w.best.coffee || 0;
    if (s > old) g.w.best.coffee = s;
    g.sound.play('done'); g.goal(null);
    await g.card({ kicker: s > old ? 'أحسن توصيلة' : `أحسن توصيلة: ${num(old)}٪`, title: s > 85 ? 'ولا قطرة!' : s > 50 ? 'نص كوب بأمان' : s > 0 ? 'وصلت ريحتها' : 'وصل الكوب', text: `بقى ${num(s)}٪`, ms: 3000 });
  } finally { off(); g.hud.meter(null); g.mayLeave = null; }
}

/** A ball, a direction, and two dogs who disagree about everything except this. */
export async function fetch(g) {
  const start = g.pos(g.who);
  g.fetchStop = false;
  let caught = 0, thrown = 0, streak = 0, best = g.w.best.fetch || 0;
  const ball = g.build((b) => b.ball(0, 0, 0, 0.055, 0.055, 0.055, col('#d0506a'), K.cloth, { seg: 9, lump: 0 }), { x: start[0], z: start[1], y: -50 });
  const B = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, live: false, holder: g.who, bounced: false };
  const off = g.each((dt) => {
    if (g.paused) return;
    if (B.live) {
      B.vy -= 9.8 * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt;
      const f = g.space.floor(B.x, B.z) + 0.055;
      if (B.y < f) { B.y = f; if (Math.abs(B.vy) > 1) g.sound.play('step', { on: 'dirt' }); B.vy = Math.abs(B.vy) * 0.42; B.vx *= 0.62; B.vz *= 0.62; B.bounced = true; if (B.vy < 0.6) B.vy = 0; }
      for (const s of g.space.solids(B.x, B.z)) if (s.r && Math.hypot(s.x - B.x, s.z - B.z) < s.r + 0.06 && B.y < s.h) { B.vx *= -0.4; B.vz *= -0.4; B.x += B.vx * dt * 2; B.z += B.vz * dt * 2; }
      // over a wall and gone would be no game: it stays in the garden
      const G = SITES.garden, dx = B.x - G.x, dz = B.z - G.z, r = Math.hypot(dx, dz); if (r > 19) { B.x = G.x + (dx / r) * 19; B.z = G.z + (dz / r) * 19; B.vx *= -0.2; B.vz *= -0.2; }
    } else if (B.holder !== g.who) { const a = g.actors[B.holder], h = g.headOf(B.holder); B.x = h.x + Math.sin(a.yaw) * 0.14; B.y = h.y - 0.1; B.z = h.z + Math.cos(a.yaw) * 0.14; } else { const m = g.me; B.x = m.x + Math.cos(m.yaw) * -0.3; B.z = m.z + Math.sin(m.yaw) * 0.3; B.y = m.y + 0.86; }
    ball.mesh.position.set(B.x, B.y, B.z);
  });
  const dogs = ['snooki', 'husky'].filter((d) => g.actors[d].root.visible);
  try {
    g.goal('ارمي الكرة', null, ['باوع للجهة اللي تريدها وارمي. الكاميرا لفوگ يعني رمية أبعد.', 'انطيها رمية عالية: الكلاب تلگفها بالهوا.']);
    for (;;) {
      const what = await Promise.race([g.use({ id: 'throw', at: () => g.pos(g.who), r: 99, lean: -50, label: 'ارمي' }).then(() => 'throw'), g.wait(() => g.dist(g.who, 'garden') > 26 || g.fetchStop)]);
      g.drop('throw');
      if (what !== 'throw') break;
      const y = g.cam.state.yaw, up = Math.max(0.35, Math.min(1.15, 0.75 - g.cam.state.pitch)), sp = 9.5;
      g.me.aim = { yaw: y, t: 0.2 }; g.me.h.gesture('open');
      await g.sleep(0.32);
      Object.assign(B, { live: true, bounced: false, x: g.me.x + Math.sin(y) * 0.4, y: g.me.y + 1.6, z: g.me.z + Math.cos(y) * 0.4, vx: Math.sin(y) * sp * Math.cos(up), vz: Math.cos(y) * sp * Math.cos(up), vy: sp * Math.sin(up) });
      g.sound.play('throw'); thrown++;
      for (const d of dogs) { const a = g.actors[d]; a.follow = null; a.trick = 'ball'; a.h.stance('stand'); a.h.mood(1); }
      g.sound.play('bark');
      let who = null, air = false, t = 0;
      const chase = g.each((dt) => { t += dt; for (const d of dogs) { const a = g.actors[d]; a.goal = { x: B.x + B.vx * 0.35, z: B.z + B.vz * 0.35, speed: d === 'husky' ? 6.1 : 5.5, stop: 0.1, face: null, t: 0, timeout: 20, stuck: 0 }; if (!who && t > 0.45 && Math.hypot(a.x - B.x, a.z - B.z) < 0.62 && B.y - a.y < 0.95) { who = d; air = !B.bounced; } } if (t > 9 && !who) who = dogs[0]; });
      try { await g.until(() => who); } finally { chase(); }
      B.live = false; B.holder = who;
      streak = air ? streak + 1 : 0;
      if (air) { caught++; g.hud.toast(`لگفة بالهوا! ${g.names(who)}`, 'good', 1800); g.sound.play('pick'); }
      for (const d of dogs) if (d !== who) g.dogFollow(d);
      const a = g.actors[who];
      await g.walk(who, g.me.x + Math.sin(g.me.yaw) * 0.9, g.me.z + Math.cos(g.me.yaw) * 0.9, { speed: 3.4, near: 0.9, timeout: 8 });
      a.h.stance('bow'); await g.sleep(0.45);
      B.holder = g.who; g.dogFollow(who); a.trick = null;
      if (caught > best) { best = caught; g.w.best.fetch = best; }
      g.hud.meter({ label: `رميات ${num(thrown)} · لگفات ${num(caught)}` });
    }
  } finally { off(); ball.remove(); g.drop('throw'); g.hud.meter(null); g.goal(null); g.fetchStop = false; for (const d of dogs) { g.actors[d].trick = null; g.dogFollow(d); } }
  g.w.dogs.fetch = (g.w.dogs.fetch || 0) + thrown;
  if (thrown) g.hud.toast(`${num(thrown)} رمية، ${num(caught)} لگفة. الكلاب تگول: بعد وحدة.`, 'good');
}

export const TRICKS = [['sit', 'اگعد'], ['lie', 'انسدح'], ['paw', 'انطي إيدك'], ['spin', 'دور'], ['shake', 'انفض']];
/** The order for one round. Pure: grows by one, never the same twice in a row. */
export const lesson = (n, r = Math.random) => { const out = []; while (out.length < n) { const k = Math.floor(r() * TRICKS.length); if (k !== out.at(-1)) out.push(k); } return out; };
export async function training(g, dog) {
  const a = g.actors[dog], start = 2;
  a.follow = null; a.trick = 'lesson';
  let n = start, done = 0;
  const stand = async () => { const m = g.me, s = Math.sin(m.yaw), c = Math.cos(m.yaw); await g.walk(dog, m.x + s * 2, m.z + c * 2, { near: 0.35, timeout: 7 }); await g.facing(dog, g.who); };
  const shot = () => { const m = g.me, s = Math.sin(m.yaw), c = Math.cos(m.yaw); g.shot({ from: [m.x - s * 1.3 - c * 0.95, 1.75, m.z - c * 1.3 + s * 0.95], look: [m.x + s * 2, 0.5, m.z + c * 2], fov: 44 }, { ease: 0.8 }); };
  const act = async (k) => { a.h.stance(TRICKS[k][0]); await g.sleep(TRICKS[k][0] === 'spin' ? 1.15 : 1); a.h.stance('stand'); await g.sleep(0.25); };
  try {
    await g.direct(async () => {
      await stand(); shot();
      for (;;) {
        const seq = lesson(n);
        g.hud.toast(`باوع على ${g.names(dog)}: ${num(n)} حركات`, 'hint', 2000);
        await g.sleep(0.9);
        for (const k of seq) { g.hud.place(TRICKS[k][1]); g.me.h.gesture('explain'); g.sound.play('tick'); await act(k); }
        let ok = true;
        for (let i = 0; i < seq.length && ok; i++) {
          const pick = await g.hud.options(TRICKS.map((t) => t[1]), `الحركة ${num(i + 1)} من ${num(seq.length)}`);
          if (pick < 0) return;
          await act(pick);
          ok = pick === seq[i];
          if (!ok) { g.sound.play('wrong'); a.h.stance('sit'); }
        }
        if (ok) { done = n; n++; g.sound.play('done'); a.h.mood(1); a.h.stance('spin'); await g.sleep(1.1); if (n > 8) break; } else {
          const again = await g.hud.options(['نعيد', 'يكفي لليوم'], done ? `وصلتوا ${num(done)} حركات بالترتيب.` : dog === 'husky' ? `${g.names(dog)} تنتظر، مو زعلانة.` : `${g.names(dog)} ينتظر، مو زعلان.`);
          if (again !== 0) break;
        }
      }
    });
  } finally { a.trick = null; g.dogFollow(dog); }
  const key = `train-${dog}`;
  if (done > (g.w.best[key] || 0)) g.w.best[key] = done;
  g.w.dogs[`tricks-${dog}`] = Math.max(g.w.dogs[`tricks-${dog}`] || 0, done);
}
