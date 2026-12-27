/** Chapter 1, «الحچاية القديمة»: a ticket in the boot of a car does not agree with something Jojo once said. */
import { arrive, easier, teach, thumbs, timer } from './kit.js';
import * as together from './both.js';
import * as hers from './hers.js';
import { oddLine, paper } from '../ui/papers.js';
import { world } from '../engine/materials.js';

const { ticket } = together;


const ROAD = [{ s: 'ryan', wait: 7, t: 'زفيرو بعده يعرف الدرب أحسن مني.' }, { s: 'ryan', wait: 9, t: 'نفس الشوارع. بس أني مو نفس الشخص اللي طلع منها.' }];

export const back = {
  id: 'back', chapter: 'c1', title: 'الحچاية القديمة',
  play: { anji: hers.back, async ryan(g) {
    await g.black(async () => {
      g.time2(9.4, 'cloudy');
      g.park('zefiro', 'ryanHome', { shift: 2 }); g.park('hers', 'garden', { shift: -9 });
      g.putAt('ryan', 'ryanHome', 0.1, 6, 0); g.putAt('snooki', 'ryanHome', 1.2, 5.4, 0); g.dogFollow('snooki');
      g.putAt('anji', 'garden', 0.7, 14.5, 0); g.putAt('husky', 'garden', -0.7, 13.6, 0.3); g.dogFollow('husky');
      g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
    });
    g.sound.song('still');
    await g.card({ kicker: 'الفصل الأول', title: 'الحچاية القديمة', text: '٢٢ كانون الأول' });
    g.goal('اركب زفيرو', () => [g.cars.zefiro.d.x, g.cars.zefiro.d.z], 'زفيرو واگف گدام البيت. تقرّب من بابه.');
    await g.until(() => g.car?.id === 'zefiro');
    g.sound.song('road');
    teach(g, ['drive', () => Boolean(g.car) && Math.abs(g.car.d.v) > 5]);
    g.goal('سوگ لبيت الحديقة', 'garden', ['اتبع الخط البرتقالي بالخريطة.', 'بيت الحديقة بشرق القرية، على الطريق اللي يصعد للجبل.']);
    g.safe(g.tell(ROAD));
    await arrive(g, 'garden');
    g.goal('أنجي بباب الحديقة', () => g.pos('anji'));
    await g.until(() => g.dist('ryan', 'anji') < 3.4);
    g.goal(null);
    await together.meet(g);
  } },
};

