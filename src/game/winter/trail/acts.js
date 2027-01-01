/** What hands and feet do on the trail: following a nose, creeping up on a thief, turning mirrors, listening in the dark, pulling in time. */
import { K, col } from '../world/batch.js';
import { easier, timer } from '../story/kit.js';
import { beam, turnGate } from './logic.js';

const he = (g, a, b) => g.her([a, b]);
const pick = (g) => (g.me.real ?? g.me.v ?? 0);
export const L = (s) => (t, m = 'calm', o = {}) => ({ s, m, t, ...o });

/** Men who come for a while. All of them wear the one coat the game has, in a colour of their own. */
const DYES = { hanna: '#7f9bb0', salam: '#6d5a43', sarkis: '#8d8a80', marius: '#3f5478', sabri: '#b0673a', jalal: '#5e4a3c', daw: '#3d5a5c', barghi: '#a5562f' };
/** Fetches who is needed, and keeps them out of sight. Left while somebody is still on the way: nobody stands about afterwards. */
export const bring = async (g, ...ids) => { for (const id of ids) if (!g.actors[id]) try { await g.bring(id, ...(DYES[id] ? [{ from: 'jojo', bare: true, dye: DYES[id] }] : [])); } catch (e) { if (g.actors[id]) g.actors[id].space = 'away'; throw e; } for (const id of ids) (g.actors[id].space = 'away'), (g.actors[id].follow = null); };
/** A call: somebody who is not here speaks, and the one who holds the telephone is in the picture. */
export async function call(g, who, lines, { rings = 1 } = {}) {
  await g.direct(async () => {
    g.actors[g.who].h.gesture('phone'); g.frame(g.who, null, 'mid', { ease: 0.8 });
    for (let i = 0; i < rings; i++) { g.sound.play('phone'); await g.sleep(1.1); }
    g.hud.toast(`${g.names(who)} عالخط`, '', 2200);
    await g.say(lines, { keep: true });
  });
}
/** Time that runs out. A player who asked for calm has none. `more`: what the other one prepared gives a longer one. */
export const clock = (g, s, label, onEnd, more = 1) => (easier(g, 1, 0, 0) ? { stop() {}, left: Infinity } : timer(g, Math.round(s * more * easier(g, 1, 1, 0.75)), label, onEnd));
/** Waits for whoever walks along to have come up; somebody held up on the way is there after a few seconds all the same. */
export async function abreast(g, id, s = 7) { const t = g.time; await g.until(() => g.dist(id, g.who) < 3.4 || g.time - t > s); if (g.dist(id, g.who) > 5) { const a = g.me; g.put(id, a.x - Math.sin(a.yaw) * 1.1, a.z - Math.cos(a.yaw) * 1.1, a.yaw); } }
/** Pressed until the thing is done: a puzzle put off waits where it stands. */
/** A puzzle at its place: what is to be done stands above, as everywhere, until it is solved; put aside, it waits there. */
export async function solve(g, { hints, ...use }, fn) { for (;;) { g.goal(use.label, use.at, hints ?? [he(g, 'روح للعلامة واضغط زر الاستعمال.', 'روحي للعلامة واضغطي زر الاستعمال.'), he(g, 'جوّه بيها زر تلميح خفيف، ينفتح وينما تريد.', 'جوّه بيها زر تلميح خفيف، ينفتح وينما تريدين.')]); try { await g.use(use); } finally { g.goal(null); } if (await fn()) return; g.hud.toast(he(g, 'براحتك. يبقى هنا.', 'براحتچ. يبقى هنا.'), '', 2000); await g.sleep(0.4); } }
/** Somebody looks at a thing: the camera goes there, and back. */
export const see = (g, [x, z], { y = 1, from = 3.4, up = 1.5, time = 3, fov = 40, side = 0.4 } = {}) => g.direct(async () => { const [px, pz] = g.pos(g.who), d = Math.hypot(px - x, pz - z) || 1, ux = (px - x) / d, uz = (pz - z) / d, h = g.space.floor(x, z); g.shot({ abs: true, from: [x + ux * from - uz * side, h + up, z + uz * from + ux * side], look: [x, h + y, z], time: time + 1, fov }, { ease: 0.8 }); await g.sleep(time); });

