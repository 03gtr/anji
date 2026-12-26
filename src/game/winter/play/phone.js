/** Anji's phone: who writes and when, what she answers, who rings, and the notifications. The screens are in ui/phone.js.
 * Everybody here is written: their lines and her answers are the story's. Nothing she writes herself is ever answered by the game;
 * her own words go to the real Ryan only (duo/, ui/duo.js). */
import { REPLIES, WOKE, answer, nextLetter } from './letters.js';
import { SITES } from '../world/places.js';
import { clock, dateOf } from './day.js';
import { callMate, heRings, vary } from './meeting.js';
import { createAlerts } from './alerts.js';
import { ready } from './free.js';
import { MEMORIES } from '../story/index.js';
import { addPhoneScreen } from '../ui/phone.js';

/** Game hours between letters. */
const EVERY = { normal: [2.4, 4.6], few: [7, 11], off: [1e5, 1e5] };
const LONG_AWAY = 3 * 864e5;

export function addPhone(g) {
  const { hud, sound, settings } = g, P = () => g.w.phone;
  g.alerts = createAlerts({ settings });
  let t = 0, away = false, typing = null, rang = -1;

  const later = (s) => performance.now() + s * 1000;
  const context = () => { const w = g.w, p = g.plan(); return { hour: g.sky.state.hour, day: w.day, date: g.date(), done: (id) => w.done.includes(id), last: w.done.at(-1) ?? null, weather: g.sky.state.name, night: g.sky.night > 0.6, together: g.together, plan: p.id, reach: p.reach, needs: w.needs, told: w.seen.includes('jojo-told'), wall: w.picks.wall === true, year: w.picks.year ?? null, shift: w.picks.shift === w.day, nye: w.done.includes('here') && !w.done.includes('newyear') && ready(w) >= 3, gap: P().last ? (g.now() - P().last) / 24 : 0, away }; };
  const badge = () => hud.badge(P().log.filter((m) => m.new).length + P().notes.filter((n) => n.new).length);
  const push = (m) => { P().log.push({ at: g.now(), ...m }); P().log = P().log.slice(-120); };
  const soon = () => { const [a, b] = EVERY[settings.get().letters]; P().next = g.now() + a + ((Math.sin(P().sent.length * 12.9) + 1) / 2) * (b - a); };

  /** Something worth knowing, kept in the notification centre. */
  g.note = (k, text, { quiet = false } = {}) => { if (P().notes.at(-1)?.t === text) return; P().notes.push({ k, t: text, at: g.now(), new: true }); P().notes = P().notes.slice(-40); if (g.who === 'anji' && !quiet) { if (!g.phone.isOpen) hud.toast(text, '', 3600); sound.play('message'); } badge(); g.phone.redraw(); g.save(); };
  // what was gained is kept there too, without a second word about it
  const keep = g.remember; g.remember = (id) => { const had = g.w.memories.includes(id); keep(id); if (!had && MEMORIES[id]) g.note('memory', MEMORIES[id].title, { quiet: true }); };
  const api = (g.phone = {
    /** Something the dogs dug up that he has not heard of. */
    get toShare() { return Boolean(g.w.picks.share) && !g.withMe(); },
    context, badge,
    write(from, text, r = ['ok', 'later', 'thanks']) {
      push({ w: from, t: text, r, new: true });
      sound.play('message'); if (!g.phone.isOpen && g.who === 'anji') hud.toast(`${g.names(from)}: ${text}`, '', 4600);
      badge(); g.phone.redraw(); g.save();
    },
    mine(to, text) { push({ w: to, me: true, t: text }); P().last = g.now(); g.phone.redraw(); },
    /** She picks an answer; it is sent, and somebody types back. */
    reply(who, id) {
      const last = P().log.filter((m) => m.w === who && !m.me).at(-1); if (last) delete last.r;
      const thing = id === 'found' ? g.w.picks.share : null; delete g.w.picks.share;
      api.mine(who, thing ? `${REPLIES[id].t} ${thing}.` : REPLIES[id].t);
      const c = context(), back = answer(who, id, c, P().log.length), go = who === 'ryan' ? REPLIES[id].go : null;
      if (go === 'meet' && c.reach !== 'busy' && c.reach !== 'asleep') { g.phone.askWhere(); return; }
      if (go === 'story' && c.nye) { g.phone.close(); g.safe(Promise.resolve(g.story.from('newyear'))); return; }
      if (go === 'story') { typing = { who, back: 'هاي صارت. وحلوة.', at: later(1.6) }; g.phone.redraw(); g.save(); return; }
      if (go === 'call') { g.phone.offerCall(back); return; }
      if (!back) { P().woke = true; g.save(); return; }
      typing = { who, back, at: later(1.6 + Math.min(3, back.length / 22)) }; g.phone.redraw(); g.save();
    },
    /** What was being typed arrives, also while the phone is open and the world stands still. */
    pump() { if (typing && !g.duo?.on && performance.now() > typing.at) { const x = typing; typing = null; api.write(x.who, x.back, x.r ?? null); } },
    get typing() { return typing?.who ?? null; },
    /** Agrees on a place: he is there, or on his way, until a few hours later. */
    meet(site) {
      api.mine('ryan', `يم ${SITES[site].name}؟`);
      // he is standing beside her: nobody has to go away to be met
      if (g.withMe()) { typing = { who: 'ryan', back: 'أني يمچ. نروح سوة.', at: later(1.4) }; g.way = { name: SITES[site].name, at: SITES[site].gate }; g.freeGoal(); g.save(); return; }
      P().meet = { site, until: g.now() + 5 }; g.together = false; g.w.apart = true; g.apartNow();
      typing = { who: 'ryan', back: vary(g, 'meet', ['زين. أسبقچ، وأطلب چاي لاثنين.', 'هناك. لا تستعجلين، الطريق أهم من الوصول.', 'يلا. زفيرو يعرف الدرب.']), at: later(2) };
      g.way = { name: SITES[site].name, at: SITES[site].gate }; g.freeGoal(); g.save();
    },
    call: () => { g.phone.close(); g.safe(callMate(g)); },
    callSarkis: () => { g.phone.close(); g.orderFood(); g.phone.mine('sarkis', 'عمو سركيس، خبز وشوربة لبيت الحديقة، بلا زحمة.'); typing = { who: 'sarkis', back: 'من عيوني. نص ساعة ويوصل حار.', at: later(2) }; hud.toast('انطلب. سركيس يخلّيه يم باب الحديقة.', 'good', 3200); },
    read(who) { let n = 0; for (const m of P().log) if (m.w === who && m.new) (delete m.new, n++); if (n) (badge(), g.save()); },
    readNotes() { for (const n of P().notes) delete n.new; badge(); g.save(); },
    when: (at) => { const d = Math.floor(at / 24), c = clock(at % 24); return d === g.w.day ? c : d === g.w.day - 1 ? `البارحة ${c}` : `${dateOf(d).text}`; },
  });

  /** The world is hers again: what she missed, said once. */
  g.phoneWake = () => {
    const w = g.w, p = P();
    away = p.seen > 0 && Date.now() - p.seen > LONG_AWAY; p.seen = Date.now();
    if (!p.last) p.last = g.now();
    p.next = Math.max(Math.min(p.next, g.now() + 3), g.now() + (away ? 0.05 : 0.5));
    const n = g.story.next();
    if (n && !w.seen.includes(`note-${n.id}`) && w.done.length) { w.seen.push(`note-${n.id}`); if (n.chapter === 'c6' && n.id === 'boxes') g.note('story', 'أحد يدگ باب الحديقة. حچاية جديدة.'); else if (n.id === 'newyear') g.note('season', 'آخر ليلة بالسنة تنتظر، من تكملون التحضيرات.'); }
    if (!w.seen.includes('note-garage')) { w.seen.push('note-garage'); g.note('activity', 'الكراج مفتوح: ست سيارات يم بيت الحديقة.'); }
    badge();
    globalThis.navigator?.serviceWorker?.getRegistration?.().then((r) => { if (r?.waiting && !g.dead) g.note('update', g.who === 'anji' ? 'أكو تحديث للعبة. ينزل من ترجعين للحديقة وتفتحيها من جديد.' : 'أكو تحديث للعبة. ينزل من ترجع للحديقة وتفتحها من جديد.'); }).catch(() => {});
  };

  g.each((dt) => {
    api.pump();
    if (!g.freeOn || g.who !== 'anji' || g.asleep || g.dreams.on || g.duo?.on) return; // the written one is quiet while the real one is here
    t -= dt; if (t > 0) return; t = 1;
    if (g.paused || g.busy || g.moving || g.onCall) return;
    const p = P(), now = g.now(), c = context(), day = Math.floor(now / 24), d = g.date();
    if (d.feast && !g.w.seen.includes('note-feast')) { g.w.seen.push('note-feast'); g.note('season', 'اليوم عيد الميلاد. القرية كلها ضو.'); }
    if (p.woke && c.reach !== 'asleep' && !c.together) { p.woke = false; api.write('ryan', vary(g, 'woke', WOKE), ['ok', 'meet', 'laugh']); soon(); return; }
    // the promise he made on the phone: after work, he comes by to say so
    if (p.after === day && c.hour > 13.6 && !c.together) { p.after = -1; api.write('ryan', 'خلصت شغل. گلتلچ أول محطة إنتِ. وين ألگاچ؟', ['meet', 'help', 'tired']); soon(); return; }
    if (settings.get().letters === 'normal' && !c.together && c.reach === 'free' && c.hour > 19.2 && c.hour < 22.4 && day % 2 === 1 && rang !== day && !g.w.seen.includes(`rang-${day}`) && now - p.last > 3 && !g.car && !hud.sheets.childElementCount) { rang = day; g.w.seen.push(`rang-${day}`); g.safe(heRings(g)); return; }
    if (now < p.next || typing) return;
    if (settings.get().letters === 'off') return soon();
    const l = nextLetter(c, p.sent, day * 7 + Math.floor(c.hour));
    soon();
    if (!l) return;
    p.sent.push(l.id); p.sent = p.sent.slice(-200); if (l.id === 'g2') away = false;
    api.write(l.from, l.t, l.r);
  });
  const vis = () => { if (document.hidden) g.alerts.away(() => { if (!g.freeOn) return null; const u = g.who === 'anji' && P().log.filter((m) => m.new).at(-1); if (u) return `من الحچاية: رسالة من ${g.names(u.w)} ${g.who === 'anji' ? 'تنتظرچ' : 'تنتظرك'}.`; const n = g.story.next(); return n?.chapter === 'c6' ? `«${n.title}» ${g.who === 'anji' ? 'تنتظرچ' : 'تنتظرك'} بالقرية.` : null; }); else { g.alerts.back(); P().seen = Date.now(); } };
  document.addEventListener('visibilitychange', vis);
  const old = g.dispose; g.dispose = () => { g.alerts.back(); document.removeEventListener('visibilitychange', vis); old(); };
  addPhoneScreen(g);
}
