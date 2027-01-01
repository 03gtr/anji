/**
 * Things for the two of them that both have to want: a bout with gloves, a prank battle, a race on foot, a treasure of which
 * each knows only half. They use the agreement chapters are played by (a plan, a yes, a scene at the room), so the room, its
 * rules and its two seats stay exactly as they are; what is said between the devices while one is open lives and dies there.
 *
 * One truth for each thing: what was done to somebody is said by their own device. Whoever leaves, or loses the line, ends it
 * for both, and nothing of it stays behind: no timer, no meter, no glove, no box in the snow.
 */
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';
import { num } from '../ui/hud.js';
import { createFighter } from '../play/spar.js';
import { PRANKS, unseen, worth } from '../play/pranks.js';

/** The id is what crosses the line; an older game on the other device does not know it, so it is offered only to a new one. */
export const BOUTS = {
  spar: { title: 'مباراة مزاح', text: 'قفازات ناعمة ونجوم. وگعتين وتخلص.', where: ['garden', 0, 14], near: 5 },
  pranks: { title: 'حرب مقالب', text: 'ثلاث دقايق. اللي ينمسك من ورا نقطة زيادة.', where: ['market', 0, 9], near: 14, s: 180 },
  footrace: { title: 'سباق جري', text: 'من بوابة الحديقة، لفّة، وترجعون. القفز مسموح.', where: ['garden', 0, 25], near: 7, s: 150 },
  treasure: { title: 'كنز بنصّين', text: 'واحد يعرف وين، والثاني يعرف شلون ينفتح. لازم تحچون.', where: ['garden', 0, 14], near: 9, s: 420 },
};
/** What the game says of itself to the room: `p1` as always, and that it knows these. */
export const SPEAKS = 3;
export const speaks = (build, n = 2) => Number(/^p\d+\.(\d+)$/.exec(build ?? '')?.[1] ?? 0) >= n;

/** The same numbers on both devices from the same beginning. */
export const seeded = (seed) => { let n = (Math.floor(Math.abs(seed)) % 2147483646) + 1; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; };
const HIDES = [['garden', -13.6, 14.6, 'يم سياج الحديقة، بالزاوية'], ['garden', 14.6, 12.4, 'گبال الكراج'], ['garden', -15.4, -4.2, 'جوّه العريش'], ['garden', 9.6, 17.8, 'يم البوابة من جوّه'], ['church', -7.6, 9.4, 'بساحة الكنيسة'], ['church', 8.2, 11.2, 'يم درج الكنيسة'], ['school', -7.4, 9.2, 'بساحة المدرسة'], ['market', 9.8, -6.8, 'ورا بسطات السوگ'], ['market', -11.6, 8.4, 'بحافة السوگ']];
const SIGNS = ['نجمة', 'قمر', 'وردة', 'سمچة', 'مفتاح', 'جرس'];
/** Four boxes: for each, who knows the place and who knows its sign. Pure: both devices work out the same. */
export function hoard(seed) {
  const r = seeded(seed), pool = HIDES.slice(), out = [];
  for (let i = 0; i < 4; i++) { const at = pool.splice(Math.floor(r() * pool.length), 1)[0]; out.push({ i, site: at[0], x: at[1], z: at[2], words: at[3], sign: Math.floor(r() * SIGNS.length), place: i % 2 ? 'anji' : 'ryan', key: i % 2 ? 'ryan' : 'anji' }); }
  return out;
}
/** The way of a race: out of the gate, round, and back. */
export const lap = () => [['garden', 0, 27], ['garden', 27, 24], ['garden', 30, -2], ['garden', 27, -26], ['garden', -2, -30], ['garden', -28, -25], ['garden', -30, 2], ['garden', -26, 25], ['garden', 0, 27]].map(([s, x, z]) => local(SITES[s], x, z));

