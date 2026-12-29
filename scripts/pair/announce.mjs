/**
 * Tells both devices that something new is out: node scripts/pair/announce.mjs <mission|story|season|update>
 * `present` tells hers alone, in the owner's words, that something waits for her (docs/winter/PRESENT.md).
 * The owner's code is typed here (or given as OWNER_CODE), never kept. Each device's own settings and quiet hours decide
 * whether it shows.
 */
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';

const k = process.argv[2];
if (!['mission', 'story', 'season', 'update', 'present'].includes(k)) { console.error('usage: node scripts/pair/announce.mjs <mission|story|season|update|present>'); process.exit(2); }
const server = process.env.PAIR_SERVER ?? JSON.parse(readFileSync(new URL('../../pair.config.json', import.meta.url), 'utf8')).server;
if (!server) { console.error('pair.config.json has no server yet'); process.exit(2); }
let code = process.env.OWNER_CODE;
if (!code) { const io = createInterface({ input: process.stdin, output: process.stdout }); code = (await io.question('owner code: ')).trim(); io.close(); }
const body = JSON.stringify({ code, k }), r = await fetch(server.replace(/^ws/, 'http').replace(/\/room$/, '/announce'), { method: 'POST', headers: { 'content-type': 'application/json' }, body });
const a = await r.json().catch(() => ({}));
console.log(r.ok ? `told: ${JSON.stringify(a)}` : `not told (${r.status}): ${a.why ?? ''}`);
process.exitCode = r.ok ? 0 : 1;
