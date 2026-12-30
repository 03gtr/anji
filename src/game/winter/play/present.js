/**
 * What waits on the bench by the garden's path, for both of them: each on their own device, whenever they like, whether the
 * other is there or not. The game knows only a box: that it stands there, that somebody was told of it, and opened it. What is in it, and every word about it, comes from the pairing server (server/pair/present.mjs),
 * by way of the page that shows it (src/game/present/main.js): neither is in this repository or on the public site. No link and
 * no pairing is needed for it, only that this device is one of theirs. Where the server says that nothing waits, there is no box.
 *
 * It is in the open village, never inside a chapter. It is not part of the story or of her progress: what is remembered lies
 * under a key of its own for each person and in no save, and the box stays for good.
 */
import { h, esc } from '../../ui/dom.js';
import { openSheet } from '../ui/papers.js';
import { BENCH } from '../story/kit.js';
import { K, col } from '../world/batch.js';

export const P_KEY = 'secret-garden:present';
/** What one of them has seen says nothing about the other, also where both played on one device. Hers is the key it always was. */
export const keyOf = (who) => (who === 'ryan' ? `${P_KEY}:ryan` : P_KEY);
/** Morning by this device's own clock: nobody is wished a good morning at night. */
export const isDawn = (d = new Date()) => d.getHours() >= 4 && d.getHours() < 12;
const PAGE = () => new URL(`${import.meta.env.BASE_URL}present.html`, location.href).href;
const [SITE, BX, BZ, BY] = BENCH.path, SEAT = 0.46;

/** { opened: how often, seen: how often to its end, heard: the news was touched, about: what is told of it }. Anything else in there is somebody's mistake and counts as nothing. */
export function cleanPresent(raw) {
  const n = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 1e6) : 0), o = raw && typeof raw === 'object' ? raw : {}, about = cleanAbout(o.about);
  return { opened: n(o.opened), seen: n(o.seen), heard: n(o.heard), ...(about ? { about } : {}) };
}
export const cleanAbout = (a) => (a && /^[0-9a-f]{12}$/.test(a.id ?? '') && typeof a.news === 'string' && a.news ? { id: a.id, news: a.news.slice(0, 200), mark: typeof a.mark === 'string' ? a.mark.slice(0, 60) : '', ...(typeof a.dawn === 'string' && a.dawn ? { dawn: a.dawn.slice(0, 200) } : {}) } : null);

const NIGHT = col('#1b2d6e'), LID = col('#2a429a'), GOLD = col('#e0b64f'), ROSE = [col('#2d57c4'), col('#5c84e8'), col('#8fb0ff')], WARM = col('#ffe2a0');
/** The box: midnight blue, gold ribbon, a blue rose on it, and small lights in the snow round it. lit 0…1 */
const box = (b, f) => {
  b.box(f, 0, 0, 0.32, 0.28, 0, 0.2, NIGHT, K.paint); b.box(f, 0, 0, 0.35, 0.31, 0.2, 0.26, LID, K.paint);
  for (const [w, d] of [[0.056, 0.316], [0.356, 0.056]]) { b.box(f, 0, 0, w, d, 0.2, 0.266, GOLD, K.cloth); b.box(f, 0, 0, w - 0.004, d - 0.028, 0, 0.2, GOLD, K.cloth); }
  for (const [x, z] of [[-1, -0.5], [1, 0.5], [-0.5, 1], [0.5, -1]]) b.ball(f.x + x * 0.075, f.y + 0.285, f.z + z * 0.075, 0.058, 0.026, 0.04, GOLD, K.cloth, { seg: 8, lump: 0 });
  b.ball(f.x, f.y + 0.315, f.z, 0.058, 0.042, 0.058, ROSE[0], K.cloth, { seg: 10, lump: 0.25, seed: 4 });
  for (let i = 0; i < 6; i++) { const a = i * 1.047; b.ball(f.x + Math.cos(a) * 0.044, f.y + 0.32, f.z + Math.sin(a) * 0.044, 0.026, 0.03, 0.026, ROSE[1], K.cloth, { seg: 6, lump: 0.1, seed: i }); }
  b.ball(f.x, f.y + 0.348, f.z, 0.022, 0.018, 0.022, ROSE[2], K.cloth, { seg: 6, lump: 0 });
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, r = 0.25 + (i % 3) * 0.035; b.ball(f.x + Math.cos(a) * r * 1.25, f.y + 0.012, f.z + Math.sin(a) * r * 0.72, 0.011, 0.013, 0.011, i % 2 ? WARM : ROSE[2], K.bulb, { seg: 5, lump: 0, r: i / 9 }); }
};
/** Sparks that rise off it, so that it is seen from the gate. */
const spark = (b, f) => b.ball(f.x, f.y, f.z, 0.013, 0.02, 0.013, WARM, K.bulb, { seg: 5, lump: 0, r: 0.4 });

