import { describe, expect, it, vi } from 'vitest';
import { STORY_DAY, anjiAt, calls, dateOf, dayAfter, eat, pass, rested, ryanAt, step, wakes } from '../../src/game/winter/play/day.js';
import { LETTERS, REPLIES, answer, nextLetter } from '../../src/game/winter/play/letters.js';
import * as CALLS from '../../src/game/winter/play/calls.js';
import { DREAMS } from '../../src/game/winter/play/dreams.js';
import { ECHOES, FINDS } from '../../src/game/winter/play/events.js';
import { createAlerts } from '../../src/game/winter/play/alerts.js';
import { clean, createWinterSettings, fresh } from '../../src/game/winter/play/save.js';
import { SITES } from '../../src/game/winter/world/places.js';
import { SCENES } from '../../src/game/winter/story/index.js';

const HOURS = Array.from({ length: 96 }, (_, i) => i / 4);

describe('the days', () => {
  it('has a calendar the story fits into, and never goes back', () => {
    expect(dateOf(3)).toMatchObject({ n: 25, m: 11, feast: true });
    expect(dateOf(9).newyear && dateOf(10).newyear).toBe(true);
    expect(Object.keys(STORY_DAY).every((id) => SCENES.some((s) => s.id === id))).toBe(true);
    const l = SCENES.map((s) => STORY_DAY[s.id]).filter((x) => x !== undefined);
    expect(l).toEqual(l.toSorted((a, b) => a - b));
    expect(dayAfter(40, ['calm'])).toBe(40); expect(dayAfter(0, ['storm', 'feast'])).toBe(3);
  });
  it('gives both of them a day of their own: asleep, busy, out, reachable; always at a real place', () => {
    for (const at of [ryanAt, anjiAt]) for (let day = 0; day < 14; day++) for (const weather of ['clear', 'heavy']) {
      const l = HOURS.map((hour) => at({ hour, day, weather }));
      for (const p of l) { expect(p.site === null || Boolean(SITES[p.site])).toBe(true); expect(['free', 'busy', 'asleep']).toContain(p.reach); expect(p.text).toBeTruthy(); if (p.at) expect(p.at).toHaveLength(3); }
      expect(new Set(l.map((p) => p.id)).size).toBeGreaterThan(4);
      expect(l.filter((p) => p.reach === 'asleep').length / 4).toBeGreaterThan(5);
      expect(at({ hour: 3, day, weather })).toEqual(at({ hour: 27, day, weather }));
    }
    const day = [...Array(7).keys()].find((d) => !dateOf(d).off && !dateOf(d).feast), off = [...Array(7).keys()].find((d) => dateOf(d).off && !dateOf(d).feast);
    expect(ryanAt({ hour: 10, day }).reach).toBe('busy'); expect(ryanAt({ hour: 10, day: off }).reach).toBe('free');
  });
});

describe('what she needs', () => {
  it('comes slowly, is answered by eating and sleeping, and never runs out', () => {
    let n = rested();
    expect(calls(n)).toBe(null);
    n = pass(n, 8); expect(calls(n)?.k).toBe('food');
    n = eat(n); expect(step(n.food)).toBeGreaterThan(1);
    n = pass(n, 200); expect(Math.min(...Object.values(n))).toBeGreaterThanOrEqual(0.1);
    const z = wakes(22); expect(z).toMatchObject({ night: true, hour: 7.2 }); expect(z.hours).toBeCloseTo(9.2);
    n = pass(n, z.hours, { asleep: true }); expect(n.sleep).toBe(1); expect(n.energy).toBe(1); expect(n.food).toBeGreaterThan(0.2);
    expect(wakes(14)).toMatchObject({ night: false }); expect(pass({ ...rested(), energy: 0.3 }, 1, { resting: true }).energy).toBeGreaterThan(0.6);
  });
  it('one passing day is the same whether it is watched or skipped', () => {
    let a = rested(); for (let i = 0; i < 600; i++) a = pass(a, 0.01);
    const b = pass(rested(), 6);
    for (const k of Object.keys(b)) expect(a[k]).toBeCloseTo(b[k], 6);
  });
});

