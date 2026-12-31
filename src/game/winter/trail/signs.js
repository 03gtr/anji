/**
 * The eight marks of Yonan's clock, and the short sign one player shows the other: four marks that carry which mission it was,
 * who played it and what they chose or found there. It is how two devices that are not connected help each other: one is read
 * aloud, or photographed, and pressed on the other. Nothing is sent anywhere. Pure.
 */
export const MARKS = [
  { id: 'sun', name: 'الشمس', d: 'M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M5 5l1.7 1.7M17.3 17.3L19 19M19 5l-1.7 1.7M6.7 17.3L5 19' },
  { id: 'moon', name: 'الگمر', d: 'M16.5 3.5a9 9 0 1 0 4 13.5A8 8 0 0 1 16.5 3.5z' },
  { id: 'drop', name: 'المي', d: 'M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z' },
  { id: 'leaf', name: 'الورقة', d: 'M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8' },
  { id: 'key', name: 'المفتاح', d: 'M8 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 11l9 9M16 16l3-3M13.5 13.5l2-2' },
  { id: 'eye', name: 'العين', d: 'M2.5 12C6 6.5 9 5 12 5s6 1.5 9.5 7C18 17.5 15 19 12 19s-6-1.5-9.5-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z' },
  { id: 'bell', name: 'الجرس', d: 'M5 17c2-2 2-4 2-7a5 5 0 0 1 10 0c0 3 0 5 2 7zM10 20h4M12 5V3' },
  { id: 'paw', name: 'أثر الچلب', d: 'M12 12.5c-3 0-5 3-5 5 0 3 3 2.5 5 2.5s5 .5 5-2.5c0-2-2-5-5-5zM6 8v3M10 4.5v3.5M14 4.5v3.5M18 8v3' },
];
export const markSvg = (i) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MARKS[i].d}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const HIDE = 0b101101010011, sum = (n, who, v) => (n * 7 + who * 5 + v * 3 + 11) & 15;
/** (mission number 0…15, 'ryan' | 'anji', 0…7) → four marks, as their numbers. */
export function toSign(n, who, v) {
  const w = who === 'anji' ? 1 : 0, bits = (((n & 15) << 8) | (w << 7) | ((v & 7) << 4) | sum(n & 15, w, v & 7)) ^ HIDE;
  return [9, 6, 3, 0].map((s) => (bits >> s) & 7);
}
/** Four marks → { n, who, v }, or null when they were not read right. */
export function ofSign(marks) {
  if (!Array.isArray(marks) || marks.length !== 4 || marks.some((m) => !Number.isInteger(m) || m < 0 || m > 7)) return null;
  const bits = marks.reduce((a, m) => (a << 3) | m, 0) ^ HIDE, n = bits >> 8, w = (bits >> 7) & 1, v = (bits >> 4) & 7;
  return (bits & 15) === sum(n, w, v) ? { n, who: w ? 'anji' : 'ryan', v } : null;
}
