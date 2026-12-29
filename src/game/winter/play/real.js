/**
 * Out of the game and to the real person: a call, a message, a share. The game writes a proposal; the one who plays changes
 * it, says to whom, and presses. Nothing is dialled or sent by the game, no address book is asked for, a number is used for
 * the one press and kept nowhere, and what happened out there is known only from what the player says when they come back.
 *
 * What the platforms promise (read 2026-12-29): `tel:` asks before it dials on an iPhone and refuses * and #; `sms:` opens the
 * message app, and Apple does not promise that a text in the link arrives, so the text can always be copied; the share sheet
 * (navigator.share) needs a press and never tells which app was chosen.
 */
import { esc } from '../../ui/dom.js';
import { openSheet } from '../ui/papers.js';

const LATIN = (t) => t.replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
/** A number as people write one, or '' when it is none: + and 5–15 digits. Service codes (* and #) are never taken. */
export function phoneNumber(raw) { const t = LATIN(String(raw ?? '')).trim(); if (!/^[+\d][\d\s().-]*$/.test(t)) return ''; const d = t.replace(/[^\d+]/g, ''); return /^\+?\d{5,15}$/.test(d) ? d : ''; }
export const telHref = (raw) => { const n = phoneNumber(raw); return n ? `tel:${n}` : ''; };
/** Without a number the message app opens and the person is chosen there. */
export const smsHref = (text, raw = '') => `sms:${phoneNumber(raw)}?&body=${encodeURIComponent(String(text ?? '').slice(0, 300))}`;

export function addReal(g, { nav = globalThis.navigator, leave = null } = {}) {
  const { hud, sound } = g, her = (m, f) => (g.who === 'anji' ? f : m), them = () => g.names(g.who === 'anji' ? 'ryan' : 'anji');
  const go = leave ?? ((href) => { const a = document.createElement('a'); a.href = href; a.rel = 'noopener'; a.style.display = 'none'; document.body.append(a); a.click(); a.remove(); });
  /** Resolves true when the player says it happened, false when not today. */
  g.real = ({ kind, title, text = '', words = '' }) => new Promise((ok) => {
    let page = 'ask', way = '', said = text; const share = typeof nav?.share === 'function';
    const s = openSheet(g, '<div class="w-paperwrap"><div class="w-cook w-real"></div></div>', { cls: 'w-dim', title, onClose: (v) => ok(v === true) }), box = s.el.querySelector('.w-real');
    g.onHalt?.(() => s.close());
    const B = (d, t, c = '') => `<button type="button" class="w-b ${c}" ${d}>${t}</button>`, note = (t) => `<p class="w-ph-q">${t}</p>`;
    const draw = () => {
      box.innerHTML = page === 'ask' ? `<small>خارج اللعبة، ويا ${esc(them())} الحقيقي</small><h3>${esc(title)}</h3><p class="w-say">${esc(words)}</p>
        ${kind === 'call' ? `<label class="w-field"><span>الرقم</span><input class="w-in" type="tel" inputmode="tel" autocomplete="off" dir="ltr" data-n aria-describedby="w-real-n"></label><p class="w-ph-q" id="w-real-n">${her('إنت تكتبه', 'إنتِ تكتبيه')}. اللعبة ما تعرفه وما تحفظه.</p><div class="w-row">${B('data-tel', her('افتح الاتصال', 'افتحي الاتصال'), 'is-main')}${B('data-self', 'أدگ من تلفوني بنفسي')}</div>` : `<label class="w-field"><span>${her('النص، غيّره براحتك', 'النص، غيّريه براحتچ')}</span><textarea class="w-in" maxlength="300" data-t>${esc(said)}</textarea></label><div class="w-row">${share ? B('data-share', her('شاركه', 'شاركيه'), 'is-main') : ''}${B('data-sms', 'تطبيق الرسايل', share ? '' : 'is-main')}${B('data-copy', her('انسخ النص', 'انسخي النص'))}</div>`}
        ${note(`هالزر يطلّعك من اللعبة لتطبيق ثاني، وهناك ${her('إنت اللي تأكد', 'إنتِ اللي تأكدين')}. اللعبة ما تدگ وما ترسل شي وحدها.`.replace('يطلّعك', her('يطلّعك', 'يطلّعچ')))}<p class="w-warn" role="status" data-bad></p><div class="w-row">${B('data-no', 'مو اليوم')}</div>`
        : `<small>رجعة للحديقة</small><h3>${kind === 'call' ? her('حچيت وياها؟', 'حچيتي وياه؟') : 'وصل الكلام؟'}</h3><p class="w-say">اللعبة ما تعرف شنو صار برّه، ولا تتجسس. كلمت${her('ك', 'چ')} تكفي.</p>${way === 'none' ? note('إذا ما انفتح شي: هالجهاز ممكن ما بيه تطبيق اتصال أو رسايل. تلفون' + her('ك', 'چ') + ' يكفي.') : ''}<div class="w-row">${B('data-yes', 'أي، صار', 'is-main')}${B('data-again', 'مرة ثانية')}${B('data-no', 'مو اليوم')}</div>`;
      box.querySelector('[data-n], .is-main')?.focus({ preventScroll: true });
    };
    const back = (w) => { way = w; page = 'back'; draw(); }, bad = (t) => { box.querySelector('[data-bad]').textContent = t; sound.play('wrong'); }, body = () => (said = (box.querySelector('[data-t]')?.value ?? said).trim().slice(0, 300));
    draw();
    s.el.addEventListener('click', async (e) => {
      const d = e.target.closest('button')?.dataset; if (!d) return; sound.play('click');
      if ('no' in d) return s.close(false); if ('yes' in d) return s.close(true); if ('again' in d) { page = 'ask'; return draw(); } if ('self' in d) return back('self');
      if ('tel' in d) { const h = telHref(box.querySelector('[data-n]').value); if (!h) return bad('هذا مو رقم تلفون.'); go(h); return back('none'); }
      if (!body()) return bad(her('اكتب شي أول.', 'اكتبي شي أول.'));
      if ('sms' in d) { go(smsHref(said)); return back('none'); }
      if ('copy' in d) { try { await nav.clipboard.writeText(said); hud.toast('انتسخ.', 'good', 1600); back('copy'); } catch { bad(her('المتصفح ما خلّانا ننسخ. حدّد النص بإيدك.', 'المتصفح ما خلّانا ننسخ. حدّدي النص بإيدچ.')); } return; }
      if ('share' in d) { try { await nav.share({ text: said }); back('share'); } catch (x) { bad(x?.name === 'AbortError' ? 'انلغت، أو ماكو تطبيق للمشاركة. ما راح شي.' : her('المشاركة ما انفتحت. جرّب «انسخ النص».', 'المشاركة ما انفتحت. جرّبي «انسخ النص».')); } }
    });
  });
}