const ctx = (o = {}) => ({ hour: 10, day: 4, date: dateOf(o.day ?? 4), done: () => false, last: null, weather: 'cloudy', night: false, together: false, plan: 'work', reach: 'free', needs: rested(), gap: 0, away: false, told: true, wall: true, year: 0, shift: false, nye: false, ...o });
describe('the letters', () => {
  it('fit the moment, and do not repeat themselves for a long time', () => {
    const sent = [], said = [];
    for (let i = 0; i < 40; i++) { const hour = [7, 9.5, 12, 14, 17, 20, 21.5][i % 7], c = ctx({ hour, day: 4 + Math.floor(i / 7), last: 'calm', done: () => true }), l = nextLetter(c, sent, i); if (!l) continue; if (l.id !== 'g2') expect(LETTERS.find((x) => x.id === l.id).when(c)).toBe(true); sent.push(l.id); said.push(l.t); }
    expect(said.length).toBeGreaterThan(20);
    said.forEach((t, i) => expect(said.slice(Math.max(0, i - 12), i)).not.toContain(t));
  });
  it('he never writes while he stands beside her or sleeps', () => {
    for (const hour of HOURS) for (const o of [{ together: true }, { reach: 'asleep' }]) { const l = nextLetter(ctx({ hour, done: () => true, ...o }), [], 3); expect(l === null || l.from !== 'ryan').toBe(true); }
  });
  it('speaks only of what she really did', () => {
    const calm = { hour: 14, last: 'calm', done: () => true };
    expect(nextLetter(ctx({ ...calm, told: true }), [], 0).id).toBe('after-calm'); expect(nextLetter(ctx({ ...calm, told: false }), [], 0).id).toBe('after-calm-later');
    const can = (id, o) => LETTERS.find((l) => l.id === id).when(ctx({ done: () => true, ...o }));
    expect(can('h2', { hour: 12, day: 15, wall: false })).toBe(false); expect(can('h2', { hour: 12, day: 15 })).toBe(true);
    expect(can('e1', { hour: 17 })).toBe(false); expect(can('e1', { hour: 17, shift: true })).toBe(true); expect(can('promise', { year: 1, last: 'calm' })).toBe(false);
    for (let day = 0; day < 14; day++) { const d = dateOf(day); if (d.off || d.feast || d.newyear) expect(can('m5', { hour: 7, day, date: d })).toBe(false); }
    expect(can('nye', { nye: false })).toBe(false); expect(REPLIES.nye.go).toBe('story');
  });
  it('every button has an answer, whatever he is doing', () => {
    for (const l of LETTERS) { expect(l.t.length).toBeGreaterThan(0); for (const r of l.r) expect(REPLIES[r], `${l.id}: ${r}`).toBeTruthy(); }
    for (const r of Object.keys(REPLIES)) for (const reach of ['free', 'busy', 'asleep']) for (let s = 0; s < 4; s++) { const t = answer('ryan', r, ctx({ reach }), s); expect(typeof t).toBe('string'); if (reach !== 'asleep') expect(t.length).toBeGreaterThan(1); }
    for (const w of ['salam', 'hanna', 'sarkis']) expect(answer(w, 'thanks', ctx(), 1)).toBeTruthy();
  });
  it('nobody is watched, blamed, tested or hurried, on paper or on the phone', () => {
    const all = JSON.stringify([LETTERS.map((l) => l.t), REPLIES, CALLS]);
    // no guilt, no demands, no claim to know what she does outside the winter, no feelings kept as a score
    expect(all).not.toMatch(/ليش ما رديتي|ليش تأخرتي|لازم تردين|نسيتيني|زعلان|مقهور منچ|تركتيني|شفتچ تفتحين|أدري وين چنتي|وين چنتي|ويا منو|ممنوع|إذا تحبيني|أثبتي|نقاط|مستوى الحب/);
    // and nothing the owner kept out of the game: her family, proposals, medicine
    expect(all).not.toMatch(/نصيب|أهلچ|أهلي|الأهل|عائلت|عيلت|أبوچ|أمچ|بنيتي|بنتي|خطوب|خطيب|عرس|زواج|زفاف|عملية|مستشفى|والدچ/);
  });
  it('there are enough of them: at least forty letters in two voices each, on average', () => { expect(LETTERS.length).toBeGreaterThanOrEqual(40); expect(LETTERS.flatMap((l) => l.t).length).toBeGreaterThanOrEqual(75); expect(new Set(LETTERS.flatMap((l) => l.t)).size).toBe(LETTERS.flatMap((l) => l.t).length); });
  it('every talk on the phone has as many answers as questions', () => { for (const c of [...CALLS.CHATS, ...CALLS.RINGS]) expect(c.back).toHaveLength(c.ask.length); });
});

describe('the dreams', () => {
  it('are seven, each opened by something that happened, and none of them claims to be a record', () => {
    expect(DREAMS.map((d) => d.id)).toEqual(['lamps', 'road', 'garden', 'dogs', 'talk', 'echo', 'hope']);
    const w = (done) => ({ done });
    expect(DREAMS.filter((d) => d.when(w([]))).length).toBe(4); expect(DREAMS.filter((d) => d.when(w(SCENES.map((s) => s.id)))).length).toBe(7);
    expect(DREAMS[0].page).toContain('مو مثل ما صار');
  });
});

