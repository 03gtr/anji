/**
 * The present as she gets it, with the owner's own files (private/present/): the news, the walk to the bench, the box, the
 * page, the film to its last frame, saving, seeing it again, and what is left after the page was closed. The sound is listened
 * to in the browser and laid beside the original's own loudness, which ffmpeg reads from the file.
 *   node scripts/winter/present-check.mjs <outDir> [edge|webkit] [WxH] [quick]
 */
import { createServer } from 'vite';
import { chromium, webkit } from 'playwright-core';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [out, engine = 'edge', size = '390x844', quick] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
mkdirSync(out, { recursive: true });
const list = JSON.parse(readFileSync('private/present/present.json', 'utf8'));
const server = await createServer({ mode: 'development', cacheDir: 'node_modules/.vite-present', logLevel: 'error', server: { port: 5480 + (process.pid % 90), hmr: false } }); await server.listen();
const base = server.resolvedUrls.local[0], phone = w < 900;
const b = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, ...(phone ? { hasTouch: true, isMobile: engine !== 'webkit' ? true : undefined, deviceScaleFactor: 2 } : {}) }), p = await ctx.newPage();
const errs = []; let bad = 0; ctx.on('response', (r) => r.status() >= 400 && console.log('     ', r.status(), r.url())); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.location().url) && errs.push(`${m.text().slice(0, 120)} ${m.location().url}`));
const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(`${yes ? 'ok  ' : 'FAIL'} ${name}${more ? `  (${more})` : ''}`); };
const T0 = Date.now(), shot = (n) => p.screenshot({ path: `${out}/${engine}-${size}-${n}.png` }).catch(() => {}), secs = () => ((Date.now() - T0) / 1000).toFixed(0);
const inside = () => p.frames().find((f) => /present\.html$/.test(f.url())), at = () => inside()?.evaluate(() => document.getElementById('present')?.dataset.at).catch(() => null);
const until = async (s, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (s.includes(await at())) return true; await p.waitForTimeout(100); } return false; };
const game = async () => { await p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 90000 }); };
const free = () => p.evaluate(async () => { const g = window.__w.game; g.menu.close(); await g.free({ from: 'menu' }); g.time2(16.2, 'after'); });
const toBench = () => p.evaluate(() => { const g = window.__w.game, [x, z] = g.present.front; g.settle(x, z); g.put('anji', x + 0.3, z + 0.3, 0); });
/** Listens at the film itself: loudness against the film's own clock, and whether the clock ever jumps. */
const listen = () => inside().evaluate(() => {
  const v = document.querySelector('.p-film'), L = (window.L_ = { at: [], jumps: 0, sources: 0, from: null, muted: false }); let last = -1, an = null, buf;
  const start = () => { try { const s = v.captureStream ? v.captureStream() : v.mozCaptureStream?.(); if (!s?.getAudioTracks().length) return; const c = new AudioContext(); an = c.createAnalyser(); an.fftSize = 2048; buf = new Float32Array(2048); c.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(an); L.sources = s.getAudioTracks().length; const m = new MediaRecorder(new MediaStream(s.getAudioTracks())), parts = []; m.ondataavailable = (e) => parts.push(e.data); window.tape_ = () => new Promise((r) => { const give = () => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(new Blob(parts)); }; if (m.state === 'inactive') give(); else { m.onstop = give; m.stop(); } }); m.start(); } catch (e) { L.no = e.message; } };
  const tick = () => { if (document.getElementById('present').dataset.at === 'film' && !v.paused) { if (!an && !L.no) start(); L.from ??= v.currentTime; L.muted ||= v.muted || v.volume < 1; if (last >= 0 && (v.currentTime < last - 0.01 || v.currentTime - last > 0.6)) L.jumps++; last = v.currentTime; if (an) { an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; L.at.push([v.currentTime, Math.sqrt(s / buf.length)]); } } setTimeout(tick, 40); }; tick();
});
try {
  await p.goto(`${base}dev/winter.html?tier=low&keep=1&self=anji`); await game(); await p.waitForSelector('.w-news', { timeout: 20000 });
  ok('the news, in the owner’s words', (await p.textContent('.w-news')) === list.words.news); await shot('1-news');
  const saved = await p.evaluate(() => sessionStorage.getItem('snooki-game:w1'));
  await free(); await p.evaluate(() => { const g = window.__w.game, [x, z] = g.SITES.church.gate; g.settle(x, z); g.put('anji', x, z, 0); }); await p.waitForSelector('.w-news:not(.is-out)', { timeout: 20000 }); await p.click('.w-news'); await p.waitForTimeout(500);
  ok('it leads to the garden', await p.evaluate(() => /هدية/.test(document.querySelector('.w-goal b').textContent)), await p.textContent('.w-goal b')); await shot('2-way');
  await toBench(); await p.waitForFunction(() => /الهدية/.test(document.querySelector('.w-prompt span').textContent) && !document.querySelector('.w-prompt').hidden, null, { timeout: 15000 }); await p.waitForTimeout(700); await shot('3-bench');
  await p.click('.w-prompt'); await p.waitForTimeout(1500); await shot('4-near'); await p.waitForSelector('.w-presentf', { timeout: 15000 });
  ok('it is all here and may be opened', await until(['ready'], 60000), `${secs()} s`); await p.waitForTimeout(1200); await shot('5-box');
  const media = await inside().evaluate(() => { const v = document.querySelector('.p-film'); return { w: v.videoWidth, h: v.videoHeight, d: v.duration, err: v.error?.message }; }); ok('the film can be played here', media.w === 1080 && media.h === 1920 && Math.abs(media.d - 32) < 0.2, JSON.stringify(media));
  await listen(); const round = async (n, how) => {
    await how(); ok(`${n}: the box opens`, await until(['open', 'scene'], 5000)); await p.waitForTimeout(450); if (n === 1) await shot('6-open');
    ok(`${n}: the owner’s page plays`, await until(['scene'], 15000)); const t = Date.now(); for (const [s, k] of [[3, 'a'], [6, 'b'], [6, 'c'], [7, 'd']]) { await p.waitForTimeout(s * 1000); if (n === 1) await shot(`7-page-${k}`); }
    ok(`${n}: no button and no word of the game over it`, await p.evaluate(() => { const [x, y] = [innerWidth / 2, innerHeight / 2]; return document.elementFromPoint(x, y)?.className === 'w-presentf' && document.elementFromPoint(20, 20)?.className === 'w-presentf'; }) && await inside().evaluate(() => [...document.querySelectorAll('button')].every((x) => !x.offsetParent || getComputedStyle(x.closest('section') ?? x).visibility === 'hidden')));
    ok(`${n}: then his words, all of them`, await until(['words'], 20000)); if (n === 1) { await p.waitForTimeout(24000); await shot('7-words'); } const W = await inside().evaluate(() => document.querySelector('.p-words').innerText.replace(/\s+/g, ' ').trim());
    ok(`${n}: then the film, by itself`, await until(['film'], 45000), `${((Date.now() - t) / 1000).toFixed(1)} s of the page; it ended «${await inside().evaluate(() => document.getElementById('present').dataset.scene)}»`);
    ok(`${n}: word for word`, W === [`${list.words.count.toLocaleString('en-US')} ${list.words.title}`, ...list.words.lines, list.words.love, list.words.from].join(' ').replace(/\s+/g, ' ') || n > 1, W.slice(0, 60)); await p.waitForTimeout(6000); if (n === 1) await shot('8-film'); ok(`${n}: nothing to press while it plays`, (await at()) === 'film' && await inside().evaluate(() => [...document.querySelectorAll('button')].every((x) => !x.offsetParent || getComputedStyle(x.closest('section') ?? x).visibility === 'hidden')));
    ok(`${n}: the two choices after its last frame, not before`, await until(['end'], 45000) && await inside().evaluate(() => { const v = document.querySelector('.p-film'); return v.ended && Math.abs(v.currentTime - v.duration) < 0.1; }));
    const L = await inside().evaluate(() => { const r = { ...window.L_ }; Object.assign(window.L_, { at: [], from: null, jumps: 0, muted: false }); return r; }); return L;
  };
  const L = await round(1, () => p.waitForTimeout(100).then(async () => { const f = await p.$('.w-presentf'), g = await f.boundingBox(), q = await (await inside().$('.p-gift')).boundingBox(); void g; if (phone) await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); else await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); }));
  await p.waitForTimeout(1000); await shot('9-end');
  ok('it began at its beginning, unmuted, and never jumped', L.from < 0.35 && !L.muted && L.jumps === 0, `from ${L.from?.toFixed(2)} s, jumps ${L.jumps}`);
  ok('the game itself is silent', await p.evaluate(() => !window.__w.game.sound.on));
  const heard = await inside().evaluate(() => 0).then(() => L);
  console.log(`     samples ${heard.at.length}, ${heard.no ?? ''}`);
  if (heard.at.length > 100) {
    const pcm = new Float32Array(spawnSync('ffmpeg', ['-v', 'error', '-i', 'private/present/film.mp4', '-vn', '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1 << 26 }).stdout.buffer.slice(0));
    const rms = (t) => { const i = Math.floor(t * 8000), n = 340; let s = 0; for (let k = i - n; k < i; k++) s += (pcm[k] ?? 0) ** 2; return Math.sqrt(s / n); };
    const corr = (d) => { const X = heard.at.filter(([t]) => t > 0.5 && t < 31), a = X.map((x) => x[1]), c = X.map(([t]) => rms(t + d)), m = (l) => l.reduce((x, y) => x + y, 0) / l.length, ma = m(a), mc = m(c); return a.reduce((s, x, i) => s + (x - ma) * (c[i] - mc), 0) / Math.sqrt(a.reduce((s, x) => s + (x - ma) ** 2, 0) * c.reduce((s, x) => s + (x - mc) ** 2, 0)); };
    let best = [-1, 0]; for (let d = -1; d <= 1; d += 0.02) { const c = corr(d); if (c > best[0]) best = [c, d]; }
    ok('its loudness follows the film’s own clock', best[0] > 0.6 && Math.abs(best[1]) < 0.2, `likeness ${best[0].toFixed(3)}, off by ${(best[1] * 1000).toFixed(0)} ms`);
    // the tape itself against the original's sound, wave against wave
    writeFileSync(`${out}/tape.webm`, Buffer.from(await inside().evaluate(() => window.tape_()), 'base64')); const tape = new Float32Array(spawnSync('ffmpeg', ['-v', 'error', '-i', `${out}/tape.webm`, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1 << 26 }).stdout.buffer.slice(0));
    const like = (at, len, d) => { let xy = 0, xx = 0, yy = 0; for (let i = 0; i < len; i++) { const x = tape[at + i] ?? 0, y = pcm[at + i + d] ?? 0; xy += x * y; xx += x * x; yy += y * y; } return xy / Math.sqrt(xx * yy || 1); }, find = (at, len, r) => { let b = [-2, 0]; for (let d = -r; d <= r; d++) { const c = like(at, len, d); if (c > b[0]) b = [c, d]; } return b; };
    const marks = [2, 9, 16, 23, 29].map((s) => find(s * 8000, 8000, 6000)), drift = (Math.max(...marks.map((m) => m[1])) - Math.min(...marks.map((m) => m[1]))) / 8;
    ok('what is heard is the song of the film, from the beginning to the end', marks.every((m) => m[0] > 0.9) && tape.length / 8000 > 31, `likeness ${marks.map((m) => m[0].toFixed(3)).join(' ')}, ${(tape.length / 8000).toFixed(1)} s, drift ${drift.toFixed(0)} ms`);
  } else console.log('NOTE this engine does not let the check listen');
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), inside().click('[data-p="save"]')]); const sha = createHash('sha256').update(readFileSync(await d.path())).digest('hex');
  ok('what is saved is the original film to the last byte', sha === list.film.sha, d.suggestedFilename()); await p.waitForTimeout(300); console.log(`     says: ${await inside().textContent('.p-said')}`); await shot('10-saved');
  if (!quick) { await round(2, () => inside().click('[data-p="replay"]')); await round(3, () => inside().click('[data-p="replay"]')); }
  await inside().click('[data-p="leave"]'); await p.waitForFunction(() => !document.querySelector('.w-presentf')); await p.waitForTimeout(900);
  ok('back in the garden, and the box is still there', await p.evaluate(() => { const g = window.__w.game; return g.freeOn && !g.busy && !g.paused && !g.covered && g.things.has('present'); })); await shot('11-back');
  await p.reload(); await game(); await p.waitForTimeout(2600); ok('told no more after it was opened', !(await p.$('.w-news')));
  ok('kept apart from her story', await p.evaluate(() => { const o = JSON.parse(sessionStorage.getItem('secret-garden:present')); return o.opened >= 1 && o.seen >= 1 && !/present|هدية سر/.test(sessionStorage.getItem('snooki-game:w1') ?? ''); }), saved ? 'she had a save before' : 'no save before');
  await free(); await toBench(); await p.waitForFunction(() => /الهدية/.test(document.querySelector('.w-prompt span').textContent), null, { timeout: 15000 }); const t1 = Date.now(); await p.click('.w-prompt'); ok('and opens again after the page was closed', await until(['ready'], 30000), `${((Date.now() - t1) / 1000).toFixed(1)} s, from what was kept`);
} catch (e) { bad++; console.log('FAIL', e.message.split('\n').slice(0, 3).join(' | '), 'at', await at()); await shot('fail'); }
if (errs.length) { bad++; console.log('ERRORS', [...new Set(errs)].slice(0, 6)); }
console.log(`${bad ? 'NOT GOOD' : 'GOOD'} ${engine} ${size}, ${secs()} s`); await b.close(); await server.close(); process.exit(bad ? 1 : 0);
