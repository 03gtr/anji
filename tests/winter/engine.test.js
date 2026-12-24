import { shadersReady } from '../../src/game/winter/engine/stage.js';
import { drawnByProcessor } from '../browser/lib-gl.js';
import { describe, expect, it, vi } from 'vitest';
import { addDirector } from '../../src/game/winter/play/direct.js';
import { Stopped, addWaits } from '../../src/game/winter/play/waits.js';
import { toHer } from '../../src/game/winter/play/speech.js';

/** The real waiting and directing, with nothing drawn: `tick` is a frame, `hud.card` lasts until `hud.end()`. */
function stage() {
  const hud = { bars: vi.fn(), endTalk: vi.fn(), setGoal: vi.fn(), meter: vi.fn(), toast: vi.fn(), subtitle: vi.fn(), end: null, pick: null };
  hud.fade = () => new Promise((r) => { hud.end = r; }); hud.card = () => new Promise((r) => { hud.end = r; });
  hud.options = () => new Promise((r) => { hud.pick = r; hud.closeTalk = () => r(-1); });
  const g = { hud, time: 0, dead: false, actors: {}, w: { memories: [], clues: [] }, save: vi.fn(), reset: vi.fn(), sound: { play: vi.fn() }, cam: { mode: vi.fn(), cut: vi.fn(), shot: vi.fn() }, space: { solids: () => [] }, extra: new Set() };
  const waits = addWaits(g, hud); addDirector(g, { names: (x) => x });
  g.handBack = vi.fn();
  const settle = () => new Promise((r) => setTimeout(r, 0));
  return { g, hud, settle, tick: async (dt = 0.1) => { g.time += dt; waits(); await settle(); } };
}

describe('stopping a story', () => {
  it('while a choice is open leaves the hands free, and the next talk gives the picture back', async () => {
    const { g, hud, settle } = stage(), run = g.run(() => g.choose(['a', 'b']), 'x');
    await settle(); expect(g.busy).toBe(1);
    g.stopStory(); expect(await run).toBe(false); await settle();
    expect([g.busy, g.cinema]).toEqual([0, 0]); expect(g.handBack).not.toHaveBeenCalled(); // the menu's own picture is left alone
    const again = g.choose(['a']); await settle(); hud.pick(0); expect(await again).toBe(0);
    expect(g.handBack).toHaveBeenCalledTimes(1); expect([g.busy, g.cinema]).toEqual([0, 0]);
  });
  it('does not let what was stopped take the hands of what came after', async () => {
    const { g, settle } = stage(), old = g.hold(), run = g.run(() => g.direct(() => g.sleep(9)), 'x');
    await settle(); g.stopStory(); const menu = g.hold(); await run; old(); old(); await settle();
    expect(g.busy).toBe(1); menu(); menu(); expect(g.busy).toBe(0);
  });
  it('under a title card, a fade or a file being fetched really ends it', async () => {
    for (const first of ['card', 'fade', 'bring', 'black']) {
      const { g, hud, settle, tick } = stage(), after = vi.fn(); let loaded;
      g.load = () => new Promise((r) => { loaded = r; });
      const run = g.run(async () => { await (first === 'black' ? g.black(async () => { after(); }) : g[first](true)); after(); await g.sleep(0.01); after(); }, first);
      await settle(); g.stopStory(); (hud.end ?? loaded)(); await settle(); await tick(); await tick();
      expect(await run, first).toBe(false); expect(after, first).not.toHaveBeenCalled(); expect(g.busy, first).toBe(0);
    }
  });
  it('is never counted as played, even when nothing in it noticed', async () => {
    const { g, settle } = stage(); let end; const run = g.run(() => new Promise((r) => { end = r; }), 'x');
    await settle(); g.stopStory(); end(); expect(await run).toBe(false);
    expect(await g.run(async () => {}, 'y')).toBe(true);
  });
  it('puts open papers away once, and refuses every wait', async () => {
    const { g } = stage(), shut = vi.fn(), w = g.sleep(5); g.onHalt(shut); g.halt(); g.halt();
    await expect(w).rejects.toBeInstanceOf(Stopped); expect(shut).toHaveBeenCalledTimes(1);
  });
});

describe('words on the buttons', () => {
  it('are said to her as to her, and leave everything else alone', () => {
    expect(toHer('ادخل البيت')).toBe('ادخلي البيت'); expect(toHer('ادخل ونام')).toBe('ادخلي ونامي'); expect(toHer('وصلت. وگّف وانزل.')).toBe('وصلت. وگّفي وانزلي.');
    for (const t of ['ادخلي للدوام', 'زينة ضايعة!', 'لوحة السواقة', 'أحد يدگ الباب', 'كومة حجار', 'صور الحايط']) expect(toHer(t)).toBe(t);
  });
});

describe('where the 3D suites are skipped', () => {
  it('only where the processor draws, never on a graphics card or in the engine of an iPhone', () => {
    for (const n of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'ANGLE (Mesa, llvmpipe (LLVM 17.0.6, 256 bits), OpenGL 4.5)', 'ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)']) expect(drawnByProcessor(n), n).toBe(true);
    for (const n of ['ANGLE (Intel, Intel(R) UHD Graphics (0x00009B41) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Apple GPU', 'Mali-G78', 'Adreno (TM) 660']) expect(drawnByProcessor(n), n).toBe(false);
  });
});

describe('the last step of the loading screen', () => {
  const T = () => { let t = 0; return { now: () => t, tick: (ms) => { t += ms; } }; };
  it('sends the work off with every question: shaders left lying in the browser’s queue get ready', async () => {
    let sent = false; const left = new Set(['a', 'b']); expect(await shadersReady({ left, ready: () => sent, flush: () => { sent = true; }, step: 0 })).toBe(true); expect(left.size).toBe(0);
  });
  it('does not wait for a driver that never answers', async () => {
    const c = T(); let asked = 0; expect(await shadersReady({ left: new Set(['a']), ready: () => (c.tick(500), asked++, false), flush: () => {}, step: 0, limit: 3000, now: c.now })).toBe(false); expect(asked).toBeLessThanOrEqual(7);
  });
  it('stops when she has left meanwhile, and asks nothing when there is nothing to ask', async () => {
    let n = 0; expect(await shadersReady({ left: new Set(['a']), ready: () => (n++, false), flush: () => {}, over: () => n > 2, step: 0 })).toBe(false); expect(n).toBe(3);
    expect(await shadersReady({ left: new Set(), ready: () => false, flush: () => { throw new Error('nothing to send'); } })).toBe(true);
  });
});
