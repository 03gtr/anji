/** Chapter 3, «ثقل الكلام». Her side of it: nothing here hurries her, scores her, or asks her to be fine. His is in his.js. */
import { along, crouch, easier, hook, learns, timer, way } from './kit.js';
import * as together from './both.js';
import * as his from './his.js';
import { paper } from '../ui/papers.js';
import { col, K } from '../world/batch.js';

const { card, ticket } = together;

export const weight = {
  id: 'weight', chapter: 'c3', title: 'ثقل الكلام', kicker: 'الفصل الثالث',
  play: { ryan: his.weight, async anji(g) {
    const H = g.house;
    let props = [];
    await g.black(async () => {
      g.time2(17.2, 'snow'); g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
      g.goIn({ anji: [-1.8, 2.8, Math.PI], ryan: [0, 3.9, Math.PI], snooki: [1.6, -3.7, 0], husky: [-2.4, 3.2, 2] });
      g.dogStay('snooki', 'lie'); g.dogFollow('husky');
      props = Object.values(together.found(g)).map((f) => f());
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
        if (c === 'sit') sat = true; else { read.add(c); await things[c].go(); learns(g, c); }
        if (read.size === 2) g.sound.song('grey');
      }
      g.w.picks.read = read.size;
      if (!read.has('ticket') && !read.has('ledger')) await g.say([{ s: 'ryan', m: 'soft', t: 'بس كلمة وحدة: الفانوس إلچ. رقم سبعطعش. چان محجوز باسمچ من البداية.', c: 'both', wait: 0.5 }]); // she may leave the papers; what they say she still hears
      await together.tonight(g);
    } finally { props.forEach((p) => p.remove()); }
  } },
};

