/**
 * What both sides of a chapter share: the words they say to each other are the same words on either device, whoever is
 * played. A side brings its own player to these moments and takes them on from there (hers.js, his.js, c0…c6).
 */
import { along, rightLane, sitAt, standUp, way, wayLength } from './kit.js';
import { col, K } from '../world/batch.js';

export const ticket = { head: 'فانوس الشتا · سوگ القوش', rows: [['رقم', '١٧'], ['ليلة', '٢٣ كانون الأول، قبل شتائين'], ['الحساب', 'مدفوع'], ['التسليم', 'إيد بإيد: أنجي']], foot: 'ريان' };
export const card = { head: 'فانوس رقم ١٧', rows: [['إلى', 'أنجي']], foot: 'حجزته بدري، علمود ما يفوتچ أول ضو. — ريان' };
/** Where the dog hides what she takes, in the garden's own frame. */
export const HIDDEN = [[-19, -6.2], [18.4, 8.1], [-16.4, 15.8]];

/** The four of them in the garden on a winter morning, where the first chapter is spent. */
export function yard(g) {
  g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
  g.putAt('ryan', 'garden', 0.6, 13, Math.PI); g.putAt('anji', 'garden', -1.2, 11, 0.2); g.putAt('snooki', 'garden', 2, 13, 0); g.putAt('husky', 'garden', -3, 10, 0); g.dogFollow('snooki'); g.dogFollow('husky');
  if (g.sky.state.hour < 9 || g.sky.state.hour > 15) g.time2(10.4, 'cloudy');
  g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
}

/** At the garden gate, after a whole winter. */
export async function meet(g) {
  g.sound.song('warm');
  await Promise.all([g.facing('anji', 'ryan'), g.facing('ryan', 'anji')]);
  await g.say([
    { s: 'anji', m: 'soft', t: 'تأخرت.', c: 'both' },
    { s: 'ryan', m: 'smile', t: 'خمس دقايق.' },
    { s: 'anji', m: 'calm', t: 'وشتا كامل.', wait: 0.7 },
    { s: 'ryan', m: 'tired', t: 'إي… وشتا كامل.', c: 'close', wait: 0.9 },
    { s: 'anji', m: 'soft', t: 'ما دا أعاتبك. فوت، الجو بارد.', g: 'open' },
    { s: 'anji', m: 'smile', t: `هالسنة أريد البيت يضوي. طلّعت فوانيس العيد، و${g.names('husky')} قررت إنها ألعاب.`, g: 'explain' },
    { s: 'anji', m: 'tease', t: 'ثلاثة منهم صاروا بالحديقة، وهي الوحيدة اللي تعرف وين.' },
  ]);
}

/** «Nobody put one by for you»: she says it lightly, and it is the first he hears of it. */
export async function none(g) {
  await Promise.all([g.facing('anji', 'ryan'), g.facing('ryan', 'anji')]);
  await g.say([
    { s: 'ryan', m: 'smile', t: 'ثلاثة. والمتهمة تهز ذيلها.', c: 'both' },
    { s: 'anji', m: 'smile', t: 'تعرف؟ هاي أول مرة نعلّگ فوانيس عيد بهالبيت.' },
    { s: 'ryan', m: 'think', t: 'وفوانيس الشتا مال السوگ؟ چانت توصل لكل بيت.' },
    { s: 'anji', m: 'calm', t: 'قبل سنتين وصلت لكل بيت… إلا إحنا. سألت العم جوجو. گال: «محد حجز لكم فانوس».', wait: 0.4 },
    { s: 'anji', m: 'soft', t: 'عادي. قديمة هالحچاية.', c: 'close', away: true },
    { s: 'ryan', m: 'surprise', t: '…', c: 'close', wait: 0.5 },
    { s: 'anji', m: 'smile', t: 'عندك حبل نعلّگهم بيه؟' },
    { s: 'ryan', m: 'calm', t: 'بصندوق زفيرو. دقيقة.' },
  ]);
  g.w.clues.includes('say-none') || g.w.clues.push('say-none');
}

