/** After the four chapters: Christmas at the garden house, and the last night of the year up on the lookout. */
import { along, arrive, crouch, open, way } from './kit.js';
import * as together from './both.js';
import * as his from './his.js';
import { createFireworks } from '../world/fireworks.js';

export const feast = {
  id: 'feast', chapter: 'c5', title: 'البيت يضوي', kicker: 'عيد الميلاد',
  play: { ryan: his.feast, async anji(g) {
    await open(g, async () => { together.morning(g); });
    await together.wants(g);
    await g.say([{ s: 'ryan', m: 'smile', t: 'الشجرة عليّ. دقايق وأرجع.' }, { s: 'anji', m: 'smile', t: 'وأني أفضّيلها مكان.' }]);
    g.goal('ادخلي البيت', () => g.spot('garden', 0, -8.6), 'الباب الأزرگ.');
    await g.use({ id: 'door', at: g.spot('garden', 0, -8.8), r: 1.8, label: 'ادخلي' });
    g.sound.play('house');
    await g.black(async () => { g.goIn({ anji: [0, 3.9, Math.PI], husky: [-1.6, 3.4, Math.PI] }); g.dogFollow('husky'); for (const id of ['ryan', 'snooki']) { g.actors[id].follow = null; g.actors[id].space = 'away'; } g.show('zefiro', false); g.cam.recentre(Math.PI); });
    const corner = [g.house.X - 5.0, g.house.Z + 0.5];
    g.goal('فضّي مكان للشجرة', corner, 'المكان بين الموقد والحايط.');
    await g.use({ id: 'room', space: 'home', at: [g.house.X - 5.2, g.house.Z + 0.35], r: 1.5, label: 'فضّي المكان' });
    g.goal(null); await crouch(g, 'anji', 1.2); g.sound.play('door');
    await g.black(async () => { g.time2(12.2, 'after'); g.show('zefiro', true); g.goIn({ anji: [-3.4, 1, 2.2], ryan: [-1.4, 3, Math.PI], snooki: [-0.9, 3.9, Math.PI], husky: [-2.2, 3.4, Math.PI] }); g.dogFollow('snooki'); g.dogFollow('husky'); });
    await Promise.all([g.facing('ryan', 'anji'), g.facing('anji', 'ryan')]);
    await g.say([{ s: 'ryan', m: 'smile', t: 'هاي هي. من السوگ، على ظهر زفيرو. تفوت من الباب، وتبين من الشباچ.', c: 'both' }, { s: 'anji', m: 'smile', t: 'والزينة عليّ.' }]);
    g.goal('زيّني الشجرة اللي جابها ريان', [g.house.X - 5.0, g.house.Z + 0.5], 'المكان الفاضي بين الموقد والحايط.');
    await g.use({ id: 'tree', space: 'home', at: [g.house.X - 5.2, g.house.Z + 0.35], r: 1.5, label: 'زيّني الشجرة' });
    const i = await g.choose(['أحمر وذهبي، مثل زمان', 'ورد أزرق، مثل الحديقة', 'فضة وثلج'], { title: 'شلون تحبينها؟' });
    g.w.home.tree = ['classic', 'roses', 'silver'][i];
    await together.dressed(g);
  } },
};

