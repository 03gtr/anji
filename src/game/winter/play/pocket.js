/**
 * The small telephone in the corner, for both of them. It shows what waits (from the real other one, from the story, from the
 * missions), and a press leads straight to that. Hers opens the telephone of the story; his is a small one of his own.
 */
import { esc } from '../../ui/dom.js';
import { num } from '../ui/hud.js';

const line = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const APPS = {
  chat: ['الرسايل', line('<path d="M4 5h16v11H9l-5 4z"/>')], mail: ['المهمات', line('<path d="M6 21V4h11l-2.5 4L17 12H6"/>')], journal: ['الدفتر', line('<path d="M6 4h12v16H6zM9 4v16M12 9h4M12 13h4"/>')],
  map: ['الخريطة', line('<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>')], duo: ['حديقة أنجي', line('<circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="10" r="2.5"/><path d="M3 19c.6-3.2 2.7-5 5.5-5s4.9 1.8 5.5 5M15 14.6c2.8-.3 5 1.4 5.6 4.4"/>')], car: ['سيارتي', line('<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7.500 16v2M16.500 16v2"/>')],
};
/** What waits, and for whom. `story` is hers alone; `real` is what the other one wrote. */
export const waits = ({ who, mail = 0, story = 0, notes = 0, real = 0 }) => ({ n: mail + real + (who === 'anji' ? story + notes : 0), first: real ? 'real' : mail ? 'mail' : who === 'anji' && story ? 'story' : who === 'anji' && notes ? 'notes' : 'home' });

export function addPocket(g) {
  const { hud, controls, sound } = g; let s = null, page = 'home', t = 0, was = '';
  const real = () => (g.duo?.link.bound() ? g.duo.link.unread() : 0), log = () => g.w.phone.log.filter((m) => m.new);
  const now = () => waits({ who: g.who, mail: g.mail.waiting().length, ...(g.duo?.on ? {} : { story: log().length, notes: g.w.phone.notes.filter((n) => n.new).length }) /* her story's telephone stays in her own world */, real: real() });
  const badge = () => { const { n } = now(), k = `${g.who}:${n}`; if (k === was) return; was = k; hud.badge(n, g.names(g.who)); };
  const row = (m) => `<button type="button" data-mail="${m.id}"><b>${m.new ? '<i class="w-new" aria-hidden="true"></i>' : ''}${esc(g.her(m.h || 'رسالة'))}</b><p>${esc(g.her(m.t))}</p><small>${m.new ? 'جديدة' : esc(g.phone.when(m.at))}</small></button>`;
  const mails = () => `<div class="w-list w-mails">${[...g.mail.list()].reverse().map(row).join('') || '<p class="w-empty">ماكو رسايل بعد. من ينفتح شي جديد، ينكتب هنا.</p>'}</div>`;
  const PAGES = {
    home: () => { const w = now(), dot = (n) => (n ? `<em class="w-n">${num(n)}</em>` : ''), goal = hud.goal; return `<div class="w-ph-now"><b>${g.clockText()}</b><span>${esc(g.date().text)}</span></div>${goal ? `<button type="button" class="w-ph-card is-goal" data-go="journal">${esc(goal.text)}<small>هسه</small></button>` : ''}<div class="w-apps">${Object.entries(APPS).filter(([k]) => (k === 'chat' ? g.duo?.link.bound() : k === 'duo' ? g.duo : k === 'car' ? g.freeOn : true)).map(([k, [name, icon]]) => `<button type="button" data-go="${k}">${icon}${dot(k === 'mail' ? g.mail.waiting().length : k === 'chat' ? real() : 0)}<span>${name}</span></button>`).join('')}</div>${w.n ? '' : '<p class="w-ph-q">ماكو شي جديد.</p>'}`; },
    mail: mails,
  };
  const draw = () => { if (!s) return; s.el.querySelector('.w-ph-title').textContent = page === 'mail' ? 'رسايل المهمات' : `تلفون ${g.names(g.who)}`; s.el.querySelector('[data-back]').hidden = page === 'home'; s.bar(); const b = s.el.querySelector('.w-ph-body'); b.className = `w-ph-body is-${page}`; b.innerHTML = PAGES[page](); (b.querySelector('button') ?? s.el.querySelector('[data-x]')).focus({ preventScroll: true }); };
  /** Not over a talk, a door or a fade that holds the hands. At the table of a mission for two the hands are held all the time, and the other one may still write. */
  const able = () => (g.duo?.coop?.on ? !g.talking : !g.busy && (g.freeOn || g.running)) && !g.photoing && !g.asleep && !g.dreams.on && !g.onCall && !g.inMenu && !g.paused && !hud.sheets.childElementCount;
  const rolling = () => Boolean(g.me?.car && Math.abs(g.me.car.d.v) > 1);
  const D = (g.pocket = {
    get isOpen() { return Boolean(s); }, badge, now,
    open(p = 'home') {
      if (s) { page = p; return draw(); } if (!able()) return undefined;
      if (rolling()) return hud.toast(g.her('وگّف السيارة أول. الطريق أهم من الرسالة.'), 'hint', 2600);
      page = p; s = g.device.open({ title: `تلفون ${g.names(g.who)}`, time: () => g.clockText(), line: () => 'القوش', onClose: () => { s = null; badge(); } }); draw();
      s.el.addEventListener('click', (e) => {
        const b = e.target.closest('button'), d = b?.dataset; if (!d) return; if ('x' in d) return s.close(); sound.play('click');
        if ('back' in d) { if (g.who === 'anji' && !g.duo?.on) { s.close(); return void setTimeout(() => !g.dead && g.phone.open('home')); } page = 'home'; return draw(); }
        if (d.mail) { const m = g.mail.has(d.mail), open = g.mail.show(m, () => { if (s) draw(); }); g.mail.open(m.id); return open; } /* put away in whatever way: the list knows it was read */
        if (d.go === 'mail') { page = 'mail'; return draw(); } if (!d.go) return undefined; s.close();
        if (d.go === 'journal') return g.menu.journal(); if (d.go === 'map') return g.menu.map(); if (d.go === 'car') return void g.safe(g.summon.call()); return g.duo.open(d.go === 'chat' ? 'chat' : 'home');
      });
      return undefined;
    },
    /** The button itself: to what waits, else to the telephone. */
    press() {
      if (g.phone.isOpen) return g.phone.close(); if (s) return s.close(); if (g.duo?.reading?.()) return undefined; if (!able()) return undefined;
      if (rolling()) return hud.toast(g.her('وگّف السيارة أول. الطريق أهم من الرسالة.'), 'hint', 2600);
      const { first } = now(), away = !g.duo?.on;
      if (first === 'real') return g.duo.open('chat'); if (first === 'story' && away) return g.phone.open('chat', log()[0].w); if (first === 'mail') return D.open('mail'); if (first === 'notes' && away) return g.phone.open('notes');
      return g.duo?.on ? g.duo.open('home') : g.who === 'anji' ? g.phone.open() : D.open();
    },
  });
  g.badge = badge; controls.on('phone', D.press);
  g.each((dt) => { if ((t += dt) < 0.4) return; t = 0; badge(); if (s && !g.freeOn && !g.running) s.close(); });
  // the other one wrote: the telephone itself says so, wherever the eyes are
  g.pocketRing = () => { badge(); hud.ring(''); };
  return D;
}
