/** «ضيف ليلة العيد»: somebody leaves notes round the village. Each place holds its own answer; nothing is told outright. */
import { h, esc } from '../../ui/dom.js';
import { openSheet, paper } from '../ui/papers.js';

export const BELLS = [{ f: 392, t: 'رنّة وسطية' }, { f: 196, t: 'رنّة غليظة كلش' }, { f: 587, t: 'رنّة رفيعة كلش' }, { f: 294, t: 'رنّة غليظة شوية' }];
/** From the thinnest voice to the deepest. */
export const BELL_ORDER = [2, 0, 3, 1];
/** What the village itself says: porch posts of the garden house, benches before the school, shops in the market. */
export const CODE = '425';
export const HUNT = [
  { id: 'note', goal: 'ورقة على باب الحديقة', site: 'garden', at: [2.4, 21], label: 'اقرا الورقة', hints: ['أكو ورقة ملصوقة برّه، يم باب الحديقة.'] },
  { id: 'bells', goal: 'منو يمشي بلا رجلين، والكل يسمع خطوته؟', site: 'church', at: [8.4, 3.4], label: 'جرّب الحبال', hints: ['شي يندگ، والقرية كلها تسمعه.', 'أحبال الجرس تحت برج الكنيسة.', 'من أرفع صوت لأغلظ صوت.'] },
  { id: 'code', goal: 'صندوق بثلاث أرقام، يم البنزين', site: 'fuel', at: [6.6, -4.6], label: 'افتح القفل', hints: ['كل رقم شي ينعدّ بالعين: عواميد، دچچ، دكاكين.', 'مظلة بيت الحديقة، گدام المدرسة، وسوگ القوش، بهالترتيب.', 'العواميد أربعة، والدچچ ثنتين. والدكاكين؟ ينعدّن من لافتاتهن.'] },
  { id: 'door', goal: 'باب ما عنده بيت، وين الصخر يصير شبابيچ', site: 'hormizd', at: [12.6, 14.4], label: 'جرّب المفتاح', hints: ['شبابيچ بالصخر… فوگ، بالجبل.', 'دير الربان هرمزد. باب صغير بأول طابق، على اليمين.'] },
];
const NOTES = {
  note: { head: 'إلى أول واحد يلگاها', rows: [], foot: 'أمشي بلا رجلين، وكل القرية تسمع خطوتي. تعال يمي، وخلّي الصغير يحچي قبل الچبير.' },
  bells: { head: 'سمعتك', rows: [], foot: 'صندوقي يم البنزين، وقفله ثلاث أرقام: شگد عمود يشيل مظلة بيت الحديقة؟ شگد دچة گدام المدرسة؟ شگد دكان بسوگ القوش؟' },
  code: { head: 'مفتاح صغير', rows: [], foot: 'إله باب ما عنده بيت. فوگ، وين الصخر يصير شبابيچ.' },
  door: { head: 'وصلت', rows: [], foot: 'چانت هالعلبة لطفل ما رجع ياخذها من الدكان. خلّيها تدگ ببيت بيه ناس. عيد سعيد. — ح.' },
};
const bellsUi = (g) => new Promise((ok) => {
  // two can do what one cannot: the other one keeps the last note in the ear
  let got = [], last = null; const pair = g.withMe();
  const el = h(`<div class="w-paperwrap"><div class="w-cook"><small>برج الكنيسة</small><h3>أربع حبال</h3><div class="w-row w-bells">${BELLS.map((b, i) => `<button type="button" class="w-b" data-b="${i}">حبل ${['أول', 'ثاني', 'ثالث', 'رابع'][i]}</button>`).join('')}</div><p class="w-say" role="status">${pair ? `اسحبوا، واسمعوا. ${g.names(g.mate())} ${g.mate() === 'anji' ? 'تقارن وياك' : 'يقارن وياچ'}.` : g.her('اسحب، واسمع.')}</p><button type="button" class="w-b" data-x>بعدين</button></div></div>`);
  const s = openSheet(g, el, { cls: 'w-dim', title: 'أحبال الجرس', onClose: (v) => ok(Boolean(v)) });
  g.onHalt(() => s.close());
  el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) return s.close(); const b = e.target.closest('[data-b]'); if (!b) return; const i = Number(b.dataset.b); g.sound.play('ring', { f: BELLS[i].f }); got.push(i); const right = got.every((x, k) => x === BELL_ORDER[k]); const heard = pair && last !== null && last !== i ? ` · ${g.names(g.mate())}: «${BELLS[i].f > BELLS[last].f ? 'أرفع من اللي قبله.' : 'أغلظ من اللي قبله.'}»` : ''; last = i; el.querySelector('.w-say').textContent = BELLS[i].t + heard + (right && got.length > 1 ? ` · ${got.length} من ٤`.replace(/\d/, (d) => '٠١٢٣٤'[d]) : ''); if (!right) got = i === BELL_ORDER[0] ? [i] : []; if (got.length === 4) { el.querySelectorAll('[data-b]').forEach((x) => (x.disabled = true)); g.sound.play('clue'); setTimeout(() => s.close(true), 1100); } });
});
const lockUi = (g) => new Promise((ok) => {
  const d = [0, 0, 0];
  const el = h(`<div class="w-paperwrap"><div class="w-cook"><small>يم البنزين</small><h3>قفل بثلاث أرقام</h3><div class="w-row w-lock">${['بيت', 'مدرسة', 'سوگ'].map((t, i) => `<div><button type="button" class="w-b" data-d="${i}" data-k="1" aria-label="زيد ${t}">▲</button><b>٠</b><button type="button" class="w-b" data-d="${i}" data-k="-1" aria-label="نقّص ${t}">▼</button><small>${t}</small></div>`).join('')}</div><p class="w-say" role="status"></p><div class="w-row"><button type="button" class="w-b is-main" data-o>افتح</button><button type="button" class="w-b" data-x>بعدين</button></div></div></div>`);
  const s = openSheet(g, el, { cls: 'w-dim', title: 'القفل', onClose: (v) => ok(Boolean(v)) });
  g.onHalt(() => s.close());
  el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) return s.close(); const b = e.target.closest('[data-d]'); if (b) { const i = Number(b.dataset.d); d[i] = (d[i] + Number(b.dataset.k) + 10) % 10; el.querySelectorAll('.w-lock b')[i].textContent = d[i].toLocaleString('ar-IQ'); g.sound.play('tick'); } if (e.target.closest('[data-o]')) { if (d.join('') === CODE) { g.sound.play('clue'); s.close(true); } else { g.sound.play('wrong'); const n = [...CODE].filter((c, i) => Number(c) === d[i]).length; el.querySelector('.w-say').textContent = n ? `${['', 'رقم واحد', 'رقمين'][n]} بمكانه.` : 'ما تحرك. روح وعدّ بعينك.'; } } });
});
const PLAY = { note: async () => true, bells: bellsUi, code: lockUi, door: async (g) => { g.sound.play('doorOpen'); await g.sleep(0.5); return true; } };

