// @vitest-environment node
/** What the published game may hold and reach: no key, no model, one line to one room, and nobody who answers in a person's name. */
import fs from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk('src').filter((x) => /\.(js|css|html)$/.test(x)), read = (f) => fs.readFileSync(f, 'utf8');

it('holds no key and no address of a model, and one file opens one line to the address it is given', () => {
  for (const f of files) {
    const s = read(f), line = path.normalize(f) === path.normalize('src/game/winter/duo/link.js');
    expect(s, f).not.toMatch(/sk-ant|anthropic|api\.openai|from '[^']*server\//i);
    if (line) { expect(s.match(/new Socket\(/g)).toHaveLength(1); expect(s).toContain('new Socket(server)'); expect(s).not.toMatch(/wss?:\/\//); }
    if (f.includes('winter')) expect(line ? s.replace('globalThis.WebSocket', '') : s, f).not.toMatch(/(?:globalThis|window|self)\.fetch|\bfetch\(\s*['"`]|await fetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
  }
  expect(read('package.json')).not.toContain('anthropic');
  expect(read('vite.config.js')).toContain("`connect-src ${PAIR.server ? new URL(PAIR.server).origin : \"'none'\"}`");
  expect(JSON.parse(read('pair.config.json')).server).toMatch(/^$|^wss:\/\/[a-z0-9.-]+\/room$/);
});
it('nothing in the game answers words somebody typed: the old responder is gone, and no file asks for it', () => {
  for (const p of ['server/ryan', 'src/game/winter/play/chat.js', 'src/game/winter/play/private-words.js']) expect(fs.existsSync(p), p).toBe(false);
  for (const f of files) expect(read(f), f).not.toMatch(/['"][^'"]*\/(chat|private-words)\.js['"]|createTalk/);
  expect(read('src/game/winter/play/phone.js')).not.toMatch(/\bsay\(text\)|createTalk/);
});
it('no owner’s code, private key or recovery secret is written in anything that is published or committed for the room', () => {
  for (const f of [...files, 'server/pair/wrangler.toml', 'pair.config.json']) expect(read(f), f).not.toMatch(/OWNER_CODE\s*=\s*["'][^"']|VAPID_PRIVATE\s*=\s*["'][^"']|BEGIN [A-Z ]*PRIVATE KEY/);
});
