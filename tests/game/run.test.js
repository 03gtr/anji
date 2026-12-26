/** Running by thumb in the older stories: faster on the ground only, for as long as the button is held, and no farther a jump. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInput } from '../../src/game/core/input.js';
import { clicksForSecondFinger } from '../../src/game/core/second-finger.js';
import { MOVE, followVelocity, stepBody } from '../../src/game/world/physics.js';

const world = { left: 0, right: 4000, groundY: 300, platforms: [], bounds: { left: 0, right: 4000 } };
const body = () => ({ x: 100, y: 300, vx: 0, vy: 0, w: 24, h: 60, onGround: true, coyote: 0, buffer: 0 });
const play = (b, intent, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) stepBody(b, typeof intent === 'function' ? intent(b) : intent, world, 1 / 60); return b; };

describe('running', () => {
  it('held on the ground she reaches the running speed, and walks again when it is let go', () => {
    const b = play(body(), { dir: 1, run: true }, 1.2); expect(b.vx).toBe(MOVE.run); expect(MOVE.run).toBeGreaterThan(MOVE.speed * 1.4);
    play(b, { dir: 1, run: false }, 0.6); expect(b.vx).toBe(MOVE.speed); play(b, { dir: 0, run: true }, 0.6); expect(b.vx).toBe(0); // the button alone moves nobody
  });
  it('REGRESSION guard: in the air she is held to the walking speed, so a run never crosses what a jump could not', () => {
    const b = play(body(), { dir: 1, run: true }, 1.2); stepBody(b, { dir: 1, run: true, jump: true }, world, 1 / 60); expect(b.onGround).toBe(false);
    play(b, { dir: 1, run: true }, 0.35); expect(b.onGround).toBe(false); expect(b.vx).toBeLessThanOrEqual(MOVE.speed);
  });
  it('whoever follows her keeps up while she runs, and is as before while she walks', () => {
    const f = { x: 0, vx: 0 }, at = (vx) => Math.abs(followVelocity(f, { x: 900, vx, facing: 1 }) ?? 0); expect(at(MOVE.run)).toBeGreaterThan(at(MOVE.speed)); expect(at(MOVE.speed)).toBe(at(0));
  });
});

describe('the button', () => {
  const pe = (type, id) => Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: id });
  const pad = () => { const b = document.createElement('button'); b.setPointerCapture = () => {}; document.body.append(b); return b; };
  afterEach(() => { document.body.innerHTML = ''; });
  it('works beside a held direction, and every way a touch can end lets go of it', () => {
    const input = createInput({ target: window }), right = pad(), run = pad(); input.bindButton(right, 'right'); input.bindButton(run, 'run'); right.dispatchEvent(pe('pointerdown', 1));
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) { run.dispatchEvent(pe('pointerdown', 2)); expect([input.down('run'), input.down('right')]).toEqual([true, true]); run.dispatchEvent(pe(end, 2)); expect([input.down('run'), input.down('right')], end).toEqual([false, true]); }
    run.dispatchEvent(pe('pointerdown', 2)); window.dispatchEvent(new Event('blur')); expect([input.down('run'), input.down('right')]).toEqual([false, false]);
  });
});

describe('a second finger’s tap', () => {
  const box = { left: 0, top: 0, right: 60, bottom: 60 };
  const setup = () => { const root = document.createElement('div'), b = document.createElement('button'), clicked = vi.fn(); b.getBoundingClientRect = () => box; b.addEventListener('click', clicked); root.append(b); document.body.append(root); clicksForSecondFinger(root, (t, e, f, o) => t.addEventListener(e, f, o), (t) => t.closest?.('button')); return { b, clicked }; };
  const touch = (el, type, all, changed, x = 30) => { const e = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: all.map((identifier) => ({ identifier, target: el })), changedTouches: [{ identifier: changed, target: el, clientX: x, clientY: 30 }] }); el.dispatchEvent(e); return e; };
  it('clicks once while another finger is down, and the browser is told not to click again', () => { const { b, clicked } = setup(); touch(b, 'touchstart', [1, 2], 2); const e = touch(b, 'touchend', [1], 2); expect(clicked).toHaveBeenCalledTimes(1); expect(e.defaultPrevented).toBe(true); });
  it('leaves a finger that is alone to the browser', () => { const { b, clicked } = setup(); touch(b, 'touchstart', [1], 1); const e = touch(b, 'touchend', [], 1); expect(clicked).not.toHaveBeenCalled(); expect(e.defaultPrevented).toBe(false); });
  it('does nothing when the finger slid off, was cancelled, or the button is off', () => {
    const { b, clicked } = setup(); touch(b, 'touchstart', [1, 2], 2); touch(b, 'touchend', [1], 2, 200); touch(b, 'touchstart', [1, 2], 2); touch(b, 'touchcancel', [1], 2); b.disabled = true; touch(b, 'touchstart', [1, 2], 2); touch(b, 'touchend', [1], 2); expect(clicked).not.toHaveBeenCalled();
  });
});
