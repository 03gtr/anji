/**
 * Development only: a sheet of pictures of a movement, frame by frame, from the side. Needs: npx vite --port 5391
 * node scripts/winter/move-sheet.mjs <out folder> [ryan,anji] [walk,run,jump,...]
 */
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [out, whos = 'ryan,anji', names = 'walk,run,jump,tumble,stop,turn'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu'] });
await Promise.all(whos.split(',').map(async (id) => {
  const p = await b.newPage({ viewport: { width: 460, height: 460 } });
  p.on('pageerror', (e) => console.log(id, 'PAGE ERROR', e.message));
  await p.goto(`http://localhost:5391/dev/winter.html?tier=low&self=${id}`);
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 40000 });
  for (const name of names.split(',')) {
    const url = await p.evaluate(async ([id, name]) => {
      const g = window.__w.game, DT = 1 / 60;
      if (!g.freeOn) { g.menu.close(); await g.free({ from: 'menu' }); await new Promise((r) => setTimeout(r, 700)); g.time2(12, 'clear'); }
      const key = (t, ...c) => c.forEach((x) => globalThis.dispatchEvent(new KeyboardEvent(t, { code: x, bubbles: true })));
      const N = 12, W = 230, c = Object.assign(document.createElement('canvas'), { width: W * 6, height: W * 2 }), x = c.getContext('2d');
      let n = 0; const step = (k) => { for (let i = 0; i < k; i++) g.update(DT); };
      const snap = (label = '') => {
        const a = g.me, C = g.stage.camera ?? g.cam.camera, s = a.yaw + (window.__side ?? Math.PI / 2), keep = [C.position.clone(), C.quaternion.clone(), C.fov];
        C.position.set(a.x + Math.sin(s) * 3.4, a.y + 1.15, a.z + Math.cos(s) * 3.4); C.lookAt(a.x, a.y + 0.95, a.z); C.fov = 40; C.updateProjectionMatrix(); g.stage.render();
        const E = g.stage.renderer.domElement; x.drawImage(E, 0, 0, E.width, E.height, (n % 6) * W, Math.floor(n / 6) * W, W, W); x.fillStyle = '#fff'; x.font = '15px sans-serif'; x.fillText(`${n} ${label || a.m.state}`, (n % 6) * W + 6, Math.floor(n / 6) * W + 18); n++;
        C.position.copy(keep[0]); C.quaternion.copy(keep[1]); C.fov = keep[2]; C.updateProjectionMatrix();
      };
      g.putAt(id, 'church', 0, 9, 0); g.settle(g.me.x, g.me.z); g.cam.recentre(g.me.yaw); step(30);
      const film = (every) => { while (n < N) { step(every); snap(); } };
      if (name === 'walk') { key('keydown', 'KeyW'); step(40); film(5); }
      else if (name === 'run') { key('keydown', 'KeyW', 'ShiftLeft'); film(4); }
      else if (name === 'jump') { key('keydown', 'Space'); film(4); }
      else if (name === 'runjump') { key('keydown', 'KeyW', 'ShiftLeft'); step(50); key('keydown', 'Space'); film(4); }
      else if (name === 'stop') { key('keydown', 'KeyW', 'ShiftLeft'); step(60); key('keyup', 'KeyW', 'ShiftLeft'); film(4); }
      else if (name === 'turn') { key('keydown', 'KeyW', 'ShiftLeft'); step(60); key('keyup', 'KeyW'); key('keydown', 'KeyS'); film(4); }
      else if (name === 'tumble') { g.me.h.gesture('tumble'); film(6); }
      else { g.me.h.gesture(name); film(+(window.__every ?? 5)); }
      key('keyup', 'KeyW', 'KeyS', 'ShiftLeft', 'Space'); step(60);
      return c.toDataURL('image/jpeg', 0.85);
    }, [id, name]);
    writeFileSync(`${out}/${id}-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  }
  await p.close();
}));
await b.close();
