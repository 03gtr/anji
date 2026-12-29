/**
 * The same room on this computer, for tests and for trying it with two browsers: node server/pair/host.mjs [port]
 * A WebSocket server of the smallest kind (RFC 6455, text frames, no extensions). Not for the internet.
 */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { answer } from './present.mjs';
import { createRoom } from './room.mjs';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const frame = (op, data) => { const n = data.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | op; b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2); return b; })(); return Buffer.concat([h, data]); };

export async function startHost({ port = 0, owner = 'local-owner-code-for-tests', now, push = async () => 'ok', present = null } = {}) {
  const kv = new Map(), all = new Set(), pushed = [], asked = [];
  let timer = null, slow = 0, shut = false, given = present; // { get(key, type) }: what waits for her
  const store = { get: (k) => structuredClone(kv.get(k)), put: (k, v) => void kv.set(k, structuredClone(v)), del: (ks) => ks.forEach((k) => kv.delete(k)), list: (p) => new Map([...kv].filter(([k]) => k.startsWith(p)).sort(([a], [b]) => (a < b ? -1 : 1))) };
  const make = () => createRoom({ store, owner, now, present: async () => given?.get('list', 'json') ?? null, conns: () => all, push: async (s, m) => { pushed.push(m); return push(s, m); }, wake: (at) => { clearTimeout(timer); timer = setTimeout(() => room.alarm(), Math.min(2 ** 31 - 1, Math.max(0, at - (now ?? Date.now)()))); timer.unref?.(); } });
  let room = make();
  const server = createServer(async (q, r) => {
    const a = await answer({ path: q.url.split('?')[0], method: q.method, origin: q.headers.origin, allowed: /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(q.headers.origin ?? ''), range: q.headers.range, get: async (k, type) => given?.get(k, type) ?? null });
    if (a) { asked.push([q.method, q.url, a.status]); r.writeHead(a.status, a.headers); return r.end(a.body ?? undefined); }
    r.writeHead(q.url === '/health' ? 200 : 404, { 'content-type': 'application/json' }); r.end(q.url === '/health' ? '{"ok":true,"ready":true,"push":false}' : '{}');
  });
  server.on('upgrade', (q, s) => {
    if (shut) return void s.destroy();
    if (q.url !== '/room') return s.destroy();
    s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(q.headers['sec-websocket-key'] + GUID).digest('base64')}\r\n\r\n`);
    s.setNoDelay(true);
    let buf = Buffer.alloc(0), text = [], ended = false, bye = false, heard = 0, dead = false;
    const end = () => { if (ended) return; ended = true; all.delete(c); s.destroy(); room.close(c); };
    const put = (b) => { if (!ended && !dead && s.writable) (slow ? setTimeout(() => s.write(b), slow) : s.write(b)); };
    const c = { meta: { ip: q.socket.remoteAddress ?? '' }, keep() {}, send: (m) => put(frame(1, Buffer.from(JSON.stringify(m)))), close(code, why) { const w = Buffer.from(why ?? ''), b = Buffer.alloc(2 + w.length); b.writeUInt16BE(code); w.copy(b, 2); all.delete(c); bye = true; s.write(frame(8, b)); setTimeout(() => s.destroy(), 60); }, cut: () => s.destroy(), seen: () => heard, /** As when a phone loses its network: neither side is told. */ mute() { dead = true; } };
    all.add(c); room.open(c);
    s.on('data', (d) => {
      if (dead) return; heard = (now ?? Date.now)();
      buf = Buffer.concat([buf, d]);
      for (;;) {
        if (buf.length < 2) return;
        const fin = buf[0] & 0x80, op = buf[0] & 15; let n = buf[1] & 127, o = 2;
        if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; }
        if (n > 1e6 || !(buf[1] & 128)) return end();
        if (buf.length < o + 4 + n) return;
        const mask = buf.subarray(o, o + 4), body = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) body[i] ^= mask[i & 3];
        buf = buf.subarray(o + 4 + n);
        if (op === 8) { if (!bye) s.write(frame(8, body.subarray(0, 2))); return end(); } // said once, by each
        if (op === 9) put(frame(10, body)); else if (op < 3) { text.push(body); if (fin) { const t = Buffer.concat(text).toString(); text = []; if (all.has(c)) room.message(c, t); } }
      }
    });
    s.on('close', end); s.on('error', end);
  });
  await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  return {
    port: server.address().port, url: `ws://127.0.0.1:${server.address().port}/room`, kv, pushed, asked, give(p) { given = p; }, conns: () => [...all], /** No new line gets in, as when a device has no network. */ refuse: (on) => { shut = on; }, get room() { return room; },
    /** What a host does by itself when it is moved: memory is lost, storage and nothing else stays. */
    forget() { for (const c of [...all]) c.cut(); room = make(); }, delay(ms) { slow = ms; },
    stop: () => new Promise((ok) => { clearTimeout(timer); for (const c of [...all]) c.cut(); server.close(ok); }),
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const h = await startHost({ port: Number(process.argv[2] ?? 8787) }); console.log(`${h.url}  owner's code: local-owner-code-for-tests`); }
