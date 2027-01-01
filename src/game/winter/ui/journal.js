/** The pages of the notebook that say where one is: the missions, and what was written and what is over. Drawn from play/journal.js alone. */
import { esc } from '../../ui/dom.js';
import { num } from './hud.js';
import { byState, missions, STATES } from '../play/journal.js';

const NAMES = { story: 'من أول الفصل', trail: 'من أولها', coop: 'سوة' };
export function missionPage(g) {
  const her = (t) => esc(g.her(t)), S = byState(missions(g)), busy = Boolean(g.running) || Boolean(g.duo?.coop?.on);
  const card = (m) => {
    const id = `${m.group}/${m.id}`, st = m.state, b = [];
    if (m.here) b.push(`<button type="button" class="w-b is-main" data-j="back:1">${her('ارجع لها')}</button>`);
    else if (m.go && ['current', 'ready'].includes(st) && !busy) b.push(`<button type="button" class="w-b${st === 'current' ? ' is-main' : ''}" data-j="go:${id}">${st === 'current' ? her(['تابع المهمة', 'تابعي المهمة']) : m.group === 'coop' ? her(['اعزم وابدي', 'اعزمي وابدي']) : her(['ابديها', 'ابديها'])}</button>`);
    if (m.drop && !m.here && !busy) b.push(`<button type="button" class="w-b" data-j="drop:${id}">${her(['ألغي المهمة', 'ألغي المهمة'])}</button>`);
    if (m.replay && !busy) b.push(`<button type="button" class="w-b" data-j="go:${id}">${her(['عيدها', 'عيديها'])} ${NAMES[m.group] ?? ''}</button>`);
    return `<article class="w-it w-mis" data-state="${st}" data-mis="${id}"><small>${esc(m.kind)} · <em>${STATES[st]}</em></small><h3>${esc(m.title)}</h3>${m.text ? `<p>${esc(g.her(m.text))}</p>` : ''}${m.step ? `<p class="w-now"><b>${her('هسه')}:</b> ${her(m.step)}</p>` : ''}${m.where ? `<p class="w-where"><b>وين:</b> ${her(m.where)}</p>` : ''}${m.roles && ['current', 'ready', 'wait'].includes(st) ? `<dl class="w-roles">${m.roles.map(([n, t]) => `<div><dt>${esc(n)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>` : ''}${m.lock && st !== 'done' ? `<p class="w-why">${her(m.lock)}</p>` : ''}${m.link && ['current', 'ready', 'wait'].includes(st) ? `<p class="w-link">${esc(m.link)}</p>` : ''}${m.far ? `<div class="w-qbar" role="img" aria-label="${num(m.far[0])} من ${num(m.far[1])}"><i style="width:${Math.round((m.far[0] / m.far[1]) * 100)}%"></i></div>` : ''}<footer><span>${st === 'done' ? (m.replay ? 'الإعادة اختيارية، وبلا جائزة' : 'خلصت') : `الجائزة: ${esc(m.reward)}`}</span>${b.join('')}</footer></article>`;
  };
  const part = (k, t, { fold = false, none = '' } = {}) => { const l = S[k]; if (!l.length) return none ? `<h3 class="w-h">${t}</h3><p class="w-empty">${none}</p>` : ''; const grid = `<div class="w-grid">${l.map(card).join('')}</div>`; return fold ? `<details class="w-fold" data-part="${k}"><summary>${t} <small>${num(l.length)}</small></summary>${grid}</details>` : `<h3 class="w-h">${t} <small>${num(l.length)}</small></h3>${grid}`; };
  const all = Object.values(S).flat().length;
  return `<p class="w-sum">خلصت ${num(S.done.length)} من ${num(all)}${g.freeOn || g.running ? '' : '. المهمات تبدي من جوّه القرية'}.</p>${part('current', 'هسه', { none: g.her('ماكو مهمة شغّالة. اختار وحدة من تحت.') })}${part('ready', 'متاحة')}${part('wait', 'بانتظار الطرف الآخر')}${part('locked', 'الجايات، مقفولة', { fold: true })}${part('done', 'مكتملة', { fold: true })}`;
}
/** What was written to this one, read or not, and what is over and can be lived again. */
export function logPage(g) {
  const l = [...g.mail.list()].reverse(), over = missions(g).filter((m) => m.state === 'done' && m.group !== 'quest').reverse(), busy = Boolean(g.running) || Boolean(g.duo?.coop?.on);
  return `<h3 class="w-h">رسايل المهمات</h3>${l.length ? `<div class="w-grid">${l.map((m) => `<button type="button" class="w-it" data-j="mail:${m.id}">${m.new ? '<i class="w-new" aria-hidden="true"></i>' : ''}<h3>${esc(g.her(m.h || 'رسالة'))}</h3><p>${esc(g.her(m.t))}</p><small>${m.new ? 'جديدة' : `انقرت · ${esc(g.phone.when(m.at))}`}</small></button>`).join('')}</div>` : '<p class="w-empty">ماكو رسايل بعد.</p>'}
    <h3 class="w-h">أحداث خلصت</h3>${over.length ? `<p>${esc(g.her('هاي صارت ومحفوظة. تگدر تعيشها مرة ثانية إذا تريد: ما تمسح تقدّم، وما تنطي جائزة مرتين.'))}</p><div class="w-grid">${over.map((m) => `<div class="w-it" data-over="${m.group}/${m.id}"><h3>${esc(m.title)}</h3><p>${esc(m.kind)}</p>${m.replay && !busy ? `<button type="button" class="w-b" data-j="go:${m.group}/${m.id}">إعادة اختيارية</button>` : ''}</div>`).join('')}</div>` : '<p class="w-empty">بعدها ما خلصت حچاية.</p>'}`;
}
