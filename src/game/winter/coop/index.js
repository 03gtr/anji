/**
 * The missions for two: asked for and agreed to like a bout (duo/bouts.js), held the same on both devices (sync.js), and
 * played on a panel that stands beside the world, not over it. It says «متصل» only while the other device is really heard.
 * When the line breaks everything waits where it is; what was reached is written down here, on this device, as it is reached.
 */
import './coop.css';
import { esc, h } from '../../ui/dom.js';
import { createFireworks } from '../world/fireworks.js';
import { num } from '../ui/hud.js';
import { speaks } from '../duo/bouts.js';
import { result as record } from '../drift/keep.js';
import { bring } from '../trail/acts.js';
import { BADGES, finished, freshCoop, nextOf } from './keep.js';
import { dueOf, kindOf, NOTES, OTHER, PARTS, total, viewOf } from './logic.js';
import { DRAW } from './panel.js';
import { createCoopPlaces, placeOf } from './places.js';
import { createSync } from './sync.js';
import { ARCS, HINTS, MISSIONS, OOPS, praise, SAYS, saying, WORDS } from './words.js';

/** Which version of the shared garden knows these: an older game on the other device is not asked into something it cannot open. */
const KNOWS = 3, STEP = 0.12, WAITS = [0, 35, 45];
/** Played on foot, or behind the wheel: here the panel is small and the hands stay free. */
const FREE = new Set(['lens', 'laps']);
export const openTo = (c, id) => { const a = ARCS.find((x) => x.missions.includes(id)), i = a ? a.missions.indexOf(id) : 0; return i <= 0 || Boolean(c.done[id] || c.at[id] || c.done[a.missions[i - 1]]); };

