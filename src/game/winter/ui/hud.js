/** What lies over the picture: the aim, the small map, the prompt, the dials, the thumbs' controls, words and curtains. */
import { h, esc, ICONS } from '../../ui/dom.js';
import { clicksForSecondFinger } from '../../core/second-finger.js';
import { PHONE_ICON } from './icons.js';
import { WORDS } from '../play/day.js';
import { roads, route, pathLength } from '../world/map.js';
import { SITES } from '../world/places.js';

const NUM = new Intl.NumberFormat('ar-IQ', { useGrouping: false });
export const num = (n) => NUM.format(n);
const far = (m) => (m >= 950 ? `${num(Math.round(m / 100) / 10)} كم` : `${num(Math.max(0, Math.round(m / 5) * 5))} م`);
const ROAD = { 3: ['#f3d9a4', 3], 2: ['#e9d9bd', 2.4], 1: ['#a9b3c9', 1.6], 0: ['#7f8aa5', 1.1] };
const HAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 8v8M10 8h2.6a2 2 0 0 1 0 4H10" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="13" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 11l5-3v8l-5-3z" fill="currentColor"/></svg>';
const S24 = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const MASK = S24('M4 6c5 1.6 11 1.6 16 0v6c0 4.5-3.5 7.5-8 7.5S4 16.5 4 12zM8 11h2M14 11h2M8.5 14.5c2 2 5 2 7 0'), FIST = S24('M7 11V7.5a1.6 1.6 0 0 1 3.2 0V10m0-3.2a1.6 1.6 0 0 1 3.2 0V10m0-2.6a1.6 1.6 0 0 1 3.2 0v5.8a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5v-1.1A1.6 1.6 0 0 1 7.6 10.5h4.2a1.5 1.5 0 0 1 0 3H10'), STAR = S24('M12 3.5l2.5 5.4 5.900.7-4.400 4 1.200 5.800L12 16.5l-5.2 2.900L8 13.600l-4.400-4 5.900-.7z'), SHIELD = S24('M12 3.5l7 2.5v5.5c0 4.300-3 7.300-7 9-4-1.700-7-4.700-7-9V6z'), SIDE = S24('M4 12h12M11.5 7L17 12l-5.5 5M20.5 5v14');
const ICONS_UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V5M7.5 9.2L12 4.8l4.5 4.4M6 19.5c1.8-1.6 3.8-2.3 6-2.3s4.2.7 6 2.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LAMP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6a6 6 0 1 0 0 12z" fill="currentColor"/><path d="M14 8h7M14 12h7M14 16h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

const CAR = S24('M4 16.5v-4.2l2.200-5h11.600l2.200 5v4.200zM4 12.300h16M7 16.500v2M17 16.500v2M7.500 14.400h.01M16.500 14.400h.01');

