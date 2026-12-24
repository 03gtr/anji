/** What the shared world costs: frame time alone and together, traffic, memory. node scripts/pair/measure.mjs [low,balanced,high] */
import { openPair } from '../../tests/browser/lib-pair.js';
const tiers = (process.argv[2] ?? 'low,balanced,high').split(',');
const X = await openPair(5274); await X.start();
const frames = (d, s) => d.ev((ms) => new Promise((ok) => { const l = [], t0 = performance.now(); let p = t0; const f = (t) => { l.push(t - p); p = t; if (t - t0 < ms) requestAnimationFrame(f); else { l.shift(); l.sort((a, b) => a - b); ok({ mid: +l[l.length >> 1].toFixed(1), p95: +l[Math.floor(l.length * 0.95)].toFixed(1), fps: Math.round(1000 / (l.reduce((a, b) => a + b) / l.length)) }); } }; requestAnimationFrame(f); }), s * 1000);
const heap = async (d) => { const c = await d.ctx.newCDPSession(d.p); await c.send('HeapProfiler.collectGarbage'); return Math.round((await c.send('Runtime.getHeapUsage')).usedSize / 1048576); };
try {
  let R = null, A = null;
  for (const tier of tiers) {
    if (R) { await R.ctx.close(); await A.ctx.close(); await X.host.stop(); X.host = await (await import('../../server/pair/host.mjs')).startHost({ owner: 'test-owner-code-for-tests' }); }
    [R, A] = await X.pair({ ryan: { tier }, anji: { tier: 'low' } });
    const net = { up: 0, down: 0 }, c = await R.ctx.newCDPSession(R.p); await c.send('Network.enable'); c.on('Network.webSocketFrameSent', (e) => { net.up += e.response.payloadData.length; }); c.on('Network.webSocketFrameReceived', (e) => { net.down += e.response.payloadData.length; });
    await R.ev(async () => { const g = window.__w.game; await g.free({ from: 'menu' }); g.putAt('ryan', 'market', 0, 10, 3.1); }); await R.p.waitForTimeout(1500); const alone = await frames(R, 4), h0 = await heap(R);
    await X.world(R, A); await R.ev(() => window.__w.game.putAt('ryan', 'market', 0, 10, 3.1)); await A.ev(() => window.__w.game.putAt('anji', 'market', 0, 6, 0)); await A.p.keyboard.down('KeyA'); await R.p.waitForTimeout(1500);
    net.up = net.down = 0; const t = Date.now(), two = await frames(R, 6), s = (Date.now() - t) / 1000; await A.p.keyboard.up('KeyA');
    console.log(`${tier.padEnd(9)} alone ${alone.fps} fps (p95 ${alone.p95} ms) · together ${two.fps} fps (p95 ${two.p95} ms) · up ${(net.up / s / 1024).toFixed(1)} KB/s, down ${(net.down / s / 1024).toFixed(1)} KB/s · memory ${h0} → ${await heap(R)} MB`);
  }
  console.log('errors:', X.errors.length, X.errors.slice(0, 3));
} finally { await X.stop(); process.exit(0); }
