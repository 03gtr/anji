/**
 * Pranks. Each has something done, something heard, and somebody who answers it in their own way; none of them touches a
 * save, a mission or a story, and nobody loses their legs for longer than a laugh. On one device they are for the people of
 * the village. Between the two players they exist only inside a prank battle both said yes to (duo/bouts.js).
 */
import { col, K } from '../world/batch.js';
import { UNLOCKS } from './grow.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** near: how close one must be; wait: seconds before the same again; level: from which it is known; by / to: the movements. */
export const PRANKS = {
  snow: { title: 'ثلجة بالرگبة', text: 'أحسن شي من ورا.', near: 2.2, wait: 6, by: 'cross', to: 'startle', points: 2 },
  toot: { title: 'صوت غريب', text: ['مو إنت. أكيد مو إنت.', 'مو إنتِ. أكيد مو إنتِ.'], near: 4, wait: 8, by: 'sneak', to: 'glance', points: 1 },
  pillow: { title: 'ضربة مخدة', text: 'ريش بكل مكان.', near: 1.9, wait: 8, by: 'pillow', to: 'stagger', points: 2 },
  water: { title: 'رشة مي', text: 'بهالبرد؟ أي، بهالبرد.', near: 2.4, wait: 12, by: 'shove', to: 'startle', then: 'shiver', points: 3 },
  cloud: { title: 'غيمة خصوصي', text: 'تثلج عليه وحده، وين ما راح.', near: 6, wait: 20, by: 'wave', to: 'glance', points: 2 },
  box: { title: 'علبة تنط', text: ['خليها بالدرب وابتعد. حتى إنت توگع بيها.', 'خليها بالدرب وابتعدي. حتى إنتِ توگعين بيها.'], near: 99, wait: 16, by: 'trip', to: 'flop', points: 3 },
};
/** From behind, and not running up to them: they had no idea. Pure. */
export const unseen = (victim, by) => Math.abs(wrap(Math.atan2(by.x - victim.x, by.z - victim.z) - victim.yaw)) > 1.9 && (by.v ?? 0) < 3;
export const worth = (k, sneaky) => (Object.hasOwn(PRANKS, k) ? PRANKS[k].points + (sneaky ? 1 : 0) : 0);

/** What they say to it: the first time, and when they have had enough of it. */
const SAYS = {
  anji: { snow: ['باااارد! ريان!', 'زين، تشوف.'], toot: ['… هذا إنت؟', 'لا تباوع عليّ!'], pillow: ['هاي منين طلعت؟!', 'المخدة الجاية إلك.'], water: ['بالشتا؟! إنت صاحي؟', 'شعري!'], cloud: ['ليش بس عليّ تثلج؟', 'هالغيمة تلحگني!'], box: ['آآآ! منو خلاها هنا؟', 'هههه، حلوة هاي.'] },
  ryan: { snow: ['آخ! ثلجة برگبتي!', 'هاي مسجلة عندي.'], toot: ['… أنجي؟', 'ما سمعت شي. ولا إنتِ.'], pillow: ['من وين جبتِ مخدة؟!', 'أوكي، هاي حرب.'], water: ['بهالبرد أنجي؟!', 'الجاكيت بعده جديد!'], cloud: ['شنو هالغيمة؟', 'زين، تعودت عليها.'], box: ['ووووه!', 'أعترف: ما توقعتها.'] },
  other: { snow: ['ههه، ذكّرتوني بزماني.'], toot: ['… الكلب، أكيد الكلب.'], pillow: ['ريش؟ بالسوگ؟'], water: ['يا جماعة، شتا!'], cloud: ['الجو تخبّل اليوم.'], box: ['يمه!'] },
};

const EMOTES = { stretch: 'تمغّط', laugh: 'ضحكة', wave: 'سلام' };