/** Snooki's nose: the closer the better it knows. Resolves when the player digs at the right place. `near`: words on the way. */
export async function sniff(g, { dog = 'snooki', at, goal, hints, label, r = 1.7 }) {
  let t = 0, last = -1; const a = g.actors[dog], [x, z] = at;
  const off = g.each((dt) => {
    if (g.paused || g.busy) return; const d = g.dist(g.who, at), warm = Math.max(0, Math.min(1, 1 - (d - 1) / 16)), n = Math.floor(warm * 3.99);
    g.hud.meter({ label: `${he(g, 'أنف', 'أنف')} ${g.names(dog)}: ${['ماكو ريحة', 'ريحة بعيدة', 'قريبة', 'هنا'][n]}`, value: warm, tone: n > 2 ? 'good' : '' });
    if ((t -= dt) > 0) return; t = n > 2 ? 0.8 : 2.6;
    if (a.space === g.space.name && !a.car) { if (n > last && n > 1) (a.h.bark(), g.sound.play('bark', { deep: dog === 'snooki' })); last = n; if (n > 1) { a.h.stance('sniff'); a.think = 2; a.goal = null; g.walk(dog, x + Math.sin(g.time) * 1.1, z + Math.cos(g.time) * 1.1, { speed: 2.2, near: 0.5, timeout: 3 }).catch(() => {}); } }
  });
  g.goal(goal, null, hints);
  try { await g.use({ id: 'sniff', at, r, label }); } finally { off(); g.hud.meter(null); g.goal(null); g.dogFollow(dog); }
}

/** A thief who runs from anybody who runs. Walk, and it lets you come; after enough running it is tired of the game. */
export async function chase(g, { dog = 'husky', path, goal, hints, label, tired = 5 }) {
  const a = g.actors[dog]; let i = 0, n = 0, going = false; a.follow = null; a.h.stance('bow');
  const flee = async () => { going = true; n++; i = (i + 1) % path.length; a.h.stance('stand'); g.sound.play('bark', { deep: false }); await g.walk(dog, ...path[i], { speed: easier(g, 3.4, 4.4, 5), near: 0.5, timeout: 9 }); a.h.stance(n >= tired ? 'lie' : 'bow'); going = false; };
  const off = g.each(() => { if (going || g.busy || g.paused || n >= tired) return; const d = g.dist(g.who, dog); if (d < 6.5 && pick(g) > 2.3) flee().catch(() => {}); });
  g.goal(goal, () => g.pos(dog), hints);
  try { await g.use({ id: 'catch', at: () => (going ? null : g.pos(dog)), r: 2, label }); } finally { off(); g.goal(null); }
  return n;
}