/** Three lanterns, one guilty dog: call her, and she cannot help going to look at what she hid. Whoever plays does the looking. */
async function search(g) {
  const she = g.who === 'anji', say2 = (his, her) => (she ? her : his);
  if (g.dist(g.who, 'garden') > 40 || g.me?.car || g.cam.directed) await g.black(async () => { together.yard(g); }); // continued from the menu, its picture is still up: without this the camera never comes back to the player
  g.actors[g.mate()].follow = she ? { of: 'anji', side: 0.95, back: 0.7, gap: 2.2 } : null;
  const left = new Map(), touch = thumbs(g);
  together.HIDDEN.forEach(([x, z], i) => { const [wx, wz] = g.spot('garden', x, z); const p = g.prop('lantern', { x: wx, z: wz, yaw: i, on: false }); left.set(i, { x: wx, z: wz, p }); });
  const total = left.size, dog = g.actors.husky;
  const say = () => g.goal(`لگّي الفوانيس (${(total - left.size).toLocaleString('ar-IQ')} من ٣)`, null, say2([`صفّر لـ${g.names('husky')} (زر ${touch ? '«نداء»' : 'Q'}) وباوع وين تروح.`, 'الفوانيس يم الحيطان، ورا الشجر.'], [`صفّري لـ${g.names('husky')} (زر ${touch ? '«نداء»' : 'Q'}) وباوعي وين تروح. المذنبة ترجع لمكانها.`, 'الفوانيس يم الحيطان، ورا الشجر.']));
  say();
  let led = 0;
  teach(g, ['whistle', () => led > 0 || left.size < 2]);
  g.onWhistle = () => { const n = [...left.values()].sort((a, b) => Math.hypot(a.x - dog.x, a.z - dog.z) - Math.hypot(b.x - dog.x, b.z - dog.z))[0]; if (!n) return; led++; dog.follow = null; g.walk('husky', n.x + 0.5, n.z + 0.5, { speed: 3.2, near: 0.7, timeout: 12 }).then(() => { dog.h.stance('sniff'); dog.think = 6; }, () => {}); };
  try {
    while (left.size) {
      await Promise.race([...left].map(([i, l]) => g.use({ id: `lan${i}`, at: [l.x, l.z], r: 2, label: say2('فانوس! خذه', 'فانوس! خذيه') }).then(() => { left.delete(i); l.p.remove(); g.sound.play('pick'); g.dogFollow('husky'); say(); })));
      for (let i = 0; i < 3; i++) if (!left.has(i)) g.drop(`lan${i}`);
    }
  } finally { g.onWhistle = null; for (const [i, l] of left) (g.drop(`lan${i}`), l.p.remove()); g.dogFollow('husky'); }
  if (!led) g.hud.toast(say2('لگيتهم بلا ما تسأل المتهمة.', 'لگيتيهم بلا ما تسألين المتهمة.'), 'good');
  if (she) g.goal('روحي لريان', () => g.pos('ryan')); else g.goal('رجّع الفوانيس لأنجي', () => g.pos('anji'));
  await g.until(() => g.dist('ryan', 'anji') < 3);
  g.goal(null); g.actors[g.mate()].follow = null;
  await together.none(g);
}
export const lanterns = { id: 'lanterns', chapter: 'c1', title: 'ثلاثة فوانيس', play: { anji: search, ryan: search } };

export const boot = {
  id: 'boot', chapter: 'c1', title: { ryan: 'رقم ١٧', anji: 'وين نعلّگهم؟' },
  play: { anji: hers.boot, async ryan(g) {
    if (g.dist('ryan', 'garden') > 40 || g.me?.car || g.cam.directed) await g.black(async () => { together.yard(g); }); // as above
    const tail = () => { const d = g.cars.zefiro.d; return [d.x - Math.sin(d.yaw) * 2.8, d.z - Math.cos(d.yaw) * 2.8]; };
    g.goal('جيب الحبل من صندوق زفيرو', tail, 'صندوق السيارة، من ورا.');
    await g.use({ id: 'boot', at: tail, r: 2, label: 'افتح الصندوق' });
    g.sound.play('doorOpen'); g.sound.song(null);
    await g.direct(async () => { const d = g.cars.zefiro.d; await g.face('ryan', d.x, d.z, 0.4); g.frame('ryan', null, 'close', { ease: 0.8, turn: -1 }); g.me.h.gesture('explain'); await g.sleep(1.1); });
    await paper(g, { ...ticket, note: 'جوّه الحبل، ورقة صغيرة صارلها شتائين.' });
    g.clue('ticket', 'وصل الفانوس رقم ١٧');
    await g.say([
      { s: 'ryan', m: 'think', t: 'مدفوع. وإيد بإيد. لأنجي.', c: 'close', away: true },
      { s: 'ryan', m: 'worried', t: '«محد حجز لكم فانوس»…', c: 'close', away: true, wait: 0.7 },
    ]);
    g.goal('ارجع لأنجي', () => g.pos('anji'));
    await g.until(() => g.dist('ryan', 'anji') < 3);
    g.goal(null);
    await g.facing('anji', 'ryan');
    await g.say([{ s: 'anji', m: 'think', t: 'لگيت الحبل؟ … شبيك؟ وجهك تغيّر.', c: 'mid' }]);
    const i = await g.choose(['لگيت شي يخص هذيچ الليلة. خليني أتأكد منه، وأحچيلچ كله.', 'ماكو شي. أروح للسوگ وأرجع.']);
    g.w.picks.told = i === 0;
    await g.say(i === 0 ? [
      { s: 'anji', m: 'calm', t: 'شي زين لو مو زين؟' },
      { s: 'ryan', m: 'calm', t: 'ما أعرف بعد. وما أريد أحچي شي مو متأكد منه.' },
      { s: 'anji', m: 'soft', t: 'خوش. بس لا تشيله وحدك هواي.' },
    ] : [
      { s: 'anji', m: 'think', t: 'لمن تگول «ماكو شي» بهالسرعة، يعني أكو.' },
      { s: 'ryan', m: 'tired', t: 'أكو. بس أريد أتأكد أول.' },
      { s: 'anji', m: 'soft', t: 'هاي أحسن. روح، وأني أعلّگ الفوانيس.' },
    ]);
  } },
};

