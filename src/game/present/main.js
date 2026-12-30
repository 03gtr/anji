/**
 * The present, once she or he has opened the box on the bench (winter/play/present.js puts this page over the game): the box
 * opens, the owner's page plays to its end, his words stand beside the picture it ends with, then the owner's film plays with
 * its own sound, and only when the film has ended is she asked anything. A page of its own, so that nothing here touches the
 * game and its strict policy stays as it is. Files and words come from the pairing server (server/pair/present.mjs); opened by
 * itself this page is empty. `?list` only tells the game whether something waits, `?fetch` brings it onto the phone meanwhile.
 *
 * load → ready → open → scene → words → film → end, and round again from the box's light for as often as she likes. `wait` is the
 * film standing still against its will (a call came in, the browser wants another touch): it goes on from there.
 *
 * Browsers let a film speak only after a touch, and the film comes half a minute after hers. So the touch that opens the box
 * also starts the film for an instant, silent and unseen, and stops it again: from then on it may be played.
 */
import '@fontsource/baloo-bhaijaan-2/arabic-500.css';
import '@fontsource/baloo-bhaijaan-2/arabic-700.css';
import './present.css';
import { createLoader, nameOf } from './load.js';
import { FILE, byShare, keepFilm, shares } from './keep.js';

let LIST = null, page = '';
const BASE = new URL(`${import.meta.env.BASE_URL}present-files/`, location.href).href;
const tell = (what, more) => { if (parent !== window) parent.postMessage({ present: what, ...more }, location.origin); };
/** Where it all comes from: the pairing server, or, only while developing, the owner's own folder (build/present-plugin.js). */
const SERVER = typeof __PAIR__ === 'undefined' ? '' : __PAIR__.server, OWN = typeof __PRESENT__ !== 'undefined' && __PRESENT__;
const AT = OWN || !SERVER ? new URL('../present/', BASE).href : SERVER.replace(/^ws/, 'http').replace(/room$/, 'present/'), loader = createLoader({ base: BASE, at: AT });
async function meet() { LIST = await loader.list(); if (!LIST) throw Object.assign(new Error('nothing waits'), { why: 'gone' }); }
/** It is the same present for both of them, and only what is said about the buttons turns to him. */
const HIM = new URLSearchParams(location.search).get('for') === 'ryan';
const HIS = [['جرّبي', 'جرّب'], ['تفتحين', 'تفتح'], ['تلگينه', 'تلگاه'], ['اخترتي', 'اخترت'], ['تگدرين تحاولين', 'تگدر تحاول'], ['افتحيها', 'افتحها'], ['افتحي', 'افتح'], ['المسي', 'المس'], ['احفظيه', 'احفظه'], ['لگيتيه', 'لگيته'], ['تلفونج', 'تلفونك']];
const to_ = (t) => (HIM ? HIS.reduce((s, [her, his]) => s.replaceAll(her, his), t) : t);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NUM = new Intl.NumberFormat('ar-IQ', { useGrouping: false });
const SAID = {
  line: 'النت ضعيف وما كملت الهدية. اللي وصل محفوظ، وتكمّل من مكانها.', gone: 'الهدية مو موجودة هسه. جرّبي بعد شوية.', damaged: 'الهدية ما وصلت كاملة. جرّبي مرة ثانية.',
  began: `بدا التحميل. تلگينه بالتنزيلات باسم ${FILE}.`, shared: 'انفتحت المشاركة. إذا اخترتي «حفظ الفيديو» تلگينه بالصور.', left: 'ما انحفظ شي. تگدرين تحاولين مرة ثانية.',
};

for (const k of Object.keys(SAID)) SAID[k] = to_(SAID[k]);

