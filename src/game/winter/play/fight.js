/**
 * Play-fighting, as it is seen and felt: gloves, stars, a bar for each, and somebody across from you. The rules are in
 * play/spar.js. A bout is laid over the free world and never takes it away: the clock, the dogs and the other one go on, and
 * walking off, a chapter, a car, the menu or a broken line ends it at once. With the other player it begins only when both
 * said yes (duo/bouts.js).
 */
import { InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Shape, ShapeGeometry, SphereGeometry, Vector3, Color } from 'three';
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { PROPS } from '../world/props.js';
import { col, K } from '../world/batch.js';
import { num } from '../ui/hud.js';
import { h, esc } from '../../ui/dom.js';
import { LESSONS, MOVES, PARTNERS, POISE, SPARK, WIND, answered, begin, createFighter, createMind, holdOf, reaches, take, think, thrown, tick, wriggle } from './spar.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** What a move looks like, and for whom. */
export const LOOK = (k, who) => (k === 'special' ? (who === 'anji' ? 'pillow' : 'storm') : k);
export const GLAD = { ryan: 'champ', anji: 'twirl' };
export const WINS = 2; // times down
const WORDS = { jab: 'طگ!', cross: 'طاخ!', flourish: 'بوووم!', heavy: 'دووم!', special: 'إعصااار!', blocked: 'صدّة', perfect: 'بوگتها!', dodged: 'وشّ!', shove: 'يلا هناك!', swing: 'لفّة!', trip: 'وگعة!', shaken: 'فلت!' };
const PAL = ['#ffd45e', '#ff9d6b', '#fff3cf', '#9fd2ff'];

