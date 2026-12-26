/** Chapter 2, «بعد سنتين»: a car in the storm, a rope, three sayings that cannot stand, and an old man who stops hiding. */
import { along, arrive, rightLane, sitOn, stretch, way } from './kit.js';
import { against, paper } from '../ui/papers.js';
import { col, K } from '../world/batch.js';

export const card = { head: 'فانوس رقم ١٧', rows: [['إلى', 'أنجي']], foot: 'حجزته بدري، علمود ما يفوتچ أول ضو. — ريان' };

export const storm = {
  id: 'storm', chapter: 'c2', title: 'بعد سنتين', kicker: 'الفصل الثاني',
  async play(g) {
    const path = way('market', 'meeting'), LOG = 1500, lane = rightLane(path);
    const [lx, lz, lyaw] = along(path, LOG);
    const crates = [];
    let log = null, rope = null;
    await g.loadCar('van', { from: 'hers', colour: '#76817d' });
    try {
      await g.black(async () => {
        g.setWho('ryan'); g.time2(18.6, 'heavy');
        const [px, pz, py] = along(lane, 18); g.putCar('zefiro', px, pz, py);
        const [vx, vz, vy] = along(lane, 62); g.putCar('van', vx, vz, vy);
        g.park('hers', 'garden', { shift: -9 }); g.putAt('anji', 'garden', -1.2, 11, 0.2); g.putAt('husky', 'garden', -3, 10, 0);
        g.put('ryan', px + Math.cos(py) * 1.6, pz - Math.sin(py) * 1.6, py); g.put('snooki', px + Math.cos(py) * 2.6, pz - Math.sin(py) * 2.6, py); g.dogFollow('snooki');
        await g.enter('ryan', 'zefiro', 'driver', { quick: true });
        g.settle(px, pz);
        log = g.prop('log', { x: lx, z: lz, yaw: lyaw, len: 8.2, solid: { w: 8.4, d: 0.9, h: 0.9 } });
      });
      const van = g.cars.van, z = g.cars.zefiro;
      van.d.on = true; van.lamps = true; z.lamps = true;
      van.ai = { path: stretch(lane, 70, LOG - 11), speed: 13.5, i: 0 };
      g.sound.song('grey');
      await g.card({ kicker: 'الفصل الثاني', title: 'بعد سنتين', ms: 2000 });
      g.goal('الحگ سيارة سلام، بلا ما تصدمها', () => [van.d.x, van.d.z], ['خلي أضويته الحمرة بعينك. لا تستعجل: الثلج يزحلگ.', 'لو ضيّعته، ينتظرك الطريق نفسه. الخريطة تعرف وين.']);
      g.mayLeave = () => van.ai?.done;
      const drops = [420, 760, 1090];
      const off = g.each(() => {
        const gap = Math.hypot(van.d.x - z.d.x, van.d.z - z.d.z);
        van.ai.hold = gap > 130;
        van.ai.speed = gap < 22 ? 16.5 : gap > 80 ? 10 : 13.5;
        const gone = Math.hypot(van.d.x - path[0][0], van.d.z - path[0][1]);
        if (drops.length && gone > drops[0]) { drops.shift(); const s = Math.sin(van.d.yaw), c = Math.cos(van.d.yaw), k = drops.length % 2 ? 1 : 0.2; crates.push(g.prop('crate', { x: van.d.x - s * 4 + c * k, z: van.d.z - c * 4 - s * k, yaw: van.d.yaw + 0.5, solid: { w: 0.9, d: 0.7, h: 0.5 } })); g.sound.play('hit', { v: 0.6 }); g.hud.toast('طاح صندوق فارغ من سيارته! دير بالك.', 'hint', 2600); }
      });
      g.safe(g.tell([
        { s: 'ryan', wait: 4, m: 'firm', t: 'سنوكي، تمسّك.' },
        { s: 'ryan', wait: 14, m: 'think', t: 'فانوس مدفوع، مكتوب إلها، ومخفي بمخزن. ومنو يودّيه بهالليلة؟' },
        { s: 'ryan', wait: 16, m: 'tired', t: 'سنتين وهي تفكر محد تذكرها.' },
      ]));
      try { await g.until(() => van.ai.done && Math.abs(van.d.v) < 0.4 && g.dist('ryan', [van.d.x, van.d.z]) < 40); } finally { off(); }
      van.signal = 1;
      g.goal('الطريق مسدود. وگّف وانزل', () => [van.d.x, van.d.z], 'أوگف ورا سلام، وانزل من زفيرو.');
      await g.until(() => !g.me.car && g.dist('ryan', [van.d.x, van.d.z]) < 7);
      await g.say([
        { s: 'salam', t: 'ريان؟! شجابك بهالجو!', keep: true },
        { s: 'ryan', m: 'firm', t: 'الصناديق اللي وراك. منين؟' },
        { s: 'salam', t: 'من مخزن العم جوجو. گال ودّيهم لبعيد، وما سألته. بس ترى الشجرة طاحت، لا أروح ولا أرجع.' },
        { s: 'ryan', m: 'think', t: 'عندي حبل. وعندي ثمن سلندرات.' },
      ]);
      // the rope from chapter one
      g.goal('قرّب زفيرو من الجذع', [lx, lz], ['اعبر سلام من اليسار وقرّب من الجذع، وبعدين انزل واربط الحبل.', 'أوگف على بعد مترين ثلاثة من الجذع.']);
      g.mayLeave = null;
      const tail = () => [z.d.x, z.d.z];
      await g.use({ id: 'rope', at: () => (Math.hypot(log.mesh.position.x - z.d.x, log.mesh.position.z - z.d.z) < 9.5 ? [log.mesh.position.x - Math.sin(lyaw) * 0.9 + Math.cos(lyaw) * 1.6, log.mesh.position.z - Math.cos(lyaw) * 0.9 - Math.sin(lyaw) * 1.6] : null), r: 2.6, label: 'اربط الحبل بالجذع وبزفيرو' });
      await g.direct(async () => { await g.face('ryan', log.mesh.position.x, log.mesh.position.z, 0.3); g.star.h.pose('crouch', { time: 0.4 }); await g.sleep(1.2); g.star.h.pose('stand', { time: 0.4 }); });
      g.sound.play('pick');
      rope = g.build((b, f) => b.box(f, 0, 0.5, 0.035, 1, 0, 0.035, col('#b99a62'), K.cloth), { x: lx, z: lz });
      const hook = { x: log.mesh.position.x + Math.cos(lyaw) * 1.6, z: log.mesh.position.z - Math.sin(lyaw) * 1.6 }, start = { ...hook };
      const pull = g.each((dt) => {
        const s = Math.sin(z.d.yaw), c = Math.cos(z.d.yaw);
        // from whichever end of the car is nearer
        const e = [1, -1].map((k) => [z.d.x + s * 2.3 * k, z.d.z + c * 2.3 * k]).sort((a, b) => Math.hypot(a[0] - hook.x, a[1] - hook.z) - Math.hypot(b[0] - hook.x, b[1] - hook.z))[0];
        const dx = e[0] - hook.x, dz = e[1] - hook.z, d = Math.hypot(dx, dz), L = 5.2;
        if (d > L) { const k = (d - L) / d; hook.x += dx * k; hook.z += dz * k; const yaw = Math.atan2(-dz, dx); log.solid.yaw += Math.atan2(Math.sin(yaw - log.solid.yaw), Math.cos(yaw - log.solid.yaw)) * Math.min(1, dt * 0.5); log.mesh.rotation.y = log.solid.yaw; log.move(hook.x - Math.cos(log.solid.yaw) * 1.6, hook.z + Math.sin(log.solid.yaw) * 1.6); z.d.v *= Math.exp(-dt * 1.1); }
        rope.mesh.position.set(hook.x, g.space.floor(hook.x, hook.z) + 0.42, hook.z); rope.mesh.rotation.y = Math.atan2(dx, dz); rope.mesh.scale.z = Math.max(0.2, d);
        g.hud.meter({ label: 'الجذع', value: Math.hypot(hook.x - start.x, hook.z - start.z) / 13, tone: 'good' });
      });
      g.goal('اسحب الجذع عن الطريق', null, ['اركب زفيرو وارجع ليورا (S)، على كيفك، لمن يبعد الجذع.', 'إذا علگت، بدّل الاتجاه: الحبل يسحب من أي طرف.']);
      try { await g.until(() => Math.hypot(hook.x - start.x, hook.z - start.z) > 13); } finally { pull(); g.hud.meter(null); }
      rope.remove(); rope = null; g.sound.play('done');
      { const s = Math.sin(lyaw), c = Math.cos(lyaw), k = -7.5; log.solid.yaw = log.mesh.rotation.y = lyaw + Math.PI / 2; log.move(lx - s * 6 - c * k, lz - c * 6 + s * k); }
      g.hud.toast('انفتح الطريق.', 'good');
      const tailV = () => [van.d.x - Math.sin(van.d.yaw) * 2.7, van.d.z - Math.cos(van.d.yaw) * 2.7];
      g.goal('سلام ينادي عليك', tailV, 'وگّف وانزل، وروح لصندوق سيارته من ورا.');
      void tail;
      await g.use({ id: 'box17', at: tailV, r: 2.6, label: 'شوف الصندوق اللي عليه ١٧' });
      await g.say([
        { s: 'salam', t: 'هذا مكتوب عليه ١٧. لو إلك، خذه. ما أشيل ذنب شي ما أعرفه.' },
        { s: 'ryan', m: 'soft', t: 'مو إلي. إلها.' },
      ]);
      await paper(g, { ...card, note: 'جوّه الصندوق: الفانوس، وكارت صغير ما انفتح من يومها.' });
      g.clue('card', 'كارت الفانوس، ما انفتح');
      van.ai = { path: stretch(lane, LOG - 8, LOG + 260), speed: 11, i: 0 }; van.signal = 0;
      await g.direct(async () => { g.frame('ryan', null, 'close', { ease: 1 }); await g.sleep(1); await g.say([{ s: 'ryan', m: 'hurt', t: 'سنتين بصندوق. وهي تگول: «عادي، قديمة هالحچاية».', c: 'close', away: true, wait: 0.6 }], { keep: true }); });
      await g.fade(true, 700);
    } finally { log?.remove(); rope?.remove(); crates.forEach((c) => c.remove()); g.unloadCar('van'); g.hud.meter(null); }
  },
};

