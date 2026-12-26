/**
 * Help, in three steps and only as far as she asks: a gentle hint, a plain one, and doing it together. The third is always
 * offered and never taken for her. Asking costs nothing and is not counted anywhere she could see it.
 */
import { SITES } from '../world/places.js';
import { openSheet } from '../ui/papers.js';
import { esc } from '../../ui/dom.js';

export function addHelp(g) {
  const { hud, controls } = g;
  const beside = () => g.who === 'anji' && g.actors.ryan?.space === g.space.name && !g.actors.ryan.hidden && g.dist('ryan', 'anji') < 30;
  const levels = () => {
    const goal = hud.goal, h = goal?.hint ? [goal.hint].flat() : [], at = goal && typeof goal.at !== 'function' ? goal.at : null;
    // without a place on the map: the nearest thing this scene has put out
    const thing = !at && goal && g.running ? [...g.things.values()].filter((t) => !/^car/.test(t.id) && t.space === g.space.name && (!t.when || t.when()) && (t.lean || 0) < 4).map((t) => [t, typeof t.at === 'function' ? t.at() : t.at]).filter((x) => x[1]).sort((a, b) => g.dist(g.who, a[1]) - g.dist(g.who, b[1]))[0] : null;
    return { goal, soft: h[0] ?? null, plain: h.length > 1 ? h.at(-1) : null, at: at ? (typeof at === 'string' ? SITES[at].gate : at) : null, site: typeof at === 'string' ? at : null, thing };
  };
  /** Goes there with her: what lies between is only walking or driving she has chosen to leave out. */
  async function together(l) {
    if (l.thing) {
      const [x, z] = l.thing[1];
      return g.direct(async () => { const y = g.space.height(x, z), [px, pz] = g.pos(g.who), d = Math.hypot(px - x, pz - z) || 1, k = Math.min(4.2, Math.max(2.4, d)); g.shot({ abs: true, from: [x + ((px - x) / d) * k, y + 1.7, z + ((pz - z) / d) * k], look: [x, y + 0.6, z], time: 3, fov: 44 }, { ease: 1 }); await g.sleep(2.6); if (d > 6) await g.black(async () => { const p = [x + ((px - x) / d) * 2.2, z + ((pz - z) / d) * 2.2]; g.put(g.who, ...p, Math.atan2(x - p[0], z - p[1])); }); });
    }
    const [x, z] = l.at;
    await g.black(async () => {
      if (g.car) { const c = g.car; c.d.v = 0; if (l.site) g.park(c.id, l.site); else { const a = Math.atan2(x - c.d.x, z - c.d.z); g.putCar(c.id, x - Math.sin(a) * 11, z - Math.cos(a) * 11, a); } g.settle(c.d.x, c.d.z); } else {
        const [px, pz] = g.pos(g.who), a = Math.atan2(x - px, z - pz), d = Math.hypot(x - px, z - pz), k = Math.min(d, 3);
        g.settle(x, z); g.put(g.who, x - Math.sin(a) * k, z - Math.cos(a) * k, a);
        for (const f of Object.values(g.actors)) if ((f.follow?.of === g.who || (g.tied && f === g.star)) && f.space === g.space.name) { f.x = g.me.x - Math.sin(a) * 1.4; f.z = g.me.z - Math.cos(a) * 1.4; f.y = g.me.y; }
      }
      g.cam.recentre(g.car ? g.car.d.yaw : g.me.yaw);
    }, { hold: 0.5 });
  }
  g.help = () => new Promise((done) => {
    const l = levels();
    if (!l.goal || (!l.soft && !l.at && !l.thing)) { hud.toast('ماكو شي عالگ هسه. تمشّوا براحتكم.', '', 2600); return done(); }
    const him = beside(), can = Boolean(l.at || l.thing) && (l.at ? g.dist(g.who, l.at) > 5 : true), far = l.at && g.dist(g.who, l.at) > 60;
    const s = openSheet(g, `<div class="w-paperwrap"><div class="w-cook w-help"><small>${esc(l.goal.text)}</small><h3>${him ? 'اسأل ريان' : 'مساعدة'}</h3><p class="w-say" role="status">${him ? 'شگد تريدين أحچي؟' : 'السؤال ببلاش، وبلا حساب.'}</p><div class="w-col">
      ${l.soft ? '<button type="button" class="w-b" data-l="1" data-first>تلميح خفيف</button>' : ''}${l.plain ? '<button type="button" class="w-b" data-l="2">گولها صريحة</button>' : ''}${can ? `<button type="button" class="w-b" data-l="3">${him ? (l.thing ? 'نشوفها سوة' : far ? 'نوصل سوة (نختصر الطريق)' : 'نروحلها سوة') : l.thing ? 'وريني وينها' : far ? 'اختصر الطريق' : 'قرّبني منها'}</button>` : ''}
      <button type="button" class="w-b is-main" data-x>أكمّل وحدي</button></div></div></div>`, { cls: 'w-dim', title: 'مساعدة', onClose: () => done() });
    s.el.addEventListener('click', (e) => {
      const n = e.target.closest('[data-l]')?.dataset.l;
      if (e.target.closest('[data-x]')) return s.close();
      if (n === '3') { s.close(); g.safe(together(l)); } else if (n) { s.el.querySelector('.w-say').textContent = n === '1' ? l.soft : l.plain; g.sound.play('click'); }
    });
    g.onHalt(() => s.close());
  });
  // minutes at the same thing: said once that there is help, and never again for it
  let at = null, t = 0; const said = new Set();
  g.each((dt) => {
    const now = hud.goal?.hint && g.running ? hud.goal.text : null;
    if (now !== at) { at = now; t = 0; }
    if (!at || g.busy || g.paused || said.has(at)) return;
    t += dt; if (t < 150) return;
    said.add(at); hud.toast(beside() ? 'ريان يمچ. زر «تلميح» يسأله، بگد ما تحبين.' : 'إذا يفيد: زر «تلميح» يحچي شوية شوية.', 'hint', 6000);
  });
  controls.on('hint', () => { if (!g.busy && !g.paused && !hud.sheets.childElementCount) g.help(); });
}

/**
 * The same three steps on a puzzle's own paper. `steps`: [gentle, plain, () => does one right move]. The button says what the
 * next press will do, so nothing is ever solved by surprise.
 */
export function assist(el, note, steps) {
  let n = 0;
  const NAMES = ['تلميح خفيف', 'گولها صريحة', 'نسويها خطوة خطوة'], row = el.querySelector('[data-assist]');
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'w-b'; b.textContent = NAMES[0]; b.dataset.help = '1';
  b.onclick = () => { if (n < 2) { note.textContent = steps[n]; n++; b.textContent = NAMES[n]; b.dataset.help = n + 1; } else steps[2](); };
  row?.append(b);
  return () => b.remove();
}