describe('what is kept', () => {
  it('reads an old save as it is, and gives it a phone, a calendar and a rested morning', () => {
    const old = { ...fresh(), done: ['dawn', 'back'] }; for (const k of ['day', 'apart', 'needs', 'phone', 'dreams']) delete old[k];
    const c = clean(old); expect(c.done).toEqual(['dawn', 'back']); expect(c.needs).toEqual(rested()); expect(c.phone).toEqual(fresh().phone); expect(c.dreams).toEqual([]);
  });
  it('lets nothing broken in, and keeps what is good through a round trip', () => {
    const c = clean({ ...fresh(), day: 'x', needs: { food: 9, sleep: null }, dreams: [3, 'road'], phone: { log: [{ w: 'ryan', t: 'هلا', at: 5, r: ['ok', 4] }, 7, { t: 1 }], calls: [{ w: 'ryan', k: 'hack' }], notes: 'no', meet: { site: 4 }, next: NaN, sent: ['m1', {}] } });
    expect(c.day).toBe(0); expect(c.needs.food).toBe(1); expect(c.dreams).toEqual(['road']);
    expect(c.phone).toMatchObject({ log: [{ w: 'ryan', t: 'هلا', at: 5, r: ['ok'] }], calls: [{ w: 'ryan', k: 'out', at: 0 }], notes: [], meet: null, next: 0, sent: ['m1'] });
    expect(clean(structuredClone(c))).toEqual(c);
    expect(clean({ ...fresh(), phone: { log: Array.from({ length: 500 }, (_, i) => ({ w: 'ryan', t: `${i}`, at: i })) } }).phone.log).toHaveLength(120);
  });
});

describe('the browser\'s notifications', () => {
  const make = (permission, ask = 'granted') => {
    const shown = [], N = function N(t, o) { shown.push([t, o.body]); }; N.permission = permission; N.requestPermission = vi.fn(async () => { N.permission = ask; return ask; });
    const mem = new Map(), settings = createWinterSettings({ storage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) } });
    return { N, shown, settings, a: createAlerts({ settings, win: { Notification: N, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout } }) };
  };
  it('are off and unasked until she presses the button', async () => {
    const { N, a, shown } = make('default');
    expect(a.state()).toBe('ask'); await a.show('x', 'y'); a.away(() => 'z', 0); await new Promise((r) => setTimeout(r, 5));
    expect(N.requestPermission).not.toHaveBeenCalled(); expect(shown).toEqual([]);
    expect(await a.allow()).toBe('on'); expect(await a.show('x', 'y')).toBe(true); expect(shown).toHaveLength(1);
    expect(a.off()).toBe('off'); expect(await a.show('x', 'y')).toBe(false);
  });
  it('take a no for an answer, once and for good', async () => {
    const { N, a, shown } = make('default', 'denied');
    expect(await a.allow()).toBe('denied'); await a.allow(); await a.allow();
    expect(N.requestPermission).toHaveBeenCalledTimes(1); expect(await a.show('x', 'y')).toBe(false); expect(shown).toEqual([]);
  });
  it('are simply absent where the browser has none', async () => { const { settings } = make('default'), a = createAlerts({ settings, win: {} }); expect(a.state()).toBe('none'); expect(await a.allow()).toBe('none'); a.back(); });
});

describe('what happens by itself', () => {
  it('remembers only at real places, after real scenes, in both their words', () => {
    for (const e of ECHOES) { expect(SITES[e.site], e.site).toBeTruthy(); expect(SCENES.some((s) => s.id === e.after), e.after).toBe(true); expect(e.ryan && e.anji && e.ryan !== e.anji).toBeTruthy(); }
    expect(new Set(ECHOES.map((e) => e.site)).size).toBe(ECHOES.length);
  });
  it('finds eight different things, and a save keeps which, when, and who was helped', () => {
    expect(new Set(FINDS.map((f) => f.id)).size).toBe(8); expect(FINDS.every((f) => f.name && f.t)).toBe(true);
    const c = clean({ ...fresh(), seen: ['find-bell', 'echo-market-anji'], picks: { van: 4, vans: 2, find: 97 } });
    expect(c.seen).toEqual(['find-bell', 'echo-market-anji']); expect(c.picks).toEqual({ van: 4, vans: 2, find: 97 });
  });
});
