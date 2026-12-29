/** Two pages of the notebook: the tasks, and what somebody has become by playing (levels, things to wear, movements, feats). */
import { esc } from '../../ui/dom.js';
import { num } from './hud.js';
import { SITES } from '../world/places.js';
import { FEATS, TOP, UNLOCKS, along, levelOf, needs, titleOf } from '../play/grow.js';

const KIND = { emote: 'حركة', wear: 'لبس' };
export function questPage(g) {
  const Q = g.quests, all = Q.list.map((q) => ({ q, s: Q.state(q) })).filter((x) => x.s !== 'none'), of = (s) => all.filter((x) => x.s === s), on = Q.own.on, live = g.freeOn;
  const card = ({ q, s }) => {
    const [a, b] = Q.far(q), st = s === 'open' ? q.steps[a] : null, v = Q.own.all[q.id];
    return `<article class="w-it w-quest" data-of="${q.id}" ${q.id === on ? 'data-on="1"' : ''}><small>${esc(Q.types[q.type])} · ${esc(SITES[q.site].name)}</small><h3>${esc(q.title)}</h3><p>${esc(Q.words(q.text))}</p>${st ? `<p class="w-now">${esc(Q.words(st.text))}</p>` : ''}${v?.keep ? `<p class="w-kept">${esc(v.keep)}</p>` : ''}<div class="w-qbar" role="img" aria-label="${num(a)} من ${num(b)} خطوات"><i style="width:${Math.round((a / b) * 100)}%"></i></div><footer><span>+${num(q.xp)} نقطة</span>${s === 'done' ? '<span>خلصت</span>' : st?.do === 'real' ? `<button type="button" class="w-b is-main" data-j="real:${q.id}">هسه</button>` : !live ? '' : q.id === on ? `<button type="button" class="w-b" data-j="unquest:${q.id}">خليها لبعدين</button>` : `<button type="button" class="w-b is-main" data-j="quest:${q.id}">${s === 'open' ? g.her(['كمّلها', 'كمّليها']) : 'ابدي بيها'}</button>`}</footer></article>`;
  };
  const block = (t, l) => (l.length ? `<h3 class="w-h">${t} (${num(l.length)})</h3><div class="w-grid">${l.map(card).join('')}</div>` : '');
  const shut = of('shut'), hidden = of('hidden');
  return `${live ? '' : '<p class="w-empty">المهمات تبدي من التجوّل بالقرية، مو من نص الفصل.</p>'}${block('شغّالة', [...of('open')].sort((a, b) => (b.q.id === on) - (a.q.id === on)))}${block('موجودة', of('ready'))}${shut.length || hidden.length ? `<h3 class="w-h">بعدها مسدودة</h3><div class="w-grid">${shut.map(({ q }) => `<div class="w-it is-off"><h3>${esc(q.title)}</h3><p>تنفتح بعد «${esc(Q.list.find((x) => x.id === q.after).title)}».</p></div>`).join('')}${hidden.map(() => '<div class="w-it is-off"><h3>؟</h3><p>سرّ. ما ينكتب هنا إلا من تلگاه.</p></div>').join('')}</div>` : ''}${block('خلصت', of('done'))}`;
}
export function mePage(g) {
  const o = g.grow.own, l = levelOf(o.xp), next = UNLOCKS.find((u) => u.level > l), has = (u) => u.level <= l;
  const thing = (u) => { const on = u.kind === 'wear' && o.wear[u.slot] === u.id; return has(u) ? `<button type="button" class="w-it ${on ? 'is-on' : ''}" data-j="${u.kind}:${u.id}" ${u.kind === 'emote' && !g.freeOn ? 'disabled' : ''} ${u.kind === 'wear' ? `aria-pressed="${on}"` : ''}><h3>${esc(g.her(u.name))}</h3><p>${KIND[u.kind]}</p><small>${u.kind === 'emote' ? g.her(['سوّها هسه', 'سوّيها هسه']) : on ? g.her(['لابسها', 'لابستها']) : g.her(['البسها', 'البسيها'])}</small></button>` : `<div class="w-it is-off"><h3>${esc(g.her(u.name))}</h3><p>${KIND[u.kind]}</p><small>المستوى ${num(u.level)}</small></div>`; };
  return `<section class="w-me"><b>${num(l)}</b><div><h3>${esc(g.names(g.who))}، ${esc(titleOf(l, g.who))}</h3><div class="w-qbar" role="img" aria-label="التقدّم للمستوى الجاي"><i style="width:${Math.round(along(o.xp) * 100)}%"></i></div><p>${l >= TOP ? 'أعلى مستوى. ماكو أحد فوگ.' : `باقي ${num(needs(l + 1) - o.xp)} نقطة للمستوى ${num(l + 1)}${next ? `. الجاي: «${esc(g.her(next.name))}» بالمستوى ${num(next.level)}` : ''}.`}</p></div></section>
    <h3 class="w-h">لبس وحركات</h3><div class="w-grid">${UNLOCKS.map(thing).join('')}</div>
    <h3 class="w-h">إنجازات (${num(o.feats.length)} من ${num(FEATS.length)})</h3><div class="w-grid">${FEATS.map((f) => { const got = o.feats.includes(f.id), n = Math.min(f.n, o.stats[f.stat] ?? 0); return f.hidden && !got ? '<div class="w-it is-off"><h3>؟</h3><p>إنجاز مخفي.</p></div>' : `<div class="w-it ${got ? 'is-on' : 'is-off'}"><h3>${esc(g.her(f.name))}</h3><p>${esc(g.her(f.text))}</p><small>${got ? `خلص · +${num(f.xp)}` : `${num(n)}/${num(f.n)}`}</small></div>`; }).join('')}</div>`;
}
