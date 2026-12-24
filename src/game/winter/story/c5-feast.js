/** After the four chapters: Christmas at the garden house, and the last night of the year up on the lookout. */
import { along, arrive, way } from './kit.js';
import { createFireworks } from '../world/fireworks.js';

export const feast = {
  id: 'feast', chapter: 'c5', title: 'البيت يضوي', kicker: 'عيد الميلاد',
  async play(g) {
    await g.black(async () => {
      g.time2(9.6, 'after'); g.setWho('anji'); g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
      g.putAt('anji', 'garden', -1, 1.2, Math.PI); g.putAt('ryan', 'garden', 1.1, 1.4, Math.PI); g.putAt('snooki', 'garden', 2.4, 2.4, Math.PI); g.putAt('husky', 'garden', -2.6, 2.6, Math.PI); g.dogFollow('snooki'); g.dogFollow('husky');
      g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
    });
    g.sound.song('warm');
    await g.card({ kicker: '٢٤ كانون الأول', title: 'البيت يضوي', ms: 2200 });
    await g.facing('anji', 'ryan');
    await g.say([
      { s: 'ryan', m: 'calm', t: 'نمتي؟', c: 'both' },
      { s: 'anji', m: 'tired', t: 'شوية. بعده الموضوع ثگيل، بس مو نفس ثگل البارحة.' },
      { s: 'ryan', m: 'soft', t: 'نگدر نخلي اليوم هادئ. ما لازم نسوي شي.' },
      { s: 'anji', m: 'think', t: 'لا. سنتين وهالبيت ما صار بيه عيد.', c: 'close', wait: 0.4 },
      { s: 'anji', m: 'smile', t: 'أريد شجرة. وأريد ريحة كليچة. وأريد كل واحد منّا يلگى شي ملفوف باسمه، حتى هذني الاثنين.', g: 'open' },
      { s: 'ryan', m: 'smile', t: 'سنوكي سمع كلمة «ملفوف» وصار مهتم.' },
    ]);
    if (!g.w.items.includes('feast-open')) g.w.items.push('feast-open');
    g.goal('ادخلي البيت', () => g.spot('garden', 0, -8.6), 'الباب الأزرگ.');
    await g.use({ id: 'door', at: g.spot('garden', 0, -8.8), r: 1.8, label: 'ادخلي' });
    g.sound.play('house');
    await g.black(async () => { g.goIn({ anji: [0, 3.9, Math.PI], ryan: [0.6, 4.3, Math.PI], snooki: [-0.9, 3.9, Math.PI], husky: [-1.6, 3.4, Math.PI] }); g.dogFollow('snooki'); g.dogFollow('husky'); g.actors.ryan.follow = { of: 'anji', side: 0.9, back: 0.7, gap: 1.5 }; g.cam.recentre(Math.PI); });
    g.goal('حطي الشجرة', [g.house.X - 5.0, g.house.Z + 0.5], 'المكان الفاضي بين الموقد والحايط.');
    await g.use({ id: 'tree', space: 'home', at: [g.house.X - 5.2, g.house.Z + 0.35], r: 1.5, label: 'اختاري الشجرة' });
    const i = await g.choose(['أحمر وذهبي، مثل زمان', 'ورد أزرق، مثل الحديقة', 'فضة وثلج'], { title: 'شلون تحبيها؟' });
    g.w.home.tree = ['classic', 'roses', 'silver'][i];
    g.house.redress(); g.sound.play('done'); g.save();
    await g.direct(async () => {
      g.shot({ from: [g.house.X - 2.4, 1.5, g.house.Z + 2.4], to: [g.house.X - 3, 1.35, g.house.Z + 1.8], look: [g.house.X - 5.6, 1.1, g.house.Z + 0.1], time: 5, fov: 44 }, { ease: 1 });
      await g.sleep(3.4);
      await g.say([{ s: 'anji', m: 'smile', t: 'هسه صار بيت.' }], { keep: true });
    });
    g.hud.toast('من هسه البيت والقرية إلكم. الدفتر (J) بيه تحضيرات العيد.', 'good', 6500);
  },
};

