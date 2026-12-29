/**
 * Anji's side of the first chapters. While Ryan climbs, asks, drives through the storm and finds out, she has her own days:
 * a garden, a dog with no conscience, a house that goes dark, a road somebody has to light. She plays them herself.
 *
 * What she may not know before «ثقل الكلام»: the ticket, the lantern with the number, whose hand signed for it. She sees that
 * something is being kept from her, and that is all. Nobody chooses for the other one: what he says here, he says himself.
 */
import { along, carryFlame, crouch, doAll, hook, looked, open, rightLane, sitAt, standUp, stretch, teach, walked, way, wayLength } from './kit.js';
import { against } from '../ui/papers.js';
import { world } from '../engine/materials.js';
import { col, K } from '../world/batch.js';
import * as together from './both.js';

const A = (t, m = 'calm', o = {}) => ({ s: 'anji', t, m, ...o }), R = (t, m = 'calm', o = {}) => ({ s: 'ryan', t, m, ...o });
/** To herself. */
const T = (t, m = 'think', o = {}) => A(t, m, { c: 'close', away: true, ...o });
const n3 = (n) => n.toLocaleString('ar-IQ');
const garden = (g, x, z, yaw = 0) => { g.putAt('anji', 'garden', x, z, yaw); g.putAt('husky', 'garden', x - 1.3, z - 0.7, yaw); g.dogFollow('husky'); };
const gone = (g, ...ids) => { for (const id of ids) { const a = g.actors[id]; if (a.car) g.leaveSeat(id); a.follow = null; a.space = 'away'; } };
/** Where a lantern may hang: she decides, and the garden keeps it that way for the rest of the chapter. */
const PLACES = {
  gate: ['يم الباب الچبير', [2.5, 18], 'حتى اللي يجي يعرف إنه وصل.'],
  bench: ['يم الدچة', [-4.3, 11.4], 'للي يحتاج يگعد شوية.'],
  roses: ['يم الورد الأزرگ', [3, 6.4], 'الورد هم يحتاج أحد يباوع عليه بالليل.'],
  path: ['بنص الممر', [2.1, 1.6], 'حتى محد يوگف بالظلمة بنص الطريق.'],
  porch: ['گدام باب البيت', [2.1, -6.6], 'أول شي أشوفه من أفتح الباب.'],
};
const chosen = (g) => { const p = String(g.w.picks.places ?? '').split(',').filter((k) => PLACES[k]); return p.length === 3 ? p : ['gate', 'roses', 'porch']; };
/** He comes back to where she stands. */
async function comesOver(g, id = 'ryan') {
  for (let n = 0; n < 4 && g.dist(id, 'anji') > 2.6; n++) { const [x, z] = g.pos('anji'), [a, b] = g.pos(id), d = Math.hypot(x - a, z - b) || 1; await g.walk(id, x - ((x - a) / d) * 1.9, z - ((z - b) / d) * 1.9, { near: 0.4, speed: 2.1, timeout: 9, honest: true }); }
  if (g.dist(id, 'anji') > 5) await g.black(async () => { const a = g.me; g.put(id, a.x + Math.sin(a.yaw) * 1.9, a.z + Math.cos(a.yaw) * 1.9, a.yaw + Math.PI); });
  await Promise.all([g.facing('anji', id), g.facing(id, 'anji')]);
}

