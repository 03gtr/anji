/**
 * Hands on the game: keyboard (by key position, so an Arabic layout works), mouse, and two thumbs. Everything ends up in
 * one small state { x, y, run, gas, brake, steer, hand } and in named taps ('act', 'camera', 'pause' …). Running is a held
 * thing in both: Shift on a keyboard, the «ركض» button under a thumb, and it ends the moment either is let go. Pressed twice
 * and held, it is a sprint. A key may mean one thing on foot and another at the wheel; every action can be given another key.
 */
const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run', KeyE: 'act', Enter: 'act', KeyV: 'camera', KeyH: 'lights', KeyR: 'recentre',
  KeyM: 'map', KeyJ: 'journal', KeyP: 'photo', KeyQ: 'dog', KeyT: 'hint', KeyB: 'phone', KeyG: 'snow', KeyN: 'duo', KeyL: 'summon', Escape: 'pause',
};
const WHEEL = { Space: 'hand', KeyF: 'act', KeyC: 'camera', KeyZ: 'left-signal', KeyX: 'right-signal' };
/** On foot. These are the ones that can be given another key: action → its key as it comes. */
export const ACTIONS = { jump: 'Space', hit: 'KeyF', heavy: 'KeyK', dodge: 'KeyX', block: 'KeyC', grab: 'KeyZ', prank: 'KeyY', special: 'KeyU' };
const FIXED = new Set([...Object.keys(KEYS), 'Tab', 'F5', 'F11', 'F12']);
/** May this key be given to this action? '' when it may, else why not. */
const usable = (code) => typeof code === 'string' && /^[A-Z][A-Za-z0-9]{1,18}$/.test(code) && !/^(Control|Alt|Meta|OS)/.test(code);
export const keyTaken = (action, code, own = {}) => (!usable(code) ? 'bad' : FIXED.has(code) ? 'fixed' : Object.entries({ ...ACTIONS, ...own }).some(([a, c]) => a !== action && c === code) ? 'other' : '');
/** Only keys that make sense, each for one action. All are looked at together: two may have changed places. */
export function cleanKeys(own) {
  const o = Object.fromEntries(Object.entries(own && typeof own === 'object' && !Array.isArray(own) ? own : {}).filter(([a, c]) => Object.hasOwn(ACTIONS, a) && usable(c) && !FIXED.has(c) && c !== ACTIONS[a]));
  for (let twice; (twice = Object.keys(o).reverse().find((a) => keyTaken(a, o[a], o)));) delete o[twice];
  return o;
}
export const TWICE = 320; // ms between two presses that belong together
const clamp1 = (v) => Math.min(1, Math.max(-1, v));

