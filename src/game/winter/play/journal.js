/**
 * Every mission of the winter as one list, for one of them: what is behind them, what they are at, what waits and why it is
 * shut. All of it is read from what the save says was done; nothing here writes, and no word of a page decides anything.
 * States: done · current · ready · wait (on the other one, truly) · locked.
 */
import { MISSIONS as COOP, ARCS as COARCS } from '../coop/words.js';
import { PARTS } from '../coop/logic.js';
import { nyeOpen } from './mail.js';

export const STATES = { current: 'جارية', ready: 'متاحة', wait: 'بانتظار الطرف الآخر', locked: 'مقفولة', done: 'مكتملة' };
export const ORDER = ['current', 'ready', 'wait', 'locked', 'done'];
const num = (n) => n.toLocaleString('ar-IQ');

/** The chapters of the winter. x: { scenes: [{ id, title, chapter }], chapters: [{ id, title, note }], ready, running, live } */
export function storyRows(w, x) {
  const next = x.scenes.find((s) => !w.done.includes(s.id));
  return x.scenes.map((s, i) => {
    const c = x.chapters.find((q) => q.id === s.chapter), base = { group: 'story', id: s.id, kind: 'الحچاية', title: s.title, order: i, reward: 'ذكرى بالدفتر' };
    if (w.done.includes(s.id)) return { ...base, state: 'done', text: c?.note ?? '', replay: true };
    if (s !== next) return { ...base, state: 'locked', text: 'فصل جاي من الحچاية.', lock: `تنفتح بعد «${x.scenes[i - 1].title}».` };
    if (s.id === 'newyear' && !nyeOpen(w, x.ready)) return { ...base, state: 'locked', text: 'ليلة وحدة بالسنة، والقرية كلها من فوگ.', lock: `تنفتح بعد ٣ تحضيرات للعيد (${num(Math.min(3, x.ready))} من ٣).`, far: [Math.min(3, x.ready), 3] };
    const at = x.running === s.id || w.scene === s.id || w.left === s.id;
    return { ...base, state: at ? 'current' : 'ready', text: `من «${c?.title ?? 'الحچاية'}».`, step: x.running === s.id ? x.goal || 'كمّل المشهد لآخره.' : at ? 'المشهد انترك بنصه، ويرجع من أوله.' : 'ابدي الفصل، والباقي يصير وياك.', where: s.id === 'newyear' ? 'يم المطل، لو من هنا مباشرة.' : s.chapter === 'c6' ? 'يم باب بيت الحديقة، لو من هنا مباشرة.' : 'تبدي من مكانها أول ما تضغط.', here: x.running === s.id, go: true };
  });
}
/** «ساعة المي», one's own side of it. x: { missions, arcs, book, who, open(id), title(m), say(text), away } */
export function trailRows(x) {
  const b = x.book, side = x.who === 'anji' ? 1 : 0, l = x.missions;
  return l.map((m, i) => {
    const parts = m[x.who].length, at = b.at?.id === m.id && !b.done.includes(m.id), base = { group: 'trail', id: m.id, kind: 'ساعة المي', title: x.title(m), order: i, reward: '٦٠ نقطة، مرة وحدة' };
    if (b.done.includes(m.id)) return { ...base, state: 'done', text: x.say(m.memory[side]), replay: !x.away, went: true };
    if (!x.open(m.id)) return { ...base, state: 'locked', text: x.arcs.find((a) => a.id === m.arc)?.title ?? '', lock: `تنفتح بعد «${x.title(l[i - 1])}».` };
    const here = x.running === `trail:${m.id}`;
    return { ...base, state: at ? 'current' : 'ready', text: x.say(m.line[side]), step: here ? x.goal || 'كمّل الجزء اللي إنت بيه.' : at && b.at.part ? `كمّلها من الجزء ${num(b.at.part + 1)}.` : 'ابديها من أولها.', where: 'عند ورشة الساعة، لو من هنا مباشرة.', far: at ? [b.at.part, parts] : null, here, go: !x.away, lock: x.away ? 'كل واحد يلعبها بعالمه: ارجع لعالمك أول.' : '' };
  });
}
/** The tasks of the village. x: { list, state(q), own, far(q), words(t), site(q), types, live } */
export const questRows = (x) => x.list.map((q, i) => [q, x.state(q), i]).filter(([, s]) => !['none', 'hidden'].includes(s)).map(([q, s, i]) => {
  const base = { group: 'quest', id: q.id, kind: `القرية: ${x.types[q.type]}`, title: q.title, text: x.words(q.text), order: i, reward: `${num(q.xp)} نقطة` }, far = x.far(q), st = s === 'open' ? q.steps[far[0]] : q.steps[0];
  if (s === 'done') return { ...base, state: 'done' }; if (s === 'shut') return { ...base, state: 'locked', lock: `تنفتح بعد «${x.list.find((k) => k.id === q.after)?.title}».` };
  return { ...base, state: s === 'open' ? 'current' : 'ready', step: st ? x.words(st.text) : '', where: x.site(q), far: s === 'open' ? far : null, on: x.own.on === q.id, go: x.live, drop: s === 'open' && !q.secret };
});
/** The missions for two. x: { book, open(id), bound, may, asked (the id that was offered and not yet answered), on, name, who, names } */
export function coopRows(x) {
  const c = x.book, ids = [...COARCS.flatMap((a) => a.missions), 'coDuel', 'coRelay'];
  return ids.map((id, i) => {
    const M = COOP[id], n = c.done[id] ?? 0, at = c.at[id], arc = COARCS.find((a) => a.missions.includes(id)), base = { group: 'coop', id, kind: 'سوة، بجهازين', title: M.title, text: M.text, order: i, reward: arc ? '٦٠ نقطة، ووسام للسلسلة' : 'أحسن نتيجة تنكتب', roles: [[x.names('ryan'), M.role.ryan], [x.names('anji'), M.role.anji]] };
    const line = x.on === id ? x.line : !x.bound ? 'حديقة أنجي بعد ما مربوطة على هذا الجهاز.' : x.may ? `${x.name} موجود بالحديقة هسه.` : `${x.name} مو بالحديقة هسه، لو نسخته قديمة.`, link = x.who === 'ryan' ? line.replace('موجود ', 'موجودة ').replace('نسخته', 'نسختها') : line;
    const be = x.who === 'ryan' ? 'تكون' : 'يكون';
    if (x.on === id) return { ...base, state: 'current', step: 'شوف اللوحة، واحچي ويا الطرف الثاني.', where: arc?.title, far: at ? [at.s.part, PARTS[id].length] : null, link, here: true, go: true, drop: true };
    if (n && !at) return { ...base, state: 'done', text: M.end, replay: x.may, times: n, link };
    if (!x.open(id)) return { ...base, state: 'locked', lock: `تنفتح بعد «${COOP[arc.missions[arc.missions.indexOf(id) - 1]].title}».` };
    if (!x.bound) return { ...base, state: 'locked', lock: 'تحتاج جهازين مربوطين بحديقة أنجي.' };
    if (x.asked === id) return { ...base, state: 'wait', lock: `وصلت العزيمة، وننتظر جواب ${x.name}.`, link };
    if (!x.may) return { ...base, state: at ? 'current' : 'wait', step: at ? `محفوظة عند الجزء ${num(at.s.part + 1)}. تكمل من تلتقون بالحديقة.` : '', lock: `تبدي من ${be} ${x.name} بالحديقة.`, far: at ? [at.s.part, PARTS[id].length] : null, link, drop: Boolean(at) };
    return { ...base, state: at ? 'current' : 'ready', step: at ? `كمّلوها من الجزء ${num(at.s.part + 1)}.` : 'اعزم الطرف الثاني، وتبدي من يوافق.', where: arc?.title ?? 'حلبة الدرفت', far: at ? [at.s.part, PARTS[id].length] : null, link, go: true, drop: Boolean(at) };
  });
}

