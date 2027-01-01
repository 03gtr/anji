/** The two booths that are played on a board: the heater's pipes and the steps of a dance. Pure. */
import { rng } from '../coop/logic.js';

// ── the heater: tiles are turned until the warm water reaches the other end ──
export const SIZE = 4, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** A tile is the set of its open sides as bits: up 1, right 2, down 4, left 8. */
export const turned = (t, n = 1) => { let v = t; for (let i = 0; i < n % 4; i++) v = ((v << 1) & 15) | (v >> 3); return v; };
/** Which tiles the water reaches from the first one, coming in from the left. */
export function reached(tiles) {
  const seen = new Set(), q = []; if (tiles[0] & 8) { seen.add(0); q.push(0); }
  while (q.length) { const k = q.shift(), x = k % SIZE, y = Math.floor(k / SIZE); DIRS.forEach(([dx, dy], i) => { const a = x + dx, b = y + dy, n = b * SIZE + a; if (!(tiles[k] & (1 << i)) || a < 0 || b < 0 || a >= SIZE || b >= SIZE || seen.has(n) || !(tiles[n] & (1 << ((i + 2) % 4)))) return; seen.add(n); q.push(n); }); }
  return seen;
}
/** Out at the right side of the last tile. */
export const warm = (tiles) => reached(tiles).has(SIZE * SIZE - 1) && Boolean(tiles.at(-1) & 2);
export function heater(seed) {
  const r = rng(seed, 5);
  for (;;) {
    // a way that wanders from the first tile to the last, never through itself
    const path = [0], been = new Set(path); while (path.length && path.at(-1) !== SIZE * SIZE - 1) { const k = path.at(-1), x = k % SIZE, y = Math.floor(k / SIZE), next = r.mix([0, 1, 2, 3]).map((i) => [x + DIRS[i][0], y + DIRS[i][1]]).filter(([a, b]) => a >= 0 && b >= 0 && a < SIZE && b < SIZE).map(([a, b]) => b * SIZE + a).find((n) => !been.has(n)); if (next === undefined) path.pop(); else { path.push(next); been.add(next); } }
    if (path.length < 9 || path.length > 13) continue;
    const right = Array.from({ length: SIZE * SIZE }, () => r.pick([3, 5, 3, 7])), side = (a, b) => DIRS.findIndex(([dx, dy]) => a % SIZE + dx === b % SIZE && Math.floor(a / SIZE) + dy === Math.floor(b / SIZE));
    path.forEach((k, i) => { right[k] = (i ? 1 << side(k, path[i - 1]) : 8) | (i < path.length - 1 ? 1 << side(k, path[i + 1]) : 2); });
    const tiles = right.map((t) => turned(t, r.int(0, 3))); if (warm(tiles)) continue;
    const par = path.reduce((n, k) => { let i = 0; while (turned(tiles[k], i) !== right[k]) i++; return n + i; }, 0); if (par < 7) continue; return { tiles, right, par, path };
  }
}

// ── the dance: a line of steps, one on each beat ──
export const STEPS = ['يمين', 'يسار', 'دبكة'], BEATS = [0.86, 0.76, 0.68], BARS = 12;
export function dance(seed) { const r = rng(seed, 9); return BEATS.map((beat) => { const four = [r.int(0, 1), 0, 0, 2]; four[1] = 1 - four[0]; four[2] = four[0]; const other = [four[1], four[1], four[0], 2]; return { beat, steps: [...four, ...(r() < 0.5 ? four : other), ...other].slice(0, BARS) }; }); }
/** What a step is worth, so many seconds from its beat. Wide on purpose: it is a dance, not a test. */
export const stepWorth = (off, right) => (!right ? 0 : Math.abs(off) <= 0.17 ? 3 : Math.abs(off) <= 0.36 ? 2 : 0);
export const danceScore = (got) => Math.round((got / (BEATS.length * BARS * 3)) * 100);

// ── what the camera is asked for ──
export const SIGHTS = [
  { site: 'church', r: 95, up: 8, clue: 'صوته يوصل لكل بيت، وهو ما يتحرك من مكانه.', help: 'يدگ بالأعياد. باوع لفوگ.' }, { site: 'hormizd', r: 300, up: 10, clue: 'بيت بلا طابوگ. الجبل نفسه صار حيطانه.', help: 'بالصخر، فوگ القرية. الطريق إله لفّات.' },
  { site: 'market', r: 70, up: 3, clue: 'كلمن يجي وإيده فارغة، ويروح وإيده مليانة.', help: 'هناك العم حنّا يحچي ويا الكل.' }, { site: 'meeting', r: 60, up: 4, clue: 'تلبس مرة بالسنة، وكل القرية تجي تشوفها.', help: 'شجرة، بس مو شجرة البيت. بالشرفية.' },
  { site: 'school', r: 60, up: 3, clue: 'فيها جرس، وكلمن يسمعه يركض برّه مو جوّه.', help: 'مكان چان بيه طباشير وواجبات.' }, { site: 'lookout', r: 26, up: 1, clue: 'مكان ما بيه شي، بس كل شي ينشاف منه.', help: 'آخر درب الجبل.' },
  { site: 'garden', r: 60, up: 3, clue: 'أول مكان بالحچاية، وآخر مكان ترجعله.', help: 'إنت تعرفه. بيه أرجوحة وكلاب.' }, { site: 'fuel', r: 50, up: 3, clue: 'السيارات تشرب هنا، والناس تنتظر.', help: 'على الشارع العام، يم أول القرية.' },
];
export const sights = (seed, n = 3) => rng(seed, 3).mix(SIGHTS).slice(0, n);
/** Where something is buried round a point: `ok(x, z)` says whether one can stand there. */
export function buried(seed, [x, z], ok, n = 3) { const r = rng(seed, 7), out = []; for (let i = 0; i < 900 && out.length < n; i++) { const a = r() * 6.2832, d = 11 + r() * 27, p = [x + Math.cos(a) * d, z + Math.sin(a) * d]; if (ok(...p) && out.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 13)) out.push(p); } return out; }
export const warmth = (d) => (d < 1.9 ? 4 : d < 6 ? 3 : d < 13 ? 2 : d < 24 ? 1 : 0);