export function createControls(el, { sensitivity = () => 1, reverseLook = () => false, keys = () => ({}), clock = () => performance.now() } = {}) {
  const held = new Set(), down = new Map();
  const taps = new Map();
  const look = { x: 0, y: 0, zoom: 0 };
  const stick = { x: 0, y: 0, id: null };
  const pedals = { gas: 0, brake: 0, hand: 0, run: 0, block: 0 };
  let ranAt = -1e9, sprint = false;
  /** The run was pressed: twice in a moment, and it is a sprint for as long as it is held. */
  const ran = () => { const t = clock(); sprint = t - ranAt < TWICE; ranAt = t; };
  const meaning = (code) => { if (KEYS[code]) return KEYS[code]; if (driving) return WHEEL[code]; const own = keys() ?? {}; for (const a of Object.keys(ACTIONS)) if ((own[a] ?? ACTIONS[a]) === code) return a; return undefined; };
  const letGo = []; // what each drawn control looks like when nobody holds it
  let enabled = true, driving = false, drag = null, pinch = 0;
  const pointers = new Map();
  const off = [];
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  const fire = (n) => { for (const f of taps.get(n) ?? []) f(); };
  const busy = (e) => e.target?.closest?.('input, textarea, select, [data-keys]');
  on(globalThis, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || busy(e)) return;
    const k = meaning(e.code);
    if (!k) return;
    if (!enabled) return;
    if (e.target?.closest?.('button') && (e.code === 'Enter' || e.code === 'Space')) return;
    e.preventDefault();
    if (!e.repeat) { if (k === 'run') ran(); down.set(e.code, k); held.add(k); fire(k); }
  });
  // let go of what the key meant when it went down, whatever it means by now
  on(globalThis, 'keyup', (e) => { const k = down.get(e.code); if (k) { down.delete(e.code); held.delete(k); fire(`${k}-up`); } });
  on(globalThis, 'blur', () => { held.clear(); down.clear(); release(); });
  const turn = (dx, dy) => { const k = 0.0052 * sensitivity(); look.x += dx * k; look.y += dy * k * (reverseLook() ? -1 : 1); };
  // a held control never becomes a page gesture (a second finger would otherwise start a pinch that cancels the walk)
  const still = (e) => { if (e.cancelable) e.preventDefault(); };
  // looking round: drag anywhere on the picture (or on the right half with a thumb)
  on(el, 'pointerdown', (e) => {
    if (!enabled) return;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    el.setPointerCapture?.(e.pointerId);
    if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (e.pointerType === 'mouse') press = { b: e.button, x: e.clientX, y: e.clientY, t: clock() };
    if (pointers.size === 2) pinch = spread();
  });
  const spread = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  on(el, 'pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 2) { const d = spread(); look.zoom += (pinch - d) * 0.01; pinch = d; return; }
    if (drag?.id !== e.pointerId) return;
    turn(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  // of two fingers looking round, the one that stays goes on
  // a mouse button pressed and let go in one place is not a look round: it is a blow (left) or a grab (right)
  let press = null;
  const click = (e) => { const p = press; press = null; if (p && !driving && e.type === 'pointerup' && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5 && clock() - p.t < 260) fire(p.b === 2 ? 'grab' : 'hit'); };
  const up = (e) => { if (e.pointerType === 'mouse') click(e); pointers.delete(e.pointerId); if (drag?.id === e.pointerId) { const [next] = pointers; drag = next ? { id: next[0], x: next[1][0], y: next[1][1] } : null; } };
  on(el, 'pointerup', up); on(el, 'pointercancel', up); on(el, 'lostpointercapture', up);
  on(el, 'wheel', (e) => { if (enabled) { e.preventDefault(); look.zoom += Math.sign(e.deltaY) * 0.5; } }, { passive: false });
  on(el, 'contextmenu', (e) => e.preventDefault());
  function release() { stick.x = stick.y = 0; stick.id = null; pedals.gas = pedals.brake = pedals.hand = pedals.run = pedals.block = 0; sprint = false; drag = null; pointers.clear(); letGo.forEach((f) => f()); }

  return {
    get enabled() { return enabled; },
    set enabled(v) { enabled = v; if (!v) (held.clear(), down.clear(), release()); },
    set driving(v) { driving = v; release(); },
    on(name, f) { if (!taps.has(name)) taps.set(name, new Set()); taps.get(name).add(f); return () => taps.get(name).delete(f); },
    fire,
    held: (n) => held.has(n),
    /** The thumb stick (ui/hud.js draws it): x right, y up, both −1…1. */
    bindStick(base, knob) {
      const move = (e) => { const r = base.getBoundingClientRect(), R = r.width / 2; let dx = (e.clientX - r.left - R) / (R * 0.8), dy = (e.clientY - r.top - R) / (R * 0.8); const l = Math.hypot(dx, dy); if (l > 1) (dx /= l), (dy /= l); stick.x = dx; stick.y = -dy; knob.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`; };
      const end = (e) => { if (stick.id !== e.pointerId) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
      letGo.push(() => { knob.style.transform = ''; });
      on(base, 'touchstart', still, { passive: false });
      on(base, 'pointerdown', (e) => { if (!enabled || stick.id !== null) return; e.preventDefault(); stick.id = e.pointerId; base.setPointerCapture?.(e.pointerId); move(e); });
      on(base, 'pointermove', (e) => { if (stick.id === e.pointerId) move(e); });
      on(base, 'pointerup', end); on(base, 'pointercancel', end); on(base, 'lostpointercapture', end);
    },
    /** A button that works for as long as a finger is on it. With `turns`, the finger that holds it can also slide to look round. */
    bindPedal(btn, name, { turns = false } = {}) {
      const on_ = new Map(); // finger → where it is, and whether it has begun to slide
      const show = () => { pedals[name] = on_.size ? 1 : 0; btn.classList.toggle('is-down', on_.size > 0); };
      letGo.push(() => { on_.clear(); show(); });
      on(btn, 'touchstart', still, { passive: false });
      on(btn, 'pointerdown', (e) => { if (!enabled) return; e.preventDefault(); btn.setPointerCapture?.(e.pointerId); const first = !on_.size; if (name === 'run' && first) ran(); on_.set(e.pointerId, { x: e.clientX, y: e.clientY, slides: false }); show(); if (first) fire(name); });
      if (turns) on(btn, 'pointermove', (e) => {
        const f = on_.get(e.pointerId);
        if (!f || (!f.slides && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 9)) return; // a thumb is never quite still
        if (f.slides) turn(e.clientX - f.x, e.clientY - f.y);
        f.slides = true; f.x = e.clientX; f.y = e.clientY;
      });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(btn, n, (e) => { if (on_.delete(e.pointerId)) { show(); if (!on_.size) fire(`${name}-up`); } });
      on(btn, 'contextmenu', (e) => e.preventDefault());
    },
    read() {
      const x = clamp1((held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0) + stick.x), y = clamp1((held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0) + stick.y);
      const out = { x, y, run: held.has('run') || pedals.run > 0, sprint, block: held.has('block') || pedals.block > 0, gas: 0, brake: 0, steer: 0, hand: false, lookX: look.x, lookY: look.y, zoom: look.zoom };
      look.x = look.y = look.zoom = 0;
      if (driving) Object.assign(out, { gas: Math.max(held.has('up') ? 1 : 0, pedals.gas), brake: Math.max(held.has('down') ? 1 : 0, pedals.brake), steer: -Math.sign(x) * Math.abs(x) ** 1.35, hand: held.has('hand') || Boolean(pedals.hand) });
      return out;
    },
    dispose() { off.forEach((f) => f()); taps.clear(); },
  };
}