export const newyear = {
  id: 'newyear', chapter: 'c5', title: 'آخر ليلة بالسنة', kicker: 'راس السنة', manual: true,
  play: { ryan: lastNight, anji: lastNight },
};
/** Each drives up in their own car; the promise each of them hears is the other's, the one they give is theirs. */
async function lastNight(g) {
    const she = g.who === 'anji', car = she ? 'hers' : 'zefiro', other = she ? 'zefiro' : 'hers', mate = she ? 'ryan' : 'anji';
    let fw = null, off = null;
    try {
      const path = way('garden', 'lookout');
      await g.black(async () => {
        g.time2(22.9, 'clear'); g.sky.state.w.cover = 0.85;
        const len = path.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0), 0), [x, z, yaw] = along(path, Math.max(0, len - 900));
        g.putCar(car, x, z, yaw); g.park(other, 'garden', { shift: -9 });
        for (const id of ['ryan', 'anji', 'snooki', 'husky']) g.put(id, x + 2, z, yaw);
        g.dogFollow('snooki'); g.dogFollow('husky');
        await g.enter(g.who, car, 'driver', { quick: true }); await g.enter(mate, car, 'front', { quick: true });
        for (const d of ['snooki', 'husky']) if (!g.actors[d].car) g.dogIn(d, g.cars[car]);
        g.settle(x, z);
      });
      g.sound.song('warm');
      await g.card({ kicker: '٣١ كانون الأول ٢٠٢٦', title: 'آخر ليلة بالسنة', ms: 2400 });
      g.goal('اصعدوا للمطل', 'lookout', ['الطريق اللي يصعد للجبل، شمال القرية.', g.her('اتبع الخط البرتقالي.')]);
      g.safe(g.tell([{ s: 'anji', wait: 5, m: 'smile', t: 'كلها أضوية جوّه. شوف الحديقة، تبين من هنا.' }, { s: 'ryan', wait: 5, m: 'smile', t: 'أعرف. حافظ مكانها.' }, { s: 'anji', wait: 4, m: 'think', t: 'أكو كومات حجار على صفحة الطريق. منو يسويها؟' }, { s: 'ryan', wait: 2.5, m: 'soft', t: 'واحد چان يتعلم يصعد.' }]));
      await arrive(g, 'lookout', { r: 24 });
      if (she && !g.w.memories.includes('cairns-made')) g.w.memories.push('cairns-made'); // she asked, and he told her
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
          { s: 'anji', m: 'calm', t: 'إذا شي ما وصلني، تگلّي. حتى لو چان ثگيل.', wait: 0.4 },
          { s: 'ryan', m: 'calm', t: 'وإذا اختفيت بالسكوت، ادگين الباب.' },
          { s: 'anji', m: 'smile', t: 'أدگه. وأجيب وياي اثنين ينبحون.' },
        ], { keep: true });
      });
      let i = 0;
      if (she) { await g.direct(async () => { behind(); await g.say([{ s: 'ryan', m: 'soft', t: 'أوعدچ بشي واحد: ما أسكت.', wait: 0.5 }], { keep: true }); }); i = await g.choose(['وأني أوعدك: أسأل، ما أتصور.', 'هذا يكفي. الليلة بس نباوع.']); g.w.picks.promise = i === 0; g.w.picks.year = 0; /* on her side he always gives his word, and a letter of his keeps it (play/letters.js) */ } else { i = await g.choose(['أوعدچ بشي واحد: ما أسكت.', 'خلينا بس نباوع الليلة.']); g.w.picks.year = i; }
      await g.direct(async () => {
        behind();
        await g.say(she ? [{ s: 'ryan', m: 'smile', t: i === 0 ? 'تصير صفقة.' : 'بس نباوع.' }] : [{ s: 'anji', m: 'smile', t: i === 0 ? 'هذا يكفي.' : 'حلو. الليلة بس نباوع.' }], { keep: true });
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
        await g.say(she ? [{ s: 'anji', m: 'smile', t: 'كل عام وإنت بخير، ريان.' }, { s: 'ryan', m: 'smile', t: 'وإنتِ بخير. وهنا.', wait: 0.4 }] : [{ s: 'ryan', m: 'smile', t: 'كل عام وإنتِ بخير، أنجي.' }, { s: 'anji', m: 'smile', t: 'وإنت بخير. وهنا.', wait: 0.4 }], { keep: true });
        g.sound.song('still');
        await g.sleep(1.4);
        await g.card({ title: 'أكو ذكريات مو ورانا.', text: 'أكو ذكريات بعدها تنتظر تصير.', kicker: 'Some memories are not behind us. Some are still waiting to become real.', ms: 7500 });
      });
      if (!g.w.memories.includes('newyear')) g.w.memories.push('newyear');
      await g.fade(true, 1100);
    } finally { off?.(); fw?.dispose(); }
}
