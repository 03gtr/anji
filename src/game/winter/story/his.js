/**
 * Ryan's side of the chapters that are Anji's to feel or to find out. He brings what he found and does not explain it, looks
 * on the other half of the hill, carries a tree home, is said goodbye to by people he will see tomorrow, and mends a car on
 * the morning she needs somebody to come. What she decides in these chapters, she decides; he plays what is his.
 */
import { along, carry as steady, crouch, doAll, hook, open, teach, walked, way } from './kit.js';
import { chain as inOrder, paper } from '../ui/papers.js';
import { col, K } from '../world/batch.js';
import * as together from './both.js';

const A = (t, m = 'calm', o = {}) => ({ s: 'anji', t, m, ...o }), R = (t, m = 'calm', o = {}) => ({ s: 'ryan', t, m, ...o });
const T = (t, m = 'think', o = {}) => R(t, m, { c: 'close', away: true, ...o });
const n3 = (n) => n.toLocaleString('ar-IQ');
const gone = (g, ...ids) => { for (const id of ids) { const a = g.actors[id]; if (!a) continue; if (a.car) g.leaveSeat(id); a.follow = null; a.space = 'away'; } };
const tailOf = (g, id = 'zefiro', d = 2.8) => { const c = g.cars[id].d; return [c.x - Math.sin(c.yaw) * d, c.z - Math.cos(c.yaw) * d]; };
const noseOf = (g, id = 'zefiro') => tailOf(g, id, -3);

// ── «ثقل الكلام»: he carries it in, and then he waits ──
export async function weight(g) {
  const H = g.house, P = (x, z) => [H.X + x, H.Z + z], laid = [];
  try {
    await open(g, async () => {
      g.time2(17, 'snow'); g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 }); gone(g, 'anji', 'husky');
      const [x, z] = tailOf(g, 'zefiro', 4.2); g.put('ryan', x, z, g.cars.zefiro.d.yaw); g.put('snooki', x + 1, z, g.cars.zefiro.d.yaw); g.dogFollow('snooki');
    });
    g.sound.song('still');
    await g.card({ kicker: 'الفصل الثالث', title: 'ثقل الكلام', ms: 2200 });
    g.goal('جيب اللي لگيته من صندوق زفيرو', () => tailOf(g), 'صندوق السيارة، من ورا.');
    await g.use({ id: 'boot', at: () => tailOf(g), r: 2.2, label: 'افتح الصندوق' });
    g.sound.play('doorOpen'); g.goal(null);
    await g.say([T('أربع شغلات. خفيفات بالإيد.', 'tired', { wait: 0.4 }), T('ما راح أشرح. تشوف بعينها، وتفهم على كيفها.', 'calm')]);
    g.goal('ادخل البيت', g.spot('garden', 0, -8.6), 'الباب الأزرگ. أنجي جوّه.');
    await g.use({ id: 'door', at: g.spot('garden', 0, -8.8), r: 1.9, label: 'ادخل' });
    g.sound.play('house');
    await open(g, async () => { g.goIn({ ryan: [0.2, 3.1, Math.PI], anji: [-1.5, 1.8, 0.7], snooki: [1.6, -3.7, 0], husky: [-2.4, 3.2, 2] }); g.dogStay('snooki', 'lie'); g.dogStay('husky', 'lie'); });
    await g.facing('ryan', 'anji');
    await g.say([A('وجهك يگول شي ثگيل.', 'worried', { c: 'close' }), R('إي. ثگيل. جبتلچ كل اللي لگيته. ما رتبته، وما راح أفسّره لچ.', 'calm', { c: 'both' })]);
    const make = together.found(g), where = { ticket: P(-1.0, 0.95), ledger: P(0.2, 0.95), lantern: P(-4.1, 1.35), card: P(-3.1, 1.35) };
    const LABEL = { ticket: 'حط الوصل', ledger: 'حط صفحة الدفتر', lantern: 'حط الفانوس', card: 'حط الكارت' };
    await doAll(g, Object.keys(make).map((k) => ({ id: `lay-${k}`, at: where[k], r: 1, label: LABEL[k], go: async () => { await g.face('ryan', ...where[k], 0.2); laid.push(make[k]()); g.sound.play(k === 'lantern' ? 'step' : 'click', { on: 'stone' }); } })), (left, done) => g.goal(`حط الأشياء گدامها (${n3(done)} من ٤)`, null, ['الوصل وصفحة الدفتر على طاولة الأكل.', 'الفانوس والكارت على الطاولة الناصية يم القنفة.']), { space: 'home' });
    await g.facing('ryan', 'anji');
    await g.say([R('اقري اللي تريدين، بالوقت اللي تريدين. ولو ما تريدين هسه، يبقى هنا.', 'soft', { c: 'both' })]);
    // she reads by herself: he keeps his hands busy and his mouth shut
    const she = g.actors.anji; she.follow = null; let read = 0;
    const says = { ticket: 'هذا اسمي.', ledger: 'ما استلمت شي. وهو يعرف إني ما استلمت شي.', lantern: 'سنتين وهو ينتظر أحد يشعله.', card: '…' };
    const reading = (async () => { for (const k of Object.keys(says)) { await g.walk('anji', ...where[k], { near: 0.3, speed: 1, timeout: 8 }); she.h.feel({ sad: 0.3 + read * 0.15, frown: 0.2 }); await g.sleep(3.4); g.hud.subtitle('أنجي', says[k], 3600); if (++read === 2) g.sound.song('grey'); await g.sleep(4); } })();
    g.safe(reading);
    await doAll(g, [
      { id: 'fire', at: P(-5.3, 2.4), r: 1.2, label: 'حط حطب بالموقد', go: async () => { await crouch(g, 'ryan', 0.9); g.sound.play('clue'); } },
      { id: 'tea', at: P(5.3, 1.7), r: 1.3, label: 'سوّي چاي', go: async () => { g.sound.play('pour'); await g.sleep(0.8); } },
    ], () => g.goal('خليها تقرا على كيفها', null, ['ماكو شي ينگال هسه. الموقد يحتاج حطب، والچاي بالمطبخ.']), { space: 'home' });
    g.goal('انتظرها. لا تستعجلها', null, 'من تخلص، اگعد على القنفة.');
    await reading;
    g.goal('اگعد على القنفة', P(-3.9, 3.2), 'القنفة الزرگة.');
    await g.use({ id: 'sofa', space: 'home', at: P(-3.9, 3.05), r: 1, label: 'اگعد' });
    await together.tonight(g);
  } finally { laid.forEach((p) => p.remove()); }
}

