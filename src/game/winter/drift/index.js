/**
 * The track in the world: put up when somebody comes near, driven alone or by turns, scored by score.js. A round never takes
 * the world away: the car is really there, and whoever else is on the line sees it drive. The picture (place.js) is loaded
 * with it, not with the winter.
 */
import { h } from '../../ui/dom.js';
import { num } from '../ui/hud.js';
import { height } from '../world/terrain.js';
import { CARS } from '../vehicles/drive.js';
import { addBooths } from './booths.js';
import { freshDrift, has, result, STYLES } from './keep.js';
import { createLap, createScore, GOALS, wrongWay } from './score.js';
import { ahead, at, GATE, HALF, near, on, PAD, START, TRACK, wall, ZONES } from './track.js';

/** The rounds one drives alone. `s`: how long there is, at most. */
export const ROUNDS = {
  solo: { title: 'جولة درفت', text: 'دورتين. زحلقة طويلة ونظيفة، بلا ما تلمس التايرات.', laps: 2, s: 170 },
  ghost: { title: 'سباق الشبح', text: 'ثلاث دورات ويا أسرع دورة سويتها إنت. هنا السرعة، مو الزحلقة.', laps: 3, s: 260 },
};
/** Where each of them stands with a car before the track: beside one another in the yard. */
export const SLOT = { ryan: [PAD.x - 3, PAD.z + 2.5], anji: [PAD.x + 3, PAD.z + 2.5] };
const FACE = Math.atan2(at(GATE.s).x - PAD.x, at(GATE.s).z - PAD.z);
const JOKES = [
  ['سنوكي يباوع على التايرات. يفكر بشي مو زين.', 'sniff'], ['سنوكي دار حول نفسه مرتين. هذا درفت كلاب.', 'spin'], ['سنوكي نفض روحه. إجاه دخان بعينه.', 'shake'], ['سنوكي گعد على خط البداية. يگول: الجولة الجاية إلي.', 'sit'], ['سنوكي انسدح. هو حكم، والحكم تعبان.', 'lie'],
];