const root = document.getElementById('present');
root.innerHTML = to_(`
  <iframe class="p-scene" title="هدية أنجي"></iframe>
  <video class="p-film" playsinline webkit-playsinline preload="auto" disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate nofullscreen noremoteplayback" aria-label="فيديو الهدية"></video>
  <pre class="p-code" dir="ltr" aria-hidden="true"></pre>
  <section class="p-words" hidden><h1><b></b> <span></span></h1><div class="p-lines"></div></section>
  <section class="p-box">
    <button type="button" class="p-gift" disabled aria-label="افتحي الهدية"><svg viewBox="0 0 200 200" aria-hidden="true">
      <defs><radialGradient id="p-h"><stop offset="0" stop-color="#8fb0ff" stop-opacity=".55"/><stop offset="1" stop-color="#8fb0ff" stop-opacity="0"/></radialGradient><linearGradient id="p-l" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3cf"/><stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/></linearGradient><linearGradient id="p-g" x1="0" x2="1"><stop offset="0" stop-color="#b78a35"/><stop offset=".5" stop-color="#f3dc94"/><stop offset="1" stop-color="#b78a35"/></linearGradient></defs>
      <circle class="p-halo" cx="100" cy="118" r="96" fill="url(#p-h)"/><path class="p-light" d="M58 96L20-30h160L142 96z" fill="url(#p-l)"/>
      <path d="M56 94h88v62a5 5 0 0 1-5 5H61a5 5 0 0 1-5-5z" fill="#1b2d6e"/><path d="M122 94h22v62a5 5 0 0 1-5 5h-17z" fill="#142256"/><path d="M92 94h16v67H92z" fill="url(#p-g)"/>
      <g class="p-lid"><path d="M51 76h98a3 3 0 0 1 3 3v15H48V79a3 3 0 0 1 3-3z" fill="#263c8c"/><path d="M91 76h18v18H91z" fill="url(#p-g)"/>
        <path d="M100 75c-10-20-36-22-34-9 2 9 20 11 34 9zm0 0c10-20 36-22 34-9-2 9-20 11-34 9z" fill="url(#p-g)"/><path d="M100 75c-7-10-21-13-22-7-1 5 11 8 22 7zm0 0c7-10 21-13 22-7 1 5-11 8-22 7z" fill="#8f6a22"/>
        <g><circle cx="100" cy="69" r="13" fill="#2d57c4"/><path d="M88 66a12 12 0 0 1 21-6c-9-3-16 0-21 6zm24 1a12 12 0 0 1-13 14c8-2 12-7 13-14zm-22 7a12 12 0 0 1 2-14c-2 6-1 10-2 14z" fill="#5c84e8"/><path d="M100 63a6 6 0 1 1-6 6c2-1 3-5 6-6z" fill="#17348c"/></g></g>
    </svg></button>
    <p class="p-say" role="status" aria-live="polite">نجهّز الهدية…</p><div class="p-bar" aria-hidden="true"><i></i></div><p class="p-small"></p>
    <button type="button" class="p-b" data-p="again" hidden>جرّبي مرة ثانية</button>
  </section>
  <button type="button" class="p-wait" data-p="go" hidden>المسي الشاشة ويكمّل</button>
  <section class="p-end" hidden><p class="p-said" role="status" aria-live="polite"></p><button type="button" class="p-b p-more" data-p="other" hidden>ما لگيتيه؟ احفظيه بطريقة ثانية</button>
    <button type="button" class="p-b is-main" data-p="save">تحميل الفيديو على تلفونج</button><button type="button" class="p-b" data-p="replay">إعادة مشاهدة الهدية</button></section>
  <button type="button" class="p-x" data-p="leave" aria-label="رجوع للحديقة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>`);
const $ = (q) => root.querySelector(q);
const frame = $('.p-scene'), film = $('.p-film'), gift = $('.p-gift'), say = $('.p-say'), small = $('.p-small'), bar = $('.p-bar i'), end = $('.p-end'), said = $('.p-said'), wait = $('.p-wait'), words = $('.p-words');
let state = 'load', file = null, url = '', turn = 0, awake = null, trying = false, broken = false, mended = 0, no = 0, saving = false;

function to(next) {
  state = next; root.className = `at-${next}${next === 'ready' ? ' is-ready' : ''}`; root.dataset.at = next;
  end.hidden = next !== 'end'; words.hidden = next !== 'words'; wait.hidden = next !== 'wait';
  $('.p-x').hidden = !['load', 'ready', 'end'].includes(next); // while it plays there is nothing on the screen but the present
}
/** Is it a film to this browser? One that will not read a film out of its memory gets the same file from its store. An iPhone may keep quiet until she touches it: that is not a no. */
function takes(src) {
  trying = true; broken = false;
  return new Promise((ok) => {
    const t = setTimeout(() => fin(true), 5000), yes = () => fin(true), no = () => fin(false);
    const fin = (r) => { trying = false; clearTimeout(t); film.removeEventListener('loadedmetadata', yes); film.removeEventListener('error', no); ok(r); };
    film.addEventListener('loadedmetadata', yes); film.addEventListener('error', no); film.src = src; film.load();
  });
}
function dumb() { turn++; to('load'); gift.disabled = true; say.textContent = to_('الفيديو ما اشتغل على هالمتصفح. جرّبي تفتحين اللعبة بـChrome أو Safari.'); small.textContent = ''; $('[data-p="again"]').hidden = false; tell('trouble'); }
/** The same film out of the store it is kept in, by way of the offline worker; null where there is none to ask. */
const fromStore = () => (navigator.serviceWorker?.controller || import.meta.env.DEV ? `${BASE}${nameOf('film', LIST.film)}&size=${LIST.film.size}&piece=${LIST.film.piece}` : null);
/** And as the server plays it, for a browser that will do neither: that one needs the line. */
const fromServer = () => `${AT}film/${LIST.film.sha.slice(0, 12)}/film.mp4`;
/** The first of these that is a film to this browser. */
async function first(ways) { for (const w of ways) if (w && await takes(w)) return true; return false; }
async function load() {
  to('load'); gift.disabled = true; $('[data-p="again"]').hidden = true; say.textContent = 'نجهّز الهدية…'; small.textContent = '';
  try {
    await meet(); page = await (await loader.bring('scene', LIST.scene)).text();
    const b = await loader.bring('film', LIST.film, { on: (k) => { bar.style.width = `${k * 100}%`; small.textContent = `${NUM.format(Math.floor(k * 100))}٪`; } });
    file = new File([b], FILE, { type: 'video/mp4' }); url = URL.createObjectURL(file);
    mended = 0; if (!(await first([url, fromStore(), fromServer()]))) return dumb();
    to('ready'); gift.disabled = false; say.textContent = to_('المسي الهدية وافتحيها'); small.textContent = 'علّي صوت التلفون'; gift.focus({ preventScroll: true });
  } catch (e) { say.textContent = SAID[e.why] ?? SAID.line; small.textContent = ''; $('[data-p="again"]').hidden = false; tell('trouble'); }
}

