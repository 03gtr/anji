/** Every page over the world: the opening menu, pause, settings, the journal and the big map. */
import { ACTIONS, keyTaken } from '../engine/input.js';
import { UNLOCKS } from '../play/grow.js';
import { mePage, questPage } from './quests.js';
import { logPage, missionPage } from './journal.js';
import { FINDS } from '../play/events.js';
import { h, esc, ICONS } from '../../ui/dom.js';
import { openSheet } from './papers.js';
import { num } from './hud.js';
import { roads } from '../world/map.js';
import { REGION_NAMES, SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { CLUES, MEMORIES } from '../story/index.js';
import { NYE } from '../play/mail.js';
import { TALKS } from '../play/talks.js';
import { TRIPS } from '../play/trips.js';
import { TRIALS, MEDAL } from '../play/games.js';
import { RECIPES } from '../play/kitchen.js';
import { HUNT } from '../play/hunt.js';
import { MAX_SHOTS, SUBJECTS } from '../play/photo.js';
import { GIFTS, ORNAMENTS, SEASON } from '../play/free.js';

import { FLEET, INFO, VEHICLES } from '../vehicles/fleet.js';
import { CARS } from '../vehicles/drive.js';

const DOES = { jump: 'قفز', hit: 'ضربة مزاح', heavy: 'ضربة ثقيلة', dodge: 'مراوغة', block: 'صد', grab: 'مسكة', special: 'الخاصة', prank: 'مقالب وحركات' };
/** A key as it is written on the keyboard. */
const keyName = (c) => ({ Space: 'مسافة', ControlLeft: 'Ctrl', AltLeft: 'Alt', Backquote: '`' })[c] ?? c.replace(/^(Key|Digit)/, '');
const TABS = [['missions', 'المهمات'], ['log', 'السجل'], ['quests', 'القرية'], ['me', 'إنت'], ['story', 'الحچاية'], ['trail', 'الدرب'], ['clues', 'أدلة'], ['season', 'العيد'], ['do', 'نشاطات'], ['photos', 'صور'], ['places', 'أماكن'], ['notes', 'ملاحظات']];

export function addMenu(g) {
  const { hud, controls, settings, sound } = g; g.siteName = (id) => SITES[id]?.name ?? '';
  let menuEl = null, orbit = null, free = null;
  const ask = (text, yes, no = 'لا') => new Promise((ok) => { const s = openSheet(g, `<div class="w-paperwrap"><div class="w-cook"><h3>${esc(text)}</h3><div class="w-row"><button type="button" class="w-b is-main" data-y>${yes}</button><button type="button" class="w-b" data-n>${no}</button></div></div></div>`, { cls: 'w-dim', title: text, onClose: (v) => ok(Boolean(v)) }); s.el.addEventListener('click', (e) => { if (e.target.closest('[data-y]')) s.close(true); if (e.target.closest('[data-n]')) s.close(false); }); });

  /** The chapter that was left half way. One that is told to its end is not, whatever an older save says. */
  const cut = () => (g.w.scene && !g.w.done.includes(g.w.scene) ? g.story.by(g.w.scene) ?? null : null);
  /** What the story has for her now: the chapter that was left half way, or the next that begins by itself. null: the rest waits in the village. */
  const due = () => { const half = cut(), n = g.story.next(); return half ?? (n && !n.manual ? n : null); };

  const half = () => Boolean(cut());
  /** Whose device this is, in words, wherever a page opens over the world. */
  /** The buttons of a page, said to whoever plays here; a title of the story inside one is left as it is. */
  const said = (root) => { if (g.who === 'anji') for (const b of root.querySelectorAll('.w-mi, .w-pnav .w-b, .w-head .w-b')) for (const n of b.childNodes) if (n.nodeType === 3) n.nodeValue = n.nodeValue.startsWith('عيد ') ? `عيدي${n.nodeValue.slice(3)}` : g.her(n.nodeValue); };
  const iam = () => (g.self ? `<p class="w-iam"><i aria-hidden="true"></i>${g.self === 'anji' ? 'إنتِ أنجي على هالجهاز' : 'إنت ريان على هالجهاز'}</p>` : '');
  /** Where the player is, what they are at, and what comes after it. */
  function now() {
    const s = g.running ? g.story.by(g.running) : null, n = s ? null : g.story.next(), place = g.indoors ? 'جوّه البيت' : Object.values(SITES).map((q) => [Math.hypot(q.x - g.me.x, q.z - g.me.z), q.name]).sort((a, b) => a[0] - b[0]).find(([d]) => d < 90)?.[1] ?? 'بالطريق';
    const c = s ? g.story.chapters.findIndex((x) => x.id === s.chapter) : -1, l = s ? g.story.SCENES.filter((x) => x.chapter === s.chapter) : [];
    const rows = [['وين', esc(place)], ['هسه', esc(hud.goal?.text ?? (s ? 'اسمع المشهد، ويكمل وحده' : g.her('ماكو شي لازم. تجوّل براحتك.')))], s ? ['الفصل', `${num(c + 1)} من ${num(g.story.chapters.length)}: ${esc(s.title)}${l.length > 1 ? ` (${num(l.findIndex((x) => x.id === s.id) + 1)} من ${num(l.length)})` : ''}`] : n ? ['بعدين', esc(n.title)] : null].filter(Boolean);
    return `<dl class="w-now">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  }

  const M = (g.menu = {
    /** Past the menu, into the story: the first screen's button and her link lead here. `after`: what opens instead once the story has nothing waiting. Where nothing can be kept the menu stays, because it says so. */
    start(after = null) {
      if (g.progress.problem || !menuEl) return undefined;
      if (g.first.needed()) return void g.first.show().then(() => { if (!g.dead && g.self) M.start(after); });
      if (g.progress.status === 'recovered') hud.toast('ملف الحفظ چان بيه خلل، ورجّعنا آخر نسخة سليمة.', 'hint', 6000);
      return !due() && after ? after() : void act('continue');
    },
    /** The opening menu, over the living village. */
    open() {
      M.close();
      g.inMenu = true; g.leaveFree(); g.stopStory(); g.reset(); g.halt();
      hud.visible(false); hud.fade(false, 600);
      g.keepsake = false;
      g.home(); g.time2(17.7, 'after'); g.cells.decorate(true); g.redress();
      // the device's own person holds the picture; who was last played stays as it was saved
      const played = g.w.who; g.setWho(g.self ?? 'ryan'); g.w.who = played; g.actors.anji.follow = g.actors.ryan.follow = null;
      g.putAt('ryan', 'garden', -9.6, 9.3, -0.5); g.putAt('anji', 'garden', -8.7, 9.7, -0.7); g.putAt('snooki', 'garden', -10.5, 9.8, -0.4); g.putAt('husky', 'garden', -7.8, 10.3, -0.9); g.facing('ryan', 'anji').catch(() => {}); g.actors.ryan.h.lookAt(g.headOf('anji')); g.actors.anji.h.lookAt(g.headOf('ryan')); g.dogStay('snooki', 'sit'); g.dogStay('husky', 'sit');
      g.settle(g.me.x, g.me.z);
      free = g.hold();
      let a = 0;
      const [cx, cz] = g.spot('garden', 0, 5), y = g.space.height(cx, cz);
      const tall = g.stage.height > g.stage.width; // upright phones: the words take the lower half, so the two of them stand in the upper one, and nearer
      const P = () => { const t = Math.sin(a) * 0.5, [x, z] = tall ? g.spot('garden', -10.9 + t * 1.2, 14 + t * 0.4) : g.spot('garden', -12.4 + t * 2.4, 14.6 + t * 0.8); return [x, y + 1.65, z]; };
      const [lx, lz] = tall ? g.spot('garden', -9.1, 9.5) : g.spot('garden', -6.6, 4);
      g.cam.shot({ from: P, look: [lx, y + (tall ? -0.15 : 1.7), lz], fov: tall ? 54 : 44 }, { ease: 0 }); g.cam.cut();
      orbit = g.each((dt) => { a += dt * 0.05; });
      sound.song('still');
      M.draw();
    },
    /** The words of the opening menu. Drawn again when the device is given to somebody while it is open: her link may say who she is a moment after the menu is up. */
    draw() {
      if (!g.inMenu) return;
      const was = menuEl; menuEl = null; was?.remove();
      const w = g.w, n = due(), has = g.progress.started && (w.done.length > 0 || w.scene || w.free), bad = g.progress.problem;
      menuEl = h(`<div class="w-menu" data-keys><h1>الشتاء اللي ما نسيناه</h1><p>حكاية من الحديقة السرّية</p>${iam()}<nav>
        ${g.present?.there ? `<button type="button" class="w-mi is-gift${g.present.state.heard ? '' : ' is-new'}" data-m="gift">الهدية<small>إلكم اثنينكم، أي وقت</small></button>` : ''}
        ${has ? `<button type="button" class="w-mi" data-m="continue">كمّل<small>${esc(n ? `${half() ? 'من نص الفصل: ' : ''}${g.self ? n.title : 'فصلك الجاي'}` : 'القرية بالعيد')}</small></button>` : ''}
        ${g.trail && !g.progress.problem ? `<button type="button" class="w-mi${g.trail.next() ? ' is-new' : ''}" data-m="trail">ساعة المي<small>${esc(g.self ? g.trail.label : 'حچاية جديدة: لكل واحد دربه')}</small></button>` : ''}
        <button type="button" class="w-mi" data-m="new">بداية جديدة</button><button type="button" class="w-mi" data-m="explore">تجوّل بالقرية</button>${g.drift && !g.progress.problem ? `<button type="button" class="w-mi" data-m="drift">${esc(g.drift.place().name)}<small>درفت، وأكشاك، وسنوكي حَكَم</small></button>` : ''}
        ${g.duo ? '<button type="button" class="w-mi" data-m="duo">حديقة أنجي<small>إلكم اثنينكم</small></button>' : ''}<button type="button" class="w-mi" data-m="journal">دفتر الحچاية</button><button type="button" class="w-mi" data-m="memories">ذكريات</button><button type="button" class="w-mi" data-m="settings">إعدادات</button><button type="button" class="w-mi" data-m="exit">رجوع لأول شاشة</button></nav>
        ${bad ? `<p class="w-warn">${bad === 'future' ? 'هذا التقدّم انحفظ بنسخة أحدث. تگدر تتجول، بس ما ينحفظ شي.' : 'الحفظ ما يشتغل على هذا المتصفح. تگدر تلعب، بس التقدّم ما يبقى.'}</p>` : g.progress.status === 'recovered' ? '<p class="w-warn">ملف الحفظ چان بيه خلل، ورجّعنا آخر نسخة سليمة.</p>' : ''}
        <footer>طرق القرية من خرائط © مساهمي OpenStreetMap. البيوت وأماكن الشغل من الخيال.</footer></div>`);
      said(menuEl); hud.el.append(menuEl);
      menuEl.addEventListener('click', (e) => { const m = e.target.closest('[data-m]')?.dataset.m; if (m) (sound.play('click'), act(m)); });
      menuEl.addEventListener('keydown', (e) => { const l = [...menuEl.querySelectorAll('.w-mi')], i = l.indexOf(document.activeElement); if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); l[(i + (e.code === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); } });
      if (!hud.sheets.childElementCount && !hud.el.querySelector('.w-device')) menuEl.querySelector('.w-mi:not(.is-gift)').focus({ preventScroll: true });
    },
    close() { if (!menuEl) return; menuEl.remove(); menuEl = null; orbit?.(); orbit = null; free?.(); free = null; g.inMenu = false; hud.visible(true); },
    pause() {
      if (menuEl || hud.sheets.childElementCount || g.photoing) { if (g.photoing) g.photo(false); return; }
      const dream = g.dreams.on, free = g.freeOn && !dream, name = g.running ? g.story.by(g.running)?.title : null, act2 = !free && !dream && !name && g.running, both = free ? g.duo?.coop?.on : null, task = free && !both ? g.quests.list.find((q) => q.id === g.quests.own.on) : null, again = Boolean(name) && g.story.how === 'replay';
      const s = openSheet(g, `<div class="w-page w-pause"><div class="w-head"><h2>${name ? esc(name) : dream ? 'حلم' : 'وقفة'}</h2>${iam()}</div>${dream ? '' : now()}<nav class="w-pnav">
        <button type="button" class="w-b is-main" data-p="go" data-first>كمّل</button>
        ${both ? `<p class="w-h w-at">${esc(g.duo.coop.title(both))}</p><button type="button" class="w-b" data-p="leave2">اطلع من المهمة (تبقى محفوظة)</button><button type="button" class="w-b" data-p="cancel2">ألغي المهمة</button>` : ''}${task ? `<p class="w-h w-at">${esc(task.title)}</p><button type="button" class="w-b" data-p="aside">خليها لبعدين (تبقى محفوظة)</button><button type="button" class="w-b" data-p="drop">ألغي المهمة</button>` : ''}${free && !both && g.summon.why() === '' ? `<button type="button" class="w-b" data-p="car">${g.summon.near() ? 'اركب سيارتي' : 'استدعاء سيارتي'}</button>` : ''}${dream ? '<button type="button" class="w-b" data-p="wake">اصحي من الحلم</button>' : free && g.duo?.on ? `<button type="button" class="w-b" data-p="duo">حديقة أنجي</button><button type="button" class="w-b" data-p="alone">ارجع لعالمي وحدي</button><button type="button" class="w-b" data-p="photo">كاميرا</button>` : free ? `${g.duo ? '<button type="button" class="w-b" data-p="duo">حديقة أنجي: إلكم اثنينكم</button>' : ''}<button type="button" class="w-b" data-p="with">${g.together ? `كل واحد لدربه` : 'امشوا سوة'}</button>${g.who === 'anji' ? `<button type="button" class="w-b" data-p="phone">التلفون</button>${g.together ? '' : '<button type="button" class="w-b" data-p="ring">دگ على ريان</button>'}` : `<button type="button" class="w-b" data-p="ring">دگ على أنجي</button>`}${g.car ? '' : `<button type="button" class="w-b" data-p="rest">${g.who === 'anji' ? 'ارجعي للبيت وارتاحي' : 'ارجع للبيت وارتاح'}</button>`}<button type="button" class="w-b" data-p="photo">كاميرا</button><button type="button" class="w-b" data-p="garage">الكراج</button><button type="button" class="w-b" data-p="paint">لون السيارات</button><button type="button" class="w-b" data-p="sky">الوقت والجو</button><button type="button" class="w-b" data-p="home">ارجع لبيت الحديقة</button>${g.story.next() && !g.story.next().manual ? '<button type="button" class="w-b" data-p="story">كمّل الحچاية</button>' : ''}` : `${g.duo?.link.bound() && !dream ? `<button type="button" class="w-b" data-p="duo">رسايل ${g.names(g.duo.link.role === 'anji' ? 'ryan' : 'anji')}</button>` : ''}${g.duo?.leads?.() ? '' : `<button type="button" class="w-b" data-p="again">${act2 ? (String(g.running).startsWith('trail') ? 'اطلع من المهمة (تبقى محفوظة)' : 'وگّف النشاط') : 'عيد المشهد من البداية'}</button>`}${act2 ? '' : '<button type="button" class="w-b" data-p="free">اطلع من المشهد وتجوّل</button>'}${(act2 && String(g.running).startsWith('trail')) || (name && !again && !g.duo?.leads?.()) ? '<button type="button" class="w-b" data-p="cancel">ألغي المهمة</button>' : ''}`}
        ${free && g.present?.there ? '<button type="button" class="w-b is-gift" data-p="gift">الهدية</button>' : ''}<button type="button" class="w-b" data-p="journal">الدفتر</button><button type="button" class="w-b" data-p="map">الخريطة</button><button type="button" class="w-b" data-p="real">خريطة القوش الحقيقية (GPS)</button><button type="button" class="w-b" data-p="settings">الإعدادات</button><button type="button" class="w-b" data-p="save">احفظ</button><button type="button" class="w-b" data-p="menu">القائمة الرئيسية</button></nav>
        <div class="w-keys">${hud.el.classList.contains('is-touch') ? (g.who === 'anji' ? 'العصا للمشي والستيرن. اضغطي «ركض» مطوّل تركضين، وارفعي إصبعچ توگفين. اسحبي الشاشة تباوعين. قرّبي وبعّدي بإصبعين.' : 'العصا للمشي والستيرن. اضغط «ركض» مطوّل تركض، وارفع إصبعك توگف. اسحب الشاشة تباوع. قرّب وبعّد بإصبعين.') : `WASD حركة · Shift ركض (ضغطتين: أسرع) · E تفاعل · الماوس تباوع · ${Object.entries(DOES).map(([a, t]) => `${keyName(settings.get().keys[a] ?? ACTIONS[a])} ${t}`).join(' · ')} · V كاميرا · بالسيارة: H أضوية، Space هاندبريك · Q نداء الكلاب · B تلفون · M خريطة · J دفتر · P صورة · T مساعدة · R رجّع الكاميرا`}${g.duo && !hud.el.classList.contains('is-touch') ? ' · N إحنا · G ثلج' : ''}</div></div>`, { title: 'وقفة' }); said(s.el);
      s.el.addEventListener('click', async (e) => {
        const p = e.target.closest('[data-p]')?.dataset.p;
        if (!p) return;
        sound.play('click');
        if (p === 'journal') return M.journal(); if (p === 'map') return M.map(); if (p === 'settings') return M.settings();
        if (p === 'save') return void g.save({ loud: true });
        if (p === 'paint') return M.paint(); if (p === 'sky') return M.sky();
        if (p === 'cancel' || p === 'cancel2' || p === 'drop') { const run = String(g.running ?? ''), id = task?.id; if (!(await ask(GIVE[p], 'ألغيها', 'لا، أكمّل'))) return; s.close(); if (g.dead) return; if (p === 'cancel2') return void g.duo.coop.cancel(); if (p === 'drop') return void (g.quests.drop(id) && gone()); if (String(g.running ?? '') !== run) return; if (run.startsWith('trail:')) { g.stopStory(); g.trail.cancel(run.slice(6)); return gone(); } await g.story.cancel(); return g.dead ? undefined : gone(); }
        s.close();
        if (p === 'leave2') return g.duo.coop.leave(); if (p === 'aside') return g.quests.leave(task.id); if (p === 'car') return void g.safe(g.summon.call());
        if (p === 'gift') return g.present.look();
        if (p === 'duo') g.duo.open(); if (p === 'alone') g.duo.leave(); if (p === 'real') g.realMap();
        if (p === 'garage') { if (g.garage.open) g.garage.exit(); else if (!g.indoors && g.dist(g.who, 'garden') < 45) g.garage.enter(); else if (!g.indoors) { g.way = { name: 'الكراج يم بيت الحديقة', at: g.spot('garden', 13, 8) }; g.freeGoal(); hud.toast('الكراج يم بيت الحديقة. صارت علامة.', '', 2600); } else hud.toast('اطلعوا من البيت أول.', 'hint', 2000); }
        if (p === 'wake') g.dreams.wake(); if (p === 'phone') g.phone.open(); if (p === 'ring') g.phone.call(); if (p === 'rest') g.rest('home');
        if (p === 'with') g.toggleTogether(); if (p === 'photo') g.photo(true);
        if (p === 'home') { g.w.at = {}; g.w.cars = {}; for (const id of FLEET) if (g.cars[id]) g.park(id, 'garden', { shift: 9 }); if (g.indoors) g.setSpace(null); g.leaveFree(); await g.free({ from: 'menu' }); }
        if (p === 'story') g.story.from(g.story.next().id);
        if (p === 'again') { if (act2) { const r = g.running; void r; g.stopStory(); if (!g.freeOn) await 0; } else { const id = g.running; if (id) g.story.again(id); } }
        if (p === 'free') await g.story.leave();
        if (p === 'menu') { g.save(); M.open(); }
      });
    },
    settings() {
      const v = settings.get(), R = (k, t, a, b, st = 0.05) => `<label><span>${t}</span><input type="range" min="${a}" max="${b}" step="${st}" value="${v[k]}" data-k="${k}"></label>`, C = (k, t) => `<label><span>${t}</span><input type="checkbox" ${v[k] ? 'checked' : ''} data-k="${k}"></label>`, S = (k, t, o) => `<label><span>${t}</span><select data-k="${k}">${o.map(([x, n]) => `<option value="${x}" ${v[k] === x ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
      const keyMap = () => { const own = settings.get().keys; return `<div class="w-keymap"><h3 class="w-h">أزرار الكيبورد</h3>${Object.entries(DOES).map(([a, t]) => `<label><span>${t}</span><button type="button" class="w-b" data-key="${a}">${esc(keyName(own[a] ?? ACTIONS[a]))}</button></label>`).join('')}<button type="button" class="w-b" data-keys0 ${Object.keys(own).length ? '' : 'disabled'}>${g.her(['رجّعها', 'رجّعيها'])} مثل ما چانت</button></div>`; };
      const s = openSheet(g, `<div class="w-page"><div class="w-head"><h2>الإعدادات</h2><button type="button" class="w-b is-main" data-x>تمام</button></div><div class="w-set">
        <h3 class="w-h">الصوت</h3>${C('sound', 'الصوت')}${R('master', 'المستوى العام', 0, 1)}${R('music', 'الموسيقى', 0, 1)}${R('fx', 'المؤثرات والماطور', 0, 1)}${R('ambient', 'أصوات القرية', 0, 1)}
        <h3 class="w-h">الصورة</h3>${S('quality', 'الجودة (تتغير من المرة الجاية)', [['auto', 'تلقائي'], ['low', 'خفيفة'], ['balanced', 'متوازنة'], ['high', 'عالية']])}${S('motion', 'حركة الكاميرا', [['system', 'مثل الجهاز'], ['full', 'كاملة'], ['reduce', 'أقل حركة']])}
        <h3 class="w-h">التحكم</h3>${R('look', 'حساسية الكاميرا', 0.4, 2.2)}${R('camera', 'سرعة لحاق الكاميرا', 0.5, 2)}${R('steer', 'حساسية الستيرن', 0.5, 1.6)}${C('vibration', 'رجّة التلفون')}${C('invert', 'اقلب فوگ وتحت')}${S('assist', 'الصعوبة', [['easy', 'هادئة: بلا وقت'], ['normal', 'عادية'], ['hard', 'صعبة']])}${C('needs', 'الجوع والنعاس')}
        <h3 class="w-h">القراءة</h3>${R('text', 'حجم الخط', 0.85, 1.5)}${C('subtitles', 'كلام الطريق مكتوب')}${C('map', 'الخريطة الصغيرة')}
        ${hud.el.classList.contains('is-touch') ? '' : keyMap()}
      </div><div class="w-perms"></div></div>`, { title: 'الإعدادات', onClose: () => off() }), off = g.first.settings(s.el.querySelector('.w-perms'));
      s.el.addEventListener('input', (e) => { const t = e.target, k = t.dataset.k; if (k) settings.set({ [k]: t.type === 'checkbox' ? t.checked : t.type === 'range' ? Number(t.value) : t.value }); });
      s.el.addEventListener('click', (e) => {
        if (e.target.closest('[data-x]')) return s.close();
        if (e.target.closest('[data-keys0]')) { settings.set({ keys: {} }); return fresh(); }
        const b = e.target.closest('[data-key]'); if (!b) return; s.el.querySelectorAll('[data-key]').forEach((x) => x.classList.remove('is-on')); b.classList.add('is-on'); b.textContent = g.her(['اضغط الزر…', 'اضغطي الزر…']); waiting = b.dataset.key; b.focus(); // Safari does not give a pressed button the keyboard
      });
      let waiting = ''; const fresh = () => { waiting = ''; const box = s.el.querySelector('.w-keymap'); if (box) box.outerHTML = keyMap(); };
      // the next key is the new one; Escape leaves it as it was
      s.el.addEventListener('keydown', (e) => {
        if (!waiting) return; e.preventDefault(); e.stopPropagation(); const a = waiting; if (e.code === 'Escape') { fresh(); return s.el.querySelector(`[data-key="${a}"]`)?.focus(); }
        const own = { ...settings.get().keys }, no = keyTaken(a, e.code, own); if (no) { hud.toast(no === 'other' ? 'هالزر ماخذته حركة ثانية.' : 'هالزر محجوز للعبة.', 'hint', 2200); return; }
        own[a] = e.code; settings.set({ keys: own }); fresh(); s.el.querySelector(`[data-key="${a}"]`)?.focus();
      }, true);
    },
    paint() {
      const w = g.w, body = () => `<div class="w-page"><div class="w-head"><h2>لون السيارات</h2><button type="button" class="w-b is-main" data-x>تمام</button></div>${[g.out, 'hers'].map((c) => `<h3 class="w-h">${esc(CARS[c].name)}</h3><div class="w-row">${INFO[c].paint.map(([hex, n]) => `<button type="button" class="w-b ${w.colour[c] === hex ? 'is-on' : ''}" data-c="${c}" data-h="${hex}"><i class="w-dot" style="background:${hex}"></i>${n}</button>`).join('')}</div>`).join('')}</div>`;
      const s = openSheet(g, body(), { title: 'لون السيارات' });
      s.el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) return s.close(); const b = e.target.closest('[data-c]'); if (!b) return; w.colour[b.dataset.c] = b.dataset.h; g.cars[b.dataset.c].m.setColour(b.dataset.h); s.el.innerHTML = body(); g.save(); s.el.querySelector(`[data-h="${b.dataset.h}"]`)?.focus(); });
    },
    sky() {
      const st = g.sky.state;
      const s = openSheet(g, `<div class="w-page"><div class="w-head"><h2>الوقت والجو</h2><button type="button" class="w-b is-main" data-x>تمام</button></div><h3 class="w-h">الساعة</h3><div class="w-row">${[[6.2, 'شروگ'], [10, 'صبح'], [14, 'ظهر'], [17.2, 'غروب'], [21, 'ليل']].map(([t, n]) => `<button type="button" class="w-b" data-t="${t}">${n}</button>`).join('')}</div><h3 class="w-h">الجو</h3><div class="w-row">${[['clear', 'صافي'], ['cloudy', 'غيم'], ['rain', 'مطر'], ['snow', 'ثلج خفيف'], ['heavy', 'عاصفة'], ['after', 'بعد الثلج']].map(([k, n]) => `<button type="button" class="w-b ${st.name === k ? 'is-on' : ''}" data-w="${k}">${n}</button>`).join('')}</div><div class="w-set"><label><span>خلّي الوقت واگف</span><input type="checkbox" ${g.clockHeld ? 'checked' : ''} data-hold></label></div></div>`, { title: 'الوقت والجو' });
      s.el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) return s.close(); const t = e.target.closest('[data-t]'), w = e.target.closest('[data-w]'); if (t) { const at = Number(t.dataset.t); if (at < g.sky.state.hour) g.w.day++; g.sky.setHour(at); } if (w) { g.sky.setWeather(w.dataset.w, { now: true }); s.el.querySelectorAll('[data-w]').forEach((b) => b.classList.toggle('is-on', b === w)); } if (e.target.matches('[data-hold]')) g.clockHeld = e.target.checked; });
    },
    journal(tab = 'missions') {
      const w = g.w, playing = Boolean(g.running), open = (id) => w.done.includes(id);
      const it = (t, p, o = {}) => `<${o.v ? 'button type="button"' : 'div'} class="w-it ${o.off ? 'is-off' : ''}" ${o.v ? `data-j="${o.v}"` : ''}><h3>${esc(t)}</h3><p>${esc(p)}</p>${o.n ? `<small>${esc(o.n)}</small>` : ''}</${o.v ? 'button' : 'div'}>`;
      const PAGES = {
        missions: () => missionPage(g), log: () => logPage(g), quests: () => questPage(g), trail: () => g.trail?.page() ?? '', me: () => mePage(g),
        story: () => `<div class="w-grid">${g.story.chapters.map((c) => { const l = g.story.SCENES.filter((s) => s.chapter === c.id), n = l.filter((s) => open(s.id)).length; return it(n ? c.title : '…', n ? c.note : 'بعدها ما صارت.', { off: !n, n: n ? `${num(n)} من ${num(l.length)}` : '' }); }).join('')}</div>${w.done.length && !playing ? `<h3 class="w-h">عيش المشهد مرة ثانية</h3><div class="w-row">${g.story.SCENES.filter((s) => open(s.id)).map((s) => `<button type="button" class="w-b" data-j="replay:${s.id}">${esc(s.title)}</button>`).join('')}</div>` : ''}<h3 class="w-h">ذكريات</h3>${memories()}`,
        clues: () => (w.clues.length ? `<div class="w-grid">${w.clues.filter((c) => CLUES[c]).map((c, i) => it(`دليل ${num(i + 1)}`, CLUES[c])).join('')}</div>` : '<p class="w-empty">الأدلة تنكتب هنا لمن تلگيها.</p>'),
        season: () => `<div class="w-grid">${SEASON.map((s) => it(s.title, s.ok(w) ? 'خلصت' : 'بعدها', { off: !s.ok(w) })).join('')}</div><h3 class="w-h">ضيف ليلة العيد</h3><div class="w-grid">${HUNT.map((x, i) => (i <= (w.hunt.step || 0) ? it(`لغز ${num(i + 1)}`, i < (w.hunt.step || 0) ? 'انحل' : x.goal, { n: i < (w.hunt.step || 0) ? '' : 'اضغط لتلميح', v: i < (w.hunt.step || 0) ? '' : 'hunt' }) : '')).join('')}</div><h3 class="w-h">زينة ضايعة</h3><p>${num(w.items.filter((k) => k.startsWith('orn')).length)} من ${num(ORNAMENTS.length)}. متفرقة يم الأماكن المعروفة بالقرى الثلاث.</p>${Object.keys(w.gifts).length ? `<h3 class="w-h">الهدايا</h3><div class="w-grid">${Object.keys(GIFTS).filter((k) => w.gifts[k]).map((k) => it(g.names(k), GIFTS[k][String(w.gifts[k]).split('|')[0]] ?? '')).join('')}</div>` : ''}`,
        do: () => `<h3 class="w-h">حچايات الطريق</h3><div class="w-grid">${TRIPS.filter((t) => t.with || t.who === g.who).map((t) => it(t.title, t.text, { v: g.freeOn && !g.indoors ? `trip:${t.id}` : '', n: w.trips[t.id] ? `صارت ${num(w.trips[t.id])} مرة` : '' })).join('')}</div><h3 class="w-h">سواقة</h3><div class="w-grid">${TRIALS.map((t) => it(t.title, t.text, { v: g.freeOn && !g.indoors ? `trial:${t.id}` : '', n: w.best[`medal-${t.id}`] ? MEDAL[w.best[`medal-${t.id}`]] : '' })).join('')}${it('قهوة بلا ما تنچب', 'توصيلة من السوگ لبيت الحديقة.', { v: g.freeOn && !g.indoors ? 'trial:coffee' : '', n: w.best.coffee ? `${num(w.best.coffee)}٪` : '' })}${g.drift ? it(g.drift.place().name, 'حلبة درفت ورا القرية، ويمها أكشاك. وحدك، أو تحدّي على جهازين.', { v: g.freeOn && !g.indoors ? 'drift:go' : '', n: w.drift?.best.solo ? `أحسن جولة: ${num(w.drift.best.solo)}` : '' }) : ''}</div>${g.duo ? `<h3 class="w-h">سوة، بجهازين</h3><div class="w-grid">${it('المنارة، والورشة، والمهرجان', 'اثنعش مهمة ما يكملها واحد وحده. كل واحد يشوف نصها.', { v: g.freeOn ? 'coop:open' : '', n: w.coop ? `${num(Object.keys(w.coop.done).length)} من ${num(12)}` : '' })}</div>` : ''}<h3 class="w-h">الكلاب</h3><div class="w-grid">${it('الكرة', 'سلة الكرات بنص الحديقة.', { n: w.best.fetch ? `أحسن جولة: ${num(w.best.fetch)} لگفة` : '' })}${['snooki', 'husky'].map((d) => it(`تدريب ${g.names(d)}`, 'يم العريشة.', { n: w.best[`train-${d}`] ? `${num(w.best[`train-${d}`])} حركات بالترتيب` : '' })).join('')}</div><h3 class="w-h">المطبخ</h3><div class="w-grid">${RECIPES.map((r) => it(r.name, r.line, { n: w.meals[r.id] ? '★'.repeat(w.meals[r.id]) : '' })).join('')}</div>${g.freeOn ? '' : '<p class="w-empty">النشاطات تبدي من التجوّل بالقرية.</p>'}`,
        photos: () => { const l = g.album(); return `<div class="w-grid">${l.map((s, i) => `<figure class="w-photo"><img src="${esc(s.src)}" alt="${esc(s.t)}"><p>${esc(s.t)} <button type="button" class="w-del" data-j="shot:${i}" aria-label="احذف صورة ${esc(s.t)}">${ICONS.close}</button></p></figure>`).join('') || '<p class="w-empty">الألبوم فارغ. زر P أو «كاميرا» من القائمة.</p>'}</div><h3 class="w-h">لقطات تنتظر (${num(w.shots.length)} من ${num(SUBJECTS.length)})</h3><div class="w-row">${SUBJECTS.map((s) => `<span class="w-chip ${w.shots.includes(s.id) ? 'is-on' : ''}">${esc(s.title)}</span>`).join('')}</div><p>الألبوم يشيل آخر ${num(MAX_SHOTS)} صورة، وعلى هذا الجهاز بس.</p>`; },
        places: () => `<div class="w-grid">${Object.values(SITES).map((s) => (w.places.includes(s.id) ? it(s.name, REGION_NAMES[s.town], { v: g.freeOn ? `way:${s.id}` : '', n: g.freeOn ? 'حطه علامة' : '' }) : it('؟', REGION_NAMES[s.town], { off: true }))).join('')}</div><h3 class="w-h">حچي الأماكن</h3><div class="w-grid">${TALKS.map((t) => (w.seen.includes(t.id) ? it(t.title, t.lines.map((l) => `${g.names(l.s)}: ${l.t}`).join(' ')) : '')).join('') || '<p class="w-empty">اگعدوا على دچة سوة، وشوفوا شنو يصير.</p>'}</div>`,
        notes: () => `<div class="w-set"><textarea class="w-in" maxlength="400" aria-label="ملاحظة جديدة" placeholder="اكتب شي تريد تتذكره"></textarea><div><button type="button" class="w-b is-main" data-j="note">اكتبها</button></div></div><div class="w-grid" style="margin-top:14px">${w.notes.map((n, i) => `<div class="w-it"><p>${esc(n)}</p><button type="button" class="w-del" data-j="unnote:${i}" aria-label="احذف الملاحظة">${ICONS.close}</button></div>`).join('')}</div>`,
      };
      const memories = () => `<div class="w-grid">${Object.entries(MEMORIES).filter(([k, m]) => !m.of || w.memories.includes(k) || (m.of === (g.self ?? g.who) && !w.done.includes(m.from))).map(([k, m]) => (w.memories.includes(k) ? it(m.title, m.text, { v: m.replay && !playing ? `memory:${k}` : '', n: m.replay && !playing ? 'عيشها مرة ثانية' : '' }) : it('…', 'بعدها ما صارت.', { off: true }))).join('')}</div>${w.seen.some((x) => x.startsWith('find-')) ? `<h3 class="w-h">لگيات الكلاب</h3><div class="w-grid">${FINDS.filter((f) => w.seen.includes(`find-${f.id}`)).map((f) => it(f.name, f.t)).join('')}</div>` : ''}`;
      const s = openSheet(g, `<div class="w-page"><div class="w-head"><h2>دفتر الشتا</h2><button type="button" class="w-b" data-x>سد الدفتر</button></div><div class="w-tabs" role="tablist">${TABS.map(([k, t]) => `<button type="button" role="tab" class="w-tab" data-tab="${k}">${t}</button>`).join('')}</div><div class="w-body" role="tabpanel"></div></div>`, { title: 'دفتر الشتا' });
      const show = (k) => { tab = k; s.el.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === k)); s.el.querySelector('.w-body').innerHTML = PAGES[k](); };
      show(tab);
      s.el.addEventListener('click', async (e) => {
        if (e.target.closest('[data-x]')) return s.close();
        const t = e.target.closest('[data-tab]'); if (t) return show(t.dataset.tab);
        const j = e.target.closest('[data-j]')?.dataset.j; if (!j) return;
        const [k, v] = j.split(':');
        if (k === 'note') { const a = s.el.querySelector('textarea'), x = a.value.trim(); if (x) { w.notes.unshift(x.slice(0, 400)); g.saveNow(); show('notes'); } return; }
        if (k === 'unnote') { w.notes.splice(Number(v), 1); g.saveNow(); return show('notes'); }
        if (k === 'shot') { if (await ask('تحذف هالصورة؟', 'احذفها')) (g.dropShot(Number(v)), show('photos')); return; }
        if (k === 'hunt') { const x = g.hunt.step, n = (w.hunt.hint || 0) % x.hints.length; w.hunt.hint = n + 1; hud.toast(x.hints[n], 'hint', 6500); return; }
        if (k === 'wear') { const u = UNLOCKS.find((x) => x.id === v); if (u) { g.grow.wear(u.slot, g.grow.own.wear[u.slot] === v ? null : v); sound.play('click'); show('me'); s.el.querySelector(`[data-j="wear:${v}"]`)?.focus(); } return; }
        if (k === 'unquest') { g.quests.leave(v); sound.play('click'); return show('quests'); }
        if (k === 'mail') { const m = g.mail.has(v); if (m) { g.mail.show(m); g.mail.open(v); show('log'); } return; }
        if (k === 'drop') { const [kind, id] = v.split('/'); if (!(await ask(GIVE[kind === 'coop' ? 'cancel2' : 'drop'], 'ألغيها', 'لا'))) return; if (kind === 'quest') g.quests.drop(id); else if (kind === 'coop') g.duo.coop.drop(id); gone(); if (s.el.isConnected) show('missions'); return; }
        if (k === 'back') return closeAll();
        if (k === 'go') { const [kind, id] = v.split('/'); if (kind === 'coop') { closeAll(); return void g.duo.coop.ask(id); } if (kind === 'quest') { if (!g.freeOn) return; closeAll(); return void g.quests.take(id); } closeAll(); if (kind === 'story' && g.duo?.on) return void g.duo.open('chapters'); /* there a chapter begins for both or not at all */ M.close(); g.w.free ||= kind === 'trail'; return void g.safe(Promise.resolve(kind === 'trail' ? g.trail.play(id, { fresh: g.trail.has(id) }) : g.story.from(id))); }
        if (k === 'sign') return g.trail.sign(v); if (k === 'readsign') { await g.trail.read(); if (s.el.isConnected) show('trail'); return; }
        closeAll();
        if (k === 'trail') { M.close(); return void g.safe(g.trail.play(v, { fresh: g.trail.has(v) })); }
        if (k === 'real') return void g.quests.real(v); if (k === 'quest') return void g.quests.take(v); if (k === 'emote') return void g.pranks.emote(v);
        if (k === 'replay' || k === 'memory') { M.close(); return k === 'replay' ? g.story.replay(v) : g.story.memory(v); }
        if (k === 'drift') return void g.drift.run(g.drift.go()); if (k === 'coop') return g.duo.open('coop');
        if (k === 'trip') g.safe(g.playTrip(v)); if (k === 'trial') g.safe(g.playTrial(v));
        if (k === 'way') { g.way = { name: SITES[v].name, at: SITES[v].gate }; g.freeGoal(); }
      });
    },
    map() {
      const st = { x: 0, z: 0, k: 0.16 }, [px, pz] = g.indoors ? [SITES.garden.x, SITES.garden.z] : g.pos(g.who); st.x = px; st.z = pz;
      const s = openSheet(g, `<div class="w-page"><div class="w-head"><h2>الخريطة</h2><div class="w-row"><button type="button" class="w-b" data-z="1.5" aria-label="قرّب">+</button><button type="button" class="w-b" data-z="0.66" aria-label="بعّد">−</button><button type="button" class="w-b" data-x>رجوع</button></div></div><canvas class="w-big" tabindex="0" aria-label="خريطة القرى الثلاث"></canvas><p>${g.freeOn ? 'اضغط على مكان تعرفه حتى يصير علامة. ' : ''}طرق القرية © مساهمو OpenStreetMap، والمسافة بين القرى مقصّرة.</p><div class="w-row">${g.way ? '<button type="button" class="w-b" data-clear>شيل العلامة</button>' : ''}</div></div>`, { title: 'الخريطة' });
      const c = s.el.querySelector('canvas'), ctx = c.getContext('2d'), dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      const draw = () => {
        const r = c.getBoundingClientRect(); c.width = r.width * dpr; c.height = r.height * dpr;
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#131a30'; ctx.fillRect(0, 0, r.width, r.height);
        ctx.save(); ctx.translate(r.width / 2, r.height / 2); ctx.scale(st.k, st.k); ctx.translate(-st.x, -st.z); ctx.lineCap = ctx.lineJoin = 'round';
        for (const [k, col, w2] of [[0, '#4a5678', 1.1], [1, '#7b89ab', 1.6], [2, '#d8c8a6', 2.4], [3, '#f3d9a4', 3.2]]) { ctx.strokeStyle = col; ctx.lineWidth = w2 / st.k; ctx.beginPath(); for (const q of roads) if (q.k === k) q.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
        ctx.restore();
        const P = (x, z) => [(x - st.x) * st.k + r.width / 2, (z - st.z) * st.k + r.height / 2];
        ctx.textAlign = 'center'; ctx.font = '500 14px "Baloo Bhaijaan 2", Tahoma, sans-serif'; ctx.direction = 'rtl';
        const taken = [];
        for (const q of Object.values(SITES)) { const [x, y] = P(q.x, q.z), kn = g.w.places.includes(q.id); ctx.fillStyle = kn ? '#ffb454' : '#5d6a8d'; ctx.beginPath(); ctx.arc(x, y, kn ? 6 : 4, 0, 7); ctx.fill(); if (kn && !taken.some(([a, b]) => Math.abs(a - x) < 78 && Math.abs(b - y) < 18)) { taken.push([x, y]); ctx.fillStyle = '#f6f1e7'; ctx.strokeStyle = '#131a30'; ctx.lineWidth = 4; ctx.strokeText(q.name, x, y - 11); ctx.fillText(q.name, x, y - 11); } }
        for (const id of VEHICLES) { if (!g.cars[id]?.root.visible) continue; const d = g.cars[id].d, [x, y] = P(d.x, d.z); ctx.fillStyle = g.w.colour[id]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect?.(x - 5, y - 8, 10, 16, 3); ctx.fill(); ctx.stroke(); }
        if (g.way) { const [x, y] = P(...g.way.at); ctx.strokeStyle = '#ffb454'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.stroke(); }
        const [mx, my] = P(px, pz); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#131a30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx, my, 7, 0, 7); ctx.stroke(); ctx.fill();
      };
      draw();
      let drag = null, moved = 0;
      const zoom = (f) => { st.k = Math.max(0.06, Math.min(1.4, st.k * f)); draw(); };
      c.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; moved = 0; c.setPointerCapture?.(e.pointerId); });
      c.addEventListener('pointermove', (e) => { if (!drag) return; st.x -= (e.clientX - drag[0]) / st.k; st.z -= (e.clientY - drag[1]) / st.k; moved += Math.abs(e.clientX - drag[0]) + Math.abs(e.clientY - drag[1]); drag = [e.clientX, e.clientY]; draw(); });
      c.addEventListener('pointerup', (e) => { drag = null; if (moved > 8 || !g.freeOn) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / st.k + st.x, z = (e.clientY - r.top - r.height / 2) / st.k + st.z; const q = Object.values(SITES).filter((o) => g.w.places.includes(o.id)).map((o) => [Math.hypot(o.x - x, o.z - z) * st.k, o]).sort((a, b) => a[0] - b[0])[0]; if (q && q[0] < 26) { g.way = { name: q[1].name, at: q[1].gate }; g.freeGoal(); sound.play('pick'); hud.toast(`العلامة: ${q[1].name}`, 'good', 1600); draw(); } });
      c.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 0.85 : 1.18); }, { passive: false });
      c.addEventListener('keydown', (e) => { const m = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key]; if (m) { e.preventDefault(); st.x += m[0] / st.k; st.z += m[1] / st.k; draw(); } });
      s.el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) s.close(); const z = e.target.closest('[data-z]'); if (z) zoom(Number(z.dataset.z)); if (e.target.closest('[data-clear]')) { g.way = null; g.freeGoal(); s.close(); } });
    },
  });
  const GIVE = { cancel: 'تلغي هالمهمة؟ ترجع لأولها. اللي خلصته گبلها يبقى مثل ما هو.', cancel2: 'تلغي المهمة؟ توگف عند الاثنين، ونصها ينشال من هذا الجهاز. اللي محفوظ عند الطرف الثاني يبقى عنده.', drop: 'تلغي هالمهمة؟ خطواتها ترجع للأول، وتگدر تاخذها بأي وگت.' };
  const gone = () => hud.toast(g.her('انلغت. تلگاها بالدفتر من تريدها.'), '', 3200);
  const closeAll = M.closeAll = () => { for (let i = 0; i < 6 && hud.sheets.lastElementChild; i++) hud.sheets.lastElementChild.querySelector('[data-x], [data-p="go"]')?.click(); };
  async function act(m) {
    if (m === 'exit') return g.exit(); if (m === 'duo') return g.duo.open(); if (m === 'gift') return g.present.look();
    if (m === 'journal' || m === 'memories') { await g.first.ask(); return g.self && !g.dead ? M.journal('story') : undefined; } /* the book is one person's: theirs, not whoever's */ if (m === 'settings') return M.settings();
    // every way into the village and the story: who plays here, and what this device may do, once and before it
    if (g.first.needed()) { await g.first.show(); if (g.dead || !menuEl || !g.self) return; }
    if (m === 'new') { if (g.progress.started && (g.w.done.length || g.w.free) && !(await ask('تبدي من جديد؟ التقدّم الحالي ينحفظ نسخة منه.', 'ابدي من جديد'))) return; const c = g.w.colour, own = ['trail', 'coop', 'drift'].map((k) => [k, g.w[k]]), mail = Object.fromEntries(Object.entries(g.w.mail ?? {}).map(([k, l]) => [k, l.filter((m) => m.id !== NYE.id)])); /* its letters go with them; the last night is still to come */ g.progress.restart(); g.w.mail = { ...g.w.mail, ...mail }; g.w.colour = c; for (const [k, v] of own) if (v) g.w[k] = v; g.progress.save(); /* books of their own: beginning the winter again closes none of them, not even if the page is shut this moment */ M.close(); return g.story.from('dawn'); }
    if (m === 'trail') { if (g.trail.known() || g.w.done.includes('calm') || await ask('هاي الحچاية تصير بعد قصة الشتا. تنلعب هسه هم، بس بيها كلام عن شي بعده ما صار.', 'ابديها هسه')) { const n = g.trail.next(); if (!n) return M.journal('trail'); M.close(); g.w.free = true; return void g.safe(g.trail.play(n.id)); } return undefined; }
    M.close();
    if (m === 'explore') return g.free({ from: 'menu' }); if (m === 'drift') { await g.free({ from: 'menu' }); return g.dead || g.inMenu ? undefined : void g.drift.run(g.drift.go()); }
    const n = due(); // what the button named is what it opens, also after a walk through the village
    if (n) g.story.from(n.id); else g.free({ from: 'menu' });
  }
  g.saveNow = () => { if (g.saveOver) return g.saveOver(); /* a chapter is lived again: only what was read or written meanwhile is kept */ if (g.inMenu) return g.progress.save(); const k = g.keepsake; g.keepsake = true; const r = g.save(); g.keepsake = k; return r; };
  controls.on('pause', () => M.pause());
  controls.on('map', () => { if (!menuEl && !g.busy && !hud.sheets.childElementCount) M.map(); });
  controls.on('journal', () => { if (!menuEl && !g.busy && !hud.sheets.childElementCount) M.journal(); });
  g.opened = async () => { M.open(); };
  void local;
}
