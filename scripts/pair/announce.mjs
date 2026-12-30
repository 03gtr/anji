/**
 * Tells both devices that something new is out: node scripts/pair/announce.mjs <mission|story|season|update>
 * `present` tells each of the two devices, in the owner's words, of what waits for both (docs/winter/PRESENT.md).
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
/** What each device's answer means. Nothing here can say that a notification was seen, or even shown. */
const MEANS = {
  ok: 'the push service took it for this device (that it was shown is not known)', nosub: 'not sent: notifications were never switched on there. On that device: the phone in the game, notifications', unpaired: 'not sent: this device is not paired', off: 'not sent: news of updates is switched off there',
  seen: 'not sent: the game is open there and being looked at; it is told inside the game', quiet: 'not sent: it is that person’s quiet hours. Send it again later', soon: 'not sent again: one went out less than a minute ago', gone: 'not sent: the device no longer takes notifications; they have to be switched on there again', error: 'the push service did not take it. Try again in a while',
};
if (r.ok && k === 'present') for (const w of ['ryan', 'anji']) console.log(`${w}: ${a[w]}, ${MEANS[a[w]] ?? 'an answer this script does not know'}`);
else console.log(r.ok ? `told: ${JSON.stringify(a)}` : `not told (${r.status}): ${a.why ?? ''}`);
process.exitCode = r.ok ? 0 : 1;
