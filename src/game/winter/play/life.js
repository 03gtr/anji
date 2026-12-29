/** Everyday life: the cast, the cars, the dogs, saving, the hour and the weather, and going from place to place. */
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { height } from '../world/terrain.js';
import { VEHICLES } from '../vehicles/fleet.js';
import { CARS } from '../vehicles/drive.js';
import { Stopped } from './core.js';
import { addProps } from '../world/props.js';
import { createHome, gardenDressing } from '../world/home.js';
import { world } from '../engine/materials.js';

const OWNER = { snooki: 'ryan', husky: 'anji' };
export async function addLife(g, at = () => {}) {
  const { controls, cam, hud, sound, sky } = g;
  g.dogsOf = (id) => Object.keys(OWNER).filter((d) => OWNER[d] === id && g.actors[d]?.follow?.of === id);
  const steps = [() => g.load('ryan'), () => g.load('anji'), () => g.loadDog('snooki'), () => g.loadDog('husky'), () => g.loadCar('zefiro'), () => g.loadCar('hers')];
  let n = 0;
  for (const s of steps) { await s(); at(20 + (++n / steps.length) * 45); if (g.dead) return; }
  addProps(g);

  // ── the house: a space of its own behind the garden's blue door ──
  const house = (g.house = createHome(g));
  g.goIn = (cast) => { house.open(); g.setSpace(house); for (const [id, [x, z, yaw = 0]] of Object.entries(cast)) g.put(id, house.X + x, house.Z + z, yaw); g.lampsNow?.(); };
  g.goOut = (cast = {}) => { g.setSpace(null); g.settle(SITES.garden.x, SITES.garden.z); for (const [id, [x, z, yaw = 0]] of Object.entries(cast)) g.putAt(id, 'garden', x, z, yaw); house.close(); };
  /** What she chose for the outside, as one mesh in the garden's own frame. */
  let dress = null;
  g.redress = () => { dress?.remove(); const s = SITES.garden, has = Object.values(g.w.home).some(Boolean); dress = has || g.w.done.includes('here') ? g.build((b) => gardenDressing(b, { ...g.w.home, lantern: g.w.done.includes('here') }), { x: s.x, z: s.z, yaw: s.yaw, y: g.space === house ? undefined : g.cells ? height(s.x, s.z) : 0 }) : null; house.redress(); };
  g.dressing = () => dress;
  /** Everything a scene may have changed, put back. */
  g.reset = () => {
    sky.dream = null; hud.el.classList.remove('is-dream', 'is-asleep'); g.asleep = false; g.moving = null; g.phone?.close();
    g.setSpace(null); house.close(); g.garage?.shut(); g.putAway?.();
    g.pace = 1; g.dark = false; g.torch = false; world.uPower.value = 1; g.mayDrive = null; g.mayLeave = null; g.onWhistle = null;
    sky.setRate(0); g.unloadCar('van'); g.hang?.(); for (const id of ['jojo', 'hanna', 'salam', 'sarkis']) g.unload(id);
    if (g.me?.car) { g.leaveNow(g.who); controls.driving = false; hud.drive(false); }
    for (const c of Object.values(g.cars)) (c.root.visible = !VEHICLES.includes(c.id) || c.id === 'zefiro' || c.id === 'hers'), (c.ai = null), (c.lamps = false), (c.signal = 0), (c.d.on = false), sound.engineOff(c.from);
    for (const a of Object.values(g.actors)) { if (a.car) g.leaveNow(a.id); a.space = 'world'; a.still = false; a.waits = false; a.aim = null; a.goal = null; a.hidden = false; a.follow = null; if (a.kind === 'human') { a.h.pose('stand', { time: 0.01 }); a.h.feel({}); a.h.talk(false); a.h.lookAt(null); } }
    g.dogFollow('snooki'); g.dogFollow('husky');
  };

  g.actors.snooki.h.mood(0.35); g.actors.husky.h.mood(0.7);

  // ── saving ──
  let warned = false, dirty = 0;
  g.save = ({ loud = false } = {}) => {
    if (!g.keepsake) return { ok: true };
    const w = g.w;
    w.hour = sky.state.hour; w.weather = sky.state.name; w.who = g.who;
    if (!g.indoors) for (const [id, a] of Object.entries(g.actors)) if (['ryan', 'anji'].includes(id)) { const d = a.car?.d; if (d && !a.car.show) w.at[id] = [d.x + Math.cos(d.yaw) * 1.9, d.z - Math.sin(d.yaw) * 1.9, d.yaw]; else if (!d && a.space === 'world') w.at[id] = [a.x, a.z, a.yaw]; }
    for (const c of Object.values(g.cars)) if (!c.ai && c.root.visible && VEHICLES.includes(c.id)) w.cars[c.id] = [c.d.x, c.d.z, c.d.yaw];
    const r = g.duo?.shelf ? g.duo.shelf(() => g.progress.save()) : g.progress.save(); // where she stands alone is kept apart from where the two of them are
    if (!r.ok && (loud || !warned)) { warned = true; hud.toast(r.error === 'other-tab' ? 'اللعبة مفتوحة بصفحة ثانية. هذي الصفحة ما راح تحفظ.' : r.error === 'quota' ? 'ماكو مكان كافي للحفظ على هذا الجهاز.' : 'الحفظ ما يشتغل على هذا المتصفح هسه.', 'hint', 7000); } else if (r.ok && loud) hud.toast('انحفظ', 'good', 1500);
    return r;
  };
  g.keepsake = false; // becomes true when a playthrough is really under way (not in the opening menu)
  g.each((dt) => { dirty += dt; if (dirty > 20 && !g.busy) (dirty = 0), g.save(); });
  const hide = () => { if (document.hidden) { g.save(); sound.suspend(true); } else if (!g.present?.on) sound.suspend(false); }; // not under her film: it has its own sound (play/present.js)
  document.addEventListener('visibilitychange', hide);
  globalThis.addEventListener('pagehide', hide);

  // ── cars: getting in ──
  for (const id of VEHICLES) {
    g.thing({ id: `car:${id}`, r: 3.3, at: () => { const c = g.cars[id]; return c?.root.visible && !c.ai && !c.driver ? [c.d.x, c.d.z] : null; }, when: () => g.mayDrive?.(id) !== false, label: () => `اركب ${CARS[id].name}`, act: () => g.enter(g.who, id) });
  }
  g.thing({ id: 'car:out', car: true, r: 99, at: () => g.pos(g.who), when: () => g.car && Math.abs(g.car.d.v) < 1.2 && g.mayLeave?.() !== false, label: 'انزل من السيارة', act: () => g.leave() });
  controls.on('camera', () => { if (g.busy || !g.me?.car) return; g.cockpit = !g.cockpit; g.chase(g.me.car); });
  controls.on('lights', () => { if (g.car) (g.car.lamps = !g.car.lamps), sound.play('click'); else if (!g.busy) (g.torch = !g.torch), sound.play('click'); });
  controls.on('left-signal', () => { if (g.car) g.car.signal = g.car.signal === 1 ? 0 : 1; });
  controls.on('right-signal', () => { if (g.car) g.car.signal = g.car.signal === -1 ? 0 : -1; });
  controls.on('recentre', () => cam.recentre(g.car ? g.car.d.yaw : g.me.yaw));
  controls.on('act', () => g.act());

  // ── the dogs, on their own time: each is somebody ──
  const follow = (id) => { const a = g.actors[id]; a.follow = { of: OWNER[id], side: id === 'snooki' ? 0.85 : -0.9, back: id === 'snooki' ? 0.5 : 1.1, gap: id === 'snooki' ? 1.2 : 2 }; a.trick = null; a.h.stance('stand'); };
  g.dogFollow = (id) => { g.actors[id].waits = false; follow(id); };
  // a dog that was left behind for want of a seat gets up when its people are back
  g.each(() => { for (const id of Object.keys(OWNER)) { const a = g.actors[id]; if (a.waits && !a.car && !g.me?.car && a.space === g.space.name && g.dist(id, g.who) < 13) g.dogFollow(id); } });
  g.dogStay = (id, stance = 'sit') => { const a = g.actors[id]; a.follow = null; a.goal = null; a.h.stance(stance); a.stay = stance; };
  for (const id of Object.keys(OWNER)) {
    const a = g.actors[id], calmDog = id === 'snooki';
    a.think = 2;
    g.each((dt) => {
      if (a.car || a.trick || !a.root.visible || g.paused) return;
      const o = g.actors[OWNER[id]], me = g.me, d = g.dist(id, g.who);
      a.h.lookAt(d < 6 && !a.sniffing ? g.headOf(g.who) : null);
      a.h.mood(Math.min(1, (calmDog ? 0.25 : 0.55) + (d < 2.4 ? 0.4 : 0) + (me.v > 2.5 ? 0.25 : 0)));
      if (a.v > 0.1) { if (a.h.state.stance !== 'stand') a.h.stance('stand'); a.think = calmDog ? 2.5 : 1.3; return; }
      if (!a.follow) return;
      a.think -= dt;
      if (a.think > 0) return;
      // what a dog does when its person stands still
      const r = Math.random(), long = a.idle > 14;
      a.sniffing = false;
      const pick = calmDog ? (long && r < 0.5 ? 'lie' : r < 0.55 ? 'sit' : r < 0.75 ? 'sniff' : 'stand') : r < 0.3 ? 'sniff' : r < 0.5 ? 'sit' : r < 0.68 ? 'bow' : r < 0.76 ? 'shake' : long && r < 0.86 ? 'lie' : 'stand';
      a.h.stance(pick); a.sniffing = pick === 'sniff';
      a.think = { shake: 1, bow: 2.2, sniff: 3 }[pick] ?? 4 + Math.random() * 6;
      if (pick === 'bow' && Math.random() < 0.6 && d < 12) (a.h.bark(), sound.play('bark', { deep: false }));
      void o;
    });
  }
  controls.on('dog', () => { if (g.busy || g.paused) return; sound.play('whistle'); for (const d of g.dogsOf(g.who)) { const a = g.actors[d]; a.h.stance('stand'); a.idle = 0; a.think = 5; a.follow.gap = 0.9; } g.onWhistle?.(); });

  // ── going somewhere without driving there: only home and back, and only behind a black screen in a story ──
  g.spot = (site, lx = 0, lz = 0) => local(SITES[site], lx, lz);
  /** Parks a car by a place's road, facing along it. */
  g.park = (id, site, { shift = 0, side = 1 } = {}) => { const s = SITES[site]; const nx = s.gate[0] - s.road[0], nz = s.gate[1] - s.road[1], l = Math.hypot(nx, nz) || 1; const hx = Math.sin(s.heading), hz = Math.cos(s.heading); const k = Math.max(0, l - 3.1) * side; const flip = (nx / l) * hz - (nz / l) * hx < 0 ? 0 : Math.PI; g.putCar(id, s.road[0] + (nx / l) * k + hx * shift, s.road[1] + (nz / l) * k + hz * shift, s.heading + flip); };
  g.time2 = (hour, weather, { now = true } = {}) => { if (hour !== null) sky.setHour(hour); if (weather) sky.setWeather(weather, { now }); };
  const old = g.dispose;
  g.dispose = () => { document.removeEventListener('visibilitychange', hide); globalThis.removeEventListener('pagehide', hide); old(); };
  g.safe = (p) => p.catch((e) => { if (!(e instanceof Stopped)) { console.error('[winter]', e); hud.toast('صار خلل صغير بهالمشهد، ورجعنا للعب.', 'hint'); g.stopStory(); } });

  // where everybody is when nothing says otherwise
  g.home = () => {
    const w = g.w;
    g.time2(w.hour, w.weather);
    g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 });
    for (const id of ['zefiro', 'hers']) if (w.cars[id]) g.putCar(id, ...w.cars[id]);
    g.putAt('ryan', 'garden', 1.2, 12, 0); g.putAt('anji', 'garden', -1.4, 11, 0.4);
    g.putAt('snooki', 'garden', 2.2, 11, 0); g.putAt('husky', 'garden', -2.6, 12, 0);
    follow('snooki'); follow('husky');
  };
}