// ── «ضو الحديقة»: the months nobody saw, from below ──
export async function dawn(g) {
  const post = [2.5, 17.6], DAYS = [
    { hour: 5.3, weather: 'cloudy', card: 'أول فجر' }, { hour: 5.8, weather: 'snow', card: 'بعد أسابيع' }, { hour: 6.2, weather: 'clear', card: 'فجر من الفجور' },
  ];
  const cloths = [];
  let lamp = null;
  try {
    for (const [n, d] of DAYS.entries()) {
      await open(g, async () => {
        g.time2(d.hour, d.weather);
        for (const c of ['zefiro', 'hers']) g.show(c, false);
        gone(g, 'ryan', 'snooki'); garden(g, 0, n === 1 ? 10.6 : -6.6, n === 1 ? Math.PI : 0);
        lamp?.remove(); lamp = hook(g, g.spot('garden', ...post), { yaw: g.SITES.garden.yaw });
      });
      g.sound.song(n === 2 ? 'still' : null);
      await g.card({ kicker: d.card, title: n === 0 ? 'ضو الحديقة' : '', text: n === 0 ? 'أنجي، قبل هذا الشتا بهواي' : '', ms: n === 0 ? 2800 : 1500 });
      if (n === 0) teach(g, ['walk', walked(g)], ['look', looked(g)]);
      if (n === 1) await roses();
      let lit = false;
      g.goal(['اشعلي فانوس باب الحديقة', 'ارجعي للفانوس، الهوا طفّاه', 'اشعلي الفانوس'][n], lamp.at, ['الفانوس معلّگ يم الباب الچبير، بآخر الممر.', 'امشي بالممر لآخره. الباب بالجهة المقابلة للبيت.']);
      if (n === 0) g.safe(g.until(() => lit || g.dist('anji', lamp.at) < 5).then(() => { if (!lit) teach(g, ['act', () => lit]); }));
      await g.use({ id: 'dawn-lamp', at: lamp.at, r: 2.2, label: 'اشعلي الفانوس' });
      lit = true; g.goal(null);
      await g.direct(async () => {
        const [x, z] = lamp.at, y = g.space.floor(x, z);
        await g.face('anji', x, z, 0.4);
        const v = g.headOf('anji').clone(); v.set(x, y + 1.4, z); g.me.h.reach({ hand: 'R', point: v });
        await g.sleep(0.8);
        lamp.light(); g.sound.play('clue'); g.me.h.reach(null);
        const s = g.me, dx = s.x - x, dz = s.z - z, l = Math.hypot(dx, dz) || 1;
        g.shot({ abs: true, from: [x + (dx / l) * 1.7 - (dz / l) * 1.6, y + 1.5, z + (dz / l) * 1.7 + (dx / l) * 1.6], look: [x + dx * 0.4, y + 1.35, z + dz * 0.4], fov: 42 }, { ease: 1.1 });
        await g.sleep(1.6);
        await g.say([[T('ما أعرف لمن. بس البيت اللي بيه ضو، ما يبين فارغ.', 'calm', { wait: 0.4 })], [T('طفى مية مرة. وأشعله مية مرة.', 'smile')], [T('صار الفانوس يعرفني.', 'smile')]][n], { keep: true });
      });
    }
    // somebody else is up at this hour
    const [ox, oz] = g.spot('garden', 0, 22.6);
    g.goal('اطلعي لباب الحديقة', [ox, oz], 'الباب يمچ. خطوتين لبرّه.');
    await g.until(() => g.dist('anji', [ox, oz]) < 2.4);
    g.goal(null);
    const L = g.SITES.lookout, [gx, gz] = [ox, oz], gd = Math.hypot(L.x - gx, L.z - gz) || 1, up = [gx + ((L.x - gx) / gd) * 120, gz + ((L.z - gz) / gd) * 120];
    const light = g.build((b) => b.ball(0, 0, 0, 0.55, 0.55, 0.55, col('#ffd9a0'), K.bulb, { seg: 7, lump: 0, r: 0.2 }), { x: up[0], z: up[1], y: g.space.floor(gx, gz) + 41 }); // over the roofs across the street: the hill itself is too far away to be seen from here at this hour
    try {
      await g.direct(async () => {
        const a = g.me, dx = L.x - a.x, dz = L.z - a.z, l = Math.hypot(dx, dz) || 1;
        await g.face('anji', L.x, L.z, 0.6);
        g.dogStay('husky', 'sit');
        const y = g.space.floor(a.x, a.z), far = [a.x + (dx / l) * 60, y + 14, a.z + (dz / l) * 60];
        g.shot({ abs: true, from: [a.x - (dx / l) * 3.4 + (dz / l) * 1.2, y + 1.35, a.z - (dz / l) * 3.4 - (dx / l) * 1.2], look: far, time: 12, fov: 46 }, { ease: 1.6 });
        g.sky.setRate(0.035);
        await g.sleep(3);
        await g.say([T('أكو أحد هناك، فوگ. كل فجر.', 'think', { wait: 0.6 }), T('واحد ما ينام مثلي.', 'soft', { wait: 0.8 })], { keep: true });
        g.sky.setRate(0);
        g.frame('anji', null, 'close', { ease: 1.2 });
        await g.say([T('منو ما تكون… الله يسهّل دربك.', 'soft'), A('يلا. البيت بعده ضاوي.', 'smile', { to: 'husky' })], { keep: true });
      });
    } finally { light.remove(); }
  } finally { lamp?.remove(); cloths.forEach((c) => c.remove()); g.onWhistle = null; }
  g.w.memories.includes('garden-light') || g.w.memories.push('garden-light'); // whose stones they are, up there, she hears on the last night of the year

  /** The blue roses, before the frost gets them; and a cloth is the best toy there is. */
  async function roses() {
    const spots = [0.6, 2.7, 4.8].map((a) => [Math.sin(a), Math.cos(a)]);
    let stolen = false;
    const lay = (i) => { const [x, z] = g.spot('garden', spots[i][0] * 1.35, 6 + spots[i][1] * 1.35); cloths.push(g.build((b, f) => { b.box(f, 0, 0, 1.7, 1.25, 0.62, 0.66, col('#cfc5ae'), K.cloth); b.box(f, 0, 0.62, 1.7, 0.03, 0.3, 0.64, col('#c3b89f'), K.cloth); }, { x, z, yaw: Math.atan2(spots[i][0], spots[i][1]) + g.SITES.garden.yaw })); g.sound.play('pick'); };
    await doAll(g, spots.map(([x, z], i) => ({ id: `rose${i}`, at: g.spot('garden', x * 2.95, 6 + z * 2.95), r: 1.7, label: 'غطّي الورد', go: async (n) => {
      await g.direct(async () => { const [rx, rz] = g.spot('garden', 0, 6); await g.face('anji', rx, rz, 0.3); await crouch(g, 'anji', 0.7); });
      if (n === 2 && !stolen) { stolen = true; await thief(); }
      lay(i);
    } })), (left, done) => g.goal(`غطّي الورد قبل البرد (${n3(done)} من ٣)`, () => [...left].sort((p, q) => g.dist('anji', p.at) - g.dist('anji', q.at))[0]?.at, ['الورد الأزرگ بنص الحديقة، بالحوض المدوّر.', 'دوري حوالين الحوض. ثلاث جهات.']));
    async function thief() {
      const h = g.actors.husky, [hx, hz] = g.spot('garden', -14, 13.4), rag = g.build((b, f) => b.box(f, 0, 0, 0.62, 0.3, 0.34, 0.4, col('#cfc5ae'), K.cloth), { x: h.x, z: h.z });
      const carry = g.each(() => rag.move(h.x + Math.sin(h.yaw) * 0.5, h.z + Math.cos(h.yaw) * 0.5));
      try {
        h.follow = null; g.sound.play('bark', {});
        const run = g.walk('husky', hx, hz, { speed: 4.6, near: 0.6, timeout: 9 }).then(() => { h.h.stance('bow'); }, () => {});
        await g.say([A(`${g.names('husky')}! هاي مو لعبة!`, 'tease', { c: 'mid' })]);
        let called = false;
        teach(g, ['whistle', () => called]);
        g.onWhistle = () => { called = true; };
        g.goal(`نادي ${g.names('husky')}`, () => g.pos('husky'), ['هي تسمع الصفير من آخر الحديقة.', g.hud.el.classList.contains('is-touch') ? 'اضغطي زر «نداء».' : 'اضغطي Q.']);
        await Promise.race([g.until(() => called), g.until(() => g.dist('anji', 'husky') < 2)]);
        g.goal(null); g.onWhistle = null; await run; h.h.stance('stand');
        for (let k = 0; k < 3 && g.dist('husky', 'anji') > 2.4; k++) await g.walk('husky', ...g.pos('anji'), { speed: 4.4, near: 1.4, timeout: 7 });
        g.facing('husky', 'anji'); h.h.stance('sit');
        await g.say([A('وتجي بيها مثل البطلة. شكراً، حرامية.', 'laugh', { to: 'husky', c: 'mid' })]);
      } finally { carry(); rag.remove(); g.onWhistle = null; g.dogFollow('husky'); }
    }
  }
}