/** The morning after: what was said, laid beside what was found. */
export const count = {
  id: 'count', chapter: 'c2', title: 'كلام ما يوگف',
  async play(g) {
    await g.black(async () => {
      g.setWho('ryan'); g.time2(8.2, 'after');
      g.park('zefiro', 'ryanHome', { shift: 2 }); g.park('hers', 'garden', { shift: -9 });
      g.putAt('ryan', 'ryanHome', 0.1, 4.6, 0); g.putAt('snooki', 'ryanHome', 1.3, 5, 0); g.dogFollow('snooki');
      g.putAt('anji', 'garden', -1.2, 11, 0.2); g.putAt('husky', 'garden', -3, 10, 0);
      g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
    });
    g.sound.song('still');
    await g.card({ kicker: '٢٣ كانون الأول', title: 'الصبح بعد العاصفة', ms: 1800 });
    const need = [['ticket', 'وصل الفانوس ١٧'], ['hanna', 'كلام حنّا'], ['lantern', 'الفانوس ما انولع']];
    for (const [c] of need) if (!g.w.clues.includes(c)) g.w.clues.push(c);
    const [tx, tz] = g.spot('ryanHome', -2.6, 5.2);
    const crate = g.prop('crate', { x: tx, z: tz, yaw: g.SITES.ryanHome.yaw, w: 1.1, d: 0.7, hh: 0.62, solid: { w: 1.1, d: 0.7, h: 0.62 } });
    const lan = g.prop('lantern', { x: tx, z: tz, y: g.space.floor(tx, tz) + 0.62, on: false, s: 1.15 });
    try {
      let ok = false;
      while (!ok) {
        g.goal('رتّب اللي عندك', [tx, tz], 'الأوراق والفانوس على الصندوق، يم باب البيت.');
        await g.use({ id: 'sort', at: [tx, tz], r: 2.2, label: 'رتّب الأوراق' });
        ok = await against(g, {
          title: 'شنو انگال، وشنو انلگى',
          says: [{ id: 'none', by: 'جوجو، لأنجي', t: 'محد حجز لكم فانوس.' }, { id: 'absent', by: 'كلام السوگ', t: 'ريان ما مر ذيچ الليلة أصلاً.' }, { id: 'given', by: 'دفتر التسليم', t: 'رقم ١٧: انسلّم.' }],
          finds: [{ id: 'cold', t: 'حنّا يتذكره واگف ساعة بالبرد، يختار بين فانوسين.' }, { id: 'wick', t: 'فتيلة الفانوس بيضة، والحايط تحت جنگاله نظيف سنتين.' }, { id: 'paid', t: 'وصل مدفوع باسمه: إيد بإيد، لأنجي.' }],
          pairs: { none: 'paid', absent: 'cold', given: 'wick' },
          why: { none: 'انحجز. وانكتب اسمها عليه.', absent: 'مر. ووگف ساعة.', given: 'ما انسلّم أبد. بقى معلّگ بمكانه.' },
          hints: { none: ['«محد حجز» يحتاج شي يثبت إن أحد حجز ودفع.'], absent: ['منو شافه هناك بعينه؟'], given: ['لو انسلّم، چان انولع.'] },
        });
      }
      g.clue('three', 'ثلاث حچايات، وولا وحدة توگف');
      await g.say([
        { s: 'ryan', m: 'think', t: 'ثلاث حچايات. وولا وحدة توگف على رجليها.', away: true },
        { s: 'ryan', m: 'calm', t: 'قبل لا أروح لأنجي بهالشي، أريد أسمعه من صاحبه.', away: true },
      ]);
    } finally { crate.remove(); lan.remove(); }
  },
};