/** The film stopped being one: the phone took its decoder back meanwhile, or will not read it out of its memory after all. The same film from the other place, from where it was; twice, and then it is said. */
async function mend() {
  if (mended++ >= 2) return dumb();
  const mine = turn, from = film.currentTime, all = [url, fromStore(), fromServer()], k = all.indexOf(film.src);
  if (!(await first([...all.slice(k + 1), ...all.slice(0, k + 1)]))) return mine === turn ? dumb() : undefined;
  if (mine === turn && from && ['film', 'wait'].includes(state)) film.currentTime = from;
  return ['film', 'wait'].includes(state) && mine === turn ? roll() : undefined;
}
/** Half a minute without a touch: the phone would go dark in the middle. It takes this back whenever she looks away. */
const lit = () => navigator.wakeLock?.request('screen').then((l) => { awake?.release().catch(() => {}); awake = l; }).catch(() => {});
/** From the touch itself. */
function allow() {
  if (broken || film.error) mend();
  film.muted = true;
  Promise.resolve(film.play()).then(() => { if (state !== 'film') { film.pause(); film.currentTime = 0; } }).catch(() => {}).finally(() => { film.muted = false; });
  lit();
}
/** The owner's page, as it was given, until it says itself that it is done. One that cannot run does not keep the film from her. */
function playScene(mine) {
  return new Promise((ok) => {
    let last = -1, still = 0, t0 = performance.now();
    const over = (how) => { clearInterval(look); removeEventListener('message', heard); ok(how); };
    const heard = (e) => { if (e.source !== frame.contentWindow) return; if (e.data?.stage === 'ready') frame.contentWindow.postMessage({ stage: page }, location.origin); if (e.data?.type === 'anji:done') over('done'); };
    const look = setInterval(() => {
      if (mine !== turn) return over('left');
      if (document.hidden) { t0 = performance.now(); still = 0; return undefined; }
      let a; try { a = frame.contentWindow.__anji; for (const b of frame.contentDocument.querySelectorAll('#ui button')) b.disabled = true; } catch { /* not there yet */ } // its own buttons are out of sight here; now out of a keyboard's reach too
      if (!a) return performance.now() - t0 > 15000 ? over('failed') : undefined;
      if (state === 'open') to('scene');
      still = a.time === last ? still + 1 : 0; last = a.time;
      return still > 40 ? over('stuck') : undefined;
    }, 250);
    addEventListener('message', heard);
    frame.contentWindow.location.replace(new URL('present-stage.html?embed', new URL('../', BASE)).href); // in place of what was there, or the phone's Back would walk through it; stage.js: it becomes the owner's page
  });
}
/** Time that passes only while somebody can be looking; false when she went away meanwhile. */
async function pass(ms, mine) { for (let t = 0; t < ms; t += document.hidden ? 0 : 50) { await sleep(50); if (mine !== turn) return false; } return true; }
/** The first lines of the picture are lines of its own code, and they become what it is made of: shown over the dark it begins with. */
const lay = () => { const w = LIST.words; $('.p-code').replaceChildren(...w.code.map((t, i) => { const e = document.createElement('span'); e.textContent = t; e.style.setProperty('--i', i); return e; })); };
/** His words, beside the picture: the number grows as its roses did, and then a line at a time, as long as it takes to read it. */
async function playWords(mine) {
  const w = LIST.words; if (!w.title && !w.lines.length) return true;
  const num = $('.p-words b'), box = $('.p-lines'), all = [...w.lines.map((t) => ['p', t]), ['strong', w.love], ['em', w.from]].filter(([, t]) => t), show = (n) => { num.textContent = w.count ? n.toLocaleString('en-US') : ''; };
  $('.p-words span').textContent = w.title; box.replaceChildren(...all.map(([tag, t]) => { const e = document.createElement(tag); e.dir = 'auto'; e.textContent = t; return e; })); show(0); to('words');
  if (!(await pass(1900, mine))) return false; // the picture steps back first
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; for (let k = still ? 1 : 0; ; k = Math.min(1, k + 0.02)) { show(Math.round(w.count * (1 - (1 - k) ** 3))); if (k >= 1) break; if (!(await pass(50, mine))) return false; }
  if (!(await pass(900, mine))) return false;
  for (const e of box.children) { e.classList.add('is-in'); if (!(await pass(1100 + e.textContent.length * 52, mine))) return false; }
  return pass(1600, mine);
}
async function roll() {
  try { await film.play(); no = 0; if (state === 'wait') to('film'); } catch {
    if (film.ended || trying || !['film', 'wait'].includes(state)) return undefined;
    if (film.error) return mend();
    to('wait'); $('.p-x').hidden = ++no < 2; // it refuses her touch too: there is a way out
  }
  return undefined;
}
async function play() {
  const mine = ++turn; mended = no = 0;
  allow(); lay(); to('open'); tell('opened');
  await sleep(950);
  root.dataset.scene = await playScene(mine); if (mine !== turn) return;
  if (!(await playWords(mine))) return;
  if (film.currentTime) { film.currentTime = 0; if (film.seeking) await Promise.race([new Promise((r) => film.addEventListener('seeked', r, { once: true })), sleep(3000)]); }
  film.muted = false; film.volume = 1;
  to('film'); await sleep(1150); if (mine !== turn) return;
  // the page gives the graphics card back first, which takes a moment in which nothing moves: that moment is not the film's
  const empty = new Promise((r) => frame.addEventListener('load', r, { once: true })); frame.contentWindow.location.replace('about:blank'); await Promise.race([empty, sleep(1500)]); await sleep(120); if (mine !== turn) return;
  await roll();
}
film.addEventListener('ended', () => { if (state !== 'film') return; awake?.release().catch(() => {}); awake = null; said.textContent = ''; $('[data-p="other"]').hidden = true; to('end'); tell('ended'); $('[data-p="save"]').focus({ preventScroll: true }); });
film.addEventListener('pause', () => { if (state === 'film' && !film.ended) setTimeout(() => { if (state === 'film' && film.paused && !film.ended && !document.hidden) roll(); }, 250); });
film.addEventListener('error', () => { if (trying) return; if (['open', 'scene', 'words', 'film', 'wait'].includes(state)) mend(); else broken = true; });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ['open', 'scene', 'words', 'film', 'wait'].includes(state)) lit(); if (!document.hidden && ['film', 'wait'].includes(state) && film.paused && !film.ended && film.currentTime > 0) roll(); });
document.addEventListener('contextmenu', (e) => e.preventDefault());