export function addCoop(g, D, L) {
  const { hud, sound } = g, role = () => L.role, book = () => (g.w.coop ??= freshCoop());
  const her = (m, f) => (role() === 'anji' ? f : m), is = (id) => Object.hasOwn(MISSIONS, id);
  const P = createCoopPlaces(g, { done: () => book().done });
  let on = null, past = '', shut = 0, alive = null, wait = [null, 0], dirty = false, tick = 0;
  const of = (s) => `${s.n}:${s.at}`, open = () => Boolean(on) && L.state === 'on' && L.doc.scene?.n === on.n;

  D.coop = {
    list: MISSIONS, arcs: ARCS, is, places: P, book, may: () => speaks(L.theirs().build, KNOWS), get on() { return on?.id ?? null; }, get sync() { return on?.S ?? null; }, get stage() { return on?.stage ?? null; },
    stop: () => stop('quit'), leave: () => stop('left'), cancel: () => stop('cancel'), drop, open: (id) => openTo(book(), id), get line() { return on ? lineOf() : ''; }, page, ask, title: (id) => (is(id) ? MISSIONS[id].title : null),
  };
  // its own mark stands while one is open, as with a bout
  const aim = (text, at, hint) => { if (on) on.goal = text ? [text, at, hint] : [null]; g.goal(text, at, hint); }, free = g.freeGoal;
  g.freeGoal = () => (on ? g.goal(...(on.goal ?? [null])) : free?.());
  const join = D.join;
  D.join = () => {
    const s = L.doc.scene; if (!s || !is(s.id)) { if (on && !on.over && !on.S?.s.done /* the end is held already, and is about to be shown: start() */) return stop('over'); return on ? undefined : join?.(); }
    if (on) { if (of(s) !== past) stop('quit'); return; } // already in it; or in the one before, while the next is agreed to: what was reached there is kept
    if (of(s) === past) { if (L.state === 'on' && g.time > shut) { shut = g.time + 1.5; D.act({ do: 'end-scene', n: s.n }); } return; }
    if (D.arriving || g.busy || !D.there() || !g.freeOn || g.drift?.on) return;
    if (L.now() - s.at > 10 * 60000 && alive !== s.n) { if (wait[0] !== s.n) wait = [s.n, g.time + 6]; if (g.time < wait[1]) return; /* an old one: unless the other one is still in it, which is heard within seconds */ past = of(s); return void D.act({ do: 'end-scene', n: s.n }); }
    if (g.me.car && Math.abs(g.me.car.d.v) > 1.2) { if (g.time > shut) { shut = g.time + 6; hud.toast(`${MISSIONS[s.id].title}: ${her('وگّف السيارة حتى تبدي.', 'وگّفي السيارة حتى تبدي.')}`, 'hint', 3200); } return; }
    if (hud.sheets.childElementCount) { D.close?.(); if (hud.sheets.childElementCount) return; }
    past = of(s); g.safe(start(s));
  };

  /** The other one has asked into this very one: then to ask is to agree. */
  const asked = (id) => { const p = L.doc.plan; return Boolean(p) && p.k === 'story' && p.id === id && p.from !== role() && p.until > L.now(); /* one nobody answered in time is no question any more */ };
  /** Asks the other one into a mission. */
  async function ask(id) { if (!D.coop.may()) return hud.toast(`${D.name()} ${D.he('مو هنا هسه، أو نسخته قديمة.', 'مو هنا هسه، أو نسختها قديمة.')}`, 'hint', 3200); if (!D.on) { if (!(await D.enter())) return undefined; } const agree = async () => { const r = await D.act({ do: 'answer', yes: true }); if (!r.ok) hud.toast(D.why(r.why), 'hint', 3200); return undefined; }; if (asked(id)) return agree(); const r = await D.act({ do: 'plan', k: 'story', place: 'garden', id }); if (!r.ok && asked(id)) return agree(); /* both asked for the same at the same moment */ hud.toast(r.ok ? `عزمت ${D.name()} على «${MISSIONS[id].title}».` : D.why(r.why), r.ok ? 'good' : 'hint', 3200); return undefined; }

  async function start(s) {
    const M = MISSIONS[s.id], me = role(), c = book(), car = Boolean(M.car);
    on = { id: s.id, n: s.n, M, car, offs: [], log: [], hint: { key: '', lv: -1, at: 0 }, ui: { s: null, c: null, owed: null }, stage: null, S: null, hold: g.hold(), onAt: null, over: false, small: false, asks: null, heard: g.time };
    const mine = on; aim(M.title, null, M.text);
    on.S = createSync({ id: s.id, role: me, lead: s.lead === me, seed: s.at, saved: c.at[s.id] ?? null, name: Math.random().toString(36).slice(2, 5), send: (l) => { if (on === mine && open()) L.scene(mine.n, l); }, now: () => L.now(), on: { change, say: heard, line: (ok) => { if (on !== mine || !on.el || on.over) return; if (!ok) sound.play('wrong'); draw(); }, no: refused } });
    try {
      if (car) { if (!(await g.drift.seated())) return void (on === mine && stop('car')); } else await g.black(async () => { if (on !== mine) return; D.getUp(); if (g.indoors) g.goOut({}); if (g.me.car) await g.leave(g.who, { quick: true }); on.stage = P.stage(s.id, me); on.stage.show(on.S.s); const [x, z, yaw] = on.stage.stand(kind()); g.put(g.who, x, z, yaw); g.settle(x, z); for (const [i, d] of g.dogsOf(g.who).entries()) { g.put(d, x + (me === 'ryan' ? 1 : -1) * (1.1 + i * 0.7), z + 0.8, yaw); g.dogFollow(d); } g.cam.recentre(yaw); });
      if (on !== mine) return; sound.play('done');
      await g.card({ kicker: `${ARCS.find((a) => a.missions.includes(s.id))?.title ?? g.drift.place().name} · سوة`, title: M.title, text: `${M.text} ${M.why}`, ms: 5200 }); if (on !== mine) return;
      panel(); seat(); if (on.S.s.done) return void g.safe(finale(on.S.s)); if (!car) people(mine);
    } catch (e) { if (on === mine) stop('over'); throw e; } finally { if (on === mine && !on.el) { on.hold?.(); on.hold = null; } }
  }
  /** The two old men, where they belong; the mission does not wait for them. */
  async function people(mine) {
    const l = mine.stage.npc(); try { await bring(g, ...l.map((x) => x[0])); } catch { return; } if (on !== mine) return;
    for (const [who, x, z, yaw] of l) { g.put(who, x, z, yaw); g.actors[who].follow = null; } mine.cast = l.map((x) => x[0]); const first = mine.M.say?.[0]; if (first && !mine.over) await g.tell([{ s: first[0], t: first[1] }]).catch(() => {});
  }
  /** Ends it here, and at the room. What was reached stays written. */
  function stop(why) {
    const o = on; if (!o) return; const late = Boolean(o.S?.s.done && !o.over); if (late) { o.over = true; settle(o, o.S.s); } /* over before its end could be shown here: it is written all the same */ if (open()) { L.scene(o.n, [['bye', why]]); D.act({ do: 'end-scene', n: o.n }); } if (why === 'cancel') { dirty = false; delete book().at[o.id]; } else keep(); on = null; o.S?.close();
    for (const f of o.offs.splice(0)) try { f(); } catch (e) { console.error('[winter] coop', e); }
    if (o.car) g.drift.quit(); o.el?.remove(); hud.el.classList.remove('is-coop', 'is-desk'); o.hold?.(); for (const id of o.cast ?? []) if (g.actors[id]) g.actors[id].space = 'away'; if (!g.dead) { try { o.stage?.remove(); } catch (e) { console.error('[winter] coop', e); } aim(null); if (g.freeOn) { if (g.cam.directed) g.handBack(); g.freeGoal?.(); } }
    if (late && why !== 'quit') hud.toast(`خلصتوا «${o.M.title}» سوة، ومحفوظة ${her('عندك', 'عندچ')}.`, 'good', 5200);
    if (!o.over && why === 'cancel') hud.toast(`«${o.M.title}» انلغت عندك. ${her('تگدر', 'تگدرين')} ${her('ترجع', 'ترجعين')} لها من الدفتر.`, '', 4200);
    else if (!o.over && why !== 'quit' && why !== 'car') hud.toast(o.car ? `«${o.M.title}» وگفت. ماكو خسارة.` : `«${o.M.title}» وگفت هنا، والتقدّم محفوظ. ${her('كمّلها', 'كمّليها')} من «سوة» أي وقت.`, '', 5200);
    g.saveNow?.();
  }
  /** What is half done and not open now is thrown away on this device, and only on this one. */
  function drop(id) { if (on?.id === id) return stop('cancel'); delete book().at[id]; (g.saveNow ?? g.save)(); return undefined; }
  /** The other one went, and says how. What was reached here stays; the message says where to go on, when the other one is back. */
  function gone(o, how) {
    const t = `${D.name()} ${how === 'cancel' ? D.he('ألغى', 'ألغت') : D.he('طلع', 'طلعت')} ${how === 'cancel' ? 'المهمة' : 'من المهمة'}.`; stop('mate'); hud.toast(`${t} ${o.car ? '' : 'التقدّم عندك محفوظ.'}`, '', 4200);
    if (!o.car) g.mail.send({ id: `stop-${o.id}-${o.n}`, h: `«${o.M.title}» وگفت`, t: `${t} اللي وصلتوه محفوظ على هذا الجهاز. تكمل من تلتقون، أو تنلغي من دفتر المهمات.`, go: `coop:${o.id}` }, { quiet: true });
  }
  /** Where the two of them stand, in words that are true at this moment. */
  const lineOf = () => { const S = on.S; return !S ? 'تبدي هسه.' : S.open && S.met ? `${D.name()} ${D.he('وياك بالمهمة', 'وياك بالمهمة')}.` : `ننتظر ${D.name()}: الخط مو واصل هسه.`; };
  /** Written down as it is reached, so that a dead battery costs one step at most. */
  const keep = () => { const o = on; if (!o?.S || !dirty) return; dirty = false; const k = o.S.keep(); if (!k.s.done && k.n > 0 && !o.over) { book().at[o.id] = k; g.save(); } };

  // ── the panel ──
  const kind = () => kindOf(on.id, on.S.s.part), names = () => ({ me: g.names(role()), mate: D.name() });
  function panel() {
    const { M, id } = on, arc = ARCS.find((a) => a.missions.includes(id));
    on.el = h(`<section class="w-co" role="region" aria-label="${esc(M.title)}"><header><div><small>${esc(arc?.title ?? 'درفت لاثنين')}</small><b>${esc(M.title)}</b></div><button type="button" class="w-co-x" data-ui="small" aria-label="صغّر اللوحة">▾</button></header><p class="w-co-line" role="status"></p><div class="w-co-in"><div class="w-co-dots" role="img"></div><p class="w-co-goal"></p><div class="w-co-body" aria-live="polite"></div><p class="w-co-hint" hidden></p><details class="w-co-roles"><summary>منو يسوي شنو</summary></details><p class="w-co-log" aria-live="polite"></p></div><div class="w-co-says" role="group" aria-label="كلمات سريعة">${Object.keys(SAYS).map((k) => `<button type="button" data-say="${k}">${saying(k, role())}</button>`).join('')}</div><footer><button type="button" data-ui="hint">تلميح</button><button type="button" data-ui="again">${her('عيد', 'عيدي')}</button><button type="button" data-ui="walk">تمشّى</button><button type="button" data-ui="exit">اطلع</button></footer></section>`);
    const roles = (w) => `<p><b>${esc(g.names(w))}:</b> ${esc(M.role[w])}</p>`; on.el.querySelector('.w-co-roles').insertAdjacentHTML('beforeend', roles(role()) + roles(OTHER[role()]));
    on.el.addEventListener('click', (e) => { const b = e.target.closest('button'), o = on; if (!b || !o || b.disabled) return; if (e.detail) b.blur(); /* pressed with a finger or a mouse: Enter and Space belong to the game again */ if (b.dataset.act) { sound.play('click'); act(JSON.parse(b.dataset.act)); } else if (b.dataset.say) say(b.dataset.say, b); else if (b.dataset.ui) (sound.play('click'), ui(b.dataset.ui)); });
    for (const k of ['pointerdown', 'touchstart', 'wheel']) on.el.addEventListener(k, (e) => e.stopPropagation(), { passive: true });
    hud.el.querySelector('.w-hud').append(on.el); hud.el.classList.add('is-coop'); draw();
  }
  function draw() {
    const o = on, S = o?.S; if (!o?.el || o.over || S.s.done) return; /* ended: the last page stands until the end is shown */ o.ever ||= S.met; const s = S.s, k = kind(), el = o.el, { mate } = names(), who = role(), q = (c) => el.querySelector(c);
    const line = L.state !== 'on' ? ['off', her('خطك مقطوع. دا نرجّعه…', 'خطچ مقطوع. دا نرجّعه…')] : !S.open || !S.met ? ['wait', o.ever || !D.there() ? `${mate}: دا نرجّع الاتصال…` : `ننتظر ${mate} ${D.he('يخلّص اللي بإيده ويجي', 'تخلّص اللي بإيدها وتجي')}`] : ['on', `${mate} ${D.he('متصل', 'متصلة')}${s.on ? '' : s.up[OTHER[who]] ? ` · ${D.he('جاهز', 'جاهزة')}` : ` · بعد مو ${D.he('جاهز', 'جاهزة')}`}`];
    const le = q('.w-co-line'); le.dataset.on = line[0]; if (le.textContent !== line[1]) le.textContent = line[1];
    const n = PARTS[o.id].length, dots = q('.w-co-dots'); dots.hidden = n < 2; dots.setAttribute('aria-label', `جزء ${num(s.part + 1)} من ${num(n)}`); dots.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < s.part ? 'is-ok' : i === s.part ? 'is-now' : ''}"></i>`).join('');
    q('.w-co-goal').textContent = s.on ? o.car ? o.M.role[who] : WORDS[k].goal[who] : o.M.role[who];
    const body = q('.w-co-body'), was = document.activeElement?.closest?.('.w-co-body') ? document.activeElement.dataset.act ?? document.activeElement.dataset.ui : null;
    let html;
    if (o.asks) html = `<p class="w-co-say">${o.asks.text}</p><div class="w-co-row">${o.asks.list.map(([u, t, c]) => `<button type="button" class="w-cb ${c ?? ''}" data-ui="${u}">${t}</button>`).join('')}</div>`;
    else if (!s.on) html = `<p class="w-co-say">${esc(o.M.why)}</p><div class="w-co-row"><button type="button" class="w-cb is-main is-big" data-ui="ready"${s.up[who] || !S.met ? ' disabled' : ''}>${s.up[who] ? `ننتظر ${esc(mate)}…` : S.met ? her('جاهز', 'جاهزة') : 'ننتظر الخط…'}</button></div>`;
    else html = DRAW[k]({ v: viewOf(s, who), who, her, mate: esc(mate), ui: o.ui, left: k === 'parade' ? left() : null });
    if (html !== o.html) { o.html = html; body.innerHTML = html; if (was) [...body.querySelectorAll('button')].find((b) => b.dataset.act === was || b.dataset.ui === was)?.focus({ preventScroll: true }); }
    el.classList.toggle('is-off', !S.open || !S.met); el.classList.toggle('is-small', o.small); q('[data-ui="small"]').textContent = o.small ? '▴' : '▾'; q('[data-ui="small"]').setAttribute('aria-label', o.small ? 'كبّر اللوحة' : 'صغّر اللوحة');
    q('[data-ui="walk"]').hidden = FREE.has(k); q('[data-ui="walk"]').textContent = o.walk ? 'ارجع للشغل' : her('تمشّى', 'تمشّي'); q('[data-ui="hint"]').disabled = !s.on; q('[data-ui="again"]').disabled = !s.on || !S.met;
  }
  const left = () => Math.max(0, Math.ceil((dueOf(on.S.s, on.S.partAt) - L.now()) / 1000));
  const shown = (t, ms = 3600) => { const o = on, p = o.el.querySelector('.w-co-log'); o.log.push(t); o.log = o.log.slice(-3); p.innerHTML = o.log.map(esc).join('<br>'); p.classList.add('is-new'); clearTimeout(o.logT); o.logT = setTimeout(() => p.classList.remove('is-new'), ms); };

  function act(a) { const o = on; if (!o?.S || o.over) return; if (!o.S.s.on) return; const no = o.nos; if (!o.S.act(a) && o.nos === no) hud.toast(o.S.open && o.S.met ? 'لحظة، دا توصل الأخيرة.' : 'الخط مقطوع. ننتظر شوية، ماكو شي يضيع.', 'hint', 2200); }
  function say(k, b) { const o = on; if (!o.S.say(k)) return; b.blur(); sound.play('tick'); shown(`${names().me}: ${saying(k, role())}`); }
  function heard(k) { const o = on, t = saying(k, OTHER[role()]); if (!o?.el || !t) return; sound.play('message'); shown(`${D.name()}: ${t}`); if (o.small) hud.toast(`${D.name()}: ${t}`, 'good', 2200); }
  function refused(why) { if (!on?.el) return; on.nos = (on.nos ?? 0) + 1; if (why === 'wait') hud.toast(`لحظة: دور ${D.name()}.`, '', 1600); else if (why === 'edge') hud.toast('هنا الحد.', '', 1400); draw(); }
  function ui(u) {
    const o = on, S = o.S; const pick = /^([sc]):(\d)$/.exec(u); if (pick) { o.ui[pick[1]] = Number(pick[2]); return draw(); }
    const quit = () => { o.asks = null; draw(); };
    if (u === 'ready') { S.act(null, 'ready'); return draw(); } if (u === 'small') { o.small = !o.small; return draw(); } if (u === 'no') return quit();
    if (u === 'again') { o.small = false; o.asks = { text: 'من وين نعيد؟ يصير عند الاثنين.', list: o.car ? [['anew', 'الجولات من الأول'], ['no', 'لا']] : [['part', 'هذا الجزء'], ['anew', 'المهمة من الأول'], ['no', 'لا، نكمّل']] }; return draw(); }
    if (u === 'part') { S.act(null, 'again'); return quit(); } if (u === 'anew') { S.act(null, 'anew'); return quit(); }
    if (u === 'exit') { o.small = false; o.asks = { text: o.car ? 'تطلع من الجولات؟ توگف عند الاثنين.' : 'تطلع هسه؟ التقدّم محفوظ بالجهازين.', list: [['no', 'لا، نكمّل', 'is-main'], ['bye', o.car ? 'اطلع' : 'اطلع واحفظ'], ...(o.car ? [] : [['giveup', 'ألغي المهمة']])] }; return draw(); } if (u === 'bye') return stop('left');
    if (u === 'giveup') { o.asks = { text: 'تلغي المهمة؟ توگف عند الاثنين، ونصها ينشال من جهازك. اللي محفوظ عند الطرف الثاني يبقى عنده.', list: [['no', 'لا، نكمّل', 'is-main'], ['gone', 'ألغيها']] }; return draw(); } if (u === 'gone') return stop('cancel');
    if (u === 'walk') { o.walk = !o.walk; seat(); return draw(); } if (u === 'hint') return hint(); if (u === 'hear') return hear(); if (u === 'drive') return void g.safe(lap());
    if (['next', 'rest'].includes(u) && o.over && S.lead && L.doc.scene?.n === o.n && !o.closed && !S.told && g.time - o.overAt < 180) { // the last act is not over there yet, whether their line or this one's is down: a moment, and not for ever
      if (!o.out) { o.out = { u, by: g.time + 15 }; for (const b of o.el.querySelectorAll('.w-co-body button')) b.disabled = true; o.el.querySelector('.w-co-say').textContent = `لحظة، حتى توصل النهاية إلى ${D.name()}…`; return undefined; } if (g.time < o.out.by) return undefined;
    }
    if (u === 'next') { const id = o.next; stop('quit'); return void ask(id); } if (u === 'rest') return stop('quit'); return undefined;
  }
  /** Three hints, each clearer than the one before, and the clearer ones only after some time: none of them is the answer. */
  function hint() {
    const o = on, k = kind(), key = `${k}`, p = o.el.querySelector('.w-co-hint'); if (o.hint.key !== key) o.hint = { key, lv: -1, at: g.time - 999 }; const q = o.hint, wait = q.lv >= 2 ? 0 : Math.ceil(WAITS[q.lv + 1] - (g.time - q.at));
    if (q.lv < 2 && wait <= 0) { q.lv++; q.at = g.time; } else if (q.lv < 2 && !p.hidden) hud.toast(`تلميح أوضح بعد ${num(wait)} ثانية.`, '', 2200);
    p.hidden = false; p.textContent = `${num(q.lv + 1)}/٣ · ${HINTS[k](role(), q.lv)}`; p.scrollIntoView?.({ block: 'nearest' });
  }
  /** What this one is allowed to hear, again. */
  function hear() { const v = viewOf(on.S.s, role()), mine = on; if (!v.hear && v.bell === undefined) return; clearTimeout(on.toneT); const l = v.hear ? v.hear.map((f) => (f === null ? 0 : NOTES[f])) : Array.from({ length: (v.bell ?? 0) + 1 }, () => 988); let i = 0; const next = () => { if (on !== mine || i >= l.length) return; if (l[i]) sound.play('ring', { f: l[i] }); i++; mine.toneT = setTimeout(next, 480); }; next(); }

  // ── where one stands, and what is looked at ──
  /** To the place of work; or, on foot, the hands are given back. */
  function seat() {
    const o = on, k = kind(), desk = !FREE.has(k) && !o.walk; hud.el.classList.toggle('is-desk', desk); if (k !== o.kind) { o.kind = k; o.html = null; }
    if (!desk) { o.hold?.(); o.hold = null; if (g.cam.directed) g.handBack(); return; }
    o.hold ??= g.hold(); g.me.goal = null; const [x, z, yaw] = o.stage.stand(k), d = Math.hypot(g.me.x - x, g.me.z - z); if (d > 14) { g.put(g.who, x, z, yaw); g.settle(x, z); } else if (d > 0.4) g.walk(g.who, x, z, { speed: 1.9, near: 0.2, timeout: 5 }).then(() => { if (on === o && o.kind === k && !o.walk) (g.me.goal = null), g.face(g.who, x, z - 3, 0.4).catch(() => {}); }).catch(() => {}); else g.face(g.who, x, z - 3, 0.3).catch(() => {});
    look(o.stage.shot(k));
  }
  /** The picture leaves room for the panel: it stands on the right of a wide screen and at the foot of an upright one. */
  function look({ from, look: to, fov }, ease = 0.9) {
    const W = innerWidth, H = innerHeight, tall = H > W * 1.05, wide = tall ? Math.min(74, fov * 1.35) : fov, far = tall ? 1.35 : 1.1, d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), a = Math.atan2(to[0] - from[0], to[2] - from[2]), half = Math.tan((wide * Math.PI) / 360) * d * far;
    const side = tall ? 0 : half * (W / H) * 0.36, low = tall ? half * 0.6 : 0, f = from.map((v, i) => to[i] + (v - to[i]) * far); // right of the look, seen from the camera: (−cos a, sin a)
    g.cam.shot({ from: f, look: [to[0] - Math.cos(a) * side, to[1] - low, to[2] + Math.sin(a) * side], fov: wide, staged: true }, { ease });
  }
  const size = () => { if (on?.el && on.hold && !on.over && on.stage && !on.walk && !FREE.has(kind())) look(on.stage.shot(kind()), 0.2); };
  globalThis.addEventListener('resize', size);

  // ── what happened ──
  function change(f, ev) {
    const o = on; if (!o?.S) return; const s = o.S.s, k = f.part !== undefined ? kindOf(o.id, f.part) : kind(), A = o.stage?.act; dirty = true;
    if (f.k === 'begin') { sound.play('ring', { f: 880 }); if (o.el) hud.toast('الاثنين جاهزين. يلا!', 'good', 1600); if (['tones', 'parade'].includes(kind())) setTimeout(() => on === o && viewOf(o.S.s, role())[kind() === 'tones' ? 'hear' : 'bell'] !== undefined && hear(), 900); }
    if (f.k === 'anew') o.onAt = null; if (f.k === 'again' || f.k === 'anew') { sound.play('tick'); if (o.el) shown(`${ev.by === role() ? names().me : D.name()}: من جديد`); }
    if (f.note !== undefined) { sound.play('ring', { f: NOTES[f.note] }); A?.ring?.(f.note); } else if (f.k === 'set') sound.play('tick'); else if (f.k === 'pour') sound.play('pour'); else if (f.k === 'ok') { sound.play('pick'); if (k === 'spark') A?.flash?.(); }
    if (k === 'plan' && f.k === 'ok') o.ui.s = o.ui.c = null; // each piece is chosen anew
    if (f.at !== undefined) A?.fire?.(f.at); if (k === 'parade' && ev?.a?.do === 'wave' && o.lane !== undefined && o.lane !== null) A?.go?.(o.lane, f.k === 'won'); if (k === 'manual' && f.k !== 'slip') A?.fly?.(0.7); if (k === 'launch' && (f.k === 'won' || f.k === 'slip')) A?.fly?.(f.k === 'won' ? 5 : 0.5);
    if (k === 'lens' && ev?.a?.do === 'dig' && role() === 'ryan') dig();
    if (f.k === 'slip') { sound.play('wrong'); const l = OOPS[k]; if (l[0] !== '—') hud.subtitle('', l[s.slips % l.length], 3600); if (k === 'parade') setTimeout(() => on === o && viewOf(o.S.s, role()).bell !== undefined && hear(), 1400); }
    if (f.k === 'won') { sound.play('clue'); if (o.stage) { const [x, z] = g.pos(g.who); g.burst(x, g.me.y + 1.7, z, 12, 'star'); } }
    if (s.done && o.over) return; if (f.k === 'done' || (f.k === 'all' && s.done)) return o.el ? void g.safe(finale(s)) : undefined; // the last act may also arrive as the whole state, after a break
    if (f.k === 'part' || f.k === 'all' || f.k === 'anew' || f.k === 'again') { o.ui.s = o.ui.c = null; o.hint.at = Math.max(o.hint.at, g.time - 20); if (f.k === 'part') { o.asks = null; keep(); if (o.el) { hud.toast(`تمام! جزء ${num(s.part + 1)} من ${num(PARTS[o.id].length)}`, 'good', 2400); if (kind() !== k) o.el.querySelector('.w-co-hint').hidden = true; } } if (o.el && o.stage) { if (kind() !== o.kind) { o.walk = false; seat(); } if (s.on && f.k === 'part' && ['tones', 'parade'].includes(kind())) setTimeout(() => on === o && !o.over && hear(), k === 'parade' ? 3300 : 900); } }
    if (kind() === 'parade') o.lane = s.p.lane; o.stage?.show(s); draw();
  }
  function dig() { const a = g.actors.snooki; if (!a || a.car) return; const [x, z] = g.pos(g.who); g.put('snooki', x + 0.9, z - 0.4, Math.PI); a.follow = null; a.h.stance('sniff'); a.think = 3; const t = g.time + 2.6, off = g.each(() => { if (g.time > t) (off(), g.dead || g.dogFollow('snooki')); }); }

  // ── on foot: the mounds of the lighthouse ──
  const lens = () => (on?.stage && on.el && !on.over && on.S.s.on && kind() === 'lens' ? on.S.s.p : null);
  const spots = (m) => on?.stage?.act?.spots?.[m] ?? null;
  for (let m = 0; m < 6; m++) g.thing({ id: `coop-mound-${m}`, r: 2.5, at: () => spots(m), when: () => role() === 'anji' && Boolean(lens()) && !lens().dug.includes(m) && lens().lamp !== m, label: 'حطي الفانوس هنا', act: () => act({ do: 'lamp', m }) });
  g.thing({ id: 'coop-dig', r: 2.8, at: () => (lens() && lens().lamp !== null ? spots(lens().lamp) : null), when: () => role() === 'ryan' && Boolean(lens()) && lens().lamp !== null, label: 'خلّي سنوكي يحفر', act: () => act({ do: 'dig' }) });

  // ── behind the wheel, by turns ──
  async function lap() {
    const o = on, S = o.S; if (!o.car || o.driving || o.ui.owed !== null) return; const p = S.s.p; if (!S.s.on || !viewOf(S.s, role()).mine) return;
    o.driving = true; o.lap = p.lap; o.el.hidden = true; o.hold?.(); o.hold = null; if (g.cam.directed) g.handBack();
    try { if (!(await g.drift.seated()) || on !== o) return; const r = await g.drift.drive({ laps: 1, s: 100, hot: p.goal ? p.hot[p.lap % p.hot.length] : -1, goal: 0 }); if (on !== o) return; if (r) { o.ui.owed = { lap: p.lap, v: Math.min(20000, Math.round(r.v)) }; hud.toast(`${num(o.ui.owed.v)} نقطة`, 'good', 2600); await g.drift.yard(); } } finally { o.driving = false; if (on === o) { o.el.hidden = false; draw(); } }
  }
  /** The one who does not drive sees the other one's car from the stand. */
  function watch() {
    const o = on, s = o.S.s, a = g.actors[OTHER[role()]], see = s.on && !o.driving && !viewOf(s, role()).mine && a?.car && D.there() && Math.hypot(a.car.d.x - g.drift.place().x, a.car.d.z - g.drift.place().z) < 110 && Math.abs(a.car.d.v) > 0.6;
    if (see && !o.watching) { o.watching = true; const M = g.drift.M, [x, z] = [M.STAND.x, M.STAND.z], y = g.space.floor(x, z) + 4.6, c = a.car; o.hold ??= g.hold(); g.cam.shot({ from: () => { const d = Math.hypot(c.d.x - x, c.d.z - z), k = Math.min(0.62, Math.max(0, (d - 26) / d)); return [x + (c.d.x - x) * k, y + k * 3, z + (c.d.z - z) * k]; }, look: () => [c.d.x, c.d.y + 0.8, c.d.z], fov: 42, staged: true }, { ease: 0.8 }); }
    if (!see && o.watching && (o.quietT = (o.quietT ?? 0) + STEP) > 3) { o.watching = false; o.quietT = 0; o.hold?.(); o.hold = null; if (g.cam.directed && !o.driving) g.handBack(); } else if (see) o.quietT = 0;
  }

  // ── the end, on both screens ──
  /** What an end leaves on this device, once: counted, paid the first time, and in the save. */
  function settle(o, s) {
    const r = finished(book(), s), who = role();
    if (o.car && !r.old) { const a = total(s.p.pts[who]), b = total(s.p.pts[OTHER[who]]); g.drift.news(record(g.drift.book(), o.id === 'coDuel' ? 'duel' : 'relay', o.id === 'coDuel' ? a : a + b)); }
    if (r.first) { g.grow.add(60); g.grow.count('together'); } /* played again for its own sake: nothing is given twice */ g.saveNow?.(); return r;
  }
  async function finale(s) {
    const o = on; if (o.over) return; o.over = true; o.overAt = g.time; const c = book(), r = settle(o, s), { me, mate } = names(), who = role(); let text = `${o.M.end} ${praise(s, who)}`;
    if (o.car) { const a = total(s.p.pts[who]), b = total(s.p.pts[OTHER[who]]); text = o.id === 'coDuel' ? `${me} ${num(a)}، ${mate} ${num(b)}. ${a > b ? her('فزت!', 'فزتي!') : a < b ? `${mate} ${D.he('فاز', 'فازت')}. ${her('تريد', 'تريدين')} ثأر؟` : 'تعادل بالضبط!'}` : `${num(a + b)} من ${num(s.p.goal)}: ${me} ${num(a)}، ${mate} ${num(b)}.`; }
    o.el?.setAttribute('hidden', ''); hud.el.classList.add('is-desk'); o.hold ??= g.hold(); sound.play('done'); let fw = null;
    try {
      if (o.stage) {
        const w = o.stage.wide(); g.cam.shot({ ...w, staged: true }, { ease: 1.4 }); g.me.h.gesture(who === 'anji' ? 'twirl' : 'champ'); g.actors[OTHER[who]]?.h.gesture(who === 'anji' ? 'champ' : 'twirl');
        if (o.id === 'coBeacon' || o.id === 'coFestival') { P.redo(); const [x, z] = P.at(placeOf(o.id)), y = g.space.floor(x, z); fw = createFireworks(g.scene, { tier: g.tier, onBurst: (p, k) => { g.sky.flash(k, 0.7); sound.play('boom', { v: 0.4 }); } }); let next = 0; const off = g.each((dt) => { fw.update(dt, g.stage.heightPx); if (g.time > next) { next = g.time + 0.9 + Math.random(); fw.launch(x + (Math.random() - 0.5) * 50, y + 26 + Math.random() * 16, z - 40 - Math.random() * 30); sound.play('rocket'); } }); o.offs.push(() => { off(); fw.dispose(); }); }
        const say = o.M.say.slice(1).map(([a, t]) => ({ s: a, t })); await g.sleep(1.2); if (say.length) await g.tell(say);
      }
      if (on !== o) return; await g.card({ kicker: `${me} و${mate} · خلصتوها سوة`, title: o.M.title, text: `${text}${r.badges.length ? ` وسام جديد: ${r.badges.map((b) => `«${b.name}»`).join('، ')}.` : ''}`, ms: 6400 }); if (on !== o) return;
    } catch (e) { if (on === o) stop('over'); throw e; }
    if (o.car) { await g.drift.yard(); if (on !== o) return; }
    o.next = ARCS.some((a) => a.missions.includes(o.id)) ? nextOf(c) : o.id; o.el.removeAttribute('hidden'); o.el.classList.add('is-end'); o.el.classList.remove('is-off', 'is-small');
    o.el.querySelector('.w-co-body').innerHTML = `<p class="w-co-say">${esc(text)}</p><div class="w-co-row">${o.next && D.coop.may() ? `<button type="button" class="w-cb is-main" data-ui="next">${o.next === o.id ? 'مرة لخ' : `نكمّل: ${esc(MISSIONS[o.next].title)}`}</button>` : ''}<button type="button" class="w-cb" data-ui="rest">خل نرتاح</button></div>`;
    o.shown = true;
  }

  // ── the frame ──
  g.each((dt) => {
    const o = on; if (!o?.S) return; if ((tick += dt) < STEP) return; tick = 0;
    if (!D.on || !g.freeOn || g.dreams?.on || g.asleep || g.inMenu) return stop('left');
    if (!o.over || L.doc.scene?.n === o.n) o.S.step(L.state === 'on' && L.doc.scene?.n === o.n);
    if (o.over && !o.closed && o.S.lead && open() && g.time - o.overAt > 6 && (o.S.told || g.time - o.overAt > 180)) { /* not before the other device has the end too */ o.closed = true; D.act({ do: 'end-scene', n: o.n }); }
    if (o.out && (o.S.told || g.time >= o.out.by || L.doc.scene?.n !== o.n)) { const { u } = o.out; return ui(u); }
    if (o.shown && o.next && !o.told && asked(o.next)) { o.told = true; const b = o.el.querySelector('[data-ui="next"]'); if (b) b.textContent = `${D.name()} ${D.he('يريد يكمّل', 'تريد تكمّل')}: يلا!`; sound.play('message'); }
    if (o.over || !o.el) return; const S = o.S, s = S.s, k = kind();
    // back on the line after a short break: whoever had said ready need not say it again
    if (s.on) o.onAt = g.time; else if (o.onAt != null && S.open && S.met && !s.up[role()] && !S.waiting) { if (g.time - o.onAt < 60) S.act(null, 'ready'); else o.onAt = null; }
    if (S.lead && s.on && L.now() > dueOf(s, S.partAt) && g.time > (o.lateT ?? 0)) { o.lateT = g.time + 1; S.late(k === 'parade' ? { r: s.p.round } : {}); }
    if (o.car) { const w = o.ui.owed; if (w && (w.lap !== s.p.lap || !viewOf(s, role()).mine)) (o.ui.owed = null), draw(); else if (w && s.on && !S.waiting && g.time > (o.oweT ?? 0)) { o.oweT = g.time + 2; S.act({ do: 'lap', v: w.v }); } watch(); }
    if (k === 'lens') { const p = lens(), at = p && role() === 'ryan' && p.lamp !== null ? spots(p.lamp) : null, key = at ? `${at}` : ''; if (o.aimed !== key) { o.aimed = key; aim(o.M.title, at, HINTS.lens(role(), 0)); } } else if (o.aimed) { o.aimed = ''; aim(o.M.title, null, o.M.text); }
    const e = o.el.querySelector('[data-count]'); if (e) { const n = Math.ceil((s.p.t0 - L.now()) / 1000), t = n > 0 ? num(n) : 'هسه!'; if (e.textContent !== t) { e.textContent = t; sound.play(n > 0 ? 'tick' : 'ring', { f: 880 }); } } const q = o.el.querySelector('[data-left]'); if (q) q.textContent = num(left());
    const seen = `${S.open}${S.met}${L.state}${L.theirs().on}`; if (seen !== o.seen) { o.seen = seen; draw(); } if (dirty && g.time > (o.keepT ?? 0)) { o.keepT = g.time + 2; keep(); }
  });
  const offSc = L.on('sc', (m) => { const o = on; if (L.doc.scene?.n === m.n) alive = m.n; if (!o?.S || m.n !== o.n || !Array.isArray(m.e)) return; const bye = m.e.find((x) => Array.isArray(x) && x[0] === 'bye'); if (bye) { if (!o.over && !o.S.s.done) gone(o, bye[1]); return; } o.S.hear(m.e); });
  const old = g.dispose; g.dispose = () => { stop('quit'); globalThis.removeEventListener('resize', size); offSc?.(); P.dispose(); old(); };

  // ── its page on the telephone ──
  function page() {
    const c = book(), may = D.coop.may(), next = nextOf(c), b = (id) => { const M = MISSIONS[id], ok = openTo(c, id), n = c.done[id] ?? 0, at = c.at[id]; return `<div class="${ok ? '' : 'is-off'}"><b>${esc(M.title)}</b><p>${esc(ok ? M.text : 'تنفتح بعد اللي گبلها.')}</p><small>${at ? `من نصها: جزء ${num(at.s.part + 1)} من ${num(PARTS[id].length)}` : n ? `خلصتوها ${num(n)} مرة` : id === next ? 'هاي الجاية' : ''}</small>${ok ? `<button type="button" class="w-b${id === next ? ' is-main' : ''}" data-story="${id}"${may ? '' : ' disabled'}>${at ? her('كمّل', 'كمّلي') : her('اعزم', 'اعزمي')}</button>` : ''}</div>`; };
    const d = g.drift?.book().best ?? {}, best = { coDuel: d.duel && `أحسن نتيجة إلك: ${num(d.duel)}`, coRelay: d.relay && `أحسن مجموع: ${num(d.relay)}` };
    return `${may ? '' : `<p class="w-ph-q">تحتاج ${esc(D.name())} ${D.he('يكون', 'تكون')} بحديقة أنجي هسه، وبآخر نسخة من اللعبة.</p>`}${ARCS.map((a) => `<h3 class="w-h">${esc(a.title)}</h3><p class="w-ph-q">${esc(a.text)}</p><div class="w-list">${a.missions.map(b).join('')}</div>`).join('')}<h3 class="w-h">درفت لاثنين</h3><div class="w-list">${['coDuel', 'coRelay'].map((id) => `<div><b>${esc(MISSIONS[id].title)}</b><p>${esc(MISSIONS[id].text)}</p><small>${best[id] || ''}</small><button type="button" class="w-b" data-story="${id}"${may ? '' : ' disabled'}>${her('اعزم', 'اعزمي')}</button></div>`).join('')}</div><h3 class="w-h">أوسمتكم</h3><div class="w-list">${BADGES.map((x) => `<div class="${c.badges.includes(x.id) ? '' : 'is-off'}"><b>${esc(x.name)}</b><p>${esc(x.text)}</p></div>`).join('')}</div>`;
  }
}
