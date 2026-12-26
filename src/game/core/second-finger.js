/**
 * A phone makes a `click` only out of a finger that is alone on the glass. With one thumb walking, the other thumb's tap
 * on a button gives pointer and touch events and no click at all, so «تفاعل», «فحص» and «نداء» did nothing while she
 * walked. Here that tap is taken from the touch itself and handed on as the click it was meant to be. A finger that is
 * alone keeps the browser's own click.
 * on: (element, type, handler, options) → adds a listener that its owner removes. pick: (element touched) → button | null.
 */
export function clicksForSecondFinger(root, on, pick) {
  const several = new Set(); // touches that were not alone when they came down
  on(root, 'touchstart', (e) => { if (e.touches.length > 1) for (const t of e.changedTouches) several.add(t.identifier); }, { passive: true });
  on(root, 'touchcancel', (e) => { for (const t of e.changedTouches) several.delete(t.identifier); });
  on(root, 'touchend', (e) => {
    for (const t of e.changedTouches) {
      if (!several.delete(t.identifier) && !e.touches.length) continue;
      const b = pick(t.target);
      if (!b || b.disabled) continue;
      const r = b.getBoundingClientRect();
      if (t.clientX < r.left - 12 || t.clientX > r.right + 12 || t.clientY < r.top - 12 || t.clientY > r.bottom + 12) continue; // slid off: not meant
      if (e.cancelable) e.preventDefault(); // never a second click for the same tap
      b.click();
    }
  }, { passive: false });
}
