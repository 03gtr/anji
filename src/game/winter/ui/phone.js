/** The phone in her hand: a home page and a page for each thing. It redraws itself when something arrives while it is open. */
import { esc } from '../../ui/dom.js';
import { num } from './hud.js';
import { line } from './icons.js';
import { MORE, morePages, morePress } from './phone-apps.js';
import { REPLIES } from '../play/letters.js';
import { WORDS, calls, step } from '../play/day.js';
import { MEMORIES } from '../story/index.js';
import { REGION_NAMES, SITES, regionOf } from '../world/places.js';

const APPS = [
  ['contacts', 'جهات الاتصال', line('<circle cx="12" cy="9" r="3.4"/><path d="M5.5 19.5c.9-3.4 3.3-5 6.5-5s5.6 1.6 6.5 5"/><rect x="3" y="3" width="18" height="18" rx="4"/>')],
  ['chats', 'الرسايل', line('<path d="M4 5h16v11H9l-5 4z"/>')], ['people', 'المكالمات', line('<path d="M6 3h3l2 5-2.5 1.6a12 12 0 0 0 5.9 5.9L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>')],
  ['album', 'الصور', line('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M4 16l4.5-4.5 4 4 2.5-2.5 5 4.5"/><circle cx="15.5" cy="9" r="1.4"/>')], ['camera', 'الكاميرا', line('<path d="M4 7.5h3.5L9 5h6l1.5 2.5H20v11H4z"/><circle cx="12" cy="12.8" r="3.3"/>')],
  ['notes', 'الإشعارات', line('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>')], ['mission', 'المهمة', line('<path d="M6 21V4h11l-2.5 4L17 12H6"/>')],
  ['memories', 'الذكريات', line('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>')], ['dreams', 'الأحلام', line('<path d="M19 14.5A8 8 0 1 1 10 4.3a6.5 6.5 0 0 0 9 10.2zM17 4v3M15.5 5.5h3"/>')],
  ['place', 'وين أني', line('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/>')], ['me', 'يومي', line('<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/>')], ['setup', 'إعدادات', line('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')],
];
APPS.splice(-1, 0, ...MORE);
/** The real two of them: opens a page of its own, not one of the story's. */
const DUO = ['duo', 'حديقة أنجي', line('<circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="10" r="2.5"/><path d="M3 19c.6-3.2 2.7-5 5.5-5s4.9 1.8 5.5 5M15 14.6c2.8-.3 5 1.4 5.6 4.4"/>')];
const PEOPLE = [['ryan', () => true], ['salam', (w) => w.done.includes('storm')], ['hanna', (w) => w.done.includes('market')], ['sarkis', (w) => w.done.includes('chain')]];
const KIND = { story: 'الحچاية', season: 'الموسم', activity: 'نشاط', call: 'مكالمة', food: 'وصل', update: 'تحديث', memory: 'ذكرى', dream: 'حلم' };
/** Said wherever somebody written speaks, so nobody takes them for the real one. */
const TALE = '<em class="w-tale">من الحچاية</em>';
const TALE_APPS = ['chats', 'album', 'notes', 'mission', 'memories', 'place', 'pad', 'setup'];
const CALLK = { out: 'دگيتي', in: 'دگ', missed: 'فايتة', none: 'ما رد' };

