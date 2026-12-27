/** Two people who are apart, and what happens when one of them calls, asks, arrives or is found. */
import { SITES } from '../world/places.js';
import * as C from './calls.js';

/** The next way of saying it: never the same one twice running. */
export function vary(g, key, list) { const p = g.w.picks, k = `say-${key}`, i = ((p[k] ?? Math.floor(g.time) % list.length) + 1) % list.length; p[k] = i; return list[i]; }
/** Words through the phone: the picture stays with whoever holds it. */
export async function through(g, lines) { if (!g.car) g.frame(g.who, null, 'mid', { ease: 0.8 }); await g.say(lines, { keep: true }); }

/** What happens when somebody who was called stands there. */
async function arrived(g, reason) {
  const said = g.who === 'anji' ? C.THERE[reason] ?? C.THERE.here : [[{ s: 'anji', t: 'وصلت. شنو صاير؟', m: 'smile' }, { s: 'ryan', t: 'ولا شي. اشتقت للحچي بلا تلفون.', m: 'soft' }], [{ s: 'anji', t: 'گلت خمس دقايق، وصارت أربع.', m: 'tease' }, { s: 'ryan', t: 'أحسبها إلچ.', m: 'smile' }]];
  await g.say(vary(g, `there-${reason}`, said));
  if (reason === 'dogs') { for (const d of ['snooki', 'husky']) { const a = g.actors[d]; if (a.space !== g.space.name || g.dist(d, g.who) > 20) { a.space = g.space.name; const [x, z] = g.pos(g.who); g.put(d, x + (d === 'husky' ? 6 : -6), z + 5, 0); } g.dogFollow(d); } g.sound.play('whistle'); await g.sleep(1.6); await g.say([{ s: g.who, m: 'laugh', t: 'هسه تسمعون؟ هسه؟' }]); }
}
async function stays(g) {
  if (g.who !== 'anji') return g.joinUp();
  const i = await g.choose(C.STAY);
  await g.say(vary(g, i ? 'leaves' : 'stays', i ? C.LEAVES : C.STAYS));
  if (i === 0) g.joinUp(); else await g.part();
}
/** Sets out, travels, arrives. The world goes on meanwhile. */
async function come(g, reason) {
  const m = g.mate();
  g.hang();
  g.moving = m;
  try {
    const far = Math.min(0.5, g.dist(m, g.who) / 12000 + 0.08);
    let inside = g.indoors;
    if (inside) {
      await g.sleep(4); g.pass(far); g.sound.play('house');
      g.hud.subtitle('', 'دگة على الباب.', 2200); await g.sleep(1.8);
      inside = g.space === g.house; // she may have walked out before he knocked: then he comes to where she is
    }
    if (inside) {
      const H = g.house;
      if (g.actors[m].car) g.leaveSeat(m);
      g.put(m, H.X, H.Z + 3.9, Math.PI); const [x, z] = g.pos(g.who);
      await g.walk(m, x + 1, z + 0.8, { near: 0.8, timeout: 6 });
    } else {
      g.goal(`${g.names(m)} بالطريق`, () => { const a = g.actors[m]; return a.space === 'world' ? g.pos(m) : null; }, g.who === 'anji' ? 'تگدرين تتمشين. يعرف وين تكونين.' : 'تگدر تتمشى. تعرف وين تكون.');
      await g.sleep(3); g.pass(far);
      await g.comes(g.who, { who: m });
    }
  } finally { g.moving = null; if (g.freeOn) g.freeGoal(); }
  await arrived(g, reason);
}
/** Opens the talk about what she needs. `asked`: she said it already in a message. */
export async function callMate(g, asked = null) {
  if (g.duo?.on) return g.hud.toast('ريان الحقيقي بنفس العالم هسه. دزّيله رسالة.', 'hint', 3200);
  const m = g.mate(), her = g.who === 'anji', p = g.plan(), now = () => g.now(), log = (k) => { g.w.phone.calls.push({ w: m, k, at: now() }); g.w.phone.calls = g.w.phone.calls.slice(-40); };
  if (g.indoors && g.space !== g.house) return g.hud.toast('الشبكة ضعيفة هنا. اطلعوا من الكراج أول.', 'hint', 2600);
  if (g.moving) return g.hud.toast(`${g.names(m)} بالطريق.`, '', 2200);
  if (g.withMe()) { await g.facing(m, g.who); await g.say([{ s: m, m: 'laugh', t: her ? 'أني يمچ. بس حلوة، دگي مرة ثانية.' : 'أني هنا! ليش تدگ؟' }]); return; }
  if (g.car && Math.abs(g.car.d.v) > 1) return g.hud.toast(g.her('وگّف السيارة أول، وبعدين دگ.'), 'hint', 2600);
  if (p.reach === 'asleep') {
    await g.ring(m, { rings: 4, answer: false }); g.hang(); log('none');
    const i = await g.choose(her ? C.SLEEPING.pick : ['خليها نايمة.', 'دگ مرة ثانية.'], { title: `${g.names(m)} ما ${her ? 'رد' : 'ردت'}. ${g.clockText()}، والقرية نايمة.` });
    if (i === 0) { if (her) { g.phone.mine('ryan', C.SLEEPING.letter); g.w.phone.woke = true; } return; }
  }
  await g.ring(m, { rings: p.reach === 'asleep' ? 3 : 1 });
  log('out'); g.w.phone.last = now();
  let coming = null;
  try {
    if (!her) { await through(g, [{ s: 'anji', t: p.reach === 'asleep' ? '…ألو؟ شنو الساعة؟' : 'ألو؟ هلا.', m: 'smile' }]); const i = await g.choose(['تعالي يمي؟', 'لا شي. بس حبيت أسمعچ.']); if (i === 0) { await through(g, [{ s: 'anji', t: 'جاية. لا تتحرك من مكانك.', m: 'smile' }]); coming = 'here'; } else await through(g, [{ s: 'anji', t: 'سمعتني. صوتي هسه يگلك: البس شي دافي.', m: 'tease' }]); } else {
      await through(g, [...vary(g, `hello-${p.reach}`, C.HELLO[p.reach]), { s: 'ryan', t: vary(g, 'ask', C.ASK), m: 'calm' }]);
      const v = asked ?? C.NEEDS_LIST[await g.choose(C.NEEDS_LIST.map((x) => x.t))].id;
      coming = await REASONS[v](g, p);
    }
  } finally { g.hang(); }
  if (coming) { await come(g, coming); if (coming === 'place') { g.joinUp(); return; } await stays(g); }
}
const places = (g) => Object.values(SITES).filter((s) => g.w.places.includes(s.id) && s.kind !== 'home');
async function willCome(g, p, reason) {
  if (p.reach === 'busy') { await through(g, [C.BUSY.ask]); const i = await g.choose(C.BUSY.pick); await through(g, i ? C.BUSY.now : C.BUSY.wait); if (i === 0) { g.w.phone.after = g.w.day; return null; } } else await through(g, vary(g, `coming-${reason}`, C.COMING[reason]));
  return reason;
}
const REASONS = {
  here: (g, p) => willCome(g, p, 'here'),
  dogs: (g, p) => willCome(g, p, 'dogs'),
  async place(g, p) {
    const l = places(g).slice(0, 12), v = await g.list(C.PLACE.ask, l.map((s) => ({ id: s.id, title: s.name, text: '', note: '' })));
    if (!v) return null;
    g.way = { name: SITES[v].name, at: SITES[v].gate }; g.freeGoal();
    if ((await g.choose(C.PLACE.how)) === 1) return willCome(g, p, 'place');
    await through(g, vary(g, 'way', C.PLACE.way));
    return null;
  },
  async lost(g) {
    const [x, z] = g.pos(g.who), s = g.indoors ? SITES.garden : Object.values(SITES).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0], far = !g.indoors && g.dist(g.who, 'garden') > 60;
    if (far) { g.way = { name: SITES.garden.name, at: SITES.garden.gate }; g.freeGoal(); }
    await through(g, C.lost(s.name, far));
    return null;
  },
  async stuck(g, p) {
    const goal = g.hud.goal, q = g.w.hunt.step > 0 && !g.hunt.done ? g.hunt.step : null, l = q ? q.hints : goal?.hint ? [goal.hint].flat() : [], what = q ? q.goal : goal?.text;
    if (!l.length) { await through(g, C.STUCK.nothing); return null; }
    await through(g, C.STUCK.what(what));
    for (let i = 0; ; i++) {
      await through(g, [{ s: 'ryan', t: l[Math.min(i, l.length - 1)], m: i ? 'calm' : 'think' }]);
      const more = i < l.length - 1, k = await g.choose(['وصلت الفكرة.', ...(more ? ['أوضح شوية.'] : []), 'تعال نشوفها سوة.']);
      if (k === 0) { await through(g, C.STUCK.got); return null; }
      if (more && k === 1) continue;
      // with him comes also the way there
      if (q) { g.way = { name: q.goal, at: g.spot(q.site, ...q.at) }; g.freeGoal(); }
      return willCome(g, p, 'here');
    }
  },
  async talk(g) {
    const l = C.CHATS.filter((c) => !c.when || c.when(g.w)), seen = g.w.seen, c = l.find((x) => !seen.includes(`chat-${x.id}`)) ?? vary(g, 'chat', l);
    if (!seen.includes(`chat-${c.id}`)) seen.push(`chat-${c.id}`);
    await through(g, c.lines); const i = await g.choose(c.ask); await through(g, c.back[i]);
    return null;
  },
};
/** He rings, now and then. Not taking it is fine. */
export async function heRings(g) {
  const l = C.RINGS, r = l.find((x) => !g.w.seen.includes(`ring-${x.id}`)) ?? vary(g, 'ring', l), now = g.now();
  let took = false;
  try { took = await g.rung('ryan'); } finally { g.w.phone.calls.push({ w: 'ryan', k: took ? 'in' : 'missed', at: now }); } // cut off by a chapter that begins: missed too
  if (!took) { g.note('call', 'مكالمة فايتة من ريان.'); return; }
  if (!g.w.seen.includes(`ring-${r.id}`)) g.w.seen.push(`ring-${r.id}`);
  try { await through(g, r.lines); const i = await g.choose(r.ask); await through(g, r.back[i]); g.w.phone.last = g.now(); } finally { g.hang(); g.save(); }
}
/** Come upon at his own things, or where he said he would wait. */
export async function found(g) {
  const m = g.mate(), her = g.who === 'anji', p = g.plan(), met = p.id === 'meet';
  g.actors[m].goal = null;
  await g.facing(m, g.who);
  if (met) { g.w.phone.meet = null; await g.say(vary(g, 'met', C.MET)); return g.joinUp(); }
  await g.say(her ? [{ s: 'anji', t: 'هلا.', m: 'smile' }, ...(C.FOUND[p.id] ?? C.FOUND.evening)] : [{ s: 'ryan', t: 'هلا بيچ.', m: 'smile' }, { s: 'anji', t: 'هلا. چنت أفكر أدگ.', m: 'smile' }]);
  const i = await g.choose(['نمشي سوة؟', her ? 'كمّل شغلك. بس سلام.' : 'كمّلي. بس سلام.']);
  if (i === 0) { await g.say(her ? vary(g, 'stays', C.STAYS) : [{ s: 'anji', t: 'يلا.', m: 'smile' }]); g.joinUp(); } else await g.say([{ s: m, t: 'أحلى سلام.', m: 'soft' }]);
}