/** Mirrors on posts: each is turned by hand, and the light goes where it is sent. `aims`: the squares, one after another. */
export async function mirrors(g, { origin, step = 3.4, field, state, aims, goal, hints, label, reached, limit = 0, late }) {
  const P = ([i, j]) => [origin[0] + i * step, origin[1] + j * step], y0 = Math.max(...[[0, 0], [field.w, 0], [0, field.h], [field.w, field.h]].map((c) => g.space.floor(...P(c)))) + 1.25;
  const posts = Object.keys(state).map((k) => { const [i, j] = k.split(',').map(Number), [x, z] = P([i, j]), draw = () => (b, f) => { const y = y0 - g.space.floor(x, z); b.tube(0, -0.3, y - 0.35, 0, 0.07, 0.05, 7, col('#5a4736'), K.wood); const F = { ...f, s: Math.sin(state[k] ? -Math.PI / 4 : Math.PI / 4), c: Math.cos(Math.PI / 4) }; b.box(F, 0, 0, 0.9, 0.06, y - 0.4, y + 0.4, col('#a8843f'), K.metal); b.box(F, 0, 0, 0.78, 0.075, y - 0.33, y + 0.33, col('#cfdbe6'), K.paint); }; return { k, x, z, draw, mesh: g.build(draw(), { x, z, solid: { r: 0.25, h: 1.6 } }) }; });
  let ray = null, now = null;
  const cast = () => { ray?.remove(); now = beam(field, state); ray = g.build((b, f) => { for (let k = 1; k < now.path.length; k++) { const [a, c] = [P(now.path[k - 1]), P(now.path[k])], len = Math.hypot(c[0] - a[0], c[1] - a[1]); if (len < 0.1) continue; const along = Math.abs(c[0] - a[0]) > 0.1; b.box(f, (a[0] + c[0]) / 2 - origin[0], (a[1] + c[1]) / 2 - origin[1], along ? len : 0.05, along ? 0.05 : len, -0.025, 0.025, col('#ffe9b0'), K.bulb); } }, { x: origin[0], z: origin[1], y: y0 }); };
  cast(); const marks = aims.map((t) => { const [x, z] = P(t.split(',').map(Number)); return { t, x, z, m: g.build((b) => { b.tube(0, -0.1, 0.35, 0, 0.62, 0.55, 12, col('#97866a'), K.stone); b.tube(0, 0.1, 0.36, 0, 0.5, 0.5, 12, col('#1c1a18'), K.paint, { cap: true }); }, { x, z }) }; });
  const offs = posts.map((p, i) => g.thing({ id: `mirror-${i}`, at: [p.x, p.z], r: 1.9, label, act: () => { state[p.k] = state[p.k] ? 0 : 1; p.mesh.redo(p.draw()); g.sound.play('tick'); cast(); } }));
  try {
    for (let n = 0; n < aims.length; n++) {
      for (;;) {
        const m = marks[n]; let out = false; g.goal(goal(n), [m.x, m.z], hints);
        const t = limit ? clock(g, limit, 'فانوسها', () => { out = true; }) : null;
        g.trail.aim = { field, state, target: m.t };
        await g.until(() => out || (!g.busy && now.crossed.has(m.t))); t?.stop();
        if (!out) break; await late(n);
      }
      g.sound.play('glow', { n: n + 2 }); await reached(n, marks[n]);
    }
  } finally { offs.forEach((f) => f()); posts.forEach((p) => p.mesh.remove()); marks.forEach((m) => m.m.remove()); ray?.remove(); g.goal(null); g.trail.aim = null; }
}

/** Gates chained to one another. `open`: how they stand; `draw(i, open)` moves the picture of one. */
export async function gates(g, { at, open, links, want, goal, hints, label, moved }) {
  let s = [...open], n = 0;
  const offs = at.map((p, i) => g.thing({ id: `gate-${i}`, at: p, r: 1.8, label: () => `${label}: ${s[i] ? 'مفتوحة' : 'مسدودة'}`, act: () => { s = turnGate(s, i, links); n++; g.sound.play('hit', { v: 0.4 }); g.sound.play('splash'); moved(s, i); show(); } }));
  const show = () => { g.goal(`${goal} (${s.filter((o, i) => o === want[i]).length.toLocaleString('ar-IQ')}/${want.length.toLocaleString('ar-IQ')})`, null, hints); g.trail.gates = { s, want, links }; };
  show(); moved(s, -1);
  try { await g.until(() => !g.busy && s.every((o, i) => o === want[i])); } finally { offs.forEach((f) => f()); g.goal(null); g.trail.gates = null; }
  return n;
}

/** Pulled in time: the bar swells and sinks, and the press counts while it is full. `n` in a row. */
export async function beats(g, { n, at, r = 2.2, period = 1.7, label, goal, hints, what, hit, miss, space }) {
  const wide = easier(g, 0.34, 0.21, 0.13); let t = 0, got = 0, was = false, rest = 0;
  const good = () => Math.abs(((t % period) / period) - 0.5) < wide;
  const off = g.each((dt) => { if (g.paused || g.busy) return; t += dt; rest = Math.max(0, rest - dt); const v = 1 - Math.abs(((t % period) / period) - 0.5) * 2, now = good(); if (now && !was) g.sound.play('tick'); was = now; g.hud.meter({ label: `${what} ${got.toLocaleString('ar-IQ')}/${n.toLocaleString('ar-IQ')}`, value: v, tone: now ? 'good' : '' }); });
  g.trail.beat = () => good() && !rest; g.goal(goal, at, hints);
  try {
    while (got < n) {
      await g.use({ id: 'beat', at, r, label, ...(space ? { space } : {}) });
      if (rest) continue; rest = period * 0.6;
      if (good()) { got++; g.sound.play('hit', { v: 0.8 }); await hit?.(got); } else { got = Math.max(0, got - 1); g.sound.play('wrong'); await miss?.(got); }
    }
  } finally { off(); g.hud.meter(null); g.goal(null); g.trail.beat = null; }
}

