/**
 * What two people may do together, as pure functions of one shared document. The server runs these to decide; the game
 * runs the same ones to know what to offer. No DOM, no three.js, no clock of its own: `now` is always passed in.
 *
 * act(doc, who, move, now) → { ok, doc, say? } | { ok: false, why }   `say`: what both are told about it.
 */
export const ROLES = ['ryan', 'anji'];
export const other = (who) => (who === 'ryan' ? 'anji' : 'ryan');
export const PROTOCOL = 1;
export const CARS = ['zefiro', 'hers', 'gtr', 'lambo', 'rav4', 'hilux', 'navara'];
export const MIN = 60000;

/** What may be proposed. `place`: a site both walk to; `mission`: opens that mission when they say yes. */
export const PLANS = {
  walk: { title: 'مشية بالقرية', places: ['garden', 'market', 'church', 'school'] },
  cafe: { title: 'چاي يم سركيس', places: ['market'] },
  market: { title: 'سوگ العيد', places: ['market'] },
  sunset: { title: 'غروب على المطل', places: ['lookout', 'hormizd'] },
  photo: { title: 'صورة سوة', places: ['lookout', 'church', 'garden', 'hormizd', 'meeting'] },
  dogs: { title: 'الكلاب تلعب', places: ['garden'] },
  cook: { title: 'نطبخ بالبيت', places: ['garden'] },
  snow: { title: 'حرب ثلج', places: ['garden', 'school', 'meeting'] },
  hide: { title: 'ختيلة', places: ['garden', 'church', 'school'] },
  drive: { title: 'لفة بالسيارة', places: ['meeting', 'work', 'lookout'] },
  visit: { title: 'زيارة', places: ['ryanHome', 'anjiHome', 'garden'] },
  coop: { title: 'مهمة لاثنين', places: ['garden'] },
  story: { title: 'فصل من الحچاية', places: ['garden'] },
};

/** Small things handed from one to the other. Nothing changes hands before the other one takes it. */
export const GIFTS = { narcissus: 'باقة نرجس', tea: 'چاي حار', kleicha: 'كليچة', scarf: 'شال صوف', star: 'نجمة للشجرة', photo: 'صورة مطبوعة' };

/** Games: one asks, and nothing starts before the other says yes. `s`: how long a round lasts. */
export const GAMES = { snow: { title: 'حرب ثلج: أول من يصيب خمسة', pref: 'snow' }, hide: { title: 'ختيلة', s: 200, count: 20 }, tag: { title: 'لحّگني', s: 100 } };

/**
 * Missions for two. A step names who may finish it: 'both' (each does it), 'either', or one of them. `answer` is only
 * ever known to the one who found it: the other has to be told. Every place is a site and a point in its frame.
 */
