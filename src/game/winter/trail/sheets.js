/** The trail's own puzzles on paper. Each waits for its answer, offers help in three steps, may be put off, and ends with the story if that is stopped. */
import { h, esc } from '../../ui/dom.js';
import { openSheet } from '../ui/papers.js';
import { assist } from '../play/help.js';
import { Stopped } from '../play/waits.js';
import { MARKS, markSvg } from './signs.js';

const ar = (n) => n.toLocaleString('ar-IQ');
/** Resolves true when it was solved, false when it was put off; a story stopped meanwhile ends there. */
function sheet(g, { kicker = '', title, body, note, later = 'أرجعلها بعدين', wire, help, wide = false }) {
  return new Promise((ok, no) => {
    const el = h(`<div class="w-paperwrap"><div class="w-cook w-trailbox${wide ? ' is-wide' : ''}">${kicker ? `<small>${esc(kicker)}</small>` : ''}<h3>${esc(title)}</h3>${body}<p class="w-say" role="status">${esc(note)}</p><div class="w-row" data-assist>${later ? `<button type="button" class="w-b" data-later>${esc(later)}</button>` : ''}</div></div></div>`);
    let off = null, shut = false, won = null;
    const s = openSheet(g, el, { cls: 'w-dim', title, onClose: (v) => { shut = true; off?.(); ok(won ?? (v === undefined ? false : v)); } });
    off = g.onHalt(() => { no(new Stopped()); s.close(false); });
    if (!later) s.el.dataset.stay = '';
    const say = (t) => { el.querySelector('.w-say').textContent = t; };
    /** Solved: the answer stays in the picture for a moment. */
    const done = (v = true, t = '') => { won = v; if (t) say(t); g.sound.play('clue'); el.querySelectorAll('button').forEach((b) => { b.disabled = true; }); setTimeout(() => { if (!shut) s.close(v); }, 900); };
    el.addEventListener('click', (e) => { if (e.target.closest('[data-later]')) s.close(false); });
    const api = { el, say, done, get shut() { return shut; } }, solve = wire(api);
    if (help) assist(el, el.querySelector('.w-say'), [help[0], help[1], () => { if (!shut) solve(); }]);
  });
}

/** Rings of marks to be turned until each shows the right one. `held`: rings already set by somebody else. */
export const rings = (g, { title, kicker, ask, answer, names, held = [], help, wrong }) => {
  const at = answer.map((a, i) => (held.includes(i) ? a : (a + 3 + i) % 8));
  return sheet(g, {
    title, kicker, note: ask, help,
    body: `<div class="w-row w-lock w-rings">${answer.map((_, i) => `<div><button type="button" class="w-b" data-d="${i}" data-k="1" aria-label="${esc(names[i])}: العلامة الجاية" ${held.includes(i) ? 'disabled' : ''}>▲</button><b role="img"></b><button type="button" class="w-b" data-d="${i}" data-k="7" aria-label="${esc(names[i])}: العلامة اللي قبلها" ${held.includes(i) ? 'disabled' : ''}>▼</button><small>${esc(names[i])}</small></div>`).join('')}</div><div class="w-row"><button type="button" class="w-b is-main" data-o data-first>${g.her(['جرّب القفل', 'جرّبي القفل'])}</button></div>`,
    wire: ({ el, say, done }) => {
      const draw = () => el.querySelectorAll('.w-lock b').forEach((b, i) => { b.innerHTML = markSvg(at[i]); b.setAttribute('aria-label', MARKS[at[i]].name); });
      const test = () => { const n = at.filter((v, i) => v === answer[i]).length; if (n === answer.length) return done(true, 'تك.'); g.sound.play('wrong'); say(`${wrong ?? 'ما انفتح.'} ${n ? `${ar(n)} من ${ar(answer.length)} بمكانها.` : 'ولا وحدة بمكانها.'}`); return undefined; };
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { at[Number(b.dataset.d)] = (at[Number(b.dataset.d)] + Number(b.dataset.k)) % 8; g.sound.play('tick'); draw(); } if (e.target.closest('[data-o]')) test(); });
      draw(); return () => { at.splice(0, at.length, ...answer); draw(); test(); };
    },
  });
};