/** The market: three small things that should not be there. */
export const market = {
  id: 'market', chapter: 'c1', title: { ryan: 'سوگ القوش', anji: 'أول ضو بالبيت' },
  play: { anji: hers.market, async ryan(g) {
    if (g.me.space !== 'world' || g.cam.directed) await g.black(async () => { together.yard(g); }); // as above
    await g.bring('hanna', { from: 'jojo', bare: true, dye: '#7f9bb0' });
    g.putAt('hanna', 'market', -6.6, -4.4, 0);
    const hooks = g.build((b, f) => { for (let i = 0; i < 18; i++) { b.box(f, -4.25 + i * 0.5, 0, 0.03, 0.12, 2.05, 2.1, [0.05, 0.045, 0.045], 3); if (i !== 16) b.box(f, -4.25 + i * 0.5, 0.012, 0.1, 0.012, 1.78, 2.02, [0.3, 0.2, 0.1], 6); else b.box(f, -4.25 + i * 0.5, 0.012, 0.24, 0.012, 1.5, 2.04, [0.75, 0.66, 0.5], 6); } }, wallSpot(g));
    const ledger = g.build((b, f) => { b.box(f, 0, 0, 0.3, 0.22, 0.9, 0.95, [0.08, 0.15, 0.32], 32); b.box(f, 0, 0, 0.28, 0.2, 0.95, 0.965, [0.8, 0.75, 0.62], 6); }, { x: g.spot('market', -0.6, 2.4)[0], z: g.spot('market', -0.6, 2.4)[1], yaw: g.SITES.market.yaw + 0.2 });
    try {
      if (g.dist('ryan', 'market') > 40) {
        g.goal('روح لسوگ القوش', 'market', ['العم حنّا چان يشتغل يم جوجو بليلة الفوانيس.', 'السوگ بنص القرية. اتبع الخط.']);
        await arrive(g, 'market');
      }
      if (g.sky.state.hour < 15.6) await g.black(async () => { g.time2(16.1, 'cloudy'); });
      g.goal('احچي ويا العم حنّا', () => g.pos('hanna'));
      await g.use({ id: 'hanna', at: () => g.pos('hanna'), r: 2.6, label: 'سلّم على العم حنّا' });
      await g.facing('hanna', 'ryan');
      await g.say([
        { s: 'hanna', m: 'surprise', t: 'ريان؟! هلا بيك! وين هالغيبة؟', c: 'both' },
        { s: 'ryan', m: 'smile', t: 'چنت أتعلم أصعد. رجعت.' },
        { s: 'ryan', m: 'calm', t: 'عمو، تتذكر ليلة فوانيس الشتا، قبل سنتين؟' },
        { s: 'hanna', m: 'soft', t: 'أتذكرها، لأنك وگفت هنا ساعة بالبرد، تختار بين اثنين متشابهين.', g: 'explain' },
        { s: 'hanna', m: 'think', t: 'بس غريبة… باليوم الثاني سمعت إنك ما مريت أصلاً.', wait: 0.4 },
        { s: 'ryan', m: 'think', t: 'منو گال؟' },
        { s: 'hanna', m: 'calm', t: 'كلام سوگ. شوف بنفسك: دفتر التسليم على الدچة، والجنگالات بعدها بالحايط.', g: 'open' },
      ]);
      g.clue('hanna', 'حنّا يتذكر ريان واگف ساعة بالبرد');
      const need = new Set(['hooks', 'ledger']);
      const [hx, hz] = wallFront(g);
      const show = () => g.goal(`دوّر بالسوگ (${(2 - need.size).toLocaleString('ar-IQ')} من ٢)`, need.has('ledger') ? g.spot('market', -0.6, 3.4) : [hx, hz], ['دفتر على الدچة، وصف جنگالات على حايط الدكاكين.', 'اقرا كل سطر بالدفتر. واحد منهم ما موقّع مثل غيره.']);
      show();
      while (need.size) {
        const c = await Promise.race([
          need.has('hooks') ? g.use({ id: 'hooks', at: wallFront(g), r: 2.3, label: 'شوف الجنگالات' }).then(() => 'hooks') : new Promise(() => {}),
          need.has('ledger') ? g.use({ id: 'ledger', at: g.spot('market', -0.6, 3.2), r: 2.3, label: 'افتح دفتر التسليم' }).then(() => 'ledger') : new Promise(() => {}),
        ]);
        g.drop('hooks'); g.drop('ledger');
        if (c === 'hooks') {
          const w = wallSpot(g), n = [Math.sin(w.yaw), Math.cos(w.yaw)], r = [Math.cos(w.yaw), -Math.sin(w.yaw)];
          await g.direct(async () => { g.shot({ from: [w.x + n[0] * 2.4 - r[0] * 2, 1.7, w.z + n[1] * 2.4 - r[1] * 2], to: [w.x + n[0] * 1.7 + r[0] * 3.4, 1.75, w.z + n[1] * 1.7 + r[1] * 3.4], look: [w.x - r[0] * 1.6, 1.85, w.z - r[1] * 1.6], lookTo: [w.x + r[0] * 3.7, 1.85, w.z + r[1] * 3.7], time: 4.2, fov: 44 }, { ease: 0.8 }); await g.sleep(4.4); await g.say([{ s: null, t: 'ثمنطعش جنگال. تحت السابع عشر، الحايط نظيف: شي چان معلّگ هنا هواي بعد ما خلص العيد.' }], { keep: true }); });
          g.clue('hooks', 'الحايط النظيف تحت الجنگال ١٧'); need.delete('hooks');
        } else {
          const R = (n, who, sig, hand) => [`رقم ${n}`, who, { t: sig, hand }];
          const ok = await oddLine(g, { head: 'دفتر التسليم · ليلة ٢٣', odd: 3, rows: [R('١٤', 'بيت سركيس', 'سركيس', 'b'), R('١٥', 'المدرسة', 'ست وردة', 'g'), R('١٦', 'بيت يلدا', 'يلدا', 'b'), R('١٧', 'أنجي', 'جوجو', 'g'), R('١٨', 'الكنيسة', 'شماس توما', 'b')], ask: 'كل واحد وقّع لمن استلم فانوسه. أي سطر مو مضبوط؟', nudges: ['هذا وقّع بنفسه. باوع منو استلم… ومنو وقّع.', 'الاسم اللي بالنص لازم يشبه الاسم اللي بالآخر.', 'فانوس لأنجي، والتوقيع مو توقيعها.'] });
          if (ok) { g.clue('ledger', 'رقم ١٧ «انسلّم» بتوقيع جوجو نفسه'); need.delete('ledger'); await g.say([{ s: 'ryan', m: 'think', t: 'انسلّم. بس منو وقّع… جوجو. مو أنجي.', c: 'close', away: true }, { s: 'hanna', m: 'calm', t: 'خذ الصفحة وياك، ابني. خل يشوفها اللي لازم يشوفها.' }]); }
        }
        show();
      }
      g.goal(null);
    } finally { hooks.remove(); ledger.remove(); for (const t of ['hanna', 'hooks', 'ledger']) g.drop(t); }
  } },
};
const wallSpot = (g) => { const [x, z] = g.spot('market', 0, -8.55); return { x, z, yaw: g.SITES.market.yaw }; };
const wallFront = (g) => g.spot('market', 3.4, -6.7);

