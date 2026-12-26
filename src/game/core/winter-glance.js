/**
 * What the first screen says about the winter without fetching it: whether its story was begun, and what comes next. Only read
 * here, never written. The titles are the winter's own (winter/story/index.js; tests/winter/entry.test.js keeps the two alike).
 * A chapter the two live differently has a title for each: this device's person decides, and where nobody was named none is given.
 */
export const WINTER_KEY = 'snooki-game:w1', WINTER_DEVICE = 'snooki-game:winter-device';
/** [id, title (or one for each), begins by itself after the one before it] */
export const WINTER_SCENES = [
  ['dawn', { ryan: 'قبل الفجر', anji: 'ضو الحديقة' }, true],
  ['back', 'الحچاية القديمة', true],
  ['lanterns', 'ثلاثة فوانيس', true],
  ['boot', { ryan: 'رقم ١٧', anji: 'وين نعلّگهم؟' }, true],
  ['market', { ryan: 'سوگ القوش', anji: 'أول ضو بالبيت' }, true],
  ['dark', 'انطفت القرية', true],
  ['storm', { ryan: 'بعد سنتين', anji: 'ضو على الطريق' }, true],
  ['count', { ryan: 'كلام ما يوگف', anji: 'شي ما انگال' }, true],
  ['jojo', { ryan: 'ساحة الشرفية', anji: 'قبل ما يجي' }, true],
  ['weight', 'ثقل الكلام', true],
  ['prints', { ryan: 'صفحة الجبل', anji: 'أثر بالثلج' }, true],
  ['here', 'أني هنا', true],
  ['feast', 'البيت يضوي', true],
  ['newyear', 'آخر ليلة بالسنة', false],
  ['boxes', { ryan: 'ثلاث توديعات', anji: 'صناديق' }, false],
  ['chain', { ryan: 'زفيرو ما يشتغل', anji: 'منو گال؟' }, true],
  ['calm', 'بهدوء', true],
];

const list = (v) => (Array.isArray(v) ? v : []);
export function winterGlance(storage) {
  const read = (k) => JSON.parse((storage ?? globalThis.localStorage)?.getItem(k) || 'null');
  let w = null, self = null;
  try { const d = read(WINTER_DEVICE)?.self; if (d === 'ryan' || d === 'anji') self = d; } catch { /* nobody is named */ }
  try { w = read(WINTER_KEY)?.w ?? null; } catch { /* unreadable: the winter itself knows how to recover it */ }
  const done = list(w?.done), half = WINTER_SCENES.find(([id]) => id === w?.scene && !done.includes(id)), next = half ?? WINTER_SCENES.find(([id]) => !done.includes(id));
  const started = done.length > 0 || Boolean(half);
  const title = next && (half || next[2]) ? next[1] : null;
  return { started, self, next: typeof title === 'string' ? title : (title?.[self] ?? null) };
}
