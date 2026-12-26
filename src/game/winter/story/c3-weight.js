/** Chapter 3, «ثقل الكلام»: the player is Anji. Nothing here hurries her, scores her, or asks her to be fine. */
import { along, crouch, easier, sitAt, standUp, timer, way } from './kit.js';
import { paper } from '../ui/papers.js';
import { ticket } from './c1-old-story.js';
import { card } from './c2-two-years.js';
import { col, K } from '../world/batch.js';

export const weight = {
  id: 'weight', chapter: 'c3', title: 'ثقل الكلام', kicker: 'الفصل الثالث',
  async play(g) {
    const H = g.house;
    let props = [];
    await g.black(async () => {
      g.time2(17.2, 'snow'); g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
      g.goIn({ anji: [-1.8, 2.8, Math.PI], ryan: [0, 3.9, Math.PI], snooki: [1.6, -3.7, 0], husky: [-2.4, 3.2, 2] });
      g.setWho('anji'); g.dogStay('snooki', 'lie'); g.dogFollow('husky');
      props = [
        g.build((b, f) => { b.box(f, 0, 0, 0.14, 0.2, 0, 0.004, col('#efe5cf'), K.cloth); }, { x: H.X - 0.95, z: H.Z + 0.4, y: 0.772, yaw: 0.3, space: 'home' }),
        g.build((b, f) => { b.box(f, 0, 0, 0.24, 0.32, 0, 0.02, col('#27406b'), K.cloth); b.box(f, 0, 0, 0.22, 0.3, 0.02, 0.026, col('#e6dcc4'), K.cloth); }, { x: H.X - 0.1, z: H.Z + 0.42, y: 0.772, yaw: -0.2, space: 'home' }),
        g.prop('lantern', { x: H.X - 3.6, z: H.Z + 1.9, y: 0.4, yaw: 0.4, on: false, space: 'home', s: 1.1 }),
        g.build((b, f) => { b.box(f, 0, 0, 0.13, 0.09, 0, 0.005, col('#f3ecdc'), K.cloth); }, { x: H.X - 3.2, z: H.Z + 1.95, y: 0.402, yaw: 0.8, space: 'home' }),
      ];
      g.cam.mode('walk', { time: 0 }); g.cam.recentre(Math.PI);
    });
    try {
      g.sound.song('still');
      await g.card({ kicker: 'الفصل الثالث', title: 'ثقل الكلام', ms: 2200 });
      await g.facing('ryan', 'anji');
      await g.say([
        { s: 'ryan', m: 'calm', t: 'جبتلچ كل اللي لگيته. ما رتبته، وما راح أفسّره لچ.', c: 'both' },
        { s: 'ryan', m: 'soft', t: 'اقري اللي تريدين، بالوقت اللي تريدين. ولو ما تريدين هسه، يبقى هنا.' },
        { s: 'anji', m: 'worried', t: 'وجهك يگول شي ثگيل.', c: 'close' },
        { s: 'ryan', m: 'calm', t: 'إي. ثگيل.', c: 'close' },
      ]);
      const read = new Set();
      const P = (x, z) => [H.X + x, H.Z + z];
      const things = {
        ticket: { at: P(-1.0, 0.95), label: 'الوصل', go: async () => { await paper(g, { ...ticket, ok: 'رجّعيه' }); await g.say([{ s: 'anji', m: 'surprise', t: 'هذا اسمي.', c: 'close', away: true }]); } },
        ledger: { at: P(0.2, 0.95), label: 'صفحة الدفتر', go: async () => { await paper(g, { head: 'دفتر التسليم · ليلة ٢٣', rows: [['رقم ١٧', 'أنجي'], ['استلم', 'جوجو']], ok: 'رجّعيها' }); await g.say([{ s: 'anji', m: 'think', t: 'ما استلمت شي. وهو يعرف إني ما استلمت شي.', c: 'close', away: true }]); } },
        lantern: { at: P(-4.1, 1.35), label: 'الفانوس', go: async () => { await crouch(g, 'anji', 1.4); await g.say([{ s: null, t: 'النحاس بارد. الفتيلة بيضة، مثل يوم انصنعت.' }, { s: 'anji', m: 'sad', t: 'سنتين وهو ينتظر أحد يشعله.', c: 'close', away: true }]); } },
        card: { at: P(-3.1, 1.35), label: 'الكارت', go: async () => { await paper(g, { ...card, ok: 'اطويه' }); await g.say([{ s: 'anji', m: 'hurt', t: '…', c: 'close', away: true, wait: 1.2 }]); } },
      };
      let sat = false;
      while (!sat) {
        const left = Object.keys(things).filter((k) => !read.has(k));
        g.goal(left.length ? 'شوفي اللي تريدين، أو اگعدي' : 'اگعدي', left.length ? null : P(-3.1, 3.2), left.length ? 'أوراق على الطاولة، وفانوس وكارت يم القنفة. وماكو شي لازم.' : 'القنفة الزرگة.');
        const c = await Promise.race([
          ...left.map((k) => g.use({ id: `t-${k}`, space: 'home', at: things[k].at, r: 0.95, label: things[k].label }).then(() => k)),
          g.use({ id: 't-sit', space: 'home', at: P(-3.1, 3.05), r: 0.85, label: read.size ? 'اگعدي' : 'مو هسه. اگعدي شوية' }).then(() => 'sit'),
        ]);
        for (const k of [...Object.keys(things), 'sit']) g.drop(`t-${k}`);
        if (c === 'sit') sat = true; else { read.add(c); await things[c].go(); }
        if (read.size === 2) g.sound.song('grey');
      }
      g.w.picks.read = read.size;
      g.goal(null);
      g.sound.song(null);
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
        g.shot({ from: [H.X - 2.85, 1.12, H.Z + 2.75], look: [H.X - 3.15, 1.12, H.Z + 3.7], fov: 34 }, { ease: 1.6 });
        await g.sleep(1.6);
        await g.say([{ s: 'anji', m: 'hurt', t: 'هذا الشي يحزنني…', away: true }], { keep: true });
        await g.sleep(3);
      });
      const i = await g.choose(['ابقى. بس لا تحچي.', 'أريد أبقى وحدي شوية.', 'ما أعرف شنو أحس.']);
      g.w.picks.weight = i;
      await g.direct(async () => {
        g.shot({ from: [H.X - 2.1, 1.3, H.Z + 1.2], look: [H.X - 3.6, 0.95, H.Z + 3.6], fov: 42 }, { ease: 1.4 });
        await g.say([[{ s: 'ryan', m: 'soft', t: 'باقي.' }], [{ s: 'ryan', m: 'soft', t: 'أني برّه، بالحديقة. الباب مو مسدود.' }], [{ s: 'ryan', m: 'soft', t: 'مو لازم تعرفين اليوم.' }]][i], { keep: true });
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
    } finally { props.forEach((p) => p.remove()); }
  },
};