/** The storm takes the street's power. Three boxes, one order. */
export const dark = {
  id: 'dark', chapter: 'c1', title: 'انطفت القرية',
  play: { anji: hers.dark, async ryan(g) {
    await g.bring('hanna', { from: 'jojo', bare: true, dye: '#7f9bb0' });
    if (g.dist('ryan', 'market') > 40 || g.me.car) await g.black(async () => { g.park('zefiro', 'market', { shift: 6 }); g.putAt('ryan', 'market', -4, 0, 0); g.putAt('snooki', 'market', -3, 1, 0); g.dogFollow('snooki'); g.settle(g.me.x, g.me.z); });
    g.putAt('hanna', 'market', -6.6, -4.4, 0);
    g.time2(17.7, 'heavy', { now: false });
    g.sky.setRate(0);
    await g.sleep(1.2);
    g.sound.play('boom', { v: 0.7 }); g.cam.shake(1.4);
    world.uPower.value = 0; g.dark = true; g.torch = true; g.cars.zefiro.lamps = true;
    g.sound.song('grey');
    // the three posts of the street nearest the market, far to near
    const [mx, mz] = [g.SITES.market.x, g.SITES.market.z];
    const poles = [...g.cells.plan.cells.values()].flatMap((c) => c.poles).map((p) => ({ ...p, d: Math.hypot(p.x - mx, p.z - mz) })).filter((p) => p.d > 26 && p.d < 130).sort((a, b) => a.d - b.d);
    const pick = [];
    for (const p of poles) if (pick.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 24)) { pick.push(p); if (pick.length === 3) break; }
    const boxes = pick.map((p, i) => { const o = [p.x + Math.cos(p.yaw) * 0.6, p.z - Math.sin(p.yaw) * 0.6]; return { i, x: o[0], z: o[1], on: false, prop: g.prop('switchbox', { x: o[0], z: o[1], yaw: p.yaw, marks: i + 1, on: false }) }; });
    let clock = null;
    try {
      await g.say([
        { s: 'hanna', m: 'worried', t: 'راحت الكهرباء! والعاصفة بعدها ما بدت زين.', c: 'mid' },
        { s: 'ryan', m: 'firm', t: 'وين المفاتيح؟' },
        { s: 'hanna', m: 'worried', t: 'ثلاث صناديق على العواميد، عليهن خطوط: واحد، اثنين، ثلاثة. الكهرباء تجي من بعيد… شغّلهن من الأبعد للأقرب.', g: 'explain' },
        { s: 'hanna', m: 'worried', t: 'إذا غلطت بالترتيب يفصلن كلهن. واستعجل، قبل لا يسد الثلج الشارع.' },
      ]);
      const plain = () => boxes.filter((b) => !b.on).sort((a, b) => b.i - a.i)[0];
      let missed = 0;
      const T = easier(g, 0, 210, 130);
      const late = () => { g.hud.toast('العم حنّا طلع ويا فانوسه: «هناك، هذا هو!»', 'hint', 5000); g.goal('شغّل الصندوق اللي أشّر عليه حنّا', () => { const n = plain(); return n && [n.x, n.z]; }); };
      if (T) clock = timer(g, T, 'العاصفة', late);
      g.goal('رجّع كهرباء السوگ', null, ['الخطوط على كل صندوق تگلك شگد هو بعيد: ثلاثة خطوط يعني الأبعد.', 'ابدي من اللي عليه ثلاث خطوط، وبعدين الاثنين، وبعدين الواحد.', 'النقاط على الخريطة: الأبعد عن السوگ أول.']);
      while (boxes.some((b) => !b.on)) {
        const b = await Promise.race(boxes.filter((x) => !x.on).map((x) => g.use({ id: `box${x.i}`, at: [x.x, x.z], r: 2.2, label: `ارفع المفتاح (${'❘'.repeat(x.i + 1)})` }).then(() => x)));
        for (const x of boxes) g.drop(`box${x.i}`);
        g.sound.play('click');
        await g.sleep(0.25);
        if (b === plain()) { b.on = true; b.prop.set({ on: true }); g.sound.play('pick'); world.uPower.value = [0.12, 0.4, 1][boxes.filter((x) => x.on).length - 1]; } else { missed++; for (const x of boxes) (x.on = false), x.prop.set({ on: false }); world.uPower.value = 0; g.sound.play('hit', { v: 1 }); g.hud.toast(missed > 1 ? 'فصلن كلهن. الأبعد أول: ثلاث خطوط.' : 'طگ! فصلن كلهن. من البعيد للقريب.', 'hint', 4200); }
      }
      clock?.stop();
      g.dark = false; g.torch = false; world.uPower.value = 1;
      g.sound.play('done');
      g.sky.setWeather('snow');
      // what the light shows
      const [wx, wz] = g.spot('market', 17.5, -12);
      const store = g.build((bt, f) => { bt.panel(f, 0, 0, 0.9, 2.1, 1.5, [0.35, 0.25, 0.15], 5, 0.1); }, { x: g.spot('market', 16.53, -12)[0], z: g.spot('market', 16.53, -12)[1], yaw: g.SITES.market.yaw + Math.PI / 2 });
      const lan = g.prop('lantern', { x: g.spot('market', 16.7, -12)[0], z: g.spot('market', 16.7, -12)[1], yaw: 0, on: false, y: g.space.floor(wx, wz) + 1.05, s: 1.2 });
      try {
        g.goal('أكو ضو بشباچ المخزن', [wx, wz], 'المخزن بصفحة الدكاكين، الجهة اليمين.');
        await g.use({ id: 'store', at: [wx, wz], r: 2.4, label: 'باوع من الشباچ' });
        await g.direct(async () => {
          const [ax, az] = g.spot('market', 19.2, -11.4), [lx, lz] = g.spot('market', 16.7, -12);
          g.shot({ from: [ax, 1.6, az], to: [g.spot('market', 18, -11.8)[0], 1.42, g.spot('market', 18, -11.8)[1]], look: [lx, 1.3, lz], time: 4, fov: 40 }, { ease: 0.6 });
          await g.sleep(3);
          await g.say([
            { s: null, t: 'ورا الگزاز، فانوس. فتيلته بيضة، ما انولعت أبد. وعلى قاعدته رقم: ١٧.' },
            { s: 'ryan', m: 'hurt', t: 'هذا إلها. من شتائين… وهو هنا.', c: 'close', away: true },
          ], { keep: true });
        });
        g.clue('lantern', 'الفانوس ١٧ بالمخزن، ما انولع');
        await g.sleep(0.6);
        g.sound.play('starter');
        await g.say([
          { s: 'ryan', m: 'surprise', t: 'منو هناك؟!', c: 'mid', away: true },
          { s: 'hanna', m: 'worried', t: 'هاي سيارة سلام! دا يحمّل المخزن من الباب الوراني. جوجو گال له يودّي كلشي بعيد… هالليلة!', c: 'mid' },
        ]);
        await g.fade(true, 500);
      } finally { store.remove(); lan.remove(); }
    } finally { clock?.stop(); g.dark = false; g.torch = false; world.uPower.value = 1; for (const b of boxes) (b.prop.remove(), g.drop(`box${b.i}`)); g.hud.meter(null); }
  } },
};
