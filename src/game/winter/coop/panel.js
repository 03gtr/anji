/**
 * What one of the two sees of a part, as a page: drawn from viewOf() alone, so what the other one knows is not in it. Every
 * button carries what it does as `data-act`; `data-ui` stays on this device. Pure: strings from numbers.
 */
import { esc } from '../../ui/dom.js';
import { num } from '../ui/hud.js';
import { MARKS, markSvg } from '../trail/signs.js';
import { BUTTONS, COLOURS, GOODS, GRID, LAMPS, reaches, SHAPES, STICKERS, total } from './logic.js';
import { ZONES } from '../drift/track.js';

const A = (a, label, { c = '', off = false, l = '' } = {}) => `<button type="button" class="w-cb ${c}" data-act="${esc(JSON.stringify(a))}"${off ? ' disabled' : ''}${l ? ` aria-label="${esc(l)}"` : ''}>${label}</button>`;
const U = (k, label, { c = '', on = false, l = '' } = {}) => `<button type="button" class="w-cb ${c}${on ? ' is-on' : ''}" data-ui="${k}" aria-pressed="${on}"${l ? ` aria-label="${esc(l)}"` : ''}>${label}</button>`;
const row = (s, c = '') => `<div class="w-co-row ${c}">${s}</div>`, say = (t, c = '') => `<p class="w-co-say ${c}">${t}</p>`, big = (t, s) => `<div class="w-co-big"><b>${t}</b><small>${s}</small></div>`;
const dot = (c) => `<i class="w-co-dot" style="background:${COLOURS[c].hex}"></i>`, colour = (c) => `${dot(c)}${COLOURS[c].name}`, shape = (s) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SHAPES[s].d}"/></svg>`;
const mark = (m) => `<span class="w-co-mark" role="img" aria-label="${MARKS[m].name}">${markSvg(m)}</span>`;
export const COLS = ['أ', 'ب', 'ج', 'د', 'هـ'], cellName = (k) => { const [i, j] = (typeof k === 'string' ? k.split(',') : k).map(Number); return `${COLS[i]}${num(j + 1)}`; };
const range = (n) => Array.from({ length: n }, (_, i) => i), lead = () => `<i></i>${COLS.map((c) => `<i>${c}</i>`).join('')}`;
const SIX = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'], GLOW = [2, 1];
const PADS = ['١', '٢', '٣', '٤', '٥'];

