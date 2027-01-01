/**
 * «ساعة المي»: three stories after the winter, for each of them on their own device. A mission has two sides that are not copies:
 * what Ryan does on his, and what Anji does on hers, at the same hour. Neither waits for the other. What one of them prepared
 * can be shown to the other as four marks (signs.js) and then truly changes something there; without it everything can be played.
 *
 * A mission is a list of parts. Each part puts the scene together itself, so a mission broken off goes on from its last part.
 */
import { ARC1 } from './arc1.js';
import { ARC2, DECOYS } from './arc2.js';
import { ARC3 } from './arc3.js';
import { EXTRA, GEARS } from './extra.js';
import { ORCHARD, WORKSHOP, createTrailPlaces } from './places.js';
import { ofSign, toSign, markSvg, MARKS } from './signs.js';
import { askSign } from './sheets.js';
import { cleanTrail, WHO } from './keep.js';
import { SITES } from '../world/places.js';
import { esc, h } from '../../ui/dom.js';
import { openSheet } from '../ui/papers.js';
import { K, col } from '../world/batch.js';

const BRASS = col('#a8843f'), METAL = K.metal, EARTH = col('#6d543b'), DIRT = K.dirt;
const tag = (l, arc) => l.map((m) => ({ ...m, arc }));
export const ARCS = [
  { id: 'half', title: 'نص القرص', text: 'شباط، والثلج يرخي إيده. سنوكي يلگى شي، وهسكي تبوگ شي، وهم نفس الشي.' },
  { id: 'gold', title: 'حچي الكنز', text: 'الخبر يطلع من البيت لتر مي، ويوصل للسوگ جرّة ذهب. والمي يصعد.' },
  { id: 'night', title: 'ليلة المي', text: 'أربع أبواب، وجرس، وعجلتين. وليلة وحدة.' },
];
export const MISSIONS = [...tag(ARC1, 'half'), ...tag(ARC2, 'gold'), ...tag(ARC3, 'night')];
export { EXTRA, GEARS };
/** Whose sign says what, and what it does on the other device. */
export const SIGNED = {
  thaw: 'نقاط النص توصل: حلقتين من القفل ينحطن وحدهن بالمهمة الثانية.',
  treasure: 'مكان الكنز الچذاب: يطلع تل تراب هناك، وبيه شي.',
  crack: 'الدرب مضوّي: وگت أطول بليلة المي.',
  turn: 'وين راح المي بالجهاز الثاني: الكلام بالنهاية يعرف إذا اخترتوا نفس الشي.',
  ring: 'منو حچى الحچاية بالجهاز الثاني: يطلع سطر بالدفتر.',
};
export const XP = 60;
const ar = (n) => n.toLocaleString('ar-IQ'), side = (who) => (who === 'anji' ? 1 : 0), other = (who) => (who === 'anji' ? 'ryan' : 'anji');
export const titleOf = (m, who) => m.title[side(who)];
/** The mission a book goes on with: the one left half way, else the first that is not done. */
export const nextOf = (book) => (book.at && !book.done.includes(book.at.id) && MISSIONS.find((m) => m.id === book.at.id)) || MISSIONS.find((m) => !book.done.includes(m.id)) || null;
/** Open: those done, and the next one. The small ones open after the first story. */
export const isOpenTo = (book, id) => { const i = MISSIONS.findIndex((m) => m.id === id); return i < 0 ? EXTRA.some((e) => e.id === id && e.when(book)) : book.done.includes(id) || i === 0 || book.done.includes(MISSIONS[i - 1].id); };
/** What is left when a mission ends: done once, given for once, however often it is played. Returns what is given now. */
export function finish(book, id) {
  const first = !book.done.includes(id); if (first) book.done.push(id);
  if (book.at?.id === id) book.at = null;
  const pay = !book.paid.includes(id); if (pay) book.paid.push(id);
  return { first, xp: pay ? XP : 0 };
}
/** A sign read on this device, by whoever holds it. Returns the mission it belongs to, or null when it is not one, or is one's own. */
export function readSign(book, who, marks) {
  const s = ofSign(marks), m = s && MISSIONS[s.n]; if (!m || !SIGNED[m.id]) return null;
  if (s.who === who) return { own: true };
  book.got[m.id] = s.v; return { id: m.id, v: s.v };
}

