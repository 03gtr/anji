/**
 * What somebody becomes by playing: points, levels, and what a level opens (moves to be glad with, things to wear, titles).
 * Each of the two has their own, under `w.grow[id]`; nothing here can be bought, nothing old depends on it, and a save that
 * has never heard of it simply begins at the first level. Rules first, then what they do in the game.
 */
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const HEROES = ['ryan', 'anji'];
export const TOP = 20;
/** Points needed to stand at a level: 0, 40, 100, 180, … a little more each time. */
export const needs = (level) => 10 * (level - 1) * (level + 2);
export const levelOf = (xp) => { let l = 1; while (l < TOP && xp >= needs(l + 1)) l++; return l; };
/** How far along, 0…1, from this level to the next. */
export const along = (xp) => { const l = levelOf(xp); return l >= TOP ? 1 : (xp - needs(l)) / (needs(l + 1) - needs(l)); };

/** kind: 'emote' (a gesture), 'wear' (something on the body), 'title' (a name under the name). */
export const UNLOCKS = [
  { id: 'dance', level: 2, kind: 'emote', name: 'رقصة' },
  { id: 'scarf', level: 3, kind: 'wear', slot: 'neck', name: 'لفّاف أحمر' },
  { id: 'bow', level: 4, kind: 'emote', name: 'انحناءة' },
  { id: 'beanie', level: 5, kind: 'wear', slot: 'head', name: 'طاقية صوف' },
  { id: 'twirl', level: 6, kind: 'emote', name: 'دورة' },
  { id: 'lantern', level: 7, kind: 'wear', slot: 'hip', name: 'فانوس صغير' },
  { id: 'champ', level: 8, kind: 'emote', name: ['بطل الحارة', 'بطلة الحارة'] },
  { id: 'santa', level: 10, kind: 'wear', slot: 'head', name: 'طاقية العيد' },
  { id: 'wings', level: 13, kind: 'wear', slot: 'back', name: 'جناحات ورق' },
  { id: 'crown', level: 16, kind: 'wear', slot: 'head', name: 'تاج ثلج' },
];
export const TITLES = [[1, 'جديد عالثلج', 'جديدة عالثلج'], [4, 'صاحب الحارة', 'صاحبة الحارة'], [8, 'خبير المقالب', 'خبيرة المقالب'], [12, 'حارس الحديقة', 'حارسة الحديقة'], [16, 'أسطورة الشتا', 'أسطورة الشتا']];
export const titleOf = (level, who) => TITLES.filter(([l]) => level >= l).at(-1)[who === 'anji' ? 2 : 1];

/** `n`: how many of `stat` it takes. `hidden`: its name is not told before. */
export const FEATS = [
  { id: 'steps', stat: 'leaps', n: 25, name: 'رجلين خفيفة', text: ['اقفز ٢٥ مرة', 'اقفزي ٢٥ مرة'], xp: 20 },
  { id: 'over', stat: 'vaults', n: 10, name: 'ماكو سياج يوگفني', text: ['تخطّى ١٠ حواجز', 'تخطّي ١٠ حواجز'], xp: 25 },
  { id: 'first-win', stat: 'wins', n: 1, name: 'أول فوز', text: ['اربح مباراة مزاح', 'اربحي مباراة مزاح'], xp: 30 },
  { id: 'wins', stat: 'wins', n: 10, name: 'قفازات ذهب', text: ['اربح ١٠ مباريات', 'اربحي ١٠ مباريات'], xp: 80 },
  { id: 'reader', stat: 'perfects', n: 10, name: ['يقرا الضربة', 'تقرا الضربة'], text: ['صد ١٠ ضربات بوگتها', 'صدّي ١٠ ضربات بوگتها'], xp: 40 },
  { id: 'school', stat: 'lessons', n: 6, name: ['تلميذ ثلجان', 'تلميذة ثلجان'], text: ['خلّص كل دروس المدرّب', 'خلّصي كل دروس المدرّب'], xp: 60 },
  { id: 'joker', stat: 'pranks', n: 5, name: ['لا تأمّنون بيه', 'لا تأمّنون بيها'], text: 'سوّي ٥ مقالب', xp: 30 },
  { id: 'caught', stat: 'pranked', n: 3, name: 'روح رياضية', text: ['وگع بيك ٣ مقالب وضحكت', 'وگع بيچ ٣ مقالب وضحكتي'], xp: 30 },
  { id: 'quests', stat: 'quests', n: 5, name: ['صاحب واجب', 'صاحبة واجب'], text: ['خلّص ٥ مهمات', 'خلّصي ٥ مهمات'], xp: 60 },
  { id: 'quests2', stat: 'quests', n: 15, name: ['القرية تعرفك', 'القرية تعرفچ'], text: ['خلّص ١٥ مهمة', 'خلّصي ١٥ مهمة'], xp: 150 },
  { id: 'finder', stat: 'finds', n: 8, name: 'عين صقر', text: 'لگي ٨ أشياء مخفية', xp: 60 },
  { id: 'pair', stat: 'together', n: 5, name: 'فريق واحد', text: 'العبوا ٥ أنشطة سوة', xp: 80 },
  { id: 'night', stat: 'nights', n: 1, name: 'شهاب', text: ['شفت شي ما يشوفه كل واحد', 'شفتي شي ما يشوفه كل واحد'], xp: 40, hidden: true },
];

