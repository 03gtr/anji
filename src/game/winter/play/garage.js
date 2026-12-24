/**
 * The garage as something to do: walk round the six cars, open them, sit in them, hear them, dress them, compare them, and
 * take one out. `g.w.ride` is the car Ryan takes out; Zefiro is always there for the story, which is told with it.
 */
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { BAYS, DOOR, createGarage } from '../world/garage.js';
import { CARS } from '../vehicles/drive.js';
import { BARS, FLEET, INFO, RIMS, SEAMS, bars, measure } from '../vehicles/fleet.js';
import { num } from '../ui/hud.js';
import { esc } from '../../ui/dom.js';
import { openSheet } from '../ui/papers.js';

const show = (id) => `show:${id}`;
const one = (v) => num(Math.round(v * 10) / 10);

export function addGarage(g) {
  const { hud, sound, cam } = g;
  const cars = () => FLEET.map((id) => g.cars[show(id)]).filter(Boolean);
  const room = createGarage(g, () => cars().map((c) => c.solid));
  let offs = [], open = null;
  const shut = () => { offs.forEach((f) => f()); offs = []; open?.close(); open = null; for (const id of FLEET) if (g.cars[show(id)]) g.unloadCar(show(id)); room.close(); };

  // ── the car he takes out ──
  /** Which of the collection stands outside now. */
  g.out = 'zefiro';
  /** Brings one car out and puts the one before it away. Its place is where it was left, or by the garden. */
  g.takeOut = async (id = g.w.ride) => {
    if (id !== 'zefiro' && !g.cars[id]) {
      try { await g.loadCar(id); } catch (e) { console.error('[winter]', id, e); hud.toast(`${CARS[id].name} ما گدرت تطلع هسه. خذوا زفيرو.`, 'hint', 4000); id = 'zefiro'; }
      if (g.dead) return id;
      if (id !== 'zefiro') { if (g.w.cars[id]) g.putCar(id, ...g.w.cars[id]); else g.park(id, 'garden', { shift: 9 }); }
    }
    for (const x of FLEET) if (g.cars[x]) { const on = x === id; if (on !== g.cars[x].root.visible && !on) g.cars[x].d.on = false; g.cars[x].root.visible = on; }
    for (const x of FLEET) if (x !== id && x !== 'zefiro' && g.cars[x]) { g.w.cars[x] = [g.cars[x].d.x, g.cars[x].d.z, g.cars[x].d.yaw]; g.unloadCar(x); }
    g.out = id;
    return id;
  };
  /** The story, the trips and the opening menu are Zefiro's. */
  g.putAway = () => { for (const x of FLEET) if (g.cars[x]) g.cars[x].root.visible = x === 'zefiro'; g.out = 'zefiro'; };

  // ── in and out ──
  const me = () => g.who, mate = () => (g.who === 'ryan' ? 'anji' : 'ryan');
  async function enter() {
    if (g.indoors) return;
    sound.play('house');
    let missing = 0;
    await g.black(async () => {
      if (g.me.car) { await g.leave(me(), { quick: true }); const m = g.actors[mate()]; if (m.car) g.leaveNow(mate()); }
      if (g.out !== 'zefiro' || g.dist(me(), 'garden') < 60) g.park(g.out, 'garden', { shift: 9 });
      room.open(); g.setSpace(room);
      const P = (x, z) => room.at(DOOR[0] + x, DOOR[1] + z);
      g.put(me(), ...P(2.2, 0), Math.PI / 2);
      if (g.together) { g.put(mate(), ...P(1.8, 1.1), Math.PI / 2); g.actors[mate()].follow = { of: me(), side: 0.95, back: 0.55, gap: 1.9 }; }
      for (const [i, d] of ['snooki', 'husky'].entries()) if (g.actors[d].follow || g.actors[d].waits) { g.put(d, ...P(1.6, -1 - i * 0.7), Math.PI / 2); g.dogFollow(d); }
      cam.mode('walk', { time: 0 }); cam.recentre(Math.PI / 2);
      for (const id of FLEET) {
        try {
          const c = await g.loadCar(show(id), { from: id }), [x, z, yaw] = BAYS[id];
          if (g.dead) return;
          c.show = true; c.d.place(room.X + x, room.Z + z, yaw); c.d.y = 0;
        } catch (e) { missing++; console.error('[winter]', id, e); }
      }
      cam.state.dist = 3; cam.state.pitch = 0.1;
    });
    if (missing) hud.toast(`${num(missing)} من السيارات ما نفتحت. جرّبوا بعدين.`, 'hint', 4000);
    install();
    sound.song('warm');
    if (!g.w.seen.includes('garage')) { g.w.seen.push('garage'); hud.toast('تقرّب من أي سيارة حتى تفتح لوحتها.', 'hint', 5000); g.save(); }
  }
  async function exit() {
    sound.play('house');
    await g.black(async () => {
      const G = SITES.garden, cast = { [me()]: [13, -6.2, 0], ...(g.together ? { [mate()]: [14.1, -6.6, 0] } : {}) };
      shut(); g.setSpace(null); g.settle(G.x, G.z);
      for (const [id, [x, z, yaw]] of Object.entries(cast)) g.putAt(id, 'garden', x, z, yaw);
      for (const [i, d] of ['snooki', 'husky'].entries()) if (g.actors[d].space === 'garage') { g.putAt(d, 'garden', 11.6 - i * 0.8, -5.6, 0); g.dogFollow(d); }
      await g.takeOut();
      g.refresh(); cam.mode('walk', { time: 0 }); cam.recentre(g.me.yaw);
    });
    g.save();
  }
  /** Out through the wide door and onto the road, in this car. */
  async function driveOut(id) {
    const two = g.together;
    g.w.ride = id;
    await g.black(async () => {
      if (g.me.car) await g.leave(me(), { quick: true });
      const G = SITES.garden;
      shut(); g.setSpace(null); g.settle(G.x, G.z);
      delete g.w.cars[id];
      await g.takeOut(id);
      g.park(g.out, 'garden', { shift: 9 });
      const c = g.cars[g.out];
      for (const [i, d] of ['snooki', 'husky'].entries()) if (g.actors[d].space === 'garage' || g.actors[d].follow || g.actors[d].waits) { g.put(d, c.d.x + 2 + i, c.d.z + 1, 0); g.dogFollow(d); }
      g.put(me(), c.d.x + 1.8, c.d.z, 0); if (two) g.put(mate(), c.d.x - 1.8, c.d.z, 0);
      await g.enter(me(), g.out, 'driver', { quick: true });
      if (two) await g.enter(mate(), g.out, 'front', { quick: true });
      g.refresh();
    });
    sound.play('starter');
    hud.toast(`${CARS[id].name}. ${INFO[id].drive}`, '', 4200);
    g.save();
  }

  function install() {
    offs.forEach((f) => f());
    offs = [];
    const T = (t) => offs.push(g.thing({ space: 'garage', ...t }));
    T({ id: 'g-out', at: room.at(...DOOR), r: 1.3, label: 'اطلع للحديقة', act: () => g.safe(exit()) });
    for (const id of FLEET) {
      const c = g.cars[show(id)];
      if (!c) continue;
      T({ id: `g-${id}`, at: () => [c.d.x, c.d.z], r: 3.1, label: () => `شوف ${CARS[id].name}`, act: () => panel(id) });
      T({ id: `g-in-${id}`, car: true, at: () => (g.me.car === c ? g.pos(me()) : null), r: 9, label: 'لوحة السيارة', act: () => panel(id) });
    }
  }

  // ── the panel: the car stays in view beside it, and turns under the finger ──
  function panel(id, other = null) {
    const c = g.cars[show(id)], m = c.m, w = g.w, I = INFO[id], up = m.spec.up;
    const seated = () => g.me.car === c;
    let a = Math.atan2(g.pos(me())[0] - c.d.x, g.pos(me())[1] - c.d.z), turn = 0, drag = null;
    const look = () => ({ rim: w.look[id]?.rim ?? I.rim, seam: w.look[id]?.seam ?? I.seam });
    const swatch = (k, list, now) => `<div class="w-swatches" role="group">${list.map(([v, hex, n]) => `<button type="button" class="${now === v ? 'is-on' : ''}" data-${k}="${v}" aria-pressed="${now === v}" aria-label="${n}" title="${n}"><i style="background:${hex}"></i></button>`).join('')}</div>`;
    const spec = () => {
      const M = measure(id), B = bars(id), O = other && bars(other), P = other && measure(other), two = (k, f) => `${f(M[k])}${P ? ` <em>${f(P[k])}</em>` : ''}`;
      return `<div class="w-spec">${Object.entries(BARS).map(([k, t]) => `<div><span>${t}</span><b><i style="inline-size:${Math.round(B[k] * 100)}%"></i>${O ? `<u style="inline-size:${Math.round(O[k] * 100)}%"></u>` : ''}</b></div>`).join('')}</div>
        <dl class="w-facts"><div><dt>من الوگفة لـ${num(60)}</dt><dd>${two('to60', (v) => `${one(v)} ث`)}</dd></div><div><dt>أقصى سرعة</dt><dd>${two('top', (v) => `${num(Math.round(v))} كم`)}</dd></div><div><dt>بريك من ${num(100)}</dt><dd>${two('stop', (v) => `${num(Math.round(v))} م`)}</dd></div><div><dt>مشت وياك</dt><dd>${one(w.km[id])} كم</dd></div></dl>
        <label class="w-cmp"><span>قارنها ويا</span><select data-cmp><option value="">—</option>${FLEET.filter((x) => x !== id).map((x) => `<option value="${x}" ${x === other ? 'selected' : ''}>${esc(CARS[x].name)}</option>`).join('')}</select></label>`;
    };
    const B = (k, t, o = {}) => `<button type="button" class="w-b ${o.main ? 'is-main' : ''} ${o.on ? 'is-on' : ''}" data-g="${k}" ${o.on === undefined ? '' : `aria-pressed="${o.on}"`} ${o.first ? 'data-first' : ''}>${t}</button>`;
    const body = () => `<div class="w-bay"><div class="w-head"><div><h2>${esc(CARS[id].name)}</h2><small>${esc(I.type)}</small></div><button type="button" class="w-b" data-g="x">رجوع</button></div>
      <p>${esc(I.line)} ${esc(I.drive)}</p>
      <div class="w-row">${B('go', 'اطلع بيها للشارع', { main: true, first: true })}${B('mine', w.ride === id ? 'هاي سيارتك، تنتظرك برّه' : 'خليها سيارتي', { on: w.ride === id })}</div>
      <div class="w-row">${B('sit', seated() ? 'انزل' : 'اگعد بيها')}${B('engine', c.d.on ? 'طفّيها' : 'شغّلها', { on: c.d.on })}${B('rev', 'دوسة بنزين')}${seated() ? B('view', cam.state.mode === 'cockpit' ? 'من برّه' : 'من جوّه') : B('doors', m.doors.driver.to ? 'سد الأبواب' : 'افتح الأبواب', { on: Boolean(m.doors.driver.to) })}${B('lamps', 'الأضوية', { on: c.lamps })}</div>
      <h3 class="w-h">اللون</h3>${swatch('c', I.paint.map(([h, n]) => [h, h, n]), w.colour[id])}
      <h3 class="w-h">الجنوط</h3>${swatch('rim', Object.entries(RIMS).map(([k, [h, n]]) => [k, h, n]), look().rim)}
      <h3 class="w-h">خياطة المقصورة</h3>${swatch('seam', Object.entries(SEAMS).map(([k, [h, n]]) => [k, h, n]), look().seam)}
      <h3 class="w-h">بأرقام هاي اللعبة</h3>${spec()}</div>`;
    const s = openSheet(g, body(), { cls: 'w-beside', title: CARS[id].name, onClose: () => { stop(); removeEventListener('resize', turned); open = null; g.show(me(), true); if (seated()) seatView(); else cam.mode('walk', { yaw: g.me.yaw, time: 0.5 }); g.save(); } });
    open = s;
    // the view: round the car, leaving the panel's side of the screen empty
    const view = () => {
      const upright = g.stage.height > g.stage.width, r = (upright ? 8.6 : 6.6) + Math.max(0, m.spec.front - 2.3) * 1.2, k = upright ? 0 : 1.35;
      const eye = () => [Math.min(room.X + 12.3, Math.max(room.X - 12.3, c.d.x + Math.sin(a) * r)), 1.65 + up * 0.5, Math.min(room.Z + 8.4, Math.max(room.Z - 8.4, c.d.z + Math.cos(a) * r))];
      const aim = () => [c.d.x - Math.cos(a) * -k, upright ? -1.9 : 0.72 + up * 0.5, c.d.z + Math.sin(a) * -k];
      cam.shot({ from: eye, look: aim, fov: upright ? 62 : 48 }, { ease: 0.6 });
    };
    const seatView = () => cam.mode(g.cockpit ? 'cockpit' : 'chase', { yaw: g.cockpit ? 0 : c.d.yaw, far: 5.6 });
    // whoever is looking is behind the eye, not in front of the car
    const frame = () => { g.show(me(), seated()); if (seated() && g.cockpit) seatView(); else view(); };
    const stop = g.each((dt) => { if (!drag) a += (turn || (g.calm() ? 0 : 0.09)) * dt; });
    const turned = () => frame();
    addEventListener('resize', turned);
    frame();
    const redo = (focus) => { const y = s.el.querySelector('.w-bay')?.scrollTop ?? 0; s.el.innerHTML = body(); s.el.querySelector('.w-bay').scrollTop = y; s.el.querySelector(focus)?.focus({ preventScroll: true }); };
    s.el.addEventListener('pointerdown', (e) => { if (e.target === s.el) { drag = e.clientX; s.el.setPointerCapture(e.pointerId); } });
    s.el.addEventListener('pointermove', (e) => { if (drag !== null) { a -= (e.clientX - drag) * 0.008; drag = e.clientX; } });
    for (const n of ['pointerup', 'pointercancel']) s.el.addEventListener(n, () => { drag = null; });
    s.el.addEventListener('keydown', (e) => { if (e.target.tagName !== 'SELECT' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { turn = e.key === 'ArrowLeft' ? -1.1 : 1.1; e.preventDefault(); } });
    s.el.addEventListener('keyup', () => { turn = 0; });
    s.el.addEventListener('change', (e) => { if (e.target.matches('[data-cmp]')) { other = e.target.value || null; redo('[data-cmp]'); } });
    let moving = false;
    s.el.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b || moving) return;
      const { g: k, c: hex, rim, seam } = b.dataset;
      if (hex) { w.colour[id] = hex; m.setColour(hex); sound.play('pick'); return redo(`[data-c="${hex}"]`); }
      if (rim || seam) { w.look[id] = { ...look(), ...(rim ? { rim } : { seam }) }; m.setLook(w.look[id]); sound.play('pick'); if (seam && !seated()) (m.door('driver', 1), m.door('front', 1)); return redo(rim ? `[data-rim="${rim}"]` : `[data-seam="${seam}"]`); }
      if (k === 'x') return s.close();
      if (k === 'go') { s.close(); return g.safe(driveOut(id)); }
      if (k === 'mine') { w.ride = id; sound.play('done'); }
      if (k === 'doors') { const to = m.doors.driver.to ? 0 : 1; m.door('driver', to); m.door('front', to); sound.play(to ? 'doorOpen' : 'door'); }
      if (k === 'lamps') { c.lamps = !c.lamps; sound.play('click'); }
      if (k === 'engine') start(c, !c.d.on);
      if (k === 'rev') { if (!c.d.on) start(c, true); c.rev = 0.75; }
      if (k === 'view') { g.cockpit = !g.cockpit; sound.play('click'); frame(); }
      if (k === 'sit') {
        moving = true;
        try { if (seated()) await g.leave(me(), { quick: true }); else { m.door('driver', 0, true); if (g.me.car) await g.leave(me(), { quick: true }); await g.enter(me(), show(id), 'driver', { quick: true }); g.cockpit = true; sound.play('door'); } } catch { return; } finally { moving = false; }
        if (!g.cars[show(id)] || !s.el.isConnected) return;
        frame();
      }
      redo(`[data-g="${k}"]`);
    });
  }
  function start(c, on) { c.d.on = on; if (on) sound.play('starter'); else sound.engineOff(c.from); }

  g.garage = { enter: () => g.safe(enter()), exit: () => g.safe(exit()), driveOut: (id) => g.safe(driveOut(id)), panel, room, shut, get open() { return room.isOpen; } };
}
