/**
 * The first time on a device: who plays here, and what the game would like to ask the browser for, with the reason, before
 * anything is asked. Each question of the browser comes from a press of its own and its answer is final: a refusal is said
 * plainly, with the way back, and the game is whole without either. The same two rows live in the settings afterwards.
 *
 * Nothing here says that a notification works because a button was pressed: it says so when one has really been shown.
 */
import { h } from '../../ui/dom.js';
import { openSheet } from './papers.js';
import { allowed, askPlace } from '../duo/gps.js';

/** Seconds a notification sent as a try is waited for. */
const WAIT = 40;

export function addFirst(g) {
  const { settings, sound } = g;
  const he = (m, f) => (g.self === 'ryan' ? m : f), set = (o) => settings.set(o), S = () => settings.get();
  /** On a device of the two, notifications come through the room, with the game closed. On any other: only while the page is open. */
  const real = () => (g.duo?.link.role && g.duo.push ? g.duo.push : null);
  let place = '', asking = false, tried = null, owed = false, passed = false;

  // ── notifications ──
  const notes = () => (real() ? real().state() : g.alerts.state());
  const stopHeard = (() => {
    const sw = globalThis.navigator?.serviceWorker, f = (e) => { if (e.data?.type === 'shown') tried = { ok: true }; };
    sw?.addEventListener?.('message', f); return () => sw?.removeEventListener?.('message', f);
  })();
  /** Sends one through the whole way (the room, the browser's own service, the worker) and waits to be told it was shown. */
  function tryOne() { owed = false; if (!real() || notes() !== 'on') return; tried = { until: Date.now() + WAIT * 1000 }; g.duo.link.pushTest(); }
  async function askNotes() {
    const P = real();
    if (!P) return void (await g.alerts.allow());
    owed = true; await P.on(); if (['denied', 'none', 'server', 'ask'].includes(P.state())) owed = false; // it may be finished only later, when the worker or the line is there: the try goes out then
  }
  const where = () => he('من قفل العنوان بالمتصفح: اسمح بـ«الإشعارات» لهذا الموقع، وارجع هنا.', 'من قفل العنوان بالمتصفح: اسمحي بـ«الإشعارات» لهذا الموقع، وارجعي هنا.');
  function notesRow() {
    const st = notes(), arrived = tried?.ok ? 'وصل إشعار التجربة لهذا الجهاز ✓' : tried && Date.now() < tried.until ? 'دزينا إشعار تجربة، وننتظره يوصل…' : tried ? 'الإذن موجود، بس إشعار التجربة ما وصل بعد. شوف إذا الجهاز على «عدم الإزعاج»، أو مانع إشعارات المتصفح من إعداداته.' : '';
    const T = {
      on: [real() ? arrived || 'مفعّلة على هذا الجهاز.' : 'مفعّلة، واللعبة مفتوحة بالخلف.', [...(real() ? [['try', he('جرّبها', 'جرّبيها')]] : []), ['notesoff', he('طفّيها', 'طفّيها')]]],
      ask: ['', [['notes', 'السماح بالإشعارات', 1]]], off: ['مسموحة بالمتصفح، ومطفية هنا.', [['notes', he('شغّلها', 'شغّليها'), 1]]],
      denied: [`مرفوضة من المتصفح، واللعبة ما تگدر تسأل مرة ثانية. ${where()}`, []],
      none: ['هذا المتصفح ما يدعمها. بالآيفون: زر المشاركة، «إضافة للشاشة الرئيسية»، وتنفتح اللعبة من هناك.', []],
      later: ['الإذن وصل. تكمل وحدها من تخلص اللعبة تنزل على الجهاز، ثواني.', []], line: ['الإذن وصل. تكمل وحدها من يرجع الخط.', []], busy: ['لحظة…', []],
      server: ['الخادم بعده ما مجهّز للإشعارات.', []], failed: ['المتصفح ما گدر يسجّل هذا الجهاز.', [['notes', 'مرة ثانية', 1]]],
    }[st] ?? ['', []];
    return row('notes', 'الإشعارات', real() ? he('حتى يوصلك خبر من تجيك رسالة من أنجي أو تدخل الحديقة، حتى واللعبة مسدودة. الإشعار جملة وحدة، وما يكتب شي من الرسالة.', 'حتى يوصلچ خبر من تجيچ رسالة من ريان أو يدخل الحديقة، حتى واللعبة مسدودة. الإشعار جملة وحدة، وما يكتب شي من الرسالة.') : he('حتى نذكّرك إذا أكو شي ينتظرك، واللعبة مفتوحة بالخلف.', 'حتى نذكّرچ إذا أكو شي ينتظرچ، واللعبة مفتوحة بالخلف.'), st, T);
  }

  // ── where the device is ──
  const look = async () => { place = globalThis.navigator?.geolocation ? await allowed() : 'none'; };
  /** 'on' | 'off' | 'ask' | 'denied' | 'none' | 'busy' | 'missing' | 'late' */
  const spot = () => (asking ? 'busy' : place === 'none' || place === 'denied' ? place : ['missing', 'late'].includes(place) ? place : S().geo === 'on' && place !== 'prompt' ? 'on' : place === 'granted' ? 'off' : 'ask');
  async function askSpot() {
    if (asking) return; asking = true;
    const r = await askPlace(); asking = false;
    if (r === 'on') { set({ geo: 'on' }); place = 'granted'; return; }
    if (r === 'denied') { set({ geo: '' }); place = 'denied'; return; }
    place = r;
  }
  function spotRow() {
    const st = spot(), T = {
      on: ['مفعّل. خريطة القوش الحقيقية تبيّن مكان هذا الجهاز.', [['spotoff', 'طفّيه']]], off: ['مسموح بالمتصفح، ومطفي هنا.', [['spot', he('شغّله', 'شغّليه'), 1]]], ask: ['', [['spot', 'السماح بالموقع', 1]]], busy: ['نسأل الجهاز…', []],
      denied: [`مرفوض من المتصفح أو من الجهاز. ${he('من قفل العنوان اسمح بـ«الموقع»، وتأكد خدمة الموقع شغّالة بإعدادات الجهاز، وبعدين جرّب.', 'من قفل العنوان اسمحي بـ«الموقع»، وتأكدي خدمة الموقع شغّالة بإعدادات الجهاز، وبعدين جرّبي.')}`, [['spot', 'مرة ثانية']]],
      none: ['هذا المتصفح ما يعطي الموقع.', []], missing: ['الإذن موجود، بس الجهاز ما عرف مكانه هسه.', [['spot', 'مرة ثانية', 1]]], late: ['الجهاز تأخر بالجواب.', [['spot', 'مرة ثانية', 1]]],
    }[st];
    return row('spot', 'الموقع', he('حتى تشتغل خريطة القوش الحقيقية وتبيّن مكانك عليها. يبقى على جهازك، وما ينشاف لأي أحد إلا إذا إنت شاركته من الخريطة، بزر ثاني.', 'حتى تشتغل خريطة القوش الحقيقية وتبيّن مكانچ عليها. يبقى على جهازچ، وما ينشاف لأي أحد إلا إذا إنتِ شاركتيه من الخريطة، بزر ثاني.'), st, T);
  }

  const row = (id, title, why, st, [say, acts]) => `<section class="w-perm" data-perm="${id}" data-st="${st}"><h3>${title}</h3><p>${why}</p><p class="w-perm-st" role="status">${say}</p>${acts.length ? `<div class="w-row">${acts.map(([k, t, main]) => `<button type="button" class="w-b ${main ? 'is-main' : ''}" data-pa="${k}">${t}</button>`).join('')}</div>` : ''}</section>`;
  /** The two rows, alive in `box` for as long as its page is open. Returns what stops them. */
  function rows(box) {
    let was = '', dead = false;
    const draw = () => { if (owed && notes() === 'on') tryOne(); const now = notesRow() + spotRow(); if (dead || now === was) return; was = now; const on = box.contains(document.activeElement) ? document.activeElement.closest('[data-perm]')?.dataset.perm : null; box.innerHTML = now; if (on) (box.querySelector(`[data-perm="${on}"] button`) ?? box.closest('.w-sheet')?.querySelector('[data-x]'))?.focus({ preventScroll: true }); };
    const DO = { notes: askNotes, notesoff: async () => { tried = null; owed = false; await (real() ? real().off() : g.alerts.off()); }, try: tryOne, spot: askSpot, spotoff: () => set({ geo: 'off' }) };
    const press = (e) => { const k = e.target.closest('[data-pa]')?.dataset.pa; if (!k) return; sound.play('click'); Promise.resolve(DO[k]()).then(draw, draw); draw(); };
    box.addEventListener('click', press); draw(); look().then(draw);
    const t = setInterval(draw, 500), back = () => { if (!document.hidden && !asking) look().then(draw); }; // she may come back from the browser's own settings
    document.addEventListener('visibilitychange', back); globalThis.addEventListener('focus', back);
    return () => { dead = true; clearInterval(t); document.removeEventListener('visibilitychange', back); globalThis.removeEventListener('focus', back); };
  }

  const page = (html, { stay = false, onClose }) => { const s = openSheet(g, h(`<div class="w-page w-first" dir="rtl">${html}</div>`), { cls: 'w-firstsheet', title: 'قبل البداية', onClose }); if (stay) s.el.dataset.stay = ''; const off = g.onHalt(() => s.close()); void off; return s; };
  const who = () => new Promise((ok) => {
    const s = page('<div class="w-ask"><h2>منو إنت بهالحچاية؟</h2><p>إلها بطلين، وكل واحد إله جهته: فصوله، وألغازه، وقراراته. تنسأل مرة وحدة على هالجهاز.</p><div class="w-whos"><button type="button" class="w-whob is-anji" data-self="anji" data-first><b>أنجي</b><span>الحديقة، والضو، والحقيقة اللي تخصها.</span></button><button type="button" class="w-whob is-ryan" data-self="ryan"><b>ريان</b><span>الطريق، وزفيرو، والوصل اللي ما يتفق.</span></button></div></div>', { stay: true, onClose: ok });
    s.el.addEventListener('click', (e) => { const id = e.target.closest('[data-self]')?.dataset.self; if (!id) return; sound.play('click'); set({ self: id }); g.setSelf(id); s.close(); });
  });
  const perms = () => new Promise((ok) => {
    let off = null;
    const s = page(`<div class="w-ask"><h2>شغلتين قبل البداية</h2><p>${he('المتصفح يسألك هو بنفسه، وإنت تقرر. كل وحدة وحدها، واللعبة كاملة بدونهن. وتتغيّر بأي وگت من الإعدادات.', 'المتصفح يسألچ هو بنفسه، وإنتِ تقررين. كل وحدة وحدها، واللعبة كاملة بدونهن. وتتغيّر بأي وگت من الإعدادات.')}</p></div><div class="w-perms"></div><div class="w-row w-firstgo"><button type="button" class="w-b is-main" data-x data-first>${he('كمّل للحچاية', 'كمّلي للحچاية')}</button></div>`, { onClose: () => { off?.(); set({ asked: true }); ok(); } });
    off = rows(s.el.querySelector('.w-perms')); s.el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) { sound.play('click'); s.close(); } });
  });

  g.first = {
    /** Before the story opens: is there something this device was never asked? */
    needed: () => !g.self || (!passed && !S().asked),
    /** Only whose device this is. */
    ask: () => (g.self ? Promise.resolve() : who()),
    async show() {
      passed = true; // whatever is answered, or not: once in one visit
      const asked = S().asked;
      if (!g.self) await who();
      if (g.dead || !g.self || asked) return;
      await look();
      // both are there already: nothing to ask, nothing to show
      if (notes() === 'on' && place === 'granted') return void set({ asked: true, geo: S().geo || 'on' });
      await perms();
    },
    /** The part of the settings page that is about this device. */
    settings(box) {
      const b = h(`<div><h3 class="w-h">هذا الجهاز</h3>${g.duo?.link.role ? '' : `<div class="w-set"><label><span>منو يلعب هنا</span><select data-self1><option value="" ${S().self ? 'hidden' : 'selected'}>بعد ما انسأل</option><option value="anji" ${S().self === 'anji' ? 'selected' : ''}>أنجي</option><option value="ryan" ${S().self === 'ryan' ? 'selected' : ''}>ريان</option></select></label></div>`}<div class="w-perms-in"></div></div>`);
      box.append(b);
      b.querySelector('[data-self1]')?.addEventListener('change', (e) => { const id = e.target.value; if (id) { set({ self: id }); g.setSelf(id); } });
      return rows(b.querySelector('.w-perms-in'));
    },
  };
  const old = g.dispose; g.dispose = () => { stopHeard(); old(); };
}