export const freshGrow = () => ({ xp: 0, stats: {}, feats: [], wear: {} });
export function cleanGrow(raw) {
  const one = (r) => {
    const o = isObj(r) ? r : {}, level = levelOf(Number.isFinite(o.xp) ? Math.max(0, o.xp) : 0);
    return {
      xp: Number.isFinite(o.xp) ? Math.min(1e6, Math.max(0, Math.floor(o.xp))) : 0,
      stats: Object.fromEntries(Object.entries(isObj(o.stats) ? o.stats : {}).filter(([k, v]) => /^[a-z]{2,16}$/.test(k) && Number.isFinite(v)).slice(0, 60).map(([k, v]) => [k, Math.min(1e6, Math.max(0, Math.floor(v)))])),
      feats: [...new Set((Array.isArray(o.feats) ? o.feats : []).filter((x) => FEATS.some((f) => f.id === x)))],
      // only what this level has really opened, each in its own place
      wear: Object.fromEntries(Object.entries(isObj(o.wear) ? o.wear : {}).filter(([slot, id]) => UNLOCKS.some((u) => u.id === id && u.slot === slot && u.level <= level))),
    };
  };
  return Object.fromEntries(HEROES.map((id) => [id, one(isObj(raw) ? raw[id] : null)]));
}
/** Adds points. Returns the levels that were reached by it. Changes `o`. */
export function gain(o, xp) { const was = levelOf(o.xp); o.xp = Math.min(1e6, o.xp + Math.max(0, Math.round(xp))); const now = levelOf(o.xp), up = []; for (let l = was + 1; l <= now; l++) up.push(l); return up; }
/** Counts something. Returns the feats that were reached by it. Changes `o`. */
export function count(o, stat, n = 1) { o.stats[stat] = (o.stats[stat] ?? 0) + n; const got = FEATS.filter((f) => f.stat === stat && !o.feats.includes(f.id) && o.stats[stat] >= f.n); for (const f of got) o.feats.push(f.id); return got; }

export function addGrow(g) {
  const { hud, sound } = g;
  /** The player's own. Kept in the save under who they are. */
  const own = () => { const w = g.w; w.grow = isObj(w.grow) ? w.grow : cleanGrow(null); return (w.grow[g.who] ??= freshGrow()); };
  const later = []; let quiet = 0;
  // one piece of news at a time, and only when nothing else is going on
  g.each((dt) => { quiet -= dt; if (quiet <= 0 && later.length && !g.busy && !g.paused && !g.cinema && !hud.sheets.childElementCount) { quiet = 3.4; later.shift()(); } });
  const say = (f) => { if (later.length < 6) later.push(f); };
  g.grow = {
    get own() { return own(); },
    get level() { return levelOf(own().xp); },
    has: (id) => { const u = UNLOCKS.find((x) => x.id === id); return Boolean(u) && levelOf(own().xp) >= u.level; },
    add(xp) {
      const up = gain(own(), xp);
      if (up.length) say(() => { const l = up.at(-1), u = UNLOCKS.filter((x) => up.includes(x.level)).map((x) => g.her(x.name)); sound.play('done'); hud.toast(`المستوى ${l.toLocaleString('ar-EG')}${u.length ? `: انفتح «${u.join('»، «')}»` : ''}`, 'good', 4200); });
      return up;
    },
    count(stat, n = 1) { for (const f of count(own(), stat, n)) { g.grow.add(f.xp); say(() => { sound.play('clue'); hud.toast(`إنجاز: ${g.her(f.name)}`, 'good', 4200); }); } },
    wear(slot, id) { const o = own(); if (id && !g.grow.has(id)) return false; if (id) o.wear[slot] = id; else delete o.wear[slot]; g.dressUp?.(g.who); g.save(); return true; },
  };
  const move = g.onMove; g.onMove = (k, a, v) => { move?.(k, a, v); if (a !== g.me) return; if (k === 'jump') g.grow.count('leaps'); if (k === 'vault') g.grow.count('vaults'); };
}
