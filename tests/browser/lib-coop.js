/** Two people at a mission for two: every step is taken with the buttons a person has, on the device whose turn it is. */
import { bestOf } from '../../src/game/winter/coop/logic.js';
import { eventually } from './lib-pair.js';

export const coop = (X, R, A) => {
  const both = (f) => Promise.all([R, A].map(f)), of = (who) => (who === 'ryan' ? R : A);
  const state = (d = R) => d.ev(() => { const S = window.__w.game.duo.coop.sync; return S ? JSON.parse(JSON.stringify(S.s)) : null; });
  const book = (d) => d.ev(() => JSON.parse(JSON.stringify(window.__w.game.w.coop ?? null)));
  const C = {
    both, state, book,
    /** Asked on one telephone, agreed to on the other. */
    async ask(id, from = R, to = A) {
      await from.until(() => window.__w.game.duo.coop.may() && !window.__w.game.busy); await from.ev(() => { const D = window.__w.game.duo, was = D.act; window.asks = []; D.act = async (m) => { const t = performance.now(), r = await was(m); window.asks.push([m.do, r.ok, r.why ?? '', Math.round(performance.now() - t)]); return r; }; window.unask = () => { D.act = was; }; D.open('coop'); });
      try { await from.p.click(`[data-story="${id}"]`); await to.until(() => window.__w.game.duo.link.doc.plan); } catch (e) { /* what became of it, for whoever reads this */ e.message += `\nasked and answered: ${await from.ev(() => JSON.stringify([window.asks, window.__w.game.duo.link.doc.plan, window.__w.game.duo.link.doc.scene, window.__w.game.hud.sheets.innerText.slice(0, 160)])).catch(String)}`; throw e; } finally { await from.ev(() => window.unask?.()).catch(() => {}); }
      await to.ev(() => window.__w.game.duo.open()); await to.p.click('[data-a="yes"]');
      for (const d of [from, to]) await eventually(async () => { if (await d.ev((i) => window.__w.game.duo.coop.on === i || !window.__w.game.hud.sheets.childElementCount, id)) return true; await d.p.keyboard.press('Escape'); return false; });
      await both((d) => d.until((i) => window.__w.game.duo.coop.on === i && document.querySelector('.w-co [data-ui="ready"]'), id, 45000));
    },
    async ready() { await both((d) => d.p.click('.w-co [data-ui="ready"]:not([disabled])')); await both((d) => d.until(() => window.__w.game.duo.coop.sync.s.on)); },
    /** One right step, by its button; in the snow, by walking there and the key under the hand. */
    async step() {
      const s = await state(), [by, a, at] = bestOf(s), d = of(by); if (at) await d.until((t) => window.__w.game.duo.link.now() >= t, at, 30000);
      if (a.do === 'lamp' || a.do === 'dig') {
        const m = a.do === 'lamp' ? a.m : s.p.lamp; await d.ev((m) => { const g = window.__w.game, p = g.duo.coop.stage.act.spots[m]; g.put(g.who, p[0], p[1] + 1.4, Math.PI); g.cam.recentre(Math.PI); return new Promise((ok) => { let k = 0; const off = g.each(() => { if (++k > 2) { off(); ok(); } }); }); /* nobody walks there in no time: until a few pictures later the word on the button is still that of the mound before */ }, m);
        await d.until((t) => { const e = document.querySelector('.w-prompt'); return e && !e.hidden && e.offsetParent && e.textContent.includes(t); }, /* a word that is hidden is still the last one */ a.do === 'lamp' ? 'حطي الفانوس' : 'سنوكي يحفر'); await d.p.keyboard.press('e');
      } else await d.ev((want) => {
        const same = (b) => { const x = JSON.parse(b.dataset.act), k = Object.keys(want); return k.length === Object.keys(x).length && k.every((i) => x[i] === want[i]); }, find = () => [...document.querySelectorAll('.w-co [data-act]')].find(same);
        if (want.do === 'fit') for (const k of ['s', 'c']) if (want[k] !== undefined) document.querySelector(`.w-co [data-ui="${k}:${want[k]}"]`).click();
        const b = find(); if (!b || b.disabled) throw new Error(`no button for ${JSON.stringify(want)}: ${document.querySelector('.w-co-body')?.innerHTML.slice(0, 900)}`); b.click();
      }, a);
      await eventually(async () => { const [x, y] = await both((q) => state(q)); return !x || !y || (JSON.stringify(x) !== JSON.stringify(s) && JSON.stringify([x.p, x.part, x.done, x.slips]) === JSON.stringify([y.p, y.part, y.done, y.slips])); }, 9000);
    },
    async until(f, most = 160) { for (let i = 0; i < most; i++) { const s = await state(); if (!s || s.done || (f && f(s))) return s; await C.step(); } throw new Error('it goes on and on'); },
    /** Out of it, with nothing left behind on either device. */
    async clean() { await both((d) => d.ev(() => window.__w.game.duo.coop.stop())); await both((d) => d.until(() => { const g = window.__w.game; return !g.duo.coop.on && !g.duo.link.doc.scene && !g.busy && g.freeOn && !document.querySelector('.w-co') && !g.hud.el.classList.contains('is-coop') && !g.cam.directed; }, null, 15000)); },
  };
  return C;
};
