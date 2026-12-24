/**
 * Things that happen by themselves in the open world, and only when the story leaves room for them: somebody stands by the
 * road, a dog finds something under the snow, a place reminds of what happened there. Nothing has to be done about any of
 * it, nothing is lost by driving past, and what will come is decided by the day, not by a dice roll.
 */
import { SITES } from '../world/places.js';
import { K, col } from '../world/batch.js';
import { along, rightLane, stretch, way, wayLength } from '../story/kit.js';

/** What lies under the snow of this village: [name, what is said about it]. */
export const FINDS = [
  { id: 'glove', name: 'كف صوف أحمر', t: 'كف واحد. الثاني أكيد يدوّر عليه.' }, { id: 'bell', name: 'جرس غنم', t: 'بعده يدگ. اسمع.' },
  { id: 'key', name: 'مفتاح قديم', t: 'يفتح شي بمكان ما. أو چان يفتح.' }, { id: 'marble', name: 'دعبلة زرگة', t: 'أحد خسرها بلعبة، وزعل يومين.' },
  { id: 'star', name: 'نجمة خشب', t: 'وگعت من شجرة أحد. ترجع لشجرتنا.' }, { id: 'button', name: 'زر معطف كبير', t: 'معطف منو هذا؟ لازم بردان هسه.' },
  { id: 'spoon', name: 'خاشوگة چاي', t: 'هنا؟ بنص الثلج؟ أكو قصة ومحد يحچيها.' }, { id: 'sock', name: 'جورب', t: 'لا. هذا مالنا. منو طلّعه من البيت؟' },
];
/** Where something happened, and what comes back there. After the scene, once for each of the two. */
export const ECHOES = [
  { site: 'lookout', after: 'dawn', ryan: 'من هنا شفت القرية قبل لا تصحى.', anji: 'من هنا القرية تبين صغيرة. والحچي هم.' },
  { site: 'market', after: 'market', her: 'weight', ryan: 'دفتر العم حنّا چان يعرف أكثر منّا كلنا.', anji: 'هنا بدت. بدفتر، مو بحچاية.' },
  { site: 'meeting', after: 'jojo', ryan: 'هالساحة أبتسم بيها وأسكت.', anji: 'هنا وگفت وسمعت. وهاي چانت كافية.' },
  { site: 'school', after: 'calm', ryan: 'هنا حچت بهدوء. وأني تعلمت منها.', anji: 'هنا گلت اللي أريده بصوتي، وما ارتفع.' },
  { site: 'garden', after: 'here', ryan: 'دگيت، وانفتح الباب. باقي الأبواب أسهل.', anji: 'ذيچ الليلة ضوى الفانوس. وبعده.' },
];
/** Said by Salam once his van is out: a new one each time, then round again. */
const THANKS = [
  ['عاشت الإيد. هالسيارة تحب الثلج أكثر مني.', 'المرة الجاية أربط حبل. أو أشتري بغل.'],
  ['لولاكم چان بتّ هنا للصبح.', 'سركيس ينتظر الطحين. راح يگول تأخرت، وأگوله الثلج.'],
  ['نفس الحفرة. أعرفها وتعرفني.', 'باچر أجيب مجرفة. مثل ما گلت البارحة.'],
];