// ── «أثر بالثلج»: the other half of the hill ──
export async function prints(g) {
  const path = way('garden', 'lookout'), at = (d, k = 4.2) => { const [x, z, yaw] = along(path, d); return [x + Math.cos(yaw) * k, z - Math.sin(yaw) * k, yaw]; };
  const marks = [], lamp = [2.5, 17.6];
  let post = null;
  const tracks = (d, n, size, gap) => { const [x0, z0, yaw] = at(d), y0 = g.space.floor(x0, z0); return g.build((b) => { for (let i = 0; i < n; i++) { const f = i * gap, s = (i % 2 ? 0.1 : -0.1) * (size * 14), x = Math.sin(yaw + 0.7) * f + Math.cos(yaw + 0.7) * s, z = Math.cos(yaw + 0.7) * f - Math.sin(yaw + 0.7) * s; b.ball(x, g.space.floor(x0 + x, z0 + z) - y0 + 0.012, z, size, 0.012, size * 1.25, col('#4e5a74'), K.cloth, { seg: 5, lump: 0 }); } }, { x: x0, z: z0 }); };
  try {
    await open(g, async () => {
      g.time2(17.9, 'heavy'); g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
      g.putAt('ryan', 'garden', 1.4, 17.4, 0); g.putAt('anji', 'garden', 0, 18.4, Math.PI); g.putAt('snooki', 'garden', -0.8, 18, 0); gone(g, 'husky'); g.torch = true;
      marks.push(tracks(46, 14, 0.035, 0.34), tracks(98, 9, 0.09, 0.9));
      post = hook(g, g.spot('garden', ...lamp), { yaw: g.SITES.garden.yaw });
    });
    g.sound.song('grey');
    await g.facing('ryan', 'anji');
    await g.say([R('الثلج بعده جديد. أثرها يبين. أني أدور صفحة الجبل، وإنتِ الشارع.', 'firm'), R('سنوكي، ويّاها.', 'calm', { to: 'snooki' })]);
    g.actors.snooki.follow = { of: 'anji', side: 0.9, back: 0.4, gap: 1.3 };
    { const [x, z] = along(way('garden', 'church'), 60); g.safe(g.walk('anji', x, z, { speed: 3.4, timeout: 26 }).then(() => gone(g, 'anji', 'snooki'))); }
    teach(g, ['walk', walked(g)]);
    const name = g.names('husky');
    let called = 0; g.onWhistle = () => { if (called++ % 2 === 0) g.safe(g.sleep(1).then(() => g.hud.toast('بس الهوا.', 'hint', 1800))); };
    const HINT = ['الطريق اللي يصعد للمطل، من باب الحديقة.', 'باوع على حافة الشارع، بضوّ اللايت.'];
    const look = async (d, id, label, lines) => { const p = at(d).slice(0, 2); g.goal(`دوّر على أثر ${name} بصفحة الجبل`, p, HINT); await g.use({ id, at: p, r: 2.8, label }); g.goal(null); await g.direct(async () => { await crouch(g, 'ryan', 1); await g.say(lines, { keep: true }); }); };
    await look(46, 'hare', 'شوف الأثر', [T('زغير. أرنب. مو إلها.', 'think', { c: null })]);
    await look(98, 'big', 'شوف الأثر', [T('هذا أثر جزمة. نازل، مو صاعد.', 'think', { c: null, wait: 0.3 }), T('…هذا أثري، من الفجر.', 'tired', { c: null, wait: 0.7 })]);
    const top = at(150);
    g.goal('اصعد شوية، حتى تشوف القرية كلها', top.slice(0, 2), HINT);
    await g.until(() => g.dist('ryan', top.slice(0, 2)) < 5);
    g.goal(null);
    // far below, somebody with a light, walking slowly
    const road = way('garden', 'church'), spark = g.build((b) => b.ball(0, 0, 0, 0.75, 0.75, 0.75, col('#ffc27a'), K.bulb, { seg: 7, lump: 0, r: 0.2 }), { x: along(road, 50)[0], z: along(road, 50)[1], y: g.space.floor(...along(road, 50)) + 1.3 }); // as large as it must be to be seen from there
    try {
      let d = 50; const off = g.each((dt) => { d += dt * 1.4; const [x, z] = along(road, d); spark.move(x, z, g.space.floor(x, z) + 1.3); });
      try {
        await g.direct(async () => {
          const [tx, tz] = along(road, 58), me = g.me, dx = tx - me.x, dz = tz - me.z, l = Math.hypot(dx, dz) || 1, y = me.y;
          await g.face('ryan', tx, tz, 0.5);
          g.shot({ abs: true, from: [me.x - (dx / l) * 2.6 + (dz / l) * 1.2, y + 2, me.z - (dz / l) * 2.6 - (dx / l) * 1.2], to: [me.x - (dx / l) * 2.6 + (dz / l) * 1.2, y + 22, me.z - (dz / l) * 2.6 - (dx / l) * 1.2], look: [tx, g.space.floor(tx, tz) + 0.6, tz], time: 5, fov: 34 }, { ease: 1.3 }); // up over the roofs: from the street itself the houses hide her light
          await g.sleep(4.6);
          await g.say([T('هذا لايتها. تمشي على كيفها، تتبع شي.', 'soft', { c: null, wait: 0.6 }), T('هي تعرف وين تروح. دايماً چانت تعرف.', 'calm', { c: null, wait: 0.8 })], { keep: true });
        });
      } finally { off(); }
    } finally { spark.remove(); }
    for (let n = 0; n < 3 && !(await g.rung('anji')); n++) await g.sleep(4);
    if (!g.onCall) await g.ring('anji');
    await g.direct(async () => { g.frame('ryan', null, 'close'); await g.say([A('لگيتها.', 'soft', { away: true }), R('زينة؟', 'worried', { away: true }), A('خايفة. مثلي.', 'sad', { away: true, wait: 0.7 }), R('أجيچ؟', 'soft', { away: true }), A('لا. خلينا نمشي شوية. وإنت… خلّي البيت ضاوي.', 'soft', { away: true, wait: 0.5 }), R('ضاوي.', 'soft', { away: true })], { keep: true }); });
    g.hang();
    g.goal('ارجع واشعل فانوس الباب', post.at, ['انزل بنفس الطريق اللي صعدته.', 'الفانوس يم باب الحديقة.']);
    await g.use({ id: 'lamp', at: post.at, r: 2.2, label: 'اشعل الفانوس' });
    post.light(); g.sound.play('clue'); g.goal(null); g.torch = false; g.sound.song('still');
    await g.say([T('كل فجر چنت أشوف هالضو من فوگ. أول مرة أشعله بإيدي.', 'soft', { wait: 0.6 })]);
    await g.black(async () => { g.time2(18.8, 'snow'); const [x, z] = g.spot('garden', 1.2, 21.4); g.put('ryan', x, z, g.SITES.garden.yaw + Math.PI * 0.5); const p = along(way('garden', 'church'), 34); g.put('anji', p[0], p[1], p[2] + Math.PI); g.put('husky', p[0] + 1, p[1], p[2]); g.put('snooki', p[0] - 1, p[1], p[2]); for (const id of ['anji', 'husky', 'snooki']) g.actors[id].space = 'world'; g.dogFollow('husky'); g.actors.snooki.follow = { of: 'anji', side: 0.9, back: 0.4, gap: 1.3 }; g.settle(x, z); });
    await g.direct(async () => {
      const [x, z] = g.spot('garden', 0.2, 23.4), y = g.space.floor(x, z), p = along(way('garden', 'church'), 26), me = g.me;
      g.shot({ abs: true, from: [me.x - (p[0] - me.x) * 0.12, y + 1.7, me.z - (p[1] - me.z) * 0.12], look: [p[0], g.space.floor(p[0], p[1]) + 1, p[1]], fov: 40 }, { ease: 0 });
      await g.walk('anji', x, z, { speed: 1.4, near: 0.5, timeout: 22 });
      await Promise.all([g.facing('anji', 'ryan'), g.facing('ryan', 'anji')]);
      await g.say([A('ضاوي.', 'soft', { c: 'both', wait: 0.5 }), R('ضاوي.', 'soft', { wait: 0.4 }), A('أريد أگعد شوية برّه. وحدي.', 'tired', { c: 'mid' }), R('أني جوّه.', 'soft')]);
    });
    await g.fade(true, 800);
  } finally { marks.forEach((m) => m.remove()); post?.remove(); g.onWhistle = null; g.torch = false; g.hang(); }
}