export function addPresent(g) {
  const { hud, sound } = g, known = () => g.self === 'anji' || g.self === 'ryan', there = () => Boolean(st.about) && known();
  const store = () => g.storage ?? globalThis.localStorage; // the published game hands none over; a browser may refuse even the asking
  const read = () => { try { return cleanPresent(JSON.parse(store().getItem(keyOf(whose)) || 'null')); } catch { return cleanPresent(null); } };
  let whose = g.self, st = read(), props = [], ahead = null, sheet = null, note = null, told = 0, shown = false, standing = false, brought = '';
  const put = (o) => { st = { ...st, ...o }; if (!st.about) delete st.about; try { store().setItem(keyOf(whose), JSON.stringify(st)); } catch { /* it is there all the same */ } };
  const count = (k) => put({ [k]: Math.max(st[k], read()[k]) + 1, heard: Math.max(st.heard, 1) }); // who has opened it needs no telling
  const [px, pz] = g.spot(SITE, BX + 0.02, BZ), yaw = g.SITES[SITE].yaw + BY, front = (d) => [px + Math.sin(yaw) * d, pz + Math.cos(yaw) * d];

  // ── is there something? The page that may ask the server is asked, unseen, once each time she comes in; and again a few times where there was no line ──
  let asking = null, tried = 0, askT = 0.5;
  /** The device was given to the other one: what counts now is what that one has seen. */
  function turn() {
    whose = g.self; st = read(); tried = 0; askT = 0.5; shown = false; waitT = 1.4; asking?.remove(); asking = null; note?.remove(); if (!there()) clear(); g.menu?.draw?.();
  }
  function ask() {
    if (asking) return; asking = page('w-ahead', '?list'); asking.tabIndex = -1; asking.setAttribute('aria-hidden', 'true'); tried++; askT = 45;
    g.el.append(asking);
  }
  function learn(e) {
    if (ahead && e.source && e.source === ahead.contentWindow && e.origin === location.origin && e.data?.present === 'here') { ahead.remove(); ahead = null; brought = st.about?.id; return; }
    if (!asking || !e.source || e.source !== asking.contentWindow || e.origin !== location.origin || e.data?.present !== 'list') return;
    asking.remove(); asking = null; if (e.data.about === undefined) return; // no line: what this device was told last time stays true
    const about = cleanAbout(e.data.about); tried = Infinity;
    const was = st.about ?? null; if (JSON.stringify(about) === JSON.stringify(was)) return;
    if (!about) clear();
    put({ about, ...(about?.id !== was?.id ? { opened: 0, seen: 0, heard: 0 } : { heard: 0 }) }); // another one is news again, and so are other words about this one
    if (!about !== !was) g.menu?.draw?.(); // the menu has a line for it
  }
  g.each((dt) => { if (g.self !== whose && !sheet) turn(); if (tried < 6 && !asking && known() && !sheet && (askT -= dt) <= 0) ask(); else if (asking && (askT -= dt) <= 0) { asking.remove(); asking = null; askT = 1; } });
  /** Everything the page over the game needs from the browser, and nothing else. */
  const page = (cls, q = '') => { const f = h(`<iframe class="${cls}" title="هدية أنجي" allow="autoplay; web-share; screen-wake-lock"></iframe>`); f.src = PAGE() + q; return f; };

  // ── it is told once each time somebody comes in, until they touched it or opened the box ──
  function tell() {
    note?.remove(); told++; shown = true;
    const dawn = Boolean(st.about.dawn) && isDawn(), [first, ...rest] = (dawn ? st.about.dawn : st.about.news).split('\n');
    note = h(`<button type="button" class="w-news${dawn ? ' is-dawn' : ''}" aria-live="polite"><b>${esc(first)}</b>${rest.map((t) => `<span>${esc(t)}</span>`).join('')}</button>`);
    hud.el.append(note); sound.play('pick');
    const mine = note, away = () => { mine.classList.add('is-out'); setTimeout(() => mine.remove(), 450); };
    const t = setTimeout(away, 20000);
    mine.addEventListener('click', () => { clearTimeout(t); away(); if (!there() || sheet) return; put({ heard: 1 }); if (g.inMenu) return look(); if (!g.freeOn) return hud.toast?.('الهدية بالقائمة الرئيسية، وعلى مقعد الحديقة.', '', 3600); if (!(g.duo?.on && g.duo.goal()) && g.dist(g.who, g.SITES[SITE].gate) > 16) { g.way = { name: st.about.mark || 'مقعد الحديقة', at: g.SITES[SITE].gate }; g.freeGoal(); } }); // the mark she can also set on the map by hand
  }
  let waitT = 1.4;
  g.each((dt) => {
    if (shown || st.heard || !there() || sheet || hud.sheets.childElementCount || hud.el.querySelector('.w-device') || g.dreams?.on || g.asleep || g.cinema) return;
    if (!g.inMenu && (g.busy || !(g.freeOn || g.running))) return;
    if ((waitT -= dt) > 0) return;
    waitT = 1.4; tell();
  });

  // ── the bench ──
  function install(T) {
    standing = true;
    T({ id: 'present', at: front(0.75), r: 1.7, lean: 0.25, when: there, label: () => (st.opened ? ['افتح الهدية مرة ثانية', 'افتحي الهدية مرة ثانية'] : ['افتح الهدية', 'افتحي الهدية']), act: () => g.safe(open()) });
  }
  /** The box itself: as soon as it is known that there is one, which may be after she came into the village. */
  function stand() {
    const y = g.space.height(px, pz) + 0.05 + SEAT;
    props.push(g.build(box, { x: px, z: pz, y, yaw }));
    for (let i = 0; i < 5; i++) { const o = g.build(spark, { x: px, z: pz, y, yaw }); o.k = i / 5; props.push(o); }
  }
  const clear = () => { props.forEach((p) => p.remove()); props = []; };
  g.each((dt) => {
    if (standing && !props.length && !g.covered && there()) stand();
    if (!props.length || g.covered) return;
    if (!g.calm()) for (const o of props) if (o.k !== undefined) { o.k = (o.k + dt * 0.16) % 1; const a = o.k * 7 + o.k * 40 % 3, r = 0.1 + 0.12 * o.k; o.mesh.position.set(px + Math.cos(a) * r, props[0].mesh.position.y + 0.3 + o.k * 0.75, pz + Math.sin(a) * r); o.mesh.scale.setScalar(Math.sin(o.k * Math.PI)); }
    // somebody is on the way to it: what is in it is fetched meanwhile, into the store the page reads from
    if (!ahead && !sheet && !st.opened && brought !== st.about.id && g.freeOn && g.space.name === 'world' && g.dist(g.who, [px, pz]) < 45 && !navigator.connection?.saveData) { ahead = page('w-ahead', '?fetch'); ahead.tabIndex = -1; ahead.setAttribute('aria-hidden', 'true'); g.el.append(ahead); }
  });

  // ── opening it ──
  async function open() {
    if (sheet) return;
    note?.remove();
    await g.direct(async () => {
      g.me.goal = null; if (g.dist(g.who, front(0.72)) > 0.35) await g.walk(g.who, ...front(0.72), { near: 0.25, timeout: 4 });
      g.me.aim = { yaw: Math.atan2(px - g.me.x, pz - g.me.z), t: 0.4 };
      const y = props[0]?.mesh.position.y ?? g.space.height(px, pz) + 0.5, s = Math.sin(yaw), c = Math.cos(yaw), m = g.actors[g.mate()];
      const k = m && (m.x - px) * c - (m.z - pz) * s > 0 ? -1 : 1; // from beside her, along the bench, on the side where nobody stands
      g.shot({ abs: true, from: [px + s * 0.5 + c * k * 1.5, y + 0.8, pz + c * 0.5 - s * k * 1.5], to: [px + s * 0.4 + c * k * 0.95, y + 0.5, pz + c * 0.4 - s * k * 0.95], look: [px, y + 0.16, pz], time: 2.2, fov: 40 }, { ease: 0.7 });
      await g.sleep(1.5);
      await hud.fade(true, 500);
      show();
    });
  }
  /** Straight from the menu: at any time, without the way to the bench. */
  function look() { if (sheet || !there()) return; note?.remove(); show(); }
  function show() {
    if (ahead) { const f = ahead; ahead = null; try { f.contentWindow.dispatchEvent(new f.contentWindow.Event('present-stop')); } catch { /* not there yet */ } setTimeout(() => f.remove(), 1500); } // what it has brought is kept, and the page goes on from there; it may finish the piece it is writing
    const el = h('<div class="w-present"></div>'), f = page('w-presentf', g.self === 'ryan' ? '?for=ryan' : ''); el.append(f);
    const heard = (e) => {
      if (e.source !== f.contentWindow || e.origin !== location.origin) return;
      const k = e.data?.present;
      if (k === 'opened') count('opened'); if (k === 'ended') count('seen'); if (k === 'leave') sheet?.close();
    };
    globalThis.addEventListener('message', heard);
    const off = g.onHalt(() => sheet?.close());
    sheet = openSheet(g, el, { cls: 'w-presents', title: 'هدية أنجي', onClose: () => { globalThis.removeEventListener('message', heard); off?.(); sheet = null; g.covered = false; sound.suspend(false); hud.fade(false, 700); if (g.freeOn) g.freeGoal(); } });
    g.covered = true; sound.suspend(true); // one sound at a time, and it is not the game's; nothing is drawn behind it
    f.addEventListener('load', () => f.focus());
  }
  globalThis.addEventListener?.('message', learn);
  const old = g.dispose;
  g.dispose = () => { globalThis.removeEventListener?.('message', learn); asking?.remove(); note?.remove(); ahead?.remove(); sheet?.close(); clear(); old(); };
  g.present = { install, clear: () => { standing = false; clear(); }, open, look, count, tell, /** Is there one for whoever has this device? */ get there() { return there(); }, get state() { return st; }, get told() { return told; }, /** Is it open over the game? */ get on() { return Boolean(sheet); }, at: [px, pz], front: front(0.75) };
}