// ── «الحچاية القديمة»: before he turns into the street ──
export async function back(g) {
  const box = [-2.6, -5.4], SPOTS = [[2.2, 1.4], [2.4, 8.2], [2.2, 14.2]], lans = [];
  let crate = null;
  try {
    await open(g, async () => {
      g.time2(9.1, 'cloudy'); g.park('hers', 'garden', { shift: -9 }); g.park('zefiro', 'ryanHome', { shift: 2 });
      gone(g, 'ryan', 'snooki'); garden(g, -0.2, -6.4, 0);
      const [x, z] = g.spot('garden', ...box); crate = g.prop('crate', { x, z, yaw: 0.3, w: 1.1, d: 0.7, hh: 0.5, solid: { w: 1.1, d: 0.7, h: 0.5 } });
    });
    g.sound.song('warm');
    await g.card({ kicker: 'الفصل الأول', title: 'الحچاية القديمة', text: '٢٢ كانون الأول' });
    await g.say([T('هالسنة أريد البيت يضوي. هاي الفوانيس صارلها سنين بالمخزن.', 'smile')]);
    const h = g.actors.husky;
    /** Whatever is put down belongs to whoever is quick. */
    const steal = async (i) => {
      const l = lans[i], [wx, wz] = g.spot('garden', ...together.HIDDEN[i]);
      await g.until(() => g.dist('anji', [l.x, l.z]) > 5);
      h.follow = null; await g.walk('husky', l.x, l.z, { speed: 3.6, near: 0.6, timeout: 9 });
      const off = g.each(() => l.p.move(h.x + Math.sin(h.yaw) * 0.55, h.z + Math.cos(h.yaw) * 0.55, h.y + 0.12));
      try { await g.walk('husky', wx, wz, { speed: 4.4, near: 0.8, timeout: 12 }); } finally { off(); }
      l.p.remove(); g.dogFollow('husky');
    };
    let last = Promise.resolve();
    for (let i = 0; i < 3; i++) {
      g.goal(`خذي فانوس من الصندوق (${n3(i)} من ٣)`, g.spot('garden', ...box), 'الصندوق يم باب البيت، على اليسار.');
      await g.use({ id: 'lan-box', at: g.spot('garden', ...box), r: 2, label: 'خذي فانوس' });
      g.sound.play('pick');
      if (i === 1) g.hud.subtitle('أنجي', 'مو حطّيت واحد هناك؟', 3000);
      const at = g.spot('garden', ...SPOTS[i]);
      g.goal('حطّي الفانوس يم الممر', at, 'الممر اللي يروح لباب الحديقة.');
      await g.use({ id: 'lan-set', at, r: 1.9, label: 'حطّي الفانوس' });
      g.sound.play('step', { on: 'stone' });
      lans.push({ x: at[0], z: at[1], p: g.prop('lantern', { x: at[0], z: at[1], yaw: i, on: false }) });
      if (i < 2) { last = steal(i); g.safe(last); }
    }
    g.goal(null);
    await Promise.race([last, g.sleep(6)]);
    await g.say([T('واحد… وين الاثنين الباقين؟', 'surprise')]);
    await Promise.race([Promise.all([steal(2), (async () => { g.goal('شوفي وين راحوا الفوانيس', g.spot('garden', ...SPOTS[0]), 'أكو أحد واحد بهالحديقة يحب الأشياء اللي تلمع.'); await g.until(() => g.dist('anji', g.spot('garden', ...SPOTS[0])) < 5); })()]), g.sleep(26)]);
    g.goal(null);
    await g.facing('anji', 'husky');
    await g.say([A(`${g.names('husky')}. باوعي بعيني.`, 'tease', { c: 'mid', to: 'husky' }), { s: null, t: 'الذيل يعترف. الباقي ينكر.' }]);
    // and then the engine everybody in the village knows
    g.sound.play('starter');
    const arrives = g.comes('anji', { car: 'zefiro', from: 230 });
    g.goal('هذا صوت زفيرو. روحي لباب الحديقة', g.spot('garden', 0, 16.6), 'الباب الچبير بآخر الممر.');
    g.safe(g.tell([{ s: 'anji', wait: 2, t: 'هذا الصوت أعرفه من بين كل سيارات القرية.' }, { s: 'anji', wait: 6, t: 'شتا كامل ما سمعته.' }]));
    await arrives;
    g.goal(null);
    await together.meet(g);
  } finally { crate?.remove(); lans.forEach((l) => l.p.remove()); }
}

