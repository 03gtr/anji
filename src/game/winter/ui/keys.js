/**
 * The phone's own keyboard: Arabic with the letters Iraqis write (گ چ پ ڤ), numbers and signs, English, and a few faces.
 * It writes where the caret stands, in the same field a real keyboard writes in, so the two can be mixed freely.
 * What is typed goes into the field and nowhere else: nothing is suggested, learnt or kept.
 */
import { h } from '../../ui/dom.js';
import { line } from './icons.js';

export const LAYERS = {
  ar: [['گ', 'چ', 'پ', 'ڤ', 'أ', 'إ', 'آ', 'ئ', 'ء', 'ؤ'], ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج'], ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'], ['ذ', 'د', 'ر', 'ى', 'ة', 'و', 'ز', 'ظ']],
  num: [['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '٠'], ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['-', '/', ':', '؛', '(', ')', '@', '«', '»', '"'], ['.', '،', '؟', '!', '…', '+', '=', '%']],
  en: [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], ['z', 'x', 'c', 'v', 'b', 'n', 'm', "'"]],
  faces: [['😀', '😂', '🙂', '😉', '😍', '🥰', '😅', '🙈'], ['😢', '😭', '😴', '🤔', '😮', '😎', '🤍', '❤️'], ['👍', '🙏', '👋', '👏', '🌹', '🌼', '☕', '🍞'], ['❄️', '☃️', '🌙', '⭐', '🐕', '🚗', '🎁']],
};
const NAME = { ar: 'أ ب ت', num: '١٢٣', en: 'abc', faces: '🙂' };
const segments = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ar', { granularity: 'grapheme' }) : null;
/** How many code units the last visible sign before the caret takes: a face with a joiner goes in one press. */
export const lastSign = (t) => (t ? (segments ? [...segments.segment(t)].at(-1).segment.length : [...t].at(-1).length) : 0);

/** Writes `text` over the selection of a field, or removes what stands before the caret when `text` is null. */
export function press(field, text) {
  let a = field.selectionStart ?? field.value.length, b = field.selectionEnd ?? a;
  if (text === null) { if (a === b) a -= lastSign(field.value.slice(0, a)); if (a === b) return false; text = ''; }
  const max = field.maxLength; if (max > 0 && field.value.length - (b - a) + text.length > max) return false;
  field.setRangeText(text, a, b, 'end');
  field.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

/**
 * field(): the element being written in. onOwn(): the person wants their device's own keyboard instead.
 * Returns { el, layer(name), dispose }.
 */
export function createKeys({ field, onOwn = null, click = () => {} }) {
  let layer = 'ar', upper = false, held = 0;
  const el = h('<div class="w-keysb" role="group" aria-label="لوحة المفاتيح" dir="ltr"></div>');
  const K = (d, t, c = '', label = '') => `<button type="button" tabindex="-1" class="${c}" ${d} ${label ? `aria-label="${label}"` : ''}>${t}</button>`;
  const safe = (c) => c.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  function draw() {
    const rows = LAYERS[layer].map((r) => r.map((c) => { const x = upper && layer === 'en' ? c.toUpperCase() : c; return K(`data-c="${safe(x)}"`, safe(x)); }));
    const shift = layer === 'en' ? K('data-shift', line('<path d="M12 5l7 8h-4v6H9v-6H5z"/>'), `is-tool ${upper ? 'is-on' : ''}`, 'حرف كبير') : '';
    const back = K('data-back1', line('<path d="M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4"/>'), 'is-tool', 'امسح');
    const others = Object.keys(LAYERS).filter((k) => k !== layer);
    el.dataset.layer = layer;
    el.innerHTML = `${rows.map((r, i) => `<div>${i === rows.length - 1 ? shift : ''}${r.join('')}${i === rows.length - 1 ? back : ''}</div>`).join('')}<div>${others.map((k) => K(`data-l="${k}"`, NAME[k], 'is-tool')).join('')}${K('data-c=" "', 'مسافة', 'is-space')}${K('data-line', line('<path d="M19 6v6H6M10 8l-4 4 4 4"/>'), 'is-tool', 'سطر جديد')}${onOwn ? K('data-own', line('<rect x="3" y="5" width="18" height="10" rx="2"/><path d="M7 9h.01M11 9h.01M15 9h.01M8 12h8M9 19l3 2 3-2"/>'), 'is-tool', 'كيبورد الجهاز') : ''}</div>`;
  }
  const rub = () => { const f = field(); if (f) press(f, null); };
  const stop = () => { clearTimeout(held); held = 0; };
  // the press must not take the caret out of the field
  el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b) return; e.preventDefault(); stop();
    if ('back1' in b.dataset) { rub(); const again = () => { rub(); held = setTimeout(again, 55); }; held = setTimeout(again, 420); }
  });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(k, stop);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'), d = b?.dataset; if (!d) return; e.stopPropagation();
    const f = field(); if (!f) return;
    if (d.l) { layer = d.l; upper = false; draw(); return; }
    if ('shift' in d) { upper = !upper; draw(); return; }
    if ('own' in d) return onOwn();
    click();
    if ('back1' in d) { if (e.detail === 0) rub(); return; } // a pointer did it already; this is a press without one
    press(f, 'line' in d ? '\n' : d.c);
    if (upper) { upper = false; draw(); }
  });
  draw();
  return { el, layer(k) { layer = k; draw(); }, dispose: stop };
}
