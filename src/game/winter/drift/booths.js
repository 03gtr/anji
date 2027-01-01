/**
 * Four booths beside the track, each for one player and each to be played again: something buried that Snooki smells, places
 * to be photographed from a riddle, the heater of Barghi, and a dance. None is asked for by a story.
 */
import { esc } from '../../ui/dom.js';
import { openSheet } from '../ui/papers.js';
import { num } from '../ui/hud.js';
import { framed } from '../play/photo.js';
import { pushOut } from '../engine/collide.js';
import { SITES } from '../world/places.js';
import { slope } from '../world/terrain.js';
import { result } from './keep.js';
import { buried, dance, danceScore, heater, reached, sights, STEPS, stepWorth, turned, warm, warmth } from './play.js';
import { GATE_SIDE, on, PAD, near } from './track.js';

const LIST = {
  hunt: { title: 'أنف سنوكي', text: 'ثلاث علب مطمورة. سنوكي يشمّ، وإنت تمشي. كل ما تقرب ينبح أسرع.', her: 'ثلاث علب مطمورة. سنوكي يشمّ، وإنتِ تمشين. كل ما تقربين ينبح أسرع.', best: (v) => `أسرع مرة: ${num(v)} ث` },
  photo: { title: 'لغز وصورة', text: 'ثلاث ألغاز عن أماكن بالقرية. جاوب بالكاميرا.', her: 'ثلاث ألغاز عن أماكن بالقرية. جاوبي بالكاميرا.', best: (v) => `أحسن نتيجة: ${num(v)} من ٣٠` },
  repair: { title: 'سخّان عمو برغي', text: 'دوّر الأنابيب لحد ما يوصل المي الحار للجهة الثانية.', her: 'دوّري الأنابيب لحد ما يوصل المي الحار للجهة الثانية.', best: (v) => `أقل حركات: ${num(v)}` },
  dabke: { title: 'خطوة ونص', text: 'دبكة بثلاث سرعات. اتبع الخطوات، والضو هو الإيقاع.', her: 'دبكة بثلاث سرعات. اتبعي الخطوات، والضو هو الإيقاع.', best: (v) => `أحسن رقصة: ${num(v)}٪` },
};
const TILE = (t) => `<svg viewBox="0 0 40 40" aria-hidden="true">${[[20, 0], [40, 20], [20, 40], [0, 20]].map(([x, y], i) => (t & (1 << i) ? `<path d="M20 20L${x} ${y}"/>` : '')).join('')}<circle cx="20" cy="20" r="6"/></svg>`;