// ── «وين نعلّگهم؟»: he went for a rope and came back with another face ──
export async function boot(g) {
  const lans = [];
  try {
    if (g.dist('anji', 'garden') > 30 || g.me.car || g.cam.directed || g.me.space !== 'world') await g.black(async () => { together.yard(g); });
    const ryan = g.actors.ryan; ryan.follow = null;
    const d = g.cars.zefiro.d, tail = [d.x - Math.sin(d.yaw) * 2.8, d.z - Math.cos(d.yaw) * 2.8];
    g.safe(g.walk('ryan', ...tail, { speed: 1.9, near: 0.6, timeout: 24, face: d.yaw }).then(() => g.sound.play('doorOpen')));
    const left = { ...PLACES }, got = [];
    while (got.length < 3) {
      const ks = Object.keys(left);
      g.goal(`اختاري وين نعلّگ الفوانيس (${n3(got.length)} من ٣)`, null, ['امشي بالحديقة. كل مكان يصلح يطلعلچ اسمه.', 'يم الباب الچبير، يم الدچة، يم الورد، بنص الممر، گدام البيت.']);
      const k = await Promise.race(ks.map((id) => g.use({ id: `place-${id}`, at: g.spot('garden', ...PLACES[id][1]), r: 2.1, label: `هنا: ${PLACES[id][0]}` }).then(() => id)));
      for (const id of ks) g.drop(`place-${id}`);
      delete left[k]; got.push(k); g.sound.play('pick');
      const [x, z] = g.spot('garden', ...PLACES[k][1]); lans.push(g.prop('lantern', { x, z, yaw: got.length, on: false }));
      g.hud.subtitle('أنجي', PLACES[k][2], 3600);
    }
    g.w.picks.places = got.join(','); g.goal(null);
    await g.sleep(1.2);
    g.sound.song(null);
    await comesOver(g);
    await g.say([
      A('لگيت الحبل؟', 'smile', { c: 'both' }),
      R('إي. هذا هو.', 'calm', { c: 'mid' }),
      A('… شبيك؟ وجهك تغيّر.', 'think', { c: 'close' }),
      R('لگيت شي يخص شغلة قديمة. خليني أتأكد منه، وأحچيلچ كله.', 'worried', { c: 'close', wait: 0.5 }),
    ]);
    const i = await g.choose(['شي زين لو مو زين؟', 'ما أسألك هسه. بس لا تشيله وحدك.']);
    g.w.picks.asked = i === 0;
    await g.say([...(i === 0 ? [R('ما أعرف بعد. وما أريد أحچي شي مو متأكد منه.', 'calm'), A('خوش. بس لا تشيله وحدك هواي.', 'soft')] : [R('…شكراً.', 'soft', { wait: 0.4 }), A('روح. وأني أعلّگ الفوانيس.', 'smile')]), R('أمر للسوگ وأرجع. نص الحبل إلچ، ونص يبقى بالسيارة.', 'calm')]);
    g.clue('face', 'وجه ريان تغيّر من فتح الصندوق');
    g.safe(g.goes('ryan'));
    await g.sleep(4.5);
    await g.say([T('شتا كامل ساكت. ورجع، وبعده يشيل الشي الثگيل وحده.', 'think', { wait: 0.5 })]);
    await g.fade(true, 600);
  } finally { lans.forEach((l) => l.remove()); }
}

// ── «أول ضو بالبيت»: three lanterns, one flame, and a wind that wants it ──
export async function market(g) {
  const ks = chosen(g), lans = [], candle = [-1.7, -6.9];
  let source = null;
  try {
    await open(g, async () => {
      g.time2(16.5, 'cloudy'); g.park('hers', 'garden', { shift: -9 }); gone(g, 'ryan', 'snooki'); g.show('zefiro', false); garden(g, 0.4, -5.2, 0);
      for (const k of ks) lans.push(hook(g, g.spot('garden', ...PLACES[k][1]), { bare: true, yaw: g.SITES.garden.yaw }));
      const [x, z] = g.spot('garden', ...candle); source = g.prop('lantern', { x, z, on: true, s: 1.1 });
    });
    g.sound.song('still');
    await g.card({ kicker: 'المغرب', title: 'أول ضو بالبيت', ms: 1900 });
    await doAll(g, ks.map((k, i) => ({ id: `hang${i}`, at: lans[i].at, label: 'علّگي الفانوس', go: async () => { await g.face('anji', ...lans[i].at, 0.3); lans[i].hang(); g.sound.play('click'); } })), (left, done) => g.goal(`علّگي الفوانيس بالحبل (${n3(done)} من ٣)`, () => left[0]?.at, [`بالأماكن اللي اخترتيها: ${ks.map((k) => PLACES[k][0]).join('، ')}.`, 'امشي على العلامة.']));
    await g.say([T('هسه النار. والهوا بدا يلعب.', 'calm')]);
    const lines = ['ذيچ الليلة، قبل سنتين، چانت كل شبابيچ القرية ضاوية.', 'وأني گاعدة ورا الشباچ أعدّهم. وأگول هسه يجي دورنا.', null];
    let lit = 0;
    await carryFlame(g, {
      from: g.spot('garden', ...candle), take: 'خذي شعلة من فانوس الباب', light: 'اشعلي الفانوس', again: 'الهوا طفّاها. ارجعي خذي شعلة',
      to: lans.map((l) => ({ at: l.at, lit: async () => { l.light(); const t = lines[lit++]; if (t) g.hud.subtitle('أنجي', t, 5200); } })),
      goal: (n) => `وصّلي الشعلة قبل ما تنطفي (${n3(n)} من ٣)`,
      hints: ['الركض يطفّيها أسرع. امشي على كيفچ.', 'كل فانوس تشعليه يصير مصدر: خذي منه للي بعده.', 'ابدي بالأقرب لباب البيت، وبعدين اللي وراه.'],
    });
    g.sound.play('done');
    await g.direct(async () => {
      const [fx, fz] = g.spot('garden', -7, 21), [tx, tz] = g.spot('garden', -5.5, 18.5), [lx, lz] = g.spot('garden', 0.5, 0), y = g.space.floor(fx, fz);
      g.shot({ abs: true, from: [fx, y + 3.4, fz], to: [tx, y + 2.9, tz], look: [lx, y + 1.2, lz], time: 9, fov: 50 }, { ease: 1.2 });
      await g.sleep(3.2);
      await g.say([T('ثلاثة. وما چان لازم أنتظر أحد.', 'smile', { c: null, wait: 0.4 })], { keep: true });
    });
    g.goal('دگي على ريان، خلي يجي يشوف', null, 'التلفون بجيبچ.');
    await g.use({ id: 'ring', at: () => g.pos('anji'), r: 3, label: 'دگي على ريان' });
    g.goal(null);
    await g.ring('ryan', { rings: 3, answer: false }); g.hang();
    await g.say([T('ما يرد. السوگ يم بيتنا، مو بآخر الدنيا.', 'worried')]);
    g.sky.setWeather('heavy');
    await g.sleep(1.8);
    await g.say([A('فوتي جوّه. هاي مو ثلجة، هاي عاصفة.', 'firm', { to: 'husky', c: 'mid' })]);
    await g.fade(true, 700);
  } finally { lans.forEach((l) => l.remove()); source?.remove(); g.show('zefiro', true); }
}