export const MISSIONS = {
  halves: {
    title: 'ورقة مشگوگة نصين', text: 'نص ورقة عند كل واحد. الرقم ما يكتمل إلا إذا حچيتوا.',
    steps: [
      { id: 'r-half', who: 'ryan', at: ['church', -10.6, -9], label: 'نص ورقة', goal: 'دوّر نصك يم الكنيسة', tell: 'أول رقمين: {a}' },
      { id: 'a-half', who: 'anji', at: ['school', -11, 5], label: 'نص ورقة', goal: 'دوّري نصچ يم المدرسة', tell: 'آخر رقمين: {b}', with: 'r-half' },
      { id: 'lock', who: 'either', at: ['market', 8.6, 3.4], label: 'صندوق بقفل أرقام', goal: 'الصندوق بالسوگ. جمعوا الرقمين', code: 'ab' },
      { id: 'open', who: 'both', at: ['market', 8.6, 3.4], label: 'افتحوه سوة', goal: 'افتحوه سوة: كل واحد من صفحة', within: 6 },
    ],
  },
  wires: {
    title: 'ضوين بنفس اللحظة', text: 'زينة الشارع ما تشتغل إلا إذا انرفع المفتاحين سوة، كل واحد بطرف.',
    steps: [
      { id: 'r-box', who: 'ryan', at: ['garden', 17, 16], label: 'افحص الصندوق', goal: 'افحص صندوق الحديقة', tell: 'اللون الصح: {c}' },
      { id: 'a-pick', who: 'anji', at: ['garden', -17, 14], label: 'اختاري السلك', goal: 'صندوقچ بالطرف الثاني. اسألي ريان عن اللون', code: 'c' },
      { id: 'both-up', who: 'both', at: { ryan: ['garden', 17, 16], anji: ['garden', -17, 14] }, label: 'ارفع المفتاح', goal: 'عدّوا للثلاثة وارفعوا سوة', within: 3 },
    ],
  },
  star: {
    title: 'نجمة الثلاث قرى', text: 'كل علامة بمكان، وتنقرا بس لمن توصلون اثنينكم. سيارة وحدة تكفي.',
    steps: [
      { id: 'sh', who: 'both', at: ['meeting', 0, 3], label: 'اقروا العلامة', goal: 'أول علامة بساحة الشرفية', within: 30 },
      { id: 'tq', who: 'both', at: ['work', 0, 12], label: 'اقروا العلامة', goal: 'الثانية بتلسقف', within: 30 },
      { id: 'a-count', who: 'anji', at: ['lookout', 3, 4], label: 'عدّي الأضوية من فوگ', goal: 'أنجي تعد من المطل', tell: 'عدد الأضوية: {d}' },
      { id: 'r-set', who: 'ryan', at: ['lookout', -3, 4], label: 'اضبط النجمة', goal: 'ريان يضبط النجمة على العدد', code: 'd' },
      { id: 'lit', who: 'both', at: ['lookout', 0, 6], label: 'ولّعوها', goal: 'ولّعوها سوة', within: 6 },
    ],
  },
  // one drives, the other is the only one who sees where to
  road: {
    title: 'عين وستيرن', text: 'واحد يسوق وما يشوف العلامات. اللي يمه يشوفها ويدلّيه. بدّلوا الأدوار شگد ما تحبون.',
    steps: [
      { id: 'in', who: 'either', ride: true, at: ['garden', 0, 26], label: 'ابدوا', goal: 'اركبوا سوة بسيارة وحدة' },
      ...[['school', 'المدرسة'], ['church', 'الكنيسة'], ['clinic', 'دائرة البلدية'], ['market', 'السوگ'], ['fuel', 'محطة الوقود']].map(([site, name], i) => ({ id: `g${i}`, who: 'either', ride: true, pass: 13, road: site, goal: `دلّ السايق على ${name}`, blind: 'سوق. اللي يمك يعرف وين' })),
    ],
  },
};

/** The secrets of one run, from its seed. Both sides can work them out, so they are puzzles, not protection. */
export function secrets(seed) {
  let s = seed >>> 0 || 1;
  const next = (n) => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return Math.floor((s / 4294967296) * n); };
  const two = () => String(10 + next(90));
  const a = two(), b = two();
  return { a, b, ab: a + b, c: ['أحمر', 'أزرق', 'أخضر', 'أصفر'][next(4)], d: String(5 + next(15)) };
}

export const freshDoc = () => ({ v: 1, rev: 0, seats: {}, parked: {}, clock: null, plan: null, on: null, mission: null, ask: null, game: null, gift: null, got: { ryan: {}, anji: {} }, out: 'zefiro', scene: null, finished: {}, count: {}, no: { ryan: {}, anji: {} } });

const isNum = (v, m = 20000) => Number.isFinite(v) && Math.abs(v) <= m;
const no = (why) => ({ ok: false, why });

/** The steps that are open right now: the first unfinished one, and those that may be done alongside it. */
export function openSteps(m) {
  const def = MISSIONS[m?.id];
  if (!def) return [];
  const first = def.steps.find((s) => !m.done.includes(s.id));
  if (!first) return [];
  return def.steps.filter((s) => !m.done.includes(s.id) && (s === first || s.with === first.id));
}
export const mayDo = (step, who) => step.who === 'both' || step.who === 'either' || step.who === who;