/** A tune is heard and played back, one note longer each time. It is also seen: every bar lights as it sounds. */
export const PITCH = [523, 587, 659, 784, 880];
export const tune = (g, { title, kicker, ask, seq, from = 3, names, help, freq = PITCH }) => sheet(g, {
  title, kicker, note: ask, help,
  body: `<div class="w-row w-tune">${names.map((n, i) => `<button type="button" class="w-b" data-n="${i}" style="--k:${i}">${esc(n)}</button>`).join('')}</div><div class="w-row"><button type="button" class="w-b is-main" data-hear data-first>${g.her(['اسمع', 'اسمعي'])}</button></div>`,
  wire: (S) => {
    const { el, say, done } = S; let len = from, i = 0, busy = false;
    const bar = (n) => { const b = el.querySelector(`[data-n="${n}"]`); b.classList.add('is-hit'); g.sound.play('ring', { f: freq[n] }); setTimeout(() => b.classList.remove('is-hit'), 330); };
    const hear = async () => { if (busy) return; busy = true; i = 0; for (const n of seq.slice(0, len)) { if (S.shut) return; bar(n); await new Promise((r) => setTimeout(r, 520)); } busy = false; if (!S.shut) say(g.her(['هسه إنت.', 'هسه إنتِ.'])); };
    const press = (n) => {
      if (busy) return; bar(n);
      if (n !== seq[i]) { g.sound.play('wrong'); i = 0; say(g.her(['مو هاي. اسمعها مرة ثانية.', 'مو هاي. اسمعيها مرة ثانية.'])); return; }
      if (++i < len) return;
      if (len >= seq.length) return done(true, 'هذا هو اللحن.');
      len++; i = 0; say('زين. وهسه أطول بنغمة.'); setTimeout(() => { if (!S.shut) hear(); }, 700);
    };
    el.addEventListener('click', (e) => { if (e.target.closest('[data-hear]')) hear(); const b = e.target.closest('[data-n]'); if (b) press(Number(b.dataset.n)); });
    return async () => { if (busy) return; busy = true; for (const n of seq) { if (S.shut) return; bar(n); await new Promise((r) => setTimeout(r, 380)); } done(true, 'هذا هو اللحن.'); };
  },
});

/** Things put in their order by hearing them against one another (the shortest pipe sings the highest). */
export const sortByEar = (g, { title, kicker, ask, start, right, freq, help }) => {
  const now = [...start];
  return sheet(g, {
    title, kicker, note: ask, help,
    body: `<div class="w-row w-pipes">${now.map((_, i) => `<div><button type="button" class="w-b" data-h="${i}" aria-label="دگ الماسورة ${ar(i + 1)}"><i></i></button>${i < now.length - 1 ? `<button type="button" class="w-b w-swap" data-s="${i}" aria-label="بدّل ${ar(i + 1)} ويا ${ar(i + 2)}">⇄</button>` : ''}</div>`).join('')}</div><div class="w-row"><button type="button" class="w-b is-main" data-o data-first>${g.her(['خلّي الهوا يدگهن', 'خلّي الهوا يدگهن'])}</button></div>`,
    wire: ({ el, say, done }) => {
      const draw = () => el.querySelectorAll('[data-h] i').forEach((x, i) => { x.dataset.p = now[i]; });
      const test = () => { now.forEach((p, i) => setTimeout(() => g.sound.play('ring', { f: freq[p] }), i * 260)); if (now.every((p, i) => p === right[i])) return done(true, 'ينزلن درجة درجة. هيچ چانن.'); say('بعده أكو وحدة تطفر عن مكانها.'); return undefined; };
      el.addEventListener('click', (e) => { const a = e.target.closest('[data-h]'), s = e.target.closest('[data-s]'); if (a) { g.sound.play('ring', { f: freq[now[Number(a.dataset.h)]] }); a.classList.add('is-hit'); setTimeout(() => a.classList.remove('is-hit'), 300); } if (s) { const i = Number(s.dataset.s); [now[i], now[i + 1]] = [now[i + 1], now[i]]; g.sound.play('tick'); draw(); } if (e.target.closest('[data-o]')) test(); });
      draw(); return () => { now.splice(0, now.length, ...right); draw(); test(); };
    },
  });
};

