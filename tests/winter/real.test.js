import { describe, it, expect } from 'vitest';
import { phoneNumber, smsHref, telHref } from '../../src/game/winter/play/real.js';
import { POSTS, cleanFeed, feedOf, keyOf } from '../../src/game/winter/play/feed.js';
import { readFileSync } from 'node:fs';

describe('out of the game', () => {
  it('takes a number as people write it, in either digits, and nothing that is none', () => {
    expect(phoneNumber('+1 (555) 010-0199')).toBe('+15550100199'); expect(phoneNumber('٠٥٥٥ ٠١٠ ٠١٩')).toBe('0555010019'); expect(phoneNumber('0555 010 019')).toBe('0555010019');
    for (const x of ['', null, '12', '*#06#', '*21*0555010019#', 'javascript:1', '5550100199;ext=1', '1'.repeat(16)]) expect(phoneNumber(x), String(x)).toBe(''); expect(telHref('*#06#')).toBe('');
  });
  it('writes a message link without anybody in it, and the text cannot leave its field', () => { expect(smsHref('أهلاً & سهلاً?x=1#')).toBe(`sms:?&body=${encodeURIComponent('أهلاً & سهلاً?x=1#')}`); expect(decodeURIComponent(smsHref('ا'.repeat(900)).split('body=')[1])).toHaveLength(300); });
  it('never keeps a number, never reads an address book, never presses by itself', () => { const t = readFileSync('src/game/winter/play/real.js', 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); for (const x of ['localStorage', 'storage', 'contacts.', 'g.save', 'g.w.', 'console.', 'setTimeout', 'fetch(']) expect(t, x).not.toContain(x); });
});
describe('«لمّة»', () => {
  it('says only what has happened', () => { const none = { stats: {}, done: () => false }, all = { stats: { wins: 1, pranks: 5 }, done: () => true }, w = { done: [] }, c = { weather: 'clear' }; const a = feedOf(w, none, c).map((p) => p.id), b = feedOf(w, all, c).map((p) => p.id); expect(a).toContain('lost'); expect(a).not.toContain('found'); expect(b).toContain('found'); expect(b).not.toContain('lost'); expect(new Set(POSTS.map((p) => p.id)).size).toBe(POSTS.length); });
  it('keeps no picture, only which one', () => { const k = keyOf({ src: 'data:image/jpeg;base64,abcdef' }); expect(k).toMatch(/^s\d+$/); expect(cleanFeed({ like: ['bread', 'x', 'bread'], mine: [{ k, t: 'لقطة', n: 5 }, { k: 5 }, null] })).toEqual({ like: ['bread'], mine: [{ k, t: 'لقطة', n: 5 }] }); });
  it('is no other company under another name', () => { expect(JSON.stringify(POSTS)).not.toMatch(/tik ?tok|تيك ?توك|instagram/i); });
});
