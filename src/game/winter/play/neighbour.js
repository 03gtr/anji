/**
 * Jojo at his gate, next door. Friendly, always with news. Some of what he says does not agree with what anybody can go and
 * see for themselves, and nobody points that out: whoever listens twice notices. After the story has caught up with him he
 * learns two new words, «ما أعرف», and uses them.
 */
import { faceJojo } from '../story/c6-neighbours.js';

/** By the garden's wall, outside: x, z in the garden's frame, and the way he faces. */
export const NEXT_DOOR = [-9.5, 23.4, 0.35];
const J = (t, m = 'calm', o = {}) => ({ s: 'jojo', t, m, ...o });

/** Before anybody asked: [what he says, what he says when he is asked whether he is sure]. */
const NEWS = [
  { id: 'n-snow', t: 'الثلج خلص هالسنة. گالوها بالراديو.', sure: 'يعني… الراديو چان يخربش.', later: 'گال الثلج خلص. وهسه دا ينزل.', seen: (g) => g.sky.state.w.cover > 0.4 },
  { id: 'n-road', t: 'محد يصعد طريق المطل بالشتا. ولا واحد.', sure: 'هيچي الكل يگول.', later: 'گال محد يصعد للمطل. لعد منو صفّ الحجار؟', seen: (g) => g.w.done.includes('dawn') },
  { id: 'n-salam', t: 'سلام باع سيارته. حرامات.', sure: 'سمعتها. يمكن ناوي يبيعها.', later: 'سلام؟ شفته البارحة يسوقها.', seen: () => true },
];
const AFTER = [
  [J('ها… لا، ما عندي خبر اليوم.', 'calm'), J('غريبة شگد يطول النهار هيچي.', 'tired', { wait: 0.5 })],
  [J('سألوني عنكم الصبح.', 'calm'), J('گلت: ما أعرف. ادگوا بابهم.', 'soft', { wait: 0.6 })],
  [J('تثلج باچر؟ ما أعرف.', 'think'), J('بس الهوا بارد. هاي أعرفها.', 'smile', { wait: 0.4 })],
];
const BETWEEN = [
  [J('هلا.', 'sad'), J('الحديقة حلوة هالسنة. بس هاي اللي أگدر أگوله.', 'tired', { wait: 0.6 })],
  [J('مريت على الفانوس. ضاوي.', 'soft'), J('زين اللي ضوى.', 'sad', { wait: 0.6 })],
];

export async function neighbour(g) {
  const w = g.w, who = g.who, done = (id) => w.done.includes(id), P = (t, m = 'calm', o = {}) => ({ s: who, t, m, ...o });
  await g.facing('jojo', who);
  // she put it off: whenever she is ready, it is here
  if (done('calm') && !w.seen.includes('jojo-told')) {
    if (who !== 'anji') { await g.say([J('هلا ريان. … أنجي زينة؟', 'worried', { c: 'both' }), P('اسألها. هي تحچي عن روحها.', 'calm')]); return; }
    const i = await g.choose(['عمو، أريد أحچي وياك بشغلة.', 'صباح الخير. (وامشي)']);
    if (i === 0) await faceJojo(g); else await g.say([J('صباح النور.', 'worried')]);
    g.save();
    return;
  }
  if (done('calm') || done('jojo')) {
    const l = done('calm') ? AFTER : done('here') ? BETWEEN : BETWEEN.slice(0, 1), k = done('calm') ? 'after' : 'between', n = l.findIndex((x, i) => !w.seen.includes(`${k}-${i}`)), i = n < 0 ? Math.floor(g.time / 7) % l.length : n;
    if (n >= 0) w.seen.push(`${k}-${i}`);
    await g.say(l[i]);
    g.save();
    return;
  }
  const n = NEWS.find((x) => !w.seen.includes(x.id)) ?? NEWS[Math.floor(g.time / 7) % NEWS.length], first = !w.seen.includes(n.id);
  await g.say([J(first ? 'هلا بالجيران! سمعتوا آخر خبر؟' : 'هلا هلا!', 'smile', { c: 'both' }), J(n.t, 'think')]);
  const i = await g.choose(['متأكد؟', 'إي؟ مع السلامة.']);
  await g.say([i === 0 ? J(n.sure, 'think') : J('الله وياكم. إذا سمعت شي أگولكم.', 'smile')]);
  if (first) w.seen.push(n.id);
  g.save();
  // the one who listened notices by himself, a little later, if it can be seen from here
  if (first && n.seen(g)) { await g.sleep(5); if (!g.busy && g.freeOn) g.hud.subtitle(g.names(who), n.later, 4200); }
}
