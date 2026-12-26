/**
 * Development only: starts every replayable activity the way a player does and carries it to its end. Cars are driven
 * along the real roads by the real physics. node scripts/winter/play-check.mjs <outDir> [name,name…]   SPEED=4 JOBS=4
 * SELF=anji|ryan: as on that person's own device.
 */
import { chromium } from 'playwright-core';
const [out, which] = process.argv.slice(2);
const SPEED = +(process.env.SPEED || 4), JOBS = +(process.env.JOBS || 4), LIMIT = +(process.env.LIMIT || 80);
// The trips by car are timed on the game's own clock: a drive is as long as its road, however busy the machine is. Measured: 164 to 812
// seconds of play; one that wanders or is stuck passes 1000 and fails. (Wall time is only the last guard, for a game that has stopped.)
const ROADS = ['village', 'sharafiya', 'mountain', 'coffee', 'morning', 'dawn', 'rain', 'lights'], PLAY = 1000;
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const setup = (speed) => {
  const g = window.__w.game, up = g.update.bind(g), W = window;
  g.update = (dt) => { for (let i = 0; i < Math.round(speed); i++) up(dt); };
  W.log = []; const say = (t) => { if (W.log.at(-1) !== t) W.log.push(t); };
  W.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  W.until = async (f, ms = 60000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw new Error(`waited too long: ${f}`); await W.sleep(60); } };
  W.near = async (id) => { const t = g.things.get(id); if (!t) throw new Error(`no such thing here: ${id}`); const a = typeof t.at === 'function' ? t.at() : t.at; g.put(g.who, a[0], a[1], 0); await W.until(() => g.near?.id === id || g.hud.el.querySelector('.w-prompt:not([hidden])')?.textContent.includes(g.her(typeof t.label === 'function' ? t.label() : t.label)), 6000); };
  W.touch = async (id) => { await W.near(id); g.act(); };
  // talks its way through anything on the screen
  W.auto = true;
  setInterval(() => {
    const q = (s) => g.hud.el.querySelector(s);
    if (!W.auto || g.hud.sheets.childElementCount) return;
    const card = q('.w-card'); if (!card.hidden && card.classList.contains('is-on')) return card.click();
    const talk = q('.w-talk');
    if (!talk.hidden && !talk.classList.contains('is-choice') && !talk.querySelector('.w-line').hidden) { say(`${talk.querySelector('b').textContent}: ${talk.querySelector('p').textContent.slice(0, 20)}`); talk.querySelector('.w-line').click(); }
  }, 140);
  // drives to wherever the goal is, over the road map
  W.drive = async (speed = 14) => {
    const at = () => { let a = g.hud.goal?.at; if (typeof a === 'function') a = a(); return typeof a === 'string' ? g.SITES[a].gate : a; };
    let was = null, still = 0;
    for (;;) {
      await W.sleep(120);
      if (!g.running) return;
      const a = at();
      if (g.busy || !a) continue;
      if (g.car && g.car.ai && !g.car.ai.done && Math.abs(g.car.d.v) < 0.5) still++; else still = 0;
      if (still > 6) { still = 0; const c = g.car; W.log.push(`backed out at ${Math.round(c.d.x)},${Math.round(c.d.z)} yaw ${c.d.yaw.toFixed(2)}`); c.ai = null; for (let i = 0; i < 6; i++) { c.d.v = -5; await W.sleep(60); }
        // wedged in the same spot again: does what a player does, keeps trying until the game puts the car on the street
        const o = W.jam && Math.hypot(W.jam.x - c.d.x, W.jam.z - c.d.z) < 14 ? W.jam : (W.jam = { x: c.d.x, z: c.d.z, n: 0 });
        if (++o.n >= 3) { const k = (t) => dispatchEvent(new KeyboardEvent(t, { code: 'KeyW', bubbles: true })), [x, z] = [c.d.x, c.d.z]; k('keydown'); for (let i = 0; i < 200 && Math.hypot(c.d.x - x, c.d.z - z) < 5; i++) await W.sleep(100); k('keyup'); c.d.v = 0; W.jam = null; W.log.push('freed'); }
        was = null; continue; }
      if (g.car) {
        const d = Math.hypot(g.car.d.x - a[0], g.car.d.z - a[1]);
        if (a !== was && String(a) !== String(was)) { was = a; const p = (window.route ||= (await import('/src/game/winter/world/map.js')).route)(g.car.d.x, g.car.d.z, ...a); W.log.push(`road ${Math.round(d)} m, ${p.length} points: ${g.hud.goal.text}`); if (g.mayLeave) { const e = p.at(-1), f = p.at(-2) ?? [g.car.d.x, g.car.d.z], l = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1; if (g.running !== 'coffee') p.push([e[0] + ((e[0] - f[0]) / l) * 26, e[1] + ((e[1] - f[1]) / l) * 26]); } g.car.ai = { path: p, speed, i: 1, hold: 0 }; }
        if (g.mayLeave === null || g.mayLeave === undefined || g.mayLeave()) { if ((g.car.ai?.done || d < 13) && Math.abs(g.car.d.v) < 9) { const c = g.car; c.ai = null; c.d.v = 0; await g.leave().catch(() => {}); was = null; } } else if (d < 6 && g.car.ai) was = d < 5.6 ? was : was;
      } else { const p = g.hud.el.querySelector('.w-prompt:not([hidden])')?.textContent ?? ''; if (p && !/اركب|انزل/.test(p)) { g.act(); await W.sleep(300); } else if (g.dist(g.who, a) < 90) { g.put(g.who, a[0] + Math.random() - 0.5, a[1] + Math.random() - 0.5, 0); } else { const c = Object.values(g.cars).sort((x, y) => g.dist(g.who, [x.d.x, x.d.z]) - g.dist(g.who, [y.d.x, y.d.z]))[0]; g.put(g.who, c.d.x + Math.cos(c.d.yaw) * 1.7, c.d.z - Math.sin(c.d.yaw) * 1.7, 0); await g.enter(g.who, c.id, 'driver', { quick: true }); if (g.actors[g.mate()].follow) await g.enter(g.mate(), c.id, 'front', { quick: true }).catch(() => {}); was = null; } }
    }
  };
};
const trial = (id) => [async (p) => { await p.go((g, id) => { window.end = null; g.playTrial(id).then(() => (window.end = g.w.best[id === 'coffee' ? 'coffee' : `trial-${id}-normal`])); if (id === 'coffee') return void window.drive(9); (async () => { const { TRIALS } = await import('/src/game/winter/play/games.js'); await window.until(() => g.running && g.car && !g.busy && g.hud.goal, 30000); const p = TRIALS.find((t) => t.id === id).path(), a = p.at(-1), b = p.at(-2), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; p.push([a[0] + ((a[0] - b[0]) / l) * 30, a[1] + ((a[1] - b[1]) / l) * 30]); const c = g.car; c.ai = { path: p, speed: 15, i: 1, hold: 0 }; let still = 0, goal = ''; for (;;) { await window.sleep(80); if (!g.running) return; if (g.hud.goal && g.hud.goal.text !== goal) (goal = g.hud.goal.text, window.log.push(`${goal} at ${Math.round(c.d.x)},${Math.round(c.d.z)}`)); if (c.ai && Math.abs(c.d.v) < 0.5 && !c.ai.done) still++; else still = 0; if (still > 8) { still = 0; const k = c.ai; c.ai = null; for (let i = 0; i < 6; i++) { c.d.v = -5; await window.sleep(60); } k.i = Math.max(1, k.i - 1); c.ai = k; window.log.push('backed out'); } } })(); }, id); await p.until(() => window.end !== null); return p.go((g) => `result ${window.end}, free again: ${g.freeOn}`); }];
const trip = (id) => [async (p) => { await p.go((g, id) => { window.end = null; g.playTrip(id).then(() => (window.end = 1)); window.drive(18); }, id); await p.until(() => window.end !== null); const ok = await p.go((g, id) => g.w.trips[id] >= 1 && g.freeOn && g.actors.snooki.space === 'world' && g.actors[g.mate()].space === 'world', id); if (!ok) throw new Error('the trip did not count, or somebody was left behind'); return 'arrived, everybody back'; }];
const cook = (id) => [async (p) => {
  await p.go(async (g) => { await window.touch('door-in'); await window.until(() => g.indoors && !g.busy); await window.near('h-stove'); g.act(); await window.until(() => g.hud.sheets.childElementCount); });
  await p.go((g, id) => g.hud.sheets.querySelector(`[data-r="${id}"]`).click(), id);
  await p.go(async (g, id) => {
    const R = (await import('/src/game/winter/play/kitchen.js')).RECIPES.find((r) => r.id === id), S = () => g.hud.sheets.lastElementChild;
    for (const st of R.steps) {
      await window.until(() => S()?.querySelector('h3')?.textContent === st.t);
      if (st.k === 'pick') for (const t of st.want) S().querySelector(`[data-i="${t}"]`).click();
      else if (st.k === 'stir') { const r = S().querySelector('.w-ring i'); for (let i = 0; i < st.n; i++) { await window.until(() => parseFloat(r.style.scale) < 1.03 || parseFloat(r.style.scale) > 1.87); S().querySelector('.w-stage button').click(); await window.sleep(420); } } else { await window.until(() => parseFloat(S().querySelector('.w-glass i').style.height) >= st.at * 100 - 1); S().querySelector('.w-stage button').click(); }
      await window.until(() => S().querySelector('.w-stage > .w-b')); S().querySelector('.w-stage > .w-b').click(); await window.sleep(60);
    }
  }, id);
  await p.until(() => window.__w.game.w.meals[Object.keys(window.__w.game.w.meals)[0]] && !window.__w.game.busy);
  await p.shot(`cook-${id}`);
  return p.go((g, id) => `${g.w.meals[id]} stars, shared`, id);
}];
const TESTS = {
  village: trial('village'), sharafiya: trial('sharafiya'), mountain: trial('mountain'), coffee: trial('coffee'),
  morning: trip('morning'), dawn: trip('dawn'), rain: trip('rain'), lights: trip('lights'),
  cocoa: cook('cocoa'), kleicha: cook('kleicha'),
  ball: [async (p) => { await p.go(async (g) => { await window.touch('fetch'); await window.until(() => g.running === 'fetch'); for (let i = 0; i < 3; i++) { await window.until(() => g.hud.el.querySelector('.w-prompt:not([hidden])')?.textContent.includes('ارمي')); g.act(); await window.sleep(500); } }); await p.shot('ball'); await p.go(async (g) => { await window.until(() => g.hud.el.querySelector('.w-prompt:not([hidden])')?.textContent.includes('ارمي')); g.putAt('ryan', 'garden', 0, 28, 0); await window.until(() => g.freeOn); }); return p.go((g) => { if (g.w.dogs.fetch !== 3) throw new Error(`thrown ${g.w.dogs.fetch}`); return `3 thrown, ${g.w.best.fetch || 0} caught in the air`; }); }],
  // ── the living side ──
  phone: [async (p) => { await p.go(async (g) => {
    const S = () => g.hud.sheets.querySelector('.w-ph'), on = (q) => { const b = S()?.querySelector(q); if (!b) throw new Error(`not on the screen: ${q}`); b.click(); };
    g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy);
    g.w.done.includes('storm') || g.w.done.push('storm');
    await window.until(() => !g.hud.el.querySelector('.w-phb').hidden);
    g.hud.el.querySelector('.w-phb').click(); await window.until(S);
    for (const a of ['chats', 'people', 'notes', 'mission', 'memories', 'dreams', 'place', 'me', 'setup']) { on(`[data-go="${a}"]`); if (S().querySelector('.w-ph-body').textContent.trim().length < 8) throw new Error(`empty page: ${a}`); on('[data-back]'); }
    on('[data-go="notes"]'); if (!S().textContent.includes('الكراج مفتوح')) throw new Error('no notifications'); if (Notification.permission !== 'default' && Notification.permission !== 'denied') throw new Error('permission was asked for'); on('[data-back]');
    g.phone.write('ryan', 'تجربة'); on('[data-go="chats"]'); on('[data-chat="ryan"]'); on('[data-r="ok"]');
    await window.until(() => !g.phone.typing && g.w.phone.log.at(-1).w === 'ryan' && !g.w.phone.log.at(-1).me, 9000);
    window.said = g.w.phone.log.slice(-3).map((m) => m.t);
  }); await p.shot('phone'); return p.go((g) => { g.phone.close(); if (g.paused || g.busy) throw new Error('the world did not go on'); return `nine pages, a letter, an answer: ${window.said.join(' / ')}`; }); }],
  // the story answers what it wrote itself, and offers no field where it would answer her own words
  write: [async (p) => { await p.go(async (g) => { g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy); g.together = false; g.w.apart = true; g.apartNow(); g.time2(17, 'clear'); g.phone.open('contacts'); });
    await p.go((g) => { const S = g.hud.sheets.querySelector('.w-ph'); if (!S.textContent.includes('من الحچاية')) throw new Error('nobody says who is written'); for (const k of ['contacts', 'chats', 'people', 'album']) { S.querySelector('[data-back]').hidden || S.querySelector('[data-back]').click(); S.querySelector(`[data-go="${k}"]`).click(); if (S.querySelector('input, textarea')) throw new Error(`a field to write in on ${k}`); } S.querySelector('[data-back]').click(); S.querySelector('[data-go="chats"]').click(); S.querySelector('[data-chat="ryan"]').click(); if (S.querySelector('input, textarea')) throw new Error('a field to write in'); if ('say' in g.phone) throw new Error('something still answers typed words'); });
    await p.shot('write'); return p.go((g) => { g.phone.close(); return 'only written answers'; }); }],
  letters: [async (p) => p.go(async (g) => {
    g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy);
    g.together = false; g.w.apart = true; g.apartNow(); g.time2(9, null); g.settle(...g.SITES.school.gate); g.put('anji', ...g.SITES.school.gate, 0); g.w.phone.next = 0;
    await window.until(() => g.w.phone.log.length >= 1); const n = g.w.phone.log.length; await window.sleep(2500);
    if (g.w.phone.log.length > n + 1) throw new Error('they come too fast');
    const s = []; for (let d = 0; d < 6; d++) for (const h of [7.5, 12, 16, 20, 22]) { g.w.day = d; g.sky.setHour(h); g.w.phone.next = 0; const k = g.w.phone.log.length; await window.sleep(520); if (g.w.phone.log.length > k) s.push(g.w.phone.log.at(-1).t); const r = g.hud.el.querySelector('.w-call.is-in [data-a=""]'); if (r) r.click(); }
    const twice = s.filter((t, i) => s.indexOf(t) !== i); if (twice.length > 2) throw new Error(`said again: ${twice.join(' / ')}`);
    return `${s.length} letters over six days, ${twice.length} repeated; calls: ${g.w.phone.calls.map((c) => c.k).join(',') || 'none'}`;
  })],
  call: [async (p) => { await p.go(async (g) => {
    g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy);
    g.time2(16, 'clear'); g.together = false; g.w.apart = true; g.apartNow();
    if (g.dist('ryan', 'anji') < 60 && g.actors.ryan.space === 'world') throw new Error('he is still here');
    g.phone.open('people'); await window.until(() => g.hud.sheets.querySelector('[data-call="now"]') && !document.querySelector('.w-device.is-rising')); g.hud.sheets.querySelector('[data-call="now"]').click();
    const pick = async (t) => { await window.until(() => [...g.hud.el.querySelectorAll('.w-talk.is-choice:not([hidden]) .w-opt')].some((x) => x.textContent.includes(t))); [...g.hud.el.querySelectorAll('.w-opt')].find((x) => x.textContent.includes(t)).click(); };
    await pick('تعال يمي'); await window.until(() => g.moving === 'ryan'); let least = 1e9, most = 0, jump = 0, was = null, wd = 1e9, first = 0, car = false; const start = g.pos('ryan').join();
    const off = g.each(() => { const a = g.actors.ryan; if (a.space !== 'world') return; const q = g.pos('ryan'), d = g.dist('ryan', 'anji'); if (q.join() === start) return; first ||= d; most = Math.max(most, d); least = Math.min(least, d); car ||= Boolean(a.car); if (was && (d < 120 || wd < 120)) jump = Math.max(jump, Math.hypot(q[0] - was[0], q[1] - was[1])); was = q; wd = d; });
    window.trip = () => ({ least, most, jump, car, first }); await window.until(() => least < 60); window.offTrip = off;
  }); await p.shot('call-coming'); await p.go(async (g) => { await window.until(() => [...g.hud.el.querySelectorAll('.w-opt')].some((x) => x.textContent.includes('خليك وياي')) && !g.hud.el.querySelector('.w-talk').hidden && g.hud.el.querySelector('.w-talk').classList.contains('is-choice')); });
    await p.shot('call-there'); return p.go(async (g) => { [...g.hud.el.querySelectorAll('.w-opt')].find((x) => x.textContent.includes('خليك وياي')).click(); await window.until(() => g.together && !g.busy); const t = window.trip(); window.offTrip(); if (t.jump > 6) throw new Error(`he jumped ${t.jump.toFixed(1)} m in one step`); if (t.first < 70) throw new Error(`he came from nowhere, ${Math.round(t.first)} m away`); return `first seen ${Math.round(t.first)} m away, ${t.car ? 'by car' : 'on foot'}, biggest step ${t.jump.toFixed(2)} m, stayed`; }); }],
  apart: [async (p) => p.go(async (g) => {
    g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy);
    g.time2(16, 'clear'); g.toggleTogether(); await window.until(() => g.moving === 'ryan' || !g.together); await window.until(() => !g.moving && !g.together, 70000); await window.sleep(1200);
    const far = g.SITES.sharafiyaChurch.gate; g.settle(...far); g.put('anji', ...far, 0);
    const at = {}; for (const h of [3, 6.2, 7.6, 10, 14, 15.5, 17.5, 21]) { g.sky.setHour(h); await window.sleep(900); if (g.moving) await window.until(() => !g.moving); const a = g.actors.ryan; at[h] = a.space === 'away' ? g.plan().text : `${g.plan().text} (${Math.round(g.dist('ryan', g.plan().site))} m)`; if (a.space === 'world' && g.plan().at && g.dist('ryan', g.plan().site) > 40 && g.dist('ryan', 'anji') > 100) throw new Error(`at ${h} he should be at ${g.plan().site}`); }
    // wherever his day puts him, it is him she greets there, and not the stall or the bench beside him
    const taken = []; for (let h = 0; h < 24; h += 0.5) for (const day of [4, 5, 6]) { const was = [g.sky.state.hour, g.w.day]; g.sky.setHour(h); g.w.day = day; const q = g.plan(); [g.sky.state.hour, g.w.day] = was; if (!q.at) continue; const [px, pz] = g.spot(q.site, q.at[0], q.at[1]); for (const t of g.things.values()) { if (t.id === 'mate-f' || t.space !== 'world' || t.car) continue; const o = typeof t.at === 'function' ? t.at() : t.at; if (o && Math.hypot(o[0] - px, o[1] - pz) - (t.lean || 0) < 1.2) taken.push(`${q.id}/${t.id}`); } }
    if (taken.length) throw new Error(`contested: ${[...new Set(taken)].join(', ')}`);
    g.sky.setHour(14); await window.sleep(900); const [x, z] = g.pos('ryan'); g.settle(x, z); g.put('anji', x + 1.4, z + 1, Math.atan2(-1.4, -1)); g.settle(x, z);
    await window.sleep(1500);
    await window.until(() => /سلّم(ي)? على ريان/.test(g.hud.el.querySelector('.w-prompt:not([hidden])')?.textContent ?? '')); g.act();
    await window.until(() => [...g.hud.el.querySelectorAll('.w-talk.is-choice .w-opt')].some((x) => x.textContent.includes('نمشي سوة'))); [...g.hud.el.querySelectorAll('.w-opt')].find((x) => x.textContent.includes('نمشي سوة')).click();
    await window.until(() => g.together && !g.busy); return JSON.stringify(at);
  })],
  rest: [async (p) => { await p.go(async (g) => {
    g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy);
    g.w.dreams = ['lamps', 'road', 'garden', 'dogs']; g.time2(22, 'clear'); g.w.needs = { food: 0.15, sleep: 0.12, energy: 0.15 }; g.needsNow(); if (g.hud.el.querySelector('.w-needb').hidden) throw new Error('nothing says she is tired');
    const day = g.w.day; g.safe(g.rest('home')); await window.until(() => g.w.day === day + 1 && !g.asleep, 40000);
    if (g.w.needs.sleep < 0.9) throw new Error('not rested'); if (Math.abs(g.sky.state.hour - 7.2) > 0.4) throw new Error(`woke at ${g.sky.state.hour}`); if (g.dist('anji', 'anjiHome') > 25) throw new Error('not at her house'); if (g.busy) throw new Error('hands still tied');
    g.put('anji', ...g.SITES.work.gate, 0); g.settle(...g.SITES.work.gate); g.sky.setHour(9); while (g.date().off) g.w.day++;
  }); await p.go(async (g) => { await window.touch('shift'); await window.until(() => g.hud.el.querySelector('.w-talk.is-choice:not([hidden]) .w-opt')); const pick = () => g.hud.el.querySelector('.w-opt').click(); pick(); await window.until(() => g.w.picks.shift === g.w.day && g.hud.el.querySelector('.w-talk.is-choice:not([hidden]) .w-opt')); pick(); await window.until(() => !g.busy); if (g.sky.state.hour < 14) throw new Error('no day passed at work');
    const f = g.w.needs.food; const m = g.spot('market', -3.6, -4.7); g.put('anji', ...m, 0); g.settle(...m); await window.touch('bread'); await window.until(() => g.w.needs.food > f + 0.3);
    g.phone.callSarkis(); await window.until(() => g.w.phone.order); g.pass(0.6); await window.touch('order'); await window.until(() => !g.w.phone.order); });
    return 'slept a night, woke at seven at her house, worked a day, ate, ordered food and took it in'; }],
  ...Object.fromEntries(['lamps', 'road', 'garden', 'dogs', 'talk', 'echo', 'hope'].map((id) => [`dream-${id}`, [async (p) => {
    await p.go((g, id) => { window.end = null; const was = [g.who, ...g.pos(g.who)]; window.was = was; g.dreams.play(id).then((ok) => { window.end = ok ? 'dreamt' : 'woke'; }, (e) => { window.end = `error ${e.message}`; });
      window.bot = setInterval(() => { if (g.space.name !== 'dream') return; const o = g.hud.el.querySelector('.w-talk.is-choice:not([hidden]) .w-opt'); if (o) return o.click(); if (g.busy) return; const pr = g.hud.el.querySelector('.w-prompt:not([hidden])'); if (pr) return g.act(); let a = g.hud.goal?.at; if (typeof a === 'function') a = a(); const l = [...g.things.values()].filter((t) => t.id.startsWith('dream-')); const t = id === 'echo' ? l.find((x) => x.id === (window.door = window.door === undefined ? 0 : window.door + 0) && 0) ?? l[Math.min(l.length - 1, window.k = (window.k ?? -1) + 1)] : l[0]; if (!a && t) a = typeof t.at === 'function' ? t.at() : t.at; if (!a) return; const me = g.me, d = Math.hypot(a[0] - me.x, a[1] - me.z); if (d < 0.6) return; const k = Math.min(1, 1.6 / d); me.x += (a[0] - me.x) * k; me.z += (a[1] - me.z) * k; }, 220); }, id);
    await p.until(() => window.__w.game.space.name === 'dream' && window.__w.game.hud.goal); await new Promise((r) => setTimeout(r, 2200)); await p.shot(`dream-${id}`);
    await p.until(() => window.end !== null); await p.until(() => !window.__w.game.busy);
    return p.go((g, id) => { clearInterval(window.bot); if (window.end !== 'dreamt') throw new Error(window.end); if (!g.w.dreams.includes(id)) throw new Error('not in the journal'); if (g.indoors || g.dist(g.who, window.was.slice(1)) > 3 || g.who !== window.was[0]) throw new Error('did not wake where she slept'); if (g.sky.dream) throw new Error('the light of the dream stayed'); return 'dreamt to its end, woke where she was'; }, id);
  }]])),
  // ── stopping and leaving at the worst moment ──
  stops: [async (p) => p.go(async (g) => {
    const free = (why) => { if (g.busy || g.cinema || g.paused) throw new Error(`${why}: hands tied (${g.busy}, ${g.cinema}, ${g.paused})`); if (g.hud.el.classList.contains('has-bars')) throw new Error(`${why}: bars left on`); };
    const press = (q) => { const b = g.hud.sheets.querySelector(q); if (!b) throw new Error(`not in the menu: ${q}`); b.click(); }, choice = () => g.hud.el.querySelector('.w-talk.is-choice:not([hidden]) .w-opt');
    window.auto = false;
    await window.touch('train-snooki'); await window.until(choice); g.menu.pause(); press('[data-p="again"]'); await window.until(() => g.freeOn && !g.running); await window.sleep(900); free('a choice');
    const c = g.choose(['واحد', 'اثنين']); await window.until(choice); choice().click(); await c; await window.sleep(200); free('the next talk');
    // under a title card
    g.playTrip('morning'); await window.until(() => g.hud.el.querySelector('.w-card.is-on')); g.menu.pause(); press('[data-p="again"]'); await window.until(() => g.freeOn && !g.running); await window.sleep(3600);
    if (g.running || !g.freeOn || g.w.trips.morning || g.hud.el.querySelector('.w-card.is-on')) throw new Error('the trip went on by itself'); free('a card');
    // a chapter's card, and out to the main menu
    const done = g.w.done.length; g.story.from('storm'); await window.until(() => g.hud.el.querySelector('.w-card.is-on')); g.menu.open(); await window.sleep(3600);
    if (g.running || !g.inMenu || g.w.done.length !== done || !g.hud.el.querySelector('.w-talk').hidden || g.busy !== 1) throw new Error(`the chapter plays behind the menu (${g.running}, ${g.busy})`);
    window.auto = true; return 'a choice, a trip card and a chapter card, each stopped for good';
  })],
  place: [async (p) => p.go(async (g) => {
    g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy); g.together = false; g.w.apart = true; g.apartNow();
    const far = g.SITES.sharafiyaChurch.road; await g.enter('anji', 'hers', 'driver', { quick: true }); g.putCar('hers', ...far, 0.4); g.settle(...far); await window.sleep(300);
    const near = (q, why, r = 9) => { const d = Math.hypot(q[0] - far[0], q[1] - far[1]); if (!(d < r)) throw new Error(`${why}: ${Math.round(d)} m from the car`); };
    g.save(); near(g.w.at.anji, 'saved at the wheel');
    // the opening menu poses people; a note written there must not become her place
    g.menu.open(); await window.sleep(300); const was = JSON.stringify([g.w.at, g.w.who, g.w.hour]); g.saveNow(); if (JSON.stringify([g.w.at, g.w.who, g.w.hour]) !== was) throw new Error('the menu saved its own picture');
    g.hud.el.querySelector('[data-m="explore"]').click(); await window.until(() => g.freeOn && !g.busy); if (g.who !== 'anji') throw new Error('somebody else woke up'); near(g.pos('anji'), 'after coming back'); near([g.cars.hers.d.x, g.cars.hers.d.z], 'the car');
    // a sleep and a dream that begin at the wheel
    g.settle(...far); await g.enter('anji', 'hers', 'driver', { quick: true }); g.putCar('hers', far[0], far[1] + 3, 0.4); g.dreams.play('lamps').catch(() => {}); await window.until(() => g.space.name === 'dream' && !g.busy); g.dreams.wake(); await window.until(() => !g.indoors && !g.busy && !g.dreams.on); near(g.pos('anji'), 'after the dream', 14);
    await g.enter('anji', 'hers', 'driver', { quick: true }); g.time2(14, null); g.safe(g.rest('home')); await window.until(() => g.asleep); await window.until(() => !g.asleep && !g.busy);
    if (g.car || g.controls.driving || g.hud.el.classList.contains('is-driving')) throw new Error('still at the wheel after a rest'); if (g.dist('anji', 'anjiHome') > 25) throw new Error('the button said home');
    return 'saved, continued, dreamt and rested from the driver\'s seat';
  })],
  ways: [async (p) => p.go(async (g) => {
    g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy); g.time2(16, 'clear');
    const pick = async (t) => { const l = () => [...g.hud.el.querySelectorAll('.w-talk.is-choice:not([hidden]) .w-opt')].find((x) => x.textContent.includes(t)); await window.until(l); l().click(); };
    // he is in her car: he gets out and goes, and she can still drive
    await g.enter('anji', 'hers', 'driver', { quick: true }); await g.enter('ryan', 'hers', 'front', { quick: true });
    g.phone.meet('market'); if (!g.together || !g.actors.ryan.car) throw new Error('sent away while he sits beside her'); g.way = null;
    g.safe(g.part()); await window.until(() => !g.actors.ryan.car || g.actors.ryan.seat === 'driver', 15000); await window.until(() => !g.moving && !g.together, 90000);
    if (g.car !== g.cars.hers || !g.cars.hers.d.on) throw new Error('her engine went with him'); await g.leave('anji');
    // called to the garden; she goes in before he is there
    g.settle(...g.SITES.garden.gate); await window.touch('door-in'); await window.until(() => g.indoors && !g.busy); await g.goOutside(); await window.until(() => !g.indoors && !g.busy);
    g.apartNow(); g.phone.open('people'); await window.until(() => g.hud.sheets.querySelector('[data-call="now"]') && !document.querySelector('.w-device.is-rising')); g.hud.sheets.querySelector('[data-call="now"]').click(); await pick('تعال يمي'); await window.until(() => g.moving === 'ryan' && g.actors.ryan.car);
    await window.touch('door-in'); await window.until(() => g.indoors && !g.busy); await window.sleep(5000); if (g.actors.ryan.goal && Math.abs(g.actors.ryan.goal.x) > 8000) throw new Error('he walks to a room that is not on the map');
    await g.goOutside(); await window.until(() => [...g.hud.el.querySelectorAll('.w-opt')].some((x) => x.textContent.includes('خليك وياي')) && g.hud.el.querySelector('.w-talk').classList.contains('is-choice'), 60000);
    if (g.dist('ryan', 'anji') > 5) throw new Error(`he talks from ${Math.round(g.dist('ryan', 'anji'))} m`); await pick('أكمل وحدي'); await window.until(() => !g.moving && !g.busy, 90000);
    return 'out of her car, in at her door, and beside her in the end';
  })],
  ask: [async (p) => p.go(async (g) => {
    g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy); g.together = false; g.w.apart = true; g.time2(15.4, 'clear'); g.w.day = 4; g.w.hunt.step = 1; g.apartNow();
    const l = (t) => [...g.hud.el.querySelectorAll('.w-talk.is-choice:not([hidden]) .w-opt')].find((x) => x.textContent.includes(t)), pick = async (t) => { await window.until(() => l(t)); l(t).click(); };
    // seen from near, he is walking his dog
    const [x, z] = g.pos('ryan'); g.settle(x, z); g.put('anji', x + 14, z + 9, 0); g.settle(x, z); let far = 0; const off = g.each(() => { const q = g.pos('ryan'); far = Math.max(far, Math.hypot(q[0] - x, q[1] - z)); }); await window.sleep(5000); off(); if (g.plan().id !== 'dogs' || far < 2.5) throw new Error(`he stands like a post (${g.plan().id}, ${far.toFixed(1)} m)`);
    window.log.length = 0; g.phone.open('people'); await window.until(() => g.hud.sheets.querySelector('[data-call="now"]') && !document.querySelector('.w-device.is-rising')); g.hud.sheets.querySelector('[data-call="now"]').click(); await pick('عالگة بشغلة'); await window.until(() => l('وصلت الفكرة')); if (g.moving) throw new Error('came without being asked'); await pick('أوضح شوية'); await window.until(() => l('وصلت الفكرة')); await pick('تعال نشوفها سوة'); await window.until(() => g.moving === 'ryan'); if (!g.way) throw new Error('no way there');
    await window.until(() => l('خليك وياي'), 90000); await pick('خليك وياي'); await window.until(() => g.together && !g.busy);
    const b = g.spot('church', 8.4, 3.4); g.settle(...b); g.put('anji', ...b, 0); g.put('ryan', b[0] + 1.5, b[1], 0); await window.until(() => g.things.has('hunt-bells')); g.act; g.things.get('hunt-bells').act(); await window.until(() => g.hud.sheets.querySelector('[data-b]'));
    const S = g.hud.sheets, say = () => S.querySelector('.w-say').textContent; S.querySelector('[data-b="2"]').click(); S.querySelector('[data-b="0"]').click(); if (!say().includes('أغلظ من اللي قبله')) throw new Error(`he said nothing: ${say()}`); const heard = say(); S.querySelector('[data-b="3"]').click(); S.querySelector('[data-b="1"]').click(); await window.until(() => g.hud.sheets.querySelector('.w-paper')); g.hud.sheets.querySelector('[data-v]').click(); await window.until(() => g.w.hunt.step === 2);
    // the last evening of the year, begun from his letter
    g.w.done = ['dawn', 'market', 'jojo', 'storm', 'count', 'weight', 'here', 'feast']; return `${heard} | ${window.log.filter((t) => t.startsWith('ريان')).slice(0, 4).join(' / ')}`;
  })],
  wake: [async (p) => p.go(async (g) => { g.dreams.play('garden').then((ok) => (window.end = ok)); await window.until(() => g.space.name === 'dream' && !g.busy && g.hud.goal); await window.sleep(900); g.menu.pause(); g.hud.sheets.querySelector('[data-p="wake"]').click(); await window.until(() => window.end !== undefined && !g.busy); if (window.end || g.w.dreams.length || g.indoors) throw new Error('waking went wrong'); if ([...g.things.keys()].some((k) => k.startsWith('dream-'))) throw new Error('things of the dream stayed');
    g.dreams.play('road').catch(() => {}); await window.until(() => g.space.name === 'dream' && !g.busy && g.hud.goal); g.menu.open(); await window.sleep(1600); if (g.indoors || g.sky.dream || g.hud.el.classList.contains('is-dream')) throw new Error('the menu opened inside the dream'); if (g.hud.el.querySelector('.w-fade').classList.contains('is-on')) throw new Error('black screen'); return 'woke by herself; left a dream for the menu, nothing stayed'; })],
  help: [async (p) => p.go(async (g) => { g.way = { name: 'السوگ', at: g.SITES.market.gate }; g.freeGoal(); const d0 = g.dist(g.who, 'market'); g.controls.fire('hint'); await window.until(() => g.hud.sheets.querySelector('[data-l="1"]')); g.hud.sheets.querySelector('[data-l="1"]').click(); const t = g.hud.sheets.querySelector('.w-say').textContent; if (t.length < 10) throw new Error('no hint'); if (g.dist(g.who, 'market') !== d0) throw new Error('moved without being asked'); g.hud.sheets.querySelector('[data-l="3"]').click(); await window.until(() => g.dist(g.who, g.SITES.market.gate) < 8 && !g.busy); return `hint, then together: ${Math.round(d0)} m → ${Math.round(g.dist(g.who, g.SITES.market.gate))} m`; })],
  neighbour: [async (p) => p.go(async (g) => { g.w.done = ['dawn']; g.refresh(); g.time2(10, 'after'); await window.until(() => g.actors.jojo?.space === 'world'); const opt = async (i) => { await window.until(() => g.hud.el.querySelector('.w-talk.is-choice:not([hidden]) .w-opt')); g.hud.el.querySelectorAll('.w-opt')[i].click(); };
    await window.touch('jojo-f'); await opt(0); await window.until(() => !g.busy && g.w.seen.some((x) => x.startsWith('n-'))); g.w.done = g.story.SCENES.map((s) => s.id); g.w.seen = g.w.seen.filter((x) => x !== 'jojo-told'); g.switchTo('anji'); await window.until(() => g.who === 'anji' && !g.busy); await window.touch('jojo-f'); await opt(0); const pick = setInterval(() => { const o = g.hud.el.querySelector('.w-talk.is-choice:not([hidden]) .w-opt'); if (o) o.click(); }, 300); await window.until(() => g.w.seen.includes('jojo-told') && !g.busy, 60000); clearInterval(pick); return 'news that does not hold, and the talk she had put off'; })],
  roadside: [async (p) => { await p.go(async (g) => { g.w.done = ['dawn', 'back', 'storm', 'count', 'jojo']; g.time2(10, 'after'); await window.touchCar?.(); const c = g.cars[g.w.ride] ?? g.cars.zefiro; const { along, way } = await import('/src/game/winter/story/kit.js'); const [x, z, yaw] = along(way('market', 'telskofChurch'), 900); g.settle(x, z); g.putCar(c.id, x, z, yaw); await g.enter(g.who, c.id, 'driver', { quick: true }); await g.events.stuck(); if (!g.events.road?.on) throw new Error('nobody by the road'); const v = g.cars.van.d, d = Math.hypot(v.x - c.d.x, v.z - c.d.z); if (d < 140) throw new Error(`it appeared ${Math.round(d)} m away`); window.d = d; await g.leave(); g.put(g.who, v.x - Math.sin(v.yaw) * 2.8, v.z - Math.cos(v.yaw) * 2.8, v.yaw); g.settle(v.x, v.z); }); await p.wait(900); await p.shot('roadside');
    return p.go(async (g) => { for (let i = 0; i < 3; i++) { await window.touch('road-help'); await window.until(() => g.events.road?.pushed === i + 1 && !g.busy); } await window.until(() => !g.events.road, 45000); if (g.cars.van || g.actors.salam) throw new Error('they stayed in the world'); if (g.busy) throw new Error('hands tied'); return `van ${Math.round(window.d)} m ahead, pushed out, driven off and gone`; }); }],
  finds: [async (p) => p.go(async (g) => { const n = () => g.w.seen.filter((x) => x.startsWith('find-')).length; g.digsAt = 0; const [x, z] = g.spot('garden', 0, 6); g.put(g.who, x, z, 0); await g.events.digs('husky'); if (!g.events.find) throw new Error('nothing found'); await window.touch('find'); await window.until(() => n() === 1 && !g.events.find && !g.busy); await window.until(() => g.actors.husky.follow || g.dist('husky', g.who) < 5); g.events.digs('snooki'); await window.until(() => g.events.find?.till); g.play(async () => {}, 'x'); await window.until(() => g.freeOn && !g.busy); if (g.events.find || g.things.has('find')) throw new Error('it stayed after the world changed');
    g.w.done = ['dawn', 'back', 'market']; const m = g.spot('market', 0, 4); g.put(g.who, ...m, 0); g.settle(...m); const s = setInterval(() => { g.me.v = 1; }, 5); await window.until(() => g.w.seen.some((x) => x.startsWith('echo-market'))); clearInterval(s); return `${n()} find kept, one left alone, and the market remembered`; })],
  tricks: [async (p) => { await p.go(async (g) => {
    const seen = []; const o = g.hud.place; g.hud.place = (t, b) => { seen.push(t); o.call(g.hud, t, b); };
    await window.touch('train-husky');
    for (let n = 2; n <= 4; n++) { for (let i = 0; i < n; i++) { await window.until(() => g.hud.el.querySelector('.w-talk.is-choice:not([hidden]) .w-opt') && g.hud.el.querySelector('.w-line p').textContent.includes(['١', '٢', '٣', '٤', '٥'][i] + ' من')); if (i === 0) window.seq = seen.splice(-n); const want = n === 4 ? '' : window.seq[i]; const b = [...g.hud.el.querySelectorAll('.w-opt')].find((x) => (want ? x.textContent === want : x.textContent !== window.seq[0])); b.click(); if (n === 4) break; await window.sleep(200); } }
    await window.until(() => [...g.hud.el.querySelectorAll('.w-opt')].some((x) => x.textContent === 'يكفي لليوم')); [...g.hud.el.querySelectorAll('.w-opt')].find((x) => x.textContent === 'يكفي لليوم').click(); await window.until(() => g.freeOn);
  }); await p.shot('tricks'); return p.go((g) => { if (g.w.best['train-husky'] !== 3) throw new Error(`best ${g.w.best['train-husky']}`); return 'three in order, then a wrong one was caught'; }); }],
  hunt: [async (p) => { await p.go(async (g) => {
    const S = () => g.hud.sheets.lastElementChild, read = async () => { await window.until(() => S()?.querySelector('.w-paper') && S().querySelector('[data-v]')); S().querySelector('[data-v]').click(); await window.sleep(150); };
    await window.touch('hunt-note'); await read();
    await window.touch('hunt-bells'); await window.until(() => S()?.querySelector('[data-b]')); for (const b of [0, 1, 2, 0, 3, 1]) { S().querySelector(`[data-b="${b}"]`).click(); await window.sleep(60); } await read();
    await window.touch('hunt-code'); await window.until(() => S()?.querySelector('[data-o]')); S().querySelector('[data-o]').click(); if (!S().querySelector('.w-say').textContent) throw new Error('a wrong code said nothing'); for (const [i, n] of [4, 2, 5].entries()) for (let k = 0; k < n; k++) S().querySelector(`[data-d="${i}"][data-k="1"]`).click(); S().querySelector('[data-o]').click(); await read();
    await window.touch('hunt-door'); await read(); await window.until(() => g.w.hunt.done);
  }); return p.go((g) => { if (!g.w.items.includes('musicbox')) throw new Error('no box'); return 'four steps, music box found'; }); }],
  garage: [async (p) => {
    const err = await p.go(async (g) => {
      const S = () => g.hud.sheets.lastElementChild, B = (k) => S().querySelector(`[data-g="${k}"]`), must = (v, t) => { if (!v) throw new Error(t); };
      await window.touch('garage-in'); await window.until(() => g.garage.open && !g.busy);
      const all = ['zefiro', 'gtr', 'lambo', 'rav4', 'hilux', 'navara'];
      for (const id of all) must(g.cars[`show:${id}`]?.root.visible, `${id} is not standing in the garage`);
      for (const id of all) {
        const c = g.cars[`show:${id}`], before = [c.d.x, c.d.z];
        await window.touch(`g-${id}`); await window.until(() => S()?.querySelector('.w-bay'));
        must(S().querySelectorAll('.w-spec i').length === 5 && [...S().querySelectorAll('dd')].every((d) => !/NaN|undefined/.test(d.textContent)), `${id}: figures`);
        const door = c.m.doors.driver, was = door.to;
        B('doors').click(); await window.until(() => c.m.doors.driver.to !== was); await window.until(() => c.m.doors.driver.at > 0.9); B('doors').click();
        B('engine').click(); await window.sleep(250); must(c.d.on && c.d.rpm > 400, `${id}: engine ${c.d.rpm}`); const idle = c.d.rpm; B('rev').click(); await window.until(() => c.d.rpm > idle * 1.6, 5000); B('engine').click(); await window.until(() => c.d.rpm < 200, 8000);
        B('lamps').click(); must(c.lamps, `${id}: lights`); B('lamps').click();
        const hue = [...S().querySelectorAll('[data-c]')].at(-1); const h = hue.dataset.c; hue.click(); must(g.w.colour[id] === h && S().querySelector(`[data-c="${h}"]`).classList.contains('is-on'), `${id}: colour`);
        S().querySelector('[data-rim="bronze"]').click(); S().querySelector('[data-seam="blue"]').click(); must(g.w.look[id].rim === 'bronze' && g.w.look[id].seam === 'blue', `${id}: looks`);
        const cmp = S().querySelector('[data-cmp]'); cmp.value = id === 'gtr' ? 'hilux' : 'gtr'; cmp.dispatchEvent(new Event('change', { bubbles: true })); must(S().querySelectorAll('.w-spec u').length === 5, `${id}: comparison`);
        B('sit').click(); await window.until(() => g.me.car === c && B('view')); B('view').click(); await window.sleep(120); B('sit').click(); await window.until(() => !g.me.car && B('doors'));
        must(Math.hypot(c.d.x - before[0], c.d.z - before[1]) < 0.01, `${id} moved on show`);
        if (id === 'navara') { B('mine').click(); must(g.w.ride === 'navara', 'choice'); }
        B('x').click(); await window.until(() => !S());
      }
      g.cam.recentre(0.5);
    }).catch((e) => e.message);
    await p.shot('garage'); if (err) throw new Error(err);
    await p.go(async (g) => { await window.touch('g-navara'); await window.sleep(900); }); await p.shot('garage-panel');
    await p.page.setViewportSize({ width: 390, height: 780 }); await p.wait(900); await p.shot('garage-phone'); await p.page.setViewportSize({ width: 640, height: 360 });
    await p.go(async (g) => { g.hud.sheets.querySelector('[data-g="x"]').click(); await window.sleep(200); await window.touch('g-out'); await window.until(() => !g.garage.open && !g.busy); });
    await p.wait(500); await p.shot('garage-out');
    return p.go((g) => { if (Object.keys(g.cars).some((k) => k.startsWith('show:'))) throw new Error('show cars were left loaded'); if (!g.cars.navara?.root.visible || g.cars.zefiro.root.visible) throw new Error('the chosen car is not the one outside'); return 'six opened, heard, dressed, sat in and compared; the Navara waits outside'; });
  }],
  fleet: [async (p) => {
    const got = [];
    for (const id of ['navara', 'hilux', 'rav4', 'gtr', 'lambo', 'zefiro']) {
      got.push(await p.go(async (g, id) => {
        g.dogFollow('snooki'); g.dogFollow('husky');
        if (g.me.car) { g.car.d.v = 0; await g.leave(); await window.sleep(200); }
        g.garage.driveOut(id); await window.until(() => g.me.car?.id === id && !g.busy);
        const c = g.car, a = [c.d.x, c.d.z], riders = c.riders.length, names = c.riders.join();
        const read = g.controls.read; g.controls.read = () => ({ ...read(), gas: 1 });
        await window.sleep(700); const v = c.d.v; g.controls.read = () => ({ ...read(), brake: 1 }); await window.until(() => Math.abs(c.d.v) < 1, 8000).finally(() => { g.controls.read = read; });
        if (v < 3) throw new Error(`${id} only reached ${v}`);
        const far = Math.hypot(c.d.x - a[0], c.d.z - a[1]);
        if (far < 4) throw new Error(`${id} went ${far} m`);
        c.d.v = 0; g.park(id, 'garden', { shift: 9 }); await g.leave(); await window.sleep(250);
        if (c.m.doors.driver.to) throw new Error(`${id}: door left open`);
        const seats = { lambo: 1 }[id] ?? 3; // beside the driver if (riders !== seats) throw new Error(`${id} carried ${names} ${JSON.stringify(['snooki', 'husky'].map((d) => [g.actors[d].follow, g.actors[d].waits, g.actors[d].space, g.dist(d, id)]))} together ${g.together} free ${g.freeOn}`);
        await window.sleep(400); if (id === 'lambo' && (!g.actors.snooki.follow || g.actors.snooki.waits)) throw new Error('the dog was left sitting');
        await g.enter(g.who, id, 'driver', { quick: true }); await window.sleep(500);
        return `${id} ${Math.round(far)} m`;
      }, id));
      await p.shot(`out-${id}`);
    }
    return got.join(', ');
  }],
  home: [async (p) => {
    await p.go(async (g) => {
      const S = () => g.hud.sheets.lastElementChild;
      await window.touch('door-in'); await window.until(() => g.indoors && !g.busy);
      await window.touch('h-tree'); await window.until(() => S()?.querySelector('[data-k]')); const ks = [...new Set([...S().querySelectorAll('[data-k]')].map((b) => b.dataset.k))]; for (const k of ks) { const b = [...S().querySelectorAll(`[data-k="${k}"]`)].filter((x) => x.dataset.v); b[0].click(); } S().querySelector('[data-x]').click(); await window.sleep(200);
      for (const who of [0, 1, 2, 3]) { await window.touch('h-gifts'); await window.until(() => S()?.querySelector('[data-v]')); [...S().querySelectorAll('[data-v]')][who].click(); for (let i = 0; i < 2; i++) { await window.until(() => g.hud.el.querySelector('.w-talk.is-choice:not([hidden]) .w-opt')); g.hud.el.querySelectorAll('.w-opt')[who % 3].click(); await window.sleep(150); } await window.until(() => !g.busy); }
    });
    await p.go((g) => { g.put('ryan', g.house.X - 2.2, g.house.Z + 1.6, -1.4); g.cam.recentre(-1.5); }); await p.wait(900); await p.shot('home-dressed');
    await p.go(async (g) => { await window.touch('h-gifts'); await window.until(() => g.w.gifts.opened && !g.busy); await window.touch('h-sofa'); await window.until(() => g.hud.el.querySelector('.w-prompt:not([hidden])')?.textContent.includes('گوم'), 15000); await window.sleep(1500); });
    await p.shot('home-sofa');
    await p.go(async (g) => { g.act(); await window.until(() => !g.busy); await window.touch('h-music'); await window.until(() => g.hud.el.querySelector('.w-opt')); g.hud.el.querySelector('.w-opt').click(); await window.until(() => !g.busy); await window.touch('h-beds'); await window.until(() => g.hud.el.querySelector('.w-opt')); g.hud.el.querySelector('.w-opt').click(); await window.sleep(200); await window.until(() => g.hud.el.querySelector('.w-talk:not([hidden]) .w-opt')); g.hud.el.querySelector('.w-opt').click(); await window.until(() => !g.busy); await window.sleep(2500); });
    await p.shot('home-beds');
    await p.go(async (g) => { await window.sleep(2500); await window.touch('h-out'); await window.until(() => !g.indoors && !g.busy); }); await p.wait(700); await p.shot('home-out');
    return p.go((g) => `${Object.values(g.w.home).filter(Boolean).length} corners dressed, gifts wrapped and opened, outside again`);
  }],
  seats: [async (p) => { const n = await p.go(async (g) => { let n = 0; for (const id of [...g.things.keys()].filter((k) => k.startsWith('seat-'))) { const t = g.things.get(id), a = typeof t.at === 'function' ? t.at() : t.at; g.put('ryan', a[0], a[1], 0); g.put('anji', a[0] + 1.2, a[1] + 0.4, 0); g.settle(a[0], a[1]); await window.touch(id); await window.until(() => g.hud.el.querySelector('.w-prompt:not([hidden])')?.textContent.includes('گوم'), 25000); g.act(); await window.until(() => !g.busy); n++; } return n; }); await p.shot('seat'); return p.go((g, n) => `${n} seats, ${g.w.seen.length} talks heard`, n); }],
  things: [async (p) => { return p.go(async (g) => {
    const bad = [], { pushOut } = await import('/src/game/winter/engine/collide.js');
    for (const t of [...g.things.values()]) { if (t.space === 'home' || /^car/.test(t.id)) continue; const a = typeof t.at === 'function' ? t.at() : t.at; if (!a) continue; g.put('ryan', a[0], a[1], 0); g.settle(a[0], a[1]); await window.sleep(170); const [x, z] = g.pos('ryan'), d = Math.hypot(x - a[0], z - a[1]); if (d > (t.r ?? 2) - 0.15) bad.push(`${t.id} pushed ${d.toFixed(1)} of ${t.r}`); }
    void pushOut; if (bad.length) throw new Error(bad.join(', ')); return `${g.things.size} things, all within reach`;
  }); }],
  photo: [async (p) => { await p.go(async (g) => { g.putAt('ryan', 'garden', 0, 10, 0); g.put('anji', ...g.spot('garden', 1, 10), 0); g.time2(12, 'snow'); await window.sleep(500); g.photo(true); await window.sleep(700); g.cam.state.yaw += Math.PI; await window.sleep(900); }); await p.shot('photo-mode'); return p.go(async (g) => { g.hud.el.querySelector('.w-shotui [data-s]').click(); await window.sleep(200); g.hud.el.querySelector('.w-shotui [data-x]').click(); if (!g.album().length || !g.album()[0].src.startsWith('data:image/jpeg')) throw new Error('no photograph'); if (g.photoing) throw new Error('still in the camera'); return `kept, ${g.w.shots.join('+') || 'no subject'}, ${Math.round(g.album()[0].src.length / 1024)} KB`; }); }],
  keep: [async (p) => {
    await p.go(async (g) => { g.w.notes.push('ملاحظة'); g.w.colour.hers = '#4f6b52'; g.w.home.tree = 'classic'; g.w.done = ['dawn', 'back']; g.putAt('ryan', 'market', 0, 12, 1); await window.sleep(300); if (!g.save()) throw new Error('not saved'); });
    await p.page.goto(p.url + 'dev/winter.html?tier=low&keep=1'); await p.page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
    const has = await p.page.evaluate(() => Boolean(document.querySelector('[data-m="continue"]'))); if (!has) throw new Error('no way to continue');
    await p.page.evaluate(() => { const g = window.__w.game; g.w.free = true; document.querySelector('[data-m="continue"]').click(); }); await p.wait(3000);
    return p.page.evaluate(() => { const g = window.__w.game, d = g.dist('ryan', 'market'); if (d > 40 || g.w.notes[0] !== 'ملاحظة' || g.w.home.tree !== 'classic') throw new Error(`came back wrong: ${d}`); return `back where they were (${Math.round(d)} m from the market), notes, colours and tree kept`; });
  }],
  leave: [async (p) => { const r = await p.go(async (g) => { const R = g.stage.renderer; window.__R = R; await window.sleep(300); g.exit(); await window.sleep(400); return { canvas: document.querySelectorAll('.w-canvas').length, lost: R.getContext().isContextLost(), game: window.__w.game }; }); if (r.canvas || !r.lost || r.game) throw new Error(JSON.stringify(r)); return 'renderer, canvas and context all given back'; }],
};
const list = which ? which.split(',') : Object.keys(TESTS), results = {}, queue = [...list];
await Promise.all(Array.from({ length: JOBS }, async () => {
  while (queue.length) {
    const id = queue.shift(), t0 = Date.now(), errs = [];
    const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(`${e.message} ${(e.stack || '').split('\n').slice(1, 3).join('|')}`)); page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text().slice(0, 400)); });
    const url = process.env.BASE || 'http://localhost:5391/';
    const road = ROADS.includes(id), most = road ? LIMIT * 4 : LIMIT; let over = false;
    const p = { page, url, wait: (ms) => page.waitForTimeout(ms), shot: (n) => page.screenshot({ path: `${out}/a-${n}.png` }), go: (f, a) => page.evaluate(`(async()=>(${f})(window.__w.game,${JSON.stringify(a ?? null)}))()`), until: (f) => page.waitForFunction(f, null, { timeout: most * 1000, polling: 150 }) };
    let r;
    try {
      await page.goto(`${url}dev/winter.html?tier=low${id === 'keep' ? '&keep=1' : ''}${process.env.SELF ? `&self=${process.env.SELF}` : ''}`); await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
      await page.evaluate(`(${setup})(${id === 'photo' || id === 'things' ? 1 : TESTS[id].length && road ? SPEED * 2.5 : SPEED})`);
      await page.evaluate(() => { const g = window.__w.game; g.w.done = ['dawn']; g.menu.close(); return g.free({ from: 'menu' }); }); await page.waitForTimeout(700);
      const clock = () => page.evaluate(() => window.__w.game.time), from = road ? await clock() : 0;
      const tooLong = (async () => { while (!over) { await new Promise((ok) => setTimeout(ok, 1000)); const played = road && !over ? (await clock().catch(() => from)) - from : 0; if (played > PLAY) throw new Error(`over ${PLAY} s of play`); if (Date.now() - t0 > most * 1000 + 60000) return; } })();
      const text = await Promise.race([TESTS[id][0](p), tooLong.then(() => new Promise(() => {})), new Promise((_, no) => setTimeout(() => no(new Error(`over ${most} s`)), most * 1000))]);
      r = `ok   ${id}: ${text}${road ? `, ${Math.round((await clock()) - from)} s of play` : ''}`;
    } catch (e) { r = `FAIL ${id}: ${e.message.split('\n')[0].slice(0, 700)}\n     last: ${(await page.evaluate(() => [...(window.log || []).slice(-4), window.__w.game?.hud.goal?.text, window.__w.game?.car?.d.v].join(' | ')).catch(() => ''))}`; await p.shot(`fail-${id}`).catch(() => {}); }
    over = true;
    const own = await page.evaluate(() => { const g = window.__w.game; return !g || !g.self || (g.who === g.self && g.lead === g.who) ? '' : `${g.self}'s device was left with ${g.who}, lead ${g.lead}`; }).catch(() => ''); if (own) errs.push(own);
    if (errs.length) r = r.replace(/^ok  /, 'FAIL') + `\n     ${[...new Set(errs)].slice(0, 3).join('\n     ')}`;
    results[id] = `${r} (${Math.round((Date.now() - t0) / 1000)} s)`; await ctx.close();
  }
}));
for (const id of list) console.log(results[id]);
const bad = Object.values(results).filter((r) => r.startsWith('FAIL')).length;
console.log(bad ? `${bad} failed` : 'all activities finished'); await browser.close(); process.exit(bad ? 1 : 0);
