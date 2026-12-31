/** Beside the trail: a race that can be run again and again, and a small scene for whoever found all eight teeth of the clock. */
import { open } from '../story/kit.js';
import { K, col } from '../world/batch.js';
import { L, bring } from './acts.js';
import { easier } from '../story/kit.js';

const R = L('ryan'), A = L('anji'), HN = L('hanna');
/** Where Yonan's boy lost them: one near each place everybody knows. */
export const GEARS = [['garden', -13, 14], ['market', 9, 6], ['church', -7, 15], ['school', 9, 12], ['lookout', -5, 6], ['fuel', 8, 10], ['club', -8, 11], ['meeting', 8, 7]];
const COURSE = [[7, 8], [22, 6], [27, -9], [14, -20], [-9, -19], [-21, -4], [-13, 10], [0, 8]];
const race = async (g, T) => {
  const S = T.S, dog = g.who === 'anji' ? 'husky' : 'snooki', pts = COURSE.map((p) => S.at('workshop', ...p)); let i = 0, won = null;
  await open(g, () => { g.time2(null, 'clear'); T.solo('workshop', 0, 8, Math.PI / 2); g.put(dog, ...S.at('workshop', 0, 9.4), Math.PI / 2); g.actors[dog].follow = null; });
  const flags = pts.map(([x, z], k) => T.keep(g.build((b, f) => { b.tube(0, -0.2, 1.5, 0, 0.035, 0.03, 6, col('#6d4a2e'), K.wood); b.box(f, 0.26, 0, 0.5, 0.03, 1.1, 1.45, col(k === pts.length - 1 ? '#c9a24a' : '#a3413a'), K.cloth); }, { x, z }))); void flags;
  for (const n of ['٣', '٢', '١']) { g.hud.toast(n, '', 800); g.sound.play('tick'); await g.sleep(0.8); } g.hud.toast('يلا!', 'good', 1000); g.sound.play('bark', { deep: dog === 'snooki' });
  let t = 0; const off = g.each((dt) => { if (!g.paused && !g.busy) t += dt; const q = g.actors[dog]?.goal; if (q) { q.pace ??= q.speed; q.speed = g.paused ? 0 : q.pace; if (g.paused) q.t -= dt; } }); // a pause is a pause for the dog too
  const run = (async () => { for (const [k, p] of pts.entries()) { await g.walk(dog, ...p, { speed: easier(g, 3, 3.9, 4.6), near: 0.9, timeout: 20 }); if (k === 3) { g.actors[dog].h.stance('sniff'); g.hud.toast(`${g.names(dog)} ${dog === 'husky' ? 'شمّت شي ونست' : 'شم شي ونسى'} السباق.`, '', 2200); const from = t; await g.until(() => t - from >= 3); g.actors[dog].h.stance('stand'); } } won ??= dog; })().catch(() => {});
  try { while (i < pts.length) { g.goal(`العلم ${(i + 1).toLocaleString('ar-IQ')} من ${pts.length.toLocaleString('ar-IQ')}`, pts[i], [g.her(['اركض من علم لعلم بالترتيب.', 'اركضي من علم لعلم بالترتيب.']), g.her(['سنوكي يوگف يشم يم العلم الرابع. هاي فرصتك.', `${g.names('husky')} توگف تشم يم العلم الرابع. هاي فرصتچ.`])]); await g.until(() => !g.busy && g.dist(g.who, pts[i]) < 2.4); i++; g.sound.play('pick'); } won ??= g.who; } finally { off(); g.goal(null); } void run;
  T.best('race', Math.round(t * 10) / 10); const me = g.who === 'anji' ? A : R, line = won === g.who ? [g.her(['فزت! لا تباوعلي هيچ. النتيجة نتيجة.', 'فزت! لا تباوعيلي هيچ. النتيجة نتيجة.']), 'laugh'] : [g.her(['خسرت. من واحد وگف بنص السباق يشم حجرة.', 'خسرت. من وحدة وگفت بنص السباق تشم حجرة.']), 'tired']; g.actors[dog].h.stance('bow'); g.dogFollow(dog);
  await g.say([me(line[0], line[1], { c: 'both', to: dog })]);
};
const teeth = async (g, T) => {
  await bring(g, 'hanna'); const S = T.S;
  await open(g, () => { g.time2(17.2, 'clear'); T.pair('workshop', 1.2, -0.4, Math.PI); g.put('hanna', ...S.at('workshop', -1.4, -0.6), Math.PI / 2); g.sound.song('warm'); }); await g.facing('hanna', g.who);
  await g.say([A('ثمن أسنان، عمو. متفرقة بكل القرية.', 'smile', { c: 'both' }), HN('ثمنية؟ أني ضيّعت ثمنية بيوم واحد. چنت ألعب بيهن وأمشي.', 'laugh', { c: 'close' }), R('ويونان؟ عصّب؟', 'think'), HN('گال: زين. هسه الساعة مشت بكل القرية.', 'soft', { c: 'close', away: true, wait: 0.7 }), A('ما چان يگول شي عادي، هذا الرجال.', 'laugh', { c: 'both' }), HN('كلها چان يگولها عادي. إحنا اللي سمعناها بعدين.', 'soft', { c: 'close' })]);
  await g.direct(async () => { g.sound.play('ring', { f: 784 }); await g.sleep(0.5); g.sound.play('ring', { f: 988 }); await g.sleep(0.9); });
  await g.say([HN('هاي مو الجبيرة. هاي ساعة زغيرة سوّاها إلي. ما اشتغلت من يومها.', 'surprise', { c: 'close' }), R('هسه اشتغلت.', 'soft', { c: 'both' })]);
};
export const EXTRA = [
  { id: 'race', small: true, arc: 'half', title: ['سباق ويا سنوكي', 'سباق ويا هسكي'], line: ['ثمن أعلام حول الورشة. وسنوكي ما يعرف يخسر.', 'ثمن أعلام حول الورشة. وهسكي ما تعرف تخسر.'], lock: 'ينفتح بعد «نص القرص».', memory: ['ثمن أعلام، وكلب، ونتيجة عليها خلاف.', 'ثمن أعلام، وكلب، ونتيجة عليها خلاف.'], when: (b) => b.done.includes('below'), ryan: [race], anji: [race] },
  { id: 'teeth', small: true, arc: 'night', title: ['الساعة الزغيرة', 'الساعة الزغيرة'], line: ['ثمن أسنان رجعن. وعمو حنّا عنده بيهن حچاية.', 'ثمن أسنان رجعن. وعمو حنّا عنده بيهن حچاية.'], lock: 'ينفتح من تلگى الأسنان الثمنية، وبعد «ليلة المي».', memory: ['ساعة زغيرة، مال ولد، اشتغلت بعد خمسين سنة.', 'ساعة زغيرة، مال ولد، اشتغلت بعد خمسين سنة.'], when: (b) => b.done.includes('ring') && GEARS.every((_, i) => b.bits.includes(`gear-${i}`)), ryan: [teeth], anji: [teeth] },
];