export const newyear = {
  id: 'newyear', chapter: 'c5', title: 'آخر ليلة بالسنة', kicker: 'راس السنة', manual: true,
  async play(g) {
    let fw = null, off = null;
    try {
      const path = way('garden', 'lookout');
      await g.black(async () => {
        g.time2(22.9, 'clear'); g.sky.state.w.cover = 0.85; g.setWho('ryan');
        const len = path.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0), 0), [x, z, yaw] = along(path, Math.max(0, len - 900));
        g.putCar('zefiro', x, z, yaw); g.park('hers', 'garden', { shift: -9 });
        for (const id of ['ryan', 'anji', 'snooki', 'husky']) g.put(id, x + 2, z, yaw);
        g.dogFollow('snooki'); g.dogFollow('husky');
        await g.enter('ryan', 'zefiro', 'driver', { quick: true }); await g.enter('anji', 'zefiro', 'front', { quick: true });
        if (!g.actors.husky.car) g.dogIn('husky', g.cars.zefiro);
        g.settle(x, z);
      });
      g.sound.song('warm');
      await g.card({ kicker: '٣١ كانون الأول ٢٠٢٦', title: 'آخر ليلة بالسنة', ms: 2400 });
      g.goal('اصعدوا للمطل', 'lookout', ['الطريق اللي يصعد للجبل، شمال القرية.', 'اتبع الخط البرتقالي.']);
      g.safe(g.tell([{ s: 'anji', wait: 5, m: 'smile', t: 'كلها أضوية جوّه. شوف الحديقة، تبين من هنا.' }, { s: 'ryan', wait: 5, m: 'smile', t: 'أعرف. حافظ مكانها.' }, { s: 'anji', wait: 4, m: 'think', t: 'أكو كومات حجار على صفحة الطريق. منو يسويها؟' }, { s: 'ryan', wait: 2.5, m: 'soft', t: 'واحد چان يتعلم يصعد.' }]));
      await arrive(g, 'lookout', { r: 24 });
      await g.black(async () => {
        const L = g.SITES.lookout;
        g.sky.setHour(23.9);
        const put = (id, x, z, yaw) => g.put(id, L.x + x, L.z + z, yaw);
        put('ryan', -0.62, 7.9, 0); put('anji', 0.62, 7.9, 0); put('snooki', -1.9, 7.4, 0); put('husky', 1.9, 7.5, 0); g.dogStay('snooki', 'sit'); g.dogStay('husky', 'sit');
      });
      const L = g.SITES.lookout, y = g.space.floor(L.x, L.z + 7.9);
      const behind = (ease = 1.2) => g.shot({ abs: true, from: [L.x + 2.6, y + 2.5, L.z + 2.4], to: [L.x + 1.5, y + 2.9, L.z + 1.4], look: [L.x - 3, y - 1.6, L.z + 30], time: 16, fov: 50 }, { ease });
      fw = createFireworks(g.scene, { tier: g.tier, onBurst: (p, c) => { g.sky.flash(c, 0.9); g.sound.play('boom', { v: 0.55, pan: Math.max(-1, Math.min(1, (L.x - p.x) / 160)) }); } });
      off = g.each((dt) => fw.update(dt, g.stage.heightPx));
      await g.direct(async () => {
        behind(0);
        await g.sleep(2);
        await g.say([
          { s: 'anji', m: 'soft', t: 'تعرف شنو أريد من السنة الجاية؟' },
          { s: 'ryan', m: 'calm', t: 'گولي.' },
          { s: 'anji', m: 'calm', t: 'إذا شي ما وصلني، تگولي. حتى لو چان ثگيل.', wait: 0.4 },
          { s: 'ryan', m: 'calm', t: 'وإذا اختفيت بالسكوت، ادگين الباب.' },
          { s: 'anji', m: 'smile', t: 'أدگه. وأجيب وياي اثنين ينبحون.' },
        ], { keep: true });
      });
      const i = await g.choose(['أوعدچ بشي واحد: ما أسكت.', 'خلينا بس نباوع الليلة.']);
      g.w.picks.year = i;
      await g.direct(async () => {
        behind();
        await g.say(i === 0 ? [{ s: 'anji', m: 'smile', t: 'هذا يكفي.' }] : [{ s: 'anji', m: 'smile', t: 'حلو. الليلة بس نباوع.' }], { keep: true });
        g.sound.song(null);
        for (const [a, b] of [['snooki', 'husky']]) (g.actors[a].h.lookAt(null), g.actors[b].h.mood(1));
        for (let n = 10; n > 0; n--) { g.hud.place(n.toLocaleString('ar-IQ'), true); g.sound.play(n > 3 ? 'tick' : 'pick'); g.actors.anji.h.talk(n < 6); g.actors.ryan.h.talk(n < 6); await g.sleep(1); }
        g.actors.anji.h.talk(false); g.actors.ryan.h.talk(false);
        g.sky.setHour(0.01);
        g.sound.song('feast'); g.sound.play('bell');
        g.hud.place('٢٠٢٧', true);
        for (const id of ['ryan', 'anji']) g.actors[id].h.feel({ smile: 0.85, squint: 0.35, browUp: 0.35 });
        const wide = [0.4, 1, 1.4, 2.1, 2.5, 3.2, 4, 4.3, 5.2, 6, 6.6, 7.1, 8, 8.8, 9.3, 9.6, 10.6, 11.4, 12, 12.4, 12.7, 13];
        const t0 = g.time;
        let k = 0, seen = 0;
        while (g.time - t0 < 15) {
          while (k < wide.length && g.time - t0 > wide[k]) { k++; const a = (Math.random() - 0.5) * 1.5; fw.launch(L.x + Math.sin(a) * 170 - 10, y + 22 + Math.random() * 42, L.z + 150 + Math.cos(a) * 60); g.sound.play('rocket', { pan: -a }); }
          const t = g.time - t0;
          if (seen === 0 && t > 2.4) { seen = 1; for (const d of ['snooki', 'husky']) g.actors[d].h.stance('stand'); g.sound.play('bark', { deep: true }); g.shot({ abs: true, from: [L.x + 1.9, y + 1.5, L.z + 10.9], look: [L.x, y + 1.42, L.z + 7.9], fov: 40 }, { ease: 1.2 }); for (const id of ['ryan', 'anji']) { const v = g.headOf(id).clone(); v.set(L.x - 8, y + 16, L.z + 70); g.actors[id].h.lookAt(v); } }
          if (seen === 1 && t > 6) { seen = 2; g.actors.anji.h.lookAt(g.headOf('ryan')); g.actors.ryan.h.lookAt(g.headOf('anji')); g.dogStay('snooki', 'sit'); g.actors.husky.h.stance('bow'); }
          if (seen === 2 && t > 8.4) { seen = 3; behind(2); g.actors.anji.h.lookAt(null); g.actors.ryan.h.lookAt(null); }
          await g.sleep(0.1);
        }
        await g.say([{ s: 'ryan', m: 'smile', t: 'كل عام وإنتِ بخير، أنجي.' }, { s: 'anji', m: 'smile', t: 'وإنت بخير. وهنا.', wait: 0.4 }], { keep: true });
        g.sound.song('still');
        await g.sleep(1.4);
        await g.card({ title: 'أكو ذكريات مو ورانا.', text: 'أكو ذكريات بعدها تنتظر تصير.', kicker: 'Some memories are not behind us. Some are still waiting to become real.', ms: 7500 });
      });
      if (!g.w.memories.includes('newyear')) g.w.memories.push('newyear');
      await g.fade(true, 1100);
    } finally { off?.(); fw?.dispose(); }
  },
};
