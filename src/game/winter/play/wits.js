/**
 * What those around make of what the player does. The dogs answer a jump, a rude noise, a dance or a flight of crows, each in
 * its own way; the other hero remembers the last thing that happened and says one line about it later, once. Only in the open
 * world, only for whoever is written: a dog or a person moved by the other device is left alone.
 */
export const DOGS = {
  snooki: { jump: { stance: 'bow', bark: 0.5 }, dance: { stance: 'bow', bark: 0.8 }, toot: { stance: 'shake', bark: 1 }, crows: { run: true, bark: 1 }, bout: { stance: 'bow', bark: 0.6 } },
  husky: { jump: { stance: 'sit', bark: 0 }, dance: { stance: 'sit', bark: 0.2 }, toot: { stance: 'sniff', bark: 0 }, crows: { stance: 'sit', bark: 0 }, bout: { stance: 'lie', bark: 0 } },
};
/** One line about each thing, as [said by Ryan, said by Anji]. */
export const RECALLS = {
  prank: ['بعدني أذكر مقلبچ. اصبري عليّ، أني ما أنسى.', 'مقلبك مسجّل عندي. بالتاريخ.'],
  won: ['سمعت ثلجان وگع. القرية كلها تحچي بيها.', 'وگّعت ثلجان؟ مسكين، بس يستاهل.'],
  lost: ['ثلجان غلبچ؟ عادي. هو ما يتعب، ما عنده رجلين.', 'غلبك رجال من ثلج. راح أسكت، بس بصعوبة.'],
  gloves: ['العم جوجو لابس الثلاثة سوة اليوم.', 'شفت العم جوجو؟ لابس كف على راسه. فرحان.'],
  bread: ['ريحة الصمون بعدها بإيدچ.', 'ناقصة صمونة وحدة. وأني أعرف منو.'],
  star: ['وجهچ وجه وحدة شافت شي وما تريد تگول.', 'شنو تمنيت؟ لا، لا تگول. تخرب.'],
};
/** What a dog does about it, or null: never again too soon, never far off. Pure. */
export const answerOf = (dog, kind, { d = 0, since = 99, calm = false } = {}) => { const a = Object.hasOwn(DOGS[dog] ?? {}, kind) ? DOGS[dog][kind] : null; return !a || d > (kind === 'crows' ? 16 : 8) || since < (kind === 'jump' ? 7 : 4) || (calm && a.run) ? null : a; };

export function addWits(g) {
  const last = new Map(); let mem = null, seen = 0;
  const free = () => g.freeOn && !g.duo?.on && !g.busy && !g.paused && !g.indoors;
  /** Something happened at [x, z]. */
  function tell(kind, at) {
    if (!free()) return;
    for (const id of ['snooki', 'husky']) {
      const a = g.actors[id]; if (!a || a.car || a.space !== 'world' || a.waits || a.trick || !a.follow || g.events?.find?.dog === id) continue;
      const r = answerOf(id, kind, { d: g.dist(id, g.who), since: g.time - (last.get(id) ?? -99) }); if (!r) continue; last.set(id, g.time);
      if (r.run && at) { g.safe(chase(id, at)); continue; }
      if (a.v < 0.3) { a.h.stance(r.stance); a.think = 2.4; a.sniffing = r.stance === 'sniff'; } if (Math.random() < r.bark) { a.h.bark(); g.sound.play('bark', { deep: id === 'husky' }); }
    }
  }
  async function chase(id, [x, z]) { const a = g.actors[id]; a.follow = null; a.h.bark(); g.sound.play('bark', { deep: false }); try { await g.walk(id, x, z, { speed: 4.4, near: 0.7, timeout: 4, honest: true }); } finally { if (g.freeOn && !a.waits && !a.car && !a.follow) g.dogFollow(id); } }
  g.noticed = tell; // not g.tell: that is what is said while driving (play/direct.js)
  /** Kept for later: what the other one may bring up. */
  g.recall = (k) => { if (Object.hasOwn(RECALLS, k)) { mem = { k, at: g.time + 45 + Math.random() * 40, who: g.who }; } };
  const move = g.onMove; g.onMove = (k, a, v) => { move?.(k, a, v); if (a === g.me && k === 'jump') tell('jump'); };
  const off = g.each(() => {
    if (g.wonders?.flying) { if (!seen) { seen = 1; tell('crows', g.wonders.crowsAt); } } else seen = 0;
    if (!mem || g.time < mem.at || !free() || g.fight.on || g.car || g.onCall || g.photoing) return; const m = g.mate(), o = g.actors[m]; if (mem.who !== g.who) { mem = null; return; }
    if (!o || o.car || o.remote || o.space !== 'world' || g.dist(m, g.who) > 3.4 || (g.me.v ?? 0) > 2.4) return; const l = RECALLS[mem.k][m === 'ryan' ? 0 : 1]; mem = null; o.h.lookAt?.(g.headOf(g.who)); g.hud.subtitle(g.names(m), l, 4200);
  });
  const old = g.dispose; g.dispose = () => { off?.(); old?.(); };
}