export function addTrail(g) {
  const own = (t) => t.replaceAll('هسكي', g.names('husky')), told = (m, who) => own(titleOf(m, who)); // she is written «هسكي» below, and called what she is called
  g.w.trail = cleanTrail(g.w.trail);
  const { hud } = g, me = () => (g.self ?? g.who), book = (who = me()) => (g.w.trail ??= cleanTrail(null))[who];
  let keep = [];
  const sweep = () => { for (const p of keep.splice(0)) try { p.remove(); } catch { /* already gone */ } };
  const T = (g.trail = {
    ARCS, MISSIONS, EXTRA, book, WHO, open: (id, who = me()) => isOpenTo(book(who), id),
    /** Given up: the next time it begins from its first part. What was ended before, and what was ever given, stays. */
    cancel(id) { const b = book(); if (b.at?.id === id) { b.at = null; g.save(); } },
    has: (id) => book().done.includes(id), picks: () => book().picks,
    /** The places stand once the thaw has begun for whoever plays. */
    known: () => { const b = book(); return Boolean(b.done.length || b.at || String(g.running ?? '').startsWith('trail')); },
    next: () => nextOf(book()),
    get label() { const b = book(), m = nextOf(b); return m ? `${b.at?.id === m.id && b.at.part ? 'من نص المهمة: ' : ''}${told(m, me())}` : `خلصت: ${ar(b.done.length)} من ${ar(MISSIONS.length)}`; },
  });
  const S = (T.places = createTrailPlaces(g));

  const at = (place, x, z) => (SITES[place] ? g.spot(place, x, z) : S.at(place, x, z)), yawOf = (place) => SITES[place]?.yaw ?? (place === 'orchard' ? ORCHARD : WORKSHOP).yaw;
  /** What a mission holds in its hands. */
  function hands(m, part, from) {
    const b = book(), t = {
      S, part, resumed: part === from && part > 0, picks: b.picks,
      got: (id) => b.got[id], pick: (k, v) => { if (!b.done.includes(m.id)) b.picks[k] = v; /* what was chosen the first time is what happened */ }, best: (k, v) => { b.best[k] = Math.min(b.best[k] ?? Infinity, v); },
      keep: (p) => { keep.push(p); return p; },
      /** The hour is written down: coming back begins here. */
      save: () => { if (!b.done.includes(m.id)) b.at = { id: m.id, part }; g.save(); },
      card: () => g.card({ kicker: ARCS.find((a) => a.id === m.arc)?.title ?? 'ساعة المي', title: told(m, g.who), text: own(m.line[side(g.who)]), ms: 5200 }),
      solo(place, x, z, yaw = 0) { stage(place, x, z, yaw, false); }, pair(place, x, z, yaw = 0) { stage(place, x, z, yaw, true); },
    };
    const stage = (place, x, z, yaw, both) => {
      if (g.space.name !== 'world') { g.setSpace(null); S.under.close(); }
      const face = yawOf(place) + yaw, [px, pz] = at(place, x, z), c = Math.cos(face), s = Math.sin(face), beside = (a, bk) => [px + a * c - bk * s, pz - a * s - bk * c], mate = other(g.who), [mine, theirs] = g.who === 'anji' ? ['husky', 'snooki'] : ['snooki', 'husky'];
      g.put(g.who, px, pz, face); g.settle(px, pz); S.near();
      g.put(mine, ...beside(-1.1, 0.7), face); g.dogFollow(mine); g.put(mate, ...beside(1.2, 0.3), face); g.put(theirs, ...beside(1.9, 1), face); g.dogFollow(theirs);
      if (both) g.actors[mate].follow = { of: g.who, side: 0.95, back: 0.55, gap: 1.9 }; else for (const id of [mate, theirs]) { g.actors[id].space = 'away'; g.actors[id].follow = null; }
    };
    return t;
  }

  /** Plays one mission from the part it was left at (or from its beginning), and the world goes on where it ended. */
  T.play = async (id, { fresh = false } = {}) => {
    if (g.duo?.on) return hud.toast(g.her(['هاي حچاية كل واحد على جهازه. ارجع لعالمك أول.', 'هاي حچاية كل واحد على جهازه. ارجعي لعالمچ أول.']), 'hint', 3600);
    if (g.first.needed()) { await g.first.show(); if (g.dead || !g.self) return undefined; }
    const m = [...MISSIONS, ...EXTRA].find((x) => x.id === id), who = g.self ?? g.who; if (!m || !isOpenTo(book(who), id)) return undefined;
    if (g.who !== who) g.setWho(who);
    const b = book(who), parts = m[who], from = !fresh && b.at?.id === id && b.at.part < parts.length ? b.at.part : 0; let ended = false, gave = null;
    g.keepsake = true; g.mail.open(`trail-${id}`); // begun: its letter has said what it had to say
    await g.play(async () => {
      try {
        for (let p = from; p < parts.length; p++) { const t = hands(m, p, from); if (!m.small && !b.done.includes(id)) { b.at = { id, part: p }; g.save(); } await parts[p](g, t); }
        gave = finish(b, id); ended = true; await rest(m, gave);
      } finally { sweep(); for (const x of ['marius', 'sabri', 'jalal']) g.unload(x); g.pace = 1; for (const k of ['aim', 'gates', 'beat', 'ear', 'lit', 'haul', 'order', 'level']) T[k] = null; if (g.space.name === 'under') { const [x, z] = S.at('workshop', 0, 5); g.setSpace(null); g.put(g.who, x, z, 0); g.settle(x, z); for (const [i, d] of [other(g.who), 'snooki', 'husky'].entries()) g.put(d, x + 1.2 + i * 0.7, z + 0.6, 0); } S.under.close(); S.redo(); }
    }, `trail:${id}`);
    if (ended && !g.dead && !g.inMenu) after(m);
    return ended;
  };
  /** The end of a mission, still inside it: what it leaves behind. */
  async function rest(m, gave) {
    g.save(); g.sound.play('done'); if (gave.xp) g.grow.add(gave.xp);
    const last = MISSIONS.filter((x) => x.arc === m.arc).at(-1)?.id === m.id, arc = ARCS.find((a) => a.id === m.arc);
    await g.card({ kicker: last ? `خلص «${arc.title}»` : 'خلصت المهمة', title: told(m, g.who), text: own(m.memory[side(g.who)]), ms: 5600 });
  }
  function after(m) {
    const nx = T.next(); if (nx && !m.small) g.mail.send({ id: `trail-${nx.id}`, h: told(nx, me()), t: own(nx.line[side(me())]), go: `trail:${nx.id}` }, { quiet: true });
    if (SIGNED[m.id]) { const era = g.era; setTimeout(() => { if (!g.dead && g.era === era && g.freeOn && !hud.sheets.childElementCount) T.sign(m.id); }, 4600); return undefined; } // after what the village has to say has faded
    const n = T.next(); if (n && !m.small) hud.toast(`بعدها: ${told(n, g.who)}. من الدفتر، صفحة «الدرب».`, '', 5200); return undefined;
  }
  T.value = (m, who = me()) => (m.sign ? Number(m.sign({ picks: book(who).picks })) || 0 : 0);
  T.marks = (id, who = me()) => { const n = MISSIONS.findIndex((x) => x.id === id); return toSign(n, WHO.indexOf(who) === 1 ? 'anji' : 'ryan', T.value(MISSIONS[n], who)); };
  /** Four marks to be shown to the other one: said on the telephone, or held up to them. Nothing is sent. */
  T.sign = (id) => { const l = T.marks(id), mate = g.names(other(me())), s = openSheet(g, h(`<div class="w-paperwrap"><div class="w-cook w-trailbox"><small>${g.her(['إشارتك', 'إشارتچ'])}</small><h3>أربع علامات إلى ${esc(mate)}</h3><div class="w-row w-word">${l.map((i) => `<span class="w-slot" role="img" aria-label="${MARKS[i].name}">${markSvg(i)}</span>`).join('')}</div><p>${l.map((i) => MARKS[i].name).join('، ')}</p><p class="w-say">${g.her(['گولها أو راويها', 'گوليها أو راويها'])} إلى ${esc(mate)}، وتنكتب ${g.her(['بجهازها', 'بجهازه'])} من الدفتر، صفحة «الدرب». ${esc(SIGNED[id])} وبدونها هم كلشي ينلعب.</p><div class="w-row"><button type="button" class="w-b is-main" data-x data-first>زين</button></div></div></div>`), { cls: 'w-dim', title: g.her(['إشارتك', 'إشارتچ']) }); s.el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) s.close(); }); };
  T.read = async () => {
    const marks = await askSign(g, { title: `إشارة ${g.names(other(me()))}`, note: g.her(['اضغط العلامات الأربعة بالترتيب.', 'اضغطي العلامات الأربعة بالترتيب.']) }); if (!marks) return;
    const r = readSign(book(), me(), marks);
    if (!r || r.own) { g.sound.play('wrong'); hud.toast(r ? g.her(['هاي إشارتك إنت. الثانية تطلع بالجهاز الثاني.', 'هاي إشارتچ إنتِ. الثانية تطلع بالجهاز الثاني.']) : g.her(['هاي مو إشارة. تأكد من الترتيب.', 'هاي مو إشارة. تأكدي من الترتيب.']), 'hint', 4200); return; }
    g.saveNow(); g.sound.play('clue'); hud.toast(`وصلت إشارة «${told(MISSIONS.find((m) => m.id === r.id), other(me()))}». ${SIGNED[r.id]}`, 'good', 6000); if (g.freeOn) { S.redo(); g.refresh(); }
  };

  // ── the page in the book ──
  T.page = () => {
    const b = book(), who = me(), playing = Boolean(g.running), n = nextOf(b), it = (t, p, o = {}) => `<${o.v ? 'button type="button"' : 'div'} class="w-it ${o.off ? 'is-off' : ''}" ${o.v ? `data-j="${o.v}"` : ''}><h3>${esc(t)}</h3><p>${esc(p)}</p>${o.n ? `<small>${esc(o.n)}</small>` : ''}</${o.v ? 'button' : 'div'}>`;
    const arcs = ARCS.map((a) => { const l = MISSIONS.filter((m) => m.arc === a.id), d = l.filter((m) => b.done.includes(m.id)).length, open = l.some((m) => isOpenTo(b, m.id)); return `<h3 class="w-h">${esc(a.title)} <small>${ar(d)} من ${ar(l.length)}</small></h3>${open ? `<p>${esc(own(a.text))}</p>` : ''}<div class="w-grid">${l.map((m) => { const done = b.done.includes(m.id), o = isOpenTo(b, m.id); return o ? it(told(m, who), own((done ? m.memory : m.line)[side(who)]), { v: playing ? '' : `trail:${m.id}`, n: playing ? '' : done ? g.her(['عيشها مرة ثانية', 'عيشيها مرة ثانية']) : b.at?.id === m.id && b.at.part ? g.her(['كمّل من نصها', 'كمّلي من نصها']) : g.her(['ابدا', 'ابدي']) }) : it('…', 'بعدها ما صارت.', { off: true }); }).join('')}</div>`; }).join('');
    const small = EXTRA.map((e) => (e.when(b) ? it(told(e, who), own(e.line[side(who)]), { v: playing ? '' : `trail:${e.id}`, n: b.best[e.id] ? `أحسن وگت: ${ar(b.best[e.id])} ثانية` : '' }) : it('…', e.lock, { off: true }))).join('');
    const signs = MISSIONS.filter((m) => SIGNED[m.id] && b.done.includes(m.id)).map((m) => `<button type="button" class="w-b" data-j="sign:${m.id}">إشارة «${esc(told(m, who))}»</button>`).join(''), heard = b.got.ring === undefined ? '' : `<p>${esc(b.got.ring === (b.picks.telling ?? -1) ? 'بالجهازين، نفس الشخص حچى الحچاية.' : b.got.ring ? 'بالجهاز الثاني، حنّا حچاها بنفسه.' : 'بالجهاز الثاني، انگالت الحچاية گدام الكل.')}</p>`;
    const gears = b.bits.filter((x) => x.startsWith('gear')).length;
    return `${n ? `<div class="w-row"><button type="button" class="w-b is-main" ${playing ? 'disabled' : `data-j="trail:${n.id}"`}>${b.at?.id === n.id && b.at.part ? g.her(['كمّل', 'كمّلي']) : 'المهمة الجاية'}: ${esc(told(n, who))}</button></div>` : `<p>الساعة دگت. وكل فجر، ${g.her(['إذا انتبهت', 'إذا انتبهتي'])}، تنسمع من بعيد.</p>`}${arcs}
      <h3 class="w-h">على الهامش</h3><div class="w-grid">${small}${it('أسنان الساعة', gears === GEARS.length ? 'لگيتهن كلهن. رجعن للورشة.' : own('ثمن أسنان نحاس ضايعة، كل وحدة يم مكان معروف. سنوكي وهسكي يوگفون يمها.'), { n: `${ar(gears)} من ${ar(GEARS.length)}` })}</div>
      <h3 class="w-h">إشارات بين الجهازين</h3><p>أربع علامات تطلع بنهاية بعض المهمات. تنگال أو تنشاف، ما تندز وحدها.</p>${heard}<div class="w-row">${signs}<button type="button" class="w-b" data-j="readsign:1">${g.her(['اكتب إشارة وصلتك', 'اكتبي إشارة وصلتچ'])}</button></div>`;
  };

  // ── in the open village ──
  /** Things of the trail in the free village. `put(t)`: a thing of the village; `prop(p)`: something it takes away again. */
  T.install = (put, prop) => {
    const b = book(), who = me(), n = nextOf(b); if (g.duo?.on) return;
    if (T.known()) {
      put({ id: 'trail', at: S.at('workshop', 0, 4.6), r: 2.3, label: n ? `ساعة المي: ${told(n, who)}` : 'افتح صفحة «الدرب»', act: () => (n ? g.safe(T.play(n.id)) : g.menu.journal('trail')) });
      if (EXTRA[0].when(b)) put({ id: 'trail-race', at: S.at('workshop', 6.5, 5.5), r: 1.9, label: `سباق ويا ${g.names(who === 'anji' ? 'husky' : 'snooki')}`, act: () => g.safe(T.play('race')) });
    } else put({ id: 'trail', at: g.spot('garden', -9, 15), r: 2, label: who === 'anji' ? 'شوفي الثلج: ذاب من مكان واحد' : 'شوف الثلج: ذاب من مكان واحد', act: () => g.safe(T.play(MISSIONS[0].id)) });
    if (T.known()) GEARS.forEach(([site, x, z], i) => { const id = `gear-${i}`; if (b.bits.includes(id)) return; const p = g.spot(site, x, z); prop(g.build((bb, f) => { for (let k = 0; k < 8; k++) bb.ball(Math.cos(k * 0.785) * 0.16, 0.12, Math.sin(k * 0.785) * 0.16, 0.06, 0.03, 0.06, BRASS, METAL, { seg: 5, lump: 0 }); void f; }, { x: p[0], z: p[1] })); put({ id, at: p, r: 1.9, label: 'سن نحاس بالثلج', act: () => { if (b.bits.includes(id)) return; b.bits.push(id); g.sound.play('pick'); const c = b.bits.filter((q) => q.startsWith('gear')).length; hud.toast(c === GEARS.length ? 'ثمن أسنان. الورشة عندها شي إلكم: صفحة «الدرب».' : `سن من ساعة يونان: ${ar(c)} من ${ar(GEARS.length)}`, 'good', 4200); pay(id, 10); g.save(); g.refresh(); } }); });
    if (b.got.treasure !== undefined && !b.bits.includes('tin') && DECOYS[b.got.treasure]) { const [site, x, z] = DECOYS[b.got.treasure], p = g.spot(site, x, z); prop(g.build((bb) => { for (let k = 0; k < 6; k++) bb.ball(Math.sin(k * 2) * 0.35, 0.08, Math.cos(k * 2) * 0.35, 0.36, 0.2, 0.36, EARTH, DIRT, { seg: 6, seed: k }); }, { x: p[0], z: p[1] })); put({ id: 'tin', at: p, r: 2, label: g.her(['احفر هنا', 'احفري هنا']), act: () => { if (b.bits.includes('tin')) return; b.bits.push('tin'); g.sound.play('clue'); pay('tin', 40); g.save(); g.refresh(); g.safe(g.tell(who === 'anji' ? [{ s: 'anji', m: 'laugh', t: 'علبة! وبيها ورقة: «إذا إنتِ أنجي، فأني أعرف. وإذا إنتَ عمو جوجو، رجّعها».' }] : [{ s: 'ryan', m: 'laugh', t: 'علبة! وبيها بسكت وورقة: «لا تاكله كله. سنوكي يباوع».' }])); } }); }
  };
  const pay = (id, xp) => { const b = book(); if (!b.paid.includes(id)) { b.paid.push(id); g.grow.add(xp); } };
  // once it is mended, it is heard at first light, from wherever one stands
  let was = null; g.each(() => { const t = g.sky.state.hour; if (g.freeOn && !g.duo?.on && !g.indoors && was !== null && was < 6 && t >= 6 && t < 6.6 && T.has('ring')) { for (const f of [196, 294, 392]) g.sound.play('ring', { f }); hud.toast('من بعيد، ساعة المي تدگ.', '', 4200); } was = t; });
}