/** Out in the snow after her dog: something she can do while the rest has no answer. */
export const prints = {
  id: 'prints', chapter: 'c3', title: 'أثر بالثلج',
  async play(g) {
    const path = way('garden', 'church'), END = 290;
    const [ex, ez, eyaw] = along(path, END);
    const hide = [ex + Math.cos(eyaw) * 4.6, ez - Math.sin(eyaw) * 4.6];
    let trail = null, clock = null, off = null;
    try {
      await g.black(async () => {
        g.time2(17.9, 'heavy'); g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
        g.putAt('anji', 'garden', 0, 18.4, 0); g.setWho('anji'); g.putAt('ryan', 'garden', 1.8, 17, 0); g.putAt('snooki', 'garden', 1.2, 17.6, 0); g.dogFollow('snooki');
        g.put('husky', hide[0], hide[1], eyaw + Math.PI); g.dogStay('husky', 'lie'); g.torch = true;
        g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
        trail = g.build((b) => { const o = trailAt(path, 4); for (let d = 4; d < END; d += 0.62) { const [x, z, yaw] = trailAt(path, d), k = Math.round(d / 0.62) % 2 ? 0.09 : -0.09, px = x + Math.cos(yaw) * k, pz = z - Math.sin(yaw) * k; b.ball(px - o[0], g.space.floor(px, pz) - g.space.floor(o[0], o[1]) + 0.012, pz - o[1], 0.055, 0.012, 0.07, col('#4e5a74'), K.cloth, { seg: 5, lump: 0 }); } }, { x: trailAt(path, 4)[0], z: trailAt(path, 4)[1] });
      });
      g.sound.song('grey');
      await g.facing('ryan', 'anji');
      await g.say([{ s: 'ryan', m: 'firm', t: 'الثلج بعده جديد. أثرها يبين. أني أدور صفحة الجبل، وإنتِ الشارع.' }, { s: 'ryan', m: 'calm', t: 'سنوكي يجي وياچ.' }]);
      g.actors.snooki.follow = { of: 'anji', side: 0.9, back: 0.4, gap: 1.3 };
      if (g.who === 'ryan') g.unseen = true; // he is on the other side of the hill from here on
      else g.walkTo('ryan', 'garden', 8, 24, { speed: 3.6 }).then(() => { g.actors.ryan.space = 'away'; }, () => {});
      const T = easier(g, 0, 190, 120);
      let lead = false;
      const help = () => { if (lead) return; lead = true; g.hud.toast('سنوكي شم الأثر. اتبعيه.', 'hint', 5200); const s = g.actors.snooki; g.sound.play('bark', { deep: true }); s.follow = null; let d = nearest(path, s, END); const go = () => { d = Math.min(END - 4, Math.max(d, nearest(path, g.me, END)) + 13); const [x, z] = trailAt(path, d); return g.walk('snooki', x, z, { speed: 3.4, near: 0.8, timeout: 9 }); }; const run = async () => { while (d < END - 5) { if (g.dist('snooki', 'anji') < 16) await go(); else await g.sleep(0.4); } }; run().catch(() => {}); g.goal(`اتبعي سنوكي`, () => g.pos('snooki')); };
      g.goal(`لگّي ${g.names('husky')}: اتبعي أثرها`, null, ['آثار جفوفها على حافة الشارع، تبدي من باب الحديقة.', `صفّري (${g.hud.el.classList.contains('is-touch') ? '«نداء»' : 'Q'}). هي ترد عليچ.`, 'امشي ويا الأثر، يمر من يم الحايط.']);
      if (T) clock = timer(g, T, 'الضو يروح', help);
      let barkT = 0;
      off = g.each((dt) => { barkT -= dt; });
      g.onWhistle = () => { if (barkT > 0) return; barkT = 3; const a = Math.atan2(hide[0] - g.me.x, hide[1] - g.me.z) - g.cam.state.yaw; g.sleep(0.9).then(() => { g.sound.play('bark', { pan: -Math.sin(a) }); const d = g.dist('anji', hide); g.hud.toast(d > 160 ? 'نباح بعيد…' : d > 60 ? 'نباح، أقرب.' : 'هنا! قريبة كلش.', 'hint', 2400); }, () => {}); };
      await g.until(() => g.dist('anji', hide) < 7);
      clock?.stop(); clock = null; g.goal('روحي يمها، على كيفچ', hide, ['هي تنتظر، بس تخاف من الركض.', 'امشي على كيفچ. لمن توصلين يمها يطلعلچ «انزلي يمها».']);
      g.sound.play('whine');
      await g.use({ id: 'found', at: hide, r: 2.2, label: 'انزلي يمها' });
      g.goal(null); g.sound.song('still');
      await g.direct(async () => {
        const a = g.actors.anji, d = g.actors.husky;
        await g.facing('anji', 'husky');
        a.h.pose('crouch', { time: 0.6 });
        d.h.stance('sit'); g.facing('husky', 'anji');
        const sx = a.x - d.x, sz = a.z - d.z, l = Math.hypot(sx, sz) || 1;
        g.shot({ abs: true, from: [(a.x + d.x) / 2 + (sz / l) * 2.3, a.y + 0.95, (a.z + d.z) / 2 - (sx / l) * 2.3], look: [(a.x + d.x) / 2, a.y + 0.62, (a.z + d.z) / 2], fov: 40 }, { ease: 1.1 });
        await g.sleep(1.4);
        d.h.stance('paw'); d.h.mood(0.8);
        await g.say([
          { s: 'anji', m: 'soft', t: 'خفتي من الصوت؟', to: 'husky' },
          { s: 'anji', m: 'sad', t: 'حتى أني.', to: 'husky', wait: 1.1 },
          { s: 'anji', m: 'soft', t: 'يلا. البيت بعده ضاوي.', to: 'husky', wait: 0.9 },
        ], { keep: true });
        a.h.pose('stand', { time: 0.6 }); g.dogFollow('husky');
        await g.sleep(0.8);
      });
      await g.fade(true, 700);
    } finally { clock?.stop(); off?.(); g.onWhistle = null; g.torch = false; trail?.remove(); }
  },
};
const trailAt = (path, d) => { const [x, z, yaw] = along(path, d), k = 3.7 + Math.sin(d * 0.11) * 0.7; return [x + Math.cos(yaw) * k, z - Math.sin(yaw) * k, yaw]; };
const nearest = (path, a, END) => { let b = 0, bd = 1e9; for (let d = 0; d < END; d += 6) { const [x, z] = along(path, d), q = Math.hypot(x - a.x, z - a.z); if (q < bd) (bd = q), (b = d); } return b; };