export function addHunt(g) {
  const props = [];
  const cur = () => HUNT[g.w.hunt.step || 0];
  return {
    get step() { return cur(); },
    get done() { return (g.w.hunt.step || 0) >= HUNT.length; },
    install(T) {
      for (const [i, s] of HUNT.entries()) {
        const p = g.spot(s.site, ...s.at), yaw = SITE_YAW(g, s.site);
        if (i === 0) props.push(g.build((b, f) => { b.box(f, 0, -0.42, 0.3, 0.01, 1.25, 1.62, [0.83, 0.76, 0.6], 32); b.box(f, 0, -0.41, 0.03, 0.015, 1.58, 1.61, [0.5, 0.05, 0.05], 6); }, { x: p[0], z: p[1], yaw }));
        if (s.id === 'code') props.push(g.prop('crate', { x: p[0], z: p[1] - 0.01, yaw, w: 0.6, d: 0.4, hh: 0.5 }));
        if (s.id === 'door') props.push(g.build((b, f) => { b.box(f, 0, -1.55, 1.05, 0.16, 0, 1.95, [0.16, 0.09, 0.05], 4); b.box(f, 0.32, -1.45, 0.06, 0.05, 0.95, 1.05, [0.35, 0.24, 0.08], 3); }, { x: p[0], z: p[1], yaw }));
        T({ id: `hunt-${s.id}`, at: p, r: 2.3, label: s.label, when: () => cur()?.id === s.id, act: () => g.safe(open(s)) });
      }
    },
    remove() { props.splice(0).forEach((p) => p.remove()); },
  };
  async function open(s) {
    if (!(await PLAY[s.id](g))) return;
    await paper(g, { ...NOTES[s.id], ok: s.id === 'door' ? 'ناخذها للبيت' : 'فهمت' });
    g.w.hunt.step = (g.w.hunt.step || 0) + 1;
    if (g.w.hunt.step >= HUNT.length) { g.w.hunt.done = true; if (!g.w.items.includes('musicbox')) g.w.items.push('musicbox'); g.hud.toast('علبة موسيقى للبيت. تگدر تشغّلها من يم البيانو.', 'good', 6000); g.sound.play('done'); } else g.hud.toast(`اللغز الجاي: ${HUNT[g.w.hunt.step].goal}`, 'hint', 6500);
    g.save(); g.refresh?.();
  }
}
const SITE_YAW = (g, id) => g.SITES[id].yaw;
void esc;
