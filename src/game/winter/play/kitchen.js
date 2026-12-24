/** The winter kitchen: five things, made with the hands — choose, measure, stir in time, and take it off before it is too late. */
import { h, esc } from '../../ui/dom.js';
import { openSheet } from '../ui/papers.js';
import { num } from '../ui/hud.js';

export const RECIPES = [
  { id: 'coffee', name: 'قهوة', line: 'القهوة ما تنترك وحدها. دقيقة وتزعل.', steps: [{ k: 'pick', t: 'شنو نحط بالدلّة؟', want: ['ماي', 'قهوة مطحونة', 'هيل'], other: ['طحين', 'ملح', 'خل'] }, { k: 'fill', t: 'ماي لحد الخط', at: 0.62 }, { k: 'heat', t: 'تفور؟ شيلها قبل لا تطفح', at: 0.86 }, { k: 'fill', t: 'صب الفنجان', at: 0.8 }] },
  { id: 'cocoa', name: 'شوكولاتة حارة', line: 'للأيام اللي بيها ثلج، وللأيام اللي ما بيها.', steps: [{ k: 'pick', t: 'شنو يدخل بيها؟', want: ['حليب', 'كاكاو', 'شكر'], other: ['زيتون', 'كمون', 'خل'] }, { k: 'stir', t: 'حرّك ويا الإيقاع', n: 6 }, { k: 'heat', t: 'حارة، بس لا تغلي', at: 0.7 }] },
  { id: 'kleicha', name: 'كليچة', line: 'البيت كله صار ريحته عيد.', steps: [{ k: 'pick', t: 'العجينة والحشوة', want: ['طحين', 'دهن', 'تمر', 'هيل'], other: ['عدس', 'خل', 'قهوة مطحونة'] }, { k: 'stir', t: 'اعجن على كيفك', n: 8 }, { k: 'fill', t: 'افرد التمر لحد الحافة', at: 0.74 }, { k: 'heat', t: 'طلّعها ذهبية', at: 0.8 }] },
  { id: 'soup', name: 'شوربة عدس', line: 'أول ملعقة سكوت، والثانية: «بعد».', steps: [{ k: 'pick', t: 'شنو نحط بالجدر؟', want: ['عدس', 'بصل', 'كمون', 'ماي'], other: ['كاكاو', 'تمر', 'شكر'] }, { k: 'heat', t: 'نار هادية', at: 0.6 }, { k: 'stir', t: 'لا تخليها تلزگ', n: 6 }] },
  { id: 'tea', name: 'چاي بالهيل', line: 'استكان واحد يصير ثلاثة. دائماً.', steps: [{ k: 'pick', t: 'للقوري', want: ['چاي', 'ماي', 'هيل'], other: ['عدس', 'دهن', 'بصل'] }, { k: 'heat', t: 'خلّيه يتخدّر', at: 0.78 }, { k: 'fill', t: 'صب الاستكان', at: 0.84 }] },
];
/** Points 0…1 for stopping at `v` when the mark is at `at`. Pure. */
export const near = (v, at, ease = 1) => Math.max(0, 1 - Math.max(0, Math.abs(v - at) - 0.035 * ease) / (0.24 * ease));
export const stars = (p) => (p >= 0.85 ? 3 : p >= 0.6 ? 2 : 1);

