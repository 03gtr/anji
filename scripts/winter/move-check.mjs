/**
 * Development only: how somebody moves, in numbers. Steps the winter itself frame by frame (no waiting, no luck), holds keys
 * and measures: how long it takes to get going, to stop and to turn round, how far a planted foot slides, how even the camera is.
 * node scripts/winter/move-check.mjs [ryan|anji]      needs: npx vite --port 5391
 */
import { chromium } from 'playwright-core';
const who = (process.argv[2] || 'ryan,anji').split(',');
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu'] });
await Promise.all(who.map(async (id) => {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('console', (m) => { if (m.type() === 'error') console.log(id, m.text().slice(0, 300)); });
  p.on('pageerror', (e) => console.log(id, 'PAGE ERROR', e.message));
  await p.goto(`http://localhost:5391/dev/winter.html?tier=low&self=${id}`);
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 40000 });
  const r = await p.evaluate(async (id) => {
    const g = window.__w.game, DT = 1 / 60, out = {};
    g.menu.close(); await g.free({ from: 'menu' }); await new Promise((r) => setTimeout(r, 600));
    const V = g.me.root.position.constructor, key = (t, c) => globalThis.dispatchEvent(new KeyboardEvent(t, { code: c, bubbles: true }));
    const flat = () => { g.putAt(id, 'church', 0, 9, 0); g.settle(g.me.x, g.me.z); g.cam.recentre(g.me.yaw); step(30); };
    const feet = () => { g.me.root.updateMatrixWorld(true); return ['footL', 'footR'].map((n) => g.me.h.bones.find((x) => x.name === n).getWorldPosition(new V())); };
    const step = (n, f) => { for (let i = 0; i < n; i++) { g.update(DT); f?.(i); } };
    const low = g.me.h.body.ankle;
    /** Centimetres a foot slides for every metre walked, while it stands on the ground. */
    const slide = (n, each) => { let was = feet(), sum = 0, way = 0, px = g.me.x, pz = g.me.z; step(n, (i) => { const now = feet(), y = g.me.y; now.forEach((q, k) => { if (q.y - y < low + 0.012 && was[k].y - y < low + 0.012) sum += Math.hypot(q.x - was[k].x, q.z - was[k].z); }); was = now; way += Math.hypot(g.me.x - px, g.me.z - pz); px = g.me.x; pz = g.me.z; each?.(i); }); return way > 0.05 ? +((sum * 100) / way).toFixed(1) : +(sum * 100).toFixed(1); };
    for (const [name, keys] of [['walk', ['KeyW']], ['run', ['KeyW', 'ShiftLeft']]]) {
      flat();
      keys.forEach((k) => key('keydown', k));
      let t90 = 0, top = 0; const vs = [], cams = [];
      const start = slide(60, () => { vs.push(g.me.real); });
      const steady = slide(90, () => { vs.push(g.me.real); cams.push(g.cam.camera.position.clone()); });
      top = Math.max(...vs); t90 = vs.findIndex((v) => v > top * 0.9) * DT;
      let jerk = 0; for (let i = 2; i < cams.length; i++) jerk = Math.max(jerk, cams[i].clone().sub(cams[i - 1]).sub(cams[i - 1].clone().sub(cams[i - 2])).length());
      const x0 = g.me.x, z0 = g.me.z; keys.forEach((k) => key('keyup', k)); let stop = 0; const slip = slide(60, (i) => { if (g.me.v > 0.05) stop = (i + 1) * DT; });
      out[name] = { top: +top.toFixed(2), to90: +t90.toFixed(2), slideStart: start, slideSteady: steady, cameraJerkMm: +(jerk * 1000).toFixed(1), stopS: +stop.toFixed(2), stopM: +Math.hypot(g.me.x - x0, g.me.z - z0).toFixed(2), slideStop: slip };
      // turning round while going
      flat(); keys.forEach((k) => key('keydown', k)); step(70); keys.forEach((k) => key('keyup', k)); const y0 = g.me.yaw; const back = ['KeyS', ...keys.slice(1)]; back.forEach((k) => key('keydown', k)); let t = 0; const s2 = slide(70, (i) => { const d = Math.abs(Math.atan2(Math.sin(g.me.yaw - y0 - Math.PI), Math.cos(g.me.yaw - y0 - Math.PI))); if (d > 0.15 && t === i) t = i + 1; }); back.forEach((k) => key('keyup', k)); step(40);
      out[name].turn180S = +(t * DT).toFixed(2); out[name].slideTurn = s2;
    }
    flat(); const y = g.me.y; key('keydown', 'Space'); let high = 0, air = 0; step(90, () => { const h = g.me.y - y; high = Math.max(high, h); if (h > 0.03) air++; }); key('keyup', 'Space');
    out.jump = { high: +high.toFixed(2), air: +(air * DT).toFixed(2), state: g.me.m?.state ?? null };
    return out;
  }, id);
  console.log(id); for (const [k, v] of Object.entries(r)) console.log('  ', k.padEnd(6), JSON.stringify(v));
  await p.close();
}));
await b.close();
