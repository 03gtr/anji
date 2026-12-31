/**
 * The director: conversations with a camera that knows who is speaking, words over driving, choices, fades, and running a
 * story scene so that it can be stopped, skipped or resumed. Adds its verbs to the core object `g`.
 */
import { Vector3 } from 'three';
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { sight } from '../engine/collide.js';
import { Stopped } from './core.js';

/** Faces for the moods the scripts name. */
export const MOODS = {
  calm: {}, smile: { smile: 0.62, squint: 0.25 }, soft: { smile: 0.3, squint: 0.15, browUp: 0.12 }, laugh: { smile: 1, squint: 0.6, open: 0.25 }, sad: { sad: 0.75, browUp: 0.15 }, hurt: { sad: 1, squint: 0.35 },
  worried: { sad: 0.35, frown: 0.3, browUp: 0.3 }, think: { frown: 0.4, squint: 0.2 }, surprise: { browUp: 0.9, open: 0.3 }, firm: { frown: 0.35 }, tired: { sad: 0.3, blink: 0.28 }, tease: { smile: 0.45, browUp: 0.35 },
};
const v0 = new Vector3(), v1 = new Vector3();

export function addDirector(g, { names }) {
  const { hud, cam, sound } = g;
  const solidsNear = (x, z) => [...g.space.solids(x, z), ...g.extra].filter((s) => Math.abs(s.x - x) < 12 && Math.abs(s.z - z) < 12);
  const open = (a, b) => sight(a.x, a.y, a.z, b.x, b.y, b.z, solidsNear(a.x, a.z)) >= 1;

  /** Half the width of the picture one metre away, for a shot of this angle (an upright phone's is opened a little: camera.js). */
  const half = (fov) => { const k = cam.camera.aspect; return Math.tan((Math.min(78, fov * (k < 0.8 ? 1.22 : 1)) * Math.PI) / 360) * k; };
  const FAR = 4.2; // further back than this two people are only small: then it is the one who speaks
  /** A camera place for somebody speaking to somebody: over the listener's shoulder, close, or both of them. */
  function framing(who, to, size, turn) {
    const h = g.headOf(who, new Vector3()), A = g.actors[who], B = to && g.actors[to];
    const other = B ? g.headOf(to, new Vector3()) : new Vector3(h.x + Math.sin(A.yaw + (A.car?.d.yaw ?? 0)) * 2, h.y, h.z + Math.cos(A.yaw + (A.car?.d.yaw ?? 0)) * 2);
    const dir = v0.copy(other).sub(h).setY(0);
    const gap = Math.max(0.6, dir.length());
    dir.normalize();
    const back = (s, fov) => Math.sign(s) * Math.max(Math.abs(s), (gap / 2 + 0.3) / half(fov)); // far enough for both heads
    if (size === 'both' && Math.abs(back(2.9, 36)) > FAR) size = 'mid';
    const side = new Vector3(dir.z, 0, -dir.x);
    const tries = size === 'both' ? [[0.5, 2.9, 0.18, 36], [0.5, -2.9, 0.18, 36], [0.5, 1.9, 0.3, 48]].map(([t, s, up, fov]) => ({ p: v1.clone().copy(h).lerp(other, t).addScaledVector(side, back(s, fov) * turn).setY(h.y + up), look: v1.clone().copy(h).lerp(other, 0.5).setY((h.y + other.y) / 2 - 0.22), fov }))
      : (size === 'close' ? [[0.92, 0.3, 0.02, 30], [0.92, -0.3, 0.02, 30], [0.7, 0.42, 0.05, 36]] : [[Math.min(gap + 0.5, 1.75), 0.52, 0.08, 32], [Math.min(gap + 0.5, 1.75), -0.52, 0.08, 32], [0.95, 0.35, 0.04, 40]]).map(([d, s, up, fov]) => ({ p: h.clone().addScaledVector(dir, d).addScaledVector(side, s * turn).setY(h.y + up), look: h.clone().setY(h.y - (size === 'close' ? 0.02 : 0.09)), fov }));
    return tries.find((t) => open(h, t.p)) ?? tries.at(-1);
  }
  g.frame = (who, to, size = 'mid', { ease = 0.7, turn = 1 } = {}) => { const f = framing(who, to, size, turn); cam.shot({ from: [f.p.x, f.p.y, f.p.z], look: [f.look.x, f.look.y, f.look.z], fov: f.fov }, { ease }); };
  /** A slow move: { from, to, look, lookTo } in a place's own frame or in world metres above the ground there; `abs`: the heights are the world's own. */
  g.shot = ({ site, abs = false, from, to = from, look, lookTo = look, time = 6, fov = 42 }, { ease = 0 } = {}) => {
    const P = ([x, y, z]) => { const [wx, wz] = site ? local(SITES[site], x, z) : [x, z]; return [wx, (abs ? 0 : site ? g.space.height(SITES[site].x, SITES[site].z) : g.space.height(wx, wz)) + y, wz]; };
    cam.shot({ from: P(from), to: P(to), look: P(look), lookTo: P(lookTo), time, fov, staged: true }, { ease });
  };
  g.direct = async (fn) => { const free = g.hold(), era = g.era; g.cinema = (g.cinema || 0) + 1; hud.bars(true); try { return await fn(); } finally { free(); if (era === g.era) { g.cinema--; if (!g.cinema && !g.dead) (hud.bars(false), hud.endTalk(), g.handBack()); } } };
  g.handBack = () => { const me = g.me; if (!me) return; for (const a of Object.values(g.actors)) (a.h.talk?.(false), a.kind === 'human' && (a.h.lookAt(null), a.h.feel({}))); const c = me.car; if (c) cam.mode(g.cockpit ? 'cockpit' : 'chase', { yaw: g.cockpit ? 0 : c.d.yaw, time: 0.9 }); else { cam.mode('walk', { time: 0.9 }); } };

  const stop = (r) => { if (r === 'stop' || r === -1) throw new Stopped(); };
  /**
   * A conversation. Each line: { s: speaker id | null, t: text, m: mood, g: gesture, c: 'close' | 'both' | 'mid', to: listener, wait: s of silence before }.
   * `keep` leaves the camera where it is.
   */
  g.say = (lines, { keep = false } = {}) => g.direct(async () => {
    const cast = [...new Set(lines.map((l) => l.s).filter((s) => g.actors[s] && g.actors[s].space !== 'away'))];
    let turn = 1, lastShot = '';
    const before = g.talking; g.talking = new Set(cast);
    try { for (const l of lines) {
      if (l.if && !l.if(g)) continue;
      const voice = g.actors[l.s]?.space === 'away', a = voice ? null : g.actors[l.s]; // somebody who is elsewhere is only heard: the picture stays with whoever hears them
      const to = l.to ?? cast.find((c) => c !== l.s);
      if (l.do) await l.do(g);
      if (l.wait) await g.sleep(l.wait);
      if (voice && !keep && lastShot !== 'voice') { g.frame(g.who, null, 'mid', { ease: 0.8 }); lastShot = 'voice'; }
      if (a && !keep) {
        const size = l.c ?? 'mid', tag = `${l.s}|${size}`;
        turn = cast.indexOf(l.s) % 2 ? -1 : 1;
        if (tag !== lastShot) { g.frame(l.s, to, size, { ease: lastShot ? 0.65 : 0.9, turn }); lastShot = tag; }
      }
      for (const c of cast) {
        const b = g.actors[c];
        if (c === l.s) { b.h.feel(MOODS[l.m] ?? {}); b.h.talk(true); if (l.g) b.h.gesture(l.g); b.h.lookAt(l.away ? null : to && g.actors[to] ? g.headOf(to) : null); } else { b.h.talk(false); if (l.r?.[c]) b.h.feel(MOODS[l.r[c]]); if (a) b.h.lookAt(g.headOf(l.s)); }
      }
      const r = await hud.line(l.s ? names(l.s) : '', l.t);
      if (a) a.h.talk(false);
      if (l.once) g.remember(l.once);
      if (r === 'skip') break;
      stop(r);
    } } finally { g.talking = before; }
  });
  /** Words while hands stay on the wheel. Each waits its turn; silence between them is part of it. */
  g.tell = async (lines) => { for (const l of lines) { if (l.wait) await g.sleep(l.wait); const ms = Math.max(2400, l.t.length * 78); const a = g.actors[l.s]; a?.h.talk?.(true); a?.h.feel?.(MOODS[l.m] ?? {}); hud.subtitle(l.s ? names(l.s) : '', l.t, ms); await g.sleep((ms / 1000) * 0.72); a?.h.talk?.(false); await g.sleep((ms / 1000) * 0.34); } };
  g.choose = (list, { title = '' } = {}) => g.direct(async () => { const i = await hud.options(list, title); stop(i); sound.play('click'); return i; });
  g.black = async (fn, { ms = 450, hold = 0.15 } = {}) => { const free = g.hold(); try { await g.fade(true, ms); const r = await fn(); cam.cut(); await g.sleep(hold); return r; } finally { free(); if (!g.dead) hud.fade(false, ms); } };
  /** The black and the title card, for a story: stopped meanwhile, it ends there and does not play on behind the menu. */
  g.fade = async (on, ms) => { const still = g.still(); await hud.fade(on, ms); still(); };
  g.card = async (o) => { const still = g.still(); await hud.card(o); still(); };
  g.bring = async (...a) => { const still = g.still(); await g.load(...a); still(); };
  g.bringCar = async (...a) => { const still = g.still(); await g.loadCar(...a); still(); };
  g.goal = (text, at, hint) => hud.setGoal(text ? { text, at, hint } : null);

  // ── running a story ──
  let running = null;
  g.run = async (fn, name = '') => {
    g.halt();
    const mine = (running = { name }), still = g.still();
    g.reset();
    try { await fn(g); still(); return true; } catch (e) { if (e instanceof Stopped || e?.name === 'Stopped') return false; throw e; } finally {
      if (running === mine) { running = null; if (!g.dead) { hud.setGoal(null); hud.meter(null); hud.endTalk(); } }
    }
  };
  Object.defineProperty(g, 'running', { get: () => running?.name ?? null });
  g.stopStory = () => { g.halt(); running = null; g.era++; g.busy = 0; g.cinema = 0; hud.bars(false); hud.endTalk(); hud.setGoal(null); hud.meter(null); g.pace = 1; };

  g.remember = (id) => { if (!g.w.memories.includes(id)) { g.w.memories.push(id); hud.toast('انكتبت ذكرى بالدفتر', 'good'); sound.play('clue'); g.save(); } };
  g.clue = (id, label) => { if (!g.w.clues.includes(id)) { g.w.clues.push(id); hud.toast(`دليل جديد: ${label}`, 'good'); sound.play('clue'); g.save(); } };
  g.has = (id) => g.w.clues.includes(id);
}
