/**
 * What Anji dreams. Each dream is a small place of its own, with its own light, something to do with her hands, and an end.
 * Nothing in a dream changes the story: it adds one page to the dream journal and nothing else. She can wake whenever she
 * likes. They are remembered feelings, not records: a dream says so itself when it touches something that really was.
 */
import { K, col } from '../world/batch.js';
import { Stopped } from './core.js';

const X = -9000, Z = 9300, R = 30;
const A = (t, m = 'soft', o = {}) => ({ s: 'anji', t, m, ...o }), Y = (t, m = 'soft', o = {}) => ({ s: 'ryan', t, m, ...o });
const after = (id) => (w) => w.done.includes(id), always = () => true;
const NIGHT = { zen: '#0b1238', hor: '#3a3f7a', light: '#a9b4ff', ground: '#3a3560', near: 7, far: 42, power: 1.15, night: 1 };
const STONE = col('#8f8bb5'), PALE = col('#c9c6e6'), GLOW = col('#ffd9a0'), ICE = col('#bcd8ff'), WOOD = col('#6a5570');

/** The seven, in the order they come. */
export const DREAMS = [
  { id: 'lamps', title: 'ساحة بلا اسم', when: always, page: 'ساحة، وخمس فوانيس تضوي من أمر يمها. مو مثل ما صار. مثل ما يحس.' },
  { id: 'road', title: 'الطريق اللي يعرفني', when: always, page: 'مشيت وما خفت أضيع. كل عمود يضوي قبل لا أوصله.' },
  { id: 'garden', title: 'حديقة من زجاج', when: always, page: 'ورد من ثلج. ألمسه، يصير ورد من صدگ.' },
  { id: 'dogs', title: 'مطاردة الضو', when: always, page: 'سنوكي وصديقته يركضون ورا ضو صغير. ومحد يريد يلزمه.' },
  { id: 'talk', title: 'دچة بنص البحر', when: after('here'), page: 'حچينا بلا صوت، وفهمنا كل شي.' },
  { id: 'echo', title: 'أربع أبواب', when: after('chain'), page: 'ثلاث أبواب تحچي عني. والرابع ينتظر أدگه.' },
  { id: 'hope', title: 'صباح ما صار بعد', when: after('newyear'), page: 'ميز، وشمس، وكراسي أكثر من اللازم. كأن أحد جاي.' },
];
const LIGHT = {
  lamps: { ...NIGHT, hor: '#4a3f73', light: '#d8b6ff' }, road: { ...NIGHT, zen: '#071126', hor: '#2c4a6e', light: '#9cc6ff', far: 34 },
  garden: { ...NIGHT, zen: '#16305e', hor: '#7fa9d8', light: '#d4ecff', ground: '#5a6f9a', near: 10, far: 50, snow: 0.5, night: 0.7 }, dogs: { ...NIGHT, zen: '#1c1a4d', hor: '#8a5f9e', light: '#ffc9e4', far: 52 },
  talk: { ...NIGHT, zen: '#060d26', hor: '#1f3d66', light: '#a8c8ff', ground: '#22406a', near: 9, far: 60 }, echo: { ...NIGHT, zen: '#1a1c2c', hor: '#5b6078', light: '#c3c9de', ground: '#454860', near: 5, far: 30 },
  hope: { zen: '#8fb7e6', hor: '#ffd9b0', light: '#fff0d8', ground: '#b89a78', near: 16, far: 70, power: 1.7, sun: 1.5, night: 0, cloud: 0.1 },
};
const FLOOR = { lamps: '#6d6796', road: '#3c4a68', garden: '#dce9f8', dogs: '#6f5f96', talk: '#274d78', echo: '#6c7086', hope: '#b8b87c' };