gift.addEventListener('click', () => { if (state === 'ready') play(); });
root.addEventListener('click', async (e) => {
  const p = e.target.closest('[data-p]')?.dataset.p;
  if (p === 'again') { film.removeAttribute('src'); if (url) URL.revokeObjectURL(url); load(); }
  if (p === 'go') roll();
  if (p === 'leave') tell('leave');
  if (p === 'replay' && state === 'end') play();
  if (['save', 'other'].includes(p)) { if (saving) return; saving = true; }
  if (p === 'save') { const r = await keepFilm(file, url).finally(() => { saving = false; }); said.textContent = SAID[r]; $('[data-p="other"]').hidden = r !== 'began'; }
  if (p === 'other') { const r = shares(file) ? await byShare(file) : 'refused'; saving = false; if (r === 'refused') open(fromStore() ?? url, '_blank'); else said.textContent = SAID[r]; }
});
addEventListener('keydown', (e) => { document.documentElement.classList.add('has-keys'); if (e.key === 'Escape' && !$('.p-x').hidden) tell('leave'); });
if (parent === window) root.remove(); else if (new URLSearchParams(location.search).has('list')) { root.remove(); loader.list().then((l) => tell('list', { about: l && { id: l.film.sha.slice(0, 12), news: l.words.news, mark: l.words.mark, dawn: l.words.dawn } })).catch(() => tell('list', { about: undefined })); } else if (new URLSearchParams(location.search).has('fetch')) { root.remove(); const quit = new AbortController(), signal = quit.signal; addEventListener('present-stop', () => quit.abort()); meet().then(async () => { await loader.bring('scene', LIST.scene, { signal }); await loader.bring('film', LIST.film, { signal }); tell('here'); }).catch(() => {}); } else load();
