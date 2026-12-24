/** The order of things, and the runner that starts, resumes, replays and records them. */
import { Stopped } from '../play/core.js';
import { dawn } from './c0-dawn.js';
import { back, boot, dark, lanterns, market } from './c1-old-story.js';
import { count, jojo, sharafiyaMemory, storm } from './c2-two-years.js';
import { prints, weight } from './c3-weight.js';
import { here } from './c4-here.js';
import { feast, newyear } from './c5-feast.js';
import { boxes, calm, chainScene } from './c6-neighbours.js';

export const SCENES = [dawn, back, lanterns, boot, market, dark, storm, count, jojo, weight, prints, here, feast, newyear, boxes, chainScene, calm];
export const CHAPTERS = [
  { id: 'c0', title: 'قبل الفجر', note: 'الأشهر اللي ما شافها أحد.' },
  { id: 'c1', title: 'الحچاية القديمة', note: 'ورقة بصندوق السيارة ما تتفق ويا كلام قديم.' },
  { id: 'c2', title: 'بعد سنتين', note: 'العاصفة، والحبل، وثلاث حچايات ما توگف.' },
  { id: 'c3', title: 'ثقل الكلام', note: 'أنجي تعرف. وماكو أحد يستعجلها.' },
  { id: 'c4', title: 'أني هنا', note: 'دچة، وسكوت، وفانوس.' },
  { id: 'c5', title: 'عيد وسنة جديدة', note: 'بيت يضوي، ومطل ينتظر.' },
  { id: 'c6', title: 'حچي الجيران', note: 'الفانوس ما چان الشي الوحيد. وأنجي هي اللي تسأل.' },
];
export const MEMORIES = {
  'cairns-made': { title: 'كومات الحجار', text: 'كل فجر حجارة، بالمكان اللي وصل له. الطريق بعده يتذكرها.' },
  sharafiya: { title: 'ساحة الشرفية', text: 'المكان اللي التقوا بيه. شلون؟ حچايتهم هم.', replay: true },
  lantern17: { title: 'الفانوس ١٧', text: 'تأخر شتائين، وانولع. معلّگ بالعريشة، وبعده ضاوي.' },
  oranges: { title: 'صناديق البرتقال', text: 'جابوهن للنقل. هسه بيهن نعناع، ومحد انتقل.' },
  newyear: { title: 'منتصف الليل على المطل', text: 'عشر ثواني، واثنين ينبحون على الألعاب النارية.', replay: 'newyear' },
};
export const CLUES = {
  boxes: 'سلام جاب صناديق للنقل. السوگ يگول البيت راح ينترك.', stay: 'أنجي گالت لجوجو عند الباب: «سنة كاملة بهالبيت».', knock: 'الناس بطّلت تدگ الباب، لأن انگال إن أنجي ما تحب أحد يجيها. هي چانت تنتظر.',
  source: 'الحچاية مرت من حنّا لسركيس لسلام. وأول واحد گالها چان عند الباب قبلها بيوم.', wall: 'قائمة حايط الفوانيس: أنجي مختارة بإجماع الكل، ويمها «تعتذر» بغير خطها.', mended: 'جوجو يصلّح اللي گاله، باسمه. وإذا ما يعرف، يگول ما أعرف.',
  'say-none': '«محد حجز لكم فانوس». هيچ انگال لأنجي قبل سنتين.', ticket: 'وصل باسم ريان: رقم ١٧، مدفوع، إيد بإيد لأنجي.', hanna: 'العم حنّا يتذكر ريان واگف ساعة بالبرد يختار الفانوس.', hooks: 'الحايط تحت الجنگال ١٧ نظيف: الفانوس بقى معلّگ هواي.',
  ledger: 'الدفتر يگول «انسلّم»، بس التوقيع مو توقيع أنجي.', lantern: 'الفانوس ١٧ بالمخزن. فتيلته ما انولعت.', card: 'كارت الفانوس: «علمود ما يفوتچ أول ضو». ما انفتح.', three: 'ثلاث حچايات انگالت، وكل وحدة يوگف گدامها شي يكذّبها.', jojo: 'جوجو، بلسانه: «ما چان دقيق».',
};

export function addStory(g) {
  const by = (id) => SCENES.find((s) => s.id === id);
  const next = () => SCENES.find((s) => !g.w.done.includes(s.id));
  const S = (g.story = {
    SCENES, by, next,
    get finished() { return ['here', 'feast'].every((id) => g.w.done.includes(id)); },
    /** Plays on from a scene until the story hands the world back. */
    async from(id) {
      let s = by(id);
      g.keepsake = true;
      while (s) {
        g.w.scene = s.id; g.leaveFree?.(); g.save();
        const ok = await one(s);
        if (g.dead) return;
        if (!ok) return; // stopped by the player: whoever stopped it decides what comes next
        if (!g.w.done.includes(s.id)) g.w.done.push(s.id);
        g.w.scene = null; g.save();
        const n = next();
        s = n && !n.manual ? n : null;
      }
      await g.free({ from: 'story' });
    },
    /** One scene again, for its own sake: progress is not touched. */
    async replay(id) {
      g.keepsake = false; g.leaveFree?.();
      const keep = structuredClone(g.w), shared = Boolean(g.duo?.on);
      const ok = await one(by(id));
      if (g.dead) return;
      if (shared && !g.duo.on) for (const k of g.duo.alone) delete keep[k]; // she has left the shared world meanwhile: her own is back already
      const { notes } = g.w; // what she wrote herself meanwhile stays
      Object.assign(g.w, keep, { notes });
      g.keepsake = !g.inMenu;
      if (ok) await g.free({ from: 'replay' });
    },
    async memory(id) {
      if (MEMORIES[id]?.replay === true) { g.leaveFree?.(); const ok = await g.run(() => sharafiyaMemory(g), 'memory'); if (ok || (!g.dead && !g.freeOn && !g.inMenu && !g.running)) await g.free({ from: 'memory' }); } else if (MEMORIES[id]?.replay) await S.replay(MEMORIES[id].replay);
    },
  });
  async function one(s) {
    try { return await g.run(s.play, s.id); } catch (e) {
      if (e instanceof Stopped) return false;
      console.error('[winter]', s.id, e);
      g.hud.toast('صار خلل بهالمشهد. التقدّم محفوظ، والمشهد ينعاد من القائمة.', 'hint', 7000);
      g.stopStory(); await g.free({ from: 'error' });
      return false;
    }
  }
}
