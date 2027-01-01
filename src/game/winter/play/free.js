/** The world when no story is telling it: the clock runs, both of them are about, and every place has something to do. */
import { callMate } from './meeting.js';
import { neighbour, NEXT_DOOR } from './neighbour.js';
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { sitAt, standUp } from '../story/kit.js';
import { CAIRNS, spot as roadside } from '../story/c0-dawn.js';
import { way } from '../story/kit.js';
import { TRIALS, coffee, fetch, training, trial } from './games.js';
import { RECIPES, cook } from './kitchen.js';
import { addHunt } from './hunt.js';
import { TRIPS, trip } from './trips.js';
import { ROAD, SEATS, talkFor } from './talks.js';
import { num } from '../ui/hud.js';
import { h, esc } from '../../ui/dom.js';
import { openSheet } from '../ui/papers.js';
import { HOME_COLOURS, SLOTS } from '../world/home.js';
import { PAPERS } from '../world/props.js';
import { nyeOpen } from './mail.js';

/** Christmas baubles that rolled away: [site, x, z] in the site's frame. */
export const ORNAMENTS = [['garden', -19.4, 17.8], ['garden', 19.3, -17.4], ['ryanHome', -5.4, 8.6], ['anjiHome', -5.4, 4.2], ['church', -10.6, -13], ['church', 11.4, 6.6], ['market', 15.6, 9.2], ['market', -15.4, -5.6], ['school', -12.4, 6.6], ['clinic', 8.2, 8.6], ['fuel', 9.6, -7.4], ['club', 8.4, 8], ['lookout', -8.2, -3.2], ['hormizd', -9, 17], ['work', 8.6, 8.2], ['telskofChurch', 10.8, 9.6], ['meeting', -11.6, -10.6], ['sharafiyaChurch', 6.6, 6.4]];
const BAUBLE = ['#d8a73a', '#b3262d', '#2d57c4', '#cdd6e0', '#4f8a5a'];
/** The small things to do before the feast. Any three open the last night of the year. */
export const SEASON = [
  { id: 'tree', title: 'شجرة بالبيت', ok: (w) => Boolean(w.home.tree) }, { id: 'deco', title: 'زيّنوا أربع زوايا', ok: (w) => Object.keys(SLOTS).filter((k) => w.home[k]).length >= 4 },
  { id: 'cook', title: 'اطبخوا شي سوة', ok: (w) => Object.keys(w.meals).length > 0 }, { id: 'gifts', title: 'هدية لكل واحد', ok: (w) => ['ryan', 'anji', 'snooki', 'husky'].every((k) => w.gifts[k]) },
  { id: 'photo', title: 'صورة للذكرى', ok: (w) => w.shots.length > 0 }, { id: 'market', title: 'سلّموا على العم حنّا', ok: (w) => w.seen.includes('hanna-feast') },
];
export const ready = (w) => SEASON.filter((s) => s.ok(w)).length;
export const GIFTS = {
  ryan: { scarf: 'لفّاف أزرق', keyring: 'مدالية لزفيرو', thermos: 'ترمز للفجر' }, anji: { paints: 'علبة ألوان', gloves: 'كفوف صوف', book: 'دفتر فارغ' },
  snooki: { blanket: 'بطانية', bone: 'عظمة چبيرة', bell: 'جرس صغير' }, husky: { ball: 'كرة جديدة', rope: 'حبل للشد', duck: 'بطة تصيح' },
};

