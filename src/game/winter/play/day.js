/**
 * Days and what people do with them. Plain rules with no clock of their own: the same day, hour and weather always give the
 * same answer, so nothing has to be simulated while nobody looks and everything can be tested.
 */

/** Day 0 of the winter. */
const START = Date.UTC(2026, 11, 22);
const WEEK = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTH = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
export function dateOf(day) {
  const d = new Date(START + Math.floor(day) * 864e5), m = d.getUTCMonth(), n = d.getUTCDate(), w = d.getUTCDay();
  return { n, m, y: d.getUTCFullYear(), week: WEEK[w], text: `${WEEK[w]} ${n.toLocaleString('ar-IQ')} ${MONTH[m]}`, off: w === 5 || w === 0, feast: m === 11 && (n === 24 || n === 25), newyear: (m === 11 && n === 31) || (m === 0 && n === 1) };
}
/** The story has dates of its own; the calendar never runs behind them. */
export const STORY_DAY = { storm: 0, count: 1, jojo: 1, weight: 1, here: 1, feast: 3, newyear: 10, boxes: 13, chain: 13, calm: 13 };
export const dayAfter = (day, done) => Math.max(day, ...done.map((id) => STORY_DAY[id] ?? 0));
export const clock = (h) => { const t = Math.floor((((h % 24) + 24) % 24) * 60); return `${Math.floor(t / 60).toLocaleString('ar-IQ')}:${String(t % 60).padStart(2, '0').replace(/\d/g, (d) => Number(d).toLocaleString('ar-IQ'))}`; };

/**
 * Where Ryan is when he is not with her: { id, site, at: [x, z, yaw] in the site's frame, text, now: said on the phone,
 * reach: 'free' | 'busy' | 'asleep' }. `site: null` is somewhere the winter does not go. Work is only «شغل»: the game does not
 * say what he does.
 */
const PLAN = {
  sleep: { site: 'ryanHome', at: null, reach: 'asleep', text: 'نايم' },
  run: { site: 'club', at: [2, 9, 0.6], reach: 'free', text: 'يركض يم النادي', now: 'أركض. لا تضحكين على صوتي.' },
  breakfast: { site: 'ryanHome', at: [0.6, 4.4, 0], reach: 'free', text: 'يتريگ بالبيت', now: 'أتريگ. چاي وخبز حار.' },
  work: { site: null, at: null, reach: 'busy', text: 'بالشغل', now: 'بالشغل، بس عندي دقيقة إلچ.' },
  lunch: { site: 'market', at: [-1.4, -1.4, 0.2], reach: 'free', text: 'يتغدى بالسوگ', now: 'بالسوگ، يم العم حنّا.' },
  dogs: { site: 'church', at: [-6, 11, 2.4], reach: 'free', text: 'يمشّي سنوكي', now: 'أمشّي سنوكي. أو هو يمشّيني.' },
  drive: { site: 'lookout', at: [2.4, 7.4, 0], reach: 'free', text: 'طالع بالسيارة', now: 'بالمطل. الطريق فاضي.' },
  garage: { site: 'garden', at: [11.4, -6.4, 0.4], reach: 'free', text: 'يم السيارات بالكراج', now: 'يم الكراج، إيدي كلها دهن.' },
  sport: { site: 'club', at: [-2, 8, 0], reach: 'free', text: 'يتمرن بالنادي', now: 'بالنادي. خلصت تقريباً.' },
  friends: { site: 'meeting', at: [3.4, 6, -2.2], reach: 'free', text: 'ويا ربعه بالساحة', now: 'ويا الربع. يسلّمون عليچ.' },
  evening: { site: 'garden', at: [-1.6, 9.8, 1.2], reach: 'free', text: 'بالحديقة', now: 'بالحديقة. الفانوس ضاوي.' },
};
export function ryanAt({ hour, day = 0, weather = 'cloudy' }) {
  const d = dateOf(day), h = ((hour % 24) + 24) % 24, bad = weather === 'heavy' || weather === 'rain', even = Math.floor(day) % 2 === 0, p = (id) => ({ id, ...PLAN[id] });
  if (h >= 23.2 || h < 5.6) return p('sleep');
  if (h < 7) return p(bad || !even ? 'breakfast' : 'run');
  if (h < 8.3) return p('breakfast');
  if (h < 13.4) return p(d.off || d.feast || d.newyear ? (h < 10.6 ? 'dogs' : 'garage') : 'work');
  if (h < 14.6) return p('lunch');
  if (h < 16.6) return p(bad ? 'garage' : 'dogs');
  if (h < 18.6) return p(bad ? 'garage' : 'drive');
  if (h < 20) return p(even ? 'sport' : 'friends');
  return p('evening');
}