/** Sharafiya: the place remembers something good before it hears something hard. */
export const jojo = {
  id: 'jojo', chapter: 'c2', title: 'ساحة الشرفية',
  async play(g) {
    const path = way('ryanHome', 'meeting'), lane = rightLane(path), from = Math.max(0, pathLen(path) - 1150);
    await g.bring('jojo');
    await g.black(async () => {
      g.setWho('ryan'); g.time2(10.2, 'after');
      const [x, z, yaw] = along(lane, from); g.putCar('zefiro', x, z, yaw);
      g.park('hers', 'garden', { shift: -9 }); g.putAt('anji', 'garden', -1.2, 11, 0.2); g.putAt('husky', 'garden', -3, 10, 0);
      g.put('ryan', x + 2, z, yaw); g.put('snooki', x + 3, z, yaw); g.dogFollow('snooki');
      await g.enter('ryan', 'zefiro', 'driver', { quick: true }); g.settle(x, z);
      await sitOn(g, 'jojo', 'squareL', 0.6, { walk: false });
    });
    g.sound.song('road');
    g.goal('سوگ لساحة الشرفية', 'meeting', ['كمّل عالطريق. الساحة بنص القرية، بيها شجرة چبيرة.', 'اتبع الخط البرتقالي.']);
    g.safe(g.tell([{ s: 'ryan', wait: 5, t: 'الشرفية… كل ما أمر منها، أخفف السرعة وحدي.' }]));
    await arrive(g, 'meeting');
    g.sound.song('warm');
    await sharafiyaMemory(g);
    if (!g.w.memories.includes('sharafiya')) g.remember('sharafiya');
    g.goal('العم جوجو گاعد بالساحة', () => g.pos('jojo'), 'على الدچة اليمين من الشجرة.');
    await g.use({ id: 'jojo', at: () => g.pos('jojo'), r: 2.7, label: 'روح لجوجو' });
    g.sound.song('grey');
    await g.facing('ryan', 'jojo');
    await g.say([
      { s: 'ryan', m: 'calm', t: 'عمو جوجو.', c: 'both' },
      { s: 'jojo', m: 'surprise', t: 'ريان… چنت أدري راح تجي بيوم.' },
      { s: 'ryan', m: 'calm', t: 'لگيت الفانوس. رقم سبعطعش.' },
      { s: 'jojo', m: 'sad', t: '…', c: 'close', away: true, wait: 0.8 },
      { s: 'ryan', m: 'calm', t: 'ما جيت أحاسبك. جيت أتأكد من شغلة وحدة: اللي انگال لأنجي ذيچ الأيام… چان مضبوط؟' },
      { s: 'jojo', m: 'sad', t: 'لا.', c: 'close', away: true, wait: 2.4 },
      { s: 'jojo', m: 'tired', t: 'ما چان دقيق. وچنت أعرف. وكل يوم يمر، چان السكوت أسهل من التصحيح.', c: 'close', away: true },
    ]);
    const i = await g.choose(['ليش؟', 'ما أحتاج أعرف ليش.']);
    g.w.picks.why = i === 0;
    await g.say([
      ...(i === 0 ? [{ s: 'jojo', m: 'sad', t: 'ما عندي جواب يستاهل. أي شي أگوله هسه راح يطلع عذر.' }] : [{ s: 'jojo', m: 'sad', t: 'هاي أثگل عليّ من العتب.' }]),
      { s: 'ryan', m: 'tired', t: 'سنتين، عمو.', c: 'close' },
      { s: 'jojo', m: 'sad', t: 'سنتين.', c: 'close', wait: 0.6 },
      { s: 'ryan', m: 'calm', t: 'هي لازم تعرف. مو علمودي. علمودها.' },
      { s: 'jojo', m: 'tired', t: 'إي. من حقها.', away: true },
    ]);
    g.clue('jojo', 'جوجو: «ما چان دقيق»');
    g.goal(null);
    await g.direct(async () => { g.shot({ site: 'meeting', from: [2, 2.2, 9], to: [6, 5.4, 15], look: [-4, 1, 0], time: 7, fov: 44 }, { ease: 1.6 }); await g.walkTo('ryan', 'meeting', 3, 9, { timeout: 7 }); await g.sleep(0.6); });
    await g.fade(true, 800);
  },
};
const pathLen = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