/** Finding somebody by ear. It is also written: which way, and how near. */
export async function listen(g, { at, sound, name, goal, hints, label, r = 2, space, far = 40 }) {
  let t = 0; const P = () => (typeof at === 'function' ? at() : at);
  const off = g.each((dt) => {
    if (g.paused || g.busy) return; const [x, z] = P(), [px, pz] = g.pos(g.who), d = Math.hypot(x - px, z - pz), yaw = g.cam.state.yaw, a = Math.atan2(x - px, z - pz) - yaw, q = Math.atan2(Math.sin(a), Math.cos(a)), side = Math.abs(q) < 0.7 ? 'گدامك' : Math.abs(q) > 2.4 ? 'وراك' : q > 0 ? 'يسارك' : 'يمينك';
    g.hud.meter({ label: `${name}: ${g.who === 'anji' ? { گدامك: 'گدامچ', وراك: 'وراچ', يسارك: 'يسارچ', يمينك: 'يمينچ' }[side] : side}`, value: Math.max(0.05, 1 - d / far), tone: d < 6 ? 'good' : '' });
    if ((t -= dt) <= 0) { t = 0.9 + Math.min(2.4, d / 12); sound(d); }
  });
  g.goal(goal, null, hints); g.trail.ear = P;
  try { await g.use({ id: 'heard', at: P, r, label, ...(space ? { space } : {}) }); } finally { off(); g.hud.meter(null); g.goal(null); g.trail.ear = null; }
}

/** The dark passage: light comes down through one opening after another. The true one blinks three times; the others only shimmer. */
export async function byLight(g, U, { way, lures = {}, goal, hints, safe = 2.7, s = 7, lost, stop }) {
  let i = 0, life = 1, t = 0, dead = false; const at = way.map((c) => U.at(...c)), full = easier(g, 40, s, s * 0.7);
  // the openings themselves: seen from afar on every device, however few real lamps it has
  const shaft = ([x, z], w, c) => g.build((b, f) => { b.box(f, 0, 0, w, w, 0.02, 2.9, col(c), K.bulb); b.tube(0, 0.01, 0.03, 0, w * 3, w * 3, 12, col(c), K.bulb, { cap: true }); }, { x, z, space: 'under' }), rays = at.map((p) => shaft(p, 0.12, '#ffe9b0')), dim = Object.fromEntries(Object.entries(lures).map(([k, l]) => [k, l.map((c) => shaft(U.at(...c), 0.07, '#8f8a78'))]));
  const seen = (m, v) => { m.mesh.visible = v; };
  const off = g.each((dt) => {
    if (g.paused) return; t += dt; const p = t % 2.6, on = [0, 0.5, 1].some((q) => p > q && p < q + 0.28), next = at[Math.min(i + 1, at.length - 1)];
    U.light([[...at[i], 0.75], [...next, on ? 1.5 : 0.18], ...(lures[i] ?? []).map((c, k) => [...U.at(...c), 0.5 + 0.12 * Math.sin(t * 3 + k * 2)])]);
    rays.forEach((m, k) => seen(m, k === i ? g.dist(g.who, at[i]) > 1.3 : k === i + 1 && on)); for (const [k, l] of Object.entries(dim)) l.forEach((m) => seen(m, Number(k) === i));
    if (g.busy || dead) return; const d = Math.min(g.dist(g.who, at[i]), g.dist(g.who, next));
    life = Math.max(0, Math.min(1, life + (d < safe ? dt * 0.8 : -dt / full))); g.hud.meter({ label: 'الضو', value: life, tone: life < 0.3 ? 'bad' : '' }); if (life <= 0) dead = true;
  });
  try {
    while (i < at.length - 1) {
      g.goal(goal, null, hints); g.trail.lit = at[i + 1];
      await g.until(() => dead || (!g.busy && g.dist(g.who, at[i + 1]) < 1.5));
      if (dead) { await g.black(async () => { g.put(g.who, ...at[i]); }, { ms: 300 }); life = 1; dead = false; await lost?.(i); continue; }
      i++; g.sound.play('glow', { n: i }); await stop?.(i);
    }
  } finally { off(); for (const m of [...rays, ...Object.values(dim).flat()]) m.remove(); g.hud.meter(null); g.goal(null); g.trail.lit = null; }
}

