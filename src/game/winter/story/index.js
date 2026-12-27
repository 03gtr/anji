/**
 * The order of things, and the runner that starts, resumes, replays and records them. A chapter has two sides, his and hers,
 * under one id: the device's own person decides which one is told, and nobody is told one before it is known who plays.
 */
import { Stopped } from '../play/core.js';
import { dawn } from './c0-dawn.js';
import { back, boot, dark, lanterns, market } from './c1-old-story.js';
import { count, jojo, storm } from './c2-two-years.js';
import { sharafiyaMemory } from './both.js';
import { prints, weight } from './c3-weight.js';
import { here } from './c4-here.js';
import { feast, newyear } from './c5-feast.js';
import { boxes, calm, chainScene } from './c6-neighbours.js';

export const SCENES = [dawn, back, lanterns, boot, market, dark, storm, count, jojo, weight, prints, here, feast, newyear, boxes, chainScene, calm];
export const CHAPTERS = [
  { id: 'c0', title: { ryan: 'قبل الفجر', anji: 'ضو الحديقة' }, note: { ryan: 'الأشهر اللي ما شافها أحد.', anji: 'ثلاث فجور، وضو يبقى مشعول.' } },
  { id: 'c1', title: 'الحچاية القديمة', note: { ryan: 'ورقة بصندوق السيارة ما تتفق ويا كلام قديم.', anji: 'فوانيس، وكلب مذنب، ووجه تغيّر.' } },
  { id: 'c2', title: 'بعد سنتين', note: { ryan: 'العاصفة، والحبل، وثلاث حچايات ما توگف.', anji: 'العاصفة، وفوانيس على الطريق، وشي ما انگال.' } },
  { id: 'c3', title: 'ثقل الكلام', note: { ryan: 'حطيت كل شي گدامها، وسكتت.', anji: 'هسه تعرفين. وماكو أحد يستعجلچ.' } },
  { id: 'c4', title: 'أني هنا', note: 'دچة، وسكوت، وفانوس.' },
  { id: 'c5', title: 'عيد وسنة جديدة', note: 'بيت يضوي، ومطل ينتظر.' },
  { id: 'c6', title: 'حچي الجيران', note: { ryan: 'ثلاث توديعات غريبة، وسيارة لازم تشتغل، وأنجي تحچي.', anji: 'الفانوس ما چان الشي الوحيد. وإنتِ اللي تسألين.' } },
];
export const MEMORIES = {
  'cairns-made': { title: 'كومات الحجار', text: 'كل فجر حجارة، بالمكان اللي وصل له. الطريق بعده يتذكرها.', of: 'ryan' },
  'garden-light': { title: 'ضو الحديقة', text: 'كل فجر ضو، وأحد بعيد يشوفه وما يگول.', of: 'anji', from: 'dawn' },
  sharafiya: { title: 'ساحة الشرفية', text: 'المكان اللي التقوا بيه. شلون؟ حچايتهم هم.', replay: true },
  lantern17: { title: 'الفانوس ١٧', text: 'تأخر شتائين، وانولع. معلّگ بالعريشة، وبعده ضاوي.' },
  oranges: { title: 'صناديق البرتقال', text: 'جابوهن للنقل. هسه بيهن نعناع، ومحد انتقل.' },
  newyear: { title: 'منتصف الليل على المطل', text: 'عشر ثواني، واثنين ينبحون على الألعاب النارية.', replay: 'newyear' },
};
export const CLUES = {
  face: 'راح يجيب الحبل من السيارة، ورجع بوجه ثاني.', later: 'گال: «باچر أحچيلچ». وما گال شنو.', stare: 'العم جوجو باوع على الفوانيس، وما كمّل كلامه.', unsaid: 'أكو شي ريان يعرفه وما گاله. وهو يعرف إنچ تعرفين.',
  goodbyes: 'حنّا وسركيس وسلام ودّعوك مثل آخر مرة. ومحد گال ليش.', ready: 'زفيرو اشتغل بعد البرد: إذا أنجي دگت، توصلها.',
  boxes: 'سلام جاب صناديق للنقل. السوگ يگول البيت راح ينترك.', stay: 'أنجي گالت لجوجو عند الباب: «سنة كاملة بهالبيت».', knock: 'الناس بطّلت تدگ الباب، لأن انگال إن أنجي ما تحب أحد يجيها. هي چانت تنتظر.',
  source: 'الحچاية مرت من حنّا لسركيس لسلام. وأول واحد گالها چان عند الباب قبلها بيوم.', wall: 'قائمة حايط الفوانيس: أنجي مختارة بإجماع الكل، ويمها «تعتذر» بغير خطها.', mended: 'جوجو يصلّح اللي گاله، باسمه. وإذا ما يعرف، يگول ما أعرف.',
  'say-none': '«محد حجز لكم فانوس». هيچ انگال لأنجي قبل سنتين.', ticket: 'وصل باسم ريان: رقم ١٧، مدفوع، إيد بإيد لأنجي.', hanna: 'العم حنّا يتذكر ريان واگف ساعة بالبرد يختار الفانوس.', hooks: 'الحايط تحت الجنگال ١٧ نظيف: الفانوس بقى معلّگ هواي.',
  ledger: 'الدفتر يگول «انسلّم»، بس التوقيع مو توقيع أنجي.', lantern: 'الفانوس ١٧ بالمخزن. فتيلته ما انولعت.', card: 'كارت الفانوس: «علمود ما يفوتچ أول ضو». ما انفتح.', three: 'ثلاث حچايات انگالت، وكل وحدة يوگف گدامها شي يكذّبها.', jojo: 'جوجو، بلسانه: «ما چان دقيق».',
};