/** x: { v: view, who, her(m, f), mate, ui (what is picked on this device), left (seconds, or null) } */
export const DRAW = {
  lens({ v, who, her, mate }) {
    if (who === 'ryan') return row(v.order.map((c, i) => `<span class="w-co-chip${i === v.k ? ' is-now' : ''}${i < v.k ? ' is-ok' : ''}">${colour(c)}</span>`).join(''), 'is-wrap') + say(v.lamp === null ? `العدسة الجاية: <b>${COLOURS[v.order[v.k]].name}</b>. ${mate} بعد ما حطت الفانوس.` : `الفانوس يم ${mark(v.lamp)}. خذ سنوكي هناك.`);
    return `<div class="w-co-book">${v.book.map((m, c) => `<span>${colour(c)}${mark(m)}</span>`).join('')}</div>` + say(v.lamp === null ? 'حطي الفانوس يم التلّة اللي عليها علامة اللون.' : `الفانوس يم ${mark(v.lamp)}. گوليله يحفر، أو انقليه.`);
  },
  mirrors({ v, who }) {
    if (who === 'ryan') return `<div class="w-co-grid is-5">${lead()}${range(25).map((n) => { const k = `${n % 5},${Math.floor(n / 5)}`, i = v.spots.indexOf(k), r = n % 5 ? '' : `<i>${num(Math.floor(n / 5) + 1)}</i>`; return `${r}${i < 0 ? '<u></u>' : A({ do: 'turn', k: i }, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${v.lean[i] ? 'M4 4L20 20' : 'M20 4L4 20'}"/></svg>`, { c: 'is-mirror', l: `مراية ${cellName(k)}، ${v.lean[i] ? 'مايلة ليسار' : 'مايلة ليمين'}` })}`; }).join('')}</div>`;
    const at = ([i, j]) => `${Math.max(-0.5, Math.min(4.5, i)) * 20 + 10},${Math.max(-0.5, Math.min(4.5, j)) * 20 + 10}`, [ti, tj] = v.target.split(',').map(Number), turns = v.path.slice(1, -1);
    return `<div class="w-co-ray"><div class="w-co-grid is-5">${lead()}${range(25).map((n) => `${n % 5 ? '' : `<i>${num(Math.floor(n / 5) + 1)}</i>`}<u></u>`).join('')}</div><svg viewBox="0 0 100 100" role="img" aria-label="${esc(`الشعاع يضرب ${turns.map(cellName).join('، ') || 'ولا مراية'}. العدسة بمربع ${cellName(v.target)}`)}"><polyline points="${v.path.map(at).join(' ')}"/>${turns.map((p) => { const [x, y] = at(p).split(','); return `<circle class="is-turn" cx="${x}" cy="${y}" r="3.4"/>`; }).join('')}<circle class="is-lens" cx="${ti * 20 + 10}" cy="${tj * 20 + 10}" r="6.5"/></svg></div>${say(`يضرب: <b>${turns.map(cellName).join(' ← ') || 'ولا مراية'}</b> · العدسة: <b>${cellName(v.target)}</b>`)}${row(A({ do: 'side' }, 'بدّلي الشباك') + A({ do: 'open' }, 'افتحي العدسة', { c: 'is-main' }))}`;
  },
  tones({ v, her }) {
    const turn = v.mine[v.at];
    return `<div class="w-co-notes">${v.hear.map((f, i) => `<span class="${i < v.at ? 'is-ok' : i === v.at ? 'is-now' : ''}">${f === null ? '<em>إلك</em>' : `<i style="height:${18 + f * 13}px"></i>${PADS[f]}`}</span>`).join('')}</div>${say(turn ? her('دورك: اعزف المربع اللي عليه الضو.', 'دورچ: اعزفي المربع اللي عليه الضو.') : `دور الثاني: ${her('گوللها', 'گوليله')} الرقم.`)}${row(PADS.map((p, f) => A({ do: 'note', f }, `<i style="height:${10 + f * 7}px"></i>${p}`, { c: 'is-note', off: !turn, l: `نوتة ${p}` })).join(''), 'is-low')}${v.hear.some((f) => f !== null) ? row(U('hear', 'سمّعني مرة لخ')) : ''}`;
  },
  spark: (x) => pair(x, 'الشرارة'), ribbon: (x) => pair(x, 'المقص'),
  pressure({ v, who }) {
    const steps = `<div class="w-co-pips">${range(3).map((i) => `<i class="${i < v.r ? 'is-ok' : i === v.r ? 'is-now' : ''}"></i>`).join('')}</div>`;
    return who === 'ryan' ? `${steps}${big(`${num(v.band[0])} – ${num(v.band[1])}`, 'الحد المطلوب هسه')}${row(A({ do: 'pump', n: 1 }, 'ضخّة خفيفة +١') + A({ do: 'pump', n: 3 }, 'ضخّة قوية +٣'))}` : `${steps}<div class="w-co-gauge" role="img" aria-label="العدّاد ${num(v.press)} من ٢٠"><i style="inline-size:${v.press * 5}%"></i></div>${big(num(v.press), 'العدّاد. فوگ العشرين يفرغ')}${row(A({ do: 'vent' }, 'نفّسي −٢') + A({ do: 'lock' }, 'اقفلي', { c: 'is-main' }))}`;
  },
  rings: ({ v, mate, her }) => `<div class="w-co-rings">${v.now.map((n, k) => (n === null ? `<span><small>العدسة ${num(k + 1)}</small><b class="is-tell">${num(v.want[k] + 1)}</b><small>${her('گولها', 'گوليها')} إلى ${mate}</small></span>` : `<span><small>العدسة ${num(k + 1)}</small><b>${num(n + 1)}</b><span class="w-co-row">${A({ do: 'ring', k, d: 1 }, '+', { l: `العدسة ${num(k + 1)}: زيد` })}${A({ do: 'ring', k, d: -1 }, '−', { l: `العدسة ${num(k + 1)}: نقّص` })}</span></span>`)).join('')}</div>`,
  plan({ v, who, ui, her }) {
    const half = who === 'ryan', head = `<div class="w-co-slots">${v.half.map((h, i) => `<span class="${i < v.k ? 'is-ok' : i === v.k ? 'is-now' : ''}">${half ? shape(h) : dot(h)}<small>${half ? SHAPES[h].name : COLOURS[h].name}</small></span>`).join('')}</div>`;
    if (!v.mine) return head + say(`القطعة ${num(v.k + 1)} عند الثاني. ${her('گوللها الشكل', 'گوليله اللون')}: <b>${half ? SHAPES[v.half[v.k]].name : COLOURS[v.half[v.k]].name}</b>`);
    return `${head}${row(SHAPES.map((s, i) => U(`s:${i}`, `${shape(i)}${s.name}`, { on: ui.s === i, c: 'is-pick' })).join(''))}${row([0, 1, 2].map((i) => U(`c:${i}`, colour(i), { on: ui.c === i, c: 'is-pick' })).join(''))}${row(A({ do: 'fit', s: ui.s, c: ui.c }, her('ركّبها', 'ركّبيها'), { c: 'is-main', off: ui.s === null || ui.c === null }))}`;
  },
  pipes({ v, who }) {
    if (who === 'ryan') { const t = reaches(v.dir); return `<div class="w-co-tanks">${v.mark.map((m, i) => `<span class="${i === t ? 'is-now' : ''}"><b>${num(m)}</b><small>خزان ${num(i + 1)}</small></span>`).join('')}</div>${say(`المي هسه رايح لخزان <b>${num(t + 1)}</b>`)}${row([[0, 'المفتاح الچبير'], [1, 'بين ١ و٢'], [2, 'بين ٣ و٤']].map(([k, n]) => A({ do: 'turn', k }, n)).join(''))}`; }
    return `<div class="w-co-tanks is-wet">${v.lv.map((n, i) => `<span><i style="block-size:${n * 18}%"></i><b>${num(n)}</b><small>خزان ${num(i + 1)}</small></span>`).join('')}</div>${row([1, 2, 3].map((n) => A({ do: 'pump', n }, `افتحي ${num(n)}`)).join(''))}`;
  },
  crate({ v, who, her }) {
    const see = new Set(v.see);
    return `<div class="w-co-grid is-6">${range(GRID * GRID).map((k) => `<u class="${k === v.y * GRID + v.x ? 'is-box' : ''}${k === v.goal ? ' is-goal' : ''}${see.has(k) ? ' is-hole' : ''}"></u>`).join('')}</div>${row(who === 'ryan' ? `${A({ do: 'pull', d: -1 }, 'يسار ◄')}${A({ do: 'pull', d: 1 }, '► يمين')}` : `${A({ do: 'pull', d: -1 }, '▲ ليگدام')}${A({ do: 'pull', d: 1 }, '▼ لورا')}`, 'is-ltr')}${say(`${her('اسألها', 'اسأليه')} قبل كل سحبة. المربع المنقّط هو المكان.`)}`;
  },
  manual({ v, her }) {
    const ok = `<div class="w-co-pips">${range(3).map((i) => `<i class="${i < v.ok ? 'is-ok' : i === v.ok ? 'is-now' : ''}"></i>`).join('')}</div>`;
    if (v.rules) return `${ok}<ol class="w-co-rules">${v.rules.map((r) => `<li>${rule(r.if)}: <b>${BUTTONS[r.press]}</b></li>`).join('')}<li>وإذا ولا وحدة: <b>${BUTTONS[v.rest]}</b></li></ol>${say(`أول سطر ينطبق هو الصحيح. ${her('اسألها', 'اسأليه')} عن اللوحة.`)}`;
    const q = v.panel; return `${ok}<div class="w-co-panel"><span><i class="w-co-lamp" style="background:${['#e2574c', '#f3c64b', '#62bf7a'][q.lamp]}"></i><small>ضو ${LAMPS[q.lamp]}</small></span><span>${mark(STICKERS[q.mark])}<small>ملصق ${MARKS[STICKERS[q.mark]].name}</small></span><span><b>${'●'.repeat(q.n)}</b><small>${num(q.n)} لمبات</small></span></div>${row(BUTTONS.map((b, i) => A({ do: 'press', b: i }, b)).join(''), 'is-two')}`;
  },
  launch({ v, mate, her }) {
    if (v.t0 === null) return `${say(v.mine ? `سلّحت. ننتظر ${mate}.` : v.theirs ? `${mate} ${her('سلّحت', 'سلّح')}. ${her('دورك', 'دورچ')}.` : 'من تسلّحون اثنينكم يبدي العد.')}${row(A({ do: 'arm' }, v.mine ? 'مسلّحة' : her('سلّح المكينة', 'سلّحي المكينة'), { c: 'is-main is-big', off: v.mine }))}`;
    return `<div class="w-co-big"><b data-count></b><small>${her('اضغط', 'اضغطي')} من يوصل للصفر</small></div>${row(A({ do: 'go' }, v.gone ? 'ضغطت' : 'طيري!', { c: 'is-main is-big', off: v.gone }))}`;
  },
  baskets: ({ v, mate, her }) => `<div class="w-co-shelf">${v.shelf.map((i) => (v.got.includes(i) ? `<span class="is-ok">✓ ${GOODS[i][0]}</span>` : A({ do: 'take', i }, GOODS[i][0]))).join('')}</div><h4>${her('گولها', 'گوليها')} إلى ${mate} (${num(v.theirs)} من ${num(v.of)})</h4><ul class="w-co-tell">${v.tell.map((i) => `<li>${GOODS[i][1]}</li>`).join('') || `<li>${her('كمّلت حصتها.', 'كمّل حصته.')}</li>`}</ul>`,
  parade({ v, who, her, left }) {
    const lanes = v.table ? `<table class="w-co-table"><tr><th></th>${range(3).map((b) => `<th>${num(b + 1)} دگّة</th>`).join('')}</tr>${v.table.map((r, f) => `<tr><th>${colour(f)}</th>${r.map((l) => `<td>درب ${num(l + 1)}</td>`).join('')}</tr>`).join('')}</table>` : '';
    return `${v.flag !== undefined ? big(colour(v.flag), 'راية العربة') : big('●'.repeat(v.bell + 1), `دگّات الجرس: ${num(v.bell + 1)}`)}${lanes}${say(`${v.lane === null ? 'بعد ما انختار درب' : `الدرب المضوي: <b>${num(v.lane + 1)}</b>`}${left === null ? '' : ` · <span data-left>${num(left)}</span> ث`}`)}${row(who === 'ryan' ? range(3).map((l) => A({ do: 'lane', l }, `درب ${num(l + 1)}`, { c: v.lane === l ? 'is-on' : '' })).join('') : A({ do: 'wave' }, 'لوّحي للعربة', { c: 'is-main', off: v.lane === null }))}${v.flag === undefined ? row(U('hear', her('دگ الجرس مرة لخ', 'دگي الجرس مرة لخ'))) : ''}`;
  },
  cannon({ v, who }) {
    const k = who === 'ryan' ? 'angle' : 'power', now = v[k], last = v.last === null ? '' : say(`آخر رمية وگعت على خطوة <b>${num(v.last)}</b>`);
    const dial = row(range(5).map((i) => A({ do: k, v: i + 1 }, num(i + 1), { c: now === i + 1 ? 'is-on' : '', l: `${k === 'angle' ? 'الزاوية' : 'القوة'} ${num(i + 1)}` })).join(''));
    return who === 'ryan' ? `${big(v.wind === 0 ? 'ماكو ريح' : `${num(Math.abs(v.wind))} ${v.wind > 0 ? 'ليگدام' : 'لورا'}`, 'الريح، بالخطوات')}<h4>الزاوية</h4>${dial}${row(A({ do: 'fire' }, 'اشعل!', { c: 'is-main', off: !v.load }))}${v.load ? '' : say('ينتظر التعباية.')}${last}` : `${big(num(v.T), 'السلة على بعد كذا خطوة')}<h4>القوة</h4>${dial}${row(A({ do: 'load' }, v.load ? 'معبّى' : 'عبّي حلويات', { c: 'is-main', off: v.load }))}${last}`;
  },
  bridge({ v, her }) {
    const lv = ['نازل', 'مستوي', 'عالي'];
    return `<div class="w-co-planks" role="group" aria-label="ألواح الجسر">${v.planks.map((h, i) => `<span class="${h === 1 ? 'is-ok' : ''}"><i style="inset-block-end:${h === null ? 0 : h * 16}px"${h === null ? ' hidden' : ''}></i><b>${num(i + 1)}</b><small>${h === null ? 'ما ينشاف' : lv[h]}</small></span>`).join('')}</div>${row(v.wires.map((w, k) => (w === null ? A({ do: 'lever', k }, `عتلة ${num(k + 1)}`, { l: `اسحب${her('', 'ي')} عتلة ${num(k + 1)}` }) : '')).join(''))}<ul class="w-co-tell">${v.wires.map((w, k) => (w === null ? '' : `<li>عتلة ${num(k + 1)} تحرّك: <b>${w.map((i) => num(i + 1)).join('، ')}</b></li>`)).join('')}</ul>`;
  },
  signal({ v, her, mate }) {
    const steps = `<div class="w-co-pips">${range(v.of).map((i) => `<i class="${i < v.i ? 'is-ok' : i === v.i ? 'is-now' : ''}"></i>`).join('')}</div>`, bar = (f) => `<span class="w-co-code">${f.map((b) => `<i class="${b ? 'is-long' : ''}"></i>`).join('')}</span>`, words = (f) => f.map((b) => (b ? 'طويلة' : 'قصيرة')).join('، ');
    if (v.blink) return `${steps}<div class="w-co-big">${bar(v.blink)}<b>${colour(GLOW[v.glow])}</b><small>${words(v.blink)}</small></div>${say(`${her('گوللها', 'گوليله')} الومضات واللون. ${mate} ${her('عندها', 'عنده')} الدفتر.`)}`;
    return `${steps}<table class="w-co-table is-code"><tr><th>الومضات</th>${GLOW.map((c) => `<th>${colour(c)}</th>`).join('')}</tr>${v.codes.map((r, f) => { const l = [4, 2, 1].map((b) => (f & b ? 1 : 0)); return `<tr><th aria-label="${words(l)}">${bar(l)}</th>${r.map((m) => `<td>${mark(m)}</td>`).join('')}</tr>`; }).join('')}</table>${row(range(6).map((m) => A({ do: 'reply', m }, mark(m), { c: 'is-sign', l: `جاوب${her('', 'ي')} بعلامة ${MARKS[m].name}` })).join(''), 'is-low')}`;
  },
  guide({ v, who, her }) {
    const head = `<i></i>${SIX.map((c) => `<i>${c}</i>`).join('')}`, at = v.x === undefined ? -1 : v.y * GRID + v.x, face = ['ليفوگ ▲', 'ليمين ►', 'لجوّه ▼', 'ليسار ◄'];
    const map = `<div class="w-co-grid is-6 is-named">${head}${range(GRID * GRID).map((k) => `${k % GRID ? '' : `<i>${num(k / GRID + 1)}</i>`}<u class="${v.wall?.includes(k) ? 'is-drift' : ''}${v.bones?.includes(k) ? ' is-bone' : ''}${k === v.goal ? ' is-goal' : ''}">${k === at ? `<b style="rotate:${v.h * 90}deg">▲</b>` : ''}</u>`).join('')}</div>`, name = (k) => `${SIX[k % GRID]}${num(Math.floor(k / GRID) + 1)}`;
    return `${map}${say(at < 0 ? `عظام باقية: <b>${v.bones.map(name).join('، ') || 'ولا وحدة'}</b> · البيت: <b>${name(v.goal)}</b>` : `سنوكي بمربع <b>${name(at)}</b>، ويباوع <b>${face[v.h]}</b> · باقي ${num(v.left)} عظام`)}${row(who === 'ryan' ? A({ do: 'go' }, 'صفّر: خطوة ليگدام', { c: 'is-main is-big' }) : `${A({ do: 'turn', d: -1 }, '↺ يسار')}${A({ do: 'turn', d: 1 }, 'يمين ↻')}`, 'is-ltr')}`;
  },
  carry({ v, her, mate }) {
    const steps = `<div class="w-co-pips">${range(v.of).map((i) => `<i class="${i < v.i ? 'is-ok' : i === v.i ? 'is-now' : ''}"></i>`).join('')}</div>`;
    return `${steps}${big(['غصن ناصي', 'درب مفتوح', 'صخرة بالأرض'][v.tell], `هذا جاي على جهة ${mate}`)}<h4>${her('شلون تشيل جهتك؟', 'شلون تشيلين جهتچ؟')}</h4>${row([[2, 'عالي'], [1, 'عادي'], [0, 'ناصي']].map(([h, t]) => A({ do: 'lift', h }, t, { c: v.mine === h ? 'is-on' : '' })).join(''))}${say(v.mine !== null ? `ننتظر ${mate}…` : v.theirs ? `${mate} ${her('اختارت', 'اختار')}. ${her('دورك', 'دورچ')}.` : 'تتحرك من تختارون اثنينكم.')}`;
  },
  laps({ v, who, her, mate, ui }) {
    const o = who === 'ryan' ? 'anji' : 'ryan', mine = total(v.pts[who]), theirs = total(v.pts[o]);
    return `<div class="w-co-pts"><span><b>${num(mine)}</b><small>إلك</small></span>${v.goal ? `<span><b>${num(mine + theirs)}</b><small>من ${num(v.goal)}</small></span>` : ''}<span><b>${num(theirs)}</b><small>${mate}</small></span></div>${v.mine ? `${say(`${her('دورك', 'دورچ')}: جولة ${num(v.lap + 1)} من ${num(v.of)}.${v.goal ? ` ${her('اسألها', 'اسأليه')} وين الزاوية الذهبية.` : ''}`)}${row(U('drive', ui.owed ? 'ندز النتيجة…' : 'يلا، عالخط', { c: 'is-main is-big' }))}` : say(`${mate} ${her('تسوق', 'يسوق')}. جولة ${num(v.lap + 1)} من ${num(v.of)}.${v.hot === null ? '' : ` الزاوية الذهبية: <b>${ZONES[v.hot].name}</b>. ${her('گوللها', 'گوليله')}!`}`)}`;
  },
};
function pair({ v, her, mate }, what) { return `${v.of > 1 ? `<div class="w-co-pips">${range(v.of).map((i) => `<i class="${i < v.n ? 'is-ok' : i === v.n ? 'is-now' : ''}"></i>`).join('')}</div>` : ''}${say(v.mine ? `ضغطت. ننتظر ${mate}…` : v.theirs ? `${mate} ${her('ضغطت', 'ضغط')}! ${her('دورك', 'دورچ')}، هسه.` : `عدّوا سوة: ثلاثة، اثنين، واحد. ${what} بإيدكم.`)}${row(A({ do: 'go' }, v.mine ? 'ضغطت' : her('اضغط', 'اضغطي'), { c: 'is-main is-big', off: v.mine }))}`; }
const rule = ([k, v]) => (k === 'lamp' ? `إذا الضو ${LAMPS[v]}` : k === 'mark' ? `إذا الملصق ${MARKS[STICKERS[v]].name}` : k === 'even' ? `إذا عدد اللمبات ${v ? 'ينقسم' : 'ما ينقسم'} على اثنين` : `إذا اللمبات أكثر من ${num(v)}`);
