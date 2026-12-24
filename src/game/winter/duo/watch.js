/**
 * A chapter, with the other one beside. One of them plays it, in their own save and at their own pace; the other one's
 * device shows the same picture live, reads the same words, says what they would choose, and holds the hints. Nobody's
 * story is written by the other: a choice is an opinion until the one who plays makes it. Either may stop at any time.
 */
import { Vector3 } from 'three';
import { h, esc } from '../../ui/dom.js';
import { SITES } from '../world/places.js';

const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const mix = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * How the old chapters are for two: 'roles' has a part for each of them in the puzzle itself; 'beside' is played by one with
 * the other one's eyes, votes and hints; 'alone' is a quiet scene that is watched together and asks nothing.
 */
export const TOGETHER = {
  dawn: 'alone', back: 'beside', lanterns: 'beside', boot: 'beside', market: 'beside', dark: 'beside', storm: 'beside', count: 'beside', jojo: 'beside', weight: 'alone', prints: 'beside', here: 'alone', feast: 'beside', newyear: 'alone', boxes: 'beside', chain: 'beside', calm: 'alone',
};
export const HOW = { alone: 'مشهد هادئ: تشوفونه سوة', beside: 'واحد يلعب، والثاني يشوف ويقترح وعنده التلميحات' };

export function addWatch(g, D, L) {
  const { hud, sky, cam, sound } = g;
  const made = new Map(), props = new Map(); // how somebody was made, so they can be made there as well
  let lead = null, out = [], beat = 0, told = new Set(), n = 0;
  const load0 = g.load; g.load = async (id, o = {}) => { made.set(id, ['a', id, o]); return load0(id, o); };
  const car0 = g.loadCar; g.loadCar = async (id, o = {}) => { made.set(`c:${id}`, ['k', id, { from: o.from ?? id, colour: o.colour ?? g.w.colour[o.from ?? id] }]); return car0(id, o); };

  // ── the one who plays ──
  const send = (...e) => { if (lead) out.push(e); };
  const wrapHud = (k, f) => { const was = hud[k]; hud[k] = (...a) => { if (lead) f(...a); return was(...a); }; };
  wrapHud('line', (who, t) => send('l', who ?? '', t));
  wrapHud('subtitle', (who, t, ms) => send('s', who ?? '', t, ms));
  wrapHud('card', (o) => send('c', o));
  wrapHud('endTalk', () => send('e'));
  wrapHud('bars', (on) => send('b', on ? 1 : 0));
  wrapHud('fade', (on, ms = 500) => send('f', on ? 1 : 0, ms));
  wrapHud('setGoal', (o) => { const at = o && (typeof o.at === 'function' ? o.at() : typeof o.at === 'string' ? SITES[o.at]?.gate : o.at); send('g', o ? { t: o.text, at: at ?? null, h: [o.hint ?? []].flat().slice(0, 4) } : null); });
  const options0 = hud.options;
  hud.options = async (list, title) => { if (!lead) return options0(list, title); send('o', list, title ?? ''); lead.list = list; const i = await options0(list, title); lead && ((lead.list = null), send('p', i)); return i; };
  const prop0 = g.prop; let pid = 0;
  g.prop = (name, o) => {
    const p = prop0(name, o); if (!g.running) return p;
    const id = ++pid, rec = { name, o: { ...o } }; props.set(id, rec); send('+', id, name, rec.o);
    const { set, move, remove } = p;
    p.set = (x) => { Object.assign(rec.o, x); send('=', id, x); return set(x); }; p.move = (x, z, y = null) => { Object.assign(rec.o, { x, z, ...(y === null ? {} : { y }) }); send('>', id, r2(x), r2(z), y); return move(x, z, y); }; p.remove = () => { props.delete(id); send('-', id); return remove(); };
    return p;
  };
  /** Everything as it stands, for one who has just come or whose line broke. */
  const whole = () => { told = new Set(); for (const [id, p] of props) send('+', id, p.name, p.o); const q = hud.goal; if (q) send('g', { t: q.text, at: null, h: [q.hint ?? []].flat() }); if (lead.list) send('o', lead.list, ''); };
  const who = (a) => { const s = a.h.state, w = a.kind === 'human' ? Object.fromEntries(Object.entries(s.want).filter(([, v]) => v).map(([k, v]) => [k, r2(v)])) : null; return [a.id, r3(a.x), r3(a.y), r3(a.z), r3(wrap(a.yaw)), r2(a.real ?? a.v ?? 0), a.kind === 'human' ? s.pose : s.stance, a.car?.id ?? 0, a.seat ?? 0, a.kind === 'human' ? (s.talking ? 1 : 0) | (a.root.visible ? 2 : 0) : a.root.visible ? 2 : 0, w && Object.keys(w).length ? w : 0, s.gesture ?? 0]; };
  function picture() {
    const c = g.stage.camera, q = new Vector3(0, 0, -6).applyQuaternion(c.quaternion).add(c.position), cars = Object.values(g.cars).filter((k) => k.root.visible && !k.show), act = Object.values(g.actors).filter((a) => a.space === g.space.name || a.car);
    for (const a of act) if (!told.has(a.id) && made.has(a.id)) (told.add(a.id), send(...made.get(a.id)));
    for (const k of cars) if (!told.has(`c:${k.id}`) && made.has(`c:${k.id}`)) (told.add(`c:${k.id}`), send(...made.get(`c:${k.id}`)));
    return ['w', Math.round(L.now()), g.indoors ? 'home' : 'world', r3(sky.state.hour), sky.state.name, [c.position.x, c.position.y, c.position.z, q.x, q.y, q.z, c.fov].map(r3), act.map(who), cars.map((k) => [k.id, r3(k.d.x), r3(k.d.y), r3(k.d.z), r3(wrap(k.d.yaw)), r2(k.d.v), r3(k.d.steer), (k.lamps ? 1 : 0) | (k.signal === 1 ? 2 : 0) | (k.signal === -1 ? 4 : 0) | (k.d.on ? 16 : 0), r3(k.d.groundPitch), r3(k.d.groundRoll)])];
  }
  D.leads = () => Boolean(lead);
  D.lead = (id) => (D.leading = play(id));
  async function play(id) {
    if (lead || !D.on) return;
    n = L.doc.scene.n; lead = { id, list: null }; out = []; pid = 0; props.clear(); whole();
    try { if (g.w.done.includes(id) || g.story.next()?.id !== id) await g.story.replay(id); else await g.story.from(id); } finally { if (lead) { lead = null; if (L.doc.scene?.n === n) D.act({ do: 'end-scene', n }); } }
  }

  // ── the one beside ──
  const trail = []; let bar = null, last = null, seen = null;
  const eye = [0, 0, 0], look = [0, 0, 0];
  function follow() {
    const s = L.doc.scene; if (!s || s.lead === L.role || D.watch || !D.on) return;
    n = s.n; const era = g.era;
    g.leaveFree(); g.stopStory(); g.reset(); hud.visible(false);
    for (const a of Object.values(g.actors)) { a.follow = null; a.space = 'away'; }
    const mine = new Map(), free = g.hold(); trail.length = 0; seen = null; last = null;
    const title = g.story.by(s.id)?.title ?? '';
    bar = h(`<div class="w-duobar" role="group" aria-label="فصل سوة"><b>${esc(`${D.name()} ${D.he('يلعب', 'تلعب')}: ${title}`)}</b><button type="button" class="w-b" data-d="hint" hidden>دز تلميح</button><button type="button" class="w-b" data-d="heart">قلب</button><button type="button" class="w-b" data-d="laugh">ضحكة</button><button type="button" class="w-b" data-d="chat">رسالة</button><button type="button" class="w-b" data-d="out">أطلع</button></div>`);
    hud.el.append(bar);
    let hints = [], given = 0;
    bar.addEventListener('click', (e) => { const k = e.target.closest('[data-d]')?.dataset.d; if (!k) return; sound.play('click'); if (k === 'out') return leaveSeat(); if (k === 'chat') return D.open?.('chat'); if (k === 'hint') { const t = hints[Math.min(given++, hints.length - 1)]; if (t) (L.scene(n, [['h', t]]), hud.toast(`اندز: ${t}`, '', 2600)); return; } L.scene(n, [['r', k]]); });
    const leaveSeat = async () => { if (!D.watch) return; stop(); await g.free({ from: 'menu' }); };
    D.watch = { stop, look, get n() { return n; } };
    function stop() { if (!D.watch) return; D.watch = null; for (const a of Object.values(g.actors)) (a.remote = null), (a.h.look = null); for (const c of Object.values(g.cars)) c.remote = null; for (const p of mine.values()) p.remove?.(); mine.clear(); bar?.remove(); bar = null; hud.closeTalk(); hud.bars(false); hud.setGoal(null); hud.fade(false, 300); hud.visible(true); if (g.indoors) { g.setSpace(null); g.house.close(); } if (era === g.era) free(); else g.busy = 0; }
    // the picture, a moment behind
    const at = () => { const t = L.now() - 320; let i = trail.length - 1; while (i > 0 && trail[i][1] > t) i--; const a = trail[i], b = trail[i + 1] ?? a; return a ? [a, b, b === a ? 0 : Math.min(1, Math.max(0, (t - a[1]) / Math.max(1, b[1] - a[1])))] : null; };
    const person = (a, dt) => {
      const s2 = at(); if (!s2) return; const B = s2[1][6].find((x) => x[0] === a.id), A = s2[0][6].find((x) => x[0] === a.id) ?? B, k = s2[2];
      if (!B || !(B[9] & 2) && !B[7]) { if (a.car) g.leaveNow(a.id); a.space = 'away'; a.root.visible = false; return; }
      a.space = g.space.name;
      const car = B[7] ? g.cars[B[7]] : null;
      if (a.car && a.car !== car) g.leaveNow(a.id);
      if (car && !a.car) { if (a.kind === 'human') g.seatNow(a.id, car, B[8] || 'front'); else g.dogIn(a.id, car); }
      if (a.kind === 'human') { a.h.feel(B[10] || {}); a.h.talk(Boolean(B[9] & 1)); if (B[11] && !a.h.state.gesture) a.h.gesture(B[11]); }
      if (a.car) { a.h.update(dt, { wheel: a.seat === 'driver' ? a.car.d.steer * 2.2 : 0 }); a.root.visible = true; return; }
      const far = Math.hypot(A[1] - B[1], A[3] - B[3]) > 5; a.x = far ? B[1] : mix(A[1], B[1], k); a.y = far ? B[2] : mix(A[2], B[2], k); a.z = far ? B[3] : mix(A[3], B[3], k);
      const yaw = wrap(A[4] + wrap(B[4] - A[4]) * k); a.turn = mix(a.turn, wrap(yaw - a.yaw) / Math.max(dt, 1e-3), 0.25); a.yaw = yaw; a.v = a.real = mix(A[5], B[5], k);
      if (a.kind === 'human') { if (a.h.state.pose !== B[6]) a.h.pose(B[6], { time: 0.4 }); } else if (a.h.state.stance !== B[6]) a.h.stance(B[6]);
      a.root.position.set(a.x, a.y, a.z); a.root.rotation.set(0, a.yaw, 0); a.root.visible = true;
      if (B[6] === 'stand') g.tread(a, dt); else a.h.update(dt, {});
    };
    const wheels = (c) => { const s2 = at(); if (!s2) return; const B = s2[1][7].find((x) => x[0] === c.id), A = s2[0][7].find((x) => x[0] === c.id) ?? B, k = s2[2], d = c.d; c.root.visible = Boolean(B); if (!B) return; const far = Math.hypot(A[1] - B[1], A[3] - B[3]) > 30, m = (i) => (far ? B[i] : mix(A[i], B[i], k)); Object.assign(d, { x: m(1), y: m(2), z: m(3), yaw: wrap(A[4] + wrap(B[4] - A[4]) * (far ? 1 : k)), v: m(5), steer: m(6), groundPitch: m(8), groundRoll: m(9), on: Boolean(B[7] & 16), rpm: 900 + Math.abs(m(5)) * 130 }); c.lamps = Boolean(B[7] & 1); c.signal = B[7] & 2 ? 1 : B[7] & 4 ? -1 : 0; };
    D.show = (e) => {
      const [k, ...v] = e;
      if (k === 'w') { trail.push(e); if (trail.length > 20) trail.shift(); if (!seen) { const [, , sp, , , c] = e; if (sp === 'home') { g.house.open(); g.setSpace(g.house); } else g.settle(c[3], c[5]); for (let i = 0; i < 3; i++) (eye[i] = c[i]), (look[i] = c[i + 3]); cam.shot({ from: () => eye, look: () => look, fov: c[6] }, { ease: 0 }); cam.cut(); } seen = e; return; }
      if (k === 'a') { if (!g.actors[v[0]]) load0(v[0], v[1]).catch(() => {}); return; }
      if (k === 'k') { if (!g.cars[v[0]]) car0(v[0], v[1]).catch(() => {}); return; }
      if (k === '+') { mine.get(v[0])?.remove(); try { mine.set(v[0], prop0(v[1], { ...v[2] })); } catch { /* not something this version has */ } return; }
      if (k === '=') return mine.get(v[0])?.set(v[1]); if (k === '>') return mine.get(v[0])?.move(v[1], v[2], v[3]); if (k === '-') { mine.get(v[0])?.remove(); return mine.delete(v[0]); }
      if (k === 'l') { hud.closeTalk(); hud.line(v[0], v[1]).catch?.(() => {}); return; }
      if (k === 's') return hud.subtitle(v[0], v[1], v[2]); if (k === 'c') return void hud.card(v[0]); if (k === 'e') return hud.closeTalk(); if (k === 'b') return hud.bars(Boolean(v[0])); if (k === 'f') return void hud.fade(Boolean(v[0]), v[1]);
      if (k === 'g') { hints = v[0]?.h ?? []; given = 0; bar.querySelector('[data-d="hint"]').hidden = !hints.length; if (v[0]) hud.toast(v[0].t, '', 4200); return; }
      if (k === 'o') { hud.closeTalk(); hud.options(v[0], `${v[1] ? `${v[1]} ` : ''}(شنو رأيك؟ القرار ل${D.name()})`).then((i) => { if (i >= 0 && D.watch) { L.scene(n, [['v', i]]); hud.endTalk(); hud.toast('وصل رأيك.', '', 1600); } }); last = v[0]; return; }
      if (k === 'p') { hud.closeTalk(); if (last?.[v[0]]) hud.toast(`${D.name()} ${D.he('اختار', 'اختارت')}: ${last[v[0]]}`, 'good', 3200); last = null; }
    };
    const off = g.each(() => {
      if (!D.watch) return off();
      const s2 = at(); if (!s2) return; const [A, B, k] = s2, far = Math.hypot(A[5][0] - B[5][0], A[5][2] - B[5][2]) > 4;
      for (let i = 0; i < 3; i++) (eye[i] = far ? B[5][i] : mix(A[5][i], B[5][i], k)), (look[i] = far ? B[5][i + 3] : mix(A[5][i + 3], B[5][i + 3], k));
      if (Math.abs((D.watch.fov ?? 0) - B[5][6]) > 0.4) { D.watch.fov = B[5][6]; cam.shot({ from: () => eye, look: () => look, fov: B[5][6] }, { ease: 0 }); }
      const home = B[2] === 'home'; if (home !== g.indoors) { if (home) { g.house.open(); g.setSpace(g.house); } else { g.setSpace(null); g.house.close(); g.settle(look[0], look[2]); } }
      sky.setHour(B[3]); if (sky.state.name !== B[4]) sky.setWeather(B[4], { now: true });
      for (const a of Object.values(g.actors)) a.remote = person; for (const c of Object.values(g.cars)) if (!c.show) c.remote = wheels;
    });
    L.scene(n, [['hi']]);
  }
  D.follow = follow;
  /** A chapter both said yes to begins once both are here and free, whoever arrived last; each is taken into it once. */
  let past = 0;
  D.join = () => {
    const s = L.doc.scene; if (!s || s.n === past || lead || D.watch || D.arriving || g.busy || !D.there()) return;
    const mine = s.lead === L.role; past = s.n;
    if (!mine) return follow();
    if (L.now() - s.at > 30 * 60000) return void D.act({ do: 'end-scene', n: s.n }); // agreed on long ago and forgotten
    g.safe(D.lead(s.id));
  };

  // ── the wire ──
  g.each((dt) => {
    if (!lead) return;
    beat -= dt; if (beat > 0) return; beat = 0.1;
    if (g.running) out.push(picture());
    // small enough for one letter to the room; what does not fit goes in the next
    let bag = [], size = 2; while (out.length) { const z = JSON.stringify(out[0]).length + 1; if (bag.length && (size + z > 7600 || bag.length >= 60)) { L.scene(n, bag); bag = []; size = 2; } bag.push(out.shift()); size += z; }
    if (bag.length) L.scene(n, bag);
  });
  L.on('sc', (m) => {
    if (m.n !== n || !Array.isArray(m.e)) return;
    if (D.watch) { for (const e of m.e) { try { D.show(e); } catch (x) { console.error('[winter] beside', x); } } return; }
    if (!lead) return;
    for (const [k, v] of m.e) {
      if (k === 'hi') { whole(); hud.toast(`${D.name()} ${D.he('يمچ بهالفصل', 'يمك بهالفصل')}.`, 'good', 3000); }
      if (k === 'v' && lead.list?.[v]) { hud.toast(`${D.name()}: «${lead.list[v]}»`, 'good', 4200); const b = hud.el.querySelectorAll('.w-opt')[v]; b?.classList.add('is-theirs'); }
      if (k === 'h' && typeof v === 'string') hud.toast(`${D.name()}: ${v.slice(0, 200)}`, 'hint', 6500);
      if (k === 'r') hud.subtitle('', v === 'heart' ? `${D.name()} ${D.he('دز', 'دزت')} قلب.` : `${D.name()} ${D.he('ضحك', 'ضحكت')}.`, 1800);
    }
  });
  L.on('doc', () => {
    if (!D.on) return;
    const s = L.doc.scene;
    if (D.watch && (!s || s.n !== n)) { D.watch.stop(); hud.toast('خلص الفصل. رجعنا للقرية.', 'good', 3000); if (!g.dead && !g.inMenu) g.safe(g.free({ from: 'menu' })); }
  });
  L.on('ready', () => { if (D.watch && L.doc.scene?.n === n) L.scene(n, [['hi']]); });
  /** What may be proposed: what this one has played, and what comes next. */
  D.chapters = () => g.story.SCENES.filter((s) => g.w.done.includes(s.id) || g.story.next()?.id === s.id).map((s) => ({ id: s.id, title: s.title, how: HOW[TOGETHER[s.id] ?? 'beside'], next: !g.w.done.includes(s.id) }));
}
