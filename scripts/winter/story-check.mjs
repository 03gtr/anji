/**
 * Development only: plays every story scene from its start to its end by itself, through the same hands a player has
 * (prompts, dialogue, puzzles), moving straight to each goal. Reports where a scene stops, and keeps photographs.
 * node scripts/winter/story-check.mjs <outDir> [scene,scene…]   SPEED=4 JOBS=5
 * SELF=anji|ryan: whose device it is, and so which side of every chapter is played; nobody else is ever in the player's hands. WORDS=file keeps what was said.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [out, which] = process.argv.slice(2);
const url = process.env.BASE || 'http://localhost:5391/', SELF = process.env.SELF || 'ryan';
if (process.env.WORDS) writeFileSync(process.env.WORDS, '');
const SPEED = +(process.env.SPEED || 4), JOBS = +(process.env.JOBS || 5), W = +(process.env.W || 640), H = +(process.env.H || 360), LIMIT = +(process.env.LIMIT || 75);
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const ORDER = ['dawn', 'back', 'lanterns', 'boot', 'market', 'dark', 'storm', 'count', 'jojo', 'weight', 'prints', 'here', 'feast', 'newyear', 'boxes', 'chain', 'calm'];
const list = which ? which.split(',') : ORDER;
const bot = (speed) => {
  const g = window.__w.game, up = g.update.bind(g);
  g.update = (dt) => { for (let i = 0; i < speed; i++) up(dt); };
  const log = (window.__log = []);
  const say = (t) => { if (log.at(-1) !== t) log.push(t); };
  const shown = (window.__shown = {});
  /** Is anybody in the picture while words are spoken? */
  const seen = () => { const c = g.stage.camera; c.updateMatrixWorld(); return Object.keys(g.actors).some((id) => { const h = g.headOf(id).clone(); if (h.distanceTo(c.position) > 30) return false; h.project(c); return h.z < 1 && Math.abs(h.x) < 1 && Math.abs(h.y) < 1; }); };
  let last = '', same = 0, held = 0, lastK = '';
  const near = (x, z, r = 0.7) => { const a = Math.random() * 6.28; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; };
  window.__bot = setInterval(() => {
    if (window.__done) return clearInterval(window.__bot);
    if (g.self && g.who !== g.self) window.__wrong = `${g.who} was in the hands at «${g.hud.goal?.text}»`;
    const ui = g.hud.el, q = (s) => ui.querySelector(s);
    const sheet = g.hud.sheets.lastElementChild;
    if (sheet) {
      const v = sheet.querySelector('[data-v]');
      if (v) { say(`paper: ${sheet.querySelector('h3')?.textContent}`); return v.click(); }
      if (sheet.querySelector('.w-prow[data-i]')) { say('ledger puzzle'); sheet.querySelector('.w-prow[data-i="0"]').click(); return sheet.querySelector('.w-prow[data-i="3"]').click(); }
      const d = sheet.querySelector('[data-done]'); if (d) return d.click();
      if (sheet.querySelector('[data-c]')) { say('order puzzle'); const go = (l) => l.forEach((k) => sheet.querySelector(`[data-c="${k}"]`).click()), right = sheet.querySelector('[data-c="cold"]') ? ['cold', 'battery', 'starter', 'spark', 'engine'] : ['jojo', 'hanna', 'sarkis', 'salam', 'three']; go([right[1], right[0], ...right.slice(2)]); if (sheet.querySelector('[data-done]')) say('a wrong order passed'); return go(right); }
      const s = [...sheet.querySelectorAll('[data-s]')].find((b) => !b.disabled);
      if (s) { say('clue table'); s.click(); return sheet.querySelector(`[data-f="${{ none: sheet.querySelector('[data-f="silent"]') ? 'silent' : 'paid', absent: 'cold', given: 'wick', small: 'late', dunno: 'eyes' }[s.dataset.s]}"]`).click(); }
      return;
    }
    const talk = q('.w-talk');
    if (!talk.hidden) { const o = talk.querySelector('.w-opt'); if (talk.classList.contains('is-choice') && o) { say(`choice: ${o.textContent}`); return o.click(); } if (!talk.querySelector('.w-line').hidden) { const words = talk.querySelector('p').textContent; const k = words.slice(0, 14), told = !talk.querySelector('b').hidden; if (words.length > 3 && told) { shown[k] ||= seen() || (g.cam.staged && ((window.__staged ||= new Set()).add(k), true)); held = k === lastK ? held + 1 : 0; lastK = k; if (!shown[k] && held < 7) return; } say(`${talk.querySelector('b').textContent}: ${talk.querySelector('p').textContent.slice(0, 24)}`); return talk.querySelector('.w-line').click(); } }
    const card = q('.w-card'); if (!card.hidden && card.classList.contains('is-on')) return card.click();
    const rings = q('.w-call.is-in button[data-a]:not([data-a=""])'); if (rings) { say('answers'); return rings.click(); }
    if (g.busy) return;
    if (g.cam.directed && g.hud.goal && !g.car) { window.__stuck = (window.__stuck ?? 0) + 1; if (window.__stuck > 4) window.__wrong = `the camera is not the player's at «${g.hud.goal.text}»`; } else window.__stuck = 0;
    const goal = g.hud.goal, p = q('.w-prompt');
    if (/^نادي/.test(goal?.text ?? '')) { say('whistles'); return g.controls.fire('dog'); }
    const key = `${goal?.text}|${p.hidden ? '' : p.textContent}`;
    if (key === last) same++; else (same = 0), (last = key), say(`goal: ${key}`);
    if (!p.hidden && /شوف الزغيرة/.test(p.textContent) && (window.__small0 = (window.__small0 ?? 0) + 1) > 1) { const t = g.things.get('tree1')?.at; if (t) return g.put(g.who, t[0], t[1], 0); }
    if (!p.hidden && !/انزلي? من السيارة|اركب|مو هسه/.test(p.textContent)) return g.act();
    if (!p.hidden && /^E?اركبي? /.test(p.textContent) && /اركب|اسحب|جرّب مرة/.test(goal?.text ?? '')) return g.act();
    const roped = /^اسحبي? الجذع عن الطريق$/.test(goal?.text ?? '');
    if (roped) { const z = g.cars.zefiro; if (!g.car) return g.put(g.who, z.d.x + 2, z.d.z, 0); z.d.v = -4; return; }
    let at = goal?.at; if (typeof at === 'function') at = at(); if (typeof at === 'string') at = g.SITES[at].gate;
    if (!at) { // lanterns, boxes, papers: go to the nearest thing the scene put out
      const t = [...g.things.values()].filter((x) => !/^(car|duo)/.test(x.id) && x.space === g.space.name).map((x) => [x, typeof x.at === 'function' ? x.at() : x.at]).filter((x) => x[1]);
      const pick = (window.__pick && window.__pick(t)) || t[Math.floor(Math.random() * t.length)];
      if (pick) return g.put(g.who, pick[1][0], pick[1][1], 0);
      if (window.__hide) { const h = g.pos('husky'); return g.put(g.who, h[0] + 4, h[1] + 3, 0); }
      return;
    }
    if (/^قرّبي? زفيرو من الجذع$/.test(goal.text)) { const c = g.car ?? g.cars.zefiro, y = c.d.yaw; if (!window.__near) { window.__near = 1; g.putCar('zefiro', at[0] - Math.sin(y) * 6.5, at[1] - Math.cos(y) * 6.5, y); } else if (g.car) g.leave(); else { const t = g.things.get('rope'), q = typeof t?.at === 'function' ? t.at() : t?.at; if (q) g.put(g.who, q[0], q[1], 0); } return; }
    if (g.car) {
      const van = g.cars.van;
      if (van?.ai && !van.ai.done && /^الحگ/.test(goal.text)) { const y = van.d.yaw; if (g.dist(g.who, [van.d.x, van.d.z]) > 40) g.putCar('zefiro', van.d.x - Math.sin(y) * 26, van.d.z - Math.cos(y) * 26, y); return; }
      if (same % 6 === 0) { const d = Math.hypot(g.car.d.x - at[0], g.car.d.z - at[1]); if (d > 14) { const s = Object.values(g.SITES).find((k) => k.gate === at || k.id === goal.at); if (s) g.park(g.car.id, s.id); else { const c = Math.cos(g.car.d.yaw), n = Math.sin(g.car.d.yaw); g.putCar(g.car.id, at[0] + c * 4 - n * 6, at[1] - n * 4 - c * 6, g.car.d.yaw); } } else g.leave(); }
      return;
    }
    const [x, z] = near(...at, same > 8 ? 0.1 : 1.1); const step = Math.min(1, 1); void step;
    if (/^اصعدي?/.test(goal.text) && g.running === 'dawn') return g.put(g.who, x, z, 0);
    g.put(g.who, x, z, Math.atan2(at[0] - x, at[1] - z));
    if (g.running === 'here') { const o = g.who === 'anji' ? 'ryan' : 'anji', a = g.actors[o]; if (a.follow) g.put(o, x + 0.9, z, 0), (a.follow = { of: g.who, side: -0.75, back: 0, gap: 0.7 }); }
  }, 170);
};
const results = {}, notes = []; // notes: lines over a picture composed without people; look at those by eye
const one = async (id) => {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errs = [], t0 = Date.now();
  await page.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname) && /^http/.test(u.protocol), (r) => r.abort()); // the live room is nobody's test server
  page.on('pageerror', (e) => errs.push(`${e.message} ${(e.stack || '').split('\n').slice(1, 3).join('|')}`));
  page.on('console', (m) => { if (['error'].includes(m.type()) && !/404|ERR_FAILED/.test(m.text())) errs.push(m.text().slice(0, 500)); });
  try {
    await page.goto(`${url}dev/winter.html?tier=${process.env.TIER || 'balanced'}${SELF ? `&self=${SELF}` : ''}`);
    await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
    await page.evaluate(({ id, ORDER }) => {
      const g = window.__w.game; g.menu.close(); g.w.done = ORDER.slice(0, ORDER.indexOf(id)); window.__hide = id === 'prints';
      if (id === 'lanterns') window.__pick = (t) => t.find((x) => /^lan/.test(x[0].id)); 
      if (id === 'dark' && g.self === 'ryan') window.__pick = (t) => t.filter((x) => /^box/.test(x[0].id)).sort((a, b) => b[0].id.localeCompare(a[0].id))[0];
      if (id === 'feast' && g.self === 'ryan') window.__pick = (t) => t.find((x) => x[0].id === (window.__small ? 'tree1' : 'tree0') && (window.__small = true)) ?? null;
      const s = g.story.by(id); g.keepsake = true; window.__done = null;
      g.run(s.play, id).then((ok) => { window.__done = ok ? 'finished' : 'stopped'; }, (e) => { window.__done = `error ${e.message} ${(e.stack || '').split('\n').slice(1, 4).join('|')}`; });
    }, { id, ORDER });
    await page.evaluate(`(${bot})(${SPEED})`);
    let n = 0, end = null;
    while (!end && Date.now() - t0 < LIMIT * 1000) { await page.waitForTimeout(+(process.env.EVERY || 1500)); end = await page.evaluate(() => window.__done); if (n < 14 && !end) await page.screenshot({ path: `${out}/st-${id}-${n++}.png` }); }
    const log = await page.evaluate(() => window.__log);
    const lost = await page.evaluate(() => { const l = Object.entries(window.__shown); return l.filter(([k, ok]) => !ok && !l.some(([o, v]) => v && (o.startsWith(k) || k.startsWith(o)))).map(([k]) => k); });
    const wrong = await page.evaluate(() => window.__wrong); if (wrong) errs.push(wrong);
    if (process.env.WORDS) appendFileSync(process.env.WORDS, `${JSON.stringify({ id, said: log.filter((l) => !/^(goal|choice|paper): /.test(l)) })}\n`);
    const staged = await page.evaluate(() => [...(window.__staged ?? [])].filter((k) => k.length > 13)); if (staged.length) notes.push(`${id}: ${staged.join(' / ')}`);
    if (lost.length) errs.push(`nobody in the picture for ${lost.length} line(s): ${lost.slice(0, 6).join(' / ')}`);
    results[id] = { end: end ?? 'TIMEOUT', s: Math.round((Date.now() - t0) / 1000), errs, log };
  } catch (e) { results[id] = { end: `script ${e.message.split('\n')[0]}`, errs, log: [] }; }
  await page.close();
};
const queue = [...list];
await Promise.all(Array.from({ length: JOBS }, async () => { while (queue.length) await one(queue.shift()); }));
let bad = 0;
for (const id of list) { const r = results[id]; const ok = r.end === 'finished' && !r.errs.length; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${id} ${r.end} ${r.s ?? ''}s, ${r.log.length} steps${r.errs.length ? `\n     ${[...new Set(r.errs)].slice(0, 3).join('\n     ')}` : ''}${ok ? '' : `\n     last: ${r.log.slice(-5).join('\n           ')}`}`); }
if (process.env.NOTES) console.log(`over a composed picture, nobody in it:\n  ${notes.join('\n  ')}`);
console.log(bad ? `${bad} scene(s) did not finish cleanly` : 'all scenes finished');
await browser.close();
process.exit(bad ? 1 : 0);