export async function cook(g) {
  const ease = { easy: 1.7, normal: 1, hard: 0.6 }[g.settings.get().assist];
  const picked = await new Promise((ok) => { const s = openSheet(g, `<div class="w-page"><div class="w-head"><h2>شنو نسوي؟</h2><button type="button" class="w-b" data-x>رجوع</button></div><div class="w-grid">${RECIPES.map((r) => `<button type="button" class="w-it" data-r="${r.id}"><h3>${r.name}</h3><p>${r.line}</p>${g.w.meals[r.id] ? `<small>${'★'.repeat(g.w.meals[r.id])}${'☆'.repeat(3 - g.w.meals[r.id])}</small>` : ''}</button>`).join('')}</div></div>`, { cls: 'w-dim', title: 'المطبخ', onClose: ok }); s.el.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) s.close(b.dataset.r); if (e.target.closest('[data-x]')) s.close(); }); g.onHalt(() => s.close()); });
  const R = RECIPES.find((r) => r.id === picked);
  if (!R) return null;
  const sc = await new Promise((ok) => {
    let i = 0, sum = 0, raf = 0;
    const el = h(`<div class="w-paperwrap"><div class="w-cook"><small></small><h3></h3><div class="w-stage"></div><p class="w-say" role="status"></p></div></div>`);
    const s = openSheet(g, el, { cls: 'w-dim', title: R.name, onClose: (v) => { cancelAnimationFrame(raf); ok(v); } });
    g.onHalt(() => s.close());
    const box = el.querySelector('.w-stage'), say = el.querySelector('.w-say');
    const done = (p, text) => { sum += p; cancelAnimationFrame(raf); say.textContent = text; g.sound.play(p > 0.6 ? 'pick' : 'wrong'); const b = h(`<button type="button" class="w-b is-main">${i + 1 < R.steps.length ? 'كمّل' : 'جاهز'}</button>`); box.append(b); b.focus(); b.onclick = () => { i++; if (i < R.steps.length) step(); else s.close(sum / R.steps.length); }; };
    function step() {
      const S = R.steps[i];
      el.querySelector('small').textContent = `${R.name} · ${num(i + 1)} من ${num(R.steps.length)}`; el.querySelector('h3').textContent = S.t; say.textContent = '';
      if (S.k === 'pick') {
        const all = [...S.want, ...S.other].map((t) => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), got = new Set();
        let bad = 0;
        box.innerHTML = `<div class="w-row w-ing">${all.map((t) => `<button type="button" class="w-b" data-i="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
        box.querySelector('button').focus();
        box.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; b.disabled = true; if (S.want.includes(b.dataset.i)) { got.add(b.dataset.i); b.classList.add('is-in'); g.sound.play('click'); if (got.size === S.want.length) { box.onclick = null; box.querySelectorAll('[data-i]').forEach((x) => (x.disabled = true)); done(Math.max(0, 1 - bad * 0.25), bad ? 'مشت، بعد شوية تجارب.' : 'مضبوط من أول مرة.'); } } else { bad++; b.classList.add('is-bad'); g.sound.play('wrong'); say.textContent = `${b.dataset.i}؟ لا. مو بهاي.`; } };
      } else if (S.k === 'fill' || S.k === 'heat') {
        box.innerHTML = `<div class="w-glass ${S.k}"><i></i><u style="bottom:${S.at * 100}%"></u></div><button type="button" class="w-b is-main">${S.k === 'fill' ? 'وگّف الصب' : 'شيلها هسه'}</button>`;
        const fill = box.querySelector('i'), b = box.querySelector('button');
        b.focus();
        let v = 0, last = 0;
        if (S.k === 'fill') g.sound.play('pour');
        const run = (t) => { const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; v += dt * (S.k === 'fill' ? 0.36 : 0.1 + v * 0.42); fill.style.height = `${Math.min(100, v * 100)}%`; if (v >= 1.04) { b.remove(); return done(0.15, S.k === 'fill' ? 'طفح! بس ننشفها.' : 'فارت. الريحة حلوة بعدها.'); } raf = requestAnimationFrame(run); };
        raf = requestAnimationFrame(run);
        b.onclick = () => { const p = near(v, S.at, ease); b.remove(); done(p, p > 0.9 ? 'مضبوط على الشعرة.' : p > 0.55 ? 'زين.' : v < S.at ? 'بدري شوية.' : 'تأخرت شوية.'); };
      } else {
        box.innerHTML = '<div class="w-ring"><i></i></div><button type="button" class="w-b is-main">حرّك</button>';
        const r = box.querySelector('i'), b = box.querySelector('button');
        b.focus();
        let hits = 0, score = 0, t0 = 0;
        const P = 1.15;
        const run = (t) => { t0 ||= t; const k = (((t - t0) / 1000) % P) / P; r.style.scale = String(1.9 - 0.9 * k); r.style.opacity = String(0.25 + k * 0.75); raf = requestAnimationFrame(run); };
        raf = requestAnimationFrame(run);
        b.onclick = () => { const k = (((performance.now() - t0) / 1000) % P) / P, off = Math.min(k, 1 - k); const p = near(off, 0, ease * 1.1); score += p; hits++; g.sound.play(p > 0.5 ? 'stir' : 'click'); say.textContent = `${num(hits)} من ${num(S.n)}${p > 0.7 ? ' · حلو' : ''}`; if (hits >= S.n) { b.remove(); done(score / S.n, score / S.n > 0.7 ? 'إيدك تعرف الشغل.' : 'تكتّلت شوية. عادي.'); } };
      }
    }
    step();
  });
  if (typeof sc !== 'number') return null;
  const n = stars(sc);
  g.w.meals[R.id] = Math.max(g.w.meals[R.id] || 0, n);
  g.sound.play('done');
  return { recipe: R, stars: n };
}