const MOVES = {
  /** The first one in the world sets its hour and sky; the other steps into it. */
  clock(d, who, m, now, live) {
    if (!isNum(m.day, 1e5) || !isNum(m.hour, 24) || m.hour < 0 || m.day < 0) return no('bad');
    if (d.clock && live.other && !m.sleep) return no('set'); // while both are there nobody jumps the clock alone
    d.clock = { at: now, day: Math.floor(m.day), hour: m.hour, seed: d.clock?.seed ?? Math.floor(now % 1e6) };
    return {};
  },
  seat(d, who, m) {
    if (!CARS.includes(m.car) || !['driver', 'front'].includes(m.seat)) return no('bad');
    const s = (d.seats[m.car] ??= {});
    if (s[m.seat] && s[m.seat] !== who) return no('taken');
    if (m.seat === 'front' && s.driver !== other(who)) return no('empty'); // nobody rides in a car nobody drives
    if (d.no[other(who)].ride && m.seat === 'front') return no('declined');
    for (const c of Object.values(d.seats)) for (const k of Object.keys(c)) if (c[k] === who) delete c[k];
    s[m.seat] = who; delete d.parked[m.car];
    return {};
  },
  leave(d, who, m) {
    for (const [id, c] of Object.entries(d.seats)) for (const k of Object.keys(c)) if (c[k] === who) {
      delete c[k];
      if (k === 'driver') { delete c.front; if (Array.isArray(m.at) && m.at.length === 3 && m.at.every((v) => isNum(v))) d.parked[id] = m.at.slice(); }
    }
    return {};
  },
  /** What somebody does not want done to them. Each sets only their own. */
  prefer(d, who, m) {
    if (!['snow', 'ride', 'gesture'].includes(m.k)) return no('bad');
    if (m.on === false) d.no[who][m.k] = true; else delete d.no[who][m.k];
    if (m.k === 'snow' && m.on === false && d.game?.k === 'snow') d.game = null;
    return {};
  },
  plan(d, who, m, now) {
    const p = typeof m.k === 'string' && Object.hasOwn(PLANS, m.k) ? PLANS[m.k] : null;
    if (!p || !p.places.includes(m.place)) return no('bad');
    if (d.plan && d.plan.until > now && d.plan.from !== who) return no('waiting');
    if (m.k === 'coop' && !(typeof m.id === 'string' && Object.hasOwn(MISSIONS, m.id))) return no('bad');
    if (m.k === 'story' && !(typeof m.id === 'string' && /^[a-zA-Z]{2,20}$/.test(m.id))) return no('bad');
    d.plan = { k: m.k, place: m.place, from: who, at: now, until: now + 30 * MIN, ...(['coop', 'story'].includes(m.k) ? { id: m.id } : {}) };
    return { say: { k: 'plan', by: who } };
  },
  /** Yes, no, or «somewhere else»: then it is the other's turn to answer. */
  answer(d, who, m, now) {
    const p = d.plan;
    if (!p || p.until <= now) return no('gone');
    if (p.from === who) return m.yes === false ? ((d.plan = null), { say: { k: 'withdrawn', by: who } }) : no('own');
    if (m.instead) {
      const q = typeof m.instead.k === 'string' && Object.hasOwn(PLANS, m.instead.k) ? PLANS[m.instead.k] : null;
      if (!q || !q.places.includes(m.instead.place) || ['coop', 'story'].includes(m.instead.k)) return no('bad');
      d.plan = { k: m.instead.k, place: m.instead.place, from: who, at: now, until: now + 30 * MIN };
      return { say: { k: 'plan', by: who, instead: true } };
    }
    d.plan = null;
    if (m.yes !== true) return { say: { k: 'declined', by: who } };
    d.on = { k: p.k, place: p.place, at: now, there: {} };
    if (p.k === 'coop' && !d.mission) d.mission = { id: p.id, seed: Math.floor(now % 4294967295), done: [], held: {}, at: now };
    if (p.k === 'story') d.scene = { id: p.id, lead: p.from, at: now, n: (d.told = (d.told ?? 0) + 1) }; // never the same number twice, or an old chapter could be taken for this one
    return { say: { k: 'accepted', by: who, plan: p.k, place: p.place } };
  },
  there(d, who) {
    if (!d.on) return no('gone');
    d.on.there[who] = true;
    if (!d.on.there[other(who)]) return {};
    const k = d.on.k;
    d.count[k] = (d.count[k] ?? 0) + 1; d.on = null;
    return { say: { k: 'together', plan: k } };
  },
  drop(d, who) { if (!d.on) return no('gone'); d.on = null; return { say: { k: 'dropped', by: who } }; },

  mission(d, who, m, now) {
    if (!Object.hasOwn(MISSIONS, m.id ?? '')) return no('bad');
    if (d.mission) return no('busy');
    d.mission = { id: m.id, seed: Math.floor(now % 4294967295), done: [], held: {}, at: now };
    return { say: { k: 'mission', id: m.id, by: who } };
  },
  step(d, who, m, now) {
    if (!d.mission) return no('gone');
    const s = openSteps(d.mission).find((x) => x.id === m.id);
    if (!s) return no('closed');
    if (!mayDo(s, who)) return no('other');
    if (s.ride && !Object.values(d.seats).some((c) => c.driver && c.front)) return no('apart'); // both in one car, or it does not count
    if (s.code && String(m.answer ?? '') !== secrets(d.mission.seed)[s.code]) return no('wrong');
    if (s.who === 'both') {
      d.mission.held[who] = { id: s.id, at: now };
      const h = d.mission.held[other(who)];
      if (!h || h.id !== s.id || now - h.at > (s.within ?? 10) * 1000) return { say: { k: 'hold', by: who, id: s.id } };
      d.mission.held = {};
    }
    d.mission.done.push(s.id);
    if (openSteps(d.mission).length) return { say: { k: 'step', by: who, id: s.id } };
    const id = d.mission.id;
    d.finished[id] = (d.finished[id] ?? 0) + 1; d.mission = null;
    return { say: { k: 'finished', id } };
  },
  quit(d, who) { if (!d.mission) return no('gone'); d.mission = null; return { say: { k: 'quit', by: who } }; },

  /** Which of his cars stands outside, for both. Only he takes one out. */
  out(d, who, m) { if (who !== 'ryan' || !CARS.includes(m.car) || m.car === 'hers') return no('bad'); if (d.out === m.car) return no('same'); if (Object.keys(d.seats[d.out] ?? {}).some((k) => d.seats[d.out][k] === 'anji')) return no('taken'); d.out = m.car; return {}; },
  /** «تلعبين؟»: an invitation to a game stands for a minute. */
  ask(d, who, m, now, live) {
    if (!Object.hasOwn(GAMES, m.k ?? '')) return no('bad');
    if (!live.other) return no('alone');
    if (GAMES[m.k].pref && d.no[other(who)][GAMES[m.k].pref]) return no('declined');
    if (d.game || (d.ask && d.ask.until > now)) return no('busy');
    d.ask = { k: m.k, from: who, until: now + MIN };
    return { say: { k: 'ask', by: who, game: m.k } };
  },
  gift(d, who, m, now, live) {
    if (typeof m.k !== 'string' || !Object.hasOwn(GIFTS, m.k)) return no('bad');
    if (!live.other) return no('alone');
    if (d.no[other(who)].gesture) return no('declined');
    if (d.gift && d.gift.until > now) return no('busy');
    d.gift = { k: m.k, from: who, until: now + MIN };
    return { say: { k: 'gift', by: who, gift: m.k } };
  },
  take(d, who, m, now) {
    const f = d.gift;
    if (!f || f.until <= now) return no('gone');
    if (f.from === who) { if (m.yes !== false) return no('own'); d.gift = null; return {}; }
    d.gift = null;
    if (m.yes !== true) return { say: { k: 'not-now', by: who } };
    const mine = ((d.got ??= { ryan: {}, anji: {} })[who]); mine[f.k] = (mine[f.k] ?? 0) + 1;
    return { say: { k: 'gifted', by: f.from, gift: f.k } };
  },
  reply(d, who, m, now) {
    const a = d.ask;
    if (!a || a.until <= now) return no('gone');
    if (a.from === who) { if (m.yes !== false) return no('own'); d.ask = null; return {}; }
    d.ask = null;
    if (m.yes !== true) return { say: { k: 'not-now', by: who, game: a.k } };
    const G = GAMES[a.k];
    d.game = { k: a.k, at: now, ...(G.s ? { until: now + G.s * 1000 } : {}), ...(a.k === 'snow' ? { score: { ryan: 0, anji: 0 }, to: 5 } : a.k === 'hide' ? { it: a.from, open: now + G.count * 1000 } : { it: a.from, since: now }) };
    return { say: { k: 'game', game: a.k, by: a.from } };
  },
  /** Hide and seek: the one who seeks came near enough. Tag: it was touched, and now it is the other's turn. */
  caught(d, who, m, now) {
    const q = d.game;
    if (!q || q.it !== who || q.k === 'snow') return no('gone');
    if (now > q.until) return no('late');
    if (q.k === 'tag') { if (now - q.since < 2500) return no('soon'); q.it = other(who); q.since = now; return { say: { k: 'tagged', by: who } }; }
    if (now < q.open) return no('soon');
    d.game = null; d.count.hide = (d.count.hide ?? 0) + 1;
    return { say: { k: 'found', by: who, s: Math.round((now - q.open) / 1000) } };
  },
  /** The time is up; either may say so, and the clock decides. */
  'time-up'(d, who, m, now) {
    const q = d.game;
    if (!q?.until || now < q.until) return no('soon');
    d.game = null; d.count[q.k] = (d.count[q.k] ?? 0) + 1;
    return { say: { k: 'over', game: q.k, won: other(q.it) } };
  },
  /** Said by the one who was hit: nobody scores by claiming it. */
  hit(d, who, m, now) {
    if (d.no[who].snow) return no('declined');
    if (d.lastHit && d.lastHit.who === who && now - d.lastHit.at < 400) return no('soon');
    d.lastHit = { who, at: now };
    const by = other(who);
    if (d.game?.k !== 'snow') return { say: { k: 'hit', by } };
    const q = d.game;
    q.score[by]++;
    if (q.score[by] < q.to) return { say: { k: 'hit', by, score: { ...q.score } } };
    const score = q.score; d.game = null; d.count.snow = (d.count.snow ?? 0) + 1;
    return { say: { k: 'won', by, score } };
  },
  'end-game'(d, who) { if (!d.game) return no('gone'); d.game = null; return { say: { k: 'peace', by: who } }; },
  'end-scene'(d, who, m) { if (!d.scene) return no('gone'); if (m.n !== undefined && m.n !== d.scene.n) return no('old'); d.scene = null; return { say: { k: 'scene-over', by: who } }; },
};