/** Out in the snow after her dog: something she can do while the rest has no answer. */
export const prints = {
  id: 'prints', chapter: 'c3', title: { ryan: 'صفحة الجبل', anji: 'أثر بالثلج' },
  play: { ryan: his.prints, async anji(g) {
    const path = way('garden', 'church'), END = 290;
    const [ex, ez, eyaw] = along(path, END);
    const hide = [ex + Math.cos(eyaw) * 4.6, ez - Math.sin(eyaw) * 4.6];
    let trail = null, clock = null, off = null, post = null;
    try {
      await g.black(async () => {
        g.time2(17.9, 'heavy'); g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
        g.putAt('anji', 'garden', 0, 18.4, 0); g.putAt('ryan', 'garden', 1.8, 17, 0); g.putAt('snooki', 'garden', 1.2, 17.6, 0); g.dogFollow('snooki');
        g.put('husky', hide[0], hide[1], eyaw + Math.PI); g.dogStay('husky', 'lie'); g.torch = true;
        g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
        trail = g.build((b) => { const o = trailAt(path, 4); for (let d = 4; d < END; d += 0.62) { const [x, z, yaw] = trailAt(path, d), k = Math.round(d / 0.62) % 2 ? 0.09 : -0.09, px = x + Math.cos(yaw) * k, pz = z - Math.sin(yaw) * k; b.ball(px - o[0], g.space.floor(px, pz) - g.space.floor(o[0], o[1]) + 0.012, pz - o[1], 0.055, 0.012, 0.07, col('#4e5a74'), K.cloth, { seg: 5, lump: 0 }); } }, { x: trailAt(path, 4)[0], z: trailAt(path, 4)[1] });
      });
      g.sound.song('grey');
      await g.facing('ryan', 'anji');
      await g.say([{ s: 'ryan', m: 'firm', t: 'الثلج بعده جديد. أثرها يبين. أني أدور صفحة الجبل، وإنتِ الشارع.' }, { s: 'ryan', m: 'calm', t: 'سنوكي يجي وياچ.' }]);
      g.actors.snooki.follow = { of: 'anji', side: 0.9, back: 0.4, gap: 1.3 };
      g.walkTo('ryan', 'garden', 8, 24, { speed: 3.6 }).then(() => { g.actors.ryan.space = 'away'; }, () => {});
      const T = easier(g, 0, 190, 120);
      let lead = false, found = false;
      const help = () => { if (lead) return; lead = true; g.hud.toast('سنوكي شم الأثر. اتبعيه.', 'hint', 5200); const s = g.actors.snooki; g.sound.play('bark', { deep: true }); s.follow = null; let d = nearest(path, s, END); const go = () => { d = Math.min(END - 4, Math.max(d, nearest(path, g.me, END)) + 13); const [x, z] = trailAt(path, d); return g.walk('snooki', x, z, { speed: 3.4, near: 0.8, timeout: 9 }); }; const run = async () => { while (d < END - 5 && !found) { if (g.dist('snooki', 'anji') < 16) await go(); else await g.sleep(0.4); } }; run().catch(() => {}); g.goal(`اتبعي سنوكي`, () => g.pos('snooki')); };
      g.goal(`لگّي ${g.names('husky')}: اتبعي أثرها`, null, ['آثار جفوفها على حافة الشارع، تبدي من باب الحديقة.', `صفّري (${g.hud.el.classList.contains('is-touch') ? '«نداء»' : 'Q'}). هي ترد عليچ.`, 'امشي ويا الأثر، يمر من يم الحايط.']);
      if (T) clock = timer(g, T, 'الضو يروح', help);
      let barkT = 0;
      off = g.each((dt) => { barkT -= dt; });
      g.onWhistle = () => { if (barkT > 0) return; barkT = 3; const a = Math.atan2(hide[0] - g.me.x, hide[1] - g.me.z) - g.cam.state.yaw; g.sleep(0.9).then(() => { g.sound.play('bark', { pan: -Math.sin(a) }); const d = g.dist('anji', hide); g.hud.toast(d > 160 ? 'نباح بعيد…' : d > 60 ? 'نباح، أقرب.' : 'هنا! قريبة كلش.', 'hint', 2400); }, () => {}); };
      await g.until(() => g.dist('anji', hide) < 7);
      clock?.stop(); clock = null; g.goal('روحي يمها، على كيفچ', hide, ['هي تنتظر، بس تخاف من الركض.', 'امشي على كيفچ. لمن توصلين يمها يطلعلچ «انزلي يمها».']);
      g.sound.play('whine');
      await g.use({ id: 'found', at: hide, r: 2.2, label: 'انزلي يمها' });
      found = true; g.goal(null); g.sound.song('still');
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
      // she tells him, and comes back to the light he put out for her: the call and the gate are the ones he has on his side
      off?.(); off = null; g.onWhistle = null;
      g.goal('دگي على ريان. گوليله لگيتيها', null, 'التلفون بجيبچ.');
      await g.use({ id: 'ring', at: () => g.pos('anji'), r: 3, label: 'دگي على ريان' }); g.goal(null);
      await g.ring('ryan');
      await g.direct(async () => { g.frame('anji', null, 'close'); await g.say([{ s: 'anji', m: 'soft', t: 'لگيتها.', away: true }, { s: 'ryan', m: 'worried', t: 'زينة؟', away: true }, { s: 'anji', m: 'sad', t: 'خايفة. مثلي.', away: true, wait: 0.7 }, { s: 'ryan', m: 'soft', t: 'أجيچ؟', away: true }, { s: 'anji', m: 'soft', t: 'لا. خلينا نمشي شوية. وإنت… خلّي البيت ضاوي.', away: true, wait: 0.5 }, { s: 'ryan', m: 'soft', t: 'ضاوي.', away: true }], { keep: true }); });
      g.hang();
      await g.black(async () => {
        g.time2(18.8, 'snow'); trail?.remove(); trail = null; g.torch = false;
        post = hook(g, g.spot('garden', 2.5, 17.6), { yaw: g.SITES.garden.yaw, on: true });
        const [x, z, yaw] = along(path, 34), [rx, rz] = g.spot('garden', 1.2, 21.4);
        g.put('anji', x, z, yaw + Math.PI); g.put('husky', x + 1, z, yaw + Math.PI); g.put('snooki', x - 1, z, yaw + Math.PI); g.dogFollow('husky');
        for (const id of ['ryan', 'snooki']) g.actors[id].space = 'world'; g.actors.snooki.follow = { of: 'anji', side: 0.9, back: 0.4, gap: 1.3 }; g.actors.ryan.follow = null; g.put('ryan', rx, rz, yaw);
        g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
      });
      g.sound.song('still');
      g.goal('ارجعي للضو', () => g.pos('ryan'), 'فانوس الباب ضاوي، وريان واگف يمه.');
      await g.until(() => g.dist('anji', 'ryan') < 3.2);
      g.goal(null);
      await g.direct(async () => { await Promise.all([g.facing('anji', 'ryan'), g.facing('ryan', 'anji')]); await g.say([{ s: 'anji', m: 'soft', t: 'ضاوي.', c: 'both', wait: 0.5 }, { s: 'ryan', m: 'soft', t: 'ضاوي.', wait: 0.4 }, { s: 'anji', m: 'tired', t: 'أريد أگعد شوية برّه. وحدي.', c: 'mid' }, { s: 'ryan', m: 'soft', t: 'أني جوّه.' }]); });
      await g.fade(true, 700);
    } finally { clock?.stop(); off?.(); g.onWhistle = null; g.torch = false; trail?.remove(); post?.remove(); g.hang(); }
  } },
};
const trailAt = (path, d) => { const [x, z, yaw] = along(path, d), k = 3.7 + Math.sin(d * 0.11) * 0.7; return [x + Math.cos(yaw) * k, z - Math.sin(yaw) * k, yaw]; };
const nearest = (path, a, END) => { let b = 0, bd = 1e9; for (let d = 0; d < END; d += 6) { const [x, z] = along(path, d), q = Math.hypot(x - a.x, z - a.z); if (q < bd) (bd = q), (b = d); } return b; };
