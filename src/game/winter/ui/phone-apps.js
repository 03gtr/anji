/** Four more pages of the telephone: tasks, a notepad, «لمّة», and the way out to the real person. ui/phone.js asks for them by name. */
import { esc } from '../../ui/dom.js';
import { num } from './hud.js';
import { line } from './icons.js';
import { commentOf, feedOf, keyOf } from '../play/feed.js';

export const MORE = [
  ['tasks', 'المهام', line('<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.5h6V4M8.5 11l2 2 4-4M9 17h6"/>')],
  ['pad', 'ملاحظات', line('<path d="M5 3.5h10l4 4v13H5zM15 3.5v4h4M8.5 12h7M8.5 16h5"/>')],
  ['lamma', 'لمّة', line('<circle cx="12" cy="7" r="2.8"/><circle cx="6" cy="16" r="2.8"/><circle cx="18" cy="16" r="2.8"/><path d="M10.6 9.5l-3.2 4M13.4 9.5l3.2 4M8.8 16h6.4"/>')],
  ['out', 'برّه اللعبة', line('<path d="M13 4h7v7M20 4l-9 9M17 14v6H4V7h6"/>')],
];
export function morePages(g) {
  const own = () => { const o = g.grow.own; return { stats: o.stats, done: (id) => Boolean(g.quests.own.all[id]?.done) }; }, ctx = () => ({ night: g.sky.night, weather: g.sky.state.name, day: g.w.day });
  return {
    tasks() {
      const Q = g.quests, l = Q.list.map((q) => [q, Q.state(q)]), on = Q.own.on, of = (s) => l.filter(([, x]) => x === s), row = ([q, s]) => { const [a, b] = Q.far(q); return `<div ${q.id === on ? 'class="is-new"' : ''}><b>${esc(q.title)}</b><p>${esc(s === 'open' ? Q.words(q.steps[a].text) : Q.words(q.text))}</p><small><bdi>${esc(Q.types[q.type])}</bdi> · <bdi>${s === 'done' ? 'خلصت' : `${num(a)} من ${num(b)}`}</bdi> · <bdi>${num(q.xp)} نقطة</bdi></small>${s === 'open' && q.steps[a].do === 'real' ? `<button type="button" class="w-b is-main" data-real2="${q.id}">هسه</button>` : g.freeOn && s !== 'done' ? (q.id === on ? '<small>هاي اللي تتبعيها</small>' : `<button type="button" class="w-b" data-quest="${q.id}">${s === 'open' ? 'كمّليها' : 'ابدي بيها'}</button>`) : ''}</div>`; };
      return [['شغّالة', 'open'], ['موجودة', 'ready'], ['خلصت', 'done']].map(([t, s]) => (of(s).length ? `<h3 class="w-h">${t}</h3><div class="w-list">${of(s).map(row).join('')}</div>` : '')).join('') || '<p class="w-empty">ماكو مهمات بعد.</p>';
    },
    pad: () => `<div class="w-padnew"><textarea class="w-in" maxlength="400" aria-label="ملاحظة جديدة" placeholder="شي تتذكريه"></textarea><button type="button" class="w-b is-main" data-pad>اكتبيها</button></div><div class="w-list">${g.w.notes.map((n, i) => `<div><p>${esc(n)}</p><button type="button" class="w-b" data-unpad="${i}">احذفيها</button></div>`).join('') || '<p class="w-empty">فارغ. وهي نفس ملاحظات الدفتر.</p>'}</div>`,
    lamma() {
      const F = g.w.feed, album = g.album(), up = new Set(F.mine.map((x) => x.k)), fresh = album.map((s) => [s, keyOf(s)]).filter(([, k]) => !up.has(k)).slice(-4);
      const mine = F.mine.slice().reverse().map((m) => { const s = album.find((x) => keyOf(x) === m.k); return s ? `<article class="w-post"><header><b>${esc(g.names(g.who))}</b></header><img src="${s.src}" alt="${esc(m.t)}"><p>${esc(m.t)}</p><small>${num(m.n)} إعجاب · العم حنّا: «${esc(commentOf(m.k))}»</small></article>` : ''; }).join('');
      return `<p class="w-ph-q">تطبيق القرية، من داخل القصة. كلشي بيه خيال، وصورچ ما تطلع من هالجهاز.</p>${fresh.length ? `<h3 class="w-h">انشري صورة</h3><div class="w-album">${fresh.map(([s, k]) => `<button type="button" data-post="${k}" aria-label="انشري: ${esc(s.t)}"><img src="${s.src}" alt=""></button>`).join('')}</div>` : ''}${mine}${feedOf(g.w, own(), ctx()).reverse().map((p) => { const on = F.like.includes(p.id); return `<article class="w-post"><header><b>${esc(p.by)}</b></header><p>${esc(p.t)}</p><button type="button" class="w-b ${on ? 'is-on' : ''}" data-like="${p.id}" aria-pressed="${on}">${on ? '♥' : '♡'} ${num(p.n + (on ? 1 : 0))}</button></article>`; }).join('')}`;
    },
    out: () => `<p class="w-ph-q">هنا الباب للعالم الحقيقي. كل زر يفتح تطبيق ثاني، وإنتِ تأكدين هناك.</p><div class="w-list">
      <div><b>دگي على ريان الحقيقي</b><p>إنتِ تكتبين الرقم. اللعبة ما تحفظه.</p><button type="button" class="w-b" data-out="call">اتصال</button></div>
      <div><b>كلمة لريان الحقيقي</b><p>رسالة أو مشاركة، وإنتِ تختارين التطبيق.</p><button type="button" class="w-b" data-out="text">رسالة</button></div>
      <div><b>TikTok</b><p>موقعه الرسمي، بصفحة منفصلة. مو جزء من اللعبة، واللعبة ما تشوف حسابچ ولا إشعاراتچ.</p><a class="w-b" href="https://www.tiktok.com/" target="_blank" rel="noopener noreferrer">افتحي tiktok.com ↗</a></div></div>`,
  };
}
/** A press on one of them. Returns true when it was one of these. */
export function morePress(g, d, el, { draw, close }) {
  if (d.real2) { close(); g.safe(g.quests.real(d.real2)); return true; }
  if (d.quest) { close(); g.quests.take(d.quest); return true; }
  if ('pad' in d) { const x = el.querySelector('.w-padnew textarea').value.trim(); if (x) { g.w.notes.unshift(x.slice(0, 400)); g.save(); draw(); } return true; }
  if (d.unpad) { g.w.notes.splice(Number(d.unpad), 1); g.save(); draw(); return true; }
  if (d.like) { const l = g.w.feed.like, i = l.indexOf(d.like); if (i < 0) l.push(d.like); else l.splice(i, 1); g.save(); draw(); return true; }
  if (d.post) { const s = g.album().find((x) => keyOf(x) === d.post); if (s) { g.w.feed.mine = [...g.w.feed.mine, { k: d.post, t: s.t.slice(0, 60), n: 20 + (Number(d.post.slice(1)) % 180) }].slice(-6); g.save(); g.sound.play('pick'); draw(); } return true; }
  if (d.out) { close(); g.safe(d.out === 'call' ? g.real({ kind: 'call', title: 'مكالمة حقيقية', words: 'مو بالقصة. ريان الحقيقي.' }) : g.real({ kind: 'text', title: 'كلمة لريان', words: 'من برّه اللعبة، وبكلامچ.', text: 'تذكرتك هسه، بدون سبب.' })); return true; }
  return false;
}