export function createHud(root, { controls, settings, reduced = () => false }) {
  const el = h(`<div class="w-ui">
    <div class="w-bars" aria-hidden="true"><i></i><i></i></div>
    <div class="w-hud" hidden>
      <div class="w-top">
        <button type="button" class="w-ib" data-w="pause" aria-label="إيقاف مؤقت">${ICONS.pause}</button>
        <div class="w-goal" role="status" aria-live="polite" hidden><b></b><span class="w-dist" aria-hidden="true"></span></div>
        <button type="button" class="w-ib w-hintb" data-w="hint" aria-label="تلميح" hidden>${ICONS.hint}</button>
      </div>
      <button type="button" class="w-map" data-w="map" aria-label="الخريطة"><canvas width="264" height="264"></canvas><span class="w-clock"></span></button>
      <div class="w-side"><button type="button" class="w-needb" data-w="phone" hidden></button><button type="button" class="w-ib w-phb" data-w="phone" aria-label="التلفون" hidden>${PHONE_ICON}<em class="w-n" hidden></em></button><button type="button" class="w-ib w-carb" data-w="summon" aria-label="استدعاء سيارتي" hidden>${CAR}</button><p class="w-tell" role="status" aria-live="polite" hidden></p></div>
      <div class="w-teach" role="status" aria-live="polite" hidden><span></span></div>
      <div class="w-mark" hidden aria-hidden="true"><i></i><span></span></div>
      <div class="w-meter" hidden><b></b><i><u></u></i></div>
      <div class="w-speed" hidden aria-hidden="true"><b>0</b><span>كم/س</span><em></em><i><u></u></i></div>
      <button type="button" class="w-prompt" data-w="act" hidden><kbd>E</kbd><span></span></button>
      <div class="w-touch">
        <div class="w-stick" aria-hidden="true"><i></i></div>
        <div class="w-pads w-walkpads"><button type="button" class="w-pad w-fun" data-p="prank" aria-label="مقالب وحركات">${MASK}</button><button type="button" class="w-pad w-hit" data-p="hit" aria-label="ضربة مزاح">${FIST}</button><button type="button" class="w-pad w-jump" data-p="jump" aria-label="اقفز">${ICONS_UP}</button><button type="button" class="w-pad w-run" data-p="run" aria-label="ركض: اضغط مطوّل">${ICONS.run}<span>ركض</span></button><button type="button" class="w-pad" data-w="dog" aria-label="نداء الكلاب">نداء</button><button type="button" class="w-pad w-pad-big" data-w="act" aria-label="تفاعل">${ICONS.hand}</button></div>
        <div class="w-pads w-carpads"><button type="button" class="w-pad" data-w="camera" aria-label="الكاميرا">${CAM}</button><button type="button" class="w-pad" data-w="lights" aria-label="الأضوية">${LAMP}</button><button type="button" class="w-pad" data-p="hand" aria-label="هاندبريك">${HAND}</button><button type="button" class="w-pad" data-w="act" aria-label="تفاعل">${ICONS.hand}</button><button type="button" class="w-pad w-brake" data-p="brake" aria-label="بريك">بريك</button><button type="button" class="w-pad w-gas" data-p="gas" aria-label="بنزين">بنزين</button></div>
        <div class="w-pads w-boutpads"><button type="button" class="w-pad w-spec" data-p="special" aria-label="الحركة الخاصة">${STAR}</button><button type="button" class="w-pad" data-p="grab" aria-label="امسك">${ICONS.hand}</button><button type="button" class="w-pad" data-p="heavy" aria-label="ضربة ثقيلة">${FIST}<span>ثقيلة</span></button><button type="button" class="w-pad" data-p="block" aria-label="صد: اضغط مطوّل">${SHIELD}</button><button type="button" class="w-pad" data-p="dodge" aria-label="راوغ">${SIDE}</button><button type="button" class="w-pad w-main" data-p="hit" aria-label="اضرب">${FIST}</button></div>
      </div>
    </div>
    <div class="w-place" aria-live="polite"></div>
    <div class="w-toasts" role="status" aria-live="polite"></div>
    <div class="w-aloud" role="status" aria-live="polite"></div>
    <div class="w-sub" hidden><b></b><p></p></div>
    <div class="w-talk" hidden><button type="button" class="w-skip" data-t="skip">تخطّي ${ICONS.skip}</button><div class="w-line" data-t="next" role="button" tabindex="0"><b></b><p></p><i aria-hidden="true"></i></div><div class="w-opts"></div></div>
    <div class="w-card" hidden><small></small><h2></h2><p></p></div>
    <div class="w-fade" aria-hidden="true"></div>
    <div class="w-sheets"></div>
  </div>`);
  root.append(el);
  const $ = (s) => el.querySelector(s);
  const hud = $('.w-hud'), goalEl = $('.w-goal'), prompt = $('.w-prompt'), speed = $('.w-speed'), mark = $('.w-mark'), mapC = $('.w-map canvas'), fadeEl = $('.w-fade'), talk = $('.w-talk'), sub = $('.w-sub'), sheets = $('.w-sheets');
  controls.bindStick($('.w-stick'), $('.w-stick i'));
  el.querySelectorAll('[data-p]').forEach((b) => controls.bindPedal(b, b.dataset.p, { turns: b.dataset.p === 'run' }));
  clicksForSecondFinger(hud, (t, e, f, o) => t.addEventListener(e, f, o), (t) => t.closest?.('button:not([data-p])'));
  hud.addEventListener('click', (e) => { const w = e.target.closest('[data-w]')?.dataset.w; if (w) { if (e.detail) e.target.closest('button')?.blur(); controls.fire(w); } }); // pressed by hand: the space bar goes back to being the handbrake
  const touch = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
  el.classList.toggle('is-touch', touch);
  const onFirstTouch = (e) => { if (e.pointerType === 'touch') el.classList.add('is-touch'); };
  globalThis.addEventListener('pointerdown', onFirstTouch);

  let goal = null, path = null, pathT = 0, subT = 0, driving = false, quiet = 0, placeT = 0, ringT = 0;
  const aloud = (t) => { $('.w-aloud').textContent = t; };
  const px = (v) => `${v.toFixed(0)}px`;
  const resolveAt = () => { if (!goal?.at) return null; const a = typeof goal.at === 'function' ? goal.at() : goal.at; if (!a) return null; if (typeof a === 'string') return SITES[a].gate; return a; };
  const api = {
    el, sheets, hud,
    visible(on) { hud.hidden = !on; },
    get goal() { return goal; },
    /** { text, at: siteId | [x, z] | () => …, hint: string | [strings] } or null */
    setGoal(g) { goal = g ? { hinted: 0, ...g } : null; path = null; pathT = 0; goalEl.hidden = !goal; $('.w-hintb').hidden = !goal?.hint; if (goal && goalEl.querySelector('b').textContent !== goal.text) { /* news is what was not there a moment ago */ goalEl.querySelector('b').textContent = goal.text; goalEl.classList.remove('is-new'); void goalEl.offsetWidth; goalEl.classList.add('is-new'); } },
    /** How something is done, while it is being learnt: stays until it was done once. */
    teach(t) { const e = $('.w-teach'); if (t) e.querySelector('span').textContent = t; e.hidden = !t; hud.parentElement.classList.toggle('is-taught', Boolean(t)); },
    /** Hints come one at a time, from vague to plain. */
    hint() { if (!goal?.hint) return; const l = [goal.hint].flat(); const t = l[Math.min(goal.hinted, l.length - 1)]; goal.hinted++; api.toast(t, 'hint', 6500); },
    /** What waits on the phone, and the one thing her body asks for. */
    badge(n, whose = '') { const e = $('.w-phb em'), t = `تلفون ${whose}`.trim(); e.hidden = !n; e.textContent = num(n); $('.w-phb').setAttribute('aria-label', n ? `${t}، ${num(n)} جديد` : t); },
    /** Something came: the telephone shakes, and says the first words of it beside itself. */
    ring(t) { const b = $('.w-phb'), p = $('.w-tell'); if (t === null) { p.hidden = true; return; } /* it was opened: nothing more to say */ b.classList.remove('is-ring'); void b.offsetWidth; b.classList.add('is-ring'); clearTimeout(ringT); p.hidden = !t || b.hidden; p.textContent = t; ringT = setTimeout(() => { p.hidden = true; b.classList.remove('is-ring'); }, 4600); },
    /** One's own car: called when it is far, entered when it stands here. */
    car(show, near) { const b = $('.w-carb'), t = near ? 'اركب سيارتي' : 'استدعاء سيارتي'; if (b.hidden === show) b.hidden = !show; if (b.getAttribute('aria-label') !== t) b.setAttribute('aria-label', t); b.classList.toggle('is-near', near); },
    need(c) { const b = $('.w-needb'); b.hidden = !c; if (c) b.textContent = WORDS[c.k][c.level]; },
    prompt(t) { if (t && t !== prompt.querySelector('span').textContent) aloud(t); prompt.hidden = !t; el.classList.toggle('can-act', Boolean(t)); if (t) prompt.querySelector('span').textContent = t; },
    /** A story that slows the walk (g.pace) takes running away for a while: the button says so. */
    slow(on) { if (on === el.classList.contains('is-slow')) return; el.classList.toggle('is-slow', on); $('.w-run').setAttribute('aria-disabled', String(on)); },
    drive(on) { driving = on; speed.hidden = !on; el.classList.toggle('is-driving', on); },
    place(name, big = false) { const p = $('.w-place'); p.className = `w-place${big ? ' is-big' : ''}`; p.textContent = name; void p.offsetWidth; p.classList.add('is-on'); clearTimeout(placeT); placeT = setTimeout(() => p.classList.remove('is-on'), 3500); },
    toast(text, kind = '', ms = 3400) { const t = h(`<div class="w-toast ${kind ? `is-${kind}` : ''}">${esc(text)}</div>`); $('.w-toasts').append(t); while ($('.w-toasts').children.length > 3) $('.w-toasts').firstElementChild.remove(); setTimeout(() => { t.classList.add('is-out'); setTimeout(() => t.remove(), 420); }, ms); },
    /** A gauge while something is timed or measured: { label, value 0…1, tone } or null. */
    meter(m) { const e = $('.w-meter'); e.hidden = !m; if (m) { e.querySelector('b').textContent = m.label; e.querySelector('u').style.width = `${Math.max(0, Math.min(1, m.value ?? 0)) * 100}%`; e.querySelector('i').hidden = m.value === undefined; e.dataset.tone = m.tone ?? ''; } },
    bars(on) { el.classList.toggle('has-bars', on); if (on) for (const t of el.querySelectorAll('.w-toast.is-hint')) t.remove(); }, // driving tips do not hang over a scene
    fade(on, ms = 500) { fadeEl.style.transitionDuration = `${reduced() ? 0 : ms}ms`; fadeEl.classList.toggle('is-on', on); return new Promise((r) => setTimeout(r, reduced() ? 20 : ms)); },
    async card({ kicker = '', title, text = '', ms = 2600 }) { const c = $('.w-card'); c.querySelector('small').textContent = kicker; c.querySelector('small').dir = 'auto'; c.querySelector('h2').textContent = title; c.querySelector('p').textContent = text; c.hidden = false; void c.offsetWidth; c.classList.add('is-on'); await new Promise((r) => { const t = setTimeout(done, ms); function done() { clearTimeout(t); c.removeEventListener('click', done); api.closeCard = null; r(); } c.addEventListener('click', done); api.closeCard = done; }); c.classList.remove('is-on'); setTimeout(() => { if (!c.classList.contains('is-on')) c.hidden = true; }, 700); },
    /** Words over play: shown, never stopping the hands. */
    subtitle(name, text, ms) { if (!settings.get().subtitles && !text) return; sub.querySelector('b').textContent = name ?? ''; sub.querySelector('b').hidden = !name; sub.querySelector('p').textContent = text; sub.hidden = false; aloud(name ? `${name}: ${text}` : text); subT = performance.now() + ms; },
    /** One line of a conversation; resolves 'next' or 'skip'. */
    line(name, text, { speed: cps = 42 } = {}) {
      clearTimeout(quiet);
      talk.hidden = false; talk.classList.remove('is-choice');
      const p = talk.querySelector('p'), box = talk.querySelector('.w-line');
      box.hidden = false; talk.querySelector('.w-opts').replaceChildren(); $('.w-skip').hidden = false;
      talk.querySelector('b').textContent = name ?? ''; talk.querySelector('b').hidden = !name;
      box.classList.toggle('is-note', !name);
      aloud(name ? `${name}: ${text}` : text); // whole, once; the letters below appear one by one for the eye only
      p.textContent = '';
      const chars = [...text];
      let i = 0, timer = 0, end = null;
      const full = () => { clearInterval(timer); timer = 0; p.textContent = text; box.classList.add('is-full'); };
      box.classList.remove('is-full');
      if (reduced()) full(); else { const t0 = performance.now(); timer = setInterval(() => { i = Math.floor(((performance.now() - t0) / 1000) * cps); if (i >= chars.length) full(); else p.textContent = chars.slice(0, i).join(''); }, 33); }
      return new Promise((r) => {
        const fin = (v) => { if (!end) return; end(); end = null; clearInterval(timer); quiet = setTimeout(() => { talk.hidden = true; }, 420); r(v); }; // a line that was read does not stay over the silence after it
        const next = () => (timer ? full() : fin('next'));
        const click = (e) => { const t = e.target.closest('[data-t]')?.dataset.t; if (t === 'skip') fin('skip'); else if (t === 'next') next(); };
        const key = (e) => { if (sheets.childElementCount) return; if (['Enter', 'Space', 'KeyE', 'ArrowLeft'].includes(e.code)) { if (e.target.closest?.('.w-skip')) return; e.preventDefault(); if (!e.repeat) next(); } else if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); fin('skip'); } };
        end = () => { talk.removeEventListener('click', click); globalThis.removeEventListener('keydown', key, true); };
        talk.addEventListener('click', click); globalThis.addEventListener('keydown', key, true);
        api.closeTalk = () => { fin('stop'); talk.hidden = true; };
      });
    },
    /** A choice: list of strings; resolves the index. */
    options(list, title = '') {
      clearTimeout(quiet);
      talk.hidden = false; talk.classList.add('is-choice'); $('.w-skip').hidden = true;
      const box = talk.querySelector('.w-line');
      box.hidden = !title; if (title) { talk.querySelector('b').hidden = true; talk.querySelector('p').textContent = title; box.classList.add('is-note', 'is-full'); }
      const o = talk.querySelector('.w-opts');
      o.replaceChildren(...list.map((t, i) => h(`<button type="button" class="w-opt" data-i="${i}">${esc(t)}</button>`)));
      o.firstElementChild?.focus({ preventScroll: true });
      return new Promise((r) => {
        const pick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; o.removeEventListener('click', pick); globalThis.removeEventListener('keydown', key, true); r(Number(b.dataset.i)); };
        const key = (e) => { if (sheets.childElementCount) return; const n = Number(e.code.replace('Digit', '')) - 1; const bs = [...o.children]; if (n >= 0 && n < list.length) { e.preventDefault(); bs[n].click(); } const at = bs.indexOf(document.activeElement); if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); bs[(at + (e.code === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus(); } };
        o.addEventListener('click', pick); globalThis.addEventListener('keydown', key, true);
        api.closeTalk = () => { o.removeEventListener('click', pick); globalThis.removeEventListener('keydown', key, true); talk.hidden = true; r(-1); };
      });
    },
    endTalk() { talk.hidden = true; },
    closeTalk() { talk.hidden = true; },
    /** Every frame. */
    update(g) {
      if (sub.hidden === false && performance.now() > subT) sub.hidden = true;
      if (hud.hidden) return;
      api.slow(g.pace < 1);
      const ph = $('.w-phb'), has = Boolean((g.freeOn || (g.running && !g.busy)) && !g.asleep && !g.dreams.on); if (ph.hidden === has) ph.hidden = !has;
      const me = g.me;
      if (!me) return;
      const [x, z] = g.pos(g.who);
      if (driving && me.car) { const d = me.car.d; speed.querySelector('b').textContent = num(Math.round(Math.abs(d.v) * 3.6)); speed.querySelector('em').textContent = d.reverse ? 'R' : num(d.gear); speed.querySelector('u').style.width = `${Math.min(100, (d.rpm / d.spec.red) * 100)}%`; speed.classList.toggle('is-high', d.rpm > d.spec.red * 0.86); }
      const at = g.indoors && !['dream', 'under'].includes(g.space.name) ? null : resolveAt();
      const dist = at ? Math.hypot(at[0] - x, at[1] - z) : 0;
      if (at) {
        if (performance.now() > pathT) { pathT = performance.now() + 1500; path = dist > 60 && settings.get().map ? route(x, z, at[0], at[1]) : null; path = path?.length ? path : null; }
        // the mark in the picture, or at its edge when it is behind
        const v = api.v.set(at[0], g.space.height(at[0], at[1]) + (dist < 25 ? 1.9 : 3.4), at[1]).project(g.stage.camera);
        const W = g.stage.width, H = g.stage.height, back = v.z > 1;
        let sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
        if (back) (sx = W - sx), (sy = H * 0.72);
        const m = 44, out = back || sx < m || sx > W - m;
        sx = Math.max(m, Math.min(W - m, sx)); sy = Math.max(90, Math.min(H - 150, sy));
        mark.hidden = g.busy > 0 || dist < 3.2;
        mark.classList.toggle('is-out', out);
        mark.style.transform = `translate(${px(sx)}, ${px(sy)})`;
        const d = path ? pathLength(path) : dist;
        mark.querySelector('span').textContent = far(d);
        const w = goalEl.querySelector('.w-dist'), ft = far(d); if (w.textContent !== ft) w.textContent = ft;
      } else { mark.hidden = true; goalEl.querySelector('.w-dist').textContent = ''; }
      drawMap(g, x, z, at);
      const hr = g.sky.state.hour, hh = Math.floor(hr), mm = Math.floor((hr - hh) * 60);
      const t = `${num(hh)}:${num(mm).padStart(2, '٠')}`;
      const c = $('.w-clock');
      if (c.textContent !== t) c.textContent = t;
    },
    v: null,
    /** Less motion, wherever it was asked for. */
    calm() { el.classList.toggle('is-calm', reduced()); },
    dispose() { globalThis.removeEventListener('pointerdown', onFirstTouch); el.remove(); },
  };
  let mapFrame = 0;
  function drawMap(g, x, z, at) {
    const show = settings.get().map && !g.indoors;
    $('.w-map').classList.toggle('is-off', !show);
    if (!show || mapFrame++ % 4) return;
    const ctx = mapC.getContext('2d');
    if (!ctx) return;
    const S = 264, k = driving ? 0.5 : 0.95, yaw = g.cam.state.mode === 'cockpit' ? g.me.car?.d.yaw ?? 0 : g.cam.state.yaw;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 3, 0, 7); ctx.clip();
    ctx.fillStyle = 'rgba(14, 19, 36, .78)'; ctx.fillRect(0, 0, S, S);
    // ahead is up; x east, z south, yaw 0 looks south
    ctx.translate(S / 2, S * 0.62); ctx.rotate(yaw + Math.PI); ctx.scale(k * 1.6, k * 1.6); ctx.translate(-x, -z);
    const R = S / k / 1.6;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const cls of [0, 1, 2, 3]) { ctx.strokeStyle = ROAD[cls][0]; ctx.lineWidth = ROAD[cls][1] / k; ctx.beginPath(); for (const r of roads) { if (r.k !== cls) continue; r.box ??= r.p.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]); if (r.box[0] > x + R || r.box[2] < x - R || r.box[1] > z + R || r.box[3] < z - R) continue; r.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); } ctx.stroke(); }
    if (path) { ctx.strokeStyle = '#ffb454'; ctx.lineWidth = 4 / k; ctx.beginPath(); ctx.moveTo(x, z); const from = path.reduce((b, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(path[b][0] - x, path[b][1] - z) ? i : b), 0); path.slice(from).forEach((p) => ctx.lineTo(p[0], p[1])); ctx.stroke(); }
    const dot = (px2, pz, c, r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px2, pz, r / k / 1.6, 0, 7); ctx.fill(); };
    for (const s of Object.values(SITES)) if (g.w.places.includes(s.id)) dot(s.x, s.z, '#8fb4e8', 5);
    for (const c of Object.values(g.cars)) if (c.root.visible && c !== g.me.car && !c.ai && !c.show) dot(c.d.x, c.d.z, c.from === 'hers' ? '#ff8d7a' : '#4d7dff', 6);
    for (const a of Object.values(g.actors)) if (a.root.visible && a !== g.me && !a.car && a.space === 'world') dot(a.x, a.z, a.kind === 'dog' ? '#ffffff' : '#ffd977', 4);
    if (at) dot(at[0], at[1], '#ffb454', 8);
    ctx.restore();
    if (at) { // on the rim when it is off the map
      const dx = at[0] - x, dz = at[1] - z, a = Math.atan2(dx, dz) - yaw;
      if (Math.hypot(dx, dz) * k * 1.6 > S * 0.4) { ctx.fillStyle = '#ffb454'; ctx.beginPath(); ctx.arc(S / 2 - Math.sin(a) * (S / 2 - 14), S / 2 - Math.cos(a) * (S / 2 - 14), 8, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#0e1324'; ctx.lineWidth = 2; const turn = yaw - (g.me.car ? g.me.car.d.yaw : g.me.yaw);
    ctx.save(); ctx.translate(S / 2, S * 0.62); ctx.rotate(turn); ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  return api;
}