export function addBouts(g, D, L) {
  const { hud, sound } = g, role = () => L.role, mateId = () => (L.role === 'ryan' ? 'anji' : 'ryan');
  let on = null, past = '', shut = 0;
  const of = (s) => `${s.n}:${s.at}`, open = () => Boolean(on) && L.state === 'on' && L.doc.scene?.n === on.n;
  const say = (...e) => { if (open()) L.scene(on.n, e); };
  const body = () => g.actors[mateId()];
  const her = (m, f) => (role() === 'anji' ? f : m);

  /** Is this something that both of these games know? */
  D.bouts = { list: BOUTS, get on() { return on?.id ?? null; }, may: () => speaks(L.theirs().build), is: (id) => Object.hasOwn(BOUTS, id), stop: () => stop('quit') };
  // while one is open its own mark stands: news from the room redraws the goal of the free world, and must not wipe it away
  const aim = (text, at, hint) => { if (on) on.goal = text ? [text, at, hint] : [null]; g.goal(text, at, hint); }, free = g.freeGoal;
  g.freeGoal = () => (on ? g.goal(...(on.goal ?? [null])) : free?.());
  const join = D.join;
  D.join = () => {
    const s = L.doc.scene; if (!s || !Object.hasOwn(BOUTS, s.id)) return on ? stop('over') : join?.();
    // already out of it here, and the room still has it: a line that broke and came back at once. Nobody plays on alone.
    if (!on && of(s) === past) { if (L.state === 'on' && g.time > shut) { shut = g.time + 1.5; D.act({ do: 'end-scene', n: s.n }); } return; }
    if (on || D.arriving || g.busy || !D.there() || !g.freeOn || g.me.car) return;
    if (L.now() - s.at > 10 * 60000) { past = of(s); return void D.act({ do: 'end-scene', n: s.n }); }
    past = of(s); start(s);
  };

  function start(s) {
    const B = BOUTS[s.id], at = local(SITES[B.where[0]], B.where[1], B.where[2]);
    on = { id: s.id, n: s.n, seed: s.at, lead: s.lead === role(), B, at, stage: 'gather', t: 0, offs: [], them: { here: false }, beat: 0, quiet: 0 };
    hud.toast(`${B.title}: ${her('روح', 'روحي')} للعلامة، و${D.name()} ${D.he('يجي', 'تجي')} هم.`, 'good', 4600); sound.play('done');
    aim(`${B.title}: التقوا هنا`, at, 'من توصلون اثنينكم تبدي.');
  }
  /** Ends it here, and at the room. Whatever it had put into the world goes with it. */
  function stop(why) {
    const o = on; if (!o) return; if (open()) { L.scene(o.n, [['bye', why]]); D.act({ do: 'end-scene', n: o.n }); } on = null;
    for (const f of o.offs.splice(0)) try { f(); } catch (e) { console.error('[winter] bout', e); }
    if (g.fight.on?.foe.kind === 'duo') g.fight.stop(why); g.pranks.only = null; g.pranks.done = null; g.pranks.sprung = null; g.pranks.clear(); hud.meter(null); aim(null); if (!g.dead && g.freeOn) g.freeGoal?.();
    if (why === 'left' || why === 'line') hud.toast(why === 'line' ? 'انقطع الخط، وگفت المباراة. ماكو خسارة.' : `${o.B.title} وگفت. ماكو خسارة.`, '', 3200);
  }
  const done = (how, title, text) => { const o = on; if (!o || o.stage === 'end') return; o.stage = 'end'; o.t = 0; hud.meter(null); aim(null); hud.toast(title, how === 'lost' ? '' : 'good', 4600); if (text) hud.subtitle('', text, 4200); sound.play(how === 'lost' ? 'pick' : 'done'); if (how !== 'lost') g.me.h.gesture(g.who === 'anji' ? 'twirl' : 'champ'); g.grow.add(how === 'lost' ? 20 : 35); g.grow.count('together'); /* a won bout is counted by play/fight.js */ g.save(); };

  // ── each of them ──
  const PLAY = {
    spar: {
      begin() {
        const f = createFighter('duo'), T = body(); let seq = 0; const sent = new Map();
        const foe = { kind: 'duo', name: D.name(), body: T, f, struck(move, { front, hold }) { sent.set(++seq, move); say(['hit', seq, move, hold ?? 'shove', front ? 1 : 0, Math.round(g.me.x * 100) / 100, Math.round(g.me.z * 100) / 100]); }, freed() { say(['free']); }, step(dt) { if (f.state === 'down') { f.stateT -= dt; if (f.stateT <= 0) f.state = 'ready'; } }, threw(r) { say(['took', 0, 'thrown', r.poise, r.down ? 1 : 0, g.fight.me.poise, r.hold]); } };
        on.foe = foe; on.sent = sent; g.fight.start(foe, { onEnd: (why) => { if (on?.id === 'spar' && on.stage === 'play' && why !== 'won' && why !== 'lost') stop(why === 'quit' ? 'quit' : 'left'); } });
        const see = (e) => { if (e.k === 'end') done(e.how, e.how === 'won' ? her('فزت بالمباراة!', 'فزتي بالمباراة!') : `${D.name()} ${D.he('فاز', 'فازت')}. ${her('تريد', 'تريدين')} إعادة؟`); }; g.fight.events.add(see); on.offs.push(() => g.fight.events.delete(see));
      },
      step() { on.beat2 = (on.beat2 ?? 0) - 1; if (on.beat2 <= 0) { on.beat2 = 2; const m = g.fight.me; say(['now', Math.round(m.poise), m.downs, m.guard ? 1 : 0]); } },
      hear: {
        hit(seq, move, hold, front, x, z) {
          const a = g.me, F = g.fight; if (!F.on || F.on.over || typeof move !== 'string') return;
          // said to have reached: believed only if it could have, from where that one stood or stands
          const T = body(), d = Math.min(Math.hypot(T.x - a.x, T.z - a.z), Number.isFinite(x) && Number.isFinite(z) && Math.hypot(x - T.x, z - T.z) < 2 ? Math.hypot(x - a.x, z - a.z) : 9); if (d > 2.4) return say(['took', seq, 'none', 0, 0, F.me.poise]);
          const r = F.struck(move, { by: T, hold: String(hold) }); say(['took', seq, r.k, r.poise, r.down ? 1 : 0, F.me.poise]);
        },
        took(seq, k, poise, down, left, hold) {
          const F = g.fight, f = on.foe?.f; if (!F.on || !['hit', 'thrown', 'blocked', 'perfect', 'dodged', 'held', 'none'].includes(k)) return; const move = seq ? on.sent.get(seq) : 'grab'; if (!move) return; on.sent.delete(seq);
          if (Number.isFinite(left)) f.poise = Math.max(0, Math.min(100, left)); if (down) { f.downs++; f.state = 'down'; f.stateT = 1.5; }
          F.answer(move, { k, poise: Number(poise) || 0, shove: 0, down: Boolean(down), hold: ['shove', 'swing', 'trip'].includes(hold) ? hold : 'shove' });
        },
        free() { hud.toast('فلت!'.replace('فلت', D.he('فلت', 'فلتت')), '', 900); },
        now(p, downs) { const f = on.foe?.f; if (!f) return; if (Number.isFinite(p)) f.poise = Math.max(0, Math.min(100, p)); if (Number.isInteger(downs) && downs > f.downs && downs <= 3) f.downs = downs; },
      },
    },
    pranks: {
      begin() { on.mine = 0; on.theirs = 0; on.end = on.go + BOUTS.pranks.s * 1000; g.pranks.only = body; g.pranks.sprung = (t) => say(['sprung', Math.round(t.x * 100) / 100, Math.round(t.z * 100) / 100]); g.pranks.done = (r) => (r.k === 'box' ? say(['box', Math.round(r.x * 100) / 100, Math.round(r.z * 100) / 100]) : say(['do', r.k])); hud.toast(hud.el.classList.contains('is-touch') ? 'زر المقالب يم القفز. من ورا أحسن!' : 'Y للمقالب. من ورا أحسن!', 'hint', 4200); aim('حرب مقالب', () => { const b = body(); return b.root.visible ? [b.x, b.z] : null; }, 'تقرّب من ورا وبلا ركض.'); },
      step() { if (g.me.car) return stop('left'); const left = Math.ceil((on.end - L.now()) / 1000); hud.meter({ label: `${num(on.mine)} : ${num(on.theirs)} · ${num(Math.max(0, left))} ث`, value: Math.max(0, left / BOUTS.pranks.s), tone: left < 20 ? 'bad' : '' }); if (left <= 0) { const w = on.mine - on.theirs; done(w > 0 ? 'won' : w < 0 ? 'lost' : 'even', w > 0 ? her('إنت ملك المقالب!', 'إنتِ ملكة المقالب!') : w < 0 ? `${D.name()} ${D.he('ملك', 'ملكة')} المقالب هالمرة.` : 'تعادل! اثنينكم خطر.', `${num(on.mine)} مقابل ${num(on.theirs)}`); } },
      hear: {
        do(k) { const p = Object.hasOwn(PRANKS, k) ? PRANKS[k] : null, a = g.me, b = body(); if (!p || k === 'box' || a.car || g.busy || Math.hypot(a.x - b.x, a.z - b.z) > p.near + 1.2 || g.time < (on.safe ?? 0)) return say(['no']); on.safe = g.time + 1.5; const s = unseen(a, b), w = worth(k, s); b.h.gesture(p.by); g.pranks.suffer(a, k, b); on.theirs += w; g.grow.count('pranked'); say(['got', k, w, s ? 1 : 0]); },
        got(k, w, s) { if (!Object.hasOwn(PRANKS, k)) return; on.mine += Math.min(4, Math.max(0, Number(w) || 0)); g.pranks.suffer(body(), k, g.me); g.grow.count('pranks'); hud.toast(s ? `ما حس${D.he('', 'ت')} أبد! +${num(w)}` : `وصلت! +${num(w)}`, 'good', 1500); },
        sprung(x, z) { g.pranks.spring(Number(x), Number(z)); },
        no() { hud.toast('ما وصلت. بعد شوية.', '', 1200); },
        box(x, z) { if (Number.isFinite(x) && Number.isFinite(z) && Math.hypot(x - g.me.x, z - g.me.z) < 60) g.pranks.lay(x, z, mateId(), { on: () => { g.pranks.suffer(g.me, 'box', null); const w = worth('box', false); on.theirs += w; g.grow.count('pranked'); say(['got', 'box', w, 0]); } }); },
      },
    },
    footrace: {
      begin() { on.way = lap(); on.i = 1; on.other = 1; on.offs.push(() => on_gates.splice(0).forEach((p) => p.remove())); mark(); },
      step() {
        if (on.stage !== 'play') return; if (g.me.car) return stop('left'); const t = Math.max(0, (L.now() - on.go) / 1000);
        if (t > BOUTS.footrace.s) { on.mineT ??= 999; on.otherT ??= 999; return settle(); }
        if (on.i >= on.way.length) return hud.meter({ label: `${D.name()} ${num(Math.min(on.other, on.way.length - 1))}/${num(on.way.length - 1)} · ${num(Math.floor(t))} ث`, value: 1, tone: 'good' }); // arrived, and waiting
        const [x, z] = on.way[on.i]; hud.meter({ label: `${num(on.i)}/${num(on.way.length - 1)} · ${D.name()} ${num(on.other)} · ${num(Math.floor(t))} ث`, value: on.i / (on.way.length - 1), tone: on.i >= on.other ? 'good' : '' });
        if (Math.hypot(g.me.x - x, g.me.z - z) < 3.4) { on.i++; sound.play('pick'); if (on.i >= on.way.length) { on.mineT = t; say(['fin', Math.round(t * 100)]); aim(null); if (on.otherT === undefined) hud.toast('وصلت! ننتظر الثاني…', 'good', 2400); settle(); } else { say(['cp', on.i]); mark(); } }
      },
      hear: { cp(i) { if (Number.isInteger(i) && i >= on.other && i <= on.way.length) on.other = i; }, fin(t) { if (Number.isFinite(t) && t > 500) { on.otherT = t / 100; on.other = on.way.length - 1; settle(); } } },
    },
    treasure: {
      begin() { on.boxes = hoard(on.seed); on.k = 0; on.end = on.go + BOUTS.treasure.s * 1000; on.offs.push(() => on_props.splice(0).forEach((p) => p.remove())); lay(); },
      step() { const left = Math.ceil((on.end - L.now()) / 1000); hud.meter({ label: `الصناديق ${num(on.k)}/${num(4)} · ${num(Math.max(0, left))} ث`, value: on.k / 4, tone: left < 45 ? 'bad' : 'good' }); if (left <= 0) done('lost', 'خلص الوگت. المرة الجاية تحچون أسرع.', ''); },
      hear: { open(i) { if (i !== on.k) return; on.k++; sound.play('clue'); hud.toast(`${D.name()} ${D.he('فتح', 'فتحت')} الصندوق!`, 'good', 2400); lay(); } },
    },
  };
  const on_gates = [], on_props = [];
  function mark() { on_gates.splice(0).forEach((p) => p.remove()); const [x, z] = on.way[on.i], b = on.way[on.i - 1]; on_gates.push(g.prop('gate', { x, z, yaw: Math.atan2(x - b[0], z - b[1]), w: 5, on: true })); aim(`البوابة ${num(on.i)} من ${num(on.way.length - 1)}`, [x, z], 'ضغطتين على الركض وتمسك: أسرع، بس نفَسك يخلص.'); }
  function settle() { if (on.mineT === undefined || on.otherT === undefined) return; const w = on.otherT - on.mineT; done(w > 0.05 ? 'won' : w < -0.05 ? 'lost' : 'even', w > 0.05 ? her('سبقت!', 'سبقتي!') : w < -0.05 ? `${D.name()} ${D.he('سبق', 'سبقت')}.` : 'سوة بالضبط!', on.mineT < 900 ? `${her('وگتك', 'وگتچ')} ${num(Math.round(on.mineT * 10) / 10)} ثانية` : ''); if (on.mineT < 900) { const o = g.w.best.footrace; if (!o || on.mineT < o) g.w.best.footrace = Math.round(on.mineT * 10) / 10; } }
  /** The next box: its place is told to one, its sign to the other, and only the one with the sign can open it. */
  function lay() {
    on_props.splice(0).forEach((p) => p.remove()); on.unthing?.(); on.unthing = null; const b = on.boxes[on.k];
    if (!b) return done('won', 'لگيتوها كلها! فريق واحد.', 'الصندوق الأخير بيه بس ورقة: «سوة أحلى».');
    const [x, z] = local(SITES[b.site], b.x, b.z); on_props.push(g.build((q, f) => { q.box(f, 0, 0, 0.5, 0.34, 0, 0.26, [0.32, 0.2, 0.1], 4); q.box(f, 0, 0, 0.52, 0.36, 0.26, 0.34, [0.45, 0.3, 0.12], 4); q.box(f, 0, 0.185, 0.08, 0.02, 0.16, 0.28, [0.7, 0.55, 0.15], 3); }, { x, z, yaw: b.i }));
    if (b.place === role()) aim(`${her('إنت تعرف', 'إنتِ تعرفين')} المكان: ${b.words}`, null, [`${her('گوله', 'گوليله').replace('گوليله', D.he('گوليله', 'گوليلها')).replace('گوله', D.he('گوله', 'گوللها'))} وين: ${SITES[b.site].name}، ${b.words}.`]); else aim(`${her('إنت تعرف', 'إنتِ تعرفين')} العلامة: ${SIGNS[b.sign]}`, null, [`${D.name()} ${D.he('يعرف', 'تعرف')} المكان. ${her('اسأله', 'اسأليه')}، وبعدين ${her('افتح', 'افتحي')} بعلامة «${SIGNS[b.sign]}».`]);
    if (b.key === role()) { const off = g.thing({ id: 'duo-hoard', at: [x, z], r: 1.8, label: 'افتح الصندوق', act: () => g.safe((async () => { const k = await g.list('شنو العلامة؟', SIGNS.map((s, i) => ({ id: String(i), title: s, text: '' }))); if (k === null || k === undefined || !on || on.boxes?.[on.k] !== b) return; if (Number(k) !== b.sign) { sound.play('wrong'); hud.toast('ما انفتح. مو هاي.', '', 1800); return; } sound.play('done'); g.burst(x, g.space.floor(x, z) + 0.5, z, 20); on.k++; say(['open', b.i]); lay(); })()) }); on.unthing = off; on.offs.push(off); }
  }

  // ── the frame round all of them ──
  let t = 0;
  g.each((dt) => {
    if (!on) return;
    if (!D.on || !g.freeOn || g.dreams?.on || g.asleep) return stop('left');
    if (L.state === 'on' && L.doc.scene?.n !== on.n) return stop(on.stage === 'end' ? 'over' : 'left');
    on.quiet = L.state === 'on' && D.there() ? 0 : on.quiet + dt; if (on.quiet > 6) return stop('line');
    on.t += dt; t -= dt; if (t > 0) return; t = 0.12;
    if (on.stage === 'gather') {
      const d = Math.hypot(g.me.x - on.at[0], g.me.z - on.at[1]), here = d < on.B.near && !g.me.car; if (here !== on.here || on.t > 1.2) { on.here = here; on.t = 0; say(['here', here ? 1 : 0]); }
      if (here && on.them.here && on.lead && !on.go) { on.go = L.now() + 3600; say(['go', on.go]); count(); }
    } else if (on.stage === 'count') { const s = Math.ceil((on.go - L.now()) / 1000); if (s !== on.s) { on.s = s; if (s > 0 && s < 4) { hud.place(num(s), true); sound.play('tick'); } } if (s <= 0) { on.stage = 'play'; hud.place('يلا!', true); sound.play('ring', { f: 880 }); aim(null); PLAY[on.id].begin(); } } else if (on.stage === 'play') PLAY[on.id].step?.(); else if (on.stage === 'end' && on.t > 4.5) stop('over');
  });
  const count = () => { on.stage = 'count'; on.s = 99; };
  L.on('sc', (m) => {
    if (!on || m.n !== on.n || !Array.isArray(m.e)) return;
    for (const e of m.e) {
      if (!Array.isArray(e) || !on) continue; const [k, ...a] = e;
      if (k === 'here') { if (on.stage === 'play') { stop('left'); return; } on.them.here = a[0] === 1; /* asks to begin while this one plays: their page was opened anew */ } else if (k === 'go' && on.stage === 'gather' && Number.isFinite(a[0]) && Math.abs(a[0] - L.now()) < 15000) { on.go = a[0]; count(); } else if (k === 'bye') { if (on.stage !== 'end') { hud.toast(`${D.name()} ${D.he('وگّف', 'وگّفت')} ${on.B.title}.`, '', 3000); stop('over'); } } else if (on.stage === 'play') { const f = Object.hasOwn(PLAY[on.id].hear, k) ? PLAY[on.id].hear[k] : null; f?.(...a); }
    }
  });
  const old = g.dispose; g.dispose = () => { stop('gone'); old(); };
}
