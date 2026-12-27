/**
 * Who plays here. Every device is one person's, and that person is named, never guessed: not from who opened the room, who
 * came first, who a scene is about, or who was played on this browser before. The name comes from the link this device
 * joined with (duo: it always wins), or from the answer given on it once («منو يلعب على هالجهاز؟»).
 *
 * What follows from the name, and from nothing else: whose body the hands move, whom the camera stays with, whose reach the
 * prompts are, whose telephone it is, how the player is spoken to, and which side of a chapter is told (story/index.js).
 * The other one is always somebody else: they walk, drive and speak by the story or by their own device, never by these hands.
 *
 * g.self: 'ryan' | 'anji' | null. null is a device that has not been asked yet: no story opens on it (g.story.from asks first).
 */
export const PEOPLE = ['ryan', 'anji'];
export const otherOf = (id) => (id === 'ryan' ? 'anji' : 'ryan');

export function addPlayer(g) {
  let turned = false, asked = false;
  g.self = null;
  const setWho = g.setWho;
  /** Gives the hands to somebody. On a named device there is one answer, whatever is asked for. */
  g.setWho = (id) => setWho(g.self ?? id);
  g.player = {
    get id() { return g.self; },
    get known() { return PEOPLE.includes(g.self); },
    get other() { return g.self && otherOf(g.self); },
    /** May this device move them? */
    may: (id) => !g.self || g.self === id,
  };
  /** The device was given to somebody, or changed hands in the settings. */
  g.setSelf = (id) => {
    if ((id !== null && !PEOPLE.includes(id)) || g.self === id) return;
    g.self = id; asked = false;
    if (!id) return;
    // the opening menu only shows them: who was last played stays as it was saved until something is opened
    if (g.inMenu) { const was = g.w.who; g.setWho(id); g.w.who = was; g.menu?.draw?.(); } else turned = g.who !== id;
  };
  /** Mid-game a page is open when it changes: it is done once that page is closed. A chapter begins again, on the right side of it. */
  g.each(() => {
    if (!turned || g.paused || g.inMenu) return;
    if (g.who === g.self) return void (turned = false);
    if (g.running) { turned = false; const id = g.running; if (g.story.by(id)) return void g.story.again(id); g.stopStory(); return void g.safe(g.free({ from: 'menu' })); }
    if (g.dreams?.on || g.asleep || !g.freeOn || g.busy || g.duo?.on || g.moving) return;
    if (g.me.car) { if (!asked) { asked = true; g.switchTo(g.self); } return; } // says, once, to get out first
    turned = false; g.switchTo(g.self);
  });
}
