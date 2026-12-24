import { writeSync } from 'node:fs';
/**
 * What the 3D suites need: a browser whose picture is drawn by a graphics card. Where the processor draws it instead (as on
 * GitHub's machines, which have no card), the winter gets one or two frames a second (1.6, measured on a laptop with SOFT_GL=1). The game moves at most a twentieth of a second per
 * frame, so it runs there at less than a tenth of its speed, and a test that holds a key for a second and a half would measure
 * the machine and not the game. There these suites are skipped and say so; everything they rest on is in tests/winter, which
 * runs everywhere. SOFT_GL=1 has the processor draw on any computer, SOFT_GL=run runs the suites all the same.
 */
const SOFT = process.env.SOFT_GL;
export const GL_ARGS = SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu'] : ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
export const drawnByProcessor = (name) => /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render/i.test(name);
/** Said past the reporter, which keeps the words of a skipped suite to itself. */
export const saySkipped = (what, why) => writeSync(2, `SKIPPED, ${what}: ${why}\n`);
/** Why the 3D suites cannot be judged in this browser, or ''. */
export async function noCard(browser) {
  const p = await browser.newPage();
  const name = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return null; const x = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); });
  await p.close();
  if (name === null) return 'no WebGL 2 here';
  return drawnByProcessor(name) && SOFT !== 'run' ? `no graphics card here: ${name}` : '';
}