/** The night of the storm: three lanterns she sets by the road, so that whoever is out finds the way. [x, z, yaw], from the garden outwards. */
export function roadLights() {
  const p = way('garden', 'market'), L = wayLength(p);
  return [0.2, 0.5, 0.8].map((k) => { const [x, z, yaw] = along(p, L * k); return [x + Math.cos(yaw) * 4.3, z - Math.sin(yaw) * 4.3, yaw]; });
}
/** The call between them that night. He does not know yet who lit them; he guesses before it is over. */
export async function roadCall(g) {
  const line = (l) => ({ ...l, away: true });
  await g.direct(async () => {
    g.frame(g.who, null, 'close');
    await g.say([
      { s: 'ryan', m: 'worried', t: 'أنجي؟ وين إنتِ؟' },
      { s: 'anji', m: 'calm', t: 'بالطريق. ليش؟' },
      { s: 'ryan', m: 'think', t: 'أكو فوانيس على جوانب الشارع. من رحت ما چانت هنا.' },
      { s: 'anji', m: 'tease', t: 'يمكن أحد ما يريد الناس تضيع.', wait: 0.4 },
      { s: 'ryan', m: 'soft', t: 'الثلج سد كلشي. وبعدين بيّن ضو. وبعده ضو.', wait: 0.4 },
      { s: 'anji', m: 'calm', t: 'وين چنت لهسه؟' },
      { s: 'ryan', m: 'tired', t: 'بشغلة زغيرة.', wait: 0.7 },
      { s: 'ryan', m: 'soft', t: 'باچر أحچيلچ.' },
      { s: 'anji', m: 'soft', t: 'باچر. بس وصل هسه.' },
    ].map(line), { keep: true });
  });
  g.hang();
}
/** His way back that night: the road is gone under the snow, and then there is a light beside it. */
export async function homeByLight(g) {
  const lights = roadLights(), props = [];
  try {
    await g.black(async () => {
      g.unloadCar('van');
      const lane = rightLane(way('market', 'garden')), [x, z, yaw] = along(lane, 14);
      g.time2(21.2, 'heavy'); if (g.me.car) g.leaveSeat('ryan');
      g.putCar('zefiro', x, z, yaw); g.put('ryan', x + 2, z, yaw); g.put('snooki', x + 3, z, yaw); g.dogFollow('snooki');
      for (const [i, [lx, lz, ly]] of lights.entries()) props.push(g.prop('lantern', { x: lx, z: lz, yaw: ly + i, on: true, s: 1.3 }));
      await g.enter('ryan', 'zefiro', 'driver', { quick: true }); g.settle(x, z); g.cars.zefiro.lamps = true;
    }, { ms: 700 });
    g.sound.song('still');
    const [lx, lz] = lights[2];
    g.goal('ارجع للبيت. أكو ضو على جانب الطريق', [lx, lz], ['الثلج مغطي الشارع. امشِ على الضو.', 'أوگف يم الفانوس وانزل.']);
    g.safe(g.tell([{ s: 'ryan', wait: 2, m: 'tired', t: 'وين صار الشارع؟' }, { s: 'ryan', wait: 3, m: 'think', t: 'منو يحط فانوس بهالليلة؟' }]));
    await g.use({ id: 'waylight', at: [lx, lz], r: 3.4, label: 'شوف الفانوس' });
    g.goal(null);
    await g.face('ryan', lx, lz, 0.4);
    await g.say([{ s: 'ryan', m: 'soft', t: 'هذا من فوانيس الحديقة.', c: 'close', away: true }]);
    await g.ring('anji');
    await roadCall(g);
  } finally { props.forEach((p) => p.remove()); }
}

/**
 * Where they met. The game knows the place and nothing else about that day, and it says so: it does not make one up. Each of
 * them remembers it from the side of the square they came from. `after`: where to be once it is over; else back where they were.
 */
export async function sharafiyaMemory(g, { after = null } = {}) {
  const spotOf = (a) => ({ x: a.x, z: a.z, yaw: a.yaw }), back = { hour: g.sky.state.hour, w: g.sky.state.name, ryan: spotOf(g.actors.ryan), anji: spotOf(g.actors.anji) };
  const { jojo } = g.actors, k = g.who === 'anji' ? 1 : -1;
  await g.black(async () => {
    if (g.indoors) g.goOut();
    g.time2(16.9, 'clear'); if (jojo) jojo.space = 'away'; for (const d of ['snooki', 'husky']) g.actors[d].space = 'away';
    g.putAt('ryan', 'meeting', -9.5, 6.5, Math.PI / 2); g.putAt('anji', 'meeting', 9.5, 5.2, -Math.PI / 2); g.actors.anji.follow = g.actors.ryan.follow = null;
    g.settle(g.SITES.meeting.x, g.SITES.meeting.z);
    g.shot({ site: 'meeting', from: [13 * k, 1.7, 12], to: [6 * k, 2.1, 13], look: [0, 1.7, 2], lookTo: [-1.5 * k, 1.5, 4], time: 9, fov: 44 });
  }, { ms: 700 });
  await g.direct(async () => {
    g.sound.song('still');
    g.walkTo('ryan', 'meeting', -1.3, 6, { speed: 0.95, near: 0.2 }).catch(() => {});
    g.walkTo('anji', 'meeting', 1.3, 6, { speed: 0.95, near: 0.2 }).catch(() => {});
    await g.sleep(1.2);
    await g.say([{ s: null, t: 'هنا.' }, { s: null, t: 'شلون، وشنو انگال؟ هاي حچايتهم هم. الساحة بس تتذكر إنها صارت بيها.' }], { keep: true });
    await g.sleep(2.2);
    g.facing('ryan', 'anji'); await g.facing('anji', 'ryan');
    for (const [a, b] of [['ryan', 'anji'], ['anji', 'ryan']]) { g.actors[a].h.lookAt(g.headOf(b)); g.actors[a].h.feel({ smile: 0.55, squint: 0.2 }); }
    g.frame('ryan', 'anji', 'both', { ease: 2.2 });
    await g.sleep(3.6);
  });
  await g.black(async () => {
    g.time2(back.hour, back.w); if (jojo) jojo.space = 'world';
    if (after) return void (await after());
    for (const id of ['ryan', 'anji']) g.put(id, back[id].x, back[id].z, back[id].yaw);
    for (const d of ['snooki', 'husky']) { const o = g.actors[d === 'snooki' ? 'ryan' : 'anji']; g.put(d, o.x + 1, o.z + 0.6, o.yaw); g.dogFollow(d); }
    g.settle(g.me.x, g.me.z);
  }, { ms: 700 });
  g.sound.song('warm');
}