// ── «انطفت القرية»: inside, when everything goes at once ──
export async function dark(g) {
  const H = g.house, P = (x, z) => [H.X + x, H.Z + z], was = H.lamps.map((l) => l[3]), hide = [-1.15, -4.2], candles = [];
  const glow = (i, v) => { H.lamps[i][3] = v; };
  try {
    await g.black(async () => { g.time2(17.6, 'heavy'); gone(g, 'ryan', 'snooki'); g.goIn({ anji: [-0.6, 3.4, Math.PI], husky: [-2.2, 2.9, 2] }); g.dogFollow('husky'); g.cam.mode('walk', { time: 0 }); g.cam.recentre(Math.PI); });
    g.sound.song('still');
    g.goal('حطّي حطب بالموقد', P(-5.2, 2.6), 'الموقد بصفحة القنفة.');
    await g.use({ id: 'wood', space: 'home', at: P(-5.2, 2.4), r: 1.4, label: 'حطّي حطب' });
    g.goal(null); await crouch(g, 'anji', 0.8);
    // the whole village
    g.sound.play('boom', { v: 0.7 }); g.cam.shake(1.2); g.sound.song('grey');
    for (const i of [1, 2, 3]) glow(i, 0);
    world.uPower.value = 0; g.torch = true;
    const h = g.actors.husky; h.follow = null; g.sound.play('bark', {});
    g.safe(g.walk('husky', ...P(-2.9, 0.2), { speed: 5, near: 0.4, timeout: 3 }).then(() => g.put('husky', ...P(...hide), 2.4)).then(() => g.dogStay('husky', 'lie')));
    await g.sleep(0.9);
    await g.say([A('الكهرباء…', 'surprise', { c: 'mid' }), A(`${g.names('husky')}؟ وين رحتي؟`, 'worried', { c: 'close' })]);
    let beat = 0;
    const off = g.each((dt) => { beat -= dt; });
    g.onWhistle = () => { if (beat > 0) return; beat = 2.6; g.safe(g.sleep(0.6).then(() => { const [x, z] = P(...hide), a = Math.atan2(x - g.me.x, z - g.me.z) - g.cam.state.yaw; g.sound.play('whine'); g.sound.play('bark', { pan: -Math.sin(a) }); g.hud.toast(g.dist('anji', [x, z]) < 4 ? 'هنا، يمچ.' : 'أنين، من الغرفة الهادية.', 'hint', 2400); })); };
    g.goal(`لگّي ${g.names('husky')} بالظلمة`, null, ['الصوت يخوّفها. تختل بأهدأ مكان بالبيت.', `صفّري لها (${g.hud.el.classList.contains('is-touch') ? '«نداء»' : 'Q'}) واسمعي منين يجي الجواب.`, 'غرفة البيانو، ورا رف الكتب.']);
    try { await g.use({ id: 'hush', space: 'home', at: P(...hide), r: 1.9, label: 'انزلي يمها' }); } finally { off(); g.onWhistle = null; }
    g.goal(null);
    await g.direct(async () => {
      await g.face('anji', ...P(...hide), 0.3); g.me.h.pose('crouch', { time: 0.5 }); g.frame('anji', 'husky', 'both', { ease: 1 });
      await g.sleep(1.2); h.h.stance('sit');
      await g.say([A('أدري. حتى أني ما أحب الأصوات العالية.', 'soft', { to: 'husky', wait: 0.5 }), A('تعالي نسوّي ضو.', 'smile', { to: 'husky' })], { keep: true });
      g.me.h.pose('stand', { time: 0.5 });
    });
    g.dogFollow('husky');
    const spots = [[P(-0.5, 0.4), P(-0.5, 1.35), 0.772, 1, 'شمعة على الطاولة'], [P(5.9, 1.7), P(5.0, 1.8), 0.93, 2, 'شمعة يم المطبخ'], [P(-3.6, 1.9), P(-3.4, 2.9), 0.4, 3, 'شمعة يم القنفة']];
    await doAll(g, spots.map(([at, stand, y, i, label], k) => ({ id: `cnd${k}`, at: stand, r: 1.2, label, go: async () => { await g.face('anji', ...at, 0.25); candles.push(g.prop('lantern', { x: at[0], z: at[1], y, on: true, space: 'home', s: 0.7 })); glow(i, 0.55); g.sound.play('clue'); } })), (left, done) => g.goal(`ضوّي البيت بالشموع (${n3(done)} من ٣)`, null, ['على الطاولة، ويم القنفة، ويم الطباخ.']), { space: 'home' });
    await g.say([T('القرية كلها ظلمة. إلا إحنا.', 'calm')]);
    g.goal('شوفي القرية من برّه', P(0, 4.6), 'باب البيت.');
    await g.use({ id: 'out', space: 'home', at: P(0, 4.5), r: 1.4, label: 'اطلعي' });
    g.sound.play('house');
    await open(g, async () => { g.goOut({ anji: [0, -7.6, 0], husky: [-1.1, -7.8, 0] }); g.dogFollow('husky'); g.dark = true; g.torch = true; world.uPower.value = 0; });
    g.goal('روحي لباب الحديقة', g.spot('garden', 0, 18), 'من هناك تبين القرية كلها.');
    await g.until(() => g.dist('anji', g.spot('garden', 0, 18)) < 3);
    g.goal(null);
    await g.direct(async () => {
      const M = g.SITES.market, a = g.me, dx = M.x - a.x, dz = M.z - a.z, l = Math.hypot(dx, dz) || 1, y = g.space.floor(a.x, a.z);
      await g.face('anji', M.x, M.z, 0.5);
      g.shot({ abs: true, from: [a.x - (dx / l) * 3.2 - (dz / l) * 1.4, y + 1.7, a.z - (dz / l) * 3.2 + (dx / l) * 1.4], look: [a.x + (dx / l) * 40, y + 1.9, a.z + (dz / l) * 40], time: 14, fov: 46 }, { ease: 1.2 });
      await g.sleep(2.4);
      for (const [v, t, m] of [[0.12, 'ضو. هناك، بالبعيد.', 'surprise'], [0.4, 'وبعده واحد. أقرب.', 'think'], [1, 'كلها.', 'soft']]) { world.uPower.value = v; if (v === 1) g.dark = false; g.sound.play('click'); await g.sleep(1.2); await g.say([T(t, m, { c: null })], { keep: true }); }
      await g.say([T('أحد دا يشتغل بهالبرد، حتى إحنا نشوف. منو؟', 'think', { c: null, wait: 0.5 })], { keep: true });
    });
    g.torch = false; g.sound.play('message');
    g.hud.toast('ريان: عندي شغلة زغيرة وأرجع. لا تقلقين.', '', 6000);
    await g.sleep(1.4);
    await g.say([T('«لا تقلقين». هاي أكثر كلمة تقلق بالدنيا.', 'worried', { wait: 0.5 })]);
    await g.fade(true, 700);
  } finally { was.forEach((v, i) => glow(i, v)); candles.forEach((c) => c.remove()); g.onWhistle = null; g.dark = false; g.torch = false; world.uPower.value = 1; }
}