// ── «البيت يضوي»: the right tree, and the road home with it ──
export async function feast(g) {
  let trees = [], load = null;
  try {
    await open(g, async () => { together.morning(g); });
    await together.wants(g);
    await g.say([R('الشجرة عليّ. شگد طولها؟', 'smile', { c: 'mid' }), A('لا تضرب السگف، ولا تضيع يم الموقد.', 'tease'), A('يعني… تفوت من الباب، وتبين من الشباچ.', 'smile')]);
    await g.bring('hanna', { from: 'jojo', bare: true, dye: '#7f9bb0' }); g.putAt('hanna', 'market', -6.6, -4.4, 0);
    const SPOTS = [[-3.4, 1.6, 0.62], [-0.6, 0.8, 1.02], [2.6, 1.4, 1.55]];
    trees = SPOTS.map(([x, z, s]) => { const [wx, wz] = g.spot('market', x, z); return g.prop('tree', { x: wx, z: wz, look: 'silver', lights: false, s, solid: { r: 0.4 * s, h: 2 } }); });
    g.goal('جيب الشجرة من السوگ', 'market', ['زفيرو واگف يم باب الحديقة. اتبع الخط البرتقالي.', 'العم حنّا يبيع الأشجار بنص الساحة.']);
    await g.until(() => g.dist('ryan', 'market') < g.SITES.market.r + 12 && !g.me.car); gone(g, 'anji', 'husky'); // she is in the house by the time he is back
    g.goal('سلّم على العم حنّا', () => g.pos('hanna'));
    await g.use({ id: 'hanna-t', at: () => g.pos('hanna'), r: 2.6, label: 'سلّم على العم حنّا' });
    await g.facing('ryan', 'hanna');
    await g.say([{ s: 'hanna', m: 'laugh', t: 'شجرة؟ لبيت أنجي؟ أخيراً!', c: 'both' }, { s: 'hanna', m: 'smile', t: 'باقيات ثلاثة. وحدة تستحي، ووحدة مغرورة، ووحدة على گد البيت.', g: 'explain' }, R('منو المغرورة؟', 'tease'), { s: 'hanna', m: 'smile', t: 'شوفها بعينك.' }]);
    const LABEL = ['شوف الزغيرة', 'شوف الوسطى', 'شوف الچبيرة'], NO = [[T('هاي توصل لصدري. تضيع يم الموقد.', 'smile')], null, [T('هاي أطول مني براس ونص. وين أروح بالسگف؟', 'smile')]];
    let got = false;
    while (!got) {
      g.goal('اختار الشجرة اللي ترهم على البيت', null, ['أنجي گالت: لا تضرب السگف، ولا تضيع يم الموقد.', 'السگف يعلى عليك شوية. الوسطى.']);
      const k = await Promise.race(trees.map((t, i) => g.use({ id: `tree${i}`, at: g.spot('market', SPOTS[i][0], SPOTS[i][1] + 1), r: 1.5, label: LABEL[i] }).then(() => i)));
      trees.forEach((_, i) => g.drop(`tree${i}`));
      if (NO[k]) { g.sound.play('wrong'); await g.say(NO[k]); } else got = true;
    }
    g.sound.play('pick'); g.goal(null);
    await g.say([T('هاي. تفوت من الباب، وتبين من الشباچ.', 'smile'), { s: 'hanna', m: 'smile', t: 'اربطها زين. الشجرة ما تحب المستعجل.', c: 'mid' }]);
    trees[1].remove(); trees = [trees[0], trees[2]];
    const came = [g.out ?? 'zefiro', 'hers'].sort((a, b) => g.dist('ryan', [g.cars[a].d.x, g.cars[a].d.z]) - g.dist('ryan', [g.cars[b].d.x, g.cars[b].d.z]))[0], c = () => g.cars[came]; // the one he came in, hers too
    g.goal('اربط الشجرة على السيارة', () => tailOf(g, c().id), 'من ورا السيارة.');
    await g.use({ id: 'tie', at: () => tailOf(g, c().id), r: 2.6, label: 'اربط الشجرة' });
    g.sound.play('click');
    load = g.build((b, f) => { for (let i = 0; i < 6; i++) b.ball(f.x, f.y + (i % 2) * 0.04, f.z - 0.9 + i * 0.34, 0.42 - i * 0.055, 0.24 - i * 0.02, 0.32, [0.07, 0.17, 0.1], K.leaf, { seg: 9, seed: i }); b.box(f, 0, -0.4, 1.3, 0.05, 0.05, 0.1, [0.6, 0.48, 0.3], K.cloth); }, { x: 0, z: 0, y: 0 });
    const ride = g.each(() => { const d = c().d; load.mesh.position.set(d.x - Math.sin(d.yaw) * 0.35, d.y + 1.42 + c().m.spec.up, d.z - Math.cos(d.yaw) * 0.35); load.mesh.rotation.y = d.yaw; });
    g.safe(g.tell([{ s: 'ryan', wait: 5, t: 'على كيفي. أول شجرة بهالبيت ما توصل مكسورة.' }]));
    try {
      await steady(g, { label: 'الشجرة', goal: () => g.goal('وصّل الشجرة للبيت، على كيفك', 'garden', ['لا بريك قوي، ولا دورة سريعة.', 'إذا مالت الشجرة، أوگف واربطها من جديد.']), car: () => c(), until: () => g.dist('ryan', 'garden') < g.SITES.garden.r + 8 && Math.abs(c().d.v) < 1.5, slip: async () => { g.goal('الشجرة مالت. اربطها من جديد', () => tailOf(g, c().id), 'انزل، وروح لورا السيارة.'); await g.use({ id: 'tie2', at: () => tailOf(g, c().id), r: 2.8, label: 'اربطها زين' }); g.sound.play('click'); } });
    } finally { ride(); }
    await g.until(() => !g.me.car);
    load.remove(); load = null;
    g.goal('دخّل الشجرة للبيت', g.spot('garden', 0, -8.6), 'الباب الأزرگ. أنجي فاتحته.');
    await g.use({ id: 'door-t', at: g.spot('garden', 0, -8.8), r: 1.9, label: 'دخّل الشجرة' });
    g.sound.play('house');
    await open(g, async () => { g.goIn({ ryan: [0, 3.9, Math.PI], anji: [-3.4, 1, 2.2], snooki: [-0.9, 3.9, Math.PI], husky: [-1.6, 3.4, Math.PI] }); g.dogFollow('snooki'); g.dogStay('husky', 'sit'); });
    g.goal('حط الشجرة بمكانها', [g.house.X - 5, g.house.Z + 0.5], 'المكان الفاضي بين الموقد والحايط.');
    await g.use({ id: 'tree', space: 'home', at: [g.house.X - 5.1, g.house.Z + 0.35], r: 1.6, label: 'حط الشجرة' });
    g.goal(null);
    await g.facing('ryan', 'anji');
    await g.say([A('هاي هي.', 'smile', { c: 'both' }), R('والزينة؟', 'smile'), A('ورد أزرگ. مثل الحديقة.', 'soft')]);
    g.w.home.tree ||= 'roses';
    await together.dressed(g);
  } finally { trees.forEach((t) => t.remove()); load?.remove(); g.hud.meter(null); }
}

