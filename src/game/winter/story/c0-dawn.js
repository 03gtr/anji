/**
 * «قبل الفجر»: the months nobody saw. A man, a road uphill, a dog who waits for him. Nothing is explained: he gets a
 * little further each morning, and lays a stone where he stopped. The light he climbs to see is lit by her, on the same
 * three mornings, on her side of the chapter (hers.js); neither knows of the other.
 */
import { along, looked, teach, walked, way } from './kit.js';
import { dawn as hers } from './hers.js';

export const dawn = {
  id: 'dawn', chapter: 'c0', title: { ryan: 'قبل الفجر', anji: 'ضو الحديقة' },
  play: { anji: hers, async ryan(g) {
    const road = way('lookout', 'garden');
    const DAYS = [
      { from: 168, to: 116, hour: 5.3, weather: 'cloudy', breath: 15, stones: 2, card: 'أول فجر', end: 'اليوم… لهنا.' },
      { from: 112, to: 58, hour: 5.8, weather: 'snow', breath: 21, stones: 3, card: 'بعد أسابيع', end: 'أبعد من البارحة.' },
      { from: 56, to: 4, hour: 6.2, weather: 'clear', breath: 34, stones: 5, card: 'فجر من الفجور', end: null },
    ];
    const cairns = [];
    for (const [n, d] of DAYS.entries()) {
      const [x, z, yaw] = along(road, d.from), [tx, tz] = along(road, d.to);
      await g.black(async () => {
        g.time2(d.hour, d.weather);
        for (const c of ['zefiro', 'hers']) g.show(c, false);
        g.actors.anji.space = g.actors.husky.space = 'away';
        g.setWho('ryan');
        g.put('ryan', x, z, yaw + Math.PI); g.put('snooki', x + 1, z + 0.5, yaw + Math.PI);
        g.dogFollow('snooki'); g.actors.snooki.follow.gap = 1;
        g.cam.mode('walk', { yaw: yaw + Math.PI, time: 0 }); g.cam.recentre(yaw + Math.PI);
        for (let i = 0; i < n; i++) if (!cairns[i]) { const q = spot(road, DAYS[i].to); cairns[i] = g.prop('cairn', { x: q[0], z: q[1], n: DAYS[i].stones }); }
        g.settle(x, z);
        g.pace = 0.84;
        await g.sleep(0.05);
      });
      g.sound.song(n === 2 ? 'still' : null);
      await g.card({ kicker: d.card, title: n === 0 ? 'قبل الفجر' : '', text: n === 0 ? 'ريان، قبل هذا الشتا بهواي' : '', ms: n === 0 ? 2600 : 1500 });
      if (n === 0) teach(g, ['walk', walked(g)], ['look', looked(g)]);
      g.goal(n === 2 ? 'اصعد للمطل' : 'اصعد درب المطل، شگد ما تگدر', [tx, tz], ['لمن يخلص النَفَس، أوگف. سنوكي ينتظر.', 'على كيفك. الركض يخلّص النَفَس أسرع.']);
      // breath: spent by climbing, given back by standing still
      let breath = 1, spent = false, rested = 0;
      const off = g.each((dt) => {
        if (g.busy || g.paused) return;
        const a = g.me, moving = (a.real ?? a.v) > 0.3;
        breath = Math.min(1, Math.max(0, breath + dt * (moving ? -(a.v > 2 ? 2.4 : 1) / d.breath : 0.17)));
        if (breath <= 0 && !spent) { spent = true; rested++; a.h.pose('heavy', { time: 0.6 }); const s = g.actors.snooki; s.follow.gap = 0.8; s.think = 0.4; g.sound.play('whine'); }
        if (spent && breath > 0.45) { spent = false; a.h.pose('stand', { time: 0.7 }); g.actors.snooki.follow.gap = 1.2; }
        g.pace = spent ? 0.0001 : 0.55 + 0.3 * breath;
        g.hud.meter({ label: spent ? 'نَفَس…' : 'النَفَس', value: breath, tone: spent ? 'bad' : '' });
      });
      try { await g.until(() => g.dist('ryan', [tx, tz]) < (n === 2 ? 5 : 3.4)); } finally { off(); g.hud.meter(null); g.pace = 0.84; }
      g.me.h.pose('stand', { time: 0.6 });
      const q = spot(road, d.to);
      g.goal(n === 2 ? 'حط آخر حجارة' : 'حط حجارة اليوم', q, null);
      let laid = false; if (n === 0) teach(g, ['act', () => laid]);
      await g.use({ id: 'stone', at: q, r: 2.4, label: 'حط حجارة' }); laid = true;
      g.goal(null);
      await g.direct(async () => {
        const a = g.me;
        await g.face('ryan', q[0], q[1], 0.4);
        g.shot({ from: [q[0] + 1.9, 0.75, q[1] + 1.5], look: [q[0], 0.35, q[1]], fov: 40 }, { ease: 0.9 });
        a.h.pose('crouch', { time: 0.5 }); await g.sleep(0.9);
        g.sound.play('step', { on: 'stone' });
        cairns[n] = g.prop('cairn', { x: q[0], z: q[1], n: d.stones });
        await g.sleep(1.3); a.h.pose('stand', { time: 0.6 }); await g.sleep(0.6);
        if (d.end) await g.say([{ s: 'ryan', m: 'tired', t: d.end, c: 'close', wait: 0.3, away: true }]);
      });
    }
    // the top
    await g.direct(async () => {
      const L = g.SITES.lookout;
      await g.walk('ryan', L.x - 5, L.z + 6.5, { timeout: 12 });
      await g.face('ryan', 0, 300, 0.7);
      g.dogStay('snooki', 'sit');
      const a = g.me, back = [a.x + 3.2, 1.95, a.z - 4.4];
      g.shot({ from: back, to: [a.x + 2.2, 1.8, a.z - 3.1], look: [a.x - 60, -14, a.z + 90], time: 14, fov: 50 }, { ease: 1.6 });
      g.sky.setRate(0.035);
      await g.sleep(3.4);
      await g.say([
        { s: 'ryan', m: 'calm', t: 'يمكن أنجي شافت سكوتي… وگالت: كمّل طريقه.', away: true },
        { s: 'ryan', m: 'soft', t: 'وما شافت إني كل فجر أصعد لهنا، علمود أشوف ضو الحديقة.', away: true, wait: 0.8 },
      ], { keep: true });
      g.sky.setRate(0);
      g.frame('ryan', 'snooki', 'both', { ease: 1.2 });
      g.actors.snooki.h.stance('paw');
      await g.sleep(1.4);
      await g.say([{ s: 'ryan', m: 'smile', t: 'يلا سنوكي. صار وقت ننزل.', to: 'snooki' }], { keep: true });
    });
    g.pace = 1;
    g.w.memories.includes('cairns-made') || g.w.memories.push('cairns-made');
  } },
};
/** Beside the road, not on it. */
export const spot = (road, d) => { const [x, z, yaw] = along(road, d); return [x + Math.cos(yaw) * 4.1, z - Math.sin(yaw) * 4.1]; };
export const CAIRNS = [[116, 2], [58, 3], [4, 5]];
