/** Development only: frame rate, draw calls, triangles and memory at fixed places, one page at a time. node scripts/winter/perf.mjs [tier,tier] */
import { chromium } from 'playwright-core';
const tiers = (process.argv[2] || 'low,balanced,high').split(',');
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--enable-precise-memory-info'] });
for (const t of tiers) {
  const p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) } });
  const t0 = Date.now();
  await p.goto(`http://localhost:5391/dev/winter.html?tier=${t}`);
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
  const ready = Date.now() - t0;
  const r = await p.evaluate(async () => {
    const g = window.__w.game, S = g.stage, wait = (ms) => new Promise((r) => setTimeout(r, ms)), out = {};
    out.gpu = (() => { const gl = S.renderer.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; })();
    g.menu.close(); await g.free({ from: 'menu' });
    const look = async (name) => {
      await wait(1500); const a = S.stats.frames, t1 = performance.now(); let cpu = 0, n = 0;
      const u = g.update.bind(g); g.update = (dt) => { const s = performance.now(); u(dt); cpu += performance.now() - s; n++; };
      const r0 = S.render, R = S.renderer; let draw = 0; const rr = R.render.bind(R); R.render = (...x) => { const s = performance.now(); rr(...x); draw += performance.now() - s; };
      await wait(2200);
      delete R.render; R.render = rr; g.update = u; void r0;
      out[name] = { fps: +((S.stats.frames - a) / ((performance.now() - t1) / 1000)).toFixed(1), update: +(cpu / n).toFixed(1), draw: +(draw / n).toFixed(1), calls: R.info.render.calls, ktri: Math.round(R.info.render.triangles / 1000), scale: +S.scale.toFixed(2) };
    };
    await look('garden');
    g.putAt('ryan', 'market', 0, 9, Math.PI); g.settle(g.me.x, g.me.z); g.cam.recentre(g.me.yaw); await look('market');
    g.time2(20, 'heavy'); await look('marketNightStorm');
    g.goIn({ ryan: [0, 2, Math.PI], anji: [1, 2, Math.PI] }); await look('home');
    out.mem = Math.round(performance.memory.usedJSHeapSize / 1e6); out.geos = S.renderer.info.memory.geometries; out.programs = S.renderer.info.programs.length;
    return out;
  });
  console.log(t, `ready ${ready} ms`, r.gpu, `heap ${r.mem} MB, ${r.geos} geometries, ${r.programs} programs`);
  for (const k of ['garden', 'market', 'marketNightStorm', 'home']) console.log('  ', k.padEnd(17), JSON.stringify(r[k]));
  await p.close();
}
await b.close();