/** Everything, for whoever plays: the one place the pages and the telephone read. */
export function missions(g) {
  const w = g.w, who = g.self ?? g.who, D = g.duo, running = g.running ? String(g.running) : '', goal = g.hud?.goal?.text ?? '';
  const l = [...storyRows(w, { scenes: g.story.SCENES, chapters: g.story.chapters, ready: g.readyCount(), running, goal })];
  if (g.trail) { const own = (t) => t.replaceAll('هسكي', g.names('husky')), T = g.trail, side = who === 'anji' ? 1 : 0; l.push(...trailRows({ missions: T.MISSIONS, arcs: T.ARCS, book: T.book(who), who, open: (id) => T.open(id, who), title: (m) => own(m.title[side]), say: own, running, goal, away: Boolean(D?.on) })); }
  const Q = g.quests; l.push(...questRows({ list: Q.list, state: Q.state, own: Q.own, far: Q.far, words: Q.words, types: Q.types, site: (q) => g.siteName(q.site), live: g.freeOn }));
  if (D) { const L = D.link, p = L.doc?.plan; l.push(...coopRows({ book: D.coop.book(), open: D.coop.open, bound: L.bound(), may: L.bound() && D.coop.may(), asked: p && p.k === 'story' && p.until > L.now() && p.from === L.role ? p.id : null, on: D.coop.on, line: D.coop.line, name: g.names(who === 'anji' ? 'ryan' : 'anji'), who, names: g.names })); }
  return l;
}
export const byState = (l) => Object.fromEntries(ORDER.map((s) => [s, l.filter((m) => m.state === s)]));