// ── «ضو على الطريق»: so that whoever is out there finds the way ──
export async function storm(g) {
  const lights = together.roadLights(), props = [];
  try {
    await open(g, async () => {
      g.time2(20.3, 'heavy'); gone(g, 'ryan', 'snooki'); g.show('zefiro', false); g.park('hers', 'garden', { shift: -9 });
      garden(g, 0.4, 17.4, 0);
    });
    g.sound.song('grey');
    await g.card({ kicker: 'الفصل الثاني', title: 'ضو على الطريق', ms: 2000 });
    await g.say([T('ثلاث ساعات. والشارع اختفى جوّه الثلج.', 'worried'), T('إذا هو بالطريق، ما راح يشوف وين يخلص الشارع ووين تبدي الحفرة.', 'think'), A('عندنا ثلاث فوانيس. البيت يصبر ليلة.', 'firm', { to: 'husky', c: 'mid' })]);
    const c = g.cars.hers;
    g.goal('اركبي سيارتچ', () => [c.d.x, c.d.z], ['سيارتچ برّه، يم باب الحديقة.', 'تقرّبي من باب السايق.']);
    await g.until(() => g.car?.id === 'hers');
    c.lamps = true; g.sound.song('road');
    teach(g, ['drive', () => Boolean(g.car) && Math.abs(g.car.d.v) > 5]);
    g.safe(g.tell([{ s: 'anji', wait: 6, t: 'على كيفي. الثلج ما يسامح المستعجل.' }, { s: 'anji', wait: 16, t: 'محد طلب مني هالشي. وهذا أحلى شي بيه.' }]));
    const words = ['واحد عالدورة.', 'لو چان أحد سوّاها قبل، چان هواي ناس وصلت.', 'وآخر واحد. من هنا يبين السوگ.'];
    for (const [i, [x, z, yaw]] of lights.entries()) {
      g.goal(`حطّي فانوس على جانب الطريق (${n3(i)} من ٣)`, [x, z], ['أوگفي يم العلامة، انزلي، وحطّي الفانوس برّه الشارع.', 'إذا زحلگت السيارة، شيلي رجلچ عن البنزين.']);
      await g.use({ id: `road${i}`, at: [x, z], r: 3.6, label: 'حطّي الفانوس واشعليه' });
      await g.direct(async () => {
        const k = Math.cos(yaw), s = Math.sin(yaw); await g.walk('anji', x - k * 1.1, z + s * 1.1, { near: 0.25, timeout: 4 }).catch(() => {}); await g.face('anji', x, z, 0.3); g.me.h.pose('crouch', { time: 0.45 }); await g.sleep(0.9);
        props.push(g.prop('lantern', { x, z, yaw: yaw + i, on: true, s: 1.3 })); g.sound.play('clue');
        const y = g.space.floor(x, z); g.shot({ abs: true, from: [x - k * 3 - s * 2.4, y + 1.35, z + s * 3 - k * 2.4], look: [x - k * 0.5, y + 0.95, z + s * 0.5], fov: 44 }, { ease: 0.8 });
        await g.sleep(0.9); g.me.h.pose('stand', { time: 0.5 });
        await g.say([T(words[i], i === 1 ? 'think' : 'calm', { c: null })], { keep: true });
      });
    }
    g.goal(null);
    await g.sleep(1.4);
    for (let n = 0; !(await g.rung('ryan')) && n < 2; n++) await g.sleep(4);
    if (!g.onCall) { g.goal('ريان دگ عليچ. دگي عليه', null, 'الزر يمچ.'); await g.use({ id: 'ring', at: () => g.pos('anji'), r: 3, label: 'دگي على ريان' }); g.goal(null); await g.ring('ryan'); }
    await together.roadCall(g);
    // two headlights, far down the road, that slow down beside a lantern
    const lane = rightLane(way('market', 'garden')), z = g.cars.zefiro;
    await g.black(async () => { if (g.me.car) await g.leave('anji', { quick: true }); const [x, zz, y] = along(lane, 6); g.show('zefiro', true); g.putCar('zefiro', x, zz, y); g.put('ryan', x + 2, zz, y); await g.enter('ryan', 'zefiro', 'driver', { quick: true }); const [lx, lz, ly] = lights[2]; g.put('anji', lx - Math.cos(ly) * 1.3, lz + Math.sin(ly) * 1.3, ly); g.put('husky', lx - Math.cos(ly) * 0.4 - Math.sin(ly), lz + Math.sin(ly) * 0.4 - Math.cos(ly), ly); g.settle(lx, lz); }, { ms: 500 });
    await g.direct(async () => {
      const [lx, lz, ly] = lights[2], s = Math.sin(ly), k = Math.cos(ly), y = g.space.floor(lx, lz);
      z.lamps = true; z.d.on = true; z.ai = { path: stretch(lane, 8, Math.min(wayLength(lane) - 4, 240)), speed: 9, i: 0 };
      g.shot({ abs: true, from: [lx - k * 2.9 - s * 5.2, y + 1.8, lz + s * 2.9 - k * 5.2], look: [lx - k * 2.2 + s * 14, y + 1, lz + s * 2.2 + k * 14], time: 12, fov: 42 }, { ease: 0 });
      await g.sleep(6.5);
      await g.say([{ s: null, t: 'أضوية تمشي على كيفها، من فانوس لفانوس.' }], { keep: true });
      await g.sleep(1.5);
    });
    g.clue('later', 'ريان: «باچر أحچيلچ»');
    await g.fade(true, 800);
  } finally { props.forEach((p) => p.remove()); const z = g.cars.zefiro; z.ai = null; g.show('zefiro', true); g.hang(); }
}

