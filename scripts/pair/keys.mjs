/**
 * Makes what the room needs, once: node scripts/pair/keys.mjs
 * The public key goes into pair.config.json and server/pair/wrangler.toml; the two secrets are for `wrangler secret put`
 * and are shown once, here, on the owner's own screen. Nothing is written to disk.
 */
import { webcrypto as c } from 'node:crypto';
const b64 = (b) => Buffer.from(b).toString('base64url');
const k = await c.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
console.log(`VAPID_PUBLIC   ${b64(await c.subtle.exportKey('raw', k.publicKey))}`);
console.log(`VAPID_PRIVATE  ${(await c.subtle.exportKey('jwk', k.privateKey)).d}`);
console.log(`OWNER_CODE     ${b64(c.getRandomValues(new Uint8Array(15)))}`);