export function addDrift(g) {
  const { hud, sound, controls } = g, book = () => (g.w.drift ??= freshDrift());
  let M = null, place = null, loading = false, failed = -99, turn = null, smoke = null, glow = null, told = false, joke = 0;
  const her = (m, f) => (g.who === 'anji' ? f : m);

  // ── the ground of it, for wheels and for feet ──
  const pave = {
    floor: (x, z) => (Math.abs(x - TRACK.x) < TRACK.r + 2 && Math.abs(z - TRACK.z) < TRACK.r + 2 && on(x, z) ? height(x, z) + M.LAID : null),
    wall: (p, r) => (Math.abs(p.x - TRACK.x) < TRACK.r && Math.abs(p.z - TRACK.z) < TRACK.r ? wall(p, r, { gate: !turn || turn.t < 0 }) : null),
    /** A car that does not get anywhere is put back on the line, and not on some street. */
    free(c) { if (!on(c.d.x, c.d.z)) return false; back(c); return true; },
  };
  let lamps = [];
  (g.lit ??= new Set()).add((x, z) => (place ? lamps.filter((p) => Math.hypot(p[0] - x, p[1] - z) < 34).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)) : []));
  async function up() {
    if (place) return true; if (loading) { await g.until(() => !loading); return Boolean(place); } loading = true;
    try { M ??= await import('./place.js'); if (g.dead) return false; place = M.createPlace(g); lamps = M.LAMPS.map(([x, z]) => [x, z]); smoke = M.createSmoke(g); g.pave = pave; for (const a of Object.values(g.actors)) if (!a.car && a.space === 'world' && on(a.x, a.z)) a.y = pave.floor(a.x, a.z); return true; } catch (e) { console.error('[winter] track', e); failed = g.time; return false; } finally { loading = false; }
  }
  function down() { if (!place || turn) return; g.pave = null; place.remove(); smoke.dispose(); place = smoke = null; lamps = []; }
  const wear = () => { glow?.remove(); glow = null; const c = g.me?.car, s = STYLES.find((x) => x.id === book().style); if (M && c && place && on(c.d.x, c.d.z) && has(book(), book().style)) { glow = M.glowUnder(c, s); if (glow) glow.car = c; } };

  /** The car back on the line, looking forward, standing. */
  function back(c = g.car) { const d = c.d, e = near(d.x, d.z, true), p = at(e.s); g.putCar(c.id, p.x, p.z, p.yaw); d.v = 0; g.cam.recentre?.(p.yaw); if (turn) { if (Math.abs(e.d) < HALF) turn.score.bank(); else turn.score.drop(); } } // off the asphalt it is a way out of a crash, and that is not paid

  // ── what is seen of a round ──
  let el = null;
  function board(t) {
    el?.remove(); el = h(`<div class="w-drift" role="group" aria-label="الدرفت"><div class="w-dr-a"><b class="w-dr-v">٠</b><small class="w-dr-g"></small></div><div class="w-dr-m"><svg viewBox="0 0 120 58" aria-hidden="true"><path class="w-dr-arc" d="M12 54A48 48 0 0 1 108 54"/><path class="w-dr-ok" d="M12 54A48 48 0 0 1 108 54"/><path class="w-dr-ok is-b" d="M12 54A48 48 0 0 1 108 54"/><g class="w-dr-n"><path d="M60 54L60 14"/></g></svg><span class="w-dr-c"></span></div><div class="w-dr-z"><b class="w-dr-t"></b><small class="w-dr-l"></small></div></div>`);
    const x = h(`<div class="w-dr-b"><button type="button" class="w-ib" data-d="back" aria-label="رجوع للخط">↺</button><button type="button" class="w-ib" data-d="quit" aria-label="اطلع من الجولة">✕</button></div>`);
    x.addEventListener('click', (e) => { const d = e.target.closest('[data-d]'); if (!d || !turn) return; d.blur(); if (d.dataset.d === 'back') reset(); else quit(); });
    hud.el.querySelector('.w-hud').append(el, x); const bar = el; el = { bar, x, set(s, v) { const q = bar.querySelector(s); if (q.textContent !== v) q.textContent = v; }, remove() { bar.remove(); x.remove(); } }; hud.el.classList.add('is-drift'); void t;
  }
  function draw(t) {
    const S = t.score, open = Math.round(S.chain * S.mult), left = Math.max(0, Math.ceil(t.s - Math.max(0, t.t)));
    el.set('.w-dr-v', t.race ? clockOf(t.lapT) : num(S.put + open)); el.set('.w-dr-g', t.race ? `أحسن دورة: ${t.bestLap ? clockOf(t.bestLap) : '—'}` : t.goal ? `الهدف ${num(t.goal)}` : t.best ? `أحسن جولة ${num(t.best)}` : 'أول جولة');
    el.set('.w-dr-c', open > 20 ? `${num(open)} ×${num(S.mult)}` : S.zone >= 0 ? ZONES[S.zone].name : ''); el.set('.w-dr-t', `${num(Math.floor(left / 60))}:${num(left % 60).padStart(2, '٠')}`); el.set('.w-dr-l', `دورة ${num(Math.min(t.laps, t.lap.laps + 1))} من ${num(t.laps)}`);
    const side = Math.sign(t.car.d.side) || 1; el.bar.querySelector('.w-dr-n').style.transform = `rotate(${(side * Math.min(75, S.angle * 1.25)).toFixed(0)}deg)`; el.bar.dataset.on = String(S.angle >= 20 && S.angle <= 45 && S.chain > 0); el.bar.dataset.near = String(t.lost > 0);
  }
  const clockOf = (s) => `${num(Math.floor(s / 60))}:${num(Math.floor(s % 60)).padStart(2, '٠')}٫${num(Math.floor((s * 10) % 10))}`;
  function reset() { if (!turn || turn.t < 0 || g.paused) return; if (turn.t - (turn.resetAt ?? -9) < 1.5) return; turn.resetAt = turn.t; back(turn.car); sound.play('tick'); }
  controls.on('recentre', reset);

  /**
   * One turn behind the wheel. o: { laps, s, hot, goal, race, best, ghost }. Resolves { v, best, hits, longest, laps: [seconds], ok } or null when it was
   * left. The car must be hers or his already (seated()).
   */
  function drive(o) {
    const car = g.car, free = g.mayLeave; if (!car || turn) return Promise.resolve(null);
    return new Promise((ok) => {
      const e = at(START.s); g.putCar(car.id, e.x, e.z, e.yaw); car.d.v = 0; g.cam.recentre?.(e.yaw);
      turn = { ...o, car, t: -3.2, n: 4, lap: createLap(START.s), score: createScore({ hot: o.hot ?? -1 }), lapT: 0, times: [], rec: [], recT: 0, lost: 0, hold: g.hold(), bestLap: book().best.lap, ok(v) { const t = turn; if (!t) return; turn = null; t.hold?.(); g.mayLeave = free ?? null; el?.remove(); el = null; ice?.remove(); ice = null; hud.el.classList.remove('is-drift'); wear(); if (!g.dead && g.freeOn) g.freeGoal?.(); ok(v); } };
      g.mayLeave = () => false; board(turn); draw(turn); wear(); if (o.ghost) ice = M.createGhost(g, car.from);
    });
  }
  const quit = () => turn?.ok(null);
  let ice = null;
  g.each((dt) => {
    // what is worn, and the smoke of this one's own car
    if (smoke) { const c = turn?.car ?? g.car; const slide = (k) => { const d = k.d, v = Math.hypot(d.v, d.side ?? 0); return v > 4 ? Math.max(0, Math.min(1, (Math.abs(d.side ?? 0) - 1.1) / 6)) : 0; }; if (c && on(c.d.x, c.d.z)) smoke.step(g.paused ? 0 : dt, c.d, CARS[c.from], g.paused ? 0 : slide(c)); else smoke.step(g.paused ? 0 : dt, { x: 0, y: -99, z: 0, yaw: 0 }, CARS.zefiro, 0); if (Boolean(glow) !== Boolean(c && on(c.d.x, c.d.z) && book().style !== 'plain' && has(book(), book().style)) || (glow && glow.car !== c)) wear(); }
    const t = turn; if (!t) return; if (g.car !== t.car || g.indoors || g.inMenu) return quit(); const d = t.car.d;
    if (g.paused && Math.hypot(d.v, d.side) < 0.1) return; // a car that is still rolling out is still being driven: neither a touch nor a metre is free
    t.t += dt;
    if (t.t < 0) { const n = Math.ceil(-t.t); if (n < t.n && n > 0 && n < 4) { t.n = n; hud.place(num(n), true); sound.play('tick'); } return; }
    if (t.hold) { t.hold(); t.hold = null; hud.place('يلا!', true); sound.play('ring', { f: 880 }); g.cam.mode(g.cockpit ? 'cockpit' : 'chase', { yaw: g.cockpit ? 0 : d.yaw, time: 0.3 }); }
    const S = t.score.step(dt, d); t.lapT += dt;
    if (S.say === 'hit') { hud.toast('لمست التايرات. السلسلة انگطعت.', '', 1400); sound.play('bonk', { v: 0.4 }); } else if (S.say === 'off') hud.toast('طلعت من الخط. السلسلة انگطعت.', '', 1400); else if (Array.isArray(S.say) && !t.race) { sound.play('pick'); hud.toast(`+${num(S.say[1])}`, 'good', 1200); }
    t.recT -= dt; if (t.recT <= 0 && t.rec.length < 3600) { t.recT += 0.1; t.rec.push(Math.round((d.x - TRACK.x) * 10), Math.round((d.z - TRACK.z) * 10), Math.round(Math.atan2(Math.sin(d.yaw), Math.cos(d.yaw)) * 100)); }
    if (ice) { const p = book().ghost?.p, k = t.lapT * 10, i = Math.floor(k), f = k - i; if (p && (i + 1) * 3 + 2 < p.length) { const a = (q) => p[i * 3 + q] + (p[(i + 1) * 3 + q] - p[i * 3 + q]) * f, y0 = p[i * 3 + 2] / 100, y1 = p[(i + 1) * 3 + 2] / 100; ice.show(TRACK.x + a(0) / 10, TRACK.z + a(1) / 10, y0 + Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)) * f); } else ice.hide(); }
    if (t.lap.step(d.x, d.z)) {
      const s = Math.round(t.lapT * 10) / 10; t.times.push(s); sound.play('clue'); const b = book(), r = result(b, 'lap', s); if (r.best && t.rec.length >= 30) b.ghost = { t: s, p: t.rec.slice(0, 3600 - (3600 % 3)) }; if (r.best) t.bestLap = s; hud.toast(`${clockOf(s)}${r.best ? ' · أسرع دورة إلك' : ''}`, 'good', 2600); news(r); t.lapT = 0; t.rec = []; t.recT = 0; }
    t.lost = wrongWay(t.lap) ? 1 : 0; if (t.lost && !(t.told > t.t)) { t.told = t.t + 6; hud.toast('بالعكس! لف وارجع. R يرجعك للخط.', 'hint', 2600); }
    if (t.lap.laps >= t.laps || t.t >= t.s) { const r = { ...S.end(), laps: t.times, ok: t.lap.laps >= t.laps }; sound.play('done'); return t.ok(r); }
    if ((t.drawT = (t.drawT ?? 0) - dt) <= 0) { t.drawT = 0.08; draw(t); }
  });
  const news = (r) => { for (const s of r.opened) { hud.toast(`انفتح للسيارة: ${s.name}`, 'good', 4200); sound.play('clue'); } };

  // ── getting there, and in ──
  const mine = async () => (g.who === 'anji' ? 'hers' : g.takeOut());
  /** To the yard before the track, in one's own car. False when it could not be had. */
  async function seated() {
    if (!(await up())) { hud.toast('الحلبة ما نزلت كاملة على هذا الجهاز. جرّب مرة ثانية ويا الإنترنت.', 'hint', 4200); return false; }
    if (g.me.car && g.me.seat === 'driver' && on(g.car.d.x, g.car.d.z)) return true;
    await g.black(async () => { g.duo?.getUp?.(); if (g.indoors) g.goOut({}); if (g.me.car) await g.leave(g.who, { quick: true }); const id = await mine(), [x, z] = SLOT[g.who]; g.putCar(id, x, z, FACE); g.put(g.who, x + 1.9, z, FACE); g.settle(x, z); await g.enter(g.who, id, 'driver', { quick: true }); if (g.car) { g.putCar(id, x, z, FACE); g.car.d.v = 0; g.cam.mode('chase', { yaw: FACE, time: 0 }); g.cam.recentre(FACE); } });
    return Boolean(g.car && g.me.seat === 'driver');
  }
  /** Back in the yard, so that the asphalt is free for the next one. */
  const yard = async () => { if (!g.car || !place) return; const [x, z] = SLOT[g.who]; await g.black(async () => { g.putCar(g.car.id, x, z, FACE); g.car.d.v = 0; g.cam.recentre(FACE); }); };
  const teach = async () => {
    if (told || g.w.drift?.plays.solo) return; told = true; const t = hud.el.classList.contains('is-touch');
    await g.card({ kicker: 'شلون الدرفت', title: 'زحلقة، مو سرعة', text: t ? 'العصا لليمين واليسار، بنزين وبريك باليمين. قبل اللفّة: هاندبريك لحظة ويا الستيرن، وبعدين بنزين والستيرن عكس.' : 'WASD أو الأسهم. قبل اللفّة: مسافة (هاندبريك) لحظة ويا الستيرن، وبعدين بنزين والستيرن عكس. R يرجعك للخط.', ms: 7000 });
  };
  const goalOf = () => GOALS[g.settings.get().assist] ?? GOALS.normal, medal = (v) => (v >= goalOf() * 2.4 ? 'ذهب' : v >= goalOf() * 1.6 ? 'فضة' : v >= goalOf() ? 'برونز' : null);
  async function alone(k) {
    const R = ROUNDS[k]; if (turn || !(await seated())) return; await teach(); if (!g.car) return;
    for (;;) {
      const b = book(), was = b.best.solo, r = await drive({ laps: R.laps, s: R.s, goal: k === 'solo' ? goalOf() : 0, race: k === 'ghost', best: was, ghost: k === 'ghost' && Boolean(b.ghost) }); if (!r || g.dead) return;
      const lap = r.laps.length ? Math.min(...r.laps) : null;
      if (k === 'solo') { const q = result(b, 'solo', r.v); if (q.first) g.grow.add(30); else g.grow.add(10); news(q); const m = r.ok ? medal(r.v) : null; /* circling in one corner is no round */ await g.card({ kicker: q.best ? 'أحسن جولة إلك' : `أحسن جولة: ${num(b.best.solo)}`, title: m ? `${num(r.v)} · ${m}` : num(r.v), text: `أطول زحلقة ${num(r.longest)} ث، لمسات ${num(r.hits)}${m ? '' : r.ok ? `. الهدف ${num(goalOf())}` : '. الميدالية تريد الدورتين كاملات'}`, ms: 4200 }); } else await g.card({ kicker: R.title, title: lap ? clockOf(lap) : 'خلص الوگت', text: lap ? (lap <= (b.best.lap ?? 1e9) ? 'هذا صار الشبح الجديد. المرة الجاية تسابق روحك.' : `الشبح أسرع: ${clockOf(b.best.lap)}`) : 'ماكو خسارة. دورة وحدة كاملة تكفي حتى يطلع شبح.', ms: 4200 });
      g.save(); if (g.dead || !g.car) return; laugh(); const i = await g.choose(['مرة لخ', 'خل نرتاح']); if (i !== 0) break;
    }
    await yard();
  }
  /** Snooki, before and after, beside the asphalt and never on it. */
  function laugh() { const a = g.actors.snooki; if (!a?.root.visible || a.car || g.duo?.on) return; const [t, s] = JOKES[joke++ % JOKES.length], [x, z] = M.beside(near(g.car.d.x, g.car.d.z, true).s + 4, 11); g.put('snooki', x, z, 0); a.follow = null; a.h.stance(s); a.think = 6; hud.subtitle('', t, 4200); const era = g.time + 6; const off = g.each(() => { if (g.time > era) { off(); if (!g.dead && g.freeOn) g.dogFollow('snooki'); } }); }

  const booths = addBooths(g, { up, her, news, book });
  /** Everything there is to do here, as a page. */
  async function menu() {
    if (turn || g.busy) return; const b = book(), n = (k, f) => (b.best[k] !== undefined ? f(b.best[k]) : 'جديد');
    const k = await g.list(TRACK.name, [
      { id: 'solo', title: ROUNDS.solo.title, text: her(ROUNDS.solo.text, 'دورتين. زحلقة طويلة ونظيفة، بلا ما تلمسين التايرات.'), note: n('solo', (v) => `أحسن جولة: ${num(v)}`) }, { id: 'ghost', title: ROUNDS.ghost.title, text: her(ROUNDS.ghost.text, 'ثلاث دورات ويا أسرع دورة سويتيها إنتِ. هنا السرعة، مو الزحلقة.'), note: n('lap', (v) => `أسرع دورة: ${clockOf(v)}`) },
      ...(g.duo ? [{ id: 'duo', title: 'تحدّي الدرفت، ودرفت الفريق', text: 'لاثنين على جهازين: بالدور، ونفس الحساب.', note: 'من حديقة أنجي' }] : []), ...booths.items(), { id: 'learn', title: 'تجربة بالساحة', text: 'بلا وگت وبلا نقاط. دور حول الأقماع.', note: '' }, { id: 'style', title: 'ضو جوّه السيارة', text: 'ألوان تنفتح من اللعب. زينة وبس.', note: STYLES.find((s) => s.id === b.style)?.name },
    ]);
    if (!k || g.dead) return undefined; if (k === 'duo') return g.duo.open('coop'); if (k === 'style') return styles(); if (k === 'learn') { if (await seated()) { told = false; const p = book().plays.solo; if (!p) await teach(); hud.toast('دور حول الأقماع: هاندبريك لحظة، وبعدين بنزين خفيف.', 'hint', 5200); } return undefined; } if (ROUNDS[k]) return alone(k); return booths.play(k);
  }
  async function styles() { const b = book(), k = await g.list('ضو جوّه السيارة', STYLES.map((s) => ({ id: s.id, title: s.name, text: has(b, s.id) ? (b.style === s.id ? 'هذا عليها هسه' : 'مفتوح') : `مقفول: ${s.text}`, note: '' }))); if (!k) return; if (!has(b, k)) return void hud.toast('بعده مقفول. ينفتح من اللعب.', '', 2200); b.style = k; g.save(); wear(); sound.play('pick'); hud.toast('تبيّن من تكون على الحلبة.', 'good', 2600); }
  const run = (p) => g.safe(Promise.resolve(p));
  /** From anywhere: the yard, and then the page. */
  async function go(k = null) { if (turn || !g.freeOn || g.busy) return; if (g.indoors) return void hud.toast('اطلع برّه أول.', 'hint', 2200); if (!(await seated())) return; await (k ? (ROUNDS[k] ? alone(k) : booths.play(k)) : menu()); }

  const kiosk = [PAD.x, PAD.z + PAD.r - 1.5];
  function install(T) { for (const car of [false, true]) T({ id: `drift-${car ? 'car' : 'foot'}`, car, r: car ? 6 : 4.5, at: kiosk, when: () => Boolean(place) && !turn && (!car || Math.abs(g.car?.d.v ?? 9) < 1.5), lean: car ? 7 : 0, label: TRACK.name, act: () => run(menu()) }); }
  let t = 0; g.each((dt) => { if ((t += dt) < 0.7) return; t = 0; if (g.dead || turn) return; const [x, z] = g.indoors ? [1e6, 1e6] : g.pos(g.who), d = Math.hypot(TRACK.x - x, TRACK.z - z); if (d < 300 && !place && !loading && g.time - failed > 30) up(); else if (d > 420 && place) down(); });
  const old = g.dispose; g.dispose = () => { quit(); down(); booths.dispose(); glow?.remove(); g.pave = null; old(); };
  g.drift = { get on() { return Boolean(turn); }, get up() { return Boolean(place); }, get turn() { return turn; }, get M() { return M; }, ready: up, seated, yard, drive, quit, reset, go, menu, install, book, news, clockOf, run, booths, teach, place: () => TRACK, ahead };
}
