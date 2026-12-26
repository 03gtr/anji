/**
 * Several fingers on the glass. In Edge and Chrome they are the browser's own (DevTools touch points: it makes the pointer
 * events, the captures and the clicks itself). WebKit lets no test do that, so there the same pointer and touch events are
 * handed to the element under the finger: what the page does with them is real, the finger is not. Neither is a phone in a hand.
 */
export async function fingers(page) {
  if (page.context().browser().browserType().name() === 'chromium') {
    const cdp = await page.context().newCDPSession(page), on = new Map();
    const say = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    return {
      real: true,
      down: async (id, x, y) => { on.set(id, { id, x, y }); await say('touchStart', [...on.values()]); },
      move: async (id, x, y) => { on.set(id, { id, x, y }); await say('touchMove', [...on.values()]); },
      up: async (id) => { const p = on.get(id); on.delete(id); await say('touchEnd', [p]); },
      cancel: async () => { on.clear(); await say('touchCancel', []); },
    };
  }
  await page.evaluate(() => {
    if (window.__hand) return;
    const on = new Map(), point = (f) => ({ identifier: f.id, clientX: f.x, clientY: f.y, target: f.el });
    Element.prototype.setPointerCapture = () => {}; // a finger that is not real cannot be captured; its events already stay with the element it came down on
    const say = (f, pointer, touch) => {
      f.el.dispatchEvent(new PointerEvent(pointer, { bubbles: true, cancelable: true, composed: true, pointerId: 100 + f.id, pointerType: 'touch', isPrimary: on.size < 2, clientX: f.x, clientY: f.y }));
      const e = new Event(touch, { bubbles: true, cancelable: true, composed: true });
      f.el.dispatchEvent(Object.assign(e, { touches: [...on.values()].map(point), changedTouches: [point(f)] }));
      return e.defaultPrevented;
    };
    window.__hand = (what, id, x, y) => {
      if (what === 'down') { const f = { id, x, y, el: document.elementFromPoint(x, y) }; f.alone = !on.size; on.set(id, f); return void say(f, 'pointerdown', 'touchstart'); }
      const f = on.get(id); if (!f) return;
      if (what === 'move') { f.x = x; f.y = y; return void say(f, 'pointermove', 'touchmove'); }
      on.delete(id);
      const taken = say(f, what === 'up' ? 'pointerup' : 'pointercancel', what === 'up' ? 'touchend' : 'touchcancel');
      if (what === 'up' && f.alone && !on.size && !taken) f.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1, clientX: f.x, clientY: f.y })); // a finger alone on the glass: the browser's own click
    };
  });
  const say = (...a) => page.evaluate((v) => window.__hand(...v), a), on = new Set();
  return {
    real: false,
    down: (id, x, y) => { on.add(id); return say('down', id, x, y); }, move: (id, x, y) => say('move', id, x, y), up: (id) => { on.delete(id); return say('up', id); },
    cancel: async () => { for (const id of on) await say('cancel', id); on.clear(); },
  };
}
export const centre = async (page, selector) => { const r = await page.locator(selector).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
/** The controls that stand on the picture (`within`): which lie on each other, off the glass, under something, or are too small for a thumb. */
export const crowding = (page, within, parts, small = 44) => page.evaluate(([within, parts, small]) => {
  const root = document.querySelector(within), wrong = [], name = (e) => e.getAttribute('aria-label') || e.className;
  const list = [...root.querySelectorAll(parts)].filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width && r.height && s.visibility !== 'hidden' && s.display !== 'none'; }).map((e) => ({ e, r: e.getBoundingClientRect() }));
  for (const { e, r } of list) {
    if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) wrong.push(`${name(e)} leaves the screen`);
    if (e.matches('button') && Math.min(r.width, r.height) < small) wrong.push(`${name(e)} is ${Math.round(Math.min(r.width, r.height))} px`);
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (e.matches('button') && top && !e.contains(top)) wrong.push(`${name(e)} is under ${name(top)}`);
    for (const { e: f, r: q } of list) if (e !== f && !e.contains(f) && !f.contains(e) && e.compareDocumentPosition(f) & 4) { const w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (w > 1 && h > 1) wrong.push(`${name(e)} on ${name(f)}`); }
  }
  return { wrong, seen: list.map(({ e }) => name(e)) };
}, [within, parts, small]);
export const PHONES = [[320, 568], [360, 640], [390, 844], [430, 932], [568, 320], [667, 375], [844, 390], [932, 430], [768, 1024], [1024, 768]];