export function addPranks(g) {
  const { hud, sound, controls } = g, F = g.fight;
  const wait = {}, told = {}, traps = new Set(), clouds = new Map(); let revenge = null;
  const P = (g.pranks = { wait, get list() { return PRANKS; }, get boxes() { return traps.size; } });

  /** What it does to whoever it is done to. Also played for the other player's body, and for one's own when it comes back. */
  P.suffer = (a, k, by, { quiet = false } = {}) => {
    const p = PRANKS[k], y = a.y + 1.35; if (!p) return; const mine = a === g.me;
    if (a.h.state.pose !== 'stand' || a.car) return;
    a.h.gesture(p.to); if (p.then) setTimeout(() => { if (!g.dead && a.h.state.pose === 'stand' && !a.car) a.h.gesture(p.then); }, 980);
    a.h.feel({ browUp: 0.9, open: 0.45 }); setTimeout(() => { if (!g.dead) a.h.feel(quiet ? {} : { smile: 0.9, squint: 0.4 }); }, 1100);
    if (k === 'snow') { g.burst(a.x, y + 0.1, a.z, 18, 'snow'); sound.play('step', { on: 'snow' }); sound.play('bonk', { v: 0.3 }); }
    if (k === 'toot') { sound.play('toot'); for (const o of Object.values(g.actors)) if (o !== a && !o.car && o.root.visible && g.dist(o.id, a.id) < 9) o.h.lookAt?.(g.headOf(a.id)); }
    if (k === 'pillow') { g.burst(a.x, y, a.z, 22, 'snow'); sound.play('bonk', { v: 0.5 }); if (mine) g.cam.shake(0.25); }
    if (k === 'water') { g.burst(a.x, y + 0.2, a.z, 30, 'drop'); sound.play('splash'); if (mine) g.cam.shake(0.3); }
    if (k === 'cloud') { clouds.get(a)?.o.remove(); sound.play('glow', { n: 1 }); clouds.set(a, { t: 9, tick: 0, o: g.build((b) => { for (const [x, yy, z, r] of [[0, 0, 0, 0.24], [0.22, -0.03, 0.03, 0.17], [-0.23, -0.02, -0.02, 0.18], [0.06, 0.09, -0.1, 0.16]]) b.ball(x, yy, z, r, r * 0.7, r, col('#dfe6f2'), K.cloth, { seg: 9, lump: 0.1 }); }, { x: a.x, z: a.z, y: a.y + 2.4 }) }); }
    if (k === 'box') { sound.play('boing'); g.burst(a.x, a.y + 0.6, a.z, 20); if (mine) g.cam.shake(0.5); }
    if (mine) g.buzz?.([20, 40, 20]);
    void by;
  };
  const say = (a, k) => { if (g.duo?.on) return; const l = (SAYS[a.id] ?? SAYS.other)[k], n = (told[a.id] = (told[a.id] ?? 0) + 1); hud.subtitle(g.names(a.id), l[Math.min(l.length - 1, n > 2 ? 1 : 0)], 2400); };

  /** Somebody within reach, the nearest one in front. In a prank battle there is only one it may be. */
  const target = (r) => { const a = g.me; let best = null, bd = r; for (const o of P.only ? [P.only()] : Object.values(g.actors)) { if (!o || o === a || o.kind !== 'human' || o.car || !o.root.visible || o.space !== g.space.name) continue; const d = Math.hypot(o.x - a.x, o.z - a.z); if (d < bd) { bd = d; best = o; } } return best; };
  P.target = target;
  /** Does one now. Returns what came of it: { k, to, sneaky } or null. */
  P.play = (k) => {
    const p = Object.hasOwn(PRANKS, k) ? PRANKS[k] : null, a = g.me; if (!p || !F.may() || F.on) return null;
    if (g.duo?.on && !P.only) { hud.toast(g.her(['المقالب بينكم إلها مباراة: اعزم من تلفون الحديقة.', 'المقالب بينكم إلها مباراة: اعزمي من تلفون الحديقة.']), 'hint', 3200); return null; }
    if ((wait[k] ?? 0) > g.time) { hud.toast('هاي بعدها ما تحضّرت.', '', 1400); return null; }
    if (k === 'box') { const x = a.x - Math.sin(a.yaw) * 0.75, z = a.z - Math.cos(a.yaw) * 0.75; if (g.indoors || !P.lay(x, z, a.id)) return null; wait[k] = g.time + p.wait; a.h.gesture(p.by); sound.play('click'); hud.toast('انحطت. ابتعد عنها.'.replace('ابتعد', g.who === 'anji' ? 'ابتعدي' : 'ابتعد'), '', 1800); P.done?.({ k, x, z }); return { k, to: null, sneaky: false }; }
    const o = target(p.near); if (!o) { hud.toast(g.her('ماكو أحد قريب. تقرّب أكثر.'), 'hint', 1800); return null; }
    wait[k] = g.time + p.wait; const sneaky = unseen(o, a), r = { k, to: o, sneaky }; a.yaw = Math.atan2(o.x - a.x, o.z - a.z); a.h.gesture(p.by);
    if (P.done) { P.done(r); return r; } // the other player's own device says how it went
    setTimeout(() => { if (g.dead || !g.freeOn || o.car) return; P.suffer(o, k, a); if (k === 'toot') g.noticed?.('toot'); if (o.id === g.mate()) g.recall?.('prank'); say(o, k); hud.toast(sneaky ? 'ما حس بيك أبد!'.replace('ما حس بيك', g.who === 'anji' ? 'ما حس بيچ' : 'ما حس بيك') : 'طخ! وصلت.', 'good', 1600); g.grow?.add(sneaky ? 6 : 4); g.grow?.count('pranks'); if (['ryan', 'anji'].includes(o.id) && Math.random() < 0.6) revenge = { t: 18 + Math.random() * 30, id: o.id }; }, k === 'toot' ? 500 : 330);
    return r;
  };
  /** Puts a box down. Whoever steps on it first has found it. */
  P.lay = (x, z, by, { on = null } = {}) => {
    for (const s of g.space.solids(x, z)) if (Math.hypot(s.x - x, s.z - z) < (s.r ?? Math.min(s.w, s.d) / 2) + 0.35) { hud.toast('هنا ما يصير، ماكو مكان.', '', 1500); return null; }
    if (traps.size > 3) [...traps][0].remove();
    const o = g.build((b, f) => { b.box(f, 0, 0, 0.3, 0.3, 0, 0.16, col('#7a3fa8'), K.paint); b.box(f, 0, 0, 0.32, 0.06, 0.16, 0.175, col('#ffd45e'), K.paint); b.box(f, 0, 0, 0.06, 0.32, 0.16, 0.18, col('#ffd45e'), K.paint); }, { x, z });
    const T = { x, z, by, on, live: g.time + 1.2, end: g.time + 120, remove() { traps.delete(T); o.remove(); } }; traps.add(T); return T;
  };
  /** The same box, gone off on the other device. */
  P.spring = (x, z) => { for (const t of [...traps]) if (Math.hypot(t.x - x, t.z - z) < 0.1) t.remove(); };
  P.clear = () => { for (const t of [...traps]) t.remove(); for (const [a, c] of clouds) { c.o.remove(); clouds.delete(a); } revenge = null; };
  /** A movement for the joy of it: the ones everybody knows, and what a level has opened. */
  P.emote = (id) => { if (!F.may() || F.on || (EMOTES[id] === undefined && !g.grow.has(id))) return false; g.me.h.gesture(id); g.noticed?.('dance'); g.me.h.feel({ smile: 0.9, squint: 0.3 }); setTimeout(() => { if (!g.dead) g.me.h.feel({}); }, 1600); if (g.withMe() && !g.duo?.on && Math.random() < 0.5) setTimeout(() => { const m = g.actors[g.mate()]; if (!g.dead && g.freeOn && m.h.state.pose === 'stand' && !m.car) m.h.gesture(id === 'dance' ? 'dance' : 'laugh'); }, 500); return true; };
  P.menu = () => { if (!F.may() || F.on) return; g.safe((async () => {
    const k = await g.list(g.her('شنو ببالك؟'), [...Object.entries(PRANKS).map(([id, p]) => ({ id, title: p.title, text: g.her(p.text), note: (wait[id] ?? 0) > g.time ? 'تتحضّر…' : 'مقلب' })), ...[...Object.entries(EMOTES), ...UNLOCKS.filter((u) => u.kind === 'emote' && g.grow.has(u.id)).map((u) => [u.id, u.name])].map(([id, name]) => ({ id: `e:${id}`, title: g.her(name), text: '', note: 'حركة' }))]);
    if (k?.startsWith('e:')) P.emote(k.slice(2)); else if (k) P.play(k);
  })()); };
  controls.on('prank', () => P.menu());

  g.each((dt) => {
    if (g.paused) return;
    if (!g.freeOn && (traps.size || clouds.size || revenge)) return P.clear();
    for (const [a, c] of clouds) { c.t -= dt; c.tick -= dt; if (c.t <= 0 || a.car || !a.root.visible) { c.o.remove(); clouds.delete(a); continue; } const m = c.o.mesh.position; m.x += (a.x - m.x) * Math.min(1, dt * 3); m.z += (a.z - m.z) * Math.min(1, dt * 3); m.y = a.y + 2.35 + Math.sin(g.time * 2) * 0.04; if (c.tick <= 0) { c.tick = 0.22; g.burst(m.x, m.y - 0.35, m.z, 1, 'snow'); } }
    for (const t of [...traps]) {
      if (g.time > t.end) { t.remove(); continue; } if (g.time < t.live) continue;
      // the other player's own device finds out whether they stepped on it
      for (const a of Object.values(g.actors)) if (a.kind === 'human' && !a.car && !a.remote && a.root.visible && Math.hypot(a.x - t.x, a.z - t.z) < 0.5 && !a.m?.air) { t.remove(); P.sprung?.(t); if (t.on) t.on(a); else { P.suffer(a, 'box', null); if (a === g.me) hud.toast(t.by === a.id ? g.her(['وگعت بمقلبك!', 'وگعتي بمقلبچ!']) : 'مقلب!', '', 1800); else { say(a, 'box'); g.grow?.add(6); g.grow?.count('pranks'); } if (a === g.me) g.grow?.count('pranked'); } break; }
    }
    // it comes back: not at once, never while something else is going on, and never from a player's own hands
    if (revenge && !g.busy && !F.on && !g.duo?.on && !g.me.car && !g.indoors) { revenge.t -= dt; const o = g.actors[revenge.id]; if (revenge.t <= 0 && F.may() && o && !o.car && o.space === g.space.name && g.dist(revenge.id, g.who) < 2.4) { const k = ['snow', 'toot', 'pillow'][Math.floor(Math.random() * 3)]; revenge = null; o.h.gesture(PRANKS[k].by); setTimeout(() => { if (g.dead || !g.freeOn || g.busy) return; P.suffer(g.me, k, o); hud.subtitle(g.names(o.id), 'وحدة بوحدة!', 1900); g.grow?.count('pranked'); g.grow?.add(3); }, 340); } }
  });
}