/** Marks to letters: what is known stands on top, a word in marks waits below. */
export const cipher = (g, { title, kicker, ask, known, word, letters, help, solved }) => {
  const mine = word.map(() => null); let at = 0;
  return sheet(g, {
    title, kicker, note: ask, help, wide: true,
    body: `<div class="w-known">${known.map((k) => `<div><span>${k.marks.map((m) => `<i role="img" aria-label="${MARKS[m].name}">${markSvg(m)}</i>`).join('')}</span><b>${esc(k.word)}</b><small>${esc(k.at)}</small></div>`).join('')}</div><div class="w-row w-word">${word.map((m, i) => `<button type="button" class="w-b" data-w="${i}" aria-label="${MARKS[m].name}">${markSvg(m)}<b></b></button>`).join('')}</div><div class="w-row w-letters">${letters.map((l) => `<button type="button" class="w-b" data-l="${l}">${l}</button>`).join('')}</div>`,
    wire: ({ el, say, done }) => {
      const right = [...solved];
      const draw = () => el.querySelectorAll('[data-w]').forEach((b, i) => { b.querySelector('b').textContent = mine[i] ?? '؟'; b.classList.toggle('is-on', i === at); });
      const put = (l) => { mine[at] = l; g.sound.play('tick'); const e = mine.indexOf(null); if (e >= 0) at = e; draw(); if (e < 0) { if (mine.every((x, i) => x === right[i])) return done(true, `«${solved.join('')}»`); g.sound.play('wrong'); say('كلمة ما إلها معنى. أكو حرف مو بمكانه.'); } return undefined; };
      el.addEventListener('click', (e) => { const w = e.target.closest('[data-w]'), l = e.target.closest('[data-l]'); if (w) { at = Number(w.dataset.w); draw(); } if (l) put(l.dataset.l); });
      draw(); return () => { for (let i = 0; i < right.length; i++) { at = i; mine[i] = right[i]; } mine[right.length - 1] = null; at = right.length - 1; put(right.at(-1)); };
    },
  });
};

/** One answer out of a few, worked out from what is written above it. */
export const reckon = (g, { title, kicker, rows, ask, answers, right, wrong, help, done: say1 }) => sheet(g, {
  title, kicker, note: ask, help,
  body: `<div class="w-tally">${rows.map(([a, b]) => `<p class="w-prow"><span>${esc(a)}</span><b>${esc(b)}</b></p>`).join('')}</div><div class="w-row">${answers.map((a, i) => `<button type="button" class="w-b" data-a="${i}">${esc(a)}</button>`).join('')}</div>`,
  wire: ({ el, say, done }) => { const go = (i) => { if (i === right) return done(true, say1); g.sound.play('wrong'); say(wrong[i] ?? wrong.any); return undefined; }; el.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) go(Number(b.dataset.a)); }); return () => go(right); },
});

/** Something held in the hand and turned over. Resolves when every side was looked at. */
export const inspect = (g, { title, kicker, sides, ok }) => sheet(g, {
  title, kicker, note: sides[0].t, later: '',
  body: `<div class="w-turn" aria-hidden="true">${sides[0].pic}</div><div class="w-row"><button type="button" class="w-b is-main" data-turn data-first>${g.her(['اقلبه', 'اقلبيه'])}</button></div>`,
  wire: ({ el, say, done }) => { let i = 0; el.addEventListener('click', (e) => { if (!e.target.closest('[data-turn]')) return; i++; if (i >= sides.length) return void done(true); g.sound.play('tick'); el.querySelector('.w-turn').innerHTML = sides[i].pic; say(sides[i].t); if (i === sides.length - 1) el.querySelector('[data-turn]').textContent = ok; }); return () => done(true); },
});