// ── «شي ما انگال»: everybody knows something, except her ──
export async function count(g) {
  const heaps = [[0.3, 13.6], [-0.5, 2], [0.6, 17.6]], snow = [], lans = [];
  await g.bring('jojo');
  try {
    await open(g, async () => {
      g.time2(8.4, 'after'); g.park('hers', 'garden', { shift: -9 }); g.park('zefiro', 'ryanHome', { shift: 2 }); gone(g, 'ryan', 'snooki', 'jojo'); garden(g, 0, -6.8, 0);
      for (const [i, p] of heaps.entries()) { const [x, z] = g.spot('garden', ...p); snow.push(g.build((b) => b.ball(0, 0.12, 0, 0.95, 0.42, 0.7, col('#eef4ff'), K.cloth, { seg: 11, lump: 0.14, seed: i }), { x, z, yaw: i, solid: { w: 1.5, d: 1.1, h: 0.5 } })); }
      for (const k of chosen(g)) lans.push(hook(g, g.spot('garden', ...PLACES[k][1]), { yaw: g.SITES.garden.yaw, on: true }));
    });
    g.sound.song('still');
    await g.card({ kicker: '٢٣ كانون الأول', title: 'الصبح بعد العاصفة', ms: 1800 });
    await g.say([T('رجّعت الفوانيس الثلاثة من الطريق لمكانهن، گبل لا يصحى أحد.', 'smile')]);
    await doAll(g, heaps.map((p, i) => ({ id: `heap${i}`, at: g.spot('garden', ...p), r: 2, label: 'نظّفي الثلج', go: async () => { await crouch(g, 'anji', 0.9); g.sound.play('step', { on: 'snow' }); snow[i].remove(); } })), (left, done) => g.goal(`افتحي الممر (${n3(done)} من ٣)`, () => [...left].sort((a, b) => g.dist('anji', a.at) - g.dist('anji', b.at))[0]?.at, ['ثلاث كومات ثلج، من باب البيت لباب الحديقة.']));
    // the neighbour, on his way to sit in the sun
    g.actors.jojo.space = 'world'; g.putAt('jojo', 'garden', -8.5, 23.6, Math.PI / 2);
    g.safe(g.walkTo('jojo', 'garden', 0.3, 22.6, { speed: 1.2, near: 0.4, timeout: 14 }));
    g.goal('العم جوجو يم الباب', () => g.pos('jojo'), 'برّه، گدام باب الحديقة.');
    await g.use({ id: 'jojo-am', at: () => g.pos('jojo'), r: 2.8, label: 'صبّحي عليه' });
    g.goal(null);
    await Promise.all([g.facing('anji', 'jojo'), g.facing('jojo', 'anji')]);
    const J = (t, m = 'calm', o = {}) => ({ s: 'jojo', t, m, ...o });
    await g.say([
      A('صباح الخير، عمو.', 'smile', { c: 'both' }), J('صباح النور. رجعت الكهرباء، الحمد لله.', 'smile'),
      A('أحد شغّلها البارحة. واحد واحد.', 'calm'), J('ريان چان بالسوگ… هيچي سمعت.', 'calm', { wait: 0.3 }),
      A('شنو چان يسوي بالسوگ؟', 'think', { c: 'close' }), J('…ما أعرف. الجو بارد هواي.', 'worried', { c: 'close', away: true }),
      J('حلوات هالفوانيس.', 'soft', { c: 'close', away: true, wait: 0.8 }), A('أول فوانيس عيد تنعلگ بهالبيت. إنت گلتلي قبل سنتين: محد حجز لكم فانوس.', 'calm', { c: 'mid' }),
      J('…', 'sad', { c: 'close', away: true, wait: 1.2 }), A('عمو؟ تريد تگول شي؟', 'worried'), J('لا. لا… مرة ثانية. رايح أگعد بالشمس شوية، بالشرفية.', 'tired', { away: true }),
    ]);
    g.safe(g.walkTo('jojo', 'garden', 14, 25.5, { speed: 1.3, near: 0.6, timeout: 18 }).then(() => { g.actors.jojo.space = 'away'; }));
    g.clue('stare', 'العم جوجو ما شال عينه عن الفوانيس');
    const seat = g.spot('garden', -4.5, 9.5);
    let ok = false;
    while (!ok) {
      g.goal('اگعدي وفكّري باللي صار', seat, 'الدچة يم الممر.');
      await g.use({ id: 'think', at: seat, r: 2, label: 'فكّري بيها' });
      ok = await against(g, {
        title: 'شنو انگال، وشنو انشاف',
        says: [{ id: 'small', by: 'ريان، بالرسالة', t: 'شغلة زغيرة وأرجع.' }, { id: 'dunno', by: 'العم جوجو، الصبح', t: 'ما أعرف. الجو بارد هواي.' }, { id: 'none', by: 'العم جوجو، قبل سنتين', t: 'محد حجز لكم فانوس.' }],
        finds: [{ id: 'silent', t: 'ريان سكت من سمع هالجملة، ومن رجع من السيارة چان وجهه ثاني.' }, { id: 'late', t: 'رجع متأخر بالليل، وصوته تعبان مثل واحد شايل صخرة.' }, { id: 'eyes', t: 'عينه ما فارگت الفوانيس، من أول كلمة لآخر كلمة.' }],
        pairs: { small: 'late', dunno: 'eyes', none: 'silent' },
        why: { small: 'الشغلة الزغيرة ما تاخذ ليلة كاملة.', dunno: 'يعرف. واللي يعرفه يخص الفوانيس.', none: 'ريان سمعها أول مرة مني. ومن وقتها وهو ساكت.' },
        hints: { small: ['شگد تاخذ الشغلة الزغيرة؟'], dunno: ['واحد ما يعرف، وين يباوع؟'], none: ['منو تغيّر من انگالت هالجملة گدامه؟'] },
      });
    }
    g.goal(null);
    g.clue('unsaid', 'الكل يعرف شي عن الفوانيس، إلا إنتِ');
    await g.say([T('كلهم يعرفون شي. وأني الوحيدة اللي ينگال إلها: باچر.', 'hurt', { wait: 0.6 })]);
    const i = await g.choose(['أدگ عليه هسه.', 'أنطيه وگته. گال: باچر.']);
    g.w.picks.press = i === 0;
    if (i === 0) { await g.ring('ryan', { rings: 2 }); await g.direct(async () => { g.frame('anji', null, 'close'); await g.say([R('أنجي.', 'tired', { away: true }), A('تعرف إنه أعرف إنه أكو شي.', 'calm', { away: true }), R('أدري. بعدني ناقصني شخص واحد أسمع منه. العصر أجيچ، وأحچيلچ كلشي.', 'soft', { away: true, wait: 0.5 }), A('العصر. وما تنقص شي.', 'firm', { away: true }), R('وعد.', 'soft', { away: true })], { keep: true }); }); g.hang(); } else { await g.say([T('الثقة مو إني ما أسأل. الثقة إني أعرف راح يجاوب.', 'calm', { wait: 0.5 })]); g.sound.play('message'); g.hud.toast('ريان: العصر أجيچ. وأحچيلچ كلشي.', '', 6000); await g.sleep(2); await g.say([T('كلشي. هاي أول مرة يكتبها.', 'soft')]); }
    await g.fade(true, 700);
  } finally { snow.forEach((s) => s.remove()); lans.forEach((l) => l.remove()); g.hang(); }
}