export function addFight(g) {
  const { hud, sound, cam, controls } = g;
  const F = (g.fight = { on: null, me: createFighter('me'), events: new Set() });
  /** A step aside of somebody the game moves: never into a wall. */
  g.each((dt) => { for (const o of Object.values(g.actors)) { const q = o.push2; if (!q) continue; const k = Math.exp(-6 * dt), x = o.x + q.x * dt, z = o.z + q.z * dt; if (o.car || Math.hypot(q.x, q.z) < 0.05) { o.push2 = null; continue; } if ([...g.space.solids(x, z)].every((s) => Math.hypot(s.x - x, s.z - z) > (s.r ?? Math.max(s.w, s.d) / 2) + 0.25)) { o.x = x; o.z = z; } q.x *= k; q.z *= k; } });
  const calm = () => g.calm?.() ?? false;
  const buzz = (g.buzz = (p) => { if (g.settings.get().vibration) try { globalThis.navigator?.vibrate?.(p); } catch { /* not here */ } });
  const tellAll = (e) => { for (const f of [...F.events]) f(e); };

  // ── stars, feathers and drops: one mesh for all of them ──
  const N = 48, bits = []; let sky = null; const m4 = new Matrix4(), o3 = new Object3D();
  const star = () => { const s = new Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.42 : 1, a = (i / 10) * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new ShapeGeometry(s); };
  const sparks = () => { if (!sky) { sky = new InstancedMesh(star(), new MeshBasicMaterial({ color: '#ffffff', side: 2, transparent: true, depthWrite: false, fog: false }), N); sky.frustumCulled = false; sky.count = 0; g.scene.add(sky); } return sky; };
  /** A handful of bits from a point. `kind`: 'star', 'snow' (white, heavy) or 'drop' (blue). */
  g.burst = (x, y, z, n = 9, kind = 'star') => {
    if (calm()) n = Math.ceil(n / 3);
    sparks();
    for (let i = 0; i < n; i++) { if (bits.length >= N) bits.shift(); const a = Math.random() * 6.28, s = 0.8 + Math.random() * 1.9; bits.push({ x, y, z, vx: Math.cos(a) * s, vy: 0.9 + Math.random() * 2.1, vz: Math.sin(a) * s, t: 0, life: 0.5 + Math.random() * 0.35, s: (kind === 'star' ? 0.075 : 0.045) * (0.7 + Math.random() * 0.7), g: kind === 'star' ? 3.4 : 8, spin: Math.random() * 9, c: kind === 'snow' ? '#f4f8ff' : kind === 'drop' ? '#8fc6f2' : PAL[i % PAL.length] }); }
  };
  const dizzy = new Map(); // who sees stars, until when
  const colour = new Color();
  g.each((dt) => {
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t >= b.life) { bits.splice(i, 1); continue; } b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
    for (const [a, until] of dizzy) if (g.time > until || (a.root && !a.root.visible)) dizzy.delete(a);
    if (!sky) return;
    let n = 0; const face = cam.state.yaw;
    const put = (x, y, z, s, r, c) => { if (n >= N) return; o3.position.set(x, y, z); o3.rotation.set(0, face + Math.PI, r); o3.scale.setScalar(s); o3.updateMatrix(); sky.setMatrixAt(n, m4.copy(o3.matrix)); sky.setColorAt(n, colour.set(c)); n++; };
    for (const b of bits) put(b.x, b.y, b.z, b.s * (1 - (b.t / b.life) ** 3), b.t * b.spin, b.c);
    for (const a of dizzy.keys()) { const p = a.h ? a.h.headBone.getWorldPosition(v) : v.set(a.x, a.y + 1.5, a.z); for (let i = 0; i < 4; i++) { const q = g.time * 4.2 + (i * Math.PI) / 2; put(p.x + Math.cos(q) * 0.24, p.y + 0.24 + Math.sin(g.time * 6 + i) * 0.025, p.z + Math.sin(q) * 0.24, 0.05, q, PAL[i]); } }
    sky.count = n; sky.instanceMatrix.needsUpdate = true; if (sky.instanceColor) sky.instanceColor.needsUpdate = true;
  });
  const v = new Vector3();

  // ── soft gloves ──
  const ball = new SphereGeometry(1, 14, 10), skins = {}, worn = new Map();
  const skin = (id) => (skins[id] ??= new MeshStandardMaterial({ color: id === 'anji' ? '#d2476a' : id === 'ryan' ? '#2f5fc4' : '#c8452f', roughness: 0.55 }));
  g.gloves = (id, on) => {
    const a = g.actors[id]; for (const m of worn.get(id) ?? []) m.removeFromParent(); worn.delete(id);
    if (!on || a?.kind !== 'human') return;
    worn.set(id, ['L', 'R'].map((s) => { const m = new Mesh(ball, skin(id)); m.scale.set(0.082, 0.098, 0.088); m.position.set(0, -0.075, 0.01); m.castShadow = g.stage.spec.shadows; a.h.hand(s).add(m); return m; }));
  };

  // ── the bar over it ──
  const bar = h(`<div class="w-bout" hidden role="group" aria-label="مباراة مزاح"><div class="w-bout-one" data-of="me"><b></b><i class="w-bout-p"><u></u></i><i class="w-bout-w"><u></u></i><span aria-hidden="true"></span></div><em class="w-bout-mid"></em><div class="w-bout-one" data-of="foe"><b></b><i class="w-bout-p"><u></u></i><span aria-hidden="true"></span></div><button type="button" class="w-ib w-bout-x" aria-label="أنهِ المباراة">×</button><p class="w-bout-say" role="status" aria-live="polite"></p></div>`);
  hud.hud.append(bar); const pop = h('<div class="w-bam" aria-hidden="true"></div>'); hud.hud.append(pop);
  const Q = (s) => bar.querySelector(s), W = {}; const write = (k, e, val, f) => { if (W[k] !== val) { W[k] = val; f(e, val); } };
  Q('.w-bout-x').addEventListener('click', () => { sound.play('click'); F.stop('quit'); });
  const width = (e, x) => { e.style.width = `${x}%`; }, text = (e, x) => { e.textContent = x; };
  const line = (t) => write('say', Q('.w-bout-say'), t, text);
  /** A word in the air where it happened. */
  const bam = (k, a, up = 1.5) => {
    if (calm() || !WORDS[k]) return; const p = v.set(a.x, a.y + up, a.z).project(g.stage.camera); if (p.z > 1) return;
    pop.textContent = WORDS[k]; pop.style.left = `${Math.max(12, Math.min(88, (p.x * 0.5 + 0.5) * 100))}%`; pop.style.top = `${Math.max(16, Math.min(70, (-p.y * 0.5 + 0.5) * 100))}%`; pop.classList.remove('is-on'); void pop.offsetWidth; pop.classList.add('is-on');
  };
  function draw() {
    const b = F.on, me = F.me; if (!b) return;
    write('mp', Q('[data-of=me] .w-bout-p u'), Math.round((me.poise / POISE) * 100), width); write('mw', Q('.w-bout-w u'), Math.round((me.wind / WIND) * 100), width);
    write('fp', Q('[data-of=foe] .w-bout-p u'), Math.round((b.foe.f.poise / POISE) * 100), width);
    write('spark', bar, me.spark >= SPARK, (e, x) => { e.classList.toggle('has-spark', x); hud.el.classList.toggle('has-spark', x); if (x) sound.play('glow', { n: 3 }); });
    write('md', Q('[data-of=me] span'), b.lesson ? '' : '●'.repeat(b.foe.f.downs), text); write('fd', Q('[data-of=foe] span'), b.lesson ? '' : '●'.repeat(me.downs), text);
  }

  // ── a body that is struck ──
  const shove = (a, dx, dz, s) => { const l = Math.hypot(dx, dz) || 1; a.push = { x: (dx / l) * s * 1.9, z: (dz / l) * s * 1.9 }; };
  /** Shows what a blow did to somebody: 'hit' | 'thrown' | 'blocked' | 'perfect' | 'dodged' | 'held'. `by`: whoever did it. */
  F.show = (a, by, move, r) => {
    const y = a.y + (move === 'heavy' || move === 'special' ? 1.3 : 1.15), mx = a.x + (by.x - a.x) * 0.25, mz = a.z + (by.z - a.z) * 0.25, mine = a === g.me;
    const G = (n) => a.h?.gesture(n);
    if (r.k === 'hit' || r.k === 'thrown') {
      const big = r.down || r.poise > 18; G(r.down || r.k === 'thrown' ? 'flop' : 'stagger'); a.h?.feel(r.down ? { browUp: 0.9, open: 0.5 } : { squint: 0.6, smile: 0.35, open: 0.2 });
      if (r.shove && (mine || a.puppet)) shove(a, a.x - by.x, a.z - by.z, r.shove);
      g.burst(mx, y, mz, big ? 16 : 8); if (a.puppet) g.burst(mx, y, mz, 6, 'snow'); sound.play('bonk', { v: big ? 1 : 0.6 }); bam(r.k === 'thrown' ? r.hold : move, a); if (r.down) dizzy.set(a, g.time + 1.3);
      if (big) cam.shake(mine ? 0.5 : 0.3); if (mine) buzz(big ? [30, 30, 50] : 22); else if (by === g.me) buzz(big ? 26 : 12);
    } else if (r.k === 'blocked') { sound.play('bonk', { v: 0.25 }); bam('blocked', a); if (r.shove && (mine || a.puppet)) shove(a, a.x - by.x, a.z - by.z, r.shove); if (mine) buzz(10); } else if (r.k === 'perfect') { g.burst(mx, y, mz, 12); sound.play('ring', { f: 880 }); bam('perfect', a); by.h?.gesture('stagger'); if (mine) buzz([12, 20, 12]); } else if (r.k === 'dodged') { sound.play('throw'); bam('dodged', a); } else if (r.k === 'held') G('wriggle');
  };

  // ── one's own hands ──
  const may = () => Boolean(g.me) && !g.busy && !g.paused && !g.me.car && !g.cinema && !g.dreams?.on && !g.asleep && !g.photoing && !g.tame && g.pace >= 1 && !['sit', 'crouch'].includes(g.me.h.state.pose) && !hud.sheets.childElementCount && (g.freeOn || Boolean(F.on));
  F.may = may;
  const steer = () => { const i = g.hands?.() ?? {}; return { x: i.x ?? 0, y: i.y ?? 0 }; };
  let grip = null, want = '', wantT = 0;
  const gone = (a) => !a || (a.root && !a.root.visible) || a.car || (a.space ?? 'world') !== g.space.name;
  function act(k) {
    if (!may()) return false;
    const me = F.me, a = g.me, foe = F.on?.foe;
    if (a.m.air || a.m.vault || a.m.state === 'tumble') return false;
    if (me.state === 'held') { if (wriggle(me)) { a.h.gesture('wriggle'); sound.play('throw'); bam('shaken', a); foe?.freed?.(); tellAll({ k: 'shaken' }); } return true; }
    const did = begin(me, k);
    if (!did) { if (me.no === 'busy' || me.no === 'rest') { want = k; wantT = 0.22; } else if (me.no === 'wind') { sound.play('wrong'); line(g.her(['خذ نفَس شوية', 'خذي نفَس شوية'])); } else if (me.no === 'spark') { sound.play('tick'); if (F.on) line('الشرار بعده ما امتلى'); else hud.toast('الخاصة تحتاج شرار: يمتلي بالمباراة.', 'hint', 2400); } return false; }
    a.h.gesture(LOOK(did, a.id)); const s = steer();
    if (did === 'dodge') {
      const y = cam.state.yaw, l = Math.hypot(s.x, s.y), dx = l > 0.2 ? Math.sin(y) * s.y - Math.cos(y) * s.x : -Math.sin(a.yaw), dz = l > 0.2 ? Math.cos(y) * s.y + Math.sin(y) * s.x : -Math.cos(a.yaw);
      a.push = { x: (dx / (Math.hypot(dx, dz) || 1)) * 6.6, z: (dz / (Math.hypot(dx, dz) || 1)) * 6.6 }; sound.play('throw');
    } else {
      grip = did === 'grab' ? holdOf(s.x, s.y) : null; const t = foe?.body ?? mark(MOVES[did].reach + 0.9);
      if (t) { const dx = t.x - a.x, dz = t.z - a.z, d = Math.hypot(dx, dz); if (Math.abs(wrap(Math.atan2(dx, dz) - a.yaw)) < 2.2) a.yaw = Math.atan2(dx, dz); if (d > 0.95) a.push = { x: (dx / d) * 3.4, z: (dz / d) * 3.4 }; }
      sound.play('throw');
    }
    foe?.sees?.(did); tellAll({ k: 'act', move: did });
    return true;
  }
  F.act = act;
  /** Whoever stands in front, outside a bout: it is never a blow for them. */
  function mark(r) { let best = null, bd = r; const a = g.me; for (const o of Object.values(g.actors)) { if (o === a || gone(o) || o.kind !== 'human') continue; const d = Math.hypot(o.x - a.x, o.z - a.z); if (d < bd && Math.abs(wrap(Math.atan2(o.x - a.x, o.z - a.z) - a.yaw)) < 1.1) { bd = d; best = o; } } return best; }
  const DODGY = ['ها ها، ما لگيتني!', 'هوووپ!', 'بعدك بطيء.', 'تريد مباراة؟ گول.'], DODGYF = ['ها ها، ما لگيتيني!', 'هوووپ!', 'بعدچ بطيئة.', 'تريدين مباراة؟ گولي.'];
  /** Swung at somebody who has not agreed to anything: they step aside, and laugh. */
  function aside(o) {
    if ((o.asideT ?? 0) > g.time) return; o.asideT = g.time + 1.6; const a = g.me, s = Math.random() < 0.5 ? 1 : -1, dx = Math.cos(a.yaw) * s, dz = -Math.sin(a.yaw) * s;
    if (o.remote) return; // theirs is moved by their own device
    o.h.gesture('dodge'); o.push2 = { x: dx * 3, z: dz * 3 }; bam('dodged', o); tellAll({ k: 'aside', who: o.id });
    if (['ryan', 'anji'].includes(o.id) && !g.duo?.on) { o.h.feel({ smile: 1, squint: 0.5 }); const l = g.who === 'anji' ? DODGYF : DODGY; hud.subtitle(g.names(o.id), l[Math.floor(Math.random() * l.length)], 1700); }
  }
  /** One's own blow has landed where it was going: did it reach, and what did it do? */
  function land(move) {
    const a = g.me, b = F.on;
    if (!b) { const o = mark(MOVES[move].reach); if (o) aside(o); else g.pokes?.(move); return; }
    const t = b.foe.body, d = Math.hypot(t.x - a.x, t.z - a.z), off = wrap(Math.atan2(t.x - a.x, t.z - a.z) - a.yaw);
    if (!reaches(move, d, off) || Math.abs(t.y - a.y) > 1) return tellAll({ k: 'missed', move });
    b.foe.struck(move, { front: Math.abs(wrap(Math.atan2(a.x - t.x, a.z - t.z) - t.yaw)) < 1.4, hold: grip });
  }
  /** The answer to one's own blow, at once or a moment later over the line. */
  F.answer = (move, r) => {
    const b = F.on; if (!b) return; const t = b.foe.body;
    if (r.k !== 'none') F.show(t, g.me, move, r);
    answered(F.me, r); if (r.k === 'thrown') g.me.h.gesture(r.hold);
    if (r.k === 'hit' || r.k === 'thrown') { tellAll({ k: 'landed', move: r.k === 'thrown' ? 'grab' : move, r }); if (F.me.combo > 2) line(`${num(F.me.combo)} ورا بعض!`); }
    if (r.down) fell('foe');
  };
  /** Somebody strikes the player. Decided here, and nowhere else. */
  F.struck = (move, { by, hold = 'shove', strong = 1 }) => {
    const a = g.me, front = Math.abs(wrap(Math.atan2(by.x - a.x, by.z - a.z) - a.yaw)) < 1.5, r = take(F.me, move, { front, strong });
    if (r.k === 'held') F.hold = { by, hold };
    if (r.k !== 'none') { F.show(a, by, move, r); if (r.k === 'perfect') { F.me.wind = WIND; g.grow?.count('perfects'); } tellAll({ k: 'taken', move, r: r.k }); }
    if (r.k === 'held') line('ماسكك! أي ضربة تفلتك'.replace('ك!', g.who === 'anji' ? 'چ!' : 'ك!').replace('تفلتك', g.who === 'anji' ? 'تفلتچ' : 'تفلتك'));
    if (r.down) fell('me');
    return r;
  };
  function fell(who) {
    const b = F.on; if (!b || b.over || b.lesson) return; tellAll({ k: 'down', who });
    const lost = F.me.downs, won = b.foe.f.downs; if (Math.max(lost, won) >= WINS) end(won > lost ? 'won' : 'lost'); else line(who === 'foe' ? 'وگعة! وحدة بعد' : g.her(['گوم، بعدك بيها', 'گومي، بعدچ بيها']));
  }

  // ── beginning and end ──
  /** foe: { body: {x,y,z,yaw}, f, name, struck(move, o), sees?(move), freed?(), step?(dt), over?(how) }. */
  F.start = (foe, { lesson = null, text = '', onEnd = null } = {}) => {
    F.stop('again'); F.me = createFighter('me'); for (const k of Object.keys(W)) delete W[k];
    F.on = { foe, lesson, over: '', t: 0, onEnd }; const m = g.actors[g.who === 'ryan' ? 'anji' : 'ryan']; if (g.freeOn && m?.follow && !m.car && !m.remote) m.follow = { ...m.follow, side: 2.8, back: 1.6, gap: 3.6 }; // stands back and watches
    Q('[data-of=me] b').textContent = g.names(g.who); Q('[data-of=foe] b').textContent = foe.name; Q('.w-bout-mid').textContent = lesson ? '' : 'ضد';
    bar.hidden = false; hud.el.classList.add('is-bout'); g.gloves(g.who, true); hud.prompt(null); line(text || (hud.el.classList.contains('is-touch') ? 'الأزرار عاليمين. الصد مطوّل.' : 'F ضربة · K ثقيلة · C صد · X مراوغة · Z مسكة · U خاصة')); draw(); sound.play('ring', { f: 660 }); g.noticed?.('bout');
    return F.on;
  };
  function end(how) {
    const b = F.on; if (!b || b.over) return; b.over = how; b.t = 0; const won = how === 'won';
    g.safe((async () => {
      await g.sleep(1.5); if (F.on !== b) return;
      if (won) { g.me.h.gesture(GLAD[g.who]); g.me.h.feel({ smile: 1, squint: 0.4 }); sound.play('done'); line('فزت!'.replace('فزت', g.who === 'anji' ? 'فزتي' : 'فزت')); } else { g.me.h.gesture('bow'); g.me.h.feel({ smile: 0.7 }); sound.play('pick'); line(`${b.foe.name}: هالمرة إلي`); }
      b.foe.over?.(how); g.grow?.add(won ? 30 : 15); if (won) g.grow?.count('wins'); tellAll({ k: 'end', how, with: b.foe.kind });
      await g.sleep(2.4); if (F.on === b) F.stop(how);
    })());
  }
  /** Over, for whatever reason, and nothing of it is left behind. */
  F.stop = (why = 'quit') => {
    const b = F.on; if (!b) return; F.on = null; bar.hidden = true; hud.el.classList.remove('is-bout', 'has-spark'); g.gloves(g.who, false); if (g.me && !g.me.car) { g.me.h.forces = null; g.me.push = null; g.me.h.feel({}); }
    F.hold = null; want = ''; F.me = createFighter('me'); b.foe.gone?.(why); b.onEnd?.(why, b); if (g.freeOn && !g.duo?.on) g.join?.(); if (!g.dead) g.save();
  };

  // ── every frame ──
  for (const k of ['heavy', 'dodge', 'grab', 'special']) controls.on(k, () => act(k));
  controls.on('hit', () => act('jab'));
  g.each((dt) => {
    const b = F.on, me = F.me, a = g.me; if (!a) return;
    if (b && (g.dead || (!g.freeOn && !b.stays) || a.car || g.asleep || g.dreams?.on || g.inMenu)) return F.stop('left');
    if (g.paused || g.busy) return;
    if (wantT > 0) { wantT -= dt; if (want && me.state === 'ready' && !me.act) { const k = want; want = ''; act(k); } }
    const block = may() && Boolean(g.hands?.().block);
    for (const e of tick(me, dt, block)) {
      if (e.k === 'strike') land(e.move);
      if (e.k === 'thrown' && F.hold && b) { const { by, hold } = F.hold; F.hold = null; const r = { ...thrown(me, hold), hold }; F.show(a, by, 'grab', r); b.foe.threw?.(r); tellAll({ k: 'taken', move: 'grab', r: 'thrown' }); if (r.down) fell('me'); }
    }
    a.guard = me.guard ? 1 : 0;
    if (!b) return;
    b.t += dt; b.foe.step?.(dt); draw(); if (F.on !== b) return;
    // the picture turns after the two of them by itself, unless a finger or the mouse is turning it
    { const i = g.hands?.() ?? {}, s = cam.state, T = b.foe.body; if (i.lookX || i.lookY) b.look = 1.6; b.look = Math.max(0, (b.look ?? 0) - dt); if (!b.look && !cam.directed) s.yaw = wrap(s.yaw + wrap(Math.atan2(T.x - a.x, T.z - a.z) - 0.32 - s.yaw) * Math.min(1, dt * 2.2)); }
    // eyes on each other, unless one runs for it
    const t = b.foe.body, dx = t.x - a.x, dz = t.z - a.z, d = Math.hypot(dx, dz); if (d < 4 && (a.real ?? 0) < 2.4 && me.state !== 'down' && me.act !== 'dodge') { const q = wrap(Math.atan2(dx, dz) - a.yaw); a.yaw = wrap(a.yaw + q * Math.min(1, dt * (Math.abs(a.real ?? 0) > 0.3 ? 5 : 9))); }
    if (d > 14 || gone(t.root ? t : a)) F.stop('left');
  });
  /** What the legs may do meanwhile (play/core.js asks). */
  g.mayMove = (a) => (a !== g.me ? 1 : F.me.state === 'down' || F.me.state === 'held' ? 0 : F.me.state === 'stagger' ? 0.2 : F.me.act && F.me.act !== 'dodge' ? 0.25 : F.me.guard ? 0.4 : 1);

  // ── the one who trains ──
  addTrainer(g, F, dizzy);
  const dispose = g.dispose; g.dispose = () => { F.stop('gone'); sky?.removeFromParent(); sky?.geometry.dispose(); sky?.material.dispose(); ball.dispose(); for (const m of Object.values(skins)) m.dispose(); bar.remove(); pop.remove(); dispose?.(); };
}

