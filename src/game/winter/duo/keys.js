/**
 * Who this device is, and sealing what only the other one may read. Nothing here is invented: device keys are WebCrypto's
 * P-256, made so that they cannot be exported; letters are sealed with HPKE (RFC 9180, authenticated mode) by @hpke/core;
 * what the invitation carries is stretched with HKDF. docs/winter/TOGETHER.md says what this protects and what it does not.
 */
import { Aes256Gcm, CipherSuite, DhkemP256HkdfSha256, HkdfSha256 } from '@hpke/core';

const C = () => globalThis.crypto, te = new TextEncoder(), td = new TextDecoder();
const suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes256Gcm() });
export const b64 = (b) => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const sha = async (s) => hex(await C().subtle.digest('SHA-256', te.encode(s)));
export const newId = () => b64(C().getRandomValues(new Uint8Array(16)));

export async function newDevice() {
  const sign = await C().subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']), box = await C().subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  const raw = async (k) => b64(await C().subtle.exportKey('raw', k.publicKey)), pub = { sign: await raw(sign), box: await raw(box) };
  return { sign, box, pub, id: await sha(pub.sign) };
}
/** Signs what the room asked, for this one connection only. */
export const signed = async (me, ...parts) => b64(await C().subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, me.sign.privateKey, te.encode(['sg-pair-1', ...parts].join('|'))));

// ── the one link: the way into «حديقة أنجي», and the only one ──
export const printOf = async (pub) => (await sha(`${pub.sign}|${pub.box}`)).slice(0, 32);
const stretch = async (token, what, bytes) => new Uint8Array(await C().subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('sg-pair-1'), info: te.encode(what) }, await C().subtle.importKey('raw', unb64(token), 'HKDF', false, ['deriveBits']), bytes * 8));
export const newToken = () => b64(C().getRandomValues(new Uint8Array(32)));
/** The only part of the link the room ever sees, and it keeps only its hash. */
export const authOf = async (token) => b64(await stretch(token, 'auth', 32));
export const linkOf = async (token, pub, page) => `${page}#sg-${token}.${await printOf(pub)}`;
export const readLink = (s) => { const m = /#?sg-([A-Za-z0-9_-]{43})\.([0-9a-f]{32})\s*$/.exec(String(s ?? '')); return m ? { token: m[1], print: m[2] } : null; };
const wrapOf = async (token, use) => C().subtle.importKey('raw', await stretch(token, 'keys', 32), 'AES-GCM', false, [use]), WRAP = te.encode('sg-keys-1');
/**
 * Anji's keys, made on his device for one link and wrapped (AES-256-GCM) with a part of the link the room never sees. Whoever
 * has the link has the keys, on any phone and whether or not he is there; whoever has only what the room keeps has nothing.
 * `more`: what else her next phone needs of his (vault.js): the key of her sealed save, and the one of his that she keeps for him.
 */
export async function newPass(more = null) {
  const token = newToken(), make = async (name, uses) => { const k = await C().subtle.generateKey({ name, namedCurve: 'P-256' }, true, uses), { x, y, d } = await C().subtle.exportKey('jwk', k.privateKey); return [b64(await C().subtle.exportKey('raw', k.publicKey)), { x, y, d }]; };
  const [sign, s] = await make('ECDSA', ['sign', 'verify']), [box, b] = await make('ECDH', ['deriveBits']), iv = C().getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await C().subtle.encrypt({ name: 'AES-GCM', iv, additionalData: WRAP }, await wrapOf(token, 'encrypt'), te.encode(JSON.stringify({ s, b, more })))), out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
  return { token, hash: await sha(await authOf(token)), pub: { sign, box }, keys: b64(out) };
}
/** The keys out of what the room handed over, as this device keeps them: from here on they cannot be read out again. Throws when they are not the link's. */
export async function openPass(token, keys) {
  const w = unb64(keys), { s, b, more } = JSON.parse(td.decode(await C().subtle.decrypt({ name: 'AES-GCM', iv: w.slice(0, 12), additionalData: WRAP }, await wrapOf(token, 'decrypt'), w.slice(12))));
  const pair = async ({ x, y, d }, name, priv, pub) => { const k = { kty: 'EC', crv: 'P-256', x, y, ext: true }, alg = { name, namedCurve: 'P-256' }; return { privateKey: await C().subtle.importKey('jwk', { ...k, d }, alg, false, priv), publicKey: await C().subtle.importKey('jwk', k, alg, true, pub) }; };
  const sign = await pair(s, 'ECDSA', ['sign'], ['verify']), box = await pair(b, 'ECDH', ['deriveBits'], []), raw = async (k) => b64(await C().subtle.exportKey('raw', k.publicKey)), pub = { sign: await raw(sign), box: await raw(box) };
  return { me: { sign, box, pub, id: await sha(pub.sign) }, more };
}
/** Was it signed by the device these keys belong to? */
export async function isSigned(key, sig, ...parts) { try { return await C().subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await C().subtle.importKey('raw', unb64(key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), unb64(sig), te.encode(['sg-pair-1', ...parts].join('|'))); } catch { return false; } }
/** The password of his panel never leaves his device: what is sent is this, slow to work out on purpose, and the room keeps only its hash. */
export const panelKey = async (words, salt) => b64(await C().subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: 600000 }, await C().subtle.importKey('raw', te.encode(String(words).normalize('NFKC')), 'PBKDF2', false, ['deriveBits']), 256));
/** Eight characters at least, not one or two repeated, and nothing shaped like an e-mail address: that is no secret. */
export const goodWord = (w) => { const s = String(w).normalize('NFKC'); return [...s].length >= 8 && new Set(s).size > 2 && !/\S@\S+\.\S/.test(s); };

// ── sealing ──
const point = async (k) => suite.kem.deserializePublicKey(unb64(k).buffer);
const label = (kind, from, to) => te.encode(`sg-${kind}-1|${from}|${to}`);
/** Lengths are rounded up, so that they do not tell a yes from a no. */
const PAD = 256;
export async function seal(me, mate, kind, id, value) {
  const raw = te.encode(JSON.stringify(value)), text = new Uint8Array(Math.ceil((raw.length + 1) / PAD) * PAD).fill(32); text.set(raw);
  const s = await suite.createSenderContext({ recipientPublicKey: await point(mate.box), senderKey: me.box, info: label(kind, me.pub.box, mate.box) }), ct = new Uint8Array(await s.seal(text, te.encode(id))), enc = new Uint8Array(s.enc), out = new Uint8Array(enc.length + ct.length);
  out.set(enc); out.set(ct, enc.length);
  return b64(out);
}
/** Throws when it was not written by the other one, for this one, as this very letter. */
export async function open(me, mate, kind, id, sealed) {
  const b = unb64(sealed), r = await suite.createRecipientContext({ recipientKey: me.box, enc: b.slice(0, 65).buffer, senderPublicKey: await point(mate.box), info: label(kind, mate.box, me.pub.box) });
  return JSON.parse(td.decode(await r.open(b.slice(65).buffer, te.encode(id))));
}