// ── «ثلاث توديعات»: the afternoon before the boxes ──
export async function boxes(g) {
  const MEN = { hanna: '#7f9bb0', salam: '#6d5a43', sarkis: '#8d8a80' };
  for (const [id, dye] of Object.entries(MEN)) await g.bring(id, { from: 'jojo', bare: true, dye });
  await g.bringCar('van', { from: 'hers', colour: '#76817d' });
  let pile = [];
  try {
    await open(g, async () => {
      g.time2(15.2, 'cloudy'); g.park('hers', 'garden', { shift: -9 }); g.park('van', 'market', { shift: 8 }); g.park('zefiro', 'market', { shift: -6 }); gone(g, 'anji', 'husky', 'jojo');
      g.putAt('hanna', 'market', -6.6, -4.4, 0); g.putAt('sarkis', 'market', 6.8, -4.6, 0); g.putAt('salam', 'market', 11.6, 7.4, -2.2);
      g.putAt('ryan', 'market', -1, 9.6, Math.PI); g.putAt('snooki', 'market', -2.1, 9.9, Math.PI); g.dogFollow('snooki');
      pile = [0, 1, 2].map((i) => { const [x, z] = g.spot('market', 10.4, 5.8); return g.prop('crate', { x, z, y: g.space.floor(x, z) + i * 0.36, yaw: 0.2 + i * 0.14, w: 0.8, d: 0.55, hh: 0.34 }); });
    });
    g.sound.song('warm');
    await g.card({ kicker: 'الفصل السادس · كانون الثاني', title: 'ثلاث توديعات', ms: 2400 });
    await paper(g, { head: 'من أنجي', rows: [['من عند حنّا', 'هيل'], ['من عند سركيس', 'خبز حار'], ['من عند سلام', 'برتقال']], foot: 'ولا تنسى الخبز مثل البارحة.', ok: 'بجيبي' });
    const talk = {
      hanna: ['هيل من العم حنّا', [{ s: 'hanna', m: 'sad', t: 'هلا ريان. هيل؟ خذ. لا، لا تدفع. هدية.', c: 'both' }, R('شنو المناسبة؟', 'smile'), { s: 'hanna', m: 'soft', t: 'ماكو مناسبة. بس… سلّم على أنجي. گلها حنّا ما راح ينساكم.', c: 'close', wait: 0.4 }, R('باچر أشوفك، عمو.', 'think'), { s: 'hanna', m: 'sad', t: 'إي. باچر.', away: true, wait: 0.6 }]],
      sarkis: ['خبز من سركيس', [{ s: 'sarkis', m: 'soft', t: 'خبزتين. وهاي اثنين بعد، للطريق.', c: 'both' }, R('أي طريق؟ خمس دقايق.', 'tease'), { s: 'sarkis', m: 'sad', t: 'كل طريق يبدي بخمس دقايق.', c: 'close', wait: 0.5 }, R('…شكراً، عمو سركيس.', 'think')]],
      salam: ['برتقال من سلام', [{ s: 'salam', m: 'smile', t: 'برتقال؟ حاضر. وعندي صناديق فارغة، قوية. إذا تحتاجون.', c: 'both' }, R('صناديق؟ لشنو؟', 'think'), { s: 'salam', m: 'worried', t: 'لا، هيچي. الواحد ما يعرف شوكت يحتاج صندوق.', c: 'close' }, R('…زين. أگول لأنجي.', 'calm')]],
    };
    await doAll(g, Object.entries(talk).map(([id, [label, lines]]) => ({ id: `buy-${id}`, at: () => g.pos(id), r: 2.6, label, go: async () => { await g.facing(id, 'ryan'); await g.facing('ryan', id); await g.say(lines); g.sound.play('pick'); } })), (left, done) => g.goal(`قائمة أنجي (${n3(done)} من ٣)`, () => left[0] && g.pos(left[0].id.slice(4)), ['حنّا يم محله، وسركيس يم بسطته، وسلام يم سيارته.', 'مو مهم منو أول.']));
    g.clue('goodbyes', 'ثلاثة ودّعوك، ومحد گال ليش');
    const tail = () => tailOf(g);
    g.goal('حط الأغراض بصندوق زفيرو', tail, 'زفيرو واگف يم السوگ.');
    await g.use({ id: 'load', at: tail, r: 2.4, label: 'حط الأغراض' });
    g.sound.play('door'); g.goal(null);
    await g.say([T('واحد ينطيني هيل ببلاش، وواحد خبز للطريق، وواحد يعرض صناديق.', 'think', { c: null }), T('كأنهم يودّعون واحد مسافر.', 'worried', { wait: 0.6 })]);
    const i = await g.choose(['أرجع أسأل سلام: شنو أكو؟', 'أگولها لأنجي. هي تفهم الناس أحسن مني.']);
    g.w.picks.goodbye = i === 0;
    if (i === 0) {
      g.goal('اسأل سلام', () => g.pos('salam')); await g.use({ id: 'why', at: () => g.pos('salam'), r: 2.6, label: 'شنو أكو، سلام؟' }); g.goal(null);
      await g.facing('salam', 'ryan'); await g.facing('ryan', 'salam');
      await g.say([R('سلام. شنو أكو اليوم؟ الكل يحچي وياي مثل آخر مرة.', 'calm', { c: 'both' }), { s: 'salam', m: 'worried', t: 'والله… مو أني اللي لازم أگولها. باچر الصبح أمر عليكم، وأجيب الصناديق.', c: 'close' }, R('زين. مرّ.', 'think'), T('جاوبني، وما جاوبني.', 'think')]);
    } else await g.say([T('أني أسمع الكلام. هي تسمع اللي وراه.', 'soft')]);
    await g.ring('anji');
    await g.direct(async () => { g.frame('ryan', null, 'close'); await g.say([A('نسيت الخبز.', 'tease', { away: true }), R('عندي أربع خبزات. وقصة غريبة.', 'smile', { away: true }), A('تعال احچيها على الچاي.', 'smile', { away: true }), R('خمس دقايق.', 'smile', { away: true })], { keep: true }); });
    g.hang();
    await g.fade(true, 700);
  } finally { pile.forEach((p) => p.remove()); g.unloadCar('van'); g.hang(); }
}

