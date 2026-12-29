/**
 * The room on Cloudflare: one Worker, one Durable Object, one pair. Everything that is decided is in room.mjs.
 * Secrets (wrangler secret put …): OWNER_CODE, VAPID_PRIVATE. Settings (wrangler.toml): ORIGINS, VAPID_PUBLIC, VAPID_SUBJECT.
 * PRESENT, a KV store, holds what waits for her (present.mjs, scripts/pair/present-put.mjs).
 * Nothing is logged here: no address, no message, no place.
 */
import { DurableObject } from 'cloudflare:workers';
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { answer, LIST } from './present.mjs';
import { createRoom, LIMITS, samePair } from './room.mjs';

let keys = null; // asked once for as long as this copy of the Worker lives: its settings do not change under it

const allowed = (request, env) => String(env.ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean).includes(request.headers.get('Origin') ?? '');

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url), room = () => env.ROOM.get(env.ROOM.idFromName('one'));
    if (pathname === '/health') return Response.json({ ok: true, ready: String(env.OWNER_CODE ?? '').length >= LIMITS.code, push: await (keys ??= samePair(env.VAPID_PUBLIC, env.VAPID_PRIVATE)) });
    if (pathname === '/room') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return allowed(request, env) ? room().fetch(request) : new Response('no', { status: 403 });
    }
    // from the owner's own computer (scripts/pair/announce.mjs), never from a page
    if (pathname === '/announce' && request.method === 'POST' && !request.headers.get('Origin') && Number(request.headers.get('Content-Length') ?? 1e9) < 400) return room().fetch(request);
    const a = await answer({ path: pathname, method: request.method, origin: request.headers.get('Origin'), allowed: allowed(request, env), range: request.headers.get('Range'), get: async (k, type) => env.PRESENT?.get(k, type) ?? null });
    return a ? new Response(a.body, { status: a.status, headers: a.headers }) : new Response('not here', { status: 404 });
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const kv = ctx.storage, seen = new WeakMap();
    const wrap = (ws) => {
      let c = seen.get(ws);
      if (!c) { c = { meta: ws.deserializeAttachment() ?? {}, send(m) { try { ws.send(JSON.stringify(m)); } catch { /* it has just gone */ } }, close: (code, why) => ws.close(code, why), keep: () => ws.serializeAttachment(c.meta), seen: () => ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0 }; seen.set(ws, c); }
      return c;
    };
    this.wrap = wrap;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', '"pong"')); // answered without waking the room
    this.room = createRoom({
      owner: env.OWNER_CODE ?? '',
      present: async () => env.PRESENT?.get(LIST, 'json') ?? null,
      store: { get: (k) => kv.get(k), put: (k, v) => kv.put(k, v), del: async (ks) => { for (let i = 0; i < ks.length; i += 128) await kv.delete(ks.slice(i, i + 128)); }, list: (prefix) => kv.list({ prefix }) },
      conns: () => ctx.getWebSockets().map(wrap),
      wake: (at) => { ctx.waitUntil(kv.setAlarm(at)); },
      push: async (sub, m) => {
        if (!env.VAPID_PRIVATE || !env.VAPID_PUBLIC) return 'error';
        try {
          const o = await buildPushPayload({ data: JSON.stringify(m), options: { ttl: 86400, urgency: m.k === 'letter' ? 'high' : 'normal', topic: m.k } }, { ...sub, expirationTime: null }, { subject: env.VAPID_SUBJECT, publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE });
          const r = await fetch(sub.endpoint, { ...o, redirect: 'manual', signal: AbortSignal.timeout(10000) });
          return r.status === 404 || r.status === 410 ? 'gone' : r.ok ? 'ok' : 'error';
        } catch { return 'error'; }
      },
    });
  }
  async fetch(request) {
    if (new URL(request.url).pathname === '/announce') {
      let b; try { b = JSON.parse((await request.text()).slice(0, 400)); } catch { b = {}; }
      const r = await this.room.announce(b?.code, b?.k, request.headers.get('CF-Connecting-IP') ?? '');
      return Response.json(r, { status: r.ok ? 200 : r.why === 'wait' ? 429 : 403 });
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    const c = this.wrap(server); c.meta.ip = request.headers.get('CF-Connecting-IP') ?? ''; c.keep();
    await this.room.open(c);
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, m) { await this.room.message(this.wrap(ws), m); await this.room.settled(); }
  async webSocketClose(ws) { await this.room.close(this.wrap(ws)); }
  async webSocketError(ws) { await this.room.close(this.wrap(ws)); }
  async alarm() { await this.room.alarm(); }
}