export function addDreams(g) {
  const { hud, sky, sound } = g;
  const space = { name: 'dream', floor: () => 0, height: () => 0, ceiling: null, solids: function* () { yield* solid; }, edge: (x, z) => Math.hypot(x - X, z - Z) < R - 2, lamps: [] };
  let solid = [], built = [], offs = [], awake = null;
  const P = (x, z) => [X + x, Z + z];
  const build = (fn, x = 0, z = 0, y = 0, yaw = 0) => { const o = g.build(fn, { x: X + x, z: Z + z, y, yaw, space: 'dream' }); built.push(o); return o; };
  const prop = (n, x, z, o = {}) => { const p = g.prop(n, { x: X + x, z: Z + z, y: 0, space: 'dream', ...o }); built.push(p); return p; };
  const thing = (t) => { const off = g.thing({ space: 'dream', r: 1.6, ...t }); offs.push(off); return off; };
  const use = (label, x, z, r = 1.7) => { const [px, pz] = P(x, z); return g.use({ id: `dream-${label}-${x}-${z}`, space: 'dream', at: [px, pz], r, label }); };
  /** Several things in any order; each answers when it is touched. */
  const each = (list, label, f) => new Promise((ok, no) => { let n = 0; for (const [i, [x, z]] of list.entries()) { const id = `dream-${i}`, off = thing({ id, at: P(x, z), r: 1.7, label, act: () => { off(); sound.play('glow', { n }); f(i, ++n); if (n === list.length) g.sleep(1.4).then(ok, no); } }); } });
  const say = (id, t, ms = 4200) => hud.subtitle(id ? g.names(id) : '', t, ms);
  const here = (id, x, z, yaw = 0) => { const a = g.actors[id]; if (a.car) g.leaveSeat(id); a.follow = null; g.put(id, X + x, Z + z, yaw); };
  const glowAt = (list) => { space.lamps = list.map(([x, z, k = 1, y = 2]) => [X + x, Z + z, 9, k, y]); };

  const PLAY = {
    async lamps() {
      const at = [[-5, 4], [5, 7], [-6.5, 12], [6, 15], [0, 20]], l = at.map(([x, z]) => prop('lantern', x, z, { on: false, s: 1.6, space: 'dream', post: 1 }));
      build((b, f) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; b.box(f, Math.cos(a) * 11, 12 + Math.sin(a) * 11, 2.2, 0.5, 0, 0.9 + (i % 3) * 0.7, i % 2 ? STONE : PALE, K.plaster); } });
      g.goal('ضوّي الفوانيس، وحدة وحدة', null, ['امشي يم أي فانوس مطفي.', 'خمس فوانيس. الأخير بنهاية الساحة.']);
      say('anji', 'أعرف هالساحة. أو… ما أعرفها. بس تعرفني.');
      const lit = [];
      await each(at, 'ضوّيه', (i, n) => { l[i].set({ on: true }); lit.push([...at[i], 1.4]); glowAt(lit.slice(-4)); if (n === 2) say(null, 'أحد يمشي بنفس الوقت، من الجهة الثانية.'); if (n === 4) say('anji', 'مو مثل ما صار. أحلى، لأني أعرف شلون كمّلت.'); });
      here('ryan', 0.9, 24, Math.PI); g.goal(null);
      await g.walk('ryan', X + 0.6, Z + 21.4, { near: 0.4, timeout: 5 }); await g.facing('ryan', 'anji');
      await g.say([Y('تأخرتي؟', 'smile'), A('لا. ضوّيت الدرب بس.', 'smile')]);
    },
    async road() {
      const N = 7, at = Array.from({ length: N }, (_, i) => [Math.sin(i * 0.9) * 5, -20 + i * 6.4]);
      const posts = at.map(([x, z], i) => { const side = i % 2 ? 1.6 : -1.6, mk = (on) => (b, f) => { b.tube(0, 0, 2.6, 0, 0.05, 0.04, 8, STONE, K.metal, { cap: true }); b.ball(0, 2.75, 0, 0.17, 0.2, 0.17, on ? GLOW : STONE, on ? K.bulb : K.metal, { seg: 9, lump: 0, r: 0.2 }); void f; }; return { o: build(mk(false), x + side, z), mk, x, z, on: false }; });
      build((b, f) => { for (let i = 1; i < N; i++) { const [ax, az] = at[i - 1], [bx, bz] = at[i], n = 6; for (let k = 0; k < n; k++) { const t = k / n; b.box(f, ax + (bx - ax) * t, az + (bz - az) * t, 1.9, 0.85, 0, 0.03, k % 2 ? STONE : PALE, K.plaster); } } });
      here('anji', at[0][0], at[0][1] - 2.5, 0); g.cam.recentre(0);
      g.goal('امشي. الطريق يعرف', () => { const p = posts.find((q) => !q.on); return p ? P(p.x, p.z) : null; }, 'كل عمود يضوي من تقربين منه.');
      say('anji', 'هذا الطريق أعرفه بالسيارة. مشي أول مرة.');
      let n = 0; const LINES = { 3: 'زفيرو يندگ من بعيد. مو مستعجل.', 5: 'ولا مرة ضعت هنا. ولا مرة.' };
      const off = g.each(() => { const p = posts.find((q) => !q.on); if (p && g.dist('anji', P(p.x, p.z)) < 3.2) { p.on = true; p.o.redo(p.mk(true)); sound.play('glow', { n }); n++; glowAt(posts.filter((q) => q.on).slice(-4).map((q) => [q.x, q.z, 1.3, 2.4])); if (LINES[n]) say(n === 3 ? null : 'anji', LINES[n]); } });
      offs.push(off);
      await g.until(() => n >= N);
      g.goal(null); say(null, 'والطريق كله صار ضو، من أوله لآخره.'); await g.sleep(4);
    },
    async garden() {
      const at = [[-6, -2], [4.5, 1], [-3, 6], [7, 8], [0, 12]], C = ['#d0506a', '#2d57c4', '#ffb454', '#c85fb0', '#4aa37a'];
      const mk = (c) => (b) => { b.tube(0, 0, 0.75, 0, 0.022, 0.018, 6, c ? col('#3d7a4c') : ICE, c ? K.leaf : K.paint); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; b.ball(Math.cos(a) * 0.12, 0.8, Math.sin(a) * 0.12, 0.09, 0.05, 0.09, c ? col(c) : ICE, c ? K.cloth : K.paint, { seg: 7, lump: 0, seed: i }); } b.ball(0, 0.83, 0, 0.06, 0.05, 0.06, c ? GLOW : ICE, c ? K.bulb : K.paint, { seg: 7, lump: 0 }); };
      const fl = at.map(([x, z]) => build(mk(null), x, z));
      build((b) => { for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 4 + (i % 23), h = 0.12 + (i % 5) * 0.07; b.tube(Math.cos(a) * r, 0, h, 4 + Math.sin(a) * r, 0.02, 0.004, 4, ICE, K.paint); } });
      build((b, f) => { for (const [x, z] of [[-10, 14], [10, 15], [-13, 0], [13, -3], [3, 21]]) { b.tube(f.x + x, 0, 1.6, f.z + z, 0.16, 0.09, 8, PALE, K.paint); for (let i = 0; i < 4; i++) b.tube(f.x + x, 1 + i * 0.7, 2.1 + i * 0.7, f.z + z, 1.5 - i * 0.33, 0.05, 11, ICE, K.paint); } });
      g.goal('المسي ورد الثلج', null, ['خمس وردات من زجاج بين الأشجار.', 'اقربي من وحدة والمسيها.']);
      say('anji', 'لو تنفست عليها، تذوب؟');
      await each(at, 'المسيها', (i, n) => { fl[i].redo(mk(C[i])); if (n === 2) say('anji', 'ما ذابت. تلونت.'); if (n === 4) say(null, 'ومن تحت الثلج، صوت خفيف. الأرض تتنفس.'); });
      g.goal(null); say('anji', 'چانت هنا كل الوگت. بس تنتظر أحد يلمسها.'); await g.sleep(4.4);
    },
    async dogs() {
      for (const [d, x] of [['snooki', -2], ['husky', 2]]) { here(d, x, 3, Math.PI); g.actors[d].still = false; }
      const orb = build((b) => { b.ball(0, 0, 0, 0.17, 0.17, 0.17, GLOW, K.bulb, { seg: 12, lump: 0, r: 0.1 }); }, 0, 8, 0.6);
      build((b, f) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 8 + (i % 9) * 2; b.ball(f.x + Math.cos(a) * r, 0, f.z + 4 + Math.sin(a) * r, 1.4 + (i % 4) * 0.5, 0.35, 1.2 + (i % 3) * 0.6, i % 2 ? STONE : PALE, K.cloth, { seg: 9, lump: 0.1, seed: i }); } });
      const spots = [[7, 10], [-8, 6], [0, -8]];
      let o = [0, 8], to = [0, 8], t = 0, n = 0;
      offs.push(g.each((dt) => {
        t += dt; o = [o[0] + (to[0] - o[0]) * Math.min(1, dt * 1.5), o[1] + (to[1] - o[1]) * Math.min(1, dt * 1.5)];
        orb.move(X + o[0], Z + o[1], 0.75 + Math.sin(t * 2) * 0.18); glowAt([[o[0], o[1], 1.8, 1.1]]);
        for (const [i, d] of ['snooki', 'husky'].entries()) { const a = g.actors[d]; if (!a.goal && g.dist(d, P(...o)) > 2.4) g.walk(d, X + o[0] + (i ? 1.1 : -1.1), Z + o[1] - 0.8, { speed: 4.6, near: 0.6, timeout: 5 }).catch(() => {}); }
      }));
      g.goal('الحگي الضو الصغير', () => P(...o), 'اقربي منه. راح يهرب شوية، هاي اللعبة.');
      say('anji', 'سنوكي؟ شنو لگيت؟');
      for (const s of spots) { await g.until(() => g.dist('anji', P(...o)) < 2.1 && Math.hypot(o[0] - to[0], o[1] - to[1]) < 0.6); sound.play('glow', { n }); if (n === 0) sound.play('bark', {}); to = s; n++; if (n === 2) say('anji', 'ما أريد ألزمه. أريد أركض وراه.', 3600); }
      await g.until(() => g.dist('anji', P(...o)) < 2.1 && Math.hypot(o[0] - to[0], o[1] - to[1]) < 0.6);
      g.goal(null); sound.play('glow', { n: 6 }); to = [o[0], o[1]]; g.actors.snooki.goal = g.actors.husky.goal = null;
      g.dogStay('snooki', 'sit'); g.dogStay('husky', 'lie'); say(null, 'وگف الضو بيناتهم، ونام. والاثنين گعدوا يحرسوه.'); await g.sleep(4.6);
    },
    async talk() {
      build((b, f) => { b.box(f, 0, 6, 2, 0.44, 0.42, 0.47, WOOD, K.wood); b.box(f, 0, 6.24, 2, 0.05, 0.6, 1, WOOD, K.wood); for (const k of [-0.8, 0.8]) b.box(f, k, 6, 0.09, 0.4, 0, 0.42, WOOD, K.wood); for (let i = 0; i < 10; i++) b.box(f, 0, -8 + i * 1.35, 1.5, 0.9, 0, 0.05, i % 2 ? PALE : STONE, K.plaster); b.tube(f.x, 0, 0.04, f.z + 6, 3, 3, 30, STONE, K.plaster, { cap: true }); });
      for (let i = 0; i < 9; i++) prop('lantern', Math.cos(i * 2.1) * (6 + i * 1.6), 6 + Math.sin(i * 2.1) * (5 + i * 1.5), { on: true, s: 1.1 });
      glowAt([[0, 4.6, 1.5, 2.2], [5, 8, 1], [-5, 4, 1]]);
      const seat = async (id, x) => { const a = g.actors[id]; Object.assign(a, { x: X + x, z: Z + 5.96, yaw: Math.PI, v: 0, goal: null, y: 0.04 }); a.h.pose('sit', { time: 0.7 }); };
      here('ryan', 0.45, 5.4, Math.PI); await seat('ryan', 0.45);
      here('anji', 0, -8.5, 0); g.cam.recentre(0);
      g.goal('امشي للدچة', P(0, 5), 'أحد گاعد، ومخلّي مكان.');
      await use('اگعدي يمه', -0.4, 5, 1.9); g.goal(null); await seat('anji', -0.45); await g.sleep(0.9);
      await g.say([A('وين إحنا؟', 'calm', { c: 'both' }), Y('ما أدري. بس الماي ما يوصل للدچة.', 'smile')]);
      const i = await g.choose(['نحچي؟', 'نسكت؟']);
      await g.say(i === 0 ? [Y('إنتِ دا تحچين من الصبح.', 'smile'), A('وما طلع صوتي!', 'surprise'), Y('أدري. وسمعته كله.', 'soft')] : [A('…', 'soft', { c: 'both' }), Y('…', 'soft', { wait: 1.6 }), A('هاي أحلى مرة نسكت بيها.', 'smile', { wait: 1 })]);
    },
    async echo() {
      const D = [[-7.5, 4], [-2.6, 8], [2.6, 8], [7.5, 4]], WORDS = ['«أنجي ما تحب أحد يجيها.»', '«أنجي راح تترك البيت.»', '«أنجي اعتذرت.»', null];
      const door = (open) => (b, f) => { b.box(f, 0, 0, 1.5, 0.22, 0, 2.5, open ? col('#4a6fa8') : STONE, K.wood); b.box(f, -0.82, 0, 0.16, 0.32, 0, 2.7, WOOD, K.wood); b.box(f, 0.82, 0, 0.16, 0.32, 0, 2.7, WOOD, K.wood); b.box(f, 0, 0, 1.9, 0.34, 2.5, 2.72, WOOD, K.wood); if (open) b.ball(f.x + 0.5, 1.15, f.z - 0.16, 0.07, 0.07, 0.07, GLOW, K.bulb, { seg: 8, lump: 0 }); };
      const l = D.map(([x, z], i) => { solid.push({ x: X + x, z: Z + z, yaw: 0, w: 1.9, d: 0.4, h: 3 }); void i; return build(door(false), x, z); });
      glowAt([[0, 3, 1, 3]]);
      g.goal('أي باب إلچ؟', null, ['قربي من كل باب واسمعي.', 'ثلاثة يحچون عنچ. واحد بس يخليچ إنتِ تدگين.']);
      say('anji', 'أربع أبواب. ومن ورا الأبواب… صوت يحچي باسمي.');
      const heard = new Set();
      offs.push(g.each(() => { for (const [i, [x, z]] of D.entries()) if (!heard.has(i) && g.dist('anji', P(x, z - 1)) < 2) { heard.add(i); sound.play('glow', { n: 0 }); say(null, WORDS[i] ?? '(هالباب ساكت.)', 3600); } }));
      await new Promise((ok) => { for (const [i, [x, z]] of D.entries()) thing({ id: `dream-door${i}`, at: P(x, z - 1), r: 1.7, label: 'دگي هالباب', act: () => { if (i < 3) { sound.play('wrong'); say('anji', ['هذا مو صوتي.', 'محد سألني.', 'ما گلت هيچي.'][i], 3000); } else { l[3].redo(door(true)); sound.play('house'); glowAt([[7.5, 2.6, 2, 2]]); ok(); } } }); });
      g.goal(null); say('anji', 'هذا الوحيد اللي سكت حتى أحچي أني.'); await g.sleep(3.6); say(null, 'والأبواب الثانية صارت حيطان. مجرد حيطان.'); await g.sleep(3.4);
    },
    async hope() {
      const table = (n) => (b, f) => { b.box(f, 0, 0, 3.4, 1.1, 0.72, 0.78, col('#e9e2d0'), K.cloth); for (const [x, z] of [[-1.5, 0.4], [1.5, 0.4], [-1.5, -0.4], [1.5, -0.4]]) b.box(f, x, z, 0.08, 0.08, 0, 0.72, WOOD, K.wood); if (n > 0) { b.tube(f.x, 0.78, 1, f.z, 0.07, 0.09, 10, col('#5b87b8'), K.paint); for (let i = 0; i < 6; i++) b.ball(f.x + Math.cos(i) * 0.09, 1.1 + (i % 2) * 0.06, f.z + Math.sin(i) * 0.09, 0.07, 0.06, 0.07, col(['#d0506a', '#ffb454', '#ece6da'][i % 3]), K.cloth, { seg: 7, lump: 0 }); } if (n > 1) for (let i = 0; i < 6; i++) b.tube(f.x - 1.25 + i * 0.5, 0.78, 0.86, f.z + (i % 2 ? 0.32 : -0.32), 0.05, 0.06, 10, col('#c9ced6'), K.paint, { cap: true }); if (n > 2) for (const x of [-0.8, 0.8]) b.tube(f.x + x, 0.78, 0.83, f.z, 0.24, 0.24, 16, col('#c98a4a'), K.cloth, { cap: true }); };
      const t = build(table(0), 0, 6); solid.push({ x: X, z: Z + 6, yaw: 0, w: 3.4, d: 1.1, h: 1 });
      const things = [[-7, 2, 'خذي الورد', '#d0506a'], [6.5, 1, 'خذي الكاسات', '#c9ced6'], [1, 15, 'خذي الخبز', '#c98a4a']];
      const left = things.map(([x, z, , c]) => build((b, f) => { b.box(f, 0, 0, 0.6, 0.6, 0, 0.6, WOOD, K.wood); b.ball(f.x, 0.72, f.z, 0.16, 0.12, 0.16, col(c), K.cloth, { seg: 8, lump: 0.1 }); }, x, z));
      build((b, f) => { for (const [x, z] of [[-11, 12], [10, 14], [-13, -4], [13, -2], [0, 24]]) { b.tube(f.x + x, 0, 2.2, f.z + z, 0.2, 0.12, 8, WOOD, K.bark); for (let i = 0; i < 5; i++) b.ball(f.x + x + Math.cos(i * 1.3) * 0.9, 2.7 + (i % 2) * 0.5, f.z + z + Math.sin(i * 1.3) * 0.9, 1, 0.8, 1, i % 2 ? col('#f3c9d6') : col('#e9a9bf'), K.leaf, { seg: 8, lump: 0.25, seed: i }); } for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 3 + (i % 20); b.ball(f.x + Math.cos(a) * r, 0.1, f.z + 5 + Math.sin(a) * r, 0.05, 0.05, 0.05, col(['#ffffff', '#ffd36b', '#e58aa5'][i % 3]), K.cloth, { seg: 5, lump: 0 }); } });
      say('anji', 'ربيع؟ متى صار ربيع؟');
      for (const [i, [x, z, label]] of things.entries()) {
        g.goal(['جيبي الورد للميز', 'هسه الكاسات. ست', 'والخبز'][i], P(x, z), 'امشي للعلامة، وبعدين ارجعي للميز.');
        await use(label, x, z); left[i].remove(); sound.play('pick'); g.goal('حطيها عالميز', P(0, 6), 'الميز بالنص.'); await use('حطيها هنا', 0, 4.6, 2.6); t.redo(table(i + 1)); sound.play('glow', { n: i + 2 });
        say('anji', ['لمنو كل هذا؟', 'ست كاسات. ما عديت. إيدي عدت.', 'هسه يجون.'][i], 3400);
      }
      g.goal(null); say(null, 'خطوات من بعيد، وضحكة تعرفها. وقبل لا تلتفت…'); await g.sleep(4.4);
    },
  };

  function clear() { offs.forEach((f) => f()); offs = []; built.forEach((o) => o.remove()); built = []; solid = []; space.lamps = []; }
  const api = (g.dreams = {
    list: DREAMS,
    /** The next one she has not had, if this night has one in it: the first nights do, then every second. */
    next() { const w = g.w, d = DREAMS.find((x) => !w.dreams.includes(x.id) && x.when(w)); return d && (w.dreams.length < 2 || w.day % 2 === 0 || w.done.at(-1) === 'calm') ? d : null; },
    get on() { return Boolean(awake); },
    /** Ends it from wherever it is. */
    wake() { awake?.(); },
    /** `kept`: whoever called looks after the black before and after. Resolves true when it was dreamt to its end. */
    async play(id, { kept = false } = {}) {
      // out of the car first: where somebody stands is only known once they stand there
      if (g.me.car) await g.leave();
      const d = DREAMS.find((x) => x.id === id), was = { space: g.space, who: g.who, song: sound.playing, clock: g.clockHeld, goal: hud.goal }, cast = Object.fromEntries(['ryan', 'anji', 'snooki', 'husky'].map((k) => { const a = g.actors[k]; return [k, { space: a.space, x: a.x, z: a.z, yaw: a.yaw, follow: a.follow, car: a.car, wait: a.waits }]; }));
      let ended = false, busy = g.busy;
      if (!kept) await hud.fade(true, 600);
      try {
        g.clockHeld = true;
        for (const k of ['ryan', 'snooki', 'husky']) { if (g.actors[k].car) g.leaveSeat(k); if (g.actors[k].car) g.leaveNow(k); g.actors[k].follow = null; }
        clear();
        build((b, f) => { b.tube(f.x, -0.3, 0, f.z, R, R, 48, col(FLOOR[id]), K.plaster, { cap: true }); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; b.ball(f.x + Math.cos(a) * (R + 1), -0.4, f.z + Math.sin(a) * (R + 1), 3.4, 1 + (i % 5) * 0.55, 3.4, col(FLOOR[id]), K.cloth, { seg: 9, lump: 0.12, seed: i }); } });
        // she can wake from the first moment of it, also while it is still fading in
        const stop = new Promise((ok) => { awake = () => ok('woke'); });
        g.onHalt(() => awake?.());
        g.setSpace(space); sky.dream = LIGHT[id];
        if (g.who !== 'anji') g.setWho('anji'); // hers, on a device of hers or on one that is nobody's
        here('anji', 0, -6, 0); g.me.h.feel({});
        g.cam.mode('walk', { time: 0 }); g.cam.recentre(0);
        hud.el.classList.add('is-dream'); sound.song('dream');
        g.busy = 0;
        await hud.fade(false, 1400);
        hud.place(d.title, true);
        ended = (await Promise.race([PLAY[id]().then(() => 'end', (e) => { if (e instanceof Stopped) return 'woke'; throw e; }), stop])) === 'end';
      } catch (e) { if (!(e instanceof Stopped)) throw e; } finally {
        awake = null;
        // the menu may have taken the world back already; then there is nothing left to undo here but our own things
        if (!g.dead && g.space === space) { if (!ended) g.halt(); await hud.fade(true, 900); }
        const mine = !g.dead && g.space === space;
        if (!g.dead) { clear(); for (const k of [...g.things.keys()]) if (k.startsWith('dream-')) g.drop(k); g.clockHeld = was.clock; }
        if (mine) {
          sky.dream = null; hud.el.classList.remove('is-dream'); g.busy = busy; hud.closeTalk?.();
          g.setSpace(was.space);
          if (g.who !== was.who) g.setWho(was.who);
          for (const [k, c] of Object.entries(cast)) { const a = g.actors[k]; g.put(k, c.x, c.z, c.yaw); a.space = c.space; a.follow = c.follow; a.waits = c.wait; }
          if (g.freeOn) g.freeGoal(); else hud.setGoal(was.goal);
          sound.song(was.song); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
          if (ended && !g.w.dreams.includes(id)) { g.w.dreams.push(id); g.note?.('dream', d.title, { quiet: true }); hud.toast(`انكتب بدفتر الأحلام: ${d.title}`, 'good', 4200); }
          if (!kept) hud.fade(false, 900);
          g.save();
        }
      }
      return ended;
    },
  });
  return api;
}