/** The same for Anji, when Ryan is the one being played and they are apart. */
export function anjiAt({ hour, day = 0, weather = 'cloudy' }) {
  const d = dateOf(day), h = ((hour % 24) + 24) % 24, bad = weather === 'heavy' || weather === 'rain', at = (id, site, spot, reach, text) => ({ id, site, at: spot, reach, text, now: '' });
  if (h >= 22.8 || h < 6.6) return at('sleep', 'anjiHome', null, 'asleep', 'نايمة');
  if (h < 8) return at('breakfast', 'anjiHome', [-0.8, 4.4, 0], 'free', 'تتريگ بالبيت');
  if (h < 14) return d.off || d.feast || d.newyear ? at('walk', 'church', [-6, 11, 2.4], 'free', 'تتمشى ويا كلبتها') : at('work', null, null, 'busy', 'بالدوام');
  if (h < 16) return at('market', 'market', [-1.4, -1.4, 0.2], 'free', 'بالسوگ');
  return bad ? at('home', 'anjiHome', null, 'free', 'بالبيت') : at('garden', 'garden', [-1.6, 9.8, 1.2], 'free', 'بالحديقة');
}

// ── what she needs ──
/** 1 is well fed, wide awake, full of life. In game hours: hungry after about seven, sleepy after sixteen. */
export const NEEDS = { food: 1 / 11, sleep: 1 / 21, energy: 1 / 16 };
export const rested = () => ({ food: 0.85, sleep: 0.95, energy: 0.9 });
const in01 = (v) => Math.min(1, Math.max(0, v));
export function pass(n, hours, { asleep = false, resting = false } = {}) {
  if (asleep) return { food: Math.max(0.3, in01(n.food - hours * 0.035)), sleep: in01(n.sleep + hours / 7), energy: in01(n.energy + hours / 7) };
  // it stops at a tenth: a tired person is tired, never punished
  return { food: Math.max(0.1, n.food - hours * NEEDS.food), sleep: Math.max(0.1, n.sleep - hours * NEEDS.sleep), energy: resting ? in01(n.energy + hours / 3) : Math.max(0.1, n.energy - hours * NEEDS.energy) };
}
export const eat = (n, much = 0.6) => ({ ...n, food: in01(n.food + much), energy: in01(n.energy + 0.12) });
export const WORDS = {
  food: ['جوعانة كلش', 'جوعانة', 'مو جوعانة', 'شبعانة'], sleep: ['عيونها تسد', 'نعسانة', 'صاحية', 'صاحية ومرتاحة'], energy: ['تعبانة كلش', 'تعبانة شوية', 'زينة', 'كلها نشاط'],
};
export const step = (v) => (v < 0.2 ? 0 : v < 0.42 ? 1 : v < 0.75 ? 2 : 3);
/** The one thing worth a word, or null. */
export const calls = (n) => { const k = Object.keys(NEEDS).filter((x) => step(n[x]) < 2).sort((a, b) => n[a] - n[b])[0]; return k ? { k, level: step(n[k]) } : null; };
/** The hour she gets up when she lies down now: morning after a night, an hour and a half after a nap. */
export const wakes = (hour) => (hour >= 20 || hour < 4.5 ? { hour: 7.2, hours: (7.2 - hour + 24) % 24, night: true } : { hour: (hour + 1.6) % 24, hours: 1.6, night: false });