export function addStory(g) {
  const side = (v) => (v && typeof v === 'object' ? v[g.self ?? g.who] : v);
  /** The chapters as this device's person has them: the name and the play are theirs. */
  const mine = SCENES.map((s) => Object.create(s, { title: { get: () => side(s.title) }, play: { get: () => side(s.play) } }));
  const by = (id) => mine.find((s) => s.id === id);
  const next = () => mine.find((s) => !g.w.done.includes(s.id));
  let last = null, how = null; // what runs now, and whether it is the story or a chapter played again
  /** Nobody's story opens on a device that has not said whose it is: it is asked, and without an answer nothing opens. */
  const known = async () => { if (g.self) return true; await g.first.ask(); if (g.dead) return false; if (!g.self) { g.hud.toast('اللعبة لازم تعرف منو يلعب هنا گبل ما تبدي الحچاية.', 'hint', 5200); if (!g.freeOn && !g.inMenu) g.menu.open(); } return Boolean(g.self); };
  const S = (g.story = {
    SCENES: mine, by, next, known,
    get chapters() { return CHAPTERS.map((c) => ({ ...c, title: side(c.title), note: side(c.note) })); },
    get finished() { return ['here', 'feast'].every((id) => g.w.done.includes(id)); },
    /** `once`: this chapter and no further, as when the two of them agreed on one. */
    from(id, o) { return (last = from(id, o)); },
    replay(id) { return (last = replay(id)); },
    /** The same chapter from its beginning, as what it was: the story, or one played again. */
    async again(id) { const was = how, old = last; g.stopStory(); await old; if (!g.dead && !g.inMenu) return was === 'replay' ? S.replay(id) : S.from(id); return undefined; },
    async memory(id) {
      if (MEMORIES[id]?.replay === true) { if (!(await known())) return; g.leaveFree?.(); own(); const ok = await g.run(() => sharafiyaMemory(g), 'memory'); if (ok || (!g.dead && !g.freeOn && !g.inMenu && !g.running)) await g.free({ from: 'memory' }); } else if (MEMORIES[id]?.replay) await S.replay(MEMORIES[id].replay);
    },
  });
  /** Named a moment ago, by the question in front of this very chapter: the hands are theirs before the first picture. */
  const own = () => { if (g.self && g.who !== g.self) g.setWho(g.self); };
  /** Plays on from a chapter until the story hands the world back. True once it did; anything else: it was left on the way. */
  async function from(id, { once = false } = {}) {
    if (!(await known())) return;
    let s = by(id); how = 'story';
    g.keepsake = true;
    while (s) {
      g.w.scene = s.id; g.leaveFree?.(); g.save();
      const ok = await one(s);
      if (g.dead) return;
      if (!ok) return; // stopped by the player: whoever stopped it decides what comes next
      if (!g.w.done.includes(s.id)) g.w.done.push(s.id);
      g.w.scene = null; g.save();
      const n = next();
      s = n && !n.manual && !once ? n : null;
    }
    await g.free({ from: 'story' });
    return true;
  }
  /** One chapter again, for its own sake: progress is not touched. */
  async function replay(id) {
    if (!(await known())) return;
    how = 'replay'; g.keepsake = false; g.leaveFree?.();
    const keep = structuredClone(g.w), shared = Boolean(g.duo?.on);
    const ok = await one(by(id));
    if (g.dead) return;
    if (shared && !g.duo.on) for (const k of g.duo.alone) delete keep[k]; // she has left the shared world meanwhile: her own is back already
    const { notes } = g.w; // what she wrote herself meanwhile stays
    Object.assign(g.w, keep, { notes });
    g.keepsake = !g.inMenu;
    if (ok) await g.free({ from: 'replay' });
    return ok;
  }
  async function one(s) {
    own();
    try { return await g.run(s.play, s.id); } catch (e) {
      if (e instanceof Stopped) return false;
      console.error('[winter]', s.id, e);
      g.hud.toast('صار خلل بهالمشهد. التقدّم محفوظ، والمشهد ينعاد من القائمة.', 'hint', 7000);
      g.stopStory(); await g.free({ from: 'error' });
      return false;
    }
  }
}
