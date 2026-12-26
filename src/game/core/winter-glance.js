/**
 * What the first screen says about the winter without fetching it: whether its story was begun, and what comes next. Only read
 * here, never written. The titles are the winter's own (winter/story/index.js; tests/winter/entry.test.js keeps the two alike).
 */
export const WINTER_KEY = 'snooki-game:w1';
/** [id, title, begins by itself after the one before it] */
export const WINTER_SCENES = [
  ['dawn', 'قبل الفجر', true],
  ['back', 'الحچاية القديمة', true],
  ['lanterns', 'ثلاثة فوانيس', true],
  ['boot', 'رقم ١٧', true],
  ['market', 'سوگ القوش', true],
  ['dark', 'انطفت القرية', true],
  ['storm', 'بعد سنتين', true],
  ['count', 'كلام ما يوگف', true],
  ['jojo', 'ساحة الشرفية', true],
  ['weight', 'ثقل الكلام', true],
  ['prints', 'أثر بالثلج', true],
  ['here', 'أني هنا', true],
  ['feast', 'البيت يضوي', true],
  ['newyear', 'آخر ليلة بالسنة', false],
  ['boxes', 'صناديق', false],
  ['chain', 'منو گال؟', true],
  ['calm', 'بهدوء', true],
];

const list = (v) => (Array.isArray(v) ? v : []);
export function winterGlance(storage) {
  let w = null;
  try { w = JSON.parse((storage ?? globalThis.localStorage)?.getItem(WINTER_KEY) || 'null')?.w ?? null; } catch { /* unreadable: the winter itself knows how to recover it */ }
  const done = list(w?.done), half = WINTER_SCENES.find(([id]) => id === w?.scene), next = half ?? WINTER_SCENES.find(([id]) => !done.includes(id));
  const started = done.length > 0 || Boolean(half);
  return { started, next: next && (half || next[2]) ? next[1] : null };
}
