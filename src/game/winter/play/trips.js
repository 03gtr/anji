/** Road-trip stories: a beginning, places to stop, something in the way, and somewhere it ends. */
import { along, arrive, rightLane } from '../story/kit.js';
import { route } from '../world/map.js';
import { SITES } from '../world/places.js';

const R = (t, m = 'calm', o = {}) => ({ s: 'ryan', t, m, ...o }), A = (t, m = 'calm', o = {}) => ({ s: 'anji', t, m, ...o });
export const TRIPS = [
  { id: 'morning', title: 'قهوة قبل الشغل', text: 'أنجي تسوق للشغل بتلسقف، والشمس بعدها نايمة.', who: 'anji', car: 'hers', from: 'anjiHome', hour: 6.7, weather: 'cloudy', rate: 0.006,
    stops: [{ site: 'market', goal: 'جيبي قهوتچ من السوگ', label: 'خذي القهوة', at: [-0.4, 5.4], optional: true, fx: 'pour', lines: [A('قهوة واحدة. لا، ثنتين. وحدة للطريق.', 'smile')] }, { site: 'work', goal: 'سوگي للشغل بتلسقف', label: 'صباح الخير', at: [0, 3.2], lines: [A('وصلت. وبعدها حارة.', 'smile')] }],
    talk: [[A('الطريق هالوقت إلي وحدي.', 'soft')], [A('كل يوم نفس الطريق، وكل يوم شي جديد: شجرة، كلب، مزاج.', 'think')], [A('أكو أشياء چنت أفكر بيها هنا كل صبح. هسه أفكر بالقهوة. تقدّم.', 'smile')]], crate: 0.55 },
  { id: 'dawn', title: 'الدير وقت الشروگ', text: 'تطلعون بالظلمة، وتوصلون للجبل ويا أول ضو.', who: 'ryan', car: 'zefiro', from: 'garden', hour: 5.4, weather: 'clear', rate: 0.0075, with: true,
    stops: [{ site: 'hormizd', goal: 'اصعدوا لدير الربان هرمزد', label: 'باوعوا من فوگ', at: [0, 19], view: { from: [6, 2.3, 23], look: [-30, -14, 90] }, lines: [A('شكد القرية صغيرة من هنا.', 'soft'), R('وشگد بيها أماكن.', 'soft', { wait: 0.6 })] }],
    talk: [[A('ليش كل أفكارك تبدي قبل الشمس؟', 'tease'), R('لأن ماكو زحمة.', 'smile')], [R('أحب هالساعة. ما بيها أحد يطلب شي.', 'calm')]] },
  { id: 'rain', title: 'كتب تحت المطر', text: 'صندوق كتب من المدرسة لكنيسة تلسقف، والمطر ما يساعد.', who: 'ryan', car: 'zefiro', from: 'garden', hour: 14.8, weather: 'rain', rate: 0.004, with: true,
    stops: [{ site: 'school', goal: 'خذوا صندوق الكتب من المدرسة', label: 'حمّل الكتب', at: [0, 5], fx: 'door', lines: [A('غطّيهم بجاكيتي.', 'firm'), R('وإنتِ؟', 'worried'), A('أني ما أتخرّب من المي.', 'tease')] }, { site: 'fuel', goal: 'بنزين (إذا تريد)', label: 'عبّي', at: [-5, 3.4], optional: true, fx: 'pour', lines: [R('زفيرو يشرب أكثر مني.', 'smile')] }, { site: 'telskofChurch', goal: 'وصّلوا الكتب لكنيسة تلسقف', label: 'نزّل الكتب', at: [0, 6], fx: 'door', lines: [A('ولا كتاب تبلل.', 'smile'), R('وإحنا؟', 'tease'), A('إحنا قصة ثانية.', 'laugh')] }],
    talk: [[R('المطر يخلي الشارع مراية. لا تصدگه.', 'think')], [A('افتح الشباچ شوية. ريحة التراب.', 'smile')], [A('منو راح يقراهم؟', 'think'), R('أحد يحتاج يطلع من البيت بلا ما يطلع.', 'soft')]], crate: 0.4 },
  { id: 'lights', title: 'ليلة الأضوية', text: 'القوش، الشرفية، تلسقف. ثلاث قرى بليلة وحدة.', who: 'ryan', car: 'zefiro', from: 'garden', hour: 19.6, weather: 'snow', rate: 0.003, with: true,
    stops: [{ site: 'church', goal: 'أول ضو: كنيسة القوش', label: 'أوگفوا وباوعوا', at: [0, 9], view: { from: [-7, 2, 15], look: [0, 6, 0] }, lines: [A('هاي وحدة.', 'smile')] }, { site: 'meeting', goal: 'ثاني ضو: ساحة الشرفية', label: 'أوگفوا وباوعوا', at: [0, 6], view: { from: [8, 1.8, 11], look: [0, 3, -3] }, lines: [R('وهاي ثنتين.', 'smile'), A('هاي مو بس ضو.', 'soft', { wait: 0.6 })] }, { site: 'telskofChurch', goal: 'ثالث ضو: كنيسة تلسقف', label: 'أوگفوا وباوعوا', at: [0, 9], view: { from: [7, 2, 15], look: [0, 6, 0] }, lines: [A('ثلاثة. هسه نرجع؟'), R('هسه نرجع. على كيفنا.', 'soft')] }],
    talk: [[A('لو ضاعت الأضوية، تعرف ترجع؟', 'think'), R('أرجع على الريحة. كليچة.', 'tease')], [R('شفتي شگد هادئ؟', 'soft')], [A('سوّي أغنية.', 'smile'), R('زفيرو يغني.', 'smile')]] },
];
export async function trip(g, id) {
  const T0 = TRIPS.find((t) => t.id === id), who = T0.with ? g.self ?? T0.who : T0.who; // a trip for two is driven by whoever plays
  if (!T0.with && g.self && g.self !== who) return;
  const T = who === T0.who ? T0 : { ...T0, who, talk: [[R('اليوم زفيرو بإيدچ. على كيفچ.', 'smile'), A('أعرف. لا تباوع على الدعسات.', 'tease')], ...T0.talk] };
  let crate = null, off = null;
  try {
    await g.black(async () => {
      g.setWho(T.who); g.time2(T.hour, T.weather);
      g.park(T.car, T.from, { shift: 3 }); const d = g.cars[T.car].d;
      const [dx, dz] = [Math.cos(d.yaw) * 1.7, -Math.sin(d.yaw) * 1.7];
      g.put(T.who, d.x + dx, d.z + dz, d.yaw);
      const mate = T.who === 'ryan' ? 'anji' : 'ryan';
      if (T.with) { g.put(mate, d.x - dx, d.z - dz, d.yaw); g.actors[mate].follow = { of: T.who, side: 0.9, back: 0.5, gap: 1.6 }; } else g.actors[mate].space = 'away';
      for (const dog of ['snooki', 'husky']) g.actors[dog].space = 'away';
      await g.enter(T.who, T.car, 'driver', { quick: true });
      if (T.with) await g.enter(mate, T.car, 'front', { quick: true });
      g.settle(d.x, d.z);
    });
    g.sky.setRate(T.rate);
    g.sound.song('road');
    await g.card({ kicker: 'حچاية طريق', title: T.title, text: T.text, ms: 2600 });
    const chat = [...T.talk];
    let next = g.time + 9, talking = false;
    off = g.each(() => { if (!chat.length || talking || g.busy || g.time < next || !g.car || Math.abs(g.car.d.v) < 5) return; talking = true; g.tell(chat.shift()).catch(() => {}).finally(() => { talking = false; next = g.time + 22; }); });
    for (const [i, S] of T.stops.entries()) {
      const at = g.spot(S.site, ...S.at);
      if (T.crate && i === T.stops.length - 1) { const p = route(g.car?.d.x ?? g.me.x, g.car?.d.z ?? g.me.z, ...SITES[S.site].road); if (p.length > 3) { const len = p.reduce((s, q, k) => (k ? s + Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) : 0), 0); const [x, z, yaw] = along(rightLane(p), len * T.crate); crate = g.prop('crate', { x, z, yaw: yaw + 0.4, w: 1.2, d: 0.9, hh: 0.8, solid: { w: 1.2, d: 0.9, h: 0.8 } }); } }
      g.goal(S.goal + (S.optional ? ' (أو كمّل)' : ''), at, [`${SITES[S.site].name}. اتبع الخط البرتقالي.`, ...(S.optional ? ['هاي وگفة اختيارية: امشِ بطريقك إذا ما تريدها.'] : [])]);
      let skip = false;
      const far0 = g.dist(T.who, S.site);
      let best = far0;
      const used = g.use({ id: 'trip-stop', at, r: 3, label: S.label });
      const passed = S.optional ? g.wait(() => { const d = g.dist(T.who, S.site); best = Math.min(best, d); return d > best + 260; }).then(() => (skip = true)) : new Promise(() => {});
      await Promise.race([used, passed]);
      g.drop('trip-stop');
      if (skip) { g.hud.toast('كمّلنا الطريق.', '', 1800); continue; }
      if (S.fx) g.sound.play(S.fx);
      await g.direct(async () => { if (S.view) { g.shot({ site: S.site, from: S.view.from, look: S.view.look, time: 8, fov: 48 }, { ease: 1.4 }); await g.sleep(2.6); } await g.say(S.lines, { keep: Boolean(S.view) }); if (S.view) await g.sleep(1.4); });
      if (!g.w.trips[`${id}-${S.site}`]) g.w.trips[`${id}-${S.site}`] = true;
    }
    g.goal(null);
    g.w.trips[id] = (Number(g.w.trips[id]) || 0) + 1;
    g.sound.play('done');
    await g.card({ kicker: 'انكتبت بالدفتر', title: T.title, ms: 2600 });
  } finally { off?.(); crate?.remove(); g.sky.setRate(0); }
  void arrive;
}
