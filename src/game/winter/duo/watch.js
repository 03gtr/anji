/**
 * A chapter for the two of them, at the same time. Each plays their own side of it on their own device: their own hands,
 * camera, words, decisions and save. Nothing of one is ever put in place of the other, and neither waits: if one leaves, or
 * the line breaks, the other plays on. What crosses the line is that somebody is there: where they are, what they are doing,
 * a heart, a laugh, a message. What they found or were told does not cross it; that is theirs to say.
 */
import { h, esc } from '../../ui/dom.js';
import { ready } from '../play/free.js';
import { SITES } from '../world/places.js';

/** How each chapter lies between the two: 'apart', each somewhere else with the line open; 'same', one scene seen from both sides. */
export const TOGETHER = {
  dawn: 'apart', back: 'same', lanterns: 'same', boot: 'apart', market: 'apart', dark: 'apart', storm: 'apart', count: 'apart', jojo: 'apart', weight: 'same', prints: 'apart', here: 'same', feast: 'same', newyear: 'same', boxes: 'apart', chain: 'apart', calm: 'same',
};
export const HOW = { apart: 'كل واحد بمكان، والخط بينكم مفتوح', same: 'نفس المشهد، وكل واحد يعيشه من جهته' };
/** What somebody is doing, as the other one's strip says it: [of him, of her]. */
const DOING = { walk: ['يمشي', 'تمشي'], drive: ['يسوق', 'تسوق'], talk: ['يحچي', 'تحچي'], read: ['يفكر بشي', 'تفكر بشي'], still: ['واگف', 'واگفة'], done: ['خلّص فصله', 'خلّصت فصلها'], left: ['طلع من الفصل', 'طلعت من الفصل'] };
const OUT = (k) => k === 'done' || k === 'left'; // through with it: nothing more is said of the chapter, and that is no broken line
const QUIET = 9; // seconds without a word from the other device before the strip says the line is gone

/** The agreement this visit has already gone through: one that comes back within a moment is not taken into the same chapter twice. */
const KEY = 'snooki-game:winter-went', of = (s) => `${s.n}:${s.at}`;
const last = () => { try { return globalThis.sessionStorage?.getItem(KEY) ?? ''; } catch { return ''; } };
const went = (k) => { try { globalThis.sessionStorage?.setItem(KEY, k); } catch { /* then only this page remembers */ } };