/** Heavy things carried one at a time to where they are wanted, and back if they were wrong. `on`: which of them lie there. */
export async function haul(g, { things, to, goal, hints, take, lay, back, full, change }) {
  const on = new Set(); let held = null, offs = [];
  const mesh = things.map((t) => g.build(t.draw, { x: t.at[0], z: t.at[1] }));
  const spot = (i) => { const k = [...on].indexOf(i); return [to[0] + ((k % 3) - 1) * 0.42, to[1] + Math.floor(k / 3) * 0.42]; };
  const clear = () => { offs.forEach((f) => f()); offs = []; };
  const rest = () => { clear(); g.trail.haul = { on, held, things, to }; if (held !== null) offs.push(g.thing({ id: 'haul-lay', at: to, r: 2.1, label: lay, act: () => { on.add(held); held = null; g.pace = 1; g.sound.play('hit', { v: 0.6 }); layAll(); change?.(on); rest(); } }), g.thing({ id: 'haul-back', at: things[held].at, r: 1.3, label: back, act: () => { const [x, z] = things[held].at; mesh[held].move(x, z); held = null; g.pace = 1; rest(); } }));
    else { things.forEach((t, i) => { if (!on.has(i)) offs.push(g.thing({ id: `haul-${i}`, at: t.at, r: 1.5, label: `${take}: ${t.name}`, act: () => { held = i; g.pace = 0.62; g.sound.play('throw'); rest(); } })); }); if (on.size) offs.push(g.thing({ id: 'haul-off', at: to, r: 2.1, label: () => `${take}: ${things[[...on].at(-1)].name}`, act: () => { held = [...on].at(-1); on.delete(held); g.pace = 0.62; layAll(); change?.(on); rest(); } })); } };
  const layAll = () => { for (const i of on) mesh[i].move(...spot(i), g.space.floor(...to) + 0.5); };
  const off = g.each(() => { if (held === null) return; const a = g.me; mesh[held].move(a.x + Math.sin(a.yaw) * 0.42, a.z + Math.cos(a.yaw) * 0.42, a.y + 0.85); });
  g.goal(goal, to, hints); change?.(on); rest();
  try { await g.until(() => !g.busy && held === null && full(on)); await g.sleep(0.6); } finally { off(); clear(); g.pace = 1; g.goal(null); g.hud.meter(null); mesh.forEach((m) => m.remove()); g.trail.haul = null; }
}

/** Wheels turned in the order somebody remembers: said a few at a time, a wrong one begins those few again. */
export async function order(g, { at, seq, by = 3, goal, hints, label, say, wrong, moved }) {
  for (let i = 0; i < seq.length; i += by) {
    const part = seq.slice(i, i + by);
    for (;;) {
      await say(part, i / by); let bad = false; g.goal(goal, null, hints);
      for (const want of part) {
        g.trail.order = want; const hit = await Promise.race(at.map((p, k) => g.use({ id: `ord-${k}`, at: p, r: 1.8, label: label(k) }).then(() => k))); at.forEach((_, k) => g.drop(`ord-${k}`));
        g.sound.play('hit', { v: 0.5 }); await moved?.(hit, hit === want); if (hit !== want) { bad = true; break; }
      }
      if (!bad) break; g.sound.play('wrong'); await wrong();
    }
  }
  g.goal(null); g.trail.order = null;
}