/**
 * Where they met. The game knows the place and nothing else about that day, and it says so: it does not make one up.
 */
export async function sharafiyaMemory(g) {
  const back = { hour: g.sky.state.hour, w: g.sky.state.name, ryan: { ...pick(g.actors.ryan) }, anji: { ...pick(g.actors.anji) } };
  const jojo = g.actors.jojo, apart = g.split, unseen = g.unseen;
  g.split = true; g.unseen = false; // both of them are in this one, each from their own side of the square
  await g.black(async () => { g.time2(16.9, 'clear'); if (jojo) (jojo.space = 'away'); for (const d of ['snooki', 'husky']) g.actors[d].space = 'away'; g.putAt('ryan', 'meeting', -9.5, 6.5, Math.PI / 2); g.putAt('anji', 'meeting', 9.5, 5.2, -Math.PI / 2); g.actors.anji.follow = null; g.settle(g.SITES.meeting.x, g.SITES.meeting.z); g.shot({ site: 'meeting', from: [-13, 1.7, 12], to: [-6, 2.1, 13], look: [0, 1.7, 2], lookTo: [1.5, 1.5, 4], time: 9, fov: 44 }); }, { ms: 700 });
  await g.direct(async () => {
    g.sound.song('still');
    g.walkTo('ryan', 'meeting', -1.3, 6, { speed: 0.95, near: 0.2 }).catch(() => {});
    g.walkTo('anji', 'meeting', 1.3, 6, { speed: 0.95, near: 0.2 }).catch(() => {});
    await g.sleep(1.2);
    await g.say([{ s: null, t: 'هنا.' }, { s: null, t: 'شلون، وشنو انگال؟ هاي حچايتهم هم. الساحة بس تتذكر إنها صارت بيها.' }], { keep: true });
    await g.sleep(2.2);
    const m = g.SITES.meeting;
    void m;
    g.facing('ryan', 'anji'); await g.facing('anji', 'ryan');
    for (const [a, b] of [['ryan', 'anji'], ['anji', 'ryan']]) { g.actors[a].h.lookAt(g.headOf(b)); g.actors[a].h.feel({ smile: 0.55, squint: 0.2 }); }
    g.frame('ryan', 'anji', 'both', { ease: 2.2 });
    await g.sleep(3.6);
  });
  await g.black(async () => {
    g.time2(back.hour, back.w); if (jojo) jojo.space = 'world';
    for (const id of ['ryan', 'anji']) { const b = back[id]; g.put(id, b.x, b.z, b.yaw); }
    for (const d of ['snooki', 'husky']) { const o = g.actors[d === 'snooki' ? 'ryan' : 'anji']; g.put(d, o.x + 1, o.z + 0.6, o.yaw); g.dogFollow(d); }
    g.split = apart; g.unseen = unseen;
    g.settle(g.me.x, g.me.z);
  }, { ms: 700 });
  g.sound.song('warm');
}
const pick = (a) => ({ x: a.x, z: a.z, yaw: a.yaw });
