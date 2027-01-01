/**
 * What the game itself has to tell somebody about their missions: each thing once, under a name that never changes. A message
 * is new until the person it was sent to has opened it (or answered the card at the place it speaks of), and what one of the
 * two has read says nothing about the other. `w.mail[who]` is the whole history; nothing here is ever sent to another device.
 */
import { esc } from '../../ui/dom.js';
import { openSheet } from '../ui/papers.js';

export const WHO = ['ryan', 'anji'];
export const MOST = 80;
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const ID = /^[a-zA-Z][a-zA-Z0-9-]{1,39}$/, GO = /^(story|trail|quest|coop|page):[a-zA-Z0-9-]{1,24}$/;

export function cleanMail(raw) {
  const one = (l) => {
    const had = new Set(), out = [];
    for (const m of Array.isArray(l) ? l : []) {
      if (!isObj(m) || typeof m.id !== 'string' || !ID.test(m.id) || had.has(m.id) || typeof m.t !== 'string') continue; had.add(m.id);
      out.push({ id: m.id, h: typeof m.h === 'string' ? m.h.slice(0, 80) : '', t: m.t.slice(0, 400), at: Number.isFinite(m.at) ? Math.min(1e7, Math.max(0, m.at)) : 0, ...(m.new === true ? { new: true } : {}), ...(typeof m.go === 'string' && GO.test(m.go) ? { go: m.go } : {}) });
    }
    return out.slice(-MOST);
  };
  return { ryan: one(raw?.ryan), anji: one(raw?.anji) };
}
const of = (w, who) => (w.mail ??= cleanMail(null))[who];
export const letter = (w, who, id) => of(w, who).find((m) => m.id === id) ?? null;
/** Puts a message in somebody's box, once and for all. False when it was there already, read or not. */
export function put(w, who, m) {
  const l = of(w, who); if (!WHO.includes(who) || l.some((x) => x.id === m.id)) return false;
  l.push({ ...m, new: true });
  // the oldest that were read make room; what waits to be read is never thrown away for something newer
  while (l.length > MOST) { const i = l.findIndex((x) => !x.new && x.id !== NYE.id); l.splice(i < 0 ? 0 : i, 1); } // and the word at the gate stays, or it would be told again
  return true;
}
export function opened(w, who, id) { const m = letter(w, who, id); if (!m?.new) return false; delete m.new; return true; }
export const waiting = (w, who) => of(w, who).filter((m) => m.new);

/** The last night of the year: its message, and when it has something to say. */
export const NYE = { id: 'nye', h: 'آخر ليلة بالسنة', t: 'التحضيرات خلصت، والمطل ينتظر: اطلعوا آخر ليلة بالسنة. ماكو استعجال، تنفتح بأي وگت من دفتر المهمات.', go: 'story:newyear' };
export const nyeOpen = (w, ready) => w.done.includes('here') && !w.done.includes('newyear') && ready >= 3;

export function addMail(g) {
  const { hud, sound } = g; g.w.mail = cleanMail(g.w.mail);
  const said = (t) => g.her(t);
  const M = (g.mail = {
    list: (who = g.who) => of(g.w, who), has: (id, who = g.who) => letter(g.w, who, id), waiting: (who = g.who) => waiting(g.w, who),
    /** `quiet`: into the box without a sound, for what is said elsewhere at the same moment. */
    send(m, { who = g.who, quiet = false } = {}) {
      if (!put(g.w, who, { at: g.now?.() ?? 0, h: '', ...m })) return false;
      if (who === g.who && !quiet) { hud.ring?.(m.h || m.t); sound.play('message'); }
      g.save(); return true;
    },
    /** It was really in front of the one it was sent to. Written down at once: a page shut this moment does not bring it back. */
    open(id, who = g.who) { if (!opened(g.w, who, id)) return false; hud.ring?.(null); g.badge?.(); (g.saveNow ?? g.save)(); if (g.freeOn) g.freeGoal(); return true; },
    /** Where a message leads. False when there is nothing there (any more). */
    can(m) {
      if (!m?.go || !g.freeOn) return false; const [k, v] = m.go.split(':');
      if (k === 'story') return !g.w.done.includes(v) && (v !== 'newyear' || nyeOpen(g.w, g.readyCount())); if (k === 'trail') return !g.duo?.on && !g.trail.has(v); if (k === 'coop') return Boolean(g.duo?.link.bound());
      return true;
    },
    go(m) {
      const [k, v] = m.go.split(':'); g.menu.closeAll(); // whatever page the card was opened from does not stay over what begins
      if (k === 'story') return g.duo?.on ? g.duo.open('chapters') : void g.safe(Promise.resolve(g.story.from(v)));
      if (k === 'trail') return void g.safe(g.trail.play(v)); if (k === 'coop') return g.duo.open('coop'); if (k === 'quest') return void g.quests.take(v);
      return g.menu.journal(v);
    },
    /** The message itself, on a card. It counts as read when the player has put it away, not when something else took it away. */
    show(m, after = null) {
      const can = M.can(m), s = openSheet(g, `<div class="w-paperwrap"><div class="w-cook w-mail" data-mail="${m.id}"><small>رسالة مهمة</small><h3>${esc(said(m.h || 'رسالة'))}</h3><p>${esc(said(m.t))}</p><div class="w-row">${can ? `<button type="button" class="w-b is-main" data-go data-first>${said(['نطلع هسه', 'نطلع هسه'])}</button>` : ''}<button type="button" class="w-b${can ? '' : ' is-main'}" data-x>${can ? 'عرفت، بعدين' : 'زين'}</button></div></div></div>`, { cls: 'w-dim', title: m.h || 'رسالة', onClose: (v) => { if (g.dead || g.inMenu) return; M.open(m.id); after?.(); if (v === 'go' && M.can(m)) M.go(m); } });
      s.el.addEventListener('click', (e) => { if (e.target.closest('[data-go]')) s.close('go'); else if (e.target.closest('[data-x]')) s.close(); }); return s;
    },
  });
  // the last night of the year is told at the gate of the garden, to each of them once: whoever has put the card away is not asked there again
  let t = 0, stood = 0;
  g.each((dt) => {
    if ((t += dt) < 0.25) return; const step = t; t = 0;
    if (!g.freeOn || !nyeOpen(g.w, g.readyCount())) return; if (!M.has('nye')) M.send(NYE);
    const quiet = !g.busy && !g.paused && !g.photoing && !g.inMenu && !g.indoors && !g.me.car && !g.asleep && !g.dreams?.on && !g.fight?.on && !g.drift?.on && !g.duo?.coop?.on && !g.duo?.bouts?.on && !hud.sheets.childElementCount && !hud.el.querySelector('.w-toast'); /* and nothing else is being said */
    if (!quiet || !M.has('nye').new || g.dist(g.who, g.spot('garden', 0, 21.2)) > 2.4) { stood = 0; return; }
    if ((stood += step) > 0.4) { stood = 0; M.show(M.has('nye')); }
  });
  return M;
}