/** The four marks the other one read out. Resolves the marks, or false. */
export const askSign = (g, { title, note }) => {
  const put = [];
  return sheet(g, {
    title, kicker: 'إشارة من الجهاز الثاني', note, later: 'رجوع',
    body: `<div class="w-row w-word">${[0, 1, 2, 3].map(() => '<span class="w-slot"></span>').join('')}</div><div class="w-row w-marks">${MARKS.map((m, i) => `<button type="button" class="w-b" data-m="${i}" aria-label="${m.name}">${markSvg(i)}</button>`).join('')}</div><div class="w-row"><button type="button" class="w-b" data-back>${g.her(['امسح', 'امسحي'])}</button></div>`,
    wire: ({ el, done }) => { const draw = () => el.querySelectorAll('.w-slot').forEach((s, i) => { s.innerHTML = put[i] === undefined ? '' : markSvg(put[i]); }); el.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b && put.length < 4) { put.push(Number(b.dataset.m)); g.sound.play('tick'); draw(); if (put.length === 4) done([...put]); } if (e.target.closest('[data-back]')) { put.pop(); draw(); } }); return () => {}; },
  });
};
/** Half of Yonan's disc: `side` 1 or −1, the marks along its edge, and how many notches stand under each. */
export const halfDisc = (side, marks, notches = []) => `<svg viewBox="0 0 200 200" class="w-disc"><path d="M100 14A86 86 0 0 ${side > 0 ? 1 : 0} 100 186L${100 + side * 8} 150 ${100 - side * 5} 118 ${100 + side * 7} 84 ${100 - side * 4} 48Z" fill="#a8843f" stroke="#5d4722" stroke-width="4"/>${marks.map((m, i) => { const a = -Math.PI / 2 + side * ((i + 0.6) / marks.length) * Math.PI * 0.94, x = 100 + Math.cos(a) * 58, y = 100 + Math.sin(a) * 58, n = notches[i] ?? 0; return `<g transform="translate(${x - 15} ${y - 15}) scale(1.25)" stroke="#2e2210" fill="none" stroke-width="2"><path d="${MARKS[m].d}"/></g>${Array.from({ length: n }, (_, k) => `<circle cx="${100 + Math.cos(a + (k - (n - 1) / 2) * 0.1) * 79}" cy="${100 + Math.sin(a + (k - (n - 1) / 2) * 0.1) * 79}" r="2.6" fill="#2e2210"/>`).join('')}`; }).join('')}</svg>`;
/** The whole disc on the dial: the eight marks are pressed in the order the clock reads them. */
export const dial = (g, { title, kicker, ask, order, help, pic, done: end }) => sheet(g, {
  title, kicker, note: ask, help, body: `${pic}<div class="w-row w-marks">${MARKS.map((m, i) => `<button type="button" class="w-b" data-m="${i}" aria-label="${m.name}">${markSvg(i)}</button>`).join('')}</div>`,
  wire: ({ el, say, done }) => {
    let n = 0; const draw = () => el.querySelectorAll('[data-m]').forEach((b) => { const k = order.indexOf(Number(b.dataset.m)); b.classList.toggle('is-hit', k < n); b.disabled = k < n; });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; if (Number(b.dataset.m) === order[n]) { n++; g.sound.play('glow', { n }); draw(); say(`${ar(n)} من ${ar(order.length)}`); if (n === order.length) done(true, end); } else { n = 0; g.sound.play('wrong'); draw(); say('رجع العقرب للبداية.'); } });
    return () => { n = order.length; draw(); done(true, end); };
  },
});
