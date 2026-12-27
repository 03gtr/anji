/** The real map. A page of its own, a paper colour of its own, so it is never taken for the village of the game. */
import { esc, h } from '../../ui/dom.js';
import { openSheet } from './papers.js';
import { num } from './hud.js';
import { allowed, apart, createGps, heading, metres, realRoads, sharp, spots } from '../duo/gps.js';

const far = (m) => (m >= 950 ? `${num(Math.round(m / 100) / 10)} كم` : `${num(Math.round(m / 10) * 10)} م`);
const WAY = { 3: ['#e0a24a', 5], 2: ['#e9c98e', 3.6], 1: ['#ffffff', 2.4], 0: ['#ffffff', 1.4], '-1': ['#c8c2b2', 1] };
const HELP = 'من قفل العنوان أو إعدادات المتصفح: اسمح بـ«الموقع» لهذا الموقع. بالآيفون: الإعدادات ← الخصوصية ← خدمات الموقع ← Safari. وبعدين ارجع هنا ودوس «جرّب مرة ثانية».';

export function addGps(g) {
  let sheet = null;
  const L = () => g.duo?.link ?? null;
  g.realMap = () => {
    if (sheet) return;
    const st = { x: 0, y: 0, k: 0.12, goal: null, follow: true, theirs: null, sentAt: 0 }, all = spots(), lines = realRoads();
    const mid = all.find((s) => s.id === 'alqosh').at; [st.x, st.y] = mid;
    const s = (sheet = openSheet(g, h('<div class="w-page w-real"><div class="w-head"><h2>خريطة القوش الحقيقية</h2><button type="button" class="w-b" data-x>سد الخريطة</button></div><div class="w-realbody"></div></div>'), { title: 'خريطة القوش الحقيقية', onClose: () => { gps.stop(true); off.forEach((f) => f()); L()?.whereOff(); sheet = null; } }));
    const body = s.el.querySelector('.w-realbody'), gps = createGps({ onChange: () => { if (sheet !== s) return; if (gps.state === 'on') { if (g.settings.get().geo !== 'on') g.settings.set({ geo: 'on' }); found(); } if (gps.state === 'denied' && g.settings.get().geo) g.settings.set({ geo: '' }); paint(); } }), off = [g.onHalt(() => s.close())];
    let view = 'ask', note = '';
    // the consent, in full, before the browser is asked for anything
    const pages = {
      ask: () => `<div class="w-ask" dir="rtl"><p>حتى نفتح خريطة استكشاف القوش ونحدد موقعك الحقيقي بدقة، تحتاج اللعبة إلى إذن الموقع GPS.</p><p>سيظهر موقعك الحالي على الخريطة حتى تتمكن من استخدام نمط الاستكشاف المرتبط بالموقع.</p>${g.duo ? '<p>لن تتم مشاركة موقعك مع اللاعب الآخر إلا إذا وافقت على ذلك بشكل مستقل.</p>' : '<p>موقعك يبقى على هذا الجهاز، وما يندز لأي مكان.</p>'}
        <details><summary>English</summary><p dir="ltr">To open the GPS-based Alqosh exploration map and identify your current real-world position, Secret Garden needs permission to access your device location. Your position will appear on the map. ${g.duo ? 'Your real-world location will not be shared with the other player unless you separately approve location sharing.' : 'It stays on this device and is sent nowhere.'}</p></details>
        <div class="w-row"><button type="button" class="w-b is-main" data-g="allow" data-first>السماح بالموقع والمتابعة</button><button type="button" class="w-b" data-g="later">مو هسه</button></div></div>`,
      map: () => `<div class="w-realmap"><canvas tabindex="0" aria-label="خريطة حقيقية لطرق القوش والشرفية وتلسقف"></canvas><div class="w-realzoom"><button type="button" class="w-b" data-g="in" aria-label="قرّب">+</button><button type="button" class="w-b" data-g="out" aria-label="بعّد">−</button><button type="button" class="w-b" data-g="me" aria-label="موقعي">◎</button></div></div>
        <p class="w-realstate" role="status" aria-live="polite"></p><div class="w-row w-realacts"></div><small class="w-realfoot">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">مساهمو OpenStreetMap</a> · أماكن عامة بس. موقعك يبقى على هذا الجهاز، وما ينحفظ.</small>`,
      share: () => `<div class="w-ask" dir="rtl"><p>هل تريد مشاركة موقعك الحقيقي مع اللاعب الآخر داخل Secret Garden؟</p><p>يمكن للطرف الآخر مشاهدة موقعك على الخريطة أثناء فترة المشاركة.</p><p>يمكنك إيقاف المشاركة في أي وقت.</p><p class="w-ph-q">يندز مشفّر، من جهاز لجهاز، والخريطة مفتوحة بس. وما ينحفظ بأي مكان.</p>
        <div class="w-row"><button type="button" class="w-b is-main" data-share="15" data-first>شارك ١٥ دقيقة</button><button type="button" class="w-b" data-share="60">شارك ساعة</button><button type="button" class="w-b" data-share="240">شارك ٤ ساعات</button><button type="button" class="w-b" data-g="back">لا تشارك</button></div></div>`,
    };
    const go = (v) => { view = v; body.innerHTML = pages[v](); if (v === 'map') hands(); paint(); (body.querySelector('[data-first]') ?? body.querySelector('canvas'))?.focus({ preventScroll: true }); };
    const mine = () => (gps.at ? metres(gps.at.lat, gps.at.lon) : null);
    function found() {
      const p = mine(); if (st.follow && p && near(p) < 20000) [st.x, st.y] = p; if (!st.zoomed && p) { st.zoomed = true; if (near(p) < 4000) st.k = Math.max(0.1, Math.min(0.9, 150 / Math.max(gps.at.acc ?? 60, 60))); }
      const l = L(); if (l && l.where[l.role] > l.now() && Date.now() - st.sentAt > 5000) { st.sentAt = Date.now(); l.sendWhere({ la: gps.at.lat, lo: gps.at.lon, ac: Math.round(gps.at.acc ?? 500) /* not known: never a point */, t: Math.round(l.now()) }); }
    }
    const near = (p) => Math.min(...all.map((q) => apart(p, q.at)));
    function words() {
      const p = mine(), a = gps.at;
      if (gps.state === 'asking') return Date.now() - gps.since > 6000 ? 'الـGPS دا يدور على موقعك. أول مرة ممكن ياخذ نص دقيقة، وبرّه أو يم الشباك أسرع.' : 'نسأل جهازك عن موقعه…';
      if (gps.state === 'denied' && gps.off) return `المتصفح مسموح له، بس خدمة الموقع مطفية بالجهاز نفسه. شغّلها من إعدادات الجهاز: بالويندوز الخصوصية ← الموقع، وبالتلفون الإعدادات ← الموقع. وبعدين «جرّب مرة ثانية». باقي اللعبة شغّالة.`;
      if (gps.state === 'denied') return `الموقع مرفوض من المتصفح، فالاستكشاف بالموقع ما يشتغل. باقي اللعبة كلها شغّالة وتقدمك محفوظ. ${HELP}`;
      if (gps.state === 'none') return 'هذا المتصفح ما يعطي الموقع. الخريطة تبقى تتصفحها بإيدك.';
      if (gps.state === 'late') return 'الجهاز تأخر بالجواب. جرّب بمكان مفتوح.';
      if (gps.state === 'missing') return 'الجهاز ما عرف موقعه هسه. شغّل خدمة الموقع وجرّب مرة ثانية.';
      if (gps.state !== 'on' || !p) return 'الموقع مطفي.';
      const q = all.filter((x) => !x.big || x.id === 'hormizd').sort((x, y) => apart(p, x.at) - apart(p, y.at))[0], d = apart(p, q.at), kind = sharp(a.acc), acc = a.acc === null ? 'الدقة غير معروفة' : kind === 'exact' ? `موقع دقيق. الدقة: ${far(Math.max(10, a.acc))}` : gps.better ? `هذا تقريبي لحد هسه (ضمن ${far(a.acc)}). ننتظر الـGPS يحدده بالضبط…` : kind === 'about' ? `موقع تقريبي. الدقة: ${far(a.acc)}` : `موقع تقريبي بس: ضمن ${far(a.acc)}. جهازك ما دا يعطي أدق: جرّب برّه، وبإعدادات الموقع شغّل «الموقع الدقيق»`;
      const to = st.goal && all.find((x) => x.id === st.goal), rough = kind === 'rough';
      if (near(p) > 20000) return `إنت برّه خريطة القوش: ${far(apart(p, mid))} عنها. ${acc}.`;
      return `${acc}. ${to ? (!rough && apart(p, to.at) < Math.max(35, a.acc ?? 0) ? `وصلت: ${to.name}.` : `${to.name}: ${far(apart(p, to.at))}، ${heading(p, to.at)}.`) : rough ? '' : d < 40 ? `إنت يم ${q.name}.` : `أقرب معلم: ${q.name}، ${far(d)} ${heading(p, q.at)}.`}`;
    }
    function acts() {
      const l = L(), can = l?.paired && l.state === 'on', on = can && l.where[l.role] > l.now(), left = (t) => num(Math.max(1, Math.ceil((t - l.now()) / 60000))), them = can && l.where[g.duo.link.role === 'ryan' ? 'anji' : 'ryan'] > l.now();
      return `${['denied', 'late', 'missing', 'idle', 'none'].includes(gps.state) ? '<button type="button" class="w-b is-main" data-g="again">جرّب مرة ثانية</button>' : ''}${can ? (on ? `<button type="button" class="w-b is-on" data-g="unshare">موقعك مشترك هسه (${left(l.where[l.role])} د). وگّفها</button>` : gps.state === 'on' ? '<button type="button" class="w-b" data-g="share">شارك موقعي</button>' : '') : ''}${them ? `<span class="w-ph-q">${esc(g.duo.name())} ${g.duo.he('يشارك', 'تشارك')} ${g.duo.he('موقعه', 'موقعها')}${st.theirs ? `، ${st.theirs.t ? `قبل ${num(Math.max(0, Math.round((l.now() - st.theirs.t) / 1000)))} ث` : ''}` : '، بانتظار أول إشارة'}</span>` : ''}
        <select class="w-realgo" aria-label="اختار معلم"><option value="">لوين؟</option>${all.map((q) => `<option value="${q.id}" ${st.goal === q.id ? 'selected' : ''}>${esc(q.name)}</option>`).join('')}</select>`;
    }
    let was = '';
    function paint() {
      if (view !== 'map') return;
      const t = body.querySelector('.w-realstate'), w = words(); if (t.textContent !== w) t.textContent = w;
      const a = acts(), box = body.querySelector('.w-realacts'); if (a !== was && !box.contains(document.activeElement?.matches?.('select') ? document.activeElement : null)) { was = a; const had = box.contains(document.activeElement); box.innerHTML = a; if (had) box.querySelector('button, select')?.focus({ preventScroll: true }); }
      const c = body.querySelector('canvas'), x = c.getContext('2d'), r = c.getBoundingClientRect(), dpr = Math.min(2, globalThis.devicePixelRatio || 1); if (!x) return;
      c.width = r.width * dpr; c.height = r.height * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#ece6d8'; x.fillRect(0, 0, r.width, r.height);
      const P = ([e, n]) => [(e - st.x) * st.k + r.width / 2, (n - st.y) * st.k + r.height / 2]; x.lineCap = x.lineJoin = 'round';
      const R = Math.max(r.width, r.height) / st.k;
      for (const pass of [0, 1]) for (const k of [-1, 0, 1, 2, 3]) { x.strokeStyle = pass ? WAY[k][0] : '#b9b09b'; x.lineWidth = WAY[k][1] * Math.max(0.55, Math.min(2.2, st.k * 3)) + (pass ? 0 : 1.6); x.beginPath(); for (const q of lines) if (q.k === k && q.p.some((p) => Math.abs(p[0] - st.x) < R && Math.abs(p[1] - st.y) < R)) q.p.forEach((p, i) => (i ? x.lineTo(...P(p)) : x.moveTo(...P(p)))); x.stroke(); }
      x.textAlign = 'center'; x.direction = 'rtl'; const taken = [];
      for (const q of all) { if (!q.big && st.k < 0.18) continue; const [px, py] = P(q.at); if (taken.some(([a2, b2]) => Math.abs(a2 - px) < 74 && Math.abs(b2 - py) < 20)) continue; taken.push([px, py]); x.font = `${q.big ? 600 : 500} ${q.big ? 16 : 13}px "Baloo Bhaijaan 2", Tahoma, sans-serif`; if (!q.big) { x.fillStyle = st.goal === q.id ? '#b3261e' : '#37608f'; x.beginPath(); x.arc(px, py, 5, 0, 7); x.fill(); } x.strokeStyle = '#ece6d8'; x.lineWidth = 4; x.strokeText(q.name, px, py - 10); x.fillStyle = '#2c2a24'; x.fillText(q.name, px, py - 10); }
      const dot = (p, acc, col, name) => { const [px, py] = P(p); if (acc) { x.fillStyle = `${col}2e`; x.beginPath(); x.arc(px, py, Math.max(8, acc * st.k), 0, 7); x.fill(); } if ((acc ?? 0) <= 500) { x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 8, 0, 7); x.stroke(); x.fill(); } if (name) { x.font = '600 13px "Baloo Bhaijaan 2", Tahoma, sans-serif'; x.strokeStyle = '#ece6d8'; x.lineWidth = 4; x.strokeText(name, px, py + 24); x.fillStyle = col; x.fillText(name, px, py + 24); } };
      const m = mine(), to = st.goal && all.find((q) => q.id === st.goal); if (m && to) { x.strokeStyle = '#b3261e'; x.setLineDash([6, 7]); x.lineWidth = 2; x.beginPath(); x.moveTo(...P(m)); x.lineTo(...P(to.at)); x.stroke(); x.setLineDash([]); }
      const l = L(); if (st.theirs && l && l.where[l.role === 'ryan' ? 'anji' : 'ryan'] > l.now()) dot(metres(st.theirs.la, st.theirs.lo), st.theirs.ac, '#a3377c', g.duo.name());
      if (m) dot(m, gps.at.acc, '#1d62d1', '');
    }
    function hands() {
      const c = body.querySelector('canvas'), at = new Map(); let gap = 0; was = '';
      c.addEventListener('pointerdown', (e) => { at.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture?.(e.pointerId); gap = 0; });
      c.addEventListener('pointermove', (e) => { const p = at.get(e.pointerId); if (!p) return; if (at.size === 1) { st.x -= (e.clientX - p[0]) / st.k; st.y -= (e.clientY - p[1]) / st.k; st.follow = false; } at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 2) { const [a, b] = [...at.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(d / gap); gap = d; } paint(); });
      for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, (e) => { at.delete(e.pointerId); gap = 0; });
      c.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 0.85 : 1.18); }, { passive: false });
      c.addEventListener('keydown', (e) => { const m = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key]; if (m) { e.preventDefault(); st.follow = false; st.x += m[0] / st.k; st.y += m[1] / st.k; paint(); } if (e.key === '+' || e.key === '=') zoom(1.3); if (e.key === '-') zoom(0.77); });
    }
    const zoom = (f) => { st.k = Math.max(0.025, Math.min(3, st.k * f)); paint(); };
    s.el.addEventListener('change', (e) => { if (e.target.matches('.w-realgo')) { st.goal = e.target.value || null; e.target.blur(); const q = all.find((x) => x.id === st.goal); if (q && !mine()) [st.x, st.y] = q.at; was = ''; paint(); } });
    s.el.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]')) return s.close();
      const min = Number(e.target.closest('[data-share]')?.dataset.share); if (min) { L().whereOn(min); st.sentAt = 0; go('map'); return; }
      const k = e.target.closest('[data-g]')?.dataset.g; if (!k) return;
      g.sound.play('click');
      if (k === 'later') return s.close(); if (k === 'allow' || k === 'again') { go('map'); return gps.start(); }
      if (k === 'in') return zoom(1.4); if (k === 'out') return zoom(0.71); if (k === 'me') { st.follow = true; if (mine()) [st.x, st.y] = mine(); return paint(); }
      if (k === 'share') return go('share'); if (k === 'back') return go('map'); if (k === 'unshare') { L().whereOff(); paint(); }
    });
    const l0 = L(); if (l0) off.push(l0.on('where', (p) => { if (Number.isFinite(p?.la) && Number.isFinite(p?.lo) && Math.abs(p.la) <= 90 && Math.abs(p.lo) <= 180) { st.theirs = { la: p.la, lo: p.lo, ac: Number(p.ac) || 0, t: Number(p.t) || 0 }; paint(); } }), l0.on('where-state', () => { const o = l0.role === 'ryan' ? 'anji' : 'ryan'; if (!(l0.where[o] > l0.now())) st.theirs = null; if (l0.where[l0.role] > l0.now() && gps.at) { st.sentAt = 0; found(); } paint(); }));
    const tick = setInterval(paint, 2000); off.push(() => clearInterval(tick));
    const size = () => paint(); globalThis.addEventListener('resize', size); off.push(() => globalThis.removeEventListener('resize', size));
    // said yes here before, and the browser still agrees: straight to the map. Otherwise the reason comes first
    if (g.settings.get().geo === 'on') { void allowed().then((a) => { if (sheet !== s) return; if (a === 'granted') { go('map'); gps.start(); } else go('ask'); }); } else go('ask');
    void note;
  };
}