/** ثلجان: a snowman who boxes. Soft, patient, and he always waits for you to get up. */
function addTrainer(g, F, dizzy) {
  const { hud, sound } = g; let T = null, off = null;
  const spot = () => { for (const [x, z] of [[-8.4, 13.2], [8.6, 13.6], [-9.6, 5.4], [0, 14.6], [-12, 9]]) { const p = local(SITES.garden, x, z); let ok = true; for (const s of g.space.solids(...p)) if (Math.hypot(s.x - p[0], s.z - p[1]) < (s.r ?? Math.max(s.w, s.d) / 2) + 1.6) { ok = false; break; } if (ok) return p; } return local(SITES.garden, 0, 14.6); };
  F.trainer = {
    get at() { return T && [T.x, T.z]; },
    set() {
      if (T || g.indoors) return; const [x, z] = spot(), y = g.space.floor(x, z), mitt = (b) => { b.ball(0, 0, 0, 0.13, 0.13, 0.15, col('#c8452f'), K.cloth, { seg: 9, lump: 0 }); };
      const body = g.build((b, f) => PROPS.snowman(b, f), { x, z, yaw: 0, solid: { r: 0.42, h: 1.7 } }), hands = [1, -1].map(() => g.build(mitt, { x, z, y: y + 0.95 }));
      T = { x, z, y, yaw: 0, puppet: true, space: 'world', home: [x, z], body, hands, f: createFighter('snow'), mind: null, pop: 0, tilt: 0, spin: 0, push: null, act: '', t: 0, glad: 0 };
      off = g.thing({ id: 'trainer', at: () => [T.x, T.z], r: 2.3, when: () => !F.on && !g.dreams?.on, label: ['تدرّب ويا ثلجان', 'تدرّبي ويا ثلجان'], act: () => g.safe(ask()) });
    },
    clear() { if (!T) return; off?.(); if (F.on?.foe.kind === 'snow') F.stop('left'); T.body.remove(); T.hands.forEach((x) => x.remove()); T = null; },
    fight: (level) => fight(level), lesson: () => school(),
  };
  const mark1 = (k) => `${g.who}-${k}`; // two heroes may live in one save: what one has learned is not the other's
  async function ask() {
    const w = g.w, done = LESSONS.filter((l) => w.seen.includes(mark1(`spar-${l.id}`))).length;
    const pick = await g.list('ثلجان المدرّب', [
      { id: 'school', title: 'الدروس', text: 'ست حركات، وحدة وحدة. ثلجان صبره طويل.', note: `${num(done)} من ${num(LESSONS.length)}` },
      ...Object.entries(PARTNERS).map(([k, p]) => ({ id: k, title: `مباراة: ${p.name}`, text: { easy: 'يضرب على كيفه، وينسى يصد.', normal: 'يصد ويراوغ، ويضحك إذا وگع.', hard: g.her(['يقرا حركتك. حضّر نفسك.', 'يقرا حركتچ. حضّري نفسچ.']) }[k], note: w.best[mark1(`spar-${k}`)] ? `${num(w.best[mark1(`spar-${k}`)])} فوز` : '' })),
    ]);
    if (pick === 'school') school(); else if (pick) fight(pick);
  }
  const foe = (level) => ({ kind: 'snow', name: 'ثلجان', body: T, f: T.f, struck, step, threw() { T.act = 'swing'; T.t = 0; }, over(how) { T.glad = how === 'lost' ? 2.2 : 0; }, gone() { if (T) { T.back = true; T.mind = null; T.act = ''; } }, level });
  function fight(level) { if (!T) return; F.stop('again'); T.f = createFighter('snow'); T.mind = createMind(level); T.back = false; F.start(foe(level), { onEnd: (why) => { if (why === 'won') g.w.best[mark1(`spar-${level}`)] = (g.w.best[mark1(`spar-${level}`)] || 0) + 1; if (['won', 'lost'].includes(why)) g.recall?.(why); } }); }
  /** One thing at a time; he does what the lesson needs of him. */
  function school() {
    if (!T) return; const i = LESSONS.findIndex((l) => !g.w.seen.includes(mark1(`spar-${l.id}`))); teach(i < 0 ? 0 : i);
  }
  function teach(i) {
    F.stop('again'); // its end puts the snowman to rest: before he is woken for this one, not after
    const l = LESSONS[i]; T.f = createFighter('snow'); T.mind = createMind('easy'); Object.assign(T.mind, { think: 1.25, dodge: 0, guard: l.id === 'throw' ? 1 : 0, heavy: l.id === 'perfect' ? 1 : 0.5, wriggle: 0, only: ['dodge', 'perfect'].includes(l.id) ? 'strike' : 'still' }); T.back = false; let n = 0;
    const say = () => `${l.title}: ${l.say[g.who === 'anji' ? 1 : 0]} (${num(n)}/${num(l.n)})`;
    const see = (e) => {
      if (e.k === 'end') return; if (!l.see(e)) return; n++; sound.play('glow', { n }); hud.subtitle('', say(), 2200);
      if (n < l.n) return; F.events.delete(see); const first = !g.w.seen.includes(mark1(`spar-${l.id}`)); if (first) { g.w.seen.push(mark1(`spar-${l.id}`)); g.grow?.add(20); g.grow?.count('lessons'); }
      g.safe((async () => { await g.sleep(1.4); if (!F.on?.lesson) return; const next = LESSONS[i + 1]; g.me.h.gesture('nod'); hud.toast(`درس «${l.title}» خلص`, 'good', 2400); if (next) teach(i + 1); else { F.stop('school'); hud.toast(g.her(['ثلجان ما بقى عنده شي يعلمك. بقت المباراة.', 'ثلجان ما بقى عنده شي يعلمچ. بقت المباراة.']), 'good', 4000); } })());
    };
    F.start(foe('easy'), { lesson: l.id, text: say(), onEnd: () => F.events.delete(see) }); F.events.add(see); if (l.id === 'special') F.me.spark = SPARK;
  }
  /** The player's blow reaches him: his rules are the same. */
  function struck(move, { front, hold }) {
    const r = take(T.f, move, { front }); if (T.mind?.only) T.f.poise = Math.max(T.f.poise, 45);
    if (r.k === 'held') { T.hold = hold ?? 'shove'; T.f.stateT = 0.4; }
    if (r.k === 'hit') { T.pop = 1; T.tilt = r.down ? 1.45 : 0.32; } F.answer(move, r);
  }
  function step(dt) {
    const f = T.f, a = g.me, dx = a.x - T.x, dz = a.z - T.z, d = Math.hypot(dx, dz) || 1, m = T.mind; if (!m) return;
    const w = F.on.over ? { go: 0, side: 0, block: false, move: '' } : think(m, f, F.me, { d }, dt);
    if (m.only === 'still' && w.move !== 'wriggle') w.move = ''; if (m.only === 'still') w.block = m.guard === 1 && f.state === 'ready'; if (m.only === 'strike' && !['jab', 'heavy', ''].includes(w.move)) w.move = 'jab';
    if (w.move === 'wriggle') { if (wriggle(f)) { T.pop = 0.8; sound.play('throw'); } } else if (w.move) { const k = begin(f, w.move); if (k) { T.act = k; T.t = 0; if (k === 'dodge') T.push = { x: -(dz / d) * 5.5, z: (dx / d) * 5.5 }; } }
    for (const e of tick(f, dt, w.block)) {
      if (e.k === 'strike' && reaches(e.move, d, 0) && !F.on.over) { const r = F.struck(e.move, { by: T, hold: ['shove', 'swing', 'trip'][Math.floor(Math.random() * 3)], strong: m.strong }); answered(f, r); if (r.k === 'perfect') { T.pop = 1; T.tilt = 0.5; } }
      if (e.k === 'thrown') { const hold = T.hold ?? 'shove', r = { ...thrown(f, hold), hold }; if (m.only) f.poise = Math.max(f.poise, 45); T.pop = 1; T.tilt = 1.2; F.answer('grab', r); }
    }
    const go = f.state === 'ready' && !f.act ? w.go * 1.35 : 0; move((dx / d) * go - (dz / d) * w.side, (dz / d) * go + (dx / d) * w.side, dt); T.yaw += wrap(Math.atan2(dx, dz) - T.yaw) * Math.min(1, dt * 7); T.go = go;
  }
  function move(vx, vz, dt) {
    if (T.push) { vx += T.push.x; vz += T.push.z; const k = Math.exp(-5 * dt); T.push.x *= k; T.push.z *= k; if (Math.hypot(T.push.x, T.push.z) < 0.05) T.push = null; }
    const nx = T.x + vx * dt, nz = T.z + vz * dt; let ok = Math.hypot(nx - T.home[0], nz - T.home[1]) < 7; if (ok) for (const s of g.space.solids(nx, nz)) if (s !== T.body.solid && Math.hypot(s.x - nx, s.z - nz) < (s.r ?? Math.min(s.w, s.d) / 2) + 0.4 && s.h > T.y + 0.2) { ok = false; break; }
    if (ok) { T.x = nx; T.z = nz; T.y = g.space.floor(nx, nz); }
  }
  g.each((dt) => {
    if (!T) return; if (g.paused) return;
    if (T.back) { const dx = T.home[0] - T.x, dz = T.home[1] - T.z, d = Math.hypot(dx, dz); if (d < 0.1) T.back = false; else { move((dx / d) * 1.2, (dz / d) * 1.2, dt); T.yaw = Math.atan2(dx, dz); T.go = 1.2; } } else if (!F.on) { T.go = 0; const a = g.me; if (a && !a.car && Math.hypot(a.x - T.x, a.z - T.z) < 7) T.yaw += wrap(Math.atan2(a.x - T.x, a.z - T.z) - T.yaw) * Math.min(1, dt * 2); }
    T.t += dt; T.glad = Math.max(0, T.glad - dt); T.pop = Math.max(0, T.pop - dt * 2.6); const down = T.f.state === 'down' && F.on; if (down) dizzy.set(T, g.time + 0.1); T.tilt += ((down ? 1.45 : 0) - T.tilt) * Math.min(1, dt * (down ? 9 : 5));
    const hop = Math.abs(Math.sin(g.time * 8)) * 0.09 * Math.min(1, Math.abs(T.go ?? 0)) + Math.abs(Math.sin(T.glad * 6)) * 0.3, q = Math.sin(T.pop * 14) * 0.13 * T.pop, M = T.body.mesh; T.body.move(T.x, T.z, T.y + hop); if (T.body.solid) T.body.solid.h = T.y + 1.7;
    M.scale.set(1 + q, 1 - q, 1 + q); M.rotation.set(-T.tilt * 0.9, T.yaw, Math.sin(g.time * 2) * 0.03, 'YXZ');
    const s = Math.sin(T.yaw), c = Math.cos(T.yaw), mv = MOVES[T.act], k = T.f.act && mv?.at ? Math.sin(Math.min(1, T.t / mv.time) * Math.PI) ** 2 : 0, wind = T.f.act === 'heavy' || T.f.act === 'special' ? Math.max(0, 1 - Math.abs(T.t - 0.18) / 0.18) : 0;
    T.hands.forEach((o, i) => { const lead = T.act === 'cross' || T.act === 'heavy' ? i === 1 : T.act === 'grab' || T.act === 'special' ? true : i === 0, e = lead ? k : 0, up = T.f.guard ? 0.2 : 0, x = (i ? -1 : 1) * (0.42 - (T.f.guard ? 0.24 : 0) - 0.2 * e), zz = 0.26 + 0.85 * e - (lead ? 0.5 * wind : 0) - T.tilt * 0.4, y = T.y + hop + 0.98 + up + 0.1 * e + (lead ? 0.35 * wind : 0) - T.tilt * 0.45 + (T.glad ? 0.5 : 0) + Math.sin(g.time * 4 + i * 2) * 0.02; o.mesh.position.set(T.x + x * c + zz * s, y, T.z - x * s + zz * c); o.mesh.rotation.y = T.yaw; o.mesh.scale.setScalar(1 + 0.25 * e); });
  });
}
