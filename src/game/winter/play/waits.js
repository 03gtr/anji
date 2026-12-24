/**
 * How a story written from top to bottom shares the frame with everything else: it waits here, and can be stopped here.
 * `halt` refuses every pending wait. `era` tells the holds of a stopped story from those of whatever started after it.
 */
export class Stopped extends Error { constructor() { super('stopped'); this.name = 'Stopped'; } }

export function addWaits(g, hud) {
  let waits = new Set(), token = 0;
  const stops = new Set();
  g.wait = (test) => new Promise((ok, no) => waits.add({ test, ok, no }));
  g.sleep = (s) => { const t = g.time + s; return g.wait(() => g.time >= t); };
  g.until = g.wait;
  /** For what cannot be refused while it runs (a timer, a file): call the result afterwards, and a story stopped meanwhile ends there. */
  g.still = () => { const t = token; return () => { if (g.dead || t !== token) throw new Stopped(); }; };
  /** Ends whatever story is running: every pending wait is refused. */
  g.halt = () => { const old = waits; waits = new Set(); token++; for (const w of old) w.no(new Stopped()); hud.closeTalk?.(); hud.closeCard?.(); for (const f of [...stops]) f(); stops.clear(); };
  /** Something to put away if the running story is stopped (an open paper). */
  g.onHalt = (f) => { stops.add(f); return () => stops.delete(f); };
  g.busy = 0; // >0: a scene is directing; the player's hands are off
  g.era = 0; // one more each time everything is stopped and the counts start again (g.stopStory)
  /** Takes the player's hands off; the result gives them back, once, and not after everything was stopped in between. */
  g.hold = () => { const e = g.era; let on = true; g.busy++; return () => { if (on && e === g.era) g.busy = Math.max(0, g.busy - 1); on = false; }; };
  /** Every frame. */
  return () => { if (waits.size) for (const x of [...waits]) { let ok = false; try { ok = x.test(); } catch (e) { waits.delete(x); x.no(e); continue; } if (ok) { waits.delete(x); x.ok(ok); } } };
}