/** What he found, as it lies in her house: each is laid by calling it. */
export const found = (g) => {
  const H = g.house;
  return {
    ticket: () => g.build((b, f) => { b.box(f, 0, 0, 0.14, 0.2, 0, 0.004, col('#efe5cf'), K.cloth); }, { x: H.X - 0.95, z: H.Z + 0.4, y: 0.772, yaw: 0.3, space: 'home' }),
    ledger: () => g.build((b, f) => { b.box(f, 0, 0, 0.24, 0.32, 0, 0.02, col('#27406b'), K.cloth); b.box(f, 0, 0, 0.22, 0.3, 0.02, 0.026, col('#e6dcc4'), K.cloth); }, { x: H.X - 0.1, z: H.Z + 0.42, y: 0.772, yaw: -0.2, space: 'home' }),
    lantern: () => g.prop('lantern', { x: H.X - 3.6, z: H.Z + 1.9, y: 0.4, yaw: 0.4, on: false, space: 'home', s: 1.1 }),
    card: () => g.build((b, f) => { b.box(f, 0, 0, 0.13, 0.09, 0, 0.005, col('#f3ecdc'), K.cloth); }, { x: H.X - 3.2, z: H.Z + 1.95, y: 0.402, yaw: 0.8, space: 'home' }),
  };
};