export function addEvents(g) {
  const { hud, sky, sound } = g, w = () => g.w, today = () => Math.floor(g.now()), dayNo = () => Math.floor(g.now() / 24);
  const van = () => [g.cars.van.d.x, g.cars.van.d.z];
  let t = 0, road = null, find = null, drove = 0, walked = 0, token = 0;
  const outside = () => g.freeOn && !g.indoors && !g.paused && !g.busy && !g.asleep && !g.moving && !g.photoing && !g.dreams.on && !g.onCall;

  // ── by the road ──
  /** A place on the way she or he is already going, well ahead and between villages. */
  function ahead() {
    const d = g.car.d, s = Math.sin(d.yaw), c = Math.cos(d.yaw), to = Object.values(SITES).map((q) => { const x = q.road[0] - d.x, z = q.road[1] - d.z, l = Math.hypot(x, z); return [q, l, l ? (x * s + z * c) / l : -1]; }).filter(([, l, k]) => l > 420 && k > 0.55).sort((a, b) => a[1] - b[1])[0];
    if (!to) return null;
    const path = way([d.x, d.z], to[0].road); if (wayLength(path) < 420) return null;
    const lane = rightLane(path, 3.1), [x, z, yaw] = along(lane, 230);
    return Object.values(SITES).some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 25) ? null : { x, z, yaw, lane };
  }
  async function stuck() {
    const p = ahead(); if (!p) return;
    const mine = ++token; road = { ...p, pushed: 0 };
    w().picks.van = dayNo();
    await Promise.all([g.load('salam', { from: 'jojo', bare: true, dye: '#6d5a43' }), g.loadCar('van', { from: 'hers', colour: '#76817d' })]);
    // the world moved on while they were coming: nobody is left standing in it
    if (g.dead) return;
    if (mine !== token || !g.freeOn) { if (mine === token) clearRoad(); else if (!road && g.freeOn) { g.unload('salam'); g.unloadCar('van'); } return; }
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    g.putCar('van', p.x, p.z, p.yaw + 0.16); g.cars.van.signal = 2; g.cars.van.lamps = true;
    g.put('salam', p.x - s * 3.6 - c * 1.1, p.z - c * 3.6 + s * 1.1, p.yaw + Math.PI); g.actors.salam.space = 'world';
    road.heap = g.build((b, f) => { for (const [x, z, r] of [[-0.8, 1.2, 0.5], [0.8, 1.3, 0.55], [0.8, -1.4, 0.45], [-0.8, -1.3, 0.4]]) b.ball(f.x + x * c + z * s, f.y ?? 0, f.z - x * s + z * c, r, 0.34, r, col('#eef3fb'), K.ground, { seg: 9, lump: 0.2, seed: r * 10 }); }, { x: p.x, z: p.z, yaw: 0, y: g.space.floor(p.x, p.z) });
    road.on = true;
    road.off = g.thing({ id: 'road-help', at: () => { const v = g.cars.van; return v ? [v.d.x - s * 2.7, v.d.z - c * 2.7] : null; }, r: 2.2, label: 'دز السيارة ويا سلام', act: () => g.safe(push()) });
  }
  async function push() {
    const r = road, who = g.who, v = g.cars.van; if (!r?.on) return;
    const free = g.hold();
    try {
      if (!r.met) { r.met = true; await g.facing('salam', who); await g.say([{ s: 'salam', m: 'smile', t: 'الله جابكم! علگت، والثلج ما يسمع.', c: 'both' }, { s: who, m: 'smile', t: who === 'anji' ? 'واحد، اثنين، ثلاثة؟' : 'اركب ودوس بالهداوة. أني أدز.' }]); }
      r.pushed++; hud.meter({ label: 'طالعة…', value: r.pushed / 3 }); sound.play('hit', { v: 2 });
      const s = Math.sin(r.yaw), c = Math.cos(r.yaw), x0 = v.d.x, z0 = v.d.z;
      let k = 0; await new Promise((ok, no) => { const off = g.each((dt) => { if (road !== r) return off(), no(new Error('gone')); k = Math.min(1, k + dt / 1.1); const e = Math.sin(k * Math.PI * 0.5) * 0.95; g.putCar('van', x0 + s * e, z0 + c * e, r.yaw + 0.16 * (1 - (r.pushed - 1 + k) / 3)); if (k >= 1) (off(), ok()); }); }).catch(() => null);
      if (road !== r) return;
      if (r.pushed < 3) return;
      hud.meter(null); r.off(); r.heap?.remove(); r.heap = null; r.on = false; r.done = true;
      const l = THANKS[(w().picks.vans ?? 0) % THANKS.length]; w().picks.vans = (w().picks.vans ?? 0) + 1;
      await g.say([{ s: 'salam', m: 'laugh', t: l[0], c: 'both' }, { s: 'salam', m: 'smile', t: l[1] }]);
      if (road !== r) return;
      await g.enter('salam', 'van', 'driver', { quick: true });
      const from = van(), rest = way(from, 'market'), n = wayLength(rest);
      if (n > 30) v.ai = { path: stretch(rightLane(rest), 8, Math.min(n - 10, 600)), speed: 10, i: 0 }; v.signal = 0; v.d.on = true;
      g.save();
    } finally { free(); if (road === r && r.done) hud.meter(null); }
  }
  function clearRoad() { token++; if (!road) return; const r = road; road = null; r.off?.(); r.heap?.remove(); hud.meter(null); g.unload('salam'); g.unloadCar('van'); }

  // ── under the snow ──
  async function digs(dog) {
    const mine = (find = { dog }), me = g.me, side = dog === 'husky' ? 0.5 : -0.5, a = me.yaw + side, x = me.x + Math.sin(a) * 8, z = me.z + Math.cos(a) * 8;
    const d = g.actors[dog]; d.follow = null;
    await g.walk(dog, x, z, { speed: 3.8, near: 0.8, timeout: 6, honest: true });
    if (find !== mine || !g.freeOn) return back(mine);
    // it could not get far enough to be worth calling it a find
    if (g.dist(dog, g.who) < 2.5) return back(mine);
    w().picks.find = today(); g.dogStay(dog, 'sit'); sound.play('bark', {});
    hud.subtitle('', `${g.names(dog)} ${dog === 'husky' ? 'لگت' : 'لگى'} شي بالثلج.`, 3200);
    const f = FINDS.find((q) => !w().seen.includes(`find-${q.id}`));
    mine.off = g.thing({ id: 'find', at: () => g.pos(dog), r: 2, lean: 0.3, label: dog === 'husky' ? 'شوف شنو لگت' : 'شوف شنو لگى', act: () => { mine.off(); mine.off = null; if (f) { w().seen.push(`find-${f.id}`); sound.play('pick'); g.safe(g.say([{ s: g.who, m: 'smile', t: `${f.name}. ${f.t}` }]).then(() => { hud.toast(`انحط ويا لگيات الكلاب: ${f.name}`, 'good', 3200); if (g.who === 'anji' && !g.together) w().picks.share = f.name; g.save(); })); } back(mine); } });
    mine.till = g.time + 45;
  }
  function back(f) { if (f?.off) f.off(); if (find === f) find = null; if (f && g.freeOn && g.actors[f.dog]) { g.actors[f.dog].waits = false; g.dogFollow(f.dog); } }

  g.each((dt) => {
    if (!g.freeOn) return;
    if (g.car && Math.abs(g.car.d.v) > 4) drove += Math.abs(g.car.d.v) * dt; else if (!g.car && g.me?.v > 0.3) walked += dt;
    t -= dt; if (t > 0) return; t = 0.7;
    const [x, z] = g.pos(g.who);
    // done, or passed by: gone once nobody can see it
    if (road && (road.on || road.done) && g.cars.van) { const [vx, vz] = van(), far = Math.hypot(vx - x, vz - z); if (road.on && !road.said && far < 95) { road.said = true; hud.subtitle('', 'أحد واگف يم الطريق، ويأشّر.', 3400); } if (far > (road.done ? 140 : 330)) clearRoad(); }
    if (find?.till && (g.time > find.till || g.car || g.dist(find.dog, g.who) > 30)) back(find);
    if (!outside() || g.duo?.on) return; // these come to one player alone
    for (const e of ECHOES) { const id = `echo-${e.site}-${g.who}`; if (w().done.includes((g.who === 'anji' && e.her) || e.after) && !w().seen.includes(id) && !g.car && Math.hypot(SITES[e.site].x - x, SITES[e.site].z - z) < SITES[e.site].r * 0.7 && walked > 8 && g.time > (g.echoed ?? 0)) { g.echoed = g.time + 120; w().seen.push(id); sound.play('glow', { n: 0 }); hud.subtitle(g.names(g.who), e[g.who], 4600); return; } }
    // the rest is about snow, so it waits for some to be lying
    if (sky.state.w.cover < 0.4) return;
    const hour = sky.state.hour;
    if (g.car && !road && drove > 350 && Math.abs(g.car.d.v) > 6 && hour > 7.5 && hour < 18.5 && w().done.includes('storm') && g.story.next()?.chapter !== 'c2' && w().picks.van !== dayNo() && (dayNo() + w().done.length) % 2 === 0) { drove = 0; g.safe(stuck()); return; }
    if (!g.car && !find && walked > 40 && today() - (w().picks.find ?? -99) >= 5) { const dog = (w().seen.filter((q) => q.startsWith('find-')).length + dayNo()) % 2 ? 'snooki' : 'husky', pick = [dog, dog === 'husky' ? 'snooki' : 'husky'].find((q) => { const a = g.actors[q]; return a && a.space === 'world' && !a.car && !a.waits && g.dist(q, g.who) < 9 && (g.together || q === (g.who === 'anji' ? 'husky' : 'snooki')); }); if (pick && FINDS.some((f) => !w().seen.includes(`find-${f.id}`))) { walked = 0; g.safe(digs(pick)); } }
  });
  g.events = { clear() { clearRoad(); if (find) back(find); drove = walked = 0; }, get road() { return road; }, get find() { return find; }, stuck, digs };
  const old = g.leaveFree; g.leaveFree = () => { if (g.freeOn) g.events.clear(); old(); };
}