export function addWatch(g, D, L) {
  const { hud, sound } = g;
  let mine = null, n = 0, past = last(), beat = 0, bar = null, theirs = null, heard = 0, over = false, was = '', how = 'done';

  /** Is the agreement still open at the room? After a long break of the line it is not: both play on, and nothing crosses. */
  const open = () => L.state === 'on' && L.doc.scene?.n === n;

  // ── what is told of oneself ──
  const place = () => (g.indoors ? 'home' : Object.values(SITES).map((s) => [Math.hypot(s.x - g.me.x, s.z - g.me.z), s.id]).sort((a, b) => a[0] - b[0]).find(([d]) => d < 90)?.[1] ?? '');
  const doing = () => (hud.sheets.childElementCount ? 'read' : g.busy ? 'talk' : g.car ? 'drive' : Math.abs(g.me.v ?? 0) > 0.4 ? 'walk' : 'still');
  const tell = () => L.scene(n, [['at', place(), doing()]]);

  // ── the strip: who else is here ──
  function strip() {
    bar?.remove();
    bar = h('<div class="w-duobar" role="group" aria-label="فصل سوة"><b></b><button type="button" class="w-ib" data-d="heart" aria-label="دز قلب"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor"/></svg></button><button type="button" class="w-ib" data-d="laugh" aria-label="دز ضحكة"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 13a4 4 0 0 0 8 0z" fill="currentColor"/><circle cx="9.2" cy="9.6" r="1.1" fill="currentColor"/><circle cx="14.8" cy="9.6" r="1.1" fill="currentColor"/></svg></button><button type="button" class="w-ib" data-d="chat" aria-label="رسالة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H10l-4 4v-4H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button></div>');
    hud.hud.append(bar); was = '';
    bar.addEventListener('click', (e) => { const k = e.target.closest('[data-d]')?.dataset.d; if (!k) return; e.target.closest('button').blur(); sound.play('click'); if (k === 'chat') return D.open?.('chat'); if (!open()) return hud.toast('ما وصلت. الرسالة توصل بأي وگت.', '', 2200); L.scene(n, [['r', k]]); hud.toast(k === 'heart' ? 'اندز قلب.' : 'اندزت ضحكة.', '', 1400); });
  }
  function write() {
    if (!bar) return;
    const gone = L.state !== 'on' ? 'الخط مقطوع. فصلك يكمل عادي.' : !open() && D.there() ? `${D.name()} على الخط. كل واحد يكمّل فصله.` : g.time - heard > QUIET && !OUT(theirs?.[1]) ? `${D.name()} ${D.he('مو على الخط', 'مو على الخط')}. فصلك يكمل عادي.` : '';
    const [p, k] = theirs ?? [], where = p === 'home' ? 'بالبيت' : p && SITES[p] ? SITES[p].name : 'بالطريق', t = gone || (!k ? `${D.name()} ${D.he('دا يدخل فصله', 'دا تدخل فصلها')}` : k === 'done' || k === 'left' ? `${D.name()} ${DOING[k][D.he(0, 1)]}` : `${D.name()} ${DOING[k]?.[D.he(0, 1)] ?? ''} · ${where}`);
    if (t !== was) { was = t; bar.querySelector('b').textContent = t; bar.classList.toggle('is-gone', Boolean(gone)); }
  }

  /** One's own next chapter, unless something at home has to be ready for it first. */
  const coming = () => { const s = g.story.next(); return s?.id === 'newyear' && ready(g.w) < 3 ? null : s ?? null; };
  /** One's own side of the chapter. Where this device has not come to it yet, its own next one: nobody is told ahead of their story. */
  async function play(id) {
    if (mine || !D.on || !g.self) return;
    const next = coming(), known = g.w.done.includes(id) || next?.id === id, own = known ? id : next?.id ?? g.w.done.at(-1), key = of(L.doc.scene);
    if (!own) return;
    n = L.doc.scene.n; mine = own; theirs = null; over = false; beat = 0; heard = g.time;
    if (!known) hud.toast(`هذا الفصل بعدك ما وصلته. تلعب فصلك هسه: ${g.story.by(own).title}.`, 'hint', 5200);
    strip();
    let whole = false;
    try { whole = await (next?.id === own ? g.story.from(own, { once: true }) : g.story.replay(own)); } finally {
      mine = null; bar?.remove(); bar = null; went(key); how = whole ? 'done' : 'left';
      L.scene(n, [['at', '', how]]);
      if (L.doc.scene?.n === n && (over || !D.there())) D.act({ do: 'end-scene', n }); // the last of the two closes it
    }
  }
  /** Is a chapter for the two being played here now? */
  D.leads = () => Boolean(mine);
  /** A chapter both said yes to begins on each device once both are here and free; each is taken into it once. */
  D.join = () => {
    const s = L.doc.scene; if (!s || of(s) === past || mine || D.arriving || g.busy || !D.there()) return;
    past = of(s);
    if (L.now() - s.at > 30 * 60000) return void D.act({ do: 'end-scene', n: s.n }); // agreed on long ago and forgotten
    g.safe((D.leading = play(s.id)));
  };

  // ── the wire ──
  g.each((dt) => { if (!mine) return; beat -= dt; if (beat <= 0) { beat = 1.5; if (g.running) tell(); write(); } });
  const through = () => !mine && L.doc.scene && of(L.doc.scene) === past; // gone through here, and still open at the room
  L.on('ready', () => { if (through()) L.scene(L.doc.scene.n, [['at', '', how]]); }); // it was finished while the line was down
  L.on('sc', (m) => {
    if (through() && m.n === L.doc.scene.n && Array.isArray(m.e) && m.e.some(([k, , x]) => k === 'at' && (x === 'done' || x === 'left'))) return void D.act({ do: 'end-scene', n: m.n }); // both are through with it
    if (m.n !== n || !Array.isArray(m.e)) return;
    for (const [k, v, x] of m.e) {
      if (k === 'at' && x in DOING) { theirs = [typeof v === 'string' ? v : '', x]; heard = g.time; if ((x === 'done' || x === 'left') && !over) { over = true; if (mine) hud.toast(`${D.name()} ${DOING[x][D.he(0, 1)]}. ${x === 'left' ? 'فصلك يكمل عادي.' : `${D.he('ينتظرچ', 'تنتظرك')} بالقرية، ${D.he('وإنتِ', 'وإنت')} على راحتك.`}`, x === 'done' ? 'good' : '', 4200); } write(); }
      if (k === 'r' && mine) hud.subtitle('', v === 'heart' ? `${D.name()} ${D.he('دز', 'دزت')} قلب.` : `${D.name()} ${D.he('ضحك', 'ضحكت')}.`, 2200);
    }
  });
  /** What may be proposed: what this one has played, and what comes next. */
  D.chapters = () => g.story.SCENES.filter((s) => g.w.done.includes(s.id) || coming()?.id === s.id).map((s) => ({ id: s.id, title: s.title, how: HOW[TOGETHER[s.id] ?? 'same'], next: !g.w.done.includes(s.id) }));
}