/** On the blue sofa, when everything has been read, or left. What she wants now is hers to say; how he answers is his. */
export async function tonight(g) {
  const H = g.house, hers = g.who === 'anji';
  g.goal(null); g.sound.song(null);
  await g.direct(async () => {
    const s = Math.PI;
    await Promise.all([sitAt(g, 'anji', H.X - 3.15, H.Z + 3.72, s, { step: 0.7 }), sitAt(g, 'ryan', H.X - 4.05, H.Z + 3.72, s, { step: 0.7 })]);
    g.actors.anji.h.feel({ sad: 0.8 });
    g.shot({ from: [H.X - 2.1, 1.25, H.Z + 1.5], to: [H.X - 2.5, 1.2, H.Z + 1.85], look: [H.X - 3.6, 0.98, H.Z + 3.7], time: 8, fov: 40 }, { ease: 1.2 });
    await g.sleep(3.2);
    await g.say([
      { s: 'anji', m: 'sad', t: 'يعني كل هذا الوقت… كانت أكو أشياء مو مثل ما تصورنا؟' },
      { s: 'ryan', m: 'calm', t: 'إي. بعض الكذبات مو مجرد حچي يمر وينتهي. ممكن تدمر مستقبل ناس، وتترك وجع يستمر سنين.', wait: 0.8 },
    ], { keep: true });
    await g.say([{ s: 'ryan', m: 'calm', t: 'چان بمخزن السوگ. وسألت العم جوجو. گال: ما چان دقيق، وچنت أعرف.', wait: 0.7 }], { keep: true });
    g.shot({ from: [H.X - 2.85, 1.12, H.Z + 2.75], look: [H.X - 3.15, 1.12, H.Z + 3.7], fov: 34 }, { ease: 1.6 });
    await g.sleep(1.6);
    await g.say([{ s: 'anji', m: 'hurt', t: 'هذا الشي يحزنني…', away: true }], { keep: true });
    await g.sleep(3);
    if (!hers) await g.say([{ s: 'anji', m: 'sad', t: 'ابقى. بس لا تحچي.', wait: 0.4 }], { keep: true });
  });
  const wide = () => g.shot({ from: [H.X - 2.1, 1.3, H.Z + 1.2], look: [H.X - 3.6, 0.95, H.Z + 3.6], fov: 42 }, { ease: 1.4 });
  let i = 0, quiet = false;
  if (hers) { i = await g.choose(['ابقى. بس لا تحچي.', 'أريد أبقى وحدي شوية.', 'ما أعرف شنو أحس.']); g.w.picks.weight = i; } else { quiet = (await g.choose(['باقي.', '(أهز راسي، وأبقى)'])) === 1; g.w.picks.stay = !quiet; }
  await g.direct(async () => {
    wide();
    if (!quiet) await g.say([[{ s: 'ryan', m: 'soft', t: 'باقي.' }], [{ s: 'ryan', m: 'soft', t: 'أني برّه، بالحديقة. الباب مو مسدود.' }], [{ s: 'ryan', m: 'soft', t: 'مو لازم تعرفين اليوم.' }]][i], { keep: true });
    if (i === 1) { await standUp(g, 'ryan'); await g.walk('ryan', H.X, H.Z + 4.2, { timeout: 7 }); g.sound.play('house'); g.actors.ryan.space = 'away'; }
    await g.sleep(4);
    g.sound.play('house'); g.sound.play('hit', { v: 1.4 }); g.cam.shake(0.5);
    const d = g.actors.husky; d.follow = null; d.h.stance('stand'); g.sound.play('bark', {});
    g.walk('husky', H.X, H.Z + 4.4, { speed: 4.5, near: 0.4, timeout: 4 }).catch(() => {});
    await g.sleep(1.3);
    d.space = 'away';
    g.frame('anji', null, 'close', { ease: 0.5 });
    await g.say([{ s: null, t: 'الهوا فتح الباب، وطگ بالحايط.' }, { s: 'anji', m: 'worried', t: `${g.names('husky')}؟… ${g.names('husky')}!` }], { keep: true });
  });
  await g.fade(true, 400);
}

/** The morning before Christmas: what she wants of it. */
export async function wants(g) {
  g.sound.song('warm');
  await g.card({ kicker: '٢٤ كانون الأول', title: 'البيت يضوي', ms: 2200 });
  await Promise.all([g.facing('anji', 'ryan'), g.facing('ryan', 'anji')]);
  await g.say([
    { s: 'ryan', m: 'calm', t: 'نمتي؟', c: 'both' },
    { s: 'anji', m: 'tired', t: 'شوية. بعده الموضوع ثگيل، بس مو نفس ثگل البارحة.' },
    { s: 'ryan', m: 'soft', t: 'نگدر نخلي اليوم هادئ. ما لازم نسوي شي.' },
    { s: 'anji', m: 'think', t: 'لا. سنتين وهالبيت ما صار بيه عيد.', c: 'close', wait: 0.4 },
    { s: 'anji', m: 'smile', t: 'أريد شجرة. وأريد ريحة كليچة. وأريد كل واحد منّا يلگى شي ملفوف باسمه، حتى هذني الاثنين.', g: 'open' },
    { s: 'ryan', m: 'smile', t: 'سنوكي سمع كلمة «ملفوف» وصار مهتم.' },
  ]);
  if (!g.w.items.includes('feast-open')) g.w.items.push('feast-open');
}
export function morning(g) {
  g.time2(9.6, 'after'); g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
  g.putAt('anji', 'garden', -1, 1.2, Math.PI); g.putAt('ryan', 'garden', 1.1, 1.4, Math.PI); g.putAt('snooki', 'garden', 2.4, 2.4, Math.PI); g.putAt('husky', 'garden', -2.6, 2.6, Math.PI); g.dogFollow('snooki'); g.dogFollow('husky');
  g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
}
/** The tree is in, and dressed the way she likes it. */
export async function dressed(g) {
  g.house.redress(); g.sound.play('done'); g.save();
  await g.direct(async () => {
    g.shot({ from: [g.house.X - 2.4, 1.5, g.house.Z + 2.4], to: [g.house.X - 3, 1.35, g.house.Z + 1.8], look: [g.house.X - 5.6, 1.1, g.house.Z + 0.1], time: 5, fov: 44 }, { ease: 1 });
    await g.sleep(3.4);
    await g.say([{ s: 'anji', m: 'smile', t: 'هسه صار بيت.' }], { keep: true });
  });
  g.hud.toast('من هسه البيت والقرية إلكم. الدفتر بيه تحضيرات العيد.', 'good', 6500);
}
