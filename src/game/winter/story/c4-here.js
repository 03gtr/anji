/** Chapter 4, «أني هنا»: he sits down beside her. The rest is hers to say, or not to. */
import { benchSpot, sitOn, standUp } from './kit.js';

export const here = {
  id: 'here', chapter: 'c4', title: 'أني هنا', kicker: 'الفصل الرابع',
  async play(g) {
    let lan = null;
    const waits = g.self === 'anji'; // on her device she is the one who sits there, and he comes by himself
    try {
      await g.black(async () => {
        g.time2(19.4, 'snow'); g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
        g.setWho('ryan'); g.split = waits; g.putAt('ryan', 'garden', 0.6, -5.4, 0); g.putAt('snooki', 'garden', 1.6, -5.6, 0); g.dogFollow('snooki');
        g.putAt('anji', 'garden', -5, 10, 0); await sitOn(g, 'anji', 'path', 1, { walk: false }); g.actors.anji.h.feel({ sad: 0.7 });
        const [hx, hz, hy] = benchSpot('path', 1); g.put('husky', hx + Math.sin(hy) * 0.95 + 0.5, hz + Math.cos(hy) * 0.95, hy + Math.PI); g.dogStay('husky', 'lie');
        g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
      });
      g.sound.song(null);
      await g.card({ kicker: 'الفصل الرابع', title: 'أني هنا', ms: 2200 });
      const seat = benchSpot('path', -1);
      if (waits) { const free = g.hold(); try { await g.sleep(5); } finally { free(); } } // she stays where she sits
      else {
      g.goal('أنجي على الدچة', [seat[0], seat[1]], 'الدچة يم ممر الحديقة. روح واگعد يمها، بس.');
      await g.use({ id: 'sit', at: [seat[0] + Math.sin(seat[2]) * 0.8, seat[1] + Math.cos(seat[2]) * 0.8], r: 2.1, label: 'اگعد يمها' });
      g.goal(null);
      }
      await g.direct(async () => {
        const wide = () => { const [x, z] = g.spot('garden', -0.6, 10.6), [tx, tz] = g.spot('garden', -5.4, 9.5); g.shot({ abs: true, from: [x, g.space.height(x, z) + 1.35, z], to: [x - (x - tx) * 0.16, g.space.height(x, z) + 1.25, z - (z - tz) * 0.16], look: [tx, g.space.height(tx, tz) + 0.95, tz], time: 16, fov: 38 }, { ease: 1.4 }); };
        wide();
        g.dogStay('snooki', 'sit');
        await sitOn(g, 'ryan', 'path', -1);
        g.actors.snooki.goal = null; const [hx, hz, hy] = benchSpot('path', -1); g.walk('snooki', hx + Math.sin(hy) * 1.05, hz + Math.cos(hy) * 1.05, { near: 0.35, timeout: 6 }).then(() => g.dogStay('snooki', 'lie'), () => {});
        await g.sleep(4.5);
      });
      const i = await g.choose(['(ابقى ساكت)', 'أنجي…']);
      g.w.picks.silence = i === 0;
      g.sound.song('still');
      await g.direct(async () => {
        await g.sleep(i === 0 ? 5 : 1.2);
        if (i === 0) await g.say([{ s: 'anji', m: 'sad', t: 'أحسن شي سويته هسه، إنك ما گلت شي.', wait: 0.6 }], { keep: true });
        close('ryan', 'anji');
        await g.say([{ s: 'ryan', m: 'soft', t: 'لا تزعلين من كل اللي صار، حبيبتي. مو كل شخص يحچي يعرف شنو ممكن تسوي كلماته بحياة الآخرين.' }, { s: 'ryan', m: 'calm', t: 'بس أريدج تعرفين شغلة… لا تهتمين لكل هالأشياء. أني وياج بكل لحظة، وما أريد الماضي ياخذ من عدنا الأيام الجاية.', wait: 0.5 }], { keep: true });
        close('anji', 'ryan');
        await g.say([{ s: 'anji', m: 'sad', t: 'بس تمنيت لو عرفنا الحقيقة من البداية.', wait: 1.2 }], { keep: true });
        close('ryan', 'anji');
        await g.say([{ s: 'ryan', m: 'soft', t: 'وأني هم تمنيت. بس مهما تأخرنا بفهم الحقيقة، نكدر نختار شلون نعيش من هسه.', wait: 0.8 }], { keep: true });
        await g.sleep(1.8);
        close('anji', 'ryan');
        await g.say([{ s: 'anji', m: 'tired', t: 'ما راح أصير زينة الليلة.', wait: 0.4 }], { keep: true });
        close('ryan', 'anji');
        await g.say([{ s: 'ryan', m: 'soft', t: 'محد طلب.' }], { keep: true });
        await g.sleep(1.4);
        close('anji', 'ryan');
        await g.say([{ s: 'anji', m: 'soft', t: 'بس الفانوس… أريد أشوفه ضاوي.', wait: 0.6 }], { keep: true });
        await Promise.all([standUp(g, 'ryan'), standUp(g, 'anji')]);
      });
      // into the winter garden, side by side
      const [px, pz] = g.spot('garden', -12.3, -5.4), y = g.space.floor(px, pz);
      lan = g.prop('lantern', { x: px, z: pz, y: y + 1.68, yaw: g.SITES.garden.yaw + 0.3, on: false, s: 1.25 });
      g.split = false;
      if (!waits) g.actors.anji.follow = { of: 'ryan', side: -0.75, back: 0, gap: 0.7 }; g.dogFollow('snooki'); g.dogFollow('husky');
      g.goal('امشوا للعريشة', [px, pz], 'العريشة بآخر الحديقة، صفحة البيت. الفانوس معلّگ بيها.');
      g.pace = 0.8;
      await g.until(() => g.dist('ryan', [px, pz]) < 3.4 && g.dist('anji', [px, pz]) < 5);
      g.actors.anji.follow = null;
      const side = (k) => g.spot('garden', -12.3 + k * 0.85, -4.75);
      const hers = () => g.walk('anji', ...side(1), { near: 0.2, timeout: 6 }).then(() => g.face('anji', px, pz, 0.4), () => {});
      if (!waits) hers();
      await g.use({ id: 'light', at: [px, pz], r: 2.8, label: 'شعلوه سوة' });
      g.goal(null);
      await g.direct(async () => {
        await Promise.all([g.walk('ryan', ...side(-1), { near: 0.2, timeout: 6 }), waits ? hers() : null]);
        g.face('anji', px, pz, 0.4); await g.face('ryan', px, pz, 0.4);
        const [cx, cz] = g.spot('garden', -12.3, -1.7);
        g.shot({ abs: true, from: [cx, y + 1.55, cz], look: [px, y + 1.72, pz], fov: 42 }, { ease: 1.4 });
        await g.sleep(1.5);
        const hand = g.headOf('anji').clone(); hand.set(px, y + 1.86, pz);
        g.actors.ryan.h.reach({ hand: 'R', point: hand }); g.actors.anji.h.reach({ hand: 'L', point: hand });
        await g.sleep(1.1);
        lan.set({ on: true }); g.sound.play('clue'); g.sound.song('warm');
        for (const id of ['ryan', 'anji']) (g.actors[id].h.reach(null), g.actors[id].h.lookAt(hand));
        g.actors.anji.h.feel({ sad: 0.2, smile: 0.25 }); g.actors.ryan.h.feel({ smile: 0.4 });
        g.sky.setWeather('after');
        await g.sleep(2.6);
        await g.say([{ s: 'anji', m: 'soft', t: 'سبعطعش.' }, { s: 'ryan', m: 'smile', t: 'تأخر شوية.', wait: 0.5 }, { s: 'anji', m: 'smile', t: 'شتائين. أكثر من خمس دقايق.', wait: 0.4 }], { keep: true });
        const [ux, uz] = g.spot('garden', -7, 9), [tx, tz] = g.spot('garden', -10, -8);
        g.shot({ abs: true, from: [cx, y + 2, cz], to: [ux, y + 6.5, uz], look: [px, y + 1.5, pz], lookTo: [tx, y + 1.5, tz], time: 9, fov: 46 }, { ease: 0 });
        await g.sleep(4.5);
        await g.card({ kicker: 'Some lies destroy futures. But they don’t get to decide our tomorrow.', title: 'أكو كذبات تهدم مستقبل.', text: 'بس مو هي اللي تقرر باچرنا.', ms: 6000 });
      });
      if (!g.w.memories.includes('lantern17')) g.w.memories.push('lantern17');
      await g.fade(true, 900);
    } finally { lan?.remove(); g.pace = 1; }
    function close(a, b) { const A = g.headOf(a), B = g.headOf(b), dx = A.x - B.x, dz = A.z - B.z, l = Math.hypot(dx, dz) || 1, y = g.SITES.garden.yaw + Math.PI / 2, fx = Math.sin(y), fz = Math.cos(y); g.shot({ abs: true, from: [A.x + fx * 1.25 - (dx / l) * 0.55, A.y + 0.03, A.z + fz * 1.25 - (dz / l) * 0.55], look: [A.x, A.y - 0.06, A.z], fov: 33 }, { ease: 1.1 }); }
  },
};
