/**
 * «إحنا»: everything between the two real people, on a page of its own so it is never taken for the story's phone:
 * joining the two devices, real letters, invitations, missions, games, chapters, and who may do what. What the story
 * writes (Ryan's authored messages) never appears here, and what is written here never reaches the story or any AI.
 */
import { esc, h } from '../../ui/dom.js';
import { openSheet } from './papers.js';
import { num } from './hud.js';
import { line } from './icons.js';
import { SITES } from '../world/places.js';
import { GAMES, GIFTS, MISSIONS, PLANS, openSteps, mayDo } from '../duo/rules.js';
import { createPush } from '../duo/push.js';
import { showSecret } from '../duo/vault.js';
import { createKeys } from './keys.js';

const I = {
  chat: line('<path d="M4 5h16v11H9l-5 4z"/>'), plans: line('<path d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4"/>'), missions: line('<path d="M6 21V4h11l-2.5 4L17 12H6"/>'), games: line('<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>'),
  chapters: line('<path d="M5 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H5zM19 4h-4a2 2 0 0 0-2 2"/>'), map: line('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/>'), feed: line('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>'), privacy: line('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>'), link: line('<path d="M9 15l6-6M10 6l2-2a4 4 0 0 1 6 6l-2 2M14 18l-2 2a4 4 0 0 1-6-6l2-2"/>'),
  duo: line('<circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="10" r="2.5"/><path d="M3 19c.6-3.2 2.7-5 5.5-5s4.9 1.8 5.5 5M15 14.6c2.8-.3 5 1.4 5.6 4.4"/>'), snow: line('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/>'),
};
Object.assign(I, {
  who: line('<circle cx="12" cy="9" r="3.4"/><path d="M5.5 19.5c.9-3.4 3.3-5 6.5-5s5.6 1.6 6.5 5"/><rect x="3" y="3" width="18" height="18" rx="4"/>'), calls: line('<path d="M6 3h3l2 5-2.5 1.6a12 12 0 0 0 5.9 5.9L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>'),
  album: line('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M4 16l4.5-4.5 4 4 2.5-2.5 5 4.5"/><circle cx="15.5" cy="9" r="1.4"/>'), camera: line('<path d="M4 7.5h3.5L9 5h6l1.5 2.5H20v11H4z"/><circle cx="12" cy="12.8" r="3.3"/>'),
  setup: line('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'), send: line('<path d="M20 4L3 11l7 3 3 7z"/>'), keys: line('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/>'), down: line('<path d="M12 5v14M6 13l6 6 6-6"/>'),
});
/** Pages somebody may stand on before the two devices are joined. */
const LOOSE = ['pair', 'panel', 'map', 'invite', 'album'];
/** What a knock from outside opens. */
const KNOCK = { letter: 'chat', world: 'home', plan: 'home', activity: 'home', claim: 'pair', joined: 'home', door: 'pair' };
const TICK = { wait: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="8"/>', sent: '<path d="M5 13l4 4L19 7"/>', got: '<path d="M2 13l4 4L16 7M11 16l1 1L22 7"/>', read: '<path d="M2 13l4 4L16 7M11 16l1 1L22 7"/>', full: '<path d="M12 7v6M12 16.5v.5"/><circle cx="12" cy="12" r="8"/>' };
const LONG = 600;
const TITLE = { who: 'جهات الاتصال', calls: 'المكالمات', album: 'الصور', invite: 'دعوة', welcome: 'أهلاً', home: 'إحنا', pair: 'ربط الجهازين', panel: 'جهاز ريان', chat: 'رسايلنا', plans: 'نطلع سوة', other: 'مكان ثاني', missions: 'مهمات لاثنين', games: 'نلعب', chapters: 'الحچاية سوة', feed: 'الإشعارات', privacy: 'الإعدادات', alerts: 'إشعارات الجهاز', vault: 'النسخة الاحتياطية' };
/** What the vault answers, said plainly. */
const COPY = { line: 'الخط انقطع. ما تغيّر شي، جرّب مرة ثانية.', key: 'هذا المفتاح ما يفتح النسخة. ما تغيّر شي.', code: 'المفتاح ٣٢ حرف ورقم، بثمن مجاميع. تأكد منه.', wait: 'المفتاح بعده ما وصل من الجهاز الثاني.', broken: 'النسخة تالفة وما تنقرا، فما نزّلنا منها شي.', newer: 'النسخة من إصدار أحدث من هذي اللعبة. حدّث الصفحة وجرّب.', room: 'ماكو مكان كافي على هذا الجهاز. ما تغيّر شي.', keep: 'ما گدرنا نحفظ رسالتك على هذا الجهاز، فرجعناها للخانة. فضّي مكان أو حدّث الصفحة.', none: 'ماكو نسخة محفوظة.', big: 'أكبر من المسموح، فما انحفظت.', bad: 'الخادم ما قبلها. نجرّب بعد شوية.', error: 'صار خلل، وما انحفظت.', off: 'مو شغّالة هسه.' };
const STATE = { wait: 'بانتظار الخط', sent: 'اندزت', got: 'وصلت', read: 'انقرت', full: 'ما اندزت' };
const PROBLEM = {
  code: 'الرمز مو صحيح.', wait: 'محاولات هواي. انتظر ربع ساعة وجرّب.', exists: 'أكو جهاز ثاني مسجّل لريان. إذا هذا بداله، أشّر «انقل ريان لهذا الجهاز».', closed: 'الخادم بعده ما مجهّز برمز المالك.', invite: 'الرابط انتهى أو انستعمل. اطلب رابط جديد.', self: 'هذا نفس الجهاز اللي سوّى الرابط. افتحه من جهاز ثاني.', refused: 'الربط انرفض من الجهاز الثاني.', late: 'خلص وقت الربط. اطلب رابط جديد.',
  often: 'سوّيت روابط هواي ورا بعض. انتظر دقيقة وجرّب.', gone: 'الجهاز اللي قبل الدعوة ما عاد ينتظر، والرابط انتهى. سوّي رابط جديد.',
  link: 'هذا مو رابط ربط صحيح.', already: 'هذا الجهاز مربوط أصلاً. فكّ الربط أول.', keys: 'مفاتيح الجهاز الثاني تغيّرت عن المتفق عليها، فما اندز أي شي. فكّوا الربط واربطوا من جديد وأنتم تحچون.', claim: 'وصلت محاولة ربط ما تطابق رابطك، وانرفضت.', replaced: 'ريان انتقل لجهاز ثاني، وهذا انطفى.', moved: 'أنجي انتقلت لتلفونها الجديد، وهذا انطفى. الرسايل القديمة باقية بيه لحد ما تنمسح.', revoked: 'هذا الجهاز انقفل من ريان. مفاتيحه ورسايله انمسحت منه، واللعبة وحدها تبقى تشتغل. للرجعة لازم رابط جديد.', left: 'طلعتِ من العالم المشترك بهذا الجهاز. مكانچ محفوظ، والرجعة برابط جديد من ريان.', old: 'هذا الجهاز چان مربوط وانقفل، وسوّيناله مفتاح جديد. افتح الرابط مرة ثانية.', unpaired: 'انفك الربط.',
};
/** What the room says about the password of his panel. */
const WORD = { wrong: 'مو هذي الكلمة.', wait: 'محاولات غلط هواي. انتظر ربع ساعة وجرّب.', code: 'رمز المالك مو صحيح.', line: 'الخط انقطع. جرّب مرة ثانية.', weak: 'هذي سهلة. اختار ٨ حروف أو أكثر، مو نفس الحرف مكرر، ومو إيميل.', panel: 'انسدّت اللوحة. افتحها من جديد.', gone: 'هذا الجهاز ما عاد ينتظر. سوّي رابط جديد.' };
const FEED = { plan: 'دعوة لطلعة', accepted: 'صارت الطلعة', declined: 'مو هسه', together: 'وصلتوا سوة', mission: 'بدت مهمة', finished: 'خلصت مهمة سوة', ask: 'دعوة للعبة', won: 'خلصت حرب الثلج', found: 'خلصت الختيلة', over: 'خلصت اللعبة', 'scene-over': 'خلص فصل سوة' };

export function addDuoScreen(g, D, L, { push: vapid = '', vault: V } = {}) {
  const { hud, sound, controls, settings, el } = g, offs = [];
  let s = null, page = 'home', feed = [], pick = null, note = '', shot = {}, draft = '', mark = null, wide = new Set(), keys = null, gps = '', trail = [], asked = '', askedAt = 0;
  const me = (m, f) => (L.role === 'anji' ? f : m), them = () => D.name(), he = (m, f) => D.he(m, f), line2 = () => L.state === 'on' && L.paired;
  /** What is being done right now, by name: a press repeats nothing, and one that waits (for the browser's question, for a slow line) holds up no other. */
  const doing = new Set(), once = async (k, f) => { if (doing.has(k)) return; doing.add(k); try { await f(); } finally { doing.delete(k); } };
  /** Which button this is, whatever was drawn since. */
  const sig = (b) => (b?.tagName === 'BUTTON' ? [...b.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('') : '');
  const P = createPush({ L, key: vapid, onChange: () => draw() });
  const when = (t) => { const d = new Date(t), n = new Date(), hm = d.toLocaleTimeString('ar-IQ', { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === n.toDateString() ? hm : `${d.toLocaleDateString('ar-IQ', { day: 'numeric', month: 'short' })}، ${hm}`; };
  const B = (d, t, c = '') => `<button type="button" class="w-b ${c}" ${d}>${t}</button>`;
  const status = () => (L.state === 'elsewhere' ? 'مفتوحة بصفحة ثانية' : L.state === 'changed' ? 'موقوف للأمان' : L.state !== 'on' ? 'الخط مقطوع، نحاول' : !L.paired ? 'بعد ما ارتبط جهاز ثاني' : D.there() ? `${them()} ${he('بالعالم المشترك', 'بالعالم المشترك')}` : L.theirs().on ? `${them()}: ${mood()}` : `${them()} ${he('مو متصل', 'مو متصلة')} هسه`);
  /** Free, busy or away. Busy is only ever their own word. */
  const mood = () => ({ free: he('متاح', 'متاحة'), busy: he('مشغول', 'مشغولة'), away: he('بعيد عن الجهاز', 'بعيدة عن الجهاز') }[L.theirs().as] ?? he('مو متصل', 'مو متصلة'));
  const site = (id) => SITES[id].name;

  const gift = () => (L.doc.gift && L.doc.gift.until > L.now() ? L.doc.gift : null);
  /** What the other one gave, and was taken. */
  const had = () => { const l = Object.entries(L.doc.got?.[L.role] ?? {}).filter(([k]) => GIFTS[k]); return l.length ? `<p class="w-ph-q">عندك من ${esc(them())}: ${l.map(([k, n]) => esc(GIFTS[k]) + (n > 1 ? ` ×${num(n)}` : '')).join('، ')}.</p>` : ''; };
  const six = (n) => esc(String(n ?? '').replace(/(\d{3})(\d{3})/, '$1 $2'));
  const wordForm = (t) => `<form class="w-write is-tall" data-f="word"><input name="t" type="password" autocomplete="new-password" minlength="8" aria-label="كلمة المرور" placeholder="كلمة المرور"><input name="again" type="password" autocomplete="new-password" aria-label="كلمة المرور مرة ثانية" placeholder="مرة ثانية"><button type="submit" class="w-b is-main">${t}</button></form><p class="w-ph-q is-bad" role="alert">${esc(note)}</p>`;
  /** In front of his panel. Nothing of what is behind it is drawn here: not the link, not who asks. */
  const gate = () => {
    const wait = L.locking && !L.locked ? '<p class="w-ph-q is-bad" role="alert">أمر قفل تلفون أنجي محفوظ هنا وبعده ما وصل للخادم. ينفّذ وحده أول ما يرجع الخط.</p>' : '';
    if (!['on', 'changed'].includes(L.state)) return `${wait}<p class="w-ph-q" role="status">${esc(status())}. اللوحة تنفتح من يرجع الخط.</p><div class="w-row">${L.state === 'elsewhere' ? B('data-a="here"', 'كمّل بهذه الصفحة', 'is-main') : B('data-a="retry"', 'جرّب هسه')}</div>`;
    if (!L.panel.set) return `${wait}<h3 class="w-h">اختار كلمة مرور للوحتك</h3><p class="w-ph-q">بيها تدعو أنجي وتوافق على جهازها وتلغي القديم. اختار شي تتذكره وما ينحزر: ٨ حروف أو أكثر، ومو إيميلك.</p>${wordForm('احفظها')}`;
    if (pick === 'forgot') return `${wait}<h3 class="w-h">نسيت كلمة المرور</h3><p class="w-ph-q">رمز المالك يصفّرها وتختار غيرها. الربط والرسايل والحفظ ما يتغيرون.</p><form class="w-write" data-f="reset"><input name="t" type="password" autocomplete="off" aria-label="رمز المالك" placeholder="رمز المالك"><button type="submit" class="w-b is-main">صفّرها</button></form><p class="w-ph-q is-bad" role="alert">${esc(note)}</p><div class="w-row">${B('data-a="calm"', 'رجوع')}</div>`;
    return `${wait}<p class="w-ph-q">اللوحة مقفولة. تبقى مفتوحة نص ساعة من تكتب الكلمة.</p><form class="w-write" data-f="enter"><input name="t" type="password" autocomplete="current-password" aria-label="كلمة المرور" placeholder="كلمة المرور"><button type="submit" class="w-b is-main">افتح</button></form><p class="w-ph-q is-bad" role="alert">${esc(note)}</p><div class="w-row">${B('data-a="askforgot"', 'نسيتها؟')}</div>`;
  };
  const lockUp = () => (pick === 'word' ? `<h3 class="w-h">كلمة مرور جديدة</h3>${wordForm('بدّلها')}<div class="w-row">${B('data-a="calm"', 'لا')}</div>` : `<div class="w-row">${B('data-a="askword"', 'بدّل كلمة المرور')}${B('data-a="shutpanel"', 'سدّ اللوحة')}</div>`);
  const PAGES = {
    home() {
      if (!L.bound()) return PAGES.pair();
      const p = L.doc.plan, live = p && p.until > L.now(), a = L.doc.ask, asked = a && a.until > L.now(), m = L.doc.mission, on = L.doc.on, un = L.unread();
      return `<div class="w-ph-now is-duo"><b>${esc(them())}</b><span role="status">${line2() && L.theirs().on && !D.there() ? `<i class="w-mood" data-as="${esc(L.theirs().as)}"></i>${esc(mood())}` : esc(status())}${D.near() !== null && D.near() !== undefined && D.there() ? ` · ${num(Math.round(D.near()))} م ${me('عنك', 'عنچ')} باللعبة` : ''}</span></div>
        ${L.state === 'elsewhere' ? B('data-a="here"', 'كمّل بهذه الصفحة', 'is-main') : ''}
        ${V.st === 'offer' ? `<div class="w-ph-ask"><h3>${me('لگينا نسخة من لعبتك', 'لگينا نسخة من لعبتچ')}</h3><p>من تلفون قبل هذا. ${me('شوفها وقرر', 'شوفيها وقرري')}.</p><div class="w-row">${B('data-go="vault"', 'النسخة', 'is-main')}</div></div>` : ''}
        ${L.role === 'ryan' && L.door?.wish ? `<div class="w-ph-ask"><h3>طلب تلفون جديد</h3><p>أكو أحد يطلب رابط لتلفون جديد لأنجي.</p><div class="w-row">${B('data-go="pair"', 'شوف الطلب', 'is-main')}</div></div>` : ''}
        ${L.role === 'ryan' && L.locking && !L.locked ? `<p class="w-ph-q is-bad" role="alert">أمر قفل تلفون أنجي بعده ما وصل للخادم. تلفونها بعده مفتوح. ${B('data-go="pair"', 'لوحة ريان')}</p>` : ''}${L.role === 'ryan' && L.locked ? `<p class="w-ph-q" role="status">جهاز أنجي مقفول. اللي تكتبه ينتظر هنا لحد ما يرتبط تلفونها الجديد. ${B('data-go="pair"', 'لوحة ريان')}</p>` : ''}
        ${live ? `<div class="w-ph-ask"><h3>${esc(p.from === L.role ? `دعوتك: ${PLANS[p.k].title}` : `${them()} ${me(he('يعزمك', 'تعزمك'), 'يعزمچ')}: ${PLANS[p.k].title}`)}</h3><p>${p.k === 'story' ? esc(g.story.by(p.id)?.title ?? '') : p.k === 'coop' ? esc(MISSIONS[p.id]?.title ?? '') : esc(site(p.place))}</p><div class="w-row">${p.from === L.role ? B('data-a="withdraw"', 'اسحبها') : `${B('data-a="yes"', 'موافق', 'is-main')}${B('data-a="no"', 'مو هسه')}${['coop', 'story'].includes(p.k) ? '' : B('data-go="other"', 'مكان ثاني')}`}</div></div>` : ''}
        ${asked ? `<div class="w-ph-ask"><h3>${esc(GAMES[a.k].title)}</h3><p>${a.from === L.role ? `تنتظر جواب ${esc(them())}.` : `${esc(them())} ${he('يريد يلعب', 'تريد تلعب')}.`}</p><div class="w-row">${a.from === L.role ? B('data-a="nogame"', 'خلص، ما نلعب') : `${B('data-a="game"', 'يلا', 'is-main')}${B('data-a="nogame"', 'مو هسه')}`}</div></div>` : ''}
        ${gift() ? `<div class="w-ph-ask"><h3>${esc(GIFTS[gift().k])}</h3><p>${gift().from === L.role ? `تنتظر ${esc(them())}.` : `هدية من ${esc(them())}.`}</p><div class="w-row">${gift().from === L.role ? B('data-a="nogift"', 'خليها لبعدين') : `${B('data-a="gift"', 'آخذها', 'is-main')}${B('data-a="nogift"', 'مو هسه')}`}</div></div>` : ''}
        <div class="w-row is-wide">${D.on ? B('data-a="leave"', 'ارجع لعالمي وحدي') : B('data-a="enter"', 'ادخل العالم المشترك', 'is-main')}</div>
        ${m ? `<div class="w-ph-ask"><h3>${esc(MISSIONS[m.id].title)}</h3><p>${num(m.done.length)} من ${num(MISSIONS[m.id].steps.length)}. ${esc(g.her(MISSIONS[m.id].text))}</p>${D.found().map((x) => `<p class="is-secret">${esc(x)}. گولها.</p>`).join('')}<div class="w-row">${D.on ? '' : '<small>تكملوها من العالم المشترك.</small>'}${B('data-a="quit"', 'اتركوها')}</div></div>` : ''}
        ${on ? `<p class="w-ph-q">هسه: ${esc(PLANS[on.k].title)}، ${esc(site(on.place))}. ${B('data-a="drop"', 'الغيها')}</p>` : ''}
        ${L.doc.game ? `<div class="w-row">${B('data-a="peace"', 'وگّف اللعبة')}</div>` : ''}
        <div class="w-apps">${[['who'], ['chat', un], ['calls'], ['album'], ['camera'], ['feed', feed.filter((x) => x.new).length], ['privacy'], ['plans'], ['missions'], ['games'], ['chapters'], ['map']].map(([k, n]) => `<button type="button" data-go="${k}" ${k === 'camera' && g.inMenu ? 'disabled' : ''}>${k === 'privacy' ? I.setup : I[k]}${n ? `<em class="w-n">${num(n)}</em>` : ''}<span>${{ who: 'جهات الاتصال', chat: 'الرسايل', calls: 'المكالمات', album: 'الصور', camera: g.inMenu ? 'الكاميرا: داخل العالم' : 'الكاميرا', feed: 'الإشعارات', privacy: 'الإعدادات', plans: 'نطلع', missions: 'مهمات', games: 'نلعب', chapters: 'الحچاية', map: 'الخريطة الحقيقية' }[k]}</span></button>`).join('')}</div>`;
    },
    who() {
      const id = L.role === 'ryan' ? 'anji' : 'ryan', n = L.letters.filter((m) => !m.gone).length;
      return `<div class="w-card1">${g.faceOf(id, 'is-big')}<h3>${esc(them())}</h3><p role="status"><i class="w-mood" data-as="${line2() ? esc(L.theirs().as) : 'off'}"></i>${L.state === 'on' ? esc(mood()) : 'الخط مقطوع، ما نعرف هسه'}</p></div><div class="w-row is-wide">${B('data-go="chat"', n ? 'الرسايل' : 'ابدي رسالة', 'is-main')}${B('data-go="calls"', 'المكالمات')}</div><p class="w-ph-q">جهة وحدة بس: الشخص المربوط بهذا الجهاز. اللعبة ما تطلب ولا تقرا جهات اتصال تلفونك الحقيقي.</p>`;
    },
    calls: () => `<div class="w-list"><div><b>مكالمة صوت مع ${esc(them())}</b><p>مو متوفرة بهذه النسخة. الصوت بين الجهازين يحتاج شغل ثاني، وما نريد زر يدگ وما يصير شي.</p><button type="button" class="w-b" disabled>دگ (مو متوفرة)</button></div></div><div class="w-row">${B('data-go="chat"', 'اكتبله رسالة'.replace('اكتبله', he('اكتبله', 'اكتبلها')), 'is-main')}</div>`,
    album: () => g.albumPage(shot),
    /** She opened his link: who asks, what it is, and a yes or a no. Nothing is asked of the device before that. */
    invite() {
      if (!L.invited) return `<div class="w-ph-now"><span role="status">نتأكد من الرابط…</span></div><div class="w-row">${B('data-a="giveup"', 'الغي')}</div>`;
      return `<div class="w-card1 is-invite">${g.faceOf('ryan', 'is-big')}<h3>ريان دعاچ تدخلين الحديقة السرّية</h3><p>عالم خاص لاثنين: إنتِ وريان، وبس. كل واحد بجهازه، بحياته وحفظه، وتلتگون من تحبون. ماكو شخص ثالث، وماكو أحد يجاوب بمكان أحد.</p></div>
        <form data-f="accept"><input type="hidden" name="t" value="${esc(L.invited.link)}"><div class="w-row is-wide"><button type="submit" class="w-b is-main">أقبل الدعوة</button>${B('data-a="decline"', 'لا، شكراً')}</div></form>
        <p class="w-ph-q">الدعوة تشتغل مرة وحدة، وباقيلها ${num(Math.max(1, Math.ceil((L.invited.until - Date.now()) / 60000)))} دقيقة. من تقبلين، ريان يوافق من جهازه وتدخلون. ما تحتاجين رمز ولا كلمة مرور، وما ينطلب منچ أي إذن هسه.</p>
        <p class="w-ph-q">ريان يگرر منو من الأجهزة يدخل، وبس. جوّه إنتِ حرة: تمشين، تسوقين، تكتبين، تقبلين أو ترفضين، بلا إذن من أحد. وحتى ما يضيع تقدّمچ إذا ضاع التلفون، تنحفظ منه نسخة مقفولة ما يگدر الخادم يفتحها. تگدرين تطفيها من الإعدادات.</p>`;
    },
    /** Right after the room joined the two: each permission by itself, each with its own no. */
    welcome() {
      const st = P.state(), card = (t, p, b = '') => `<div class="w-ph-ask"><h3>${t}</h3><p>${p}</p>${b ? `<div class="w-row">${b}</div>` : ''}</div>`;
      return `<div class="w-card1">${g.faceOf(L.role === 'ryan' ? 'anji' : 'ryan', 'is-big')}<h3>${L.role === 'ryan' ? (L.again ? 'أنجي رجعت بتلفونها الجديد' : 'أنجي قبلت دعوتك') : 'دخلتِ عالم ريان المشترك'}</h3><p>${me('الجهازين مربوطين. تحت أذونات اختيارية: كل وحدة وحدها، وتگدر تتركها كلها.', 'الجهازين مربوطين. تحت أذونات اختيارية: كل وحدة وحدها، وتگدرين تتركيها كلها.')}</p></div>
        ${V.st === 'offer' ? card(me('لگينا نسخة من لعبتك', 'لگينا نسخة من لعبتچ'), `من ${when(L.saves.game?.at ?? L.saves.letters?.at ?? L.saves.album?.at ?? L.now())}. ترجع كاملة لهذا التلفون.`, B('data-go="vault"', me('رجّع لعبتي', 'رجّعيلي لعبتي'), 'is-main')) : ''}
        <div class="w-row is-wide">${B('data-a="enter"', 'ادخل العالم المشترك', V.st === 'offer' ? '' : 'is-main')}${B('data-go="home"', 'لبعدين')}</div>
        ${card('الإشعارات', st === 'on' ? 'شغّالة على هذا الجهاز.' : st === 'ask' || st === 'off' ? 'حتى توصل كلمة «عندك رسالة» واللعبة مسدودة. ما بيها نص ولا اسم.' : 'مو متوفرة هسه على هذا الجهاز. التفاصيل بالإعدادات.', st === 'ask' || st === 'off' ? B('data-a="pushon"', 'اسمح بالإشعارات') : '')}
        ${card('الموقع الحقيقي', `لاستكشاف خريطة القوش الحقيقية بمكانك. يبقى على جهازك وما ينحفظ، والسماح بيه <b>ما يشارك موقعك وي أحد</b>.${gps ? ` <span role="status">${gps}</span>` : ''}`, B('data-a="askgps"', 'اسمح بالموقع'))}
        ${card('مشاركة الموقع', `شي ثاني تماماً، ومطفي. ما يشتغل إلا من زر «شارك موقعي» بالخريطة، وكل مرة بموافقة جديدة. يوگف من تسد الخريطة أو ينقطع الخط، وما يرجع وحده.`)}
        ${V.st === 'offer' ? '' : card('النسخة الاحتياطية', `${me('تقدّمك', 'تقدّمچ')} ورسايلكم وصور اللعبة تنقفل بمفتاح على هذا الجهاز، وتنحفظ مقفولة عند الخادم حتى ترجع إذا ضاع التلفون. الخادم ما يگدر يفتحها.`, B('data-go="vault"', 'التفاصيل، أو طفّيها'))}
        ${card('جهات اتصال التلفون', 'ما نطلبها. اللعبة ما تحتاجها.')}`;
    },
    pair() {
      const bad = L.problem && PROBLEM[L.problem] ? `<p class="w-ph-q is-bad" role="alert">${esc(PROBLEM[L.problem])}</p>` : '', left = (t) => num(Math.max(1, Math.ceil((t - L.now()) / 60000)));
      const line3 = ['on', 'changed'].includes(L.state), off = line3 ? '' : 'disabled';
      // his: the link that is out, the phone that asks
      const asks = () => (L.claim ? `<div class="w-ph-ask"><h3>جهاز فتح رابطك وقبل الدعوة</h3><p>إذا هي أنجي، وافق.${L.paired ? ' من توافق، تلفونها القديم ينقفل فوراً.' : ''} للتأكد اسألها بصوتها: عدها نفس هذا الرقم؟</p><b class="w-code" dir="ltr">${six(L.claim.number)}</b><p>إذا الرقم غير، أو الرابط ما اشتغل عدها، ارفض: غيرها فتحه.</p><p class="w-ph-q is-bad" role="alert">${esc(note)}</p><div class="w-row">${B(`data-approve="${esc(L.claim.sign)}" ${off}`, 'موافق، اربط جهازها', 'is-main')}${B(`data-a="refuse" ${off}`, 'ارفض')}</div></div>`
        : L.invite && !L.invite.asked ? `<div class="w-ph-ask"><h3>${L.paired ? 'رابط لتلفون أنجي الجديد' : 'رابط الدعوة'}</h3><p>يشتغل مرة وحدة، وباقيله ${left(L.invite.until)} دقيقة. دزّه لأنجي بس، بمكان تثق بيه.</p><input class="w-linkbox" readonly dir="ltr" value="${esc(L.invite.link)}" aria-label="رابط الدعوة"><div class="w-row">${B('data-a="copy"', 'انسخ', 'is-main')}${navigator.share ? B('data-a="share"', 'دزّه') : ''}${B(`data-a="uninvite" ${off}`, 'الغي الرابط')}</div></div><p class="w-ph-q">من تقبل، يطلع هنا زر الموافقة، وعندك ١٠ دقايق توافق.</p>${P.state() === 'ask' ? `<div class="w-row">${B('data-a="pushon"', 'خبّرني بإشعار من تجاوب')}</div>` : ''}` : '');
      if (L.role === 'ryan' && !L.panelOn()) return `${bad}${gate()}`;
      if (L.role === 'ryan' && L.bound()) {
        const d = L.door ?? {}, sure = (k, t, a) => (pick === k ? `<span class="w-row">${B(`data-a="${k}" ${off}`, t, 'is-main')}${B('data-a="calm"', 'لا')}</span>` : a);
        return `${bad}<p class="w-ph-q">الباب بيدك: إنت بس تقرر منو من الأجهزة يدخل. جوّه، أنجي حرة بكل شي بلا إذن.</p>
          ${d.wish && !d.moving ? `<div class="w-ph-ask"><h3>طلب تلفون جديد</h3><p>${d.sure ? 'الطلب من تلفون أنجي المربوط نفسه.' : 'الطلب من جهاز مو معروف، وأي واحد يفتح اللعبة يگدر يدزه. تأكد من أنجي بصوتها أول.'} (${when(d.wish)})</p><div class="w-row">${B(`data-a="replace" ${off}`, 'سوّي رابط إلها', 'is-main')}${B(`data-a="nowish" ${off}`, 'مو هي. لا تخبّرني ليوم')}</div></div>` : ''}
          ${asks()}
          <div class="w-list"><div><b>تلفون أنجي</b><p role="status">${d.moving ? 'الجديد انقبل والقديم انقفل. ننتظر آخر رسايل القديم توصل لهذا الجهاز…' : L.locked ? `${d.why === 'left' ? 'طلعت بإيدها من تلفونها.' : 'مقفول.'} مكانها وتقدّمها محفوظين، وترجع برابط جديد.` : `مربوط${d.at ? ` من ${when(d.at)}` : ''}. ماكو جهاز ثالث يگدر يدخل.`}</p>${d.moving || L.claim || L.invite || d.wish || L.locking ? '' : B(`data-a="replace" ${off}`, 'تلفون جديد لأنجي')}</div>
          ${L.locked ? '' : `<div><b>ضاع أو انباگ؟</b><p>ينقفل فوراً: لا رسايل، لا إشعارات، لا دخول، حتى لو چان مفتوح. من يتصل تنمسح مفاتيحه ورسايله. مكان أنجي يبقى إلها. اقفله قبل ما تسوّي رابط الجديد: الرابط وحده يطلّعه، بس ما يمسح رسايله.</p>${L.locking ? `<p class="is-bad" role="alert">بعده ما انقفل. الأمر محفوظ هنا، وينفّذ أول ما يوصل الخط للخادم. خلّي هذي الصفحة مفتوحة.</p>${B('data-a="unlock"', 'تراجع')}` : pick === 'lock' ? `<span class="w-row">${B('data-a="lock"', 'أكيد، اقفله', 'is-main')}${B('data-a="calm"', 'لا')}</span>` : B('data-a="asklock"', 'اقفل تلفونها')}</div>`}
          <div><b>سدّ العالم المشترك</b><p>يوگف كل شي بينكم من الطرفين. تقدّم كل واحد بلعبته ما يتأثر، والرسايل المحفوظة تبقى بكل جهاز. نسخة أنجي المقفولة تبقى شهر عند الخادم حتى ترجع إلها، وبعدين تنمسح.</p>${sure('unpair', 'أكيد، سدّه', B(`data-a="askunpair" ${off}`, 'فك الربط'))}</div></div>${lockUp()}${off ? '<small>يحتاج الخط.</small>' : ''}`;
      }
      if (L.role === 'anji' && L.bound()) return `${bad}<div class="w-list"><div><b>الجهازين</b><p>مربوطين. ماكو جهاز ثالث يگدر يدخل.</p></div>
          <div><b>تلفون جديد؟</b><p>ريان يسوّيلچ رابط، تفتحيه بالجديد، وترجعين إنتِ نفسچ بتقدّمچ. هذا التلفون يبقى يشتغل لحد ما يوافق على الجديد.</p>${asked ? `<p role="status">${asked}</p>` : B(`data-a="wish" ${off}`, 'اطلبي رابط من ريان')}</div>
          <div><b>اطلعي من هذا الجهاز</b><p>يوگف العالم المشترك والرسايل والإشعارات بهذا التلفون. لعبتچ تبقى بيه كاملة، ومكانچ محفوظ. الرجعة برابط جديد.</p>${pick === 'leavepair' ? `<p>${V.st === 'on' ? 'نسختچ المقفولة تبقى عند الخادم حتى ترجعلچ. إذا ما تريديها، امسحيها وي الخروج: بعد ما تطلعين ما تگدرين من هذا التلفون.' : ''}</p><span class="w-row">${B(`data-a="leavepair" ${off}`, 'أكيد، طلّعيني', 'is-main')}${V.st === 'on' ? B(`data-a="leaveclean" ${off}`, 'طلّعيني وامسح نسختي') : ''}${B('data-a="calm"', 'لا')}</span>` : B(`data-a="askleavepair" ${off}`, 'اطلع')}</div></div>${off ? '<small>يحتاج الخط.</small>' : ''}`;
      if (L.bound() || L.state === 'changed') return `${bad}<div class="w-list"><div><b>الجهازين</b><p>${L.bound() ? 'مربوطين. ماكو جهاز ثالث يگدر يدخل.' : 'الربط موقوف.'}</p></div></div><p class="w-ph-q">فك الربط يوگف العالم المشترك والرسايل والموقع فوراً، من الطرفين. تقدّمك بالحچاية ما يتأثر، والرسايل المحفوظة تبقى على جهازك لحد ما تمسحها.</p><div class="w-row">${(([ask, end]) => (pick === end ? `${B(`data-a="${end}"`, 'أكيد، فكّ الربط', 'is-main')}${B('data-a="calm"', 'لا')}` : B(`data-a="${ask}" ${off}`, 'فك الربط')))(L.role === 'anji' ? ['askleavepair', 'leavepair'] : ['askunpair', 'unpair'])}${['on', 'changed'].includes(L.state) ? '' : '<small>يحتاج الخط حتى ينفك من الطرفين.</small>'}</div>`;
      // her side: she said yes, and there is nothing more for her to do
      if (L.number || L.waiting) return `<div class="w-ph-now is-yes"><b>قبلتِ الدعوة</b><span role="status">ننتظر ريان يوافق من جهازه…</span></div><p class="w-ph-q">ما عليچ شي ثاني. خلي هذي الصفحة مفتوحة، وتنفتح وحدها من يوافق.</p>${L.number ? `<p class="w-ph-q">إذا سألچ ريان بصوته عن رقم التأكيد: <b class="w-code" dir="ltr">${six(L.number)}</b></p>` : ''}<div class="w-row">${B('data-a="giveup"', 'الغي')}</div>`;
      if (L.state === 'connecting') return `${bad}<div class="w-ph-now"><span role="status">نتصل…</span></div><div class="w-row">${B('data-a="giveup"', 'الغي')}</div>`;
      // his side
      if (L.role === 'ryan') {
        if (L.state !== 'on') return `${bad}<p class="w-ph-q">${esc(status())}</p>${L.state === 'elsewhere' ? B('data-a="here"', 'كمّل بهذه الصفحة', 'is-main') : B('data-a="retry"', 'جرّب هسه')}`;
        if (L.claim || L.invite) return `${bad}${asks()}${lockUp()}`;
        return `${bad}<p class="w-ph-q">سوّي رابط دعوة ودزّه لأنجي. يشتغل ٣٠ دقيقة ومرة وحدة، وما يدخل أحد إلا بموافقتك.</p>${L.declined ? '<p class="w-ph-q" role="status">اللي فتح آخر رابط ما قبل الدعوة، والرابط انتهى.</p>' : ''}<div class="w-row">${B('data-a="invite"', 'ادعو أنجي', 'is-main')}</div>${lockUp()}`;
      }
      return `${bad}<p class="w-ph-q">العالم المشترك لجهازين بس: جهاز ريان وجهاز أنجي. ماكو حسابات، وماكو غرف، وماكو طرف ثالث. واللعبة وحدك تبقى كاملة بدونه.</p>
        ${L.letters.length ? `<div class="w-list"><div><b>الرسايل القديمة</b><p>${num(L.letters.length)} رسالة بعدها على هذا الجهاز.</p>${pick === 'wipe' ? `<span class="w-row">${B('data-a="wipe"', 'أكيد، امسحها', 'is-main')}${B('data-a="calm"', 'لا')}</span>` : B('data-a="askwipe"', 'امسحها من هنا')}</div></div>` : ''}
        <h3 class="w-h">عندي رابط دعوة</h3><form class="w-write" data-f="accept"><input name="t" dir="ltr" autocomplete="off" aria-label="رابط الدعوة" placeholder="…#sg-" value="${esc(pick?.link ?? '')}"><button type="submit" class="w-b is-main">افتحه</button></form>
        <h3 class="w-h">إنتِ أنجي وهذا تلفونچ الجديد؟</h3>${asked ? `<p class="w-ph-q" role="status">${asked}</p>` : `<p class="w-ph-q">ينطلب من ريان رابط لهذا التلفون. الطلب وحده ما يفتح شي: هو يقرر، ويتأكد منچ بصوتچ.</p><div class="w-row">${B('data-a="wish"', 'اطلبي رابط من ريان')}</div>`}`;
    },
    /** Ryan's device, the first time or after a lost phone. No page leads here: only five taps on the last line of the game's settings. */
    panel() {
      if (L.state === 'connecting') return `<div class="w-ph-now"><span role="status">نتصل…</span></div><div class="w-row">${B('data-a="giveup"', 'الغي')}</div>`;
      return `${L.problem && PROBLEM[L.problem] ? `<p class="w-ph-q is-bad" role="alert">${esc(PROBLEM[L.problem])}</p>` : ''}<p class="w-ph-q">مرة وحدة بس، حتى يصير هذا جهاز ريان. بعدها تختار كلمة مرور للوحتك، وما ينطلب الرمز مرة ثانية.</p><form data-f="owner"><div class="w-write"><input name="t" type="password" autocomplete="off" aria-label="رمز المالك" placeholder="رمز المالك"><button type="submit" class="w-b is-main">سجّل</button></div><label class="w-check"><input type="checkbox" name="twice"> انقل ريان لهذا الجهاز (القديم ينطفي)</label></form>`;
    },
    chat: () => `<div class="w-chatwrap"><div class="w-chat is-real" tabindex="0" role="log" aria-label="رسايل ${esc(them())}"></div><button type="button" class="w-down" data-down hidden aria-label="لآخر رسالة">${I.down}<em class="w-n" hidden></em></button></div>
      <div class="w-replies"><p class="w-net" role="status" hidden></p><form class="w-write" data-f="write"><button type="button" class="w-keyb" data-keys1 aria-label="كيبورد التلفون">${I.keys}</button><textarea name="t" rows="1" maxlength="1200" autocomplete="off" enterkeyhint="send" placeholder="اكتب ل${esc(them())}" aria-label="اكتب ل${esc(them())}"></textarea><button type="submit" class="w-b is-main w-send" aria-label="دز">${I.send}</button></form><small class="w-left" hidden></small></div>`,
    plans: () => plans('plan'),
    other: () => plans('instead'),
    missions: () => `<div class="w-list">${Object.entries(MISSIONS).map(([id, m]) => `<div><b>${esc(m.title)}</b><p>${esc(g.her(m.text))}</p>${L.doc.finished[id] ? `<small>خلصتوها ${num(L.doc.finished[id])} مرة</small>` : ''}${L.doc.mission ? '' : B(`data-coop="${id}"`, 'اعزم عليها')}</div>`).join('')}</div>${L.doc.mission ? '<p class="w-ph-q">أكو مهمة مفتوحة بينكم. خلصوها أو اتركوها أول.</p>' : ''}`,
    games: () => `<div class="w-list">${Object.entries(GAMES).map(([k, q]) => `<div><b>${esc(q.title)}</b><p>${{ snow: 'دوس G ترمي. اللي ينضرب هو اللي ينحسب عليه.', hide: 'اللي يعزم يغمّض ويعد لعشرين.', tag: 'اللي يعزم يبدي يلحگ.' }[k]}</p>${B(`data-game="${k}"`, 'يلا؟')}</div>`).join('')}</div><h3 class="w-h">هدية</h3><div class="w-row">${Object.entries(GIFTS).map(([k, t]) => B(`data-gift="${k}"`, esc(t))).join('')}</div>${had()}<h3 class="w-h">حركات</h3><div class="w-row">${[['wave', 'لوّح'], ['call', 'ناديه'], ['heart', 'قلب'], ['laugh', 'اضحك'], ['point', 'أشّر'], ['whistle', 'صفّر'], ['boo', 'بخخ']].map(([k, t]) => B(`data-fx="${k}" ${D.on ? '' : 'disabled'}`, t)).join('')}</div>${D.on ? '' : '<p class="w-ph-q">هذي كلها داخل العالم المشترك.</p>'}`,
    chapters: () => `<p class="w-ph-q">واحد يلعب الفصل بحفظه، والثاني يشوفه وياه مباشر ويقترح. قرارات كل واحد تبقى إله.</p><div class="w-list">${D.chapters().map((c) => `<div><b>${esc(c.title)}</b><p>${c.how}</p>${c.next ? '<small>التالي بحچايتك: ينحفظ التقدم</small>' : '<small>إعادة: ما يتغيّر شي بحفظك</small>'}${B(`data-story="${c.id}"`, 'اعزم')}</div>`).join('') || '<p class="w-empty">ابدي الحچاية وحدك أول.</p>'}</div>`,
    feed() { const l = feed.slice().reverse(); feed.forEach((x) => (x.new = false)); return `<div class="w-list">${l.map((x) => `<div><b>${esc(x.t)}</b><small>${when(x.at)}</small></div>`).join('') || '<p class="w-empty">هادئة هنا.</p>'}</div>`; },
    privacy() {
      const no = L.doc.no[L.role] ?? {}, C = (d, t, on) => `<label><span>${t}</span><input type="checkbox" ${d} ${on ? 'checked' : ''}></label>`, sh = L.role ? L.where[L.role] > L.now() : false;
      return `<h3 class="w-h">حالتي</h3><div class="w-row" role="group" aria-label="حالتي">${[['free', me('متاح', 'متاحة')], ['busy', me('مشغول', 'مشغولة')], ['away', me('بعيد', 'بعيدة')]].map(([k, t]) => `<button type="button" class="w-b ${L.as() === k ? 'is-on' : ''}" data-mood="${k}" aria-pressed="${L.as() === k}" ${L.state === 'on' ? '' : 'disabled'}>${t}</button>`).join('')}</div><p class="w-ph-q">الرسايل توصل بكل الأحوال. «مشغول» ما تطلع إلا إذا ${me('اخترتها', 'اخترتيها')}.</p><div class="w-list"><button type="button" data-go="alerts"><b>إشعارات الجهاز</b><small>شنو يدگ، وشوكت يسكت</small></button><button type="button" data-go="vault"><b>النسخة الاحتياطية</b><small>حتى ما يضيع تقدّمك وي التلفون</small></button><button type="button" data-go="pair"><b>${L.role === 'ryan' ? 'لوحة ريان' : 'ربط الجهازين'}</b><small>${L.role === 'ryan' ? 'الدعوة، والموافقة، والأجهزة' : 'تلفون جديد، أو الخروج'}</small></button></div><h3 class="w-h">الخصوصية</h3><div class="w-set">${C('data-pf="snow"', 'أقبل حرب الثلج', !no.snow)}${C('data-pf="ride"', `${them()} ${he('يگدر يركب يمي', 'تگدر تركب يمي')}`, !no.ride)}${C('data-pf="gesture"', 'أشوف حركاته وأصواته'.replace('حركاته وأصواته', he('حركاته وأصواته', 'حركاتها وأصواتها')), !no.gesture)}${C('data-sh="read"', `خبّر ${them()} من أقرا`, L.share.read)}${C('data-sh="typing"', `بيّن إني دا أكتب`, L.share.typing)}${C('data-nr', 'نبّهني من نتقارب باللعبة', settings.get().near)}</div>
        <div class="w-list"><div><b>موقعي الحقيقي</b><p>${sh ? 'مشترك هسه.' : 'مو مشترك. ما ينشارك إلا من خريطة الموقع، وبموافقتك كل مرة.'}</p>${sh ? B('data-a="unshare"', 'وگّفه هسه') : ''}</div><div><b>الرسايل</b><p>محفوظة على جهازك. الخادم يمسح الرسالة المشفّرة أول ما توصل، أو بعد ٣٠ يوم إذا ما وصلت. ${V.st === 'off' ? '' : 'وتنحفظ وي نسختك الاحتياطية، مقفولة بمفتاح ما عند الخادم.'} إذا مسحتها كلها، تنمسح من النسخة هم. ${L.kept === false ? 'هذا المتصفح ما يحفظ: تروح من تنسد الصفحة.' : ''}</p>${pick === 'wipe' ? `<span class="w-row">${B('data-a="wipe"', 'أكيد، امسحها كلها من هنا')}${B('data-a="calm"', 'لا')}</span>` : B('data-a="askwipe"', 'امسح كل الرسايل من هذا الجهاز')}</div></div>`;
    },
    /** Her own copy (or his): what is in it, since when, and the way back. */
    vault() {
      const names = { game: 'الحچاية والتقدّم والإعدادات', letters: 'الرسايل', album: 'صور اللعبة' }, have = Object.entries(L.saves), off = L.state === 'on' && !V.busy ? '' : 'disabled', say = note ? `<p class="w-ph-q" role="status">${esc(note)}</p>` : '';
      const list = have.length ? `<div class="w-list">${Object.entries(names).filter(([k]) => L.saves[k]).map(([k, t]) => `<div><b>${t}</b><small>${when(L.saves[k].at)}</small></div>`).join('')}</div>` : '', works = V.busy ? `<p class="w-ph-q" role="status">${V.busy === 'in' ? 'دا نرجّعها…' : 'دا ننسخ…'}</p>` : '';
      const paper = `<h3 class="w-h">عندي المفتاح مكتوب</h3><form class="w-write" data-f="copykey"><input name="t" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60" aria-label="المفتاح الاحتياطي" placeholder="ABCD 2345 …"><button type="submit" class="w-b" ${off}>${me('رجّع', 'رجّعي')} بيه</button></form>`;
      const undo = V.canUndo() ? `<div class="w-ph-ask"><h3>اللي چان على هذا الجهاز قبل النسخة</h3><p>محفوظ على صفحة. إذا رجّعته، يحل محل اللعبة الحالية.</p><div class="w-row">${pick === 'undo' ? `${B('data-a="undocopy"', 'أكيد، رجّعه', 'is-main')}${B('data-a="calm"', 'لا')}` : B('data-a="askundo"', 'رجّع القديم')}</div></div>` : '';
      if (V.st === 'offer') return `${say}${works}<div class="w-ph-ask"><h3>نسخة من ${me('تلفونك', 'تلفونچ')} السابق</h3><p>${V.key ? me('المفتاح وصل من الجهاز الثاني. تنفتح هنا بس، على جهازك.', 'المفتاح وصل من جهاز ريان. تنفتح هنا بس، على جهازچ.') : `المفتاح يوصل وحده أول ما يفتح ${esc(them())} اللعبة. أو ${me('اكتب', 'اكتبي')} المفتاح الاحتياطي إذا ${me('عندك', 'عندچ')}.`}</p>${list}${V.here() ? `<p>بهذا التلفون أكو تقدّم. ينحفظ على صفحة قبل ما ترجع النسخة، و${me('تگدر ترجّعه', 'تگدرين ترجّعيه')}.</p>` : ''}<div class="w-row">${B(`data-a="copyback" ${V.key ? off : 'disabled'}`, me('رجّع لعبتي', 'رجّعيلي لعبتي'), 'is-main')}</div><div class="w-row">${pick === 'copynew' ? `${B(`data-a="copynew" ${off}`, 'أكيد، بلا النسخة')}${B('data-a="calm"', 'لا')}` : B('data-a="askcopynew"', me('كمّل بلا النسخة', 'كمّلي بلا النسخة'))}</div></div>${paper}`;
      if (V.st === 'off') return `${say}<p class="w-ph-q">مطفية. إذا ضاع هذا الجهاز، تقدّمك باللعبة ما يرجع.</p><div class="w-row">${B(`data-a="copyon" ${off}`, 'شغّلها', 'is-main')}</div>${undo}`;
      return `${say}${works}<p class="w-ph-q">تنسخ وحدها وإنت تلعب، مقفولة بمفتاح انصنع على هذا الجهاز. الخادم عنده النسخة بلا مفتاح، وجهاز ${esc(them())} عنده المفتاح بلا نسخة. تنسخ بس وعالم الشتا مفتوح والخط شغّال.</p>
        ${list || '<p class="w-empty">بعد ما انحفظت أول نسخة.</p>'}<div class="w-row">${B(`data-a="copynow" ${off}`, 'انسخ هسه', 'is-main')}</div>
        ${L.saves.game?.old ? `<div class="w-list"><div><b>نسخة أقدم</b><p>من ${when(L.saves.game.old.at)}. إذا رجّعتها، اللي عندك هسه ينحفظ على صفحة.</p>${pick === 'copyold' ? `<span class="w-row">${B(`data-a="copyold" ${off}`, 'أكيد، رجّعها', 'is-main')}${B('data-a="calm"', 'لا')}</span>` : B(`data-a="askcopyold" ${off}`, me('رجّع الأقدم', 'رجّعي الأقدم'))}</div></div>` : ''}
        <div class="w-list"><div><b>المفتاح الاحتياطي</b><p>${V.gave ? `نسخة منه بجهاز ${esc(them())}.` : `بعده ما وصل لجهاز ${esc(them())}.`} اكتبه على ورقة إذا تريد طريق ثاني. اللي عنده المفتاح وحده ما يگدر يفتح شي بلا جهاز مربوط.</p>${pick === 'copykey' ? `<b class="w-code is-key" dir="ltr">${esc(showSecret(V.key ?? ''))}</b><div class="w-row">${B('data-a="calm"', 'خبّيه')}</div>` : B('data-a="askcopykey"', 'بيّنه')}</div>
        <div><b>ما ترجع</b><p>صورة العائلة والذكريات الخاصة اللي نزّلتها من جهازك: وعدناك ما تطلع منه. وأي شي صار بعد آخر نسخة.</p></div>
        <div><b>إطفاء</b>${pick === 'copyoff' ? `<span class="w-row">${B(`data-a="copyoff" ${off}`, 'أكيد، امسحها من الخادم')}${B('data-a="calm"', 'لا')}</span>` : B(`data-a="askcopyoff" ${off}`, 'طفّيها وامسح النسخة')}</div></div>${undo}`;
    },
    alerts() {
      const st = P.state(), pr = L.prefs ?? {}, C = (k, t) => `<label><span>${t}</span><input type="checkbox" data-kind="${k}" ${k.split(' ').some((x) => pr[x]) ? 'checked' : ''}></label>`, q = pr.quiet, H = (n, v) => `<select data-q="${n}" aria-label="${n ? 'لحد' : 'من'}">${Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${v === i ? 'selected' : ''}>${num(i)}:٠٠</option>`).join('')}</select>`;
      if (st === 'ask' || st === 'off') return `<div class="w-ph-ask"><h3>هل تريد تفعيل إشعارات Secret Garden؟</h3><p>حتى تصلك الرسائل الخاصة، ودعوات اللعب المشترك، والمهمات الجديدة، والتحديثات حتى عندما تكون اللعبة مغلقة، إذا كان جهازك ومتصفحك يدعمان ذلك.</p><details><summary>English</summary><p dir="ltr">Would you like to enable Secret Garden notifications? Receive private messages, shared-world invitations, new missions, and game updates when supported, including while the game is closed.</p></details><div class="w-row">${B('data-a="pushon"', 'السماح بالإشعارات', 'is-main')}${B('data-back', 'مو هسه')}</div><small>الإشعار ما يكتب شي من الرسالة ولا اسم أحد: بس «عندك رسالة». وصفحة «شصار» تبقى تشتغل بدونها.</small></div>`;
      if (st !== 'on') return `<p class="w-ph-q">${{ denied: 'المتصفح مانعها، واللعبة ما تسأل مرة ثانية. تنفتح من إعدادات الموقع بالمتصفح.', none: 'هذا المتصفح ما يدعم الإشعارات واللعبة مسدودة. بالآيفون: أضف اللعبة للشاشة الرئيسية أول.', later: 'تشتغل من النسخة المنشورة، بعد ما ينزل ملف العمل بدون نت.', server: 'الخادم بعده ما مجهّز للإشعارات.', line: 'لازم الخط شغّال حتى تتفعّل.', busy: 'لحظة…', failed: 'المتصفح ما گدر يسجّل. جرّب مرة ثانية.' }[st] ?? ''}</p>${['failed', 'line'].includes(st) ? B('data-a="pushon"', 'جرّب') : ''}<p class="w-ph-q">كل شي يوصل لصفحة «شصار» هنا.</p>`;
      return `<div class="w-set">${C('letter', 'الرسايل الخاصة')}${C('world plan', 'دعوات اللعب المشترك')}${C('mission', 'المهمات')}${C('story season', 'الحچاية والمواسم')}${C('update system', 'تحديثات اللعبة')}<label><span>التقارب باللعبة (واللعبة مفتوحة)</span><input type="checkbox" data-nr ${settings.get().near ? 'checked' : ''}></label><label><span>بيّن نص الرسالة واللعبة مفتوحة بالخلف</span><input type="checkbox" data-pv ${settings.get().preview ? 'checked' : ''}></label><label><span>ساعات هدوء</span><input type="checkbox" data-quiet ${q ? 'checked' : ''}></label>${q ? `<div class="w-row is-quiet">من ${H(0, q[0])} لحد ${H(1, q[1])}</div>` : ''}</div><div class="w-row">${B('data-a="pushtest"', 'دزلي تجربة')}${B('data-a="pushoff"', 'طفّيها كلها')}</div><p class="w-ph-q" role="status">${esc(note)}</p>`;
    },
  };
  const day = (t) => { const d = new Date(t), n = new Date(), y = new Date(n); y.setDate(n.getDate() - 1); return d.toDateString() === n.toDateString() ? 'اليوم' : d.toDateString() === y.toDateString() ? 'البارحة' : d.toLocaleDateString('ar-IQ', { weekday: 'long', day: 'numeric', month: 'long' }); };
  const clock = (t) => new Date(t).toLocaleTimeString('ar-IQ', { hour: 'numeric', minute: '2-digit' });
  /** What the marks under a letter say is only what the room or the other device confirmed. */
  const state = (m) => { const k = m.st === 'wait' && line2() ? 'دا تندز' : STATE[m.st] ?? ''; return `<span class="w-tick" data-st="${m.st}">${line(TICK[m.st] ?? TICK.wait)}${k}</span>`; };
  function letter(m) {
    if (m.gone) return `<p class="${m.me ? 'is-me' : ''}" data-id="${esc(m.id)}"><i>انمسحت</i><small>${clock(m.at)}</small></p>`;
    const long = !m.bad && m.t.length > LONG && !wide.has(m.id);
    return `<p class="${m.me ? 'is-me' : ''}" data-id="${esc(m.id)}">${m.bad ? '<i>رسالة ما انفتحت على هذا الجهاز</i>' : `<span class="w-txt" dir="auto">${esc(long ? `${m.t.slice(0, LONG)}…` : m.t)}</span>`}${long ? `<button type="button" class="w-more" data-more="${esc(m.id)}">اقرا الباقي</button>` : ''}<small>${clock(m.at)}${m.me ? ` ${state(m)}` : ''}${m.st === 'full' ? ` <button type="button" data-retry="${esc(m.id)}">جرّب</button>` : ''} <button type="button" data-del="${esc(m.id)}" aria-label="خيارات الحذف">⋯</button></small>${pick === m.id ? `<span class="w-row">${B(`data-rm="${m.id}"`, 'امسحها من هنا')}${m.me ? B(`data-rm2="${m.id}"`, 'امسحها من الطرفين') : ''}</span>` : ''}</p>`;
  }
  /** Only the letters are drawn again; the field, its caret and the keyboard stay as they are. */
  function letters(box) {
    const c = box.querySelector('.w-chat'), low = c.scrollHeight - c.scrollTop - c.clientHeight < 60, first = !c.dataset.n, n = L.letters.length, grew = n - Number(c.dataset.n || 0);
    if (first) mark = L.letters.find((m) => !m.me && m.st !== 'read' && !m.gone)?.id ?? null;
    let d = '';
    const at = c.contains(document.activeElement) && document.activeElement !== c ? sig(document.activeElement) : null;
    c.innerHTML = n ? L.letters.map((m) => { const x = day(m.at), sep = x !== d ? `<div class="w-day">${esc(x)}</div>` : ''; d = x; return `${sep}${m.id === mark ? '<div class="w-day is-new">رسايل جديدة</div>' : ''}${letter(m)}`; }).join('') : `<div class="w-empty">ماكو رسايل بعد. هذي رسايل حقيقية بينكم، مشفّرة من جهاز لجهاز، مو من الحچاية.</div>`;
    if (L.typing) c.insertAdjacentHTML('beforeend', `<p class="is-typing" role="status">${he('دا يكتب…', 'دا تكتب…')}</p>`);
    c.dataset.n = String(n || -0.5);
    if (at !== null) ((at && c.querySelector(at)) || c).focus({ preventScroll: true });
    if (first && mark) c.querySelector('.is-new').scrollIntoView({ block: 'center' }); else if (first || low || (grew > 0 && L.letters.at(-1)?.me)) c.scrollTop = c.scrollHeight;
    const as = L.theirs().as, net = box.querySelector('.w-net'), t = L.state === 'elsewhere' ? 'اللعبة مفتوحة بصفحة ثانية، والرسايل هناك.' : L.state === 'changed' ? 'موقوفة للأمان. شوف «الربط».' : L.state !== 'on' ? 'الخط مقطوع، نحاول نرجعه. اللي تكتبه ينتظر هنا ويندز وحده.' : as === 'busy' ? `${them()} ${he('مشغول', 'مشغولة')}. الرسالة توصل، والجواب من ${he('يگدر', 'تگدر')}.` : !L.theirs().on ? `${them()} ${he('مو متصل', 'مو متصلة')}. الرسالة تنتظر مشفّرة، وتوصل من ${he('يفتح', 'تفتح')} اللعبة.` : '';
    net.hidden = !t; if (net.textContent !== t) net.textContent = t;
    down(box, first);
  }
  /** Opened, or read down to the end: only then are they «read». One that comes while older ones are being read is counted on the arrow. */
  const down = (box, opened = false) => {
    const c = box.querySelector('.w-chat'), b = box.querySelector('.w-down'); if (!b) return;
    const end = c.scrollHeight - c.scrollTop - c.clientHeight < 160, e = b.querySelector('em');
    if ((end || opened) && !document.hidden) L.seen();
    const n = end || opened ? 0 : L.unread(); b.hidden = end; e.hidden = !n; e.textContent = num(n); b.setAttribute('aria-label', n ? `لآخر رسالة، ${num(n)} جديد` : 'لآخر رسالة');
  };
  const grow = (i) => { i.style.height = 'auto'; i.style.height = `${Math.min(132, i.scrollHeight)}px`; const n = i.maxLength - i.value.length, e = i.closest('.w-replies')?.querySelector('.w-left'); if (e) { e.hidden = n > 150; e.textContent = `باقي ${num(n)} حرف`; } };
  /** The phone's keyboard, or the device's own: the person's choice, remembered. */
  function board(box) {
    const own = settings.get().ownKeys, i = box.querySelector('[data-f="write"] [name="t"]'), r = box.querySelector('.w-replies');
    keys?.dispose(); keys?.el.remove(); keys = null; i.inputMode = own ? 'text' : 'none'; box.querySelector('[data-keys1]').hidden = !own;
    if (!own) { keys = createKeys({ field: () => box.querySelector('[data-f="write"] [name="t"]'), onOwn: () => { settings.set({ ownKeys: true }); board(box); i.blur(); i.focus({ preventScroll: true }); }, click: () => sound.play('click') }); r.append(keys.el); }
  }
  function plans(as) {
    const waiting = L.doc.plan && L.doc.plan.until > L.now();
    if (as === 'plan' && waiting) return `<p class="w-ph-q">${L.doc.plan.from === L.role ? `بعده ينتظر جواب ${esc(them())}.` : 'أكو دعوة تنتظر جوابك بالصفحة الأولى.'}</p>`;
    return `<p class="w-ph-q">${as === 'plan' ? 'كل واحد يمشي للمكان من وين ما هو. محّد ينقل محّد.' : `اقترح غيره، و${esc(them())} ${he('يجاوب', 'تجاوب')}.`}</p><div class="w-list">${Object.entries(PLANS).filter(([k]) => !['coop', 'story'].includes(k)).map(([k, p]) => `<div><b>${esc(p.title)}</b><span class="w-row">${p.places.map((x) => B(`data-${as}="${k}:${x}"`, esc(site(x)))).join('')}</span></div>`).join('')}</div>`;
  }

  function draw() {
    chip();
    if (!s) return;
    const box = s.el.querySelector('.w-ph-body'), y = box.scrollTop, old = box.querySelector('form [name="t"]'), form = old?.closest('form')?.dataset.f, half = old?.value ?? '', half2 = old?.closest('form').elements.again?.value ?? '', on2 = document.activeElement?.name === 'again', on = old && old === document.activeElement;
    const reading = !L.loaded && !['invite', 'album'].includes(page); // whose device this is has not been read yet: nothing is decided from that
    if (!reading && ((!L.bound() && !LOOSE.includes(page)) || (page === 'panel' && L.role))) page = 'pair';
    s.el.querySelector('.w-ph-title').textContent = page === 'pair' && L.role === 'ryan' ? 'لوحة ريان' : TITLE[page]; s.el.querySelector('[data-back]').hidden = page === 'home' || !L.bound(); s.bar();
    if (reading) { box.className = 'w-ph-body'; box.innerHTML = '<p class="w-ph-q" role="status">لحظة…</p>'; return; }
    if (page === 'chat' && box.querySelector('[data-f="write"]')) return letters(box);
    const had = document.activeElement?.closest?.('.w-ph-body') === box && !on, was = had ? sig(document.activeElement) : '', link = had && document.activeElement.matches('.w-linkbox');
    box.className = `w-ph-body is-${page}`; box.innerHTML = PAGES[page](); box.scrollTop = y;
    const i = form && box.querySelector(`form[data-f="${form}"] [name="t"]`); if (i) { const j = i.form.elements.again; if (half) i.value = half; if (j && half2) j.value = half2; if (on) i.focus({ preventScroll: true }); else if (j && on2) j.focus({ preventScroll: true }); } else if (on || on2) { const t = s.el.querySelector('.w-ph-title'); t.tabIndex = -1; t.focus({ preventScroll: true }); } /* the form is done and gone: to the name of the page, never onto a button that says yes */ else if (link && box.querySelector('.w-linkbox')) { const k = box.querySelector('.w-linkbox'); k.focus({ preventScroll: true }); k.select(); } else if (had) ((was && box.querySelector(`button${was}:not(:disabled)`)) || (box.querySelector('button:not(:disabled), input') ?? s.el.querySelector('[data-x]'))).focus({ preventScroll: true });
    if (page === 'chat') { const f = box.querySelector('[name="t"]'); f.value = draft; board(box); letters(box); grow(f); box.querySelector('.w-chat').addEventListener('scroll', () => down(box), { passive: true }); }
  }
  /** The page before this one, as on any phone; a picture opened in the album closes first. */
  const back = () => { if (shot.one !== undefined) { shot = {}; return draw(); } return go(trail.pop() ?? 'home', true); };
  const go = (p, before = false) => { if (['home', 'welcome'].includes(p)) trail = []; else if (!before && p !== page) { const i = trail.indexOf(p); if (i >= 0) trail.length = i; else trail.push(page); } note = ''; pick = null; shot = {}; if (p === 'map') { s.close(); return g.realMap(); } if (p === 'camera') { s.close(); return g.photo(true); } page = p; draw(); s.el.querySelector('.w-ph-body').scrollTop = 0; (s.el.querySelector('.w-ph-body [name="t"], .w-ph-body button') ?? s.el.querySelector('[data-x]')).focus({ preventScroll: true }); };
  /** What an answer of the room does to the phone, it does only to the page it was asked from: a late one does not take away the page somebody has gone on to. */
  const still = () => { const w = s, p = page; return (f) => { if (s && s === w && page === p) f(); }; }, shutHere = (p) => { const here = still(); return p.then((r) => D.no(r) && here(() => s.close())); }, homeHere = (p) => { const here = still(); return p.then((r) => { const ok = D.no(r); if (ok) here(() => go('home')); return ok; }); };
  const invite = async (move) => { if (await homeHere(D.act({ do: 'plan', ...move }))) D.toast(`وصلت الدعوة ل${them()}.`, 'good', 2600); };
  const DO = {
    here: () => L.here(), retry: () => L.nudge(), giveup: () => { if (page === 'invite') s?.close(); return L.giveUp(); }, refuse: () => L.refuse(), replace: () => L.newInvite(true), nowish: () => L.noWish(), lock() { pick = null; return L.lock(); }, unlock: () => L.lock(false), leavepair() { pick = null; L.leave(); }, async leaveclean() { pick = null; if (!(await V.off(true))) return D.toast(COPY.line, 'hint', 3600); L.leave(); }, askcopyold() { pick = 'copyold'; }, copyold() { pick = null; return bring(null, true); },
    async wish() { const r = await L.wish(); if (r === 'ok') asked = 'الطلب انطلق. إذا أكو عالم مربوط هنا، يوصل لريان. احچي وياه حتى يدزلچ الرابط.'; else D.toast('ماكو خط هسه. جرّبي بعد شوية.', 'hint', 3200); },
    asklock() { pick = 'lock'; }, askleavepair() { pick = 'leavepair'; }, askundo() { pick = 'undo'; }, askcopynew() { pick = 'copynew'; }, askcopykey() { pick = 'copykey'; }, askcopyoff() { pick = 'copyoff'; },
    async copynow() { const r = await V.run(); note = r === 'ok' ? 'انحفظت نسخة.' : COPY[r] ?? COPY.error; }, copyback: () => bring(null), async copynew() { pick = null; note = ''; await V.fresh(); }, async copyoff() { pick = null; note = (await V.off()) ? 'انطفت، وانمسحت من الخادم.' : COPY.line; }, async copyon() { note = ''; await V.turnOn(); },
    undocopy() { pick = null; if (!V.undo()) { note = COPY.room; return; } D.toast('رجع اللي چان. نفتح اللعبة من جديد…', 'good', 2600); setTimeout(V.reload, 900); },
    uninvite: () => L.dropInvite(), invite: () => L.newInvite(),
    async copy() { const i = s.el.querySelector('.w-linkbox'); try { await navigator.clipboard.writeText(i.value); D.toast('انسخ الرابط.', 'good', 1800); } catch { i.select(); D.toast('انسخه بإيدك: مؤشّر عليه.', 'hint', 2600); } },
    async share() { try { await navigator.share({ url: L.invite.link }); } catch { /* closed without choosing */ } },
    askforgot() { note = ''; pick = 'forgot'; }, askword() { note = ''; pick = 'word'; }, shutpanel() { note = ''; pick = null; L.panelShut(); }, askunpair() { pick = 'unpair'; draw(); }, askwipe() { pick = 'wipe'; draw(); }, calm() { pick = null; note = ''; draw(); }, async unpair() { pick = null; L.unpair(); }, async wipe() { pick = null; await L.wipe(); D.toast('انمسحت من هذا الجهاز.', '', 2200); draw(); },
    yes: () => { const here = still(); return D.act({ do: 'answer', yes: true }).then(async (r) => { if (D.no(r) && !D.on) { s?.close(); await D.enter(); } else here(() => s.close()); }); }, no: () => D.act({ do: 'answer', yes: false }).then(D.no), withdraw: () => D.act({ do: 'answer', yes: false }).then(D.no),
    gift: () => shutHere(D.act({ do: 'take', yes: true })), nogift: () => D.act({ do: 'take', yes: false }).then(D.no),
    game: () => shutHere(D.act({ do: 'reply', yes: true })), nogame: () => D.act({ do: 'reply', yes: false }).then(D.no), peace: () => D.act({ do: 'end-game' }).then(D.no), quit: () => D.act({ do: 'quit' }).then(D.no), drop: () => D.act({ do: 'drop' }).then(D.no),
    /** «لا» ends the invitation in the room, and he is told. */
    async decline() { const v = L.invited; if (!v) return; const x = await L.decline(v.link); s?.close(); D.toast(x === 'ok' ? 'وصل جوابچ لريان، والرابط انتهى. لعبتچ كاملة مثل ما هي.' : 'الرابط انتهى.', '', 4200); },
    /** Only the browser's own question: where it is, is thrown away unread. */
    askgps: () => new Promise((ok) => { const w = (t) => { gps = t; draw(); ok(); }; if (!navigator.geolocation) return w('هذا المتصفح ما يعطي الموقع.'); navigator.geolocation.getCurrentPosition(() => w('مسموح. الموقع ما انحفظ وما اندز.'), (e) => w(e.code === 1 ? 'مرفوض، وعادي. باقي اللعبة تشتغل.' : 'الجهاز ما عرف موقعه هسه.'), { maximumAge: Infinity, timeout: 15000 }); }),
    enter() { s.close(); return D.enter(); }, leave() { s.close(); return D.leave(); }, unshare: () => L.whereOff(),
    pushon: () => P.on(), pushoff: () => P.off(), pushtest() { note = 'اندزت. إذا ما وصلت خلال دقيقة، جهازك ما يوصلها.'; L.pushTest(); draw(); },
  };
  /** The copy comes back, and the game opens again with it. */
  const bring = async (code, early = false) => {
    const r = await V.restore(code, early).catch(() => ({ ok: false, why: 'error' })); if (!r.ok) { note = COPY[r.why] ?? COPY.error; return; }
    const t = r.missed.length ? 'رجع تقدّمك. جزء من النسخة ما انفتح' : 'رجعت لعبتك كاملة'; note = `${t}${r.older && !early ? ' (من نسخة أقدم: الأخيرة چانت تالفة)' : ''}. نفتحها من جديد…`;
    D.toast(note, 'good', 2600); setTimeout(V.reload, 1200);
  };
  const said = (r, form, done = '') => { note = r === 'ok' ? '' : WORD[r] ?? WORD.line; if (r === 'ok') pick = null; if (r !== 'weak') s?.el.querySelectorAll(`form[data-f="${form}"] input`).forEach((x) => { x.value = ''; }); if (r === 'ok' && done) D.toast(done, 'good', 2600); draw(); };
  const F = {
    copykey: (t, i) => { i.value = ''; return bring(t).then(draw); },
    /** The words leave the field when they are written down on this device; if they cannot be, they come back to it. */
    async write(t, i) { i.value = ''; draft = ''; mark = null; grow(i); let ok = null; try { ok = await L.write(t); } catch { /* the device keeps nothing now */ } if (ok) return; draft = [t, draft].filter(Boolean).join('\n'); if (i.isConnected) { i.value = draft; grow(i); } D.toast(COPY.keep, 'hint', 4200); },  async accept(t) { pick = null; page = 'pair'; await L.accept(t); draw(); }, async owner(t, i, f) { await L.asOwner(t, f.elements.twice.checked); i.value = ''; draw(); },
    /** The password of his panel: chosen, given, or cleared with the owner's code. What was typed stays only where another try needs it. */
    async word(t, i, f) { if (t !== f.elements.again.value.trim()) { note = 'الكلمتين مو نفس الشي.'; return draw(); } said(await L.panelSet(t), 'word', 'انحفظت كلمة المرور.'); },
    async enter(t) { said(await L.panelOpen(t), 'enter'); },
    async reset(t) { said(await L.panelReset(t), 'reset'); },
  };
  D.open = (p = 'home') => {
    if (s) return go(p); if (g.photoing || g.asleep || g.dreams.on || (hud.sheets.childElementCount && !g.inMenu)) return;
    if (g.me?.car && g.me.seat === 'driver' && Math.abs(g.me.car.d.v) > 1) return hud.toast(g.her('وگّف السيارة أول. الطريق أهم من الرسالة.'), 'hint', 2600);
    page = p; pick = null; note = ''; shot = {}; trail = [];
    const sheet = g.device.open({ title: 'إحنا', cls: 'is-duo', time: () => clock(Date.now()), line: () => (L.role ? status() : ''), onClose: () => { s = null; clearInterval(tick); keys?.dispose(); keys = null; pick = null; chip(); } });
    s = sheet; const tick = setInterval(() => ['home', 'pair'].includes(page) && !document.activeElement?.closest?.('form') && draw(), 5000);
    draw(); s.el.querySelector('.w-ph-body [name="t"], .w-ph-body button')?.focus({ preventScroll: true });
    s.el.addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target, i = f.elements.t, t = i.value.trim(); if (!t) return; if (f.dataset.f === 'write') { sound.play('click'); return F.write(t, i); } sound.play('click'); await once(`f:${f.dataset.f}`, () => F[f.dataset.f]?.(t, i, f)); });
    s.el.addEventListener('input', (e) => { if (e.target.closest('[data-f="write"]')) { draft = e.target.value; grow(e.target); L.type(); } });
    s.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.matches('[data-f="write"] textarea')) { e.preventDefault(); e.target.form.requestSubmit(); } });
    s.el.addEventListener('change', async (e) => {
      const d = e.target.dataset, on = e.target.checked;
      if (d.pf) D.no(await D.act({ do: 'prefer', k: d.pf, on })); if (d.sh) L.sharing({ [d.sh]: on });
      if ('nr' in d) settings.set({ near: on }); if ('pv' in d) settings.set({ preview: on });
      if (d.kind) P.prefs(Object.fromEntries(d.kind.split(' ').map((k) => [k, on]))); if ('quiet' in d) P.prefs({ quiet: on ? [23, 8] : null }); if (d.q) { const q = [...L.prefs.quiet]; q[Number(d.q)] = Number(e.target.value); if (q[0] !== q[1]) P.prefs({ quiet: q }); else draw(); }
    });
    s.el.addEventListener('click', async (e) => {
      const b = e.target.closest('button'), d = b?.dataset; if (!d || b.type === 'submit') return;
      if ('x' in d) return s.close(); sound.play('click'); if ('back' in d) return back(); if (d.go) return go(d.go);
      if (d.plan) { const [k, place] = d.plan.split(':'); return invite({ k, place }); } if (d.instead) { const [k, place] = d.instead.split(':'); await homeHere(D.act({ do: 'answer', instead: { k, place } })); return; }
      if (d.coop) return invite({ k: 'coop', place: 'garden', id: d.coop }); if (d.story) return invite({ k: 'story', place: 'garden', id: d.story });
      if (d.game) { await homeHere(D.act({ do: 'ask', k: d.game })); return; } if (d.gift) { await homeHere(D.act({ do: 'gift', k: d.gift })); return; } if (d.fx) { s.close(); return D.fx(d.fx); }
      if (d.shot) { shot = { one: Number(d.shot) }; return draw(); } if (d.shotask) { shot = { one: Number(d.shotask), sure: true }; return draw(); } if (d.shotdrop) { g.dropShot(Number(d.shotdrop)); shot = {}; return draw(); }
      if (d.more) { wide.add(d.more); return draw(); } if ('down' in d) { const c = s.el.querySelector('.w-chat'); c.scrollTo({ top: c.scrollHeight, behavior: g.calm() ? 'auto' : 'smooth' }); return; } if ('keys1' in d) { settings.set({ ownKeys: false }); return board(s.el.querySelector('.w-ph-body')); }
      if (d.mood) { L.status(d.mood); return; }
      if (d.approve) return performance.now() - askedAt < 700 ? undefined : once('approve', async () => { note = WORD[await L.approve(d.approve)] ?? ''; draw(); }); // a press meant for what stood there a moment ago says yes to nobody
      if (d.retry) return L.retry(d.retry); if (d.del) { pick = pick === d.del ? null : d.del; return draw(); } if (d.rm) { pick = null; return L.remove(d.rm); } if (d.rm2) { pick = null; return L.remove(d.rm2, true); }
      if (d.a) await once(d.a, async () => { try { await DO[d.a]?.(); } finally { draw(); } });
    });
  };
  /** The number or colour the other one said. */
  D.askCode = (q) => {
    const colour = q.code === 'c', c = openSheet(g, `<div class="w-paperwrap"><div class="w-cook"><h3>${esc(q.label ?? 'الجواب')}</h3><p>${esc(them())} ${he('يعرفه', 'تعرفه')}. ${me('اسأله', 'اسأليه')}.</p>${colour ? `<div class="w-row">${['أحمر', 'أزرق', 'أخضر', 'أصفر'].map((x, i) => `<button type="button" class="w-b" data-v="${x}"><i class="w-dot" style="background:${['#c0392b', '#2e6fd0', '#2f9e55', '#e0b32e'][i]}"></i>${x}</button>`).join('')}</div>` : '<form class="w-write"><input name="t" inputmode="numeric" dir="ltr" maxlength="6" autocomplete="off" aria-label="الرقم" data-first><button type="submit" class="w-b is-main">جرّب</button></form>'}<div class="w-row"><button type="button" class="w-b" data-chat>${me('اسأل', 'اسألي')} برسالة</button><button type="button" class="w-b" data-x>بعدين</button></div></div></div>`, { cls: 'w-dim', title: q.label ?? 'الجواب' });
    const send = async (v) => { if (await D.doStep(q, v.replace(/[٠-٩]/g, (x) => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)))) c.close(); };
    c.el.addEventListener('submit', (e) => { e.preventDefault(); const v = e.target.elements.t.value.trim(); if (v) send(v); });
    c.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) send(b.dataset.v); if ('x' in b.dataset) c.close(); if ('chat' in b.dataset) { c.close(); D.open('chat'); } });
  };

  // ── over play: who is there, and what waits ──
  const chipEl = h(`<button type="button" class="w-duochip" hidden aria-label="إحنا">${I.duo}<span></span><em class="w-n" hidden></em></button>`), snow = h(`<button type="button" class="w-pad w-snowb" hidden aria-label="ارمي ثلج">${I.snow}</button>`);
  hud.el.querySelector('.w-hud').append(chipEl, snow);
  chipEl.addEventListener('click', () => { chipEl.blur(); D.open(); }); snow.addEventListener('click', () => { snow.blur(); D.throw(); });
  function chip() {
    const on = Boolean(L.bound() && (g.freeOn || D.on) && !g.dreams?.on && !D.watch); if (chipEl.hidden === on) chipEl.hidden = !on; if (snow.hidden === (on && D.on && !g.me?.car && !g.indoors)) snow.hidden = !snow.hidden;
    if (!on) return;
    const d = D.there() ? D.near() : null, t = L.state !== 'on' ? 'بلا خط' : L.doc.scene && D.on && L.theirs().world ? `${them()} ${he('يشوف وياك', 'تشوف وياك')}` : d !== null && d !== undefined ? `${them()} · ${num(Math.round(d))} م` : D.on ? `${them()} مو هنا` : L.theirs().on ? `${them()} ${he('متصل', 'متصلة')}` : them(), n = L.unread() + (L.doc.plan && L.doc.plan.until > L.now() && L.doc.plan.from !== L.role ? 1 : 0) + (L.doc.ask && L.doc.ask.until > L.now() && L.doc.ask.from !== L.role ? 1 : 0) + (gift() && gift().from !== L.role ? 1 : 0);
    const a = chipEl.querySelector('span'), e = chipEl.querySelector('em'); if (a.textContent !== t) a.textContent = t; e.hidden = !n; e.textContent = num(n); chipEl.dataset.on = String(L.state === 'on' && Boolean(L.theirs().on)); chipEl.setAttribute('aria-label', n ? `إحنا: ${t}، ${num(n)} جديد` : `إحنا: ${t}`);
  }
  let ct = 0, close = false; offs.push(g.each((dt) => { ct -= dt; if (ct > 0) return; ct = 0.5; chip(); near(); }));
  function near() {
    const d = D.there() && g.freeOn ? D.near() : null; if (d === null || d === undefined) { close = false; return; }
    if (d < 40 && !close) { close = true; if (settings.get().near && !g.me.car && !s) { const t = `${them()} ${me('قريبة منك', 'قريب منچ')} بعالم اللعبة 👀`; D.toast(t, 'good', 3600); if (document.hidden) P.local(t, 'near'); } } else if (d > 90) close = false;
  }
  const put = (t) => { feed.push({ t, at: L.now(), new: page !== 'feed' || !s }); feed = feed.slice(-60); };

  offs.push(L.on('change', draw), L.on('letters', () => (s && ['chat', 'home'].includes(page) ? draw() : chip())));
  offs.push(L.on('letter', (l) => { if (l.bad || l.gone || (s && page === 'chat' && !document.hidden && s.el.querySelector('.w-down')?.hidden)) return; sound.play('message', {}); if (!D.watch && !s) D.toast(`رسالة من ${them()}.`, 'good', 2800); if (document.hidden) P.local(settings.get().preview ? l.t.slice(0, 120) : 'عندك رسالة.', 'letter'); }));
  offs.push(L.on('refused', (why) => { if (why === 'device') D.toast('وصلت رسالة وما انحفظت بهذا الجهاز. باقية تنتظرك، وتوصل من تنفتح اللعبة من جديد.', 'hint', 5200); }));
  offs.push(L.on('doc', (e) => { if (!e || !FEED[e.k]) return; put(e.k === 'plan' || e.k === 'ask' ? `${FEED[e.k]}: ${e.by === L.role ? 'منك' : `من ${them()}`}` : FEED[e.k]); draw(); }));
  offs.push(V.on(() => { if (s && ['vault', 'home', 'welcome'].includes(page) && !document.activeElement?.closest?.('form')) draw(); }));
  offs.push(L.on('door', (was) => { const d = L.door; if (d?.wish && d.wish !== was?.wish) { put('طلب تلفون جديد'); D.toast('أكو طلب رابط لتلفون جديد. شوفه بلوحة ريان.', 'hint', 5000); if (document.hidden) P.local('أكو طلب ربط تلفون جديد.', 'door'); } if (d?.locked && !was?.locked && d.why === 'left') { put('أنجي طلعت من تلفونها'); D.toast('أنجي طلعت من العالم المشترك بتلفونها. مكانها محفوظ.', '', 4600); } if (d?.locked && !was?.locked && d.why === 'revoked') { put('انقفل تلفون أنجي'); D.toast('انقفل تلفون أنجي.', '', 3200); } draw(); }));
  offs.push(L.on('wished', () => draw()), L.on('out', () => { asked = ''; draw(); }));
  offs.push(L.on('declined', () => { put('الدعوة ما انقبلت'); D.toast('اللي فتح الرابط ما قبل الدعوة. الرابط انتهى.', '', 4600); draw(); }), L.on('asked', () => { askedAt = performance.now(); D.toast('جهاز قبل دعوتك. افتح لوحة ريان ووافق.', 'hint', 5000); draw(); }), L.on('paired', () => { if (!L.paired) return draw(); const t = L.role === 'ryan' ? (L.again ? 'أنجي رجعت بتلفونها الجديد.' : 'أنجي قبلت دعوتك.') : 'دخلتِ عالم ريان المشترك.'; put(t); D.toast(t, 'good', 4200); if (document.hidden) P.local(t, 'joined'); gps = ''; if (s && ['pair', 'invite'].includes(page)) go('welcome'); else draw(); }), L.on('unpaired', () => { put('انفك الربط'); draw(); }), L.on('push-gone', () => P.renew()), L.on('push-tested', (r) => { note = r === 'ok' ? 'الخادم دزها.' : 'خدمة الإشعارات رفضتها. طفّيها وشغّلها من جديد.'; draw(); }), L.on('ready', () => P.renew()));
  D.ui = chip; D.reading = () => Boolean(s);
  controls.on('duo', () => { if (s) return s.close(); if (!hud.sheets.childElementCount && !g.busy) D.open(); });
  /** The link she was sent: looked at first, and shown as an invitation only when the room says it is good. */
  D.accept = async (link) => {
    D.open('invite'); if (!s) return;
    const r = await L.look(link); if (!s || page !== 'invite') return;
    if (r !== 'ok') { page = 'pair'; pick = L.role ? null : { link }; } draw(); (s.el.querySelector('.w-ph-body button') ?? s.el.querySelector('[data-x]')).focus({ preventScroll: true });
  };
  /** From the game's own settings: his panel, or, on a device that is nobody's yet, the place where the owner's code goes. */
  D.panel = () => D.open('panel');
  /** A notification was pressed: its page opens, once this device knows who it is. */
  D.knock = (kind) => { const to = KNOCK[kind]; if (!to) return; const open1 = () => { if (!L.role) return false; D.open(to); return true; }; if (open1()) return; const stop = L.on('change', () => { if (open1()) stop(); }); setTimeout(stop, 8000); };
  const heard = (e) => { if (e.data?.type === 'knock') D.knock(e.data.kind); };
  navigator.serviceWorker?.addEventListener('message', heard); offs.push(() => navigator.serviceWorker?.removeEventListener('message', heard));
  const old = g.dispose; g.dispose = () => { offs.forEach((f) => f()); old(); };
  void openSteps; void mayDo; void el;
}