/** live: { other: is the other one in the world now }. The document given is never changed. */
export function act(doc, who, move, now, live = { other: false }) {
  if (!ROLES.includes(who) || typeof move !== 'object' || move === null || !Object.hasOwn(MOVES, move.do ?? '')) return no('bad');
  const d = structuredClone(doc), r = MOVES[move.do](d, who, move, now, live);
  if (r.ok === false) return r;
  d.rev = doc.rev + 1;
  return { ok: true, doc: d, ...(r.say ? { say: r.say } : {}) };
}

/** Somebody left the world: the seats they held are free, and nothing waits for their hand. */
export function gone(doc, who, at = null) {
  const d = structuredClone(doc);
  MOVES.leave(d, who, { at });
  if (d.mission) delete d.mission.held[who];
  if (d.on) delete d.on.there[who];
  d.game = null; d.ask = null; d.gift = null; d.scene = null; d.rev = doc.rev + 1;
  return d;
}

/** The hour both are in: one game hour is 95 seconds, as it is alone. */
export function hourAt(clock, now) { const h = clock.hour + (now - clock.at) / 95000; return { day: clock.day + Math.floor(h / 24), hour: ((h % 24) + 24) % 24 }; }
/** The sky, changing at the same moment for both. */
export function skyAt(clock, now) { const l = ['clear', 'cloudy', 'snow', 'after', 'snow', 'cloudy', 'rain', 'heavy'], n = Math.floor((now - clock.at) / 300000) + clock.seed; return l[(Math.imul(n + 7, 2654435761) >>> 0) % l.length]; }

