/** Paper on the screen: a ticket, a page of a ledger, a card — and the table where clues are laid side by side. */
import { h, esc } from '../../ui/dom.js';
import { assist } from '../play/help.js';
import { Stopped } from '../play/waits.js';

export function openSheet(g, inner, { cls = '', onClose = null, title = '' } = {}) {
  const was = g.paused;
  g.paused = true; const free = g.hold();
  const last = document.activeElement;
  const el = h(`<div class="w-sheet ${cls}" role="dialog" aria-modal="true" ${title ? `aria-label="${esc(title)}"` : ''} data-keys></div>`);
  if (typeof inner === 'string') el.innerHTML = inner; else el.append(inner);
  g.hud.sheets.append(el);
  let shut = false;
  const close = (v) => { if (shut) return; shut = true; el.removeEventListener('keydown', key); globalThis.removeEventListener('keydown', lost, true); el.remove(); free(); g.paused = was; last?.focus?.({ preventScroll: true }); onClose?.(v); };
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (el.dataset.stay === undefined) close(); }
    if (e.key === 'Tab') { const f = [...el.querySelectorAll('button:not([disabled]),input,select,textarea,summary,[tabindex="0"]')].filter((x) => x.offsetParent !== null && x.tabIndex >= 0); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) (e.preventDefault(), f.at(-1).focus()); else if (!e.shiftKey && i < 0) (e.preventDefault(), f[0].focus()); else if (!e.shiftKey && i === f.length - 1) (e.preventDefault(), f[0].focus()); }
  };
  el.addEventListener('keydown', key);
  // a page that redraws itself can drop the focus outside: the keys still belong to the sheet on top
  const lost = (e) => { if (!el.isConnected) return globalThis.removeEventListener('keydown', lost, true); /* the whole winter was closed under it */ if (!el.contains(e.target) && g.hud.sheets.lastElementChild === el && (e.key === 'Escape' || e.key === 'Tab')) key(e); };
  globalThis.addEventListener('keydown', lost, true);
  if (!title) { const n = el.querySelector('h2, h3')?.textContent; if (n) el.setAttribute('aria-label', n); }
  (el.querySelector('[data-first]') ?? el.querySelector('button'))?.focus({ preventScroll: true });
  return { el, close };
}
/** A paper a story waits for: `ok` gets what it was closed with. A story stopped while it is open ends there, and the paper goes with it. */
const asked = (g, el, ok, no) => { let off = null; const s = openSheet(g, el, { cls: 'w-dim', onClose: (v) => { off?.(); ok(v); } }); off = g.onHalt(() => { no(new Stopped()); s.close(); }); return s; };
const sheetPromise = (g, build) => new Promise((ok, no) => { const { el, close } = asked(g, build(), ok, no); el.dataset.stay = ''; el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v); }); });

/** A document to read: { head, rows: [[a, b] …], foot, note, hand } */
export const paper = (g, { head, rows = [], foot = '', note = '', ok = 'طويت الورقة' }) => sheetPromise(g, () => h(`<div class="w-paperwrap"><article class="w-paper"><h3>${esc(head)}</h3>${rows.map(([a, b]) => `<p class="w-prow"><span>${esc(a)}</span><b>${esc(b ?? '')}</b></p>`).join('')}${foot ? `<p class="w-hand">${esc(foot)}</p>` : ''}</article>${note ? `<p class="w-pnote">${esc(note)}</p>` : ''}<button type="button" class="w-b is-main" data-v="ok" data-first>${esc(ok)}</button></div>`));

/** A page where one line is not like the others. Resolves true when it is found; wrong picks answer with a nudge. */
export function oddLine(g, { head, rows, odd, ask, nudges }) {
  return new Promise((ok, no) => {
    let miss = 0;
    const el = h(`<div class="w-paperwrap"><article class="w-paper"><h3>${esc(head)}</h3>${rows.map((r, i) => `<button type="button" class="w-prow" data-i="${i}">${r.map((c) => `<span class="${c.hand ? `w-hand h-${c.hand}` : ''}">${esc(c.t ?? c)}</span>`).join('')}</button>`).join('')}</article><p class="w-pnote" role="status">${esc(ask)}</p><div class="w-row" data-assist><button type="button" class="w-b" data-later>أرجعلها بعدين</button></div></div>`);
    const s = asked(g, el, (v) => ok(Boolean(v)), no);
    assist(el, el.querySelector('.w-pnote'), [nudges[0], nudges.at(-1), () => el.querySelector(`[data-i="${odd}"]`).click()]);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-later]')) return s.close(false);
      const b = e.target.closest('[data-i]');
      if (!b) return;
      if (Number(b.dataset.i) === odd) { b.classList.add('is-hit'); g.sound.play('clue'); setTimeout(() => s.close(true), 650); } else { g.sound.play('wrong'); b.classList.add('is-miss'); setTimeout(() => b.classList.remove('is-miss'), 500); el.querySelector('.w-pnote').textContent = nudges[Math.min(miss++, nudges.length - 1)]; }
    });
  });
}

/**
 * What was said, against what was found: pick a saying, then the finding it cannot stand beside.
 * { says: [{ id, t, by }], finds: [{ id, t }], pairs: { sayId: findId }, why: { sayId: text } } → true when all are laid.
 */
