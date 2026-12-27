import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CHAPTERS, CLUES, MEMORIES, SCENES } from '../../src/game/winter/story/index.js';
import { learns } from '../../src/game/winter/story/kit.js';
import { LETTERS } from '../../src/game/winter/play/letters.js';

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk('src/game/winter').filter((f) => f.endsWith('.js') && !/[\\/]assets[\\/]/.test(f));
const ALL = files.map((f) => [f, readFileSync(f, 'utf8')]);
const story = ALL.filter(([f]) => /[\\/]story[\\/]/.test(f)).map(([, t]) => t).join('\n');
/** Only what a player can read: strings with Arabic letters. */
const words = ALL.flatMap(([f, t]) => [...t.matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*?[\u0600-\u06ff](?:\\.|(?!\1)[^\\])*?)\1/gs)].map((m) => [f, m[2]]));

describe('the rules of the story', () => {
  it('reads something', () => expect(words.length).toBeGreaterThan(500));
  it('never speaks of a family, an engagement, a wedding, or anything medical', () => { const no = /أهلچ|أهلي|أهله|الأهل|عائلت|عيلت|أبوچ|أبوها|أبوي|والد(?!چچ|كاكين)|أمچ|أمها|يرفضون|خطوب|خطبة|خطيب|زواج|زوج|تزوج|عرس|عروس|مهر |محبس|خاتم|عملية|مستشفى|طبيب|دكتور|جراح|مرض|مريض/; for (const [f, w] of words) expect(no.test(w) ? `${f}: ${w.slice(0, 90)}` : '').toBe(''); });
  it('never says he forgot her or left her', () => { for (const [f, w] of words) expect(/(ريان|هو) (نساچ|نسى أنجي|تركچ|عافچ|عافها)|نسيتچ(?! )/.test(w) ? `${f}: ${w}` : '').toBe(''); });
  it('never writes the private names', () => { for (const [f, t] of ALL) for (const n of ['\u062a\u062d\u0645\u064a\u0644\u0629', '\u0643\u0648\u0628\u0631\u0627']) expect(t.includes(n) ? f : '').toBe(''); });
  it('gives Jojo no motive and never calls it proof about anybody real', () => { expect(story).toContain('ما چان دقيق'); expect(/قصة حقيقية|شخص حقيقي|بالواقع صار/.test(story)).toBe(false); });
  it('says the two lines it was built around', () => { expect(story.replace(/\\'|’/g, "'")).toContain("But they don't get to decide our tomorrow"); expect(story).toContain('Some are still waiting to become real'); });
  it('does not say «ما نسيت» again and again', () => { const n = (story.match(/ما نسي(ت|تچ)/g) ?? []).length; expect(n).toBeLessThanOrEqual(4); });
});
describe('what one of them learns, the other one’s book does not miss for no reason', () => {
  const of = (f) => ALL.find(([k]) => k.endsWith(f))[1];
  it('what Anji reads at the table and what she tells Ryan on the bench are written down for the one who learnt it', () => {
    const g = { w: { clues: ['ticket'] } }; learns(g, 'ticket', 'card'); expect(g.w.clues).toEqual(['ticket', 'card']);
    expect(of('c3-weight.js')).toContain('await things[c].go(); learns(g, c);'); for (const k of ['ticket', 'ledger', 'lantern', 'card', 'boxes', 'knock', 'wall', 'stay', 'source']) expect(CLUES[k], k).toBeTruthy();
    expect(of('c6-neighbours.js')).toContain("learns(g, 'stay', 'source')");
  });
  it('his word at midnight reaches her device, where his letters come: the one that keeps it is not lost', () => { expect(of('c5-feast.js')).toContain('g.w.picks.year = 0'); expect(LETTERS.find((l) => l.id === 'promise').when({ year: 0, last: 'boxes', done: () => true, wall: null })).toBe(true); });
});
describe('its shape', () => {
  it('has seventeen scenes in seven parts, each with a side of its own for him and for her', () => { expect(SCENES.map((s) => s.id)).toEqual(['dawn', 'back', 'lanterns', 'boot', 'market', 'dark', 'storm', 'count', 'jojo', 'weight', 'prints', 'here', 'feast', 'newyear', 'boxes', 'chain', 'calm']); for (const c of CHAPTERS) expect(SCENES.some((s) => s.chapter === c.id), c.id).toBe(true); for (const s of SCENES) for (const who of ['ryan', 'anji']) { expect(typeof s.play[who], `${s.id} ${who}`).toBe('function'); expect(typeof (s.title[who] ?? s.title), `${s.id} ${who}`).toBe('string'); } expect(SCENES.filter((s) => s.manual).map((s) => s.id)).toEqual(['newyear', 'boxes']); });
  it('lets Anji find the stories one by one, before anybody explains them to her', () => {
    const t = ALL.find(([f]) => /c6-neighbours/.test(f))[1], at = (x) => { const i = t.indexOf(x); expect(i, x).toBeGreaterThan(0); return i; };
    const steps = ["g.clue('boxes'", "g.clue('stay'", "g.clue('knock'", "g.clue('source'", "g.clue('wall'", "g.ring('ryan')", "g.comes('anji'", 'مو كل الناس تتمنى الخير للغير', "title: 'القرار إلچ'", "g.clue('mended'"].map(at);
    expect(steps).toEqual(steps.toSorted((a, b) => a - b));
    // he says he does not know the man's heart, and sends her to nobody's door in anger
    expect(t).toContain('ما أعرف شنو بگلبه'); expect(/ننتقم|انتقام|أكسره|أضربه|نفضحه|هددي|أهدده/.test(t)).toBe(false);
  });
  it('writes down every clue and memory it hands out', () => { for (const m of story.matchAll(/g\.clue\('([^']+)'/g)) expect(CLUES[m[1]], m[1]).toBeTruthy(); for (const m of story.matchAll(/(?:g\.remember\(|once: )'([^']+)'/g)) expect(MEMORIES[m[1]], m[1]).toBeTruthy(); });
  it('hands the player a hint with every goal', () => { const goals = [...story.matchAll(/g\.goal\((?!null)/g)].length, bare = [...story.matchAll(/g\.goal\((['"`])(?:(?!\1).)*\1, [^,()[\]]+\);/g)].length; expect(goals).toBeGreaterThan(20); expect(bare).toBe(0); });
});