export function addBooths(g, { up, her, news, book }) {
  const { hud, sound } = g; let run = null; const seed = () => Math.floor(Math.random() * 2e9);
  const goal = (...a) => { if (run) run.goal = a; g.goal(...a); }, free = g.freeGoal; g.freeGoal = () => (run?.goal && !g.way ? g.goal(...run.goal) : free?.());
  const stop = () => { const r = run; if (!r) return; run = null; r.offs.forEach((f) => f()); hud.meter(null); if (!g.dead && g.freeOn) g.freeGoal?.(); };
  const begin = (id) => { stop(); run = { id, offs: [], t: 0 }; return run; };
  async function end(id, v, title, text) { const r = result(book(), id, v); g.grow.add(r.first ? 30 : 10); g.save(); sound.play('done'); news(r); await g.card({ kicker: r.best ? 'أحسن نتيجة إلك' : LIST[id].best(book().best[id]), title, text, ms: 3600 }); return r; }

  const play = {
    async hunt() {
      if (!(await up())) return; const R = begin('hunt'), dog = 'snooki', ok = (x, z) => { const q = { x, z }, [sx, , sz] = slope(x, z), e = near(x, z); return !on(x, z) && Math.sign(near(x, z, true).d) === GATE_SIDE /* not inside the ring, where the tyres keep a walker out */ && (!e || Math.abs(e.d) > 11) && Math.abs(sx) + Math.abs(sz) < 0.5 && !pushOut(q, 0.7, g.space.floor(x, z), [...g.space.solids(x, z)]); };
      if (g.me.car) await g.leave(); if (run !== R) return; const spots = buried(seed(), [PAD.x, PAD.z], ok); if (spots.length < 3) return void (stop(), hud.toast('الأرض زحمة هسه. جرّب بعد شوية.', '', 2400));
      if (g.dist(dog, g.who) > 30) g.put(dog, g.me.x + 1.4, g.me.z + 1, 0); let left = spots.slice(), bark = 1, dug = 0; const a = g.actors[dog], mine = a.follow; a.follow = { of: g.who, side: 1, back: 0.4, gap: 1.4 }; a.waits = false; R.offs.push(() => { if (g.dead || !g.freeOn) return; a.follow = mine; g.dogFollow(dog); }); // a story that has begun has him already
      goal(her('العلب المطمورة: اتبع أنف سنوكي', 'العلب المطمورة: اتبعي أنف سنوكي'), null, ['نباح بطيء يعني بعيد، ونباح سريع يعني قريب.', 'امشِ خط مستقيم. إذا صار أبطأ، ارجع ولف ربع لفّة.', 'كلها بين الأشجار حول الساحة، ولا وحدة على الأسفلت.']);
      hud.toast('سنوكي شم شي…', 'good', 2200);
      R.offs.push(g.each((dt) => {
        if (g.paused || g.busy) return; R.t += dt; bark -= dt; const [x, z] = g.pos(g.who); let b = null, d = 1e9; for (const p of left) { const q = Math.hypot(p[0] - x, p[1] - z); if (q < d) (d = q), (b = p); } R.at = b; R.d = d; const w = warmth(d);
        hud.meter({ label: `${num(dug)} من ٣ · ${['بارد', 'دافي', 'حار', 'حار حيل', 'هنا!'][w]}`, value: Math.max(0.04, 1 - d / 40), tone: w > 2 ? 'good' : w ? '' : 'bad' });
        if (bark <= 0) { bark = [4.2, 2.8, 1.7, 0.9, 0.7][w]; if (g.dist(dog, g.who) < 20) { a.h.stance(w === 4 ? 'sniff' : 'stand'); a.think = 1.2; a.h.bark(); sound.play('bark', {}); } }
      }));
      const off = g.thing({ id: 'drift-dig', at: () => (R.d < 1.9 ? R.at : null), r: 2.2, label: 'خلّي سنوكي يحفر', act: () => { const p = R.at; if (!p) return; left = left.filter((q) => q !== p); dug++; a.h.stance('sniff'); a.think = 1.5; g.burst(p[0], g.space.floor(...p) + 0.3, p[1], 14, 'snow'); sound.play('pick'); if (dug < 3) return void hud.toast(['علبة بسكويت. فارغة. سنوكي بريء.', 'فردة جورب. لعمو برغي أكيد.'][dug - 1], 'good', 2800); const t = Math.round(R.t); stop(); g.safe(end('hunt', t, `${num(t)} ثانية`, 'والعلبة الثالثة: عظمة قديمة. الحصة لسنوكي كلها.')); } }); R.offs.push(off);
    },
    async photo() {
      const R = begin('photo'), list = sights(seed()); let i = 0, got = 0, hinted = false;
      const ask = () => { hinted = false; goal(`صورة ${num(i + 1)} من ٣: ${list[i].clue}`, null, list[i].help); };
      ask(); hud.toast(hud.el.classList.contains('is-touch') ? 'الكاميرا من تلفون اللعبة. زر التلميح ينقص نقاط الصورة.' : 'P تفتح الكاميرا. زر التلميح ينقص نقاط الصورة.', 'hint', 5200);
      R.offs.push(g.controls.on('hint', () => { hinted = true; }));
      const see = (cam) => { if (run !== R) return; const s = list[i], p = SITES[s.site], c = cam.position; if (g.indoors || Math.hypot(p.x - c.x, p.z - c.z) > s.r || !framed(cam, p.x, g.space.height(p.x, p.z) + s.up, p.z)) return void hud.toast('مو هذا المكان. اقرا اللغز مرة لخ.', '', 2400); got += hinted ? 7 : 10; i++; sound.play('clue'); if (i < 3) { hud.toast(`صح! ${p.name}.`, 'good', 2600); return ask(); } stop(); g.photo(false); g.safe(end('photo', got, `${num(got)} من ٣٠`, 'ثلاث صور، وثلاث أجوبة. القرية فرحت بيك.')); }; const was = g.onSnap; g.onSnap = see; R.offs.push(() => { g.onSnap = was; });
    },
    repair() {
      return new Promise((ok) => {
        const P = heater(seed()), tiles = P.tiles.slice(); let n = 0, over = false;
        const s = openSheet(g, `<div class="w-cook w-trailbox w-heat"><h3>${LIST.repair.title}</h3><p>${esc(her(LIST.repair.text, LIST.repair.her))}</p><div class="w-heatrow"><span>المي</span><div class="w-tiles" dir="ltr">${tiles.map((_, i) => `<button type="button" class="w-tile" data-k="${i}"></button>`).join('')}</div><span>السخّان</span></div><p class="w-say" role="status"></p><div class="w-row"><button type="button" class="w-b" data-h>تلميح</button><button type="button" class="w-b" data-x>بعدين</button></div></div>`, { cls: 'w-dim', title: LIST.repair.title, onClose: () => ok() }), say = s.el.querySelector('.w-say');
        const draw = () => { const wet = reached(tiles); s.el.querySelectorAll('.w-tile').forEach((b, i) => { b.innerHTML = TILE(tiles[i]); b.classList.toggle('is-wet', wet.has(i)); b.setAttribute('aria-label', `أنبوب ${num(i + 1)}${wet.has(i) ? '، بيه مي' : ''}`); }); if (!over) say.textContent = `حركات: ${num(n)}. عمو برغي يگدر بـ${num(P.par)}.`; };
        s.el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) return s.close(); if (over) return undefined; if (e.target.closest('[data-h]')) { const b = s.el.querySelectorAll('.w-tile')[P.path.find((i) => tiles[i] !== P.right[i]) ?? 0]; b.classList.add('is-hint'); setTimeout(() => b.classList.remove('is-hint'), 1600); say.textContent = her('باوع على هذا: مو بالاتجاه الصحيح. دوّره.', 'باوعي على هذا: مو بالاتجاه الصحيح. دوّريه.'); return undefined; }
          const b = e.target.closest('[data-k]'); if (!b) return undefined; const k = Number(b.dataset.k); tiles[k] = turned(tiles[k]); n++; sound.play('tick'); draw(); if (!warm(tiles)) return undefined; over = true; sound.play('pour'); say.textContent = 'وصل! السخّان يغنّي.'; setTimeout(() => { if (s.el.isConnected) s.close(); g.safe(end('repair', n, `${num(n)} حركة`, n <= P.par ? 'عمو برغي يريد يشغّلك.' : `عمو برغي يگدر بـ${num(P.par)}، بس هو نايم هسه.`)); }, 1100); return undefined; });
        draw();
      });
    },
    dabke() {
      return new Promise((ok) => {
        const D = dance(seed()); let r = -1, clock = 0, seen = 0, raf = 0, got = 0, done = new Set(), last = -1, over = false;
        const s = openSheet(g, `<div class="w-cook w-trailbox w-dance"><h3>${LIST.dabke.title}</h3><p class="w-say" role="status">${esc(her('دوس الخطوة من ينور مكانها. ماكو استعجال: الإيقاع واسع.', 'دوسي الخطوة من ينور مكانها. ماكو استعجال: الإيقاع واسع.'))}${hud.el.classList.contains('is-touch') ? '' : ' بالكيبورد: سهم يمين، سهم يسار، والسهم الجوّاني للدبكة.'}</p><div class="w-steps" dir="rtl"></div><div class="w-row w-stepb">${STEPS.map((x, i) => `<button type="button" class="w-b" data-s="${i}">${x}</button>`).join('')}</div><div class="w-row"><button type="button" class="w-b is-main" data-go data-first>يلا</button><button type="button" class="w-b" data-x>خلص</button></div></div>`, { cls: 'w-dim', title: LIST.dabke.title, onClose: () => { cancelAnimationFrame(raf); over = true; ok(); } });
        const q = (x) => s.el.querySelector(x), say = (t) => { q('.w-say').textContent = t; }, line = () => { q('.w-steps').innerHTML = D[r].steps.map((k) => `<i data-k="${k}">${['→', '←', '✦'][k]}</i>`).join(''); };
        // its own clock: a page that is hidden for a while (a call, another tab) goes on where it was
        const now = () => clock + Math.min(0.25, (performance.now() - seen) / 1000);
        const start = () => { r++; done = new Set(); last = -1; line(); clock = -1.6; seen = performance.now(); q('[data-s]').focus({ preventScroll: true }); q('[data-go]').hidden = true; say(`السرعة ${num(r + 1)} من ٣`); raf = requestAnimationFrame(tick); };
        const tick = () => { if (over) return; clock = now(); seen = performance.now(); const { beat, steps } = D[r], t = clock, k = Math.floor(t / beat + 0.5); if (k !== last && t > -beat / 2) { last = k; [...q('.w-steps').children].forEach((e, i) => e.classList.toggle('is-now', i === k)); if (k < steps.length && k >= 0) sound.play(steps[k] === 2 ? 'boom' : 'ring', steps[k] === 2 ? { v: 0.35 } : { f: steps[k] ? 392 : 523 }); }
          if (k > steps.length) { if (r === D.length - 1) { over = true; const v = danceScore(got); s.close(); g.me.h.gesture(g.who === 'anji' ? 'twirl' : 'champ'); return void g.safe(end('dabke', v, `${num(v)}٪`, v > 85 ? 'العم حنّا يريد يعرف منو علّمك.' : v > 50 ? 'الرجل اليسار تحچي لغة ثانية، بس حلوة.' : 'سنوكي دبك أحسن. بس هو عنده أربع رجلين.')); } const b = q('[data-go]'); b.hidden = false; b.textContent = 'السرعة الجاية'; b.focus({ preventScroll: true }); say(`لحد هسه: ${num(got)} نقطة.`); return undefined; } raf = requestAnimationFrame(tick); return undefined; };
        const hit = (n) => { if (r < 0 || over || !q('[data-go]').hidden) return; const { beat, steps } = D[r], t = now(), k = Math.max(0, Math.round(t / beat)); if (k >= steps.length || done.has(k) || t < -0.4) return; const v = stepWorth(t - k * beat, steps[k] === n); done.add(k); got += v; const e = q('.w-steps').children[k]; e.classList.add(v ? 'is-ok' : 'is-no'); if (!v) sound.play('wrong'); };
        s.el.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-s]'); if (b) { e.preventDefault(); hit(Number(b.dataset.s)); } });
        s.el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) return s.close(); if (e.target.closest('[data-go]')) start(); else { const b = e.target.closest('[data-s]'); if (b && e.detail === 0) hit(Number(b.dataset.s)); } return undefined; });
        s.el.addEventListener('keydown', (e) => { const n = { ArrowRight: 0, ArrowLeft: 1, ArrowDown: 2 }[e.key]; if (n !== undefined && !e.repeat) { e.preventDefault(); hit(n); } });
      });
    },
  };
  // walking away from what one looks for, or into something else, puts it away without a word of loss
  g.each(() => { if (!run) return; if (g.inMenu || !g.freeOn || g.duo?.coop?.on) return stop(); if (run.id === 'hunt' && !g.indoors && g.dist(g.who, [PAD.x, PAD.z]) > 130) { stop(); hud.toast('سنوكي رجع للساحة. العلب باقية.', '', 2600); } return undefined; });
  return { items: () => Object.entries(LIST).map(([id, b]) => ({ id, title: b.title, text: her(b.text, b.her), note: book().best[id] !== undefined ? b.best(book().best[id]) : 'جديد' })).map((x) => (run?.id === x.id ? { ...x, note: 'شغّالة هسه. اختيارها يوگفها' } : x)), async play(id) { if (!Object.hasOwn(play, id) || g.busy) return; if (run?.id === id) { stop(); return void hud.toast(`«${LIST[id].title}» وگفت.`, '', 2200); } await play[id](); }, stop, get on() { return run?.id ?? null; }, get run() { return run; }, dispose: stop };
}