// ── the body, thirty numbers at most, checked before it is passed on ──
const POSES = ['stand', 'sit', 'crouch', 'drive', 'ride'];
/** A body as it is sent, or null when anything in it is not what it should be. */
export function cleanBody(b) {
  if (typeof b !== 'object' || b === null) return null;
  const n = (v, m) => (isNum(v, m) ? Math.round(v * 1000) / 1000 : null);
  const o = { x: n(b.x), z: n(b.z), y: n(b.y, 3000), r: n(b.r, 7), v: n(b.v, 80), s: ['world', 'home'].includes(b.s) ? b.s : 'away', p: POSES.includes(b.p) ? b.p : 'stand', t: n(b.t, 1e13) };
  if (Object.values(o).includes(null)) return null;
  if (b.c !== undefined) { const c = b.c; if (!Array.isArray(c) || c.length !== 9 || !CARS.includes(c[0]) || !c.slice(1).every((v) => isNum(v))) return null; o.c = [c[0], ...c.slice(1).map((v) => Math.round(v * 1000) / 1000)]; }
  if (b.d !== undefined) { const d = b.d; if (!Array.isArray(d) || d.length !== 4 || !d.slice(0, 3).every((v) => isNum(v)) || !['stand', 'sit', 'lie', 'sniff', 'bow', 'shake'].includes(d[3])) return null; o.d = [...d.slice(0, 3).map((v) => Math.round(v * 1000) / 1000), d[3]]; }
  if (b.m !== undefined) { if (typeof b.m !== 'string' || !/^[a-z]{1,12}$/.test(b.m)) return null; o.m = b.m; }
  return o;
}
