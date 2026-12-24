/**
 * The days themselves: the calendar, what she needs, where the other one is while they are apart, eating, working, resting.
 * Nothing is simulated while nobody can see it: where somebody is follows from the day and the hour (day.js), and is only
 * put into the world when the player is too far to see it happen.
 */
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { anjiAt, calls, clock, dateOf, dayAfter, eat, pass, rested, ryanAt, step, wakes, WORDS } from './day.js';
import { found } from './meeting.js';
import { sitAt } from '../story/kit.js';

const HOMES = { ryan: 'ryanHome', anji: 'anjiHome' };
const YAWN = { food: ['بطني تحچي. لازم آكل شي.', 'ريحة الخبز من هنا… لو أني جوعانة؟'], sleep: ['عيوني تسد وحدها.', 'لو أنام شوية… بس شوية.'], energy: ['رجليّ ثگيلة. أگعد شوية؟', 'خلصت بطاريتي أني، مو التلفون.'] };

export function addLiving(g) {
  const { hud, sky, sound, settings } = g;
  const w = () => g.w;
  g.now = () => w().day * 24 + sky.state.hour;
  g.date = () => dateOf(w().day);
  g.clockText = () => clock(sky.state.hour);
  /** Time goes by: the calendar, and what a person needs. */
  g.pass = (hours, o = {}) => {
    const h = sky.state.hour + hours;
    w().day += Math.floor(h / 24);
    sky.setHour(((h % 24) + 24) % 24);
    w().needs = settings.get().needs ? pass(w().needs, hours, o) : rested();
  };
  g.eat = (much, what) => { w().needs = eat(w().needs, much); if (what) hud.toast(`${what}. ${WORDS.food[step(w().needs.food)]}.`, 'good', 2600); g.needsNow(); g.save(); };
  g.needsNow = () => hud.need(g.freeOn && g.who === 'anji' && settings.get().needs ? calls(w().needs) : null);

  /** What the other one is doing: his plan for the hour, unless he said he would be somewhere. */
  g.plan = () => {
    const o = { hour: sky.state.hour, day: w().day, weather: sky.state.name }, m = w().phone.meet;
    if (g.who === 'ryan') return anjiAt(o);
    const lit = (p) => (p.id === 'evening' && !w().done.includes('here') ? { ...p, now: 'بالحديقة. الأضوية شغّالة.' } : p);
    if (m && g.now() < m.until && SITES[m.site]) return { id: 'meet', site: m.site, at: null, gate: true, reach: 'free', text: `ينتظرچ يم ${SITES[m.site].name}`, now: `يم ${SITES[m.site].name}. منتظر.` };
    return lit(ryanAt(o));
  };
  g.withMe = () => g.together && !g.moving && g.actors[g.mate()].space === g.space.name;

  // ── where the other one is while they are apart ──
  let where = null, t = 0, spoke = 0, leaving = false;
  const spotOf = (p) => { const s = SITES[p.site]; if (p.gate) return [s.gate[0], s.gate[1], s.yaw]; const [x, z] = local(s, p.at[0], p.at[1]); return [x, z, s.yaw + p.at[2]]; };
  function settle(p) {
    const m = g.mate(), a = g.actors[m], car = m === 'anji' ? 'hers' : g.out ?? 'zefiro', c = g.cars[car];
    where = p.key;
    // beside her he only gets out; the engine is hers
    if (a.car) { const c = a.car; if (a.seat === 'driver') g.leaveSeat(m); else { g.leaveNow(m); const dog = m === 'ryan' ? 'snooki' : 'husky'; if (g.actors[dog]?.car === c) g.leaveNow(dog); } }
    a.follow = null; a.goal = null;
    const stands = p.site && (p.at || p.gate), free = c && !c.driver && !c.show && g.dist(g.who, [c.d.x, c.d.z]) > 90;
    if (free) { c.root.visible = Boolean(p.site); if (p.site) g.park(car, p.site, { shift: 5 }); }
    if (stands) { const [x, z, yaw] = spotOf(p), inside = g.space; if (g.indoors) g.setSpace(null); g.put(m, x, z, yaw); if (inside !== g.space) g.setSpace(inside); a.space = 'world'; } else a.space = 'away';
    g.withDog(m);
  }
  const keyed = (p) => ({ ...p, key: `${p.id}|${p.site}|${g.who}` });
  g.each((dt) => {
    if (!g.freeOn || g.paused || g.asleep || g.dreams?.on) return;
    t -= dt;
    if (t > 0) return;
    t = 1;
    if (!g.duo?.on && g.w.phone.meet && g.now() >= g.w.phone.meet.until) { g.w.phone.meet = null; g.phone?.write('ryan', 'ما التقينا اليوم، وعادي. المكان ما يروح مكان.'); }
    g.needsNow();
    const c = calls(w().needs), now = g.now();
    if (c && g.who === 'anji' && settings.get().needs && !g.busy && now - spoke > 2.4) { spoke = now; hud.subtitle(g.names('anji'), YAWN[c.k][Math.floor(now) % 2], 3800); g.actors.anji.h.feel?.({ blink: 0.2 }); }
    if (g.together || g.moving || g.duo?.on) { where = null; return; }
    const p = keyed(g.plan()), m = g.mate(), a = g.actors[m];
    if (p.key === where) return stroll(p, m, a);
    const seen = a.space === g.space.name && g.dist(m, g.who) < 95, to = p.site && (p.at || p.gate) ? spotOf(p) : null, there = to && !g.indoors && g.dist(g.who, to) < 95;
    if (!seen && !there) return settle(p);
    // it is where she is: he turns up there on his own feet
    if (!seen && there) { if (g.busy) return; where = p.key; g.moving = m; g.safe(g.walksIn(m, ...to).finally(() => { g.moving = null; })); return; }
    // she can see him: he goes the way people go, and is only put there once he is out of sight
    if (seen && !leaving && !g.busy) { leaving = true; g.moving = m; g.safe(g.goes(m).then(() => { if (g.dist(m, g.who) > 60) settle(keyed(g.plan())); else a.space = 'away'; }).finally(() => { leaving = false; g.moving = null; })); }
  });
  /** Seen from near, he is doing what the plan says: running his round, walking the dog. He stops for whoever comes up to him. */
  const ROUND = { run: [[0, 0], [7, 2], [9, 7], [1, 8]], dogs: [[0, 0], [5, 3], [8, -1], [2, -4]] };
  let leg = 0;
  function stroll(p, m, a) {
    const l = ROUND[p.id], d = l && a.space === g.space.name && !a.car ? g.dist(m, g.who) : 99;
    if (d > 95) return;
    if (d < 3.4 || g.busy) { a.goal = null; return; }
    if (a.goal) return;
    leg = (leg + 1) % l.length;
    const [x, z] = local(SITES[p.site], p.at[0] + l[leg][0], p.at[1] + l[leg][1]);
    g.walk(m, x, z, { speed: p.id === 'run' ? 2.9 : 1.3, near: 0.6, timeout: 14, honest: true }).catch(() => {});
  }
  g.apartNow = () => { where = null; t = 0; if (g.freeOn && !g.together && !g.duo?.on) { const p = keyed(g.plan()); settle(p); } };

  /** «روح وحدك» / «امشوا سوة»: said, and then walked. */
  g.part = async () => { if (g.car && Math.abs(g.car.d.v) > 1) return hud.toast(g.her('وگّف السيارة أول.'), 'hint', 2200); const riding = g.actors[g.mate()]; if (riding.car && riding.seat !== 'driver') await g.leave(riding.id); g.together = false; w().apart = true; where = null; const m = g.mate(); g.actors[m].follow = null; if (g.actors[m].space !== g.space.name) return; g.moving = m; try { await g.goes(m); } finally { g.moving = null; } if (!g.together) settle(keyed(g.plan())); };
  g.joinUp = () => { g.together = true; w().apart = false; w().phone.meet = null; where = null; g.moving = null; g.join(); if (!g.indoors) g.withDog(g.mate()); g.save(); };

  // ── what there is to do about it ──
  /** She lies down: hours pass, perhaps a dream, and then it is later. */
  g.rest = (at = 'sofa') => g.safe((async () => {
    if (g.duo?.on) return hud.toast('الساعة مشتركة وانتوا سوة. النوم من ترجع لعالمك وحدك.', 'hint', 3600);
    if (g.moving) return hud.toast(`${g.names(g.moving)} بالطريق. ثواني ويوصل.`.replace('أنجي بالطريق. ثواني ويوصل', 'أنجي بالطريق. ثواني وتوصل'), '', 2600);
    if (g.me.car) await g.leave();
    const z = wakes(sky.state.hour), who = g.who, home = at === 'home', H = g.house, song = sound.playing;
    const free = g.hold(), era = g.era, gone = () => g.dead || !g.freeOn || era !== g.era; g.asleep = true;
    try {
      if (!home) { await sitAt(g, who, H.X - 4.05, H.Z + 3.72, Math.PI, { step: 0.7 }); g.actors[who].h.feel({ blink: 1 }); await g.sleep(1); } else { sound.play('house'); await g.sleep(0.5); }
      await g.fade(true, 700);
      sound.song('still');
      const d = who === 'anji' && z.night ? g.dreams.next() : null;
      if (d && (await quietly(() => g.choose(['ادخلي الحلم', 'نومة هادية'], { title: 'حلم يقترب…' }))) === 0) await g.dreams.play(d.id, { kept: true });
      if (gone()) return;
      await g.fade(true, 300);
      await quietly(() => g.card({ title: z.night ? 'نامت القرية' : 'غفوة', text: z.night ? 'والثلج يحچي وحده.' : 'ساعة ونص، وريحة الصوبة.', ms: 1900 }));
      if (gone()) return;
      g.pass(z.hours, { asleep: true });
      if (z.night) {
        if (w().day % 2) sky.setWeather(['after', 'cloudy', 'snow', 'clear'][w().day % 4], { now: true });
        if (g.indoors) { g.setSpace(null); g.house.close(); }
        const site = HOMES[who], s2 = SITES[site], own = who === 'anji' ? 'husky' : 'snooki', other = who === 'anji' ? 'snooki' : 'husky';
        g.together = false; w().apart = true; where = null;
        g.settle(s2.x, s2.z); g.put(who, s2.gate[0], s2.gate[1], s2.yaw); g.put(own, s2.gate[0] + 1.2, s2.gate[1] + 0.5, s2.yaw); g.dogFollow(own);
        if (who === 'anji' && !g.cars.hers.driver) { g.cars.hers.root.visible = true; g.park('hers', site, { shift: 4 }); }
        for (const id of [g.mate(), other]) { if (g.actors[id].car) g.leaveSeat(g.mate()); g.actors[id].follow = null; g.actors[id].space = 'away'; }
        g.apartNow();
      } else if (home) {
        // the words on the button say home: also for an hour and a half in the afternoon
        const s2 = SITES[HOMES[who]], own = who === 'anji' ? 'husky' : 'snooki', with2 = g.withMe();
        if (g.indoors) { g.setSpace(null); g.house.close(); }
        g.settle(s2.x, s2.z); g.put(who, s2.gate[0], s2.gate[1], s2.yaw); g.put(own, s2.gate[0] + 1.2, s2.gate[1] + 0.5, s2.yaw); g.dogFollow(own);
        if (with2) { g.put(g.mate(), s2.gate[0] - 1.2, s2.gate[1] + 0.4, s2.yaw); g.join(); }
      } else { g.actors[who].h.pose('stand', { time: 0.01 }); g.put(who, H.X - 3.4, H.Z + 2.6, Math.PI); }
      g.actors[who].h.feel({});
      g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
      sound.song(song ?? 'warm');
      g.refresh(); g.save();
      hud.toast(`${g.date().text}، ${g.clockText()}`, '', 3400);
    } finally { free(); g.asleep = false; hud.el.classList.remove('is-asleep'); if (!g.dead) hud.fade(false, 900); }
  })());
  /** A card or a question while the picture is black. */
  const quietly = async (f) => { hud.el.classList.add('is-asleep'); try { return await f(); } finally { hud.el.classList.remove('is-asleep'); } };

  /** A day's work, in the two choices that make it hers. */
  async function shift() {
    const i = await g.choose(['على مهلي: كل شي بوگته.', 'أركّز وأطلع بكير.', 'أساعد اللي يمي، وأتأخر شوية.'], { title: 'شلون تمشين يومچ؟' });
    const [hours, tired, line] = [[6.2, 0.16, 'يوم مرتب. ما بقى شي لباچر.'], [4.6, 0.26, 'ركزت لحد ما نسيت الچاي. بارد، بس شربته.'], [7.1, 0.22, 'گالتلي «ما چنت أعرف بلاچ». هاي تكفي لأسبوع.']][i];
    await g.black(async () => { await quietly(() => g.card({ kicker: g.date().week, title: 'دوام', text: line, ms: 2600 })); g.pass(hours); const n = w().needs; w().needs = { ...n, energy: Math.max(0.12, n.energy - tired) }; });
    w().picks.shift = w().day; w().picks.shiftHow = i;
    const j = await g.choose(['أطلع أمشي شوية.', 'أشوف التلفون.'], { title: 'خلص الدوام.' });
    if (j === 1) g.phone.open();
    g.save(); g.freeGoal();
  }
  g.installLiving = (T, run) => {
    const at = (s, x, z) => local(SITES[s], x, z), anji = () => g.who === 'anji', H = g.house;
    T({ id: 'sleep-anji', at: SITES.anjiHome.gate, r: 2.2, when: () => anji() && !g.duo?.on, label: () => (wakes(sky.state.hour).night ? 'ادخلي ونامي' : 'ادخلي وارتاحي'), act: () => g.rest('home') });
    T({ id: 'sleep-ryan', at: SITES.ryanHome.gate, r: 2.2, when: () => g.who === 'ryan' && !g.duo?.on, label: () => (wakes(sky.state.hour).night ? 'ادخل ونام' : 'ادخل وارتاح'), act: () => g.rest('home') });
    T({ id: 'nap', space: 'home', at: [H.X - 4.05, H.Z + 2.95], r: 0.7, when: () => !g.duo?.on, label: () => (wakes(sky.state.hour).night ? 'نام هنا الليلة' : 'غفوة عالقنفة'), act: () => g.rest('sofa') });
    T({ id: 'shift', at: SITES.work.gate, r: 2.6, when: () => anji() && !g.duo?.on && !g.date().off && w().picks.shift !== w().day && sky.state.hour > 6.5 && sky.state.hour < 13, label: 'ادخلي للدوام', act: () => run(shift()) });
    T({ id: 'bread', at: at('market', -3.6, -4.7), r: 1.8, when: () => sky.state.hour > 6 && sky.state.hour < 20.5, label: 'اشتري صمون حار وجبن', act: () => run((async () => { g.eat(0.5, 'صمون حار وجبن'); g.pass(0.2); if (g.withMe()) await g.say([{ s: g.mate(), m: 'smile', t: g.who === 'anji' ? 'عطيني لگمة. لگمة وحدة.' : 'اللي بالنص إلي.' }, { s: g.who, m: 'tease', t: g.who === 'anji' ? 'هاي مو لگمة، هاي نص الصمونة!' : 'كلهن إلچ. بس خليلي ريحته.' }]); })()) });
    if (w().phone.order) T({ id: 'order', at: at('garden', 0.9, 20.2), r: 2, when: () => w().phone.order && g.now() >= w().phone.order, label: 'أكل واصل من سركيس', act: () => { w().phone.order = 0; g.drop('order'); g.eat(0.7, 'خبز وشوربة حارة'); } });
    // the other one, met on their own time
    T({ id: 'mate-f', at: () => (g.actors[g.mate()].space === 'world' ? g.pos(g.mate()) : null), r: 2.6, when: () => !g.together && !g.moving && !g.duo?.on && !g.actors[g.mate()].car, label: () => `سلّم على ${g.names(g.mate())}`, act: () => run(found(g)) });
  };
  g.orderFood = () => { w().phone.order = g.now() + 0.45; g.refresh(); g.save(); };
  g.each(() => { const o = w().phone.order; if (g.freeOn && !g.duo?.on && o && g.now() >= o && !g.orderSaid) { g.orderSaid = true; g.note('food', 'سركيس خلّى الأكل يم باب الحديقة.'); } if (!o) g.orderSaid = false; });
  g.dayAfter = () => { w().day = dayAfter(w().day, w().done); };
}