export function against(g, { title, says, finds, pairs, why, hints }) {
  return new Promise((ok, no) => {
    let sel = null, miss = 0;
    const got = new Set();
    const el = h(`<div class="w-page"><div class="w-head"><h2>${esc(title)}</h2><div class="w-row" data-assist><button type="button" class="w-b" data-later>أرجعلها بعدين</button></div></div><p class="w-pnote" role="status">${g.her('اختار كلام انگال، وبعدين الشي اللي ما يگدر يوگف ويّاه.')}</p><div class="w-pair"><div><h3 class="w-h">انگال</h3><div class="w-col" data-side="s">${says.map((s) => `<button type="button" class="w-it" data-s="${s.id}" aria-pressed="false"><small>${esc(s.by)}</small><p>«${esc(s.t)}»</p></button>`).join('')}</div></div><div><h3 class="w-h">انلگى</h3><div class="w-col">${finds.map((f) => `<button type="button" class="w-it" data-f="${f.id}"><p>${esc(f.t)}</p></button>`).join('')}</div></div></div></div>`);
    const s = asked(g, el, (v) => ok(Boolean(v)), no);
    const note = el.querySelector('.w-pnote');
    const left = () => says.find((x) => !got.has(x.id)), spare = assist(el, note, [g.her('خذها كلمة كلمة: كل كلام، شنو الشي اللي لازم يكون موجود لو صدگ؟ وشنو لگينا بداله؟'), hints[says[0].id]?.at(-1) ?? 'ابدي بأوضح كلام.', () => { const x = left(); if (!x) return; el.querySelector(`[data-s="${x.id}"]`).click(); el.querySelector(`[data-f="${pairs[x.id]}"]`).click(); }]);
    void spare;
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-later]')) return s.close(false);
      const a = e.target.closest('[data-s]'), b = e.target.closest('[data-f]');
      if (a && !a.disabled) { sel = a; el.querySelectorAll('[data-s]').forEach((x) => { x.classList.toggle('is-on', x === a); x.setAttribute('aria-pressed', x === a); }); g.sound.play('click'); note.textContent = 'وهسه: شنو من اللي لگيته يكذّبه؟'; }
      if (b && !b.disabled) {
        if (!sel) { note.textContent = g.her('اختار الكلام أول.'); return; }
        const id = sel.dataset.s;
        if (pairs[id] === b.dataset.f) {
          got.add(id); sel.disabled = b.disabled = true; sel.classList.remove('is-on'); sel.classList.add('is-done'); b.classList.add('is-done'); sel = null;
          note.textContent = why[id]; g.sound.play('clue');
          if (got.size === says.length) { const d = h('<button type="button" class="w-b is-main" data-done>فهمت</button>'); d.onclick = () => s.close(true); el.append(d); d.focus(); }
        } else { g.sound.play('wrong'); note.textContent = hints[id]?.[Math.min(miss++, hints[id].length - 1)] ?? 'هذني الاثنين يگدرون يوگفون سوة.'; }
      }
    });
  });
}

/**
 * A story, put back in the order it was told: tap the tellings one after the other. A wrong order says so and keeps the ones
 * that were right from the start. { items: [{ id, by, t }], order: [id…], nudges, done } → true when it is laid.
 */
export function chain(g, { title, ask, items, order, nudges, done }) {
  return new Promise((ok, no) => {
    let laid = [], miss = 0;
    const el = h(`<div class="w-page"><div class="w-head"><h2>${esc(title)}</h2><div class="w-row" data-assist><button type="button" class="w-b" data-later>أرجعلها بعدين</button></div></div><p class="w-pnote" role="status">${esc(ask)}</p><div class="w-col">${items.map((s) => `<button type="button" class="w-it w-step" data-c="${s.id}" aria-pressed="false"><b aria-hidden="true"></b><small>${esc(s.by)}</small><p>${esc(s.t)}</p></button>`).join('')}</div></div>`);
    const s = asked(g, el, (v) => ok(Boolean(v)), no), note = el.querySelector('.w-pnote');
    const done1 = assist(el, note, [nudges[0], nudges.at(-1), () => { const k = laid.findIndex((x, i) => x !== order[i]); if (k >= 0) laid = laid.slice(0, k); el.querySelector(`[data-c="${order[laid.length]}"]`).click(); }]);
    const draw = () => el.querySelectorAll('[data-c]').forEach((b) => { const i = laid.indexOf(b.dataset.c); b.classList.toggle('is-on', i >= 0); b.setAttribute('aria-pressed', i >= 0); b.querySelector('b').textContent = i >= 0 ? (i + 1).toLocaleString('ar-IQ') : ''; });
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-later]')) return s.close(false);
      const b = e.target.closest('[data-c]');
      if (!b || b.disabled) return;
      const id = b.dataset.c, at = laid.indexOf(id);
      if (at >= 0) laid = laid.slice(0, at); else laid.push(id);
      g.sound.play('click'); draw();
      if (laid.length < order.length) return;
      if (laid.every((x, i) => x === order[i])) {
        el.querySelectorAll('[data-c]').forEach((x) => { x.disabled = true; x.classList.add('is-done'); });
        done1(); note.textContent = done; g.sound.play('clue');
        const d = h('<button type="button" class="w-b is-main" data-done>فهمت</button>'); d.onclick = () => s.close(true); el.append(d); d.focus();
      } else { g.sound.play('wrong'); note.textContent = nudges[Math.min(miss++, nudges.length - 1)]; laid = laid.slice(0, laid.findIndex((x, i) => x !== order[i])); draw(); }
    });
  });
}