/** Two wheels against one another: the weight of the water keeps climbing or falling, and has to stay inside the band for `s` seconds in all. */
export async function steady(g, { less, more, s = 22, what, goal, hints, space, half }) {
  let v = 0.5, dir = 1, t = 0, good = 0, told = false; const band = easier(g, 0.3, 0.22, 0.16), rate = easier(g, 0.045, 0.075, 0.1);
  const add = (q, w) => g.thing({ id: q.id, at: q.at, r: 2, label: q.label, ...(space ? { space } : {}), act: () => { v = Math.max(0, Math.min(1, v + w)); g.sound.play('hit', { v: 0.5 }); } }), offs = [add(less, -0.2), add(more, 0.2)];
  const off = g.each((dt) => { if (g.paused || g.busy) return; if ((t += dt) > 6.5) { t = 0; dir = Math.random() < 0.6 ? -dir : dir; } v = Math.max(0, Math.min(1, v + dir * rate * dt)); const ok = Math.abs(v - 0.5) < band; if (ok) good += dt; g.hud.meter({ label: `${what}: ${ok ? 'موزون' : v > 0.5 ? 'هواي مي' : 'قليل مي'} (${Math.min(100, Math.floor((good / s) * 100)).toLocaleString('ar-IQ')}٪)`, value: v, tone: ok ? 'good' : 'bad' }); });
  g.goal(goal, null, hints); g.trail.level = () => v - 0.5;
  try { await g.until(() => { if (!told && good > s / 2) { told = true; half?.(); } return !g.busy && good >= s; }); } finally { off(); offs.forEach((f) => f()); g.hud.meter(null); g.goal(null); g.trail.level = null; }
}

/** Water let into a dry channel, and somebody running ahead of it to clear what lies in its way. It waits where it is stopped. */
export async function ahead(g, { path, dams, speed = 1.5, goal, hints, label, cleared, waits }) {
  const len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const P = (d) => { let i = 1; while (i < path.length - 1 && len[i] < d) i++; const t = Math.max(0, Math.min(1, (d - len[i - 1]) / (len[i] - len[i - 1]))); return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t]; };
  const all = len.at(-1), at = dams.map((k) => all * k), left = new Set(at.map((_, i) => i)), drops = []; let d = 0, drawn = 0, wait = 0;
  const heap = at.map((k, i) => { const [x, z] = P(k); return g.build((b) => { for (let n = 0; n < 5; n++) b.ball(Math.sin(n * 2.4 + i) * 0.4, 0.12 + (n % 2) * 0.12, Math.cos(n * 2.4) * 0.3, 0.34, 0.2, 0.3, col(n % 2 ? '#5b4a33' : '#6f6a45'), K.leaf, { seg: 6, seed: n + i }); }, { x, z }); });
  const bed = []; for (let k = 0; k < all; k += 1.6) { const [x, z] = P(k); bed.push(g.build((b, f) => b.box(f, 0, 0, 1.1, 1.1, -0.1, 0.03, col('#6d543b'), K.dirt, { sides: 0 }), { x, z })); }
  const things = at.map((k, i) => g.thing({ id: `dam-${i}`, at: P(k), r: 2, label, act: () => { left.delete(i); heap[i].remove(); g.drop(`dam-${i}`); g.sound.play('throw'); g.sound.play('splash'); cleared?.(at.length - left.size); show(); } }));
  const show = () => { const i = [...left][0]; g.goal(goal, i === undefined ? path.at(-1) : P(at[i]), hints); };
  const slow = easier(g, 0.55, 1, 1.25), off = g.each((dt) => { if (g.paused || g.busy) return; const stop = Math.min(all, ...[...left].map((i) => at[i] - 0.8)); if (d >= stop && d < all) { wait += dt; if (wait > 5) { wait = -20; waits?.(); } } d = Math.min(stop, d + dt * speed * slow); while (drawn < d) { const [x, z] = P(drawn); drops.push(g.build((b, f) => b.box(f, 0, 0, 1, 1.1, 0, 0.06, col('#5f97b8'), K.paint, { sides: 0 }), { x, z })); drawn += 0.9; } });
  const wipe = () => [...bed, ...drops, ...heap].forEach((m) => m.remove());
  show(); try { await g.until(() => !g.busy && d >= all); } catch (e) { wipe(); throw e; } finally { off(); things.forEach((f) => f()); g.goal(null); }
  return wipe;
}
