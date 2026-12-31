/**
 * Development only: plays the missions of «ساعة المي» from start to end by itself, through the prompts, dialogue and puzzles a
 * player has, moving straight to each goal. Puzzles are worked out, not skipped; HELP=1 uses the three steps of help instead.
 * node scripts/winter/trail-check.mjs <outDir> [mission,mission…]   SELF=ryan|anji SPEED=4 JOBS=3 PICK=0 (which answer) SIGNS=1 (the other one's signs are there) BROWSER=webkit
 */
import { chromium, webkit } from 'playwright-core';
import { appendFileSync } from 'node:fs';
const [out, which] = process.argv.slice(2), E = process.env, url = E.BASE || 'http://localhost:5391/', SELF = E.SELF || 'ryan';
const SPEED = +(E.SPEED || 4), JOBS = +(E.JOBS || 3), W = +(E.W || 640), H = +(E.H || 360), LIMIT = +(E.LIMIT || 150);
const browser = E.BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const ALL = ['thaw', 'halves', 'tales', 'below', 'treasure', 'weirs', 'boy', 'crack', 'wake', 'lost', 'turn', 'ring', 'race', 'teeth'], list = which ? which.split(',') : ALL;
const bot = ({ speed, help, pick }) => {
  const g = window.__w.game, X = window.__x, up = g.update.bind(g), T = g.trail; g.update = (dt) => { for (let i = 0; i < speed; i++) up(dt); };
  const log = (window.__log = []), say = (t) => { if (log.at(-1) !== t) log.push(t); }, shown = (window.__shown = {}), goals = (window.__goals = []);
  const seen = () => { const c = g.stage.camera; c.updateMatrixWorld(); return Object.keys(g.actors).some((id) => { if (g.actors[id].space === 'away') return false; const h = g.headOf(id).clone(); if (h.distanceTo(c.position) > 30) return false; h.project(c); return h.z < 1 && Math.abs(h.x) < 1 && Math.abs(h.y) < 1; }); };
  const P = (t) => (typeof t.at === 'function' ? t.at() : t.at), thing = (id) => g.things.get(id);
  const press = (id) => { const t = thing(id), p = t && P(t); if (!p) return false; press.n = press.id === id ? press.n + 1 : 0; press.id = id; const far = g.dist(g.who, p); if (far > 0.9 && !(press.n > 2 && far < (t.r ?? 1.7) * 0.95)) { /* what is solid itself is reached from beside it */ const a = Math.random() * 6.28, r = Math.min(0.5, (t.r ?? 1.7) * 0.4); g.put(g.who, p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 0); return true; } const q = g.hud.el.querySelector('.w-prompt'); if (!q.hidden) g.act(); return true; };
  const click = (s, sel) => { const b = [...s.querySelectorAll(sel)].find((x) => !x.disabled); b?.click(); return Boolean(b); };
  let last = '', same = 0, held = 0, lastK = '', tune = null;
  const solve = (s) => {
    const title = s.querySelector('h3')?.textContent ?? ''; say(`sheet: ${title}`);
    if (s.querySelector('[data-turn]')) return click(s, '[data-turn]');
    if (help) return click(s, '[data-help]');
    if (s.querySelector('[data-o]') && s.querySelector('.w-lock')) { const cur = [...s.querySelectorAll('.w-lock b')], i = cur.findIndex((b, k) => b.getAttribute('aria-label') !== X.names[X.LOCK[k]]); return i < 0 ? click(s, '[data-o]') : s.querySelector(`[data-d="${i}"][data-k="1"]`).click(); }
    if (s.querySelector('.w-tune')) { if (!tune || tune.s !== s) { tune = { s, len: 3, wait: 0, i: 0 }; return click(s, '[data-hear]'); } if (tune.wait-- > 0) return undefined; const text = s.querySelector('.w-say').textContent; if (/هسه إنت/.test(text)) { for (const n of X.SONG.slice(0, tune.len)) s.querySelector(`[data-n="${n}"]`).click(); tune.len++; tune.wait = 4; } return undefined; }
    if (s.querySelector('.w-pipes')) { const now = [...s.querySelectorAll('[data-h] i')].map((x) => +x.dataset.p), i = now.findIndex((v, k) => k && now[k - 1] > v); return i < 0 ? click(s, '[data-o]') : s.querySelector(`[data-s="${i - 1}"]`).click(); }
    if (s.querySelector('.w-letters')) { for (const l of X.PLAIN) s.querySelector(`[data-l="${l}"]`).click(); return undefined; }
    if (s.querySelector('[data-a]')) { const l = [...s.querySelectorAll('[data-a]')], b = l.find((x) => X.answers.includes(x.textContent)); return b?.click(); }
    if (s.querySelector('.w-two')) { for (const m of X.WHOLE) s.querySelector(`[data-m="${m}"]`).click(); return undefined; }
    const c = [...s.querySelectorAll('[data-s]')].find((b) => !b.disabled); if (c) { c.click(); return s.querySelector(`[data-f="${{ thief: 'brass', cold: 'melon', left: 'key' }[c.dataset.s]}"]`)?.click(); }
    const d = s.querySelector('[data-done]'); if (d) return d.click(); window.__wrong = `a sheet nobody knows: ${title}`; return undefined;
  };
  window.__bot = setInterval(() => {
    if (window.__done) return clearInterval(window.__bot); if (g.who !== g.self) window.__wrong = `${g.who} in the hands`;
    const q = (s) => g.hud.el.querySelector(s), sheet = g.hud.sheets.lastElementChild; if (sheet) return solve(sheet);
    const talk = q('.w-talk');
    if (!talk.hidden) { const o = [...talk.querySelectorAll('.w-opt')]; if (talk.classList.contains('is-choice') && o.length) { const b = o[Math.min(pick, o.length - 1)]; say(`choice: ${b.textContent}`); return b.click(); } if (!talk.querySelector('.w-line').hidden) { const words = talk.querySelector('p').textContent, who = talk.querySelector('b').textContent; if (words.length > 1) { const k = words.slice(0, 18); shown[k] ||= seen() || g.cam.staged; held = k === lastK ? held + 1 : 0; lastK = k; if (!shown[k] && held < 7) return undefined; say(`${who}: ${words}`); return talk.querySelector('.w-line').click(); } } }
    const card = q('.w-card'); if (!card.hidden && card.classList.contains('is-on')) return card.click();
    if (g.busy) return undefined;
    const goal = g.hud.goal, p = q('.w-prompt'); if (goal && !goals.includes(goal.text)) { goals.push(goal.text); say(`goal: ${goal.text}`); if (!goal.hint) window.__wrong = `no hint: ${goal.text}`; }
    const waits = [...g.things.values()].filter((t) => !/^(car|duo|door|garage)/.test(t.id) && t.space === g.space.name && (!t.when || t.when()) && P(t)).map((t) => t.id); if (!goal && waits.length && String(g.running).startsWith('trail')) { if ((window.__bare = (window.__bare ?? 0) + 1) > 4) window.__wrong = `nothing says what to do, and there waits: ${waits.slice(0, 3)}`; } else window.__bare = 0;
    if (g.cam.directed && goal && !g.car) { window.__stuck = (window.__stuck ?? 0) + 1; if (window.__stuck > 6) window.__wrong = `the camera is not the player's at «${goal.text}»`; } else window.__stuck = 0;
    if (T.aim) { const l = Object.keys(T.aim.state), w = X.L.waysTo(T.aim.field, l, T.aim.target).map((s) => l.filter((k) => s[k] !== T.aim.state[k])).sort((a, b) => a.length - b.length)[0]; return w?.length ? press(`mirror-${l.indexOf(w[0])}`) : undefined; }
    if (T.gates) { const w = X.L.gateWay(T.gates.s, T.gates.want, T.gates.links); return w.length ? press(`gate-${w[0]}`) : undefined; }
    if (T.beat && thing('beat')) { const t = P(thing('beat')); if (g.dist(g.who, t) > (thing('beat').r ?? 1.7) * 0.8) return press('beat'); return T.beat() && !p.hidden ? g.act() : undefined; }
    if (T.lit) return g.put(g.who, ...T.lit, 0);
    if (T.level && thing('less')) { const v = T.level(); return Math.abs(v) < 0.1 ? undefined : press(v > 0 ? 'less' : 'more'); }
    if (typeof T.order === 'number' && thing(`ord-${T.order}`)) return press(`ord-${T.order}`);
    if (T.haul) { const need = [0, 2, 4].find((i) => !T.haul.on.has(i)); return T.haul.held !== null ? press('haul-lay') : need === undefined ? undefined : press(`haul-${need}`); }
    if (T.ear && thing('heard')) return press('heard'); if (thing('sniff')) return press('sniff'); if (thing('catch')) return press('catch');
    const key = goal?.text ?? ''; if (key === last) same++; else (same = 0), (last = key);
    if (g.car) { g.leave(); return undefined; }
    let at = goal?.at; if (typeof at === 'function') at = at(); if (typeof at === 'string') at = g.SITES[at].gate;
    const near = [...g.things.values()].filter((t) => !/^(car|duo|door-in|garage)/.test(t.id) && t.space === g.space.name && P(t)).sort((a, b) => { const o = at ?? g.pos(g.who); return Math.hypot(P(a)[0] - o[0], P(a)[1] - o[1]) - Math.hypot(P(b)[0] - o[0], P(b)[1] - o[1]); })[0];
    if (near && (!at || Math.hypot(P(near)[0] - at[0], P(near)[1] - at[1]) < 3.2)) return press(near.id);
    if (at) { const a = Math.random() * 6.28, r = same > 8 ? 0.1 : 0.8; if (g.trail.walker) return undefined; g.put(g.who, at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, 0); }
    return undefined;
  }, 170);
};
const results = {};
const one = async (id) => {
  const page = await browser.newPage({ viewport: { width: W, height: H }, hasTouch: E.TOUCH === '1' }), errs = [], t0 = Date.now(); let n = 0; await page.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname) && /^http/.test(u.protocol), (r) => r.abort());
  page.on('pageerror', (e) => errs.push(`${e.message} ${(e.stack || '').split('\n').slice(1, 3).join('|')}`)); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_FAILED/.test(m.text())) errs.push(m.text().slice(0, 500)); });
  try {
    await page.goto(`${url}dev/winter.html?tier=${E.TIER || 'low'}&self=${SELF}`); await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 90000 });
    await page.evaluate(async ({ id, ALL, signs }) => {
      const at = (f) => import(`/src/game/winter/trail/${f}.js`), [L, S, a1, a3] = await Promise.all(['logic', 'signs', 'arc1', 'arc3'].map(at));
      window.__x = { L, names: S.MARKS.map((m) => m.name), LOCK: a1.LOCK, SONG: a1.SONG, PLAIN: a1.PLAIN, WHOLE: a3.WHOLE, answers: ['ولا شي', 'أربعة', 'الساعة إحدعش'] };
      const g = window.__w.game, b = g.trail.book(), i = ALL.indexOf(id); b.done = ALL.slice(0, Math.min(i, 12)); if (id === 'teeth') b.bits = Array.from({ length: 8 }, (_, k) => `gear-${k}`); if (signs) b.got = { thaw: 0, treasure: 1, crack: 0, turn: 0, ring: 1 };
      g.menu.close(); window.__done = null;
      g.trail.play(id).then((ok) => { const bk = g.trail.book(); window.__done = ok ? `finished${bk.done.includes(id) && !bk.at ? '' : ' BUT NOT KEPT'}${g.freeOn ? '' : ' BUT NOT FREE'}` : 'stopped'; }, (e) => { window.__done = `error ${e.message}`; });
    }, { id, ALL, signs: E.SIGNS === '1' });
    await page.evaluate(`(${bot})(${JSON.stringify({ speed: SPEED, help: E.HELP === '1', pick: +(E.PICK || 0) })})`);
    let end = null; while (!end && !errs.length && Date.now() - t0 < LIMIT * 1000) { await page.waitForTimeout(+(E.EVERY || 2500)); end = await page.evaluate(() => window.__done); if (out !== '-' && n < 16) await page.screenshot({ path: `${out}/${SELF}-${id}-${String(n++).padStart(2, '0')}.png` }); }
    const r = await page.evaluate(() => ({ log: window.__log, wrong: window.__wrong, lost: Object.entries(window.__shown).filter(([k, ok], _, l) => !ok && !l.some(([o, v]) => v && (o.startsWith(k) || k.startsWith(o)))).map(([k]) => k), left: [...window.__w.game.things.keys()].filter((k) => /^(mirror|gate-|haul|ord-|dam|beat|less|more|lvl|sniff|heard|catch)/.test(k)), loaded: Object.keys(window.__w.game.actors) }));
    if (r.wrong) errs.push(r.wrong); if (r.lost.length) errs.push(`nobody in the picture for ${r.lost.length}: ${r.lost.slice(0, 6).join(' / ')}`); if (end && r.left.length) errs.push(`left behind: ${r.left}`); if (end && r.loaded.some((x) => ['marius', 'sabri', 'jalal'].includes(x))) errs.push(`still loaded: ${r.loaded}`);
    results[id] = { end: end ?? 'TIMEOUT', s: Math.round((Date.now() - t0) / 1000), errs, log: r.log }; if (E.WORDS) appendFileSync(E.WORDS, `${SELF} ${id}\n  ${r.log.join('\n  ')}\n`);
  } catch (e) { results[id] = { end: `script ${e.message.split('\n')[0]}`, errs, log: [] }; }
  await page.close();
};
const queue = [...list]; await Promise.all(Array.from({ length: JOBS }, async () => { while (queue.length) await one(queue.shift()); }));
let bad = 0; for (const id of list) { const r = results[id], ok = r.end === 'finished' && !r.errs.length; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${SELF} ${id}: ${r.end}, ${r.s ?? ''}s, ${r.log.length} steps${r.errs.length ? `\n     ${[...new Set(r.errs)].slice(0, 4).join('\n     ')}` : ''}${ok ? '' : `\n     last: ${r.log.slice(-4).join('\n           ')}`}`); }
console.log(bad ? `${bad} of ${list.length} did not end cleanly` : `all ${list.length} ended cleanly`); await browser.close(); process.exit(bad ? 1 : 0);