// ── «زفيرو ما يشتغل»: so that when she calls, he can come ──
export async function chain(g) {
  let kit = null;
  try {
    const door = g.spot('ryanHome', 1.6, 5.4);
    await open(g, async () => {
      g.time2(10.8, 'after'); g.park('hers', 'market', { shift: -6 }); g.park('zefiro', 'ryanHome', { shift: 2 }); gone(g, 'anji', 'husky');
      g.putAt('ryan', 'ryanHome', 0.1, 6, 0); g.putAt('snooki', 'ryanHome', 1.2, 5.6, 0); g.dogFollow('snooki');
      kit = g.prop('crate', { x: door[0], z: door[1], yaw: 0.4, w: 0.5, d: 0.34, hh: 0.3 });
    });
    g.sound.song('still');
    await g.card({ kicker: 'الفصل السادس', title: 'زفيرو ما يشتغل', ms: 2000 });
    g.sound.play('message'); g.hud.toast('أنجي: السوگ يگول راح نترك البيت. رايحة أسأل منو گالها.', '', 7000); await g.sleep(2);
    await g.say([T('نترك البيت؟ لهذا ودّعوني البارحة.', 'think')]);
    const z = g.cars.zefiro, seat = () => { const s = Math.sin(z.d.yaw), c = Math.cos(z.d.yaw); return [z.d.x + c * 1.5, z.d.z - s * 1.5]; };
    g.mayDrive = () => false;
    const fails = async (lines) => { g.sound.play('starter'); await g.sleep(1.1); g.sound.play('wrong'); await g.say(lines); };
    g.goal('شغّل زفيرو', seat, 'من باب السايق.');
    await g.use({ id: 'try', at: seat, r: 2.2, label: 'شغّل زفيرو' }); g.goal(null);
    await fails([T('ولا نَفَس.', 'worried'), R('لا اليوم، حبيبي. أنجي بالسوگ وحدها، تسأل منو گالها.', 'soft', { c: 'mid', away: true }), T('إذا دگت، لازم أگدر أوصل.', 'firm')]);
    let ok = false;
    while (!ok) {
      ok = await inOrder(g, {
        title: 'ليش ما يشتغل؟', ask: 'رتّب شنو صار أول، لحد ما سكت الماطور.',
        items: [{ id: 'spark', by: 'البلگات', t: 'ماكو شرارة.' }, { id: 'battery', by: 'البطارية', t: 'نزلت قوتها.' }, { id: 'engine', by: 'الماطور', t: 'ساكت.' }, { id: 'cold', by: 'البارحة بالليل', t: 'برد، تسعة تحت الصفر.' }, { id: 'starter', by: 'السلف', t: 'يطگ وما يدور.' }],
        order: ['cold', 'battery', 'starter', 'spark', 'engine'],
        nudges: ['دوّر على الشي اللي صار قبل ما تفتح الباب.', 'السلف ياكل من البطارية. والشرارة تجي بعد ما يدور.', 'الأخير هو اللي تسمعه: سكوت.'],
        done: 'مو الماطور. البطارية، من البرد. تتصلح.',
      });
      if (!ok) { g.goal('ارجع فكّر بيها من تحب', () => noseOf(g), 'يم بنيد زفيرو.'); await g.use({ id: 'think', at: () => noseOf(g), r: 2.4, label: 'رتّب شنو صار' }); g.goal(null); }
    }
    const step = async (id, text, at, label, words, fx = 'click') => { g.goal(text, at, null); await g.use({ id, at, r: 2.2, label }); g.goal(null); const p = typeof at === 'function' ? at() : at; await g.direct(async () => { await g.face('ryan', ...p, 0.3); await crouch(g, 'ryan', 1.1); g.sound.play(fx); if (words) await g.say([T(words, 'calm', { c: null })], { keep: true }); }); };
    await step('kit', 'جيب شاحن البطارية من باب البيت', door, 'خذ الشاحن', null, 'pick'); kit.remove(); kit = null;
    await step('clean', 'نظّف راس البطارية', () => noseOf(g), 'نظّف البطارية', 'أبيض من الصدى. هذا نص المشكلة.');
    await step('charge', 'وصّل الشاحن', () => noseOf(g), 'وصّل الشاحن', 'الأحمر أول. وبعدين الأسود. وبعدين الصبر.');
    await g.direct(async () => { g.frame('ryan', 'snooki', 'both', { ease: 1.2 }); g.dogStay('snooki', 'sit'); await g.sleep(1.6); await g.say([R('شنو تگول؟ عشر دقايق؟', 'smile', { to: 'snooki' }), { s: null, t: 'سنوكي يگول: عشر دقايق وعظمة.' }], { keep: true }); });
    await g.black(async () => { g.time2(12, 'after'); }, { ms: 600 });
    g.dogFollow('snooki');
    g.mayDrive = null;
    g.goal('جرّب مرة ثانية', () => [z.d.x, z.d.z], 'اركب زفيرو.');
    await g.until(() => g.car?.id === 'zefiro');
    g.sound.play('done');
    g.safe(g.tell([{ s: 'ryan', wait: 1, m: 'smile', t: 'هذا هو. هذا الصوت.' }]));
    const loop = way('ryanHome', 'school'), far = along(loop, 330);
    g.goal('لفة وحدة، حتى البطارية تشحن', far.slice(0, 2), ['سوگ لحد العلامة. لا تطفّي زفيرو.']);
    await g.until(() => g.dist('ryan', far.slice(0, 2)) < 16);
    g.goal('هسه أوگف على جانب الشارع', null, 'وگّف زفيرو.');
    await g.until(() => Math.abs(g.car?.d.v ?? 0) < 0.5);
    g.goal(null);
    await g.say([T('جاهز. إذا أحد احتاج يوصل، أو احتاج أحد يوصله.', 'soft', { c: null, wait: 0.5 })], { keep: true });
    g.clue('ready', 'زفيرو جاهز: إذا أنجي دگت، توصلها');
    await g.fade(true, 700);
  } finally { kit?.remove(); g.mayDrive = null; }
}