// ── «قبل ما يجي»: a table for two, and the place where it began ──
export async function jojo(g) {
  const H = g.house, P = (x, z) => [H.X + x, H.Z + z], out = [];
  const inside = async () => { g.goIn({ anji: [-2.2, 2.9, Math.PI], husky: [-2.6, 3, 2] }); g.dogFollow('husky'); };
  try {
    await g.black(async () => { g.time2(16.6, 'snow'); gone(g, 'ryan', 'snooki'); g.park('hers', 'garden', { shift: -9 }); g.park('zefiro', 'ryanHome', { shift: 2 }); g.goIn({ anji: [0, 3.8, Math.PI], husky: [-1, 3.6, Math.PI] }); g.dogFollow('husky'); g.cam.mode('walk', { time: 0 }); g.cam.recentre(Math.PI); });
    g.sound.song('still');
    await g.card({ kicker: '٢٣ كانون الأول · العصر', title: 'قبل ما يجي', ms: 1900 });
    await g.say([T('أياً چان اللي راح يگوله، يگوله ببيت دافي.', 'firm')]);
    const cup = (x, z) => { const [wx, wz] = P(x, z); out.push(g.build((b, f) => { b.tube(f.x, 0.772, 0.86, f.z, 0.04, 0.048, 10, col('#efe6d6'), K.plaster); b.tube(f.x, 0.772, 0.78, f.z, 0.085, 0.085, 12, col('#33538f'), K.plaster, { cap: true }); }, { x: wx, z: wz, y: 0, space: 'home' })); };
    await doAll(g, [
      { id: 'fire', at: P(-5.2, 2.4), r: 1.3, label: 'حطّي حطب بالموقد', go: async () => { await crouch(g, 'anji', 0.8); g.sound.play('clue'); } },
      { id: 'tea', at: P(5.3, 1.7), r: 1.3, label: 'حضّري شي حار', go: async () => { const i = await g.choose(['چاي بالهيل', 'قهوة', 'حليب ودارسين'], { title: 'شنو تحضّرين؟' }); g.w.picks.warm = i; g.sound.play('pour'); g.hud.subtitle('أنجي', ['ريحة الهيل تفتح الباب گبل المفتاح.', 'مرّة، مثل اللي راح ينحچي. يمكن.', 'مال الشتا. ومال اللي يخاف.'][i], 3800); } },
      { id: 'table', at: P(-0.5, 1.35), r: 1.3, label: 'رتّبي الطاولة لاثنين', go: async () => { cup(-0.95, 0.4); cup(-0.05, 0.4); g.sound.play('click'); } },
    ], (left, done) => g.goal(`حضّري البيت (${n3(done)} من ٣)`, null, ['نار بالموقد، وشي حار من المطبخ، وطاولة لاثنين.', 'الموقد يم القنفة، والمطبخ بالجهة الثانية.']), { space: 'home' });
    g.goal('اگعدي وانتظري', P(-3.1, 3.1), 'القنفة الزرگة، يم الموقد.');
    await g.use({ id: 'wait', space: 'home', at: P(-3.1, 3.05), r: 1, label: 'اگعدي' });
    g.goal(null);
    await g.direct(async () => {
      await sitAt(g, 'anji', H.X - 3.15, H.Z + 3.72, Math.PI, { step: 0.7 }); g.dogStay('husky', 'lie');
      g.shot({ from: [H.X - 2.4, 1.2, H.Z + 2.2], look: [H.X - 3.2, 1.0, H.Z + 3.7], time: 8, fov: 38 }, { ease: 1.2 });
      await g.sleep(1.8);
      await g.say([T('آخر مرة انتظرته هيچ… لا. مو آخر مرة. أول مرة.', 'soft', { c: null, wait: 0.7 })], { keep: true });
    });
    await together.sharafiyaMemory(g, { after: async () => { await inside(); await sitAt(g, 'anji', H.X - 3.15, H.Z + 3.72, Math.PI, { walk: false }); g.cam.mode('walk', { time: 0 }); g.cam.recentre(Math.PI); } });
    if (!g.w.memories.includes('sharafiya')) g.remember('sharafiya');
    await g.sleep(1);
    g.sound.play('starter');
    await g.say([A('وصل.', 'soft', { c: 'close', away: true })]);
    await standUp(g, 'anji'); g.dogFollow('husky');
    g.goal('افتحي الباب', P(0, 4.6), 'باب البيت.');
    await g.use({ id: 'door-in', space: 'home', at: P(0, 4.5), r: 1.5, label: 'افتحي الباب' });
    g.goal(null); g.sound.play('house');
    await g.direct(async () => {
      g.put('ryan', ...P(0, 4.3), Math.PI); g.walk('anji', ...P(-0.2, 2.7), { near: 0.3, timeout: 3 }).then(() => g.facing('anji', 'ryan'), () => {});
      await g.sleep(1.4); g.frame('ryan', null, 'close', { ease: 0.8 });
      await g.say([R('أنجي. عندي شي إلچ. تأخر سنتين.', 'tired', { wait: 0.8 })], { keep: true });
    });
    await g.fade(true, 800);
  } finally { out.forEach((o) => o.remove()); }
}
