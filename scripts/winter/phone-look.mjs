/** Development only: photographs of her phone and of a prompt under a subtitle, at real screen sizes, and a check that nothing overlaps or runs off.
 *  node scripts/winter/phone-look.mjs <outDir>   (needs serve.mjs running) */
import { chromium } from 'playwright-core';
const [out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu'] });
const SIZES = { up: [390, 844, true], side: [844, 390, true], small: [360, 640, true], desk: [1280, 800, false] };
let bad = 0;
await Promise.all(Object.entries(SIZES).map(async ([name, [width, height, touch]]) => {
  const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })).newPage(), wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  await page.goto('http://localhost:5391/dev/winter.html?tier=low'); await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
  await page.evaluate(async (touch) => { const g = window.__w.game; g.w.done = ['dawn', 'storm', 'market', 'chain']; g.w.dreams = ['lamps', 'garden']; g.menu.close(); await g.free({ from: 'menu' }); g.switchTo('anji'); if (touch) g.hud.el.classList.add('is-touch'); }, touch);
  await page.waitForFunction(() => window.__w.game.who === 'anji' && !window.__w.game.busy);
  await page.evaluate(() => { const g = window.__w.game; g.w.needs = { food: 0.2, sleep: 0.5, energy: 0.6 }; g.phone.write('ryan', 'سنوكي گاعد يم الباب من الصبح. أعتقد ينتظر صديقته.'); g.phone.mine('ryan', 'أني زينة.'); g.phone.write('ryan', 'هذا اللي أريد أسمعه. أرجعلچ بعد الشغل.', ['ok', 'meet', 'help']); });
  for (const p of ['home', 'contacts', 'chat', 'people', 'album', 'notes', 'me', 'dreams', 'setup', 'place']) {
    await page.evaluate((p) => { const g = window.__w.game; g.phone.close(); g.phone.open(p); }, p); await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().iterations < 9).map((a) => a.finished.catch(() => {}))));
    const r = await page.evaluate((p) => { const b = document.querySelector('.w-ph'), q = b.getBoundingClientRect(), r = []; if (document.querySelector('.w-toast')) r.push(`${p}: a message hangs over the phone`); if (q.width < innerWidth - 1 || q.height < innerHeight - 1) r.push('does not fill the screen'); if (q.left < 0 || q.top < 0 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) r.push(`off the screen ${JSON.stringify(q)}`); const body = b.querySelector('.w-ph-body'); if (body.scrollWidth > body.clientWidth + 1) r.push('scrolls sideways'); if (p === 'chat') { const c = b.querySelector('.w-chat').clientHeight; if (c < 120) r.push(`only ${c}px of letters`); } for (const x of b.querySelectorAll('button')) { const z = x.getBoundingClientRect(); if (z.width && (z.width < 40 || z.height < 36)) r.push(`small button ${Math.round(z.width)}x${Math.round(z.height)} ${x.textContent.trim().slice(0, 20) || x.getAttribute('aria-label')}`); } return r; }, p);
    wrong.push(...r.map((t) => `${p}: ${t}`));
    if (['home', 'chat', 'notes'].includes(p)) await page.screenshot({ path: `${out}/ph-${name}-${p}.png` });
  }
  await page.evaluate(() => { const g = window.__w.game; g.phone.close(); g.hud.subtitle('أنجي', 'لو تنفست عليها، تذوب؟ أو تصير وردة ثانية ما أعرف شلون أسميها.', 9000); g.hud.prompt('المسيها'); });
  await page.waitForTimeout(350);
  const o = await page.evaluate(() => { const a = document.querySelector('.w-prompt').getBoundingClientRect(), b = [...document.querySelectorAll('.w-sub b, .w-sub p')].map((x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect(); }); return a.width && b.some((r) => a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top); });
  if (o) wrong.push('the prompt lies on the subtitle');
  await page.screenshot({ path: `${out}/ph-${name}-prompt.png` });
  bad += wrong.length; console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${name} ${width}x${height}${wrong.length ? `\n     ${[...new Set(wrong)].join('\n     ')}` : ''}`);
}));
await browser.close(); process.exit(bad ? 1 : 0);