export function addFree(g) {
  const { hud, sound, sky, cam, settings } = g;
  let offs = [], props = [], weatherT = 200, talkT = 60;
  g.freeOn = false; g.together = true;
  const hunt = (g.hunt = addHunt(g)); g.readyCount = () => ready(g.w);
  const T = (t) => { const off = g.thing(t); offs.push(off); return off; };
  const run = (p) => g.safe(Promise.resolve(p));
  const mate = () => (g.who === 'ryan' ? 'anji' : 'ryan');
  g.mate = mate;
  g.join = () => join();
  /** The dogs that are with the player: both, or only the own one while they are apart. */
  const pack = () => (g.together ? ['snooki', 'husky'] : [g.who === 'anji' ? 'husky' : 'snooki']);
  const heel = () => pack().forEach((d) => g.dogFollow(d));
  const join = () => { const m = g.actors[mate()]; if (g.together && !m.car) { m.space = g.space.name; if (m.h.state.pose === 'sit') m.h.pose('stand', { time: 0.4 }); m.follow = { of: g.who, side: 0.95, back: 0.55, gap: 1.9 }; } else if (!m.car) m.follow = null; };
  /** Apart and together are walked, not switched: one leaves by the road, or is rung and comes. */
  g.toggleTogether = () => { if (g.duo?.on) return; const m = mate(); if (g.moving) return hud.toast(`${g.names(m)} بالطريق.`, '', 2000); if (g.together) return run(g.part()); const a = g.actors[m]; if (a.space === g.space.name && g.dist(m, g.who) < 30) return g.joinUp(); run(callMate(g, 'here')); };
  /** Both dogs hop in when both people go. */
  g.dogsOf = (id) => ['snooki', 'husky'].filter((d) => { const o = d === 'snooki' ? 'ryan' : 'anji', a = g.actors[d]; return a && a.space === g.space.name && a.follow && (o === id || (g.freeOn && g.together)); });
  g.switchTo = (id) => {
    if (g.who === id || g.busy || g.duo?.on || (g.self && g.self !== id)) return; // a device plays its own person
    if (g.moving) return hud.toast(`${g.names(g.moving)} بالطريق.`, '', 2000);
    const old = g.me, now = g.actors[id];
    if (old.car && now.car === old.car) return hud.toast('انزلوا من السيارة أول.', 'hint', 2000);
    if (old.car) return hud.toast(g.her('انزل من السيارة أول.'), 'hint', 2000);
    if (g.together) { if (now.space !== g.space.name) g.put(id, old.x + 1, old.z, old.yaw); g.setWho(id); join(); cam.recentre(now.yaw); g.needsNow(); g.phone.badge(); return; }
    // apart: the picture goes to where the other one is
    run(g.black(async () => { if (now.space !== 'world') { const s = SITES[id === 'anji' ? 'anjiHome' : 'ryanHome']; if (g.indoors) (g.setSpace(null), g.house.close()); g.put(id, s.gate[0], s.gate[1], s.yaw); } else if (g.indoors) (g.setSpace(null), g.house.close()); g.settle(now.x, now.z); g.setWho(id); g.dogFollow(id === 'anji' ? 'husky' : 'snooki'); g.withDog(id); cam.recentre(now.yaw); g.apartNow(); g.needsNow(); g.phone.badge(); }));
  };

  function removeAll() { offs.forEach((f) => f()); offs = []; props.forEach((p) => p.remove()); props = []; hunt.remove(); g.quests.remove(); g.present?.clear(); }
  g.refresh = () => { if (g.freeOn) { removeAll(); install(); } };
  g.leaveFree = () => { if (!g.freeOn) return; g.freeOn = false; hud.el.classList.remove('is-open'); g.fight?.trainer.clear(); g.needsNow(); g.phone?.close(); g.moving = null; g.photo?.(false); g.fetchStop = true; removeAll(); hud.setGoal(null); hud.meter(null); };
  /** Hands the world to the player. from: 'menu' puts everyone where they were; otherwise they stay about where a scene left them. */
  g.free = async ({ from = 'menu' } = {}) => {
    if (from === 'activity' && g.self && g.who !== g.self) from = 'menu'; // the device changed hands during it: the village opens for whoever it is now
    g.reset(); g.halt();
    g.keepsake = true; g.w.free = true; g.w.scene = null;
    if (from !== 'activity') {
      const last = g.story.by(g.w.done.at(-1))?.chapter;
      g.together = from !== 'menu' || !g.w.apart; g.w.apart = !g.together; g.dayAfter();
      await g.black(async () => {
        await g.takeOut();
        const who = g.self ?? (from === 'menu' ? g.w.who : from === 'story' && last === 'c6' ? 'anji' : 'ryan'), keepAt = from === 'menu' && (g.w.at[who] ?? (g.self ? g.w.at[g.w.who] : null)); // on somebody's own device it is always them, wherever the last one played stood
        g.home();
        if (from !== 'menu') { g.time2(from === 'story' ? 15.2 : g.sky.state.hour, g.w.done.includes('here') ? 'after' : 'cloudy'); }
        g.setWho(who);
        if (keepAt) { g.put(who, ...keepAt); const m = who === 'ryan' ? 'anji' : 'ryan'; g.put(m, keepAt[0] + 1.2, keepAt[1] + 0.8, keepAt[2]); for (const [i, d] of ['snooki', 'husky'].entries()) g.put(d, keepAt[0] - 1 - i, keepAt[1] + 0.9, keepAt[2]); }
        g.dogFollow('snooki'); g.dogFollow('husky');
        g.settle(g.me.x, g.me.z); cam.mode('walk', { time: 0 }); cam.recentre(g.me.yaw);
      });
      if (g.dead) return;
    }
    // an activity may have sent somebody away: everybody comes back to where the player is
    const me = g.me, cs = Math.cos(me.yaw), sn = Math.sin(me.yaw);
    for (const [id, side, back] of [[mate(), 1.1, 0.6], ['snooki', -1.2, 0.8], ['husky', -1.9, 1.4]]) {
      const a = g.actors[id];
      if (!g.together && (id === mate() || id === (g.who === 'anji' ? 'snooki' : 'husky'))) continue;
      if (a.space === g.space.name && (a.car || g.dist(id, g.who) < 60)) continue;
      g.put(id, me.x + side * cs - back * sn, me.z - side * sn - back * cs, me.yaw);
    }
    // the car it was done in stays by; otherwise the chosen one is out again
    if (from === 'activity') await g.takeOut(g.dist(g.who, [g.cars.zefiro.d.x, g.cars.zefiro.d.z]) < 60 && g.last === 'zefiro' ? 'zefiro' : g.w.ride);
    if (from === 'activity') heel();
    g.freeOn = true; g.fetchStop = false; hud.el.classList.add('is-open');
    hud.visible(true); hud.fade(false, 500); hud.bars(false);
    if (g.me.car === null) controls0();
    await g.load('hanna', { from: 'jojo', bare: true, dye: '#7f9bb0' });
    if (g.dead || !g.freeOn) return;
    g.put('hanna', ...local(SITES.market, -6.6, -4.4), SITES.market.yaw);
    await g.load('jojo');
    if (g.dead || !g.freeOn) return;
    g.putAt('jojo', 'garden', ...NEXT_DOOR);
    install(); join(); g.redress(); g.cells.decorate(true);
    if (!g.together && from !== 'activity') g.apartNow();
    g.phoneWake(); g.needsNow();
    sound.song(sky.night > 0.6 ? 'still' : 'warm');
    g.save();
  };
  const controls0 = () => { g.controls.driving = false; hud.drive(false); };
  /** An activity: the world waits, it plays, and the world goes on from where it ended. */
  g.play = async (fn, name) => {
    g.leaveFree(); hud.visible(true);
    try { await g.run(fn, name); } catch (e) { console.error('[winter]', name, e); hud.toast('صار خلل صغير بالنشاط.', 'hint'); }
    if (g.dead || g.freeOn || g.inMenu) return;
    if (g.indoors) g.goOut({});
    await g.free({ from: 'activity' });
  };

  // ── the clock and the sky ──
  g.each((dt) => {
    if (g.duo?.on) return; // two of them: one clock, and it is not this device's (duo/world.js)
    if (!g.freeOn || g.paused || g.photoing) return;
    if (!g.clockHeld && !g.asleep) g.pass(dt / 95, { resting: g.resting });
    weatherT -= dt;
    if (weatherT <= 0) { weatherT = 260 + Math.random() * 200; const l = ['clear', 'cloudy', 'snow', 'after', 'snow', 'cloudy', 'rain', 'heavy']; sky.setWeather(l[Math.floor(Math.random() * l.length)]); }
    // something said on the way
    if (g.car && g.actors[mate()].car === g.car && Math.abs(g.car.d.v) > 6 && !g.busy) { talkT -= dt; if (talkT <= 0) { talkT = 85 + Math.random() * 60; run(g.tell(ROAD[Math.floor(Math.random() * ROAD.length)])); } }
  });

  // ── what there is to do ──
  function install() {
    const G = SITES.garden, w = g.w, at = (site, x, z) => local(SITES[site], x, z);
    T({ id: 'door-in', at: at('garden', 0, -8.9), r: 1.7, label: 'ادخل البيت', act: () => run(goInside()) });
    T({ id: 'garage-in', at: at('garden', 13, -8.4), r: 2, label: 'ادخل الكراج', act: () => g.garage.enter() });
    T({ id: 'garage-car', car: true, at: at('garden', 13, 4), r: 7, when: () => Boolean(g.car) && g.car.id !== 'hers' && Math.abs(g.car.d.v) < 1.2, label: 'دخّلها للكراج', act: () => g.garage.enter() });
    T({ id: 'fetch', at: at('garden', 3.6, 11.4), r: 1.9, label: 'العب بالكرة', act: () => run(g.play(fetch, 'fetch')) });
    for (const [d, x, z] of [['snooki', -8.6, -5.4], ['husky', -8.6, -8.6]]) T({ id: `train-${d}`, at: at('garden', x, z), r: 1.3, label: `درّب ${g.names(d)}`, act: () => run(g.play(() => training(g, d), 'training')) });
    props.push(g.build((b, f) => { b.box(f, 0, 0, 0.44, 0.34, 0, 0.26, [0.32, 0.2, 0.1], 4); for (const [x, c] of [[-0.1, [0.6, 0.08, 0.14]], [0.08, [0.07, 0.2, 0.75]]]) b.ball(f.x + x, f.y + 0.27, f.z, 0.07, 0.07, 0.07, c, 32, { seg: 7, lump: 0 }); }, { x: at('garden', 3.6, 11.4)[0], z: at('garden', 3.6, 11.4)[1], yaw: G.yaw }));
    // seats, and what is said on them
    for (const [id, [site, bx, bz, by, name]] of Object.entries(SEATS)) { const s = SITES[site], c = Math.cos(by), n = Math.sin(by), p = local(s, bx + n * 0.75, bz + c * 0.75); T({ id: `seat-${id}`, at: p, r: 1.35, label: 'اگعد', act: () => run(sit(id, site, bx, bz, by, name)) }); }
    if (!g.fight.trainer.at) g.fight.trainer.set();
    // the market
    T({ id: 'hanna-f', at: () => g.pos('hanna'), r: 2.5, label: 'احچي ويا العم حنّا', act: () => run(hanna()) });
    T({ id: 'jojo-f', at: () => g.pos('jojo'), r: 2.5, when: () => g.sky.night < 0.75, label: 'سلّم على العم جوجو', act: () => run(neighbour(g)) });
    // January: somebody at the gate, or the chapter where it was left
    const nx = g.story.next();
    if (nx?.chapter === 'c6') T({ id: 'c6', at: at('garden', 0, 18.6), r: 1.9, label: nx.id === 'boxes' ? 'أحد يدگ الباب' : `كمّلوا: ${nx.title}`, act: () => run(g.story.from(nx.id)) });
    T({ id: 'board', at: at('market', 8.6, 6.4), r: 2, label: 'لوحة السواقة', act: () => run(board()) });
    props.push(g.build((b, f) => { for (const x of [-0.55, 0.55]) b.box(f, x, 0, 0.08, 0.08, 0, 1.75, [0.2, 0.13, 0.08], 4); b.box(f, 0, 0, 1.3, 0.05, 0.85, 1.75, [0.3, 0.2, 0.12], 4); for (const [x, y, c] of [[-0.33, 1.4, [0.8, 0.75, 0.6]], [0.1, 1.45, [0.7, 0.55, 0.3]], [0.38, 1.12, [0.55, 0.65, 0.75]]]) b.box(f, x, 0.035, 0.3, 0.01, y - 0.14, y + 0.14, c, 32); }, { x: at('market', 8.6, 5.7)[0], z: at('market', 8.6, 5.7)[1], yaw: SITES.market.yaw, solid: { w: 1.3, d: 0.15, h: 1.7 } }));
    // viewpoints
    T({ id: 'view', at: [SITES.lookout.x, SITES.lookout.z + 8.2], r: 2.6, label: 'باوع على القرية', act: () => run(view()) });
    T({ id: 'view2', at: at('hormizd', 0, 19), r: 3, label: 'باوع من الدير', act: () => run(view('hormizd')) });
    // the last night of the year begins where it happens. What says so at the garden's gate is a message, once for each of them (play/mail.js)
    T({ id: 'nye', at: at('lookout', 3.4, 5.4), r: 1.9, when: () => nyeOpen(g.w, ready(g.w)), label: 'ابدوا آخر ليلة بالسنة', act: () => g.mail.go({ go: 'story:newyear' }) });
    // what he left by the road, for whoever looks
    if (w.done.includes('dawn')) { const p = way('lookout', 'garden'); for (const [i, [d, n]] of CAIRNS.entries()) { const [x, z] = roadside(p, d); props.push(g.prop('cairn', { x, z, n })); T({ id: `cairn${i}`, at: [x, z], r: 1.6, label: 'كومة حجار', act: () => run(g.say(g.who === 'anji' ? [{ s: 'anji', m: 'think', t: w.done.includes('newyear') ? ['حجارتين. هنا وگف أول مرة.', 'ثلاثة. رجع باچر، ووصل أبعد.', 'خمسة. وصل.'][i] : ['حجارة فوگ حجارة. الثلج ما يسوي هيچي وحده.', 'هنا هم؟ أحد يحسب شي.', 'هاي أكبر وحدة.'][i] }] : [{ s: 'ryan', m: 'soft', t: ['لهنا چانت أول مرة.', 'هنا بديت أصدگ.', 'ومن هنا يبين الضو.'][i] }])) }); } }
    // baubles
    for (const [i, [site, x, z]] of ORNAMENTS.entries()) { const id = `orn${i}`; if (w.items.includes(id)) continue; const [px, pz] = at(site, x, z), p = g.prop('ornament', { x: px, z: pz, c: BAUBLE[i % 5] }); props.push(p); T({ id, at: [px, pz], r: 1.8, label: 'زينة ضايعة!', act: () => { w.items.push(id); g.drop(id); p.remove(); sound.play('pick'); const n = w.items.filter((k) => k.startsWith('orn')).length; hud.toast(`زينة العيد: ${num(n)} من ${num(ORNAMENTS.length)}`, 'good'); g.save(); } }); }
    hunt.install(T); g.quests.install(); g.present?.install(T); g.drift?.install(T); g.trail?.install(T, (p) => { props.push(p); return p; });
    g.installLiving(T, run);
    installHome();
    showGoal();
  }
  function showGoal() {
    const w = g.w, ours = g.duo?.on && g.duo.goal();
    if (ours) return hud.setGoal(ours);
    if (g.way) return hud.setGoal({ text: g.way.name, at: g.way.at, hint: 'علامة حطيتها بالخريطة. اوصل يمها وتنشال.' });
    const q = g.quests.goal(); if (q) return hud.setGoal(q);
    if (g.story.next()?.chapter === 'c6') return hud.setGoal({ text: g.story.next().id === 'boxes' ? 'أحد يدگ باب الحديقة' : `كمّلوا: ${g.story.next().title}`, at: 'garden', hint: 'من باب الحديقة. ماكو استعجال: ينتظركم.' });
    if (w.done.includes('here') && !w.done.includes('newyear')) { const n = ready(w), miss = SEASON.find((s) => !s.ok(w)); hud.setGoal(n >= 3 ? (g.mail.has('nye')?.new === undefined && g.mail.has('nye') ? null /* told, and put away */ : { text: 'المطل ينتظر آخر ليلة بالسنة', at: 'garden', hint: 'الخبر بتلفونكم، ويم باب الحديقة. وتگدرون تكمّلون التحضير براحتكم.' }) : { text: `تحضيرات العيد: ${num(n)} من ٣`, at: null, hint: [`بعد: ${miss?.title}.`, 'الزينة والطبخ والهدايا جوّه البيت. الصور بزر P أو من القائمة.'] }); } else hud.setGoal(null);
  }
  g.freeGoal = showGoal;
  // the neighbour goes in when it is dark
  g.each(() => { const j = g.freeOn && g.actors.jojo; if (j) j.space = g.sky.night < 0.75 ? 'world' : 'away'; });
  g.each(() => { if (g.freeOn && g.way && g.dist(g.who, g.way.at) < 16) { g.way = null; hud.toast('وصلت.', 'good', 1500); showGoal(); } });

  // ── sitting, looking ──
  async function sit(id, site, bx, bz, by) {
    const s = SITES[site], c = Math.cos(by), n = Math.sin(by), P = (k) => { const [x, z] = local(s, bx + k * 0.4 * c + 0.03 * n, bz - k * 0.4 * n + 0.03 * c); return [x, z, s.yaw + by]; };
    const m = mate(), near = g.together && !g.actors[m].car && g.dist(m, g.who) < 14;
    const free = g.hold();
    try { await Promise.all([sitAt(g, g.who, ...P(1)), near ? sitAt(g, m, ...P(-1)) : null]); } finally { free(); }
    if (near) { const t = talkFor(g, id); if (t) { await g.sleep(0.8); await g.say(t.lines); if (!g.w.seen.includes(t.id)) { g.w.seen.push(t.id); hud.toast(`انكتبت بالدفتر: ${t.title}`, 'good'); g.save(); } } }
    g.resting = true;
    try { await g.use({ id: 'stand', at: () => g.pos(g.who), r: 9, lean: 5, label: 'گوم' }); } finally { g.resting = false; }
    const free2 = g.hold();
    try { await Promise.all([standUp(g, g.who), near ? standUp(g, m) : null]); } finally { free2(); }
    join();
  }
  async function view(site = 'lookout') {
    await g.direct(async () => { const m = g.me, y = m.y; if (site === 'lookout') g.shot({ from: [m.x + 2, y + 1.9, m.z - 3], to: [m.x + 1, y + 2.4, m.z + 1.4], look: [m.x - 30, y - 6, m.z + 90], time: 9, fov: 46 }, { ease: 1.6 }); else g.shot({ site, from: [5, 2.4, 24], to: [0, 3.2, 30], look: [-20, -18, 100], time: 9, fov: 46 }, { ease: 1.6 }); await g.sleep(8.5); });
    if (!g.w.seen.includes(`view-${site}`)) { g.w.seen.push(`view-${site}`); hud.toast('إطلالة جديدة بالدفتر', 'good'); }
  }
  async function hanna() {
    await g.facing('hanna', g.who);
    const w = g.w, fin = w.hunt.done && !w.seen.includes('hanna-hunt');
    if (fin) { w.seen.push('hanna-hunt'); await g.say([{ s: g.who, m: 'smile', t: 'عمو، «ح» بنهاية الورقة… هذا إنت؟' }, { s: 'hanna', m: 'laugh', t: 'أني؟ لا! أكو هواي ناس تبدي بحرف الحاء.' }, { s: 'hanna', m: 'smile', t: 'بس لو چنت أني… چان فرحت إن العلبة رجعت تدگ.' }]); } else if (w.done.includes('here') && !w.seen.includes('hanna-feast')) { w.seen.push('hanna-feast'); await g.say([{ s: 'hanna', m: 'smile', t: 'سمعت الفانوس انولع!' }, { s: g.who, m: 'smile', t: 'انولع، عمو.' }, { s: 'hanna', m: 'soft', t: 'زين. الجنگال سبعطعش بقى فارغ، وهاي أول مرة أفرح بجنگال فارغ.', g: 'open' }]); g.save(); showGoal(); } else await g.say([{ s: 'hanna', m: 'smile', t: ['البرد يبيع الشاي أحسن مني.', 'أكو ناس تجي تشتري، وأكو ناس تجي تسولف. الثانية أحسن.', 'لوحة السواقة هناك. بس على كيفكم، السوگ بيه ناس.'][Math.floor(g.time) % 3] }]);
    const i = await g.choose(['حچايات الطريق', hunt.done ? 'سلامات' : 'أكو شي غريب بالقرية؟', 'مع السلامة']);
    if (i === 0) return trips();
    if (i === 1 && !hunt.done) { const s = hunt.step; await g.say([{ s: 'hanna', m: 'think', t: `أحد يوزع أوراق. آخر وحدة سمعت بيها: «${s.goal}».` }]); }
  }
  const list = (title, items) => new Promise((ok) => { const s = openSheet(g, `<div class="w-page"><div class="w-head"><h2>${title}</h2><button type="button" class="w-b" data-x>رجوع</button></div><div class="w-grid">${items.map((i) => `<button type="button" class="w-it" data-v="${i.id}"><h3>${esc(i.title)}</h3><p>${esc(i.text)}</p>${i.note ? `<small>${esc(i.note)}</small>` : ''}</button>`).join('')}</div></div>`, { title, onClose: ok }); s.el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) s.close(b.dataset.v); if (e.target.closest('[data-x]')) s.close(); }); g.onHalt(() => s.close()); });
  g.list = list;
  async function trips() { const v = await list('حچايات الطريق', TRIPS.filter((t) => t.with || t.who === g.who).map((t) => ({ ...t, note: g.w.trips[t.id] ? `صارت ${num(g.w.trips[t.id])} مرة` : '' }))); if (v) await g.play(() => trip(g, v), 'trip'); }
  async function board() {
    const w = g.w, M = ['', 'برونز', 'فضة', 'ذهب'];
    const v = await list('لوحة السواقة', [...TRIALS.map((t) => ({ id: t.id, title: t.title, text: t.text, note: w.best[`medal-${t.id}`] ? `أحسن نتيجة: ${M[w.best[`medal-${t.id}`]]}` : '' })), { id: 'coffee', title: 'قهوة بلا ما تنچب', text: 'توصيلة من السوگ لبيت الحديقة. النعومة أهم من السرعة.', note: w.best.coffee ? `أحسن توصيلة: ${num(w.best.coffee)}٪` : '' }]);
    if (v) await g.play(() => (v === 'coffee' ? coffee(g) : trial(g, v)), v);
  }
  g.playTrip = (id) => g.play(() => trip(g, id), 'trip'); g.playTrial = (id) => g.play(() => (id === 'coffee' ? coffee(g) : trial(g, id)), id);
  g.startTrips = () => run(trips()); g.startBoard = () => run(board());

  // ── inside ──
  async function goInside() {
    sound.play('house');
    const cast = { [g.who]: [0, 3.9, Math.PI] };
    if (g.together) cast[mate()] = [0.7, 4.3, Math.PI];
    await g.black(async () => { for (const d of pack()) cast[d] = d === 'snooki' ? [-0.9, 3.9, Math.PI] : [-1.6, 3.5, Math.PI]; g.goIn(cast); heel(); join(); cam.mode('walk', { time: 0 }); cam.recentre(Math.PI); cam.state.dist = 2.4; cam.state.pitch = 0.08; });
    sound.song('warm');
  }
  async function goOutside() {
    sound.play('house');
    await g.black(async () => { const cast = { [g.who]: [0, -6.8, 0] }; for (const d of pack()) cast[d] = d === 'snooki' ? [1.4, -6.4, 0] : [-1.4, -6.2, 0]; if (g.together) cast[mate()] = [0.9, -7, 0]; g.goOut(cast); heel(); join(); g.redress(); cam.mode('walk', { time: 0 }); cam.recentre(g.me.yaw); });
  }
  g.goOutside = goOutside;
  function installHome() {
    const H = g.house, P = (x, z) => [H.X + x, H.Z + z], I = (t) => T({ space: 'home', r: 1.15, ...t });
    I({ id: 'h-out', at: P(0, 4.3), r: 1, label: 'اطلع للحديقة', act: () => run(goOutside()) });
    I({ id: 'h-tree', at: P(-5, 0.55), r: 1.2, label: 'زيّن البيت', act: () => run(decorate()) });
    I({ id: 'h-stove', at: P(5.6, 1.7), label: 'اطبخ', act: () => run(kitchen()) });
    I({ id: 'h-gifts', at: P(-3.6, 1.2), r: 1, label: () => (Object.keys(GIFTS).every((k) => g.w.gifts[k]) && !g.w.gifts.opened ? 'افتحوا الهدايا' : 'لف هدية'), act: () => run(gifts()) });
    I({ id: 'h-music', at: P(-5.2, -3.3), label: 'دگ موسيقى', act: () => run(music()) });
    I({ id: 'h-wall', at: P(-3.6, -4.1), r: 1.1, label: 'صور الحايط', act: () => g.menu?.journal('photos') });
    I({ id: 'h-frame', at: P(-5.4, 2), r: 0.95, label: 'إطار فوگ الموقد', act: () => run(frame()) });
    I({ id: 'h-beds', at: P(2.5, -3.4), r: 1.3, label: 'رتّب فراش الكلاب', act: () => run(beds()) });
    I({ id: 'h-sofa', at: P(-3.1, 3.05), r: 0.85, label: 'اگعد', act: () => run(sofa()) });
  }
  async function sofa() {
    const H = g.house, m = mate(), two = g.together && g.actors[m].space === 'home';
    const free = g.hold();
    try { await Promise.all([sitAt(g, g.who, H.X - 3.15, H.Z + 3.72, Math.PI, { step: 0.7 }), two ? sitAt(g, m, H.X - 4.05, H.Z + 3.72, Math.PI, { step: 0.7 }) : null]); } finally { free(); }
    for (const d of ['snooki', 'husky']) if (g.actors[d].space === 'home') { g.walk(d, H.X - 3.6 + (d === 'husky' ? 0.7 : -0.5), H.Z + 2.75, { near: 0.3, timeout: 6 }).then(() => g.dogStay(d, 'lie'), () => {}); g.actors[d].follow = null; }
    g.resting = true;
    try { await g.use({ id: 'stand', space: 'home', at: () => g.pos(g.who), r: 9, lean: 5, label: 'گوم' }); } finally { g.resting = false; }
    const free2 = g.hold();
    try { await Promise.all([standUp(g, g.who), two ? standUp(g, m) : null]); } finally { free2(); }
    heel(); join();
  }
  function decorate() {
    return new Promise((ok) => {
      const w = g.w, body = () => `<div class="w-page"><div class="w-head"><h2>زيّن البيت</h2><button type="button" class="w-b is-main" data-x>خلصت</button></div>${Object.entries(SLOTS).map(([k, s]) => `<h3 class="w-h">${s.name}</h3><div class="w-row">${[['', 'بلا'], ...Object.entries(s.options)].map(([v, t]) => `<button type="button" class="w-b ${(w.home[k] || '') === v ? 'is-on' : ''}" data-k="${k}" data-v="${v}" aria-pressed="${(w.home[k] || '') === v}">${t}</button>`).join('')}</div>`).join('')}</div>`;
      const s = openSheet(g, body(), { title: 'زيّن البيت', onClose: () => { g.redress(); g.save(); showGoal(); ok(); } });
      s.el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) return s.close(); const b = e.target.closest('[data-k]'); if (!b) return; w.home[b.dataset.k] = b.dataset.v; sound.play('click'); g.house.redress(); const y = s.el.scrollTop, k = b.dataset.k, v = b.dataset.v; s.el.innerHTML = body(); s.el.scrollTop = y; s.el.querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); });
      g.onHalt(() => s.close());
    });
  }
  async function kitchen() {
    const r = await cook(g);
    if (!r) return;
    const H = g.house, m = mate(), two = g.together && g.actors[m].space === 'home';
    const cup = g.build((b, f) => { for (const k of [-0.32, 0.32]) { b.tube(f.x + k, f.y, f.y + 0.012, f.z, 0.1, 0.11, 14, [0.8, 0.77, 0.7], 6, { cap: true }); b.tube(f.x + k, f.y + 0.012, f.y + 0.075, f.z, 0.034, 0.045, 12, r.recipe.id === 'soup' ? [0.7, 0.4, 0.08] : [0.75, 0.72, 0.66], 6, { cap: true }); } }, { x: H.X - 0.5, z: H.Z + 0.4, y: 0.772, yaw: Math.PI / 2, space: 'home' });
    try {
      await g.black(async () => { await sitAt(g, g.who, H.X - 0.5, H.Z + 1.14, Math.PI, { walk: false }); if (two) await sitAt(g, m, H.X - 0.5, H.Z - 0.34, 0, { walk: false }); g.shot({ from: [H.X + 1.1, 1.45, H.Z + 0.9], to: [H.X + 0.95, 1.4, H.Z + 0.4], look: [H.X - 0.5, 0.98, H.Z + 0.4], time: 8, fov: 50 }); });
      await g.direct(async () => { g.shot({ from: [H.X + 1.1, 1.45, H.Z + 0.9], to: [H.X + 0.95, 1.4, H.Z + 0.4], look: [H.X - 0.5, 0.98, H.Z + 0.4], time: 8, fov: 50 }); await g.sleep(1); await g.say(two ? [{ s: m, m: r.stars > 1 ? 'smile' : 'tease', t: r.stars === 3 ? 'هاي مو أول مرة تسويها.' : r.stars === 2 ? 'طيبة. لا تغيّر شي.' : 'طعمها… شجاع.' }, { s: g.who, m: 'smile', t: r.recipe.line }] : [{ s: g.who, m: 'smile', t: r.recipe.line }], { keep: true }); });
      await g.black(async () => { g.put(g.who, H.X + 0.6, H.Z + 1.7, Math.PI); if (two) g.put(m, H.X + 0.7, H.Z - 0.3, 0); join(); g.handBack(); cam.mode('walk', { time: 0 }); });
      g.eat(0.65); hud.toast(`${r.recipe.name}: ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}`, 'good'); g.save(); showGoal();
    } finally { cup.remove(); }
  }
  async function gifts() {
    const w = g.w, all = Object.keys(GIFTS);
    if (all.every((k) => w.gifts[k]) && !w.gifts.opened) {
      const n = (k) => GIFTS[k][w.gifts[k].split('|')[0]];
      await g.say([{ s: 'anji', m: 'smile', t: 'هذا اسمي؟ بخطك هذا؟' }, { s: 'anji', m: 'laugh', t: `${n('anji')}!` }, { s: 'ryan', m: 'smile', t: `وهاي إلي… ${n('ryan')}. شلون عرفتي؟` }, { s: 'anji', m: 'tease', t: 'أسمع لمن تحچي وحدك.' }, { s: null, t: `سنوكي استلم ${n('snooki')} بكل وقار. ${g.names('husky')} استلمت ${n('husky')}، وبعد ثانيتين استلمت الورق هم.` }]);
      w.gifts.opened = true; if (!w.seen.includes('gifts')) w.seen.push('gifts'); g.save(); g.house.redress(); return;
    }
    if (w.gifts.opened) { for (const k of [...all, 'opened']) delete w.gifts[k]; }
    const who = await list('هدية لمنو؟', all.map((k) => ({ id: k, title: g.names(k), text: w.gifts[k] ? `ملفوفة: ${GIFTS[k][w.gifts[k].split('|')[0]]}` : 'بعدها ما انلفت', note: '' })));
    if (!who) return;
    const keys = Object.keys(GIFTS[who]), i = await g.choose(keys.map((k) => GIFTS[who][k]), { title: `شنو يحب ${g.names(who)}؟`.replace('يحب أنجي', 'تحب أنجي').replace(`يحب ${g.names('husky')}`, `تحب ${g.names('husky')}`) });
    const p = Object.keys(PAPERS), j = await g.choose(['أحمر', 'أزرق', 'أخضر', 'كريمي بشريط أحمر'], { title: 'لون الورق' });
    w.gifts[who] = `${keys[i]}|${p[j]}`; sound.play('pick'); g.house.redress(); g.save(); showGoal();
    hud.toast(`انحطت جوّه الشجرة، باسم ${g.names(who)}.`, 'good');
  }
  async function music() { const box = g.w.items.includes('musicbox'), names = [['still', 'هادئة'], ['warm', 'دافية'], ['road', 'طريق'], ...(box ? [['feast', 'علبة الموسيقى']] : []), [null, 'سكوت']]; const i = await g.choose(names.map((n) => n[1]), { title: 'شنو ندگ؟' }); sound.song(names[i][0]); }
  async function beds() { const C = Object.entries(HOME_COLOURS), N = { navy: 'كحلي', rose: 'وردي غامج', green: 'أخضر', gold: 'ذهبي', grey: 'رمادي' }; const d = await g.choose([g.names('snooki'), g.names('husky')], { title: 'فراش منو؟' }); const i = await g.choose(C.map(([k]) => N[k]), { title: 'اللون' }); g.w.home[d ? 'bedH' : 'bedS'] = C[i][1]; g.house.redress(); g.save(); const id = d ? 'husky' : 'snooki', H = g.house, a = g.actors[id]; if (a.space !== 'home') return; a.follow = null; await g.walk(id, H.X + (d ? 3.4 : 1.6), H.Z + (d ? -4.1 : -3.9), { near: 0.25, timeout: 12 }); a.h.stance('spin'); await g.sleep(1.1); g.dogStay(id, 'sleep'); hud.toast(`${g.names(id)} وافقت على اللون.`, 'good'); await g.sleep(7); g.dogFollow(id); }
  function frame() {
    return new Promise((ok) => {
      const has = Boolean(g.keepsakeImg());
      const s = openSheet(g, h(`<div class="w-paperwrap"><div class="w-cook"><small>إطار فوگ الموقد</small><h3>${has ? 'صورتكم بالإطار' : 'إطار ينتظر صورة'}</h3><p class="w-say">اختار صورة من جهازك. تبقى على هذا الجهاز بس، وما تنرسل لأي مكان.</p><div class="w-row"><label class="w-b is-main">اختار صورة<input type="file" accept="image/*" class="w-file"></label>${has ? '<button type="button" class="w-b" data-rm>شيلها</button>' : ''}<button type="button" class="w-b" data-x>رجوع</button></div></div></div>`), { cls: 'w-dim', title: 'الإطار', onClose: () => ok() });
      s.el.querySelector('input').onchange = async (e) => { const f = e.target.files?.[0]; if (!f) return; const good = await g.setKeepsake(f); hud.toast(good ? 'صارت بالإطار.' : 'ما گدرت أقرا هالصورة.', good ? 'good' : 'hint'); s.close(); };
      s.el.addEventListener('click', (e) => { if (e.target.closest('[data-rm]')) { g.setKeepsake(null); s.close(); } if (e.target.closest('[data-x]')) s.close(); });
      g.onHalt(() => s.close());
    });
  }
  // after getting in, the other one gets in too
  const enter0 = g.enter;
  g.enter = async (id, car, seat = 'driver', o = {}) => { await enter0(id, car, seat, o); const m = mate(); if (g.freeOn && g.actors[id]?.car === g.cars[car] /* who did not get in is not waited for in it */ && id === g.who && seat === 'driver' && g.together && !g.actors[m].car && g.dist(m, id) < 25) await enter0(m, car, 'front', { quick: true }); };
  const leave0 = g.leave;
  g.leave = async (...a) => { await leave0(...a); if (g.freeOn && (!a.length || a[0] === g.who)) (join(), g.together && g.dogFollow(g.who === 'anji' ? 'snooki' : 'husky'), g.dogFollow(g.who === 'anji' ? 'husky' : 'snooki')); };
  void RECIPES;
}
