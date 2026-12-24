/**
 * The renderer and its one loop. Chooses a quality on its own, measures itself while it runs, and gives up resolution
 * before it gives up smoothness. Everything it takes from the browser it gives back in dispose().
 */
import { world } from './materials.js';
import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, SRGBColorSpace, Scene, WebGLRenderer } from 'three';

export const TIERS = {
  low: { ratio: 1, floor: 0.6, shadows: false, far: 330, aa: false },
  balanced: { ratio: 1.5, floor: 0.7, shadows: true, far: 520, aa: true },
  high: { ratio: 2, floor: 0.8, shadows: true, far: 760, aa: true },
};

/** Can this browser draw the winter at all? */
export function webglReady(doc = globalThis.document) {
  try {
    const c = doc.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** The first guess, before anything has been measured. Pure: { memory, cores, coarse, width, gpu }. */
export function guessTier({ memory = 8, cores = 8, coarse = false, gpu = '' } = {}) {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'low';
  if (memory <= 3 || cores <= 3) return 'low';
  if (coarse) return memory >= 6 && cores >= 6 ? 'balanced' : 'low';
  if (/(rtx|radeon rx|geforce gtx 1[06-9]|geforce gtx [2-9]|apple m\d)/i.test(gpu) && cores >= 8) return 'high';
  return 'balanced';
}
export function probe(gl) {
  const dbg = gl?.getExtension?.('WEBGL_debug_renderer_info');
  const nav = globalThis.navigator ?? {};
  return {
    memory: nav.deviceMemory ?? 8, cores: nav.hardwareConcurrency ?? 8,
    coarse: globalThis.matchMedia?.('(pointer: coarse)').matches ?? false,
    gpu: dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '',
  };
}

/**
 * Watches frame times and says what to change. Pure, so its judgement can be tested: feed it seconds, it answers
 * null | 'down' | 'up'. It moves slowly and never swings back and forth.
 */
export function createGovernor({ target = 1 / 56, floor = 1 / 43, window: n = 45 } = {}) {
  let sum = 0, count = 0, calm = 0, ups = 0;
  return {
    push(dt) {
      if (dt > 0.25) return null; // a hidden tab or a loading hitch says nothing about the device
      sum += dt; count++;
      if (count < n) return null;
      const avg = sum / count;
      sum = 0; count = 0;
      if (avg > floor) { calm = 0; return 'down'; }
      if (avg < target) { calm++; if (calm >= 6 && ups < 3) { calm = 0; ups++; return 'up'; } } else calm = 0;
      return null;
    },
  };
}

/**
 * Until the driver has the shaders ready, and never longer than `limit`. Asking alone can leave the work lying in the browser's
 * own queue (seen: 570 questions, no answer, and all ready after one flush), so every question also sends it off. When the time
 * is up the first frame compiles what is left: a pause, and not a loading screen that stays.
 */
export async function shadersReady({ left, ready, flush, over = () => false, limit = 10000, step = 10, now = () => performance.now() }) {
  const end = now() + limit;
  while (!over()) {
    for (const m of [...left]) if (ready(m)) left.delete(m);
    if (!left.size) return true;
    if (now() >= end) return false;
    flush();
    await new Promise((r) => setTimeout(r, step));
  }
  return false;
}

export function createStage(host, { tier = 'auto', onLost } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'w-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  let name = tier === 'auto' ? null : tier;
  if (!name) { const t = document.createElement('canvas').getContext('webgl2'); name = guessTier(probe(t)); t?.getExtension('WEBGL_lose_context')?.loseContext(); }
  const T = TIERS[name];
  const renderer = new WebGLRenderer({ canvas, antialias: T.aa, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = T.shadows;
  renderer.shadowMap.type = PCFShadowMap;
  host.prepend(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(55, 1, 0.12, 6000);
  let scale = 1, w = 1, h = 1;
  function size() {
    w = Math.max(1, host.clientWidth); h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, T.ratio) * scale);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = globalThis.ResizeObserver ? new ResizeObserver(size) : null;
  ro?.observe(host);
  size();
  const gov = createGovernor();
  const lost = (e) => { e.preventDefault(); stop(); onLost?.(); };
  canvas.addEventListener('webglcontextlost', lost);
  let raf = 0, last = 0, fn = null, frames = 0, dead = false;
  const stats = { fps: 0, slow: 0, frames: 0 };
  let acc = 0;
  function tick(now) {
    if (dead) return;
    raf = requestAnimationFrame(tick);
    const real = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    acc += real; frames++; stats.frames++;
    if (acc >= 1) (stats.fps = frames / acc), (acc = 0), (frames = 0);
    if (stats.frames > 40 && !api.rest) {
      const v = gov.push(real);
      if (v === 'down' && scale > T.floor) (scale = Math.max(T.floor, scale - 0.12)), size();
      else if (v === 'down') stats.slow++;
      else if (v === 'up' && scale < 1) (scale = Math.min(1, scale + 0.1)), size();
    }
    fn?.(Math.min(0.05, real), now / 1000);
  }
  const vis = () => { last = 0; };
  document.addEventListener('visibilitychange', vis);
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  const api = {
    canvas, renderer, scene, camera, tier: name, spec: T, stats,
    /** Nothing is drawn just now (something covers the picture): how fast the frames pass says nothing about the device. */
    rest: false,
    get width() { return w; }, get height() { return h; }, get scale() { return scale; },
    get heightPx() { return h * renderer.getPixelRatio(); },
    run(f) { fn = f; last = 0; if (!raf && !dead) raf = requestAnimationFrame(tick); },
    stop,
    render() { renderer.render(scene, camera); },
    /** Compiles every material before the first look, so nothing hitches when it first appears. */
    async warm() {
      try { return await shadersReady({ left: renderer.compile(scene, camera), ready: (m) => renderer.properties.get(m).currentProgram?.isReady() ?? true, flush: () => renderer.getContext().flush(), over: () => dead }); } catch { return false; /* the first frame compiles instead */ }
    },
    dispose() {
      dead = true;
      stop();
      ro?.disconnect();
      document.removeEventListener('visibilitychange', vis);
      canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) { if (!m?.dispose) continue; m.map?.dispose?.(); m.dispose(); } });
      world.uNoise.value.dispose(); // shared by every material and kept for the next visit: this renderer's copy goes
      renderer.renderLists.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
  return api;
}