export function addPhoneScreen(g) {
  const { hud, controls, sound, settings } = g, P = () => g.w.phone;
  let s = null, page = 'home', who = 'ryan', where = false, offer = null, live = 0, shot = {};
  const known = () => PEOPLE.filter(([, f]) => f(g.w)).map(([id]) => id);
  const unread = (id) => P().log.filter((m) => m.new && (!id || m.w === id)).length;
  /** In the middle of a chapter the telephone is hers to look at; what would call somebody into the scene waits until it is told. */
  const tale = () => Boolean(g.running);
  const dot = (n) => (n ? `<em class="w-n">${num(n)}</em>` : '');

  const PAGES = {
    ...morePages(g),
    home() {
      const c = calls(g.w.needs), n = { duo: g.duo?.link.unread(), chats: unread(), notes: P().notes.filter((x) => x.new).length };
      const o = hud.goal, nx = g.story.next();
      return `<div class="w-ph-now"><b>${g.clockText()}</b><span>${esc(g.date().text)}</span></div>
        ${g.w.seen.includes('tip-phone') ? '' : '<div class="w-ph-ask"><h3>تلفونچ بإيدچ</h3><p>الرسايل والمكالمات هنا، و«المهمة» تگولچ شنو هسه وتساعدچ بيها. من تسدّيه ترجعين لمكانچ.</p><button type="button" class="w-b is-main" data-tip>تمام</button></div>'}
        ${o || nx ? `<button type="button" class="w-ph-card is-goal" data-go="mission">${esc(o?.text ?? nx.title)}<small>${o ? 'هسه' : 'الحچاية الجاية'}</small></button>` : ''}
        ${settings.get().needs && c && !tale() ? `<button type="button" class="w-ph-card" data-go="me">${esc(WORDS[c.k][c.level])}<small>شنو يساعد؟</small></button>` : ''}
        <div class="w-apps">${[...APPS.filter(([k]) => !tale() || TALE_APPS.includes(k)), ...(g.duo ? [DUO] : [])].map(([k, t, i]) => `<button type="button" data-go="${k}">${i}${dot(n[k])}<span>${t}</span></button>`).join('')}</div>`;
    },
    contacts: () => `<div class="w-list is-faces">${g.duo ? `<button type="button" data-real1>${g.faceOf('ryan')}<b>ريان</b><small>${g.duo.link.paired ? 'الحقيقي، من جهازه' : 'الحقيقي: من تنفتح حديقة أنجي'}</small></button>` : ''}${known().map((id) => `<button type="button" data-chat="${id}">${g.actors[id]?.h?.headBone ? g.faceOf(id) : `<i class="w-face" aria-hidden="true">${esc(g.names(id).slice(0, 1))}</i>`}<b>${esc(g.names(id))}</b><small>${TALE}</small></button>`).join('')}</div>`,
    album: () => g.albumPage(shot),
    chats: () => `<div class="w-list">${known().map((id) => { const l = P().log.filter((m) => m.w === id).at(-1); return `<button type="button" data-chat="${id}"><b>${esc(g.names(id))}${dot(unread(id))}</b><small>${TALE} ${esc(l ? `${l.me ? 'إنتِ: ' : ''}${l.t}` : 'ماكو رسايل بعد')}</small></button>`; }).join('')}</div>`,
    chat() {
      const l = P().log.filter((m) => m.w === who), last = l.at(-1), busy = g.phone.typing === who;
      const r = offer || tale() ? '' : where ? `<p class="w-ph-q">وين؟</p>${meetable().map((q) => `<button type="button" data-meet="${q.id}">${esc(q.name)}</button>`).join('')}<button type="button" data-meet="">غير مرة</button>` : !busy && last && !last.me && last.r?.length ? last.r.filter((x) => REPLIES[x] || x === 'call').map((x) => (x === 'call' ? '<button type="button" data-call="now">أدگلك أحسن.</button>' : `<button type="button" data-r="${x}">${esc(REPLIES[x].t)}</button>`)).join('') : '';
      return `<div class="w-chat is-tale" tabindex="0" role="log" aria-label="رسايل ${esc(g.names(who))}">${l.length ? l.map((m) => `<p class="${m.me ? 'is-me' : ''}">${esc(m.t)}<small>${g.phone.when(m.at)}</small></p>`).join('') : '<div class="w-empty">ماكو رسايل بعد.</div>'}${busy ? '<p class="is-typing" role="status">دا يكتب…</p>' : ''}</div>
        <div class="w-replies">${offer ? `<p class="w-ph-q">${esc(offer)}</p><button type="button" data-call="now">دگي على ريان</button><button type="button" data-call="">مو هسه</button>` : r || (who === 'ryan' && !busy && !tale() ? [...(g.phone.toShare ? ['found'] : []), 'ok', 'meet', 'help'].map((x) => `<button type="button" data-r="${x}">${esc(REPLIES[x].t)}</button>`).join('') : '')}<small class="w-ph-q">${TALE} كلام مكتوب بالقصة، وإنتِ تختارين جوابچ.</small></div>`;
    },
    people: () => `<div class="w-list">${known().map((id) => `<div><b>${esc(g.names(id))}</b><small>${id === 'ryan' ? (g.withMe() ? 'يمچ هسه' : 'تگدرين تدگين بأي وگت') : id === 'sarkis' ? 'خبز وشوربة، توصيل للحديقة' : 'رسايل بس'}</small>${id === 'ryan' ? '<button type="button" class="w-b is-main" data-call="now">دگي</button>' : id === 'sarkis' ? `<button type="button" class="w-b" data-order ${P().order ? 'disabled' : ''}>${P().order ? 'بالطريق' : 'اطلبي أكل'}</button>` : ''}</div>`).join('')}</div>
      <p class="w-ph-q">${TALE} هذي مكالمات القصة. مكالمة صوت حقيقية بين جهازين مو موجودة بهذه النسخة.</p><h3 class="w-h">آخر المكالمات</h3><div class="w-list">${P().calls.slice(-12).reverse().map((c) => `<div class="${c.k === 'missed' ? 'is-missed' : ''}"><b>${esc(g.names(c.w))}</b><small>${CALLK[c.k]} · ${g.phone.when(c.at)}</small></div>`).join('') || '<p class="w-empty">ماكو مكالمات بعد.</p>'}</div>`,
    notes() {
      const a = g.alerts.state();
      return `${a === 'ask' && !settings.get().alertsLater ? `<div class="w-ph-ask"><h3>تحبين توصلچ إشعارات الحديقة؟</h3><p>من المتصفح نفسه، حتى لو چنتي بصفحة ثانية: رسالة تنتظر، أو حچاية جديدة. تذكير واحد بالكثير، وبس واللعبة مفتوحة بالخلف. إذا انسدت الصفحة ما يوصل شي.</p><div class="w-row"><button type="button" class="w-b is-main" data-alert="allow">اسمحي</button><button type="button" class="w-b" data-alert="later">مو هسه</button></div><small>وتگدرين تطفيها بأي وگت من إعدادات التلفون.</small></div>` : ''}
        <div class="w-list">${P().notes.slice().reverse().map((n) => `<div class="${n.new ? 'is-new' : ''}"><b>${KIND[n.k] ?? 'خبر'}</b><p>${esc(n.t)}</p><small>${g.phone.when(n.at)}</small></div>`).join('') || '<p class="w-empty">ماكو إشعارات.</p>'}</div>`;
    },
    mission() { const o = hud.goal, n = g.story.next(); return `<div class="w-list"><div><b>هسه</b><p>${esc(o?.text ?? 'ماكو شي لازم. تجوّلي براحتچ.')}</p></div>${n ? `<div><b>الحچاية الجاية</b><p>${esc(n.title)}</p></div>` : '<div><b>الحچاية</b><p>اكتملت. والقرية بعدها تعيش.</p></div>'}</div><div class="w-row" style="margin-top:14px">${n && g.freeOn && !g.duo?.on ? '<button type="button" class="w-b is-main" data-story>ابديها هسه</button>' : ''}<button type="button" class="w-b" data-help>ساعديني بيها</button><button type="button" class="w-b" data-journal>الدفتر</button></div>`; },
    memories: () => `<div class="w-list">${Object.entries(MEMORIES).filter(([k]) => g.w.memories.includes(k)).map(([, m]) => `<div><b>${esc(m.title)}</b><p>${esc(m.text)}</p></div>`).join('') || '<p class="w-empty">الذكريات تنكتب هنا من تصير.</p>'}</div>`,
    dreams: () => `<div class="w-list">${g.dreams.list.map((d) => (g.w.dreams.includes(d.id) ? `<div><b>${esc(d.title)}</b><p>${esc(d.page)}</p><button type="button" class="w-b" data-dream="${d.id}">ارجعيله</button></div>` : '')).join('')}</div>${g.w.dreams.length < g.dreams.list.length ? `<p class="w-empty">${g.w.dreams.length ? `بعد ${num(g.dreams.list.length - g.w.dreams.length)} ما حلمتي بيهن.` : 'الأحلام تجي من تنامين الليل. بيت أنجي، أو القنفة ببيت الحديقة.'}</p>` : ''}`,
    place() {
      if (g.indoors) return `<div class="w-list"><div><b>${g.space.name === 'dream' ? 'مكان ما ينحط بخريطة' : 'بيت الحديقة'}</b><p>جوّه.</p></div></div>`;
      const [x, z] = g.pos(g.who), near = Object.values(SITES).map((q) => [Math.hypot(q.x - x, q.z - z), q]).sort((a, b) => a[0] - b[0])[0];
      return `<div class="w-list"><div><b>${esc(near[0] < near[1].r + 25 ? near[1].name : REGION_NAMES[regionOf(x, z)])}</b><p>${near[0] < near[1].r + 25 ? esc(REGION_NAMES[near[1].town]) : `أقرب مكان: ${esc(near[1].name)}، ${num(Math.round(near[0] / 10) * 10)} م`}</p><small>هذا مكانچ بخريطة اللعبة، وبس. موقع جهازچ الحقيقي ما ينطلب إلا من زر الخريطة الحقيقية.</small></div></div><div class="w-row" style="margin-top:14px"><button type="button" class="w-b" data-map>افتحي الخريطة</button><button type="button" class="w-b" data-real>استكشفي القوش بموقعي الحقيقي</button></div>`;
    },
    me() {
      const n = g.w.needs, on = settings.get().needs, B = (k, t) => `<div class="w-need" data-low="${step(n[k]) < 2}"><b>${t}</b><i><u style="width:${Math.round(n[k] * 100)}%"></u></i><small>${WORDS[k][step(n[k])]}</small></div>`;
      const d = g.date(), work = d.off ? 'عطلة اليوم.' : g.w.picks.shift === g.w.day ? 'خلص دوام اليوم.' : g.sky.state.hour < 13 ? 'الدوام مفتوح لحد وحدة الظهر، إذا حبيتي تروحين.' : 'الدوام فات اليوم، وعادي.';
      return `${on ? `${B('food', 'الأكل')}${B('sleep', 'النوم')}${B('energy', 'الطاقة')}` : '<p class="w-empty">حساب الأكل والنوم مطفي من الإعدادات.</p>'}<p class="w-ph-q">${work}</p><div class="w-row">${P().order ? '' : known().includes('sarkis') ? '<button type="button" class="w-b" data-order>اطلبي أكل</button>' : ''}<button type="button" class="w-b" data-way="food">وين آكل؟</button><button type="button" class="w-b" data-way="bed">وين أرتاح؟</button>${n.sleep < 0.42 || n.energy < 0.42 ? '<button type="button" class="w-b is-main" data-home>ارجعي للبيت ونامي</button>' : ''}</div>`;
    },
    setup() {
      const v = settings.get(), a = g.alerts.state();
      return `<div class="w-set"><label><span>رسايل ريان</span><select data-k="letters">${[['normal', 'عادية'], ['few', 'قليلة'], ['off', 'بلا رسايل']].map(([x, t]) => `<option value="${x}" ${v.letters === x ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label><span>الجوع والنعاس</span><input type="checkbox" data-k="needs" ${v.needs ? 'checked' : ''}></label></div>
        <h3 class="w-h">إشعارات المتصفح</h3>${{ on: '<p class="w-ph-q">شغّالة. تذكير واحد بالكثير، واللعبة مفتوحة بالخلف.</p><button type="button" class="w-b" data-alert="off">طفّيها</button>', off: '<p class="w-ph-q">مطفية.</p><button type="button" class="w-b" data-alert="allow">شغّليها</button>', ask: '<p class="w-ph-q">ما انطلبت بعد. المتصفح راح يسألچ مرة وحدة.</p><button type="button" class="w-b" data-alert="allow">شغّليها</button>', denied: '<p class="w-ph-q">المتصفح مانعها، واللعبة ما راح تسأل مرة ثانية. اللعبة كاملة بدونها، وكل شي يوصل لصفحة الإشعارات هنا.</p>', none: '<p class="w-ph-q">هالمتصفح ما يدعمها. كل شي يوصل لصفحة الإشعارات هنا.</p>' }[a]}`;
    },
  };
  const meetable = () => Object.values(SITES).filter((q) => g.w.places.includes(q.id) && q.kind !== 'home' && q.kind !== 'work').slice(0, 7);
  const titleOf = () => (page === 'chat' ? g.names(who) : APPS.find(([k]) => k === page)?.[1] ?? 'تلفون أنجي');

  function draw() {
    if (!s) return;
    const box = s.el.querySelector('.w-ph-body'), y = box.scrollTop;
    s.el.querySelector('.w-ph-title').textContent = titleOf();
    s.el.querySelector('[data-back]').hidden = page === 'home';
    s.bar();
    box.className = `w-ph-body is-${page}`; box.innerHTML = PAGES[page](); box.scrollTop = y;
    if (page === 'chat') { const c = box.querySelector('.w-chat'); c.scrollTop = c.scrollHeight; g.phone.read(who); }
    if (page === 'notes') g.phone.readNotes();
  }
  const go = (p) => { if (p === 'camera') { s.close(); return g.photo(true); } shot = {}; page = p; where = false; offer = null; draw(); s.el.querySelector('.w-ph-body').scrollTop = 0; (s.el.querySelector('.w-ph-body button') ?? s.el.querySelector('[data-back]')).focus({ preventScroll: true }); };
  const api = g.phone;
  Object.defineProperty(api, 'isOpen', { get: () => Boolean(s) });
  api.redraw = () => s?.settle(() => { if (s && ['chats', 'chat', 'notes', 'home'].includes(page)) draw(); });
  api.close = () => s?.close();
  api.askWhere = () => { where = true; if (!s) api.open('chat'); draw(); };
  api.offerCall = (t) => { offer = t; draw(); };
  const show = (to) => { api.close(); g.way = to; g.freeGoal(); hud.toast(`${to.name}: صارت علامة.`, '', 2600); };

  api.open = (p = 'home') => {
    if (g.duo?.on) return g.duo.open('home'); // here the other one is real: the phone of the story waits at home
    if (s || !(g.freeOn || (g.running && !g.busy)) || g.who !== 'anji' || g.photoing || g.asleep || g.dreams.on || g.onCall || g.inMenu) return;
    if (g.car && Math.abs(g.car.d.v) > 1) return hud.toast('وگّفي السيارة أول. الطريق أهم من الرسالة.', 'hint', 2600);
    page = p; where = false; offer = null;
    s = g.device.open({ title: 'تلفون أنجي', time: () => g.clockText(), line: () => (g.sky.state.name === 'heavy' ? 'الشبكة ضعيفة، بس تمشي' : 'القوش'), onClose: () => { s = null; clearInterval(live); } });
    // the world stands still while she reads; only what was already being written arrives
    live = setInterval(() => g.phone.pump(), 250);
    draw(); s.el.querySelector('.w-ph-body button')?.focus({ preventScroll: true });
    s.el.addEventListener('change', (e) => { const k = e.target.dataset.k; if (k) { settings.set({ [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); g.needsNow(); if (k === 'letters') P().next = 0; draw(); } });
    s.el.addEventListener('click', async (e) => {
      const b = e.target.closest('button'), d = b?.dataset; if (!d) return;
      if ('x' in d) return s.close();
      sound.play('click');
      if ('back' in d && shot.one !== undefined) { shot = {}; return draw(); }
      if ('back' in d) return go(page === 'chat' ? 'chats' : 'home');
      if ('real1' in d) { s.close(); return g.duo.open('chat'); }
      if (d.shot) { shot = { one: Number(d.shot) }; return draw(); } if (d.shotask) { shot = { one: Number(d.shotask), sure: true }; return draw(); } if (d.shotdrop) { g.dropShot(Number(d.shotdrop)); shot = {}; return draw(); }
      if (morePress(g, d, s.el, { draw, close: () => s?.close() })) return;
      if ('story' in d) { const n = g.story.next(); s.close(); return n && void g.story.from(n.id); }
      if ('tip' in d) { g.w.seen.push('tip-phone'); g.save(); return draw(); }
      if (d.go === 'duo') { s.close(); return g.duo.open(); }
      if (d.go) return go(d.go);
      if (d.chat) { who = d.chat; return go('chat'); }
      if (d.r) { api.reply(who, d.r); return draw(); }
      if ('meet' in d) { where = false; if (d.meet) { api.meet(d.meet); draw(); } else { api.mine('ryan', 'لا، غير مرة.'); draw(); } return; }
      if ('call' in d) { offer = null; if (d.call) return api.call(); return draw(); }
      if ('order' in d) return api.callSarkis();
      if (d.dream) { s.close(); return void g.safe(g.dreams.play(d.dream)); }
      if ('journal' in d) { s.close(); return g.menu.journal(); }
      if ('real' in d) { s.close(); return g.realMap(); }
      if ('map' in d) { s.close(); return g.menu.map(); }
      if ('help' in d) { s.close(); return void g.help(); }
      if (d.way === 'food') return show({ name: 'السوگ: صمون حار', at: g.spot('market', -3.6, -4.7) });
      if (d.way === 'bed') return show({ name: 'بيت أنجي', at: SITES.anjiHome.gate });
      if ('home' in d) { s.close(); return void g.rest('home'); }
      if (d.alert === 'later') { settings.set({ alertsLater: true }); return draw(); }
      if (d.alert) { if (d.alert === 'off') g.alerts.off(); else await g.alerts.allow(); draw(); }
    });
  };
  controls.on('phone', () => { if (s) return s.close(); if (!hud.sheets.childElementCount && !g.busy && !g.paused) api.open(); });
}
