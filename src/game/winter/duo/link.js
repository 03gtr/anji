/**
 * The line between the two devices: pairing, staying connected, letters, and what is done in «حديقة أنجي». It knows
 * nothing about three.js or pages; ui/duo.js shows it and duo/world.js lives on it.
 *   state: 'off' (never paired or left) | 'connecting' | 'on' | 'elsewhere' (open on another page) | 'changed' (the other
 *          one's keys are not the ones that were agreed on: nothing is sent)
 */
import { authOf, goodWord, isSigned, linkOf, newDevice, newId, newPass, newToken, open, openPass, panelKey, printOf, readLink, seal, sha, signed } from './keys.js';
import { freshDoc, other, ROLES } from './rules.js';

const WAIT = [600, 1500, 3000, 6000, 12000, 25000];
export const TEXT_MAX = 1200;
/** Why a phone is not one of the two any more: moved to another, shut out by him, or left by her own word. */
const OUT = ['moved', 'replaced', 'revoked', 'left'];
const isId = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(s);
const alike = (a, b) => Boolean(a && b && a.sign === b.sign && a.box === b.box);

/** The order they are read in: by the room's time, and what has not left this device yet comes last. */
const queued = (l) => (l.me && l.st === 'wait' && !l.gone ? 1 : 0), inOrder = (a, b) => queued(a) - queued(b) || a.at - b.at;

export function createLink({ server, box, page = '', Socket = globalThis.WebSocket, beat = 20000 }) {
  const subs = new Map(), pending = new Map();
  const L = { door: null, locked: false, locking: false, saves: {}, again: false, state: 'off', loaded: false, role: null, mate: null, paired: false, online: { ryan: {}, anji: {} }, doc: freshDoc(), where: { ryan: 0, anji: 0 }, push: false, prefs: null, letters: [], invite: null, problem: null, typing: false, skew: 0, panel: { set: false, salt: null }, share: { read: true, typing: true } };
  let gaveUp = 0; // how often she said «not now»: a try that had not begun by then does not begin
  let me = null, ws = null, tries = 0, timer = 0, pulse = 0, heard = 0, alive = true, inWorld = null, doing = null, shown = true, busy = Promise.resolve(), typeT = 0, probe = 0;
  let via = null; // hers: the link her keys came with (its hash). The same one opened again leads straight in
  let was = null, making = false; // his: the keys her seat had before these, for what was still on its way; and whether a link is being made
  let greeted = 0; // the first coming-in of her phone that this device has told him of
  let agreed = null; // the keys his device put into the link: no others can take her seat
  let proof = null, answer = null, asks = 0; // his panel, open on this page until `proof.until`; and who waits for the room's word about it
  let spent = { ids: [], floor: 0 }; // letters that were wiped from here: an old copy of one is not a new letter
  let order = null; // his «shut her phone out», signed, until the room has done it
  let sharing = 0; // until when she said yes to being seen on the real map, by this page's own clock. The room's word is not enough
  L.on = (k, f) => { const s = subs.get(k) ?? subs.set(k, new Set()).get(k); s.add(f); return () => s.delete(f); };
  const emit = (k, v) => { for (const f of [...(subs.get(k) ?? [])]) { try { f(v); } catch (e) { console.error('[winter] duo', k, e); } } };
  const set = (o) => { Object.assign(L, o); emit('change'); };
  const say = (m) => { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(m)); return true; };
  const ready = () => L.state === 'on' && L.paired && L.mate;
  /** Her phone is shut out and the new one is not here yet: what he writes stays on his device until it is. */
  const open2 = () => ready() && !L.locked && !L.locking;
  L.now = () => Date.now() + L.skew;
  L.other = () => (L.role ? other(L.role) : null);
  /** This device belongs to the pair, whether or not the room has been reached yet. */
  L.bound = () => L.paired || Boolean(L.role && L.mate && L.state !== 'changed');
  L.theirs = () => (L.role ? L.online[other(L.role)] ?? {} : {});

  // ── what this device remembers ──
  const keep = async () => { await box.put('who', { role: L.role, mate: L.mate, was, via, share: L.share, agreed, greeted }); };
  let read, begun = new Promise((ok) => { read = ok; }); // until this device has read what it remembers, nobody knows whose it is: what is asked before waits for that
  const recall = () => (begun = remember().finally(read));
  const remember = async () => {
    me = (await box.get('me')) ?? null;
    const w = await box.get('who');
    L.letters = (await box.letters()).sort(inOrder);
    L.role = w?.role ?? null; L.mate = w?.mate ?? null; L.share = { ...L.share, ...w?.share }; agreed = w?.agreed ?? null; greeted = w?.greeted ?? 0; was = w?.was ?? null; via = w?.via ?? null; if (!doing?.link) doing = null;
    spent = { ids: [], floor: 0, ...(await box.get('spent')) };
    order = (await box.get('lock')) ?? null; L.locking = Boolean(order);
    L.invite = (await box.get('link')) ?? null; proof = null; // no clock ends it and no use: only his word. The room says whether it still stands when the line is there
    await L.onRecall?.(); L.loaded = true; emit('change'); emit('letters');
    if (me && L.role) connect();
    return L;
  };
  L.start = recall;
  const identity = async () => { me ??= (await box.get('me')) ?? null; /* another page of this device may have made it */ if (!me) { me = await newDevice(); await box.put('me', me); } return me; };

  // ── the connection ──
  function connect() {
    clearTimeout(timer);
    if (!alive || !server || ws) return;
    sharing = 0; // the yes was for the line that is gone: a new one is a new question
    set({ state: 'connecting', problem: null });
    let s; try { s = new Socket(server); } catch { return again(); }
    ws = s; heard = Date.now(); let up = false; s.onopen = () => { up = true; };
    clearInterval(pulse); pulse = setInterval(() => { if (ws !== s) return; if (Date.now() - heard > beat * 2.4) { drop(s); if (L.state === 'on') emit('lost'); return again(); } if (s.readyState === 1) s.send('ping'); }, beat);
    s.onmessage = (e) => { if (ws !== s) return; heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (m === 'pong') return; busy = busy.then(() => (ws === s ? hear(m) : null)).catch((x) => console.error('[winter] duo', x)); };
    s.onclose = (e) => { if (ws !== s) return; ws = null; clearInterval(pulse); busy = busy.then(() => closed(e.code, e.reason)); };
    // a line that never opened is over with its error: not everything that runs this says «close» after it, and she would wait most of a minute
    s.onerror = () => { if (!up && ws === s) s.onclose({ code: 1006, reason: '' }); };
  }
  const drop = (s) => { if (ws === s) ws = null; clearInterval(pulse); try { s.close(); } catch { /* it was closing */ } };
  function again(soon = false) { if (!alive || ws || !(L.role || doing)) return; set({ state: 'connecting', online: { ryan: {}, anji: {} } }); clearTimeout(timer); timer = setTimeout(connect, soon ? 60 : WAIT[Math.min(tries++, WAIT.length - 1)] * (0.8 + Math.random() * 0.4)); }
  async function closed(code, why) {
    ended('line');
    if (L.state === 'on') emit('lost'); // once, not at every try that fails
    if (code === 4001) return set({ state: 'elsewhere', online: { ryan: {}, anji: {} } });
    if (code === 4003) return OUT.includes(String(why).split(' ')[0]) ? shutOut(why) : forget(why);
    if (code === 4005) return again(true);
    again();
  }
  /** The network came back, or the page did: no need to sit out the pause. A line that looks open is asked for a word: after a sleep it may lead nowhere. */
  L.nudge = () => {
    if (!alive || L.state === 'elsewhere' || !(L.role || doing)) return;
    if (!ws) { tries = 0; return connect(); }
    if (ws.readyState !== 1 || probe) return;
    const s = ws, asked = Date.now(); s.send('ping'); probe = setTimeout(() => { probe = 0; if (ws === s && heard < asked) L.lost(); }, Math.min(5000, beat));
  };
  /** The device says there is no network. The browser does not close the line for that: without this it would look alive for most of a minute. */
  L.lost = () => { if (!alive || !ws) return; const was = L.state; drop(ws); tries = 0; if (was === 'on') emit('lost'); again(); };
  /** «كمّل بهذه الصفحة»: what the other page wrote down meanwhile is read first, or this one would go on with what was true before it. */
  L.here = async () => { if (L.state !== 'elsewhere') return; L.state = 'off'; await busy; await shelf; await recall(); };
  L.eyes = (on) => { shown = on; say({ t: 'eyes', on }); if (on) L.nudge(); };
  L.stop = () => { L.whereOff(); alive = false; clearTimeout(timer); clearTimeout(probe); clearTimeout(rest); clearInterval(pulse); clearTimeout(typeT); for (const p of pending.values()) p.end({ ok: false, why: 'closed' }); pending.clear(); const s = ws; ws = null; try { s?.close(1000); } catch { /* gone */ } };
  /**
   * This phone is not one of the two any more: its key is thrown away, for the room would not take it again. After a loss
   * («revoked») the letters go too. After a move they stay, for whoever holds it is its owner. The game's saves are never touched.
   */
  const nobody = () => ({ role: null, mate: null, was: null, via: null, share: L.share, agreed: null, greeted: 0 });
  /** Another page of this phone is in already, with newer keys: this one is only not the page that is open. */
  const passed = () => { doing = null; sharing = 0; pending.forEach((p) => p.end({ ok: false, why: 'line' })); pending.clear(); clearTimeout(timer); set({ state: 'elsewhere', problem: null, online: { ryan: {}, anji: {} } }); };
  async function shutOut(word) {
    let [why, proof] = String(word).split(' '), lost = false;
    if (L.role === 'ryan' && why !== 'replaced') return again(); // nobody can say that of his phone
    // «lost» erases, so it counts only with his own signature on it for this very phone: a room that makes it up erases nothing
    if (why === 'revoked') { lost = Boolean(me && L.mate && proof) && (await isSigned(L.mate.sign, proof, 'lock', me.pub.sign)); if (!lost) why = 'unpaired'; }
    // erased before anything here says «not paired»: a page killed in between asks the room again next time, and is told again
    if (!(await box.part(me?.id, { erase: lost, who: nobody() }))) return passed();
    const id = me?.id; me = null;
    // once more when the memory is empty too: something may have been on its way to the storage behind the first erasing
    if (lost) { L.letters = []; spent = { ids: [], floor: 0 }; emit('lost-phone'); await box.part(id, { erase: true, who: nobody() }); }
    L.role = null; L.mate = null; await forget(why, true); if (lost) emit('letters');
    emit('out', why);
  }
  const noOrder = async () => { order = null; L.locking = false; await box.del('lock'); };
  /** Said again on every line until the room answers that her phone is out; over when it is, or when that phone is not hers any more. Somebody who came in meanwhile with the very link he wanted stopped is who it was meant for. */
  const press = async () => { if (!order) return; if (!L.locked && L.mate && order.sign !== L.mate.sign && alike(order.pub, L.mate)) { order = { ...order, sign: L.mate.sign, sig: await signed(me, 'lock', L.mate.sign) }; await box.put('lock', order); } if (L.locked || (L.mate && order.sign !== L.mate.sign)) { await noOrder(); return emit('change'); } if (ready()) say({ t: 'lock', sign: order.sign, sig: order.sig }); };
  async function forget(why, done = false) {
    const wasRyan = L.role === 'ryan' && why !== 'replaced'; if (!wasRyan && !done && !(await box.part(me?.id, { key: true, who: nobody() }))) return passed();
    doing = null; agreed = null; proof = null; sharing = 0; was = null; via = null; await noInvite(); await noOrder(); pending.forEach((p) => p.end({ ok: false, why: 'unpaired' })); pending.clear();
    set({ paired: false, mate: null, role: wasRyan ? 'ryan' : null, state: 'off', problem: why || 'unpaired', doc: freshDoc() });
    if (wasRyan) await keep(); emit('unpaired', why);
    if (wasRyan) again(true); else { const s = ws; ws = null; try { s?.close(1000); } catch { /* gone */ } }
  }

  /** The link kept here is over; `of`: only if it is that one. */
  const noInvite = async (of = L.invite?.hash) => { if (!L.invite || L.invite.hash !== of) return; if (alike(agreed, L.invite.pub)) agreed = null; L.invite = null; await box.del('link'); };
  /** What the room says is good, and what he can copy here, are one and the same. A new one the room has not answered for yet stays, except on a new line. */
  const standing = async (of, afresh = false) => { const v = L.invite; if (!v) return; if (v.hash === of) { if (!v.ok) { v.ok = true; await box.put('link', v); } } else if (v.ok || afresh) await noInvite(); };
  /**
   * The one link, made by itself as soon as his panel is open and there is none: he only copies it. It carries keys made for
   * her here, so her phone needs no yes of his, and he takes no others for hers.
   */
  const ensure = async () => {
    const may = () => L.role === 'ryan' && L.state === 'on' && L.panelOn() && !L.invite; if (making || !may()) return; making = true;
    try { const p = await newPass((await L.forHer?.()) ?? null), link = await linkOf(p.token, me.pub, page); if (!may()) return; agreed = p.pub; L.invite = { hash: p.hash, link, pub: p.pub }; await keep(); await box.put('link', L.invite); say({ t: 'link', hash: p.hash, sign: p.pub.sign, box: p.pub.box, keys: p.keys }); } finally { making = false; }
    emit('change');
  };
  L.ensure = ensure;
  /** What the other one sealed: with her keys of now, or, for a while after a change, with those she had before. */
  const openTheirs = async (kind, id, ct) => { try { return await open(me, L.mate, kind, id, ct); } catch (e) { if (!was) throw e; return open(me, was, kind, id, ct); } };
  /** Her phone came in for the first time, by the room's word: he is told once, also when he was away at that moment. */
  const arrived = async () => { const at = L.door?.in; if (L.role !== 'ryan' || !L.paired || !at || at === greeted) return; greeted = at; await keep(); emit('joined'); };
  const HEAR = {
    async ask(m) {
      L.skew = m.now - Date.now(); L.n = m.n;
      if (doing?.owner) { const { code, again: twice } = doing.owner; return say({ t: 'owner', code, again: twice, sign: me.pub.sign, box: me.pub.box, sig: await signed(me, 'owner', m.n, me.pub.sign, me.pub.box) }); }
      if (doing?.link) return say({ t: 'keys', auth: await authOf(doing.link.token) });
      say({ t: 'in', id: me.id, sig: await signed(me, 'in', m.n, me.id) });
    },
    /** What the link opens: her keys, for this phone, and his. The link says which ones his have to be; the room does not decide that. */
    async keys(m) {
      const q = doing?.link; if (!q) return;
      try { if ((await printOf(m.mate)) !== q.print) throw new Error('keys'); q.got = await openPass(q.token, m.keys); q.mate = { sign: m.mate.sign, box: m.mate.box }; } catch { return noWay('keys'); }
      const k = q.got.me; say({ t: 'in', id: k.id, sig: await signed(k, 'in', L.n, k.id) });
    },
    async you(m) {
      const q = doing?.link; if (!ROLES.includes(m.who) || (q && m.who !== 'anji')) return;
      if (q?.got) { me = q.got.me; L.mate = q.mate; via = q.of; await box.put('me', me); await L.fromHim?.(q.got.more); } // in: from now on this phone knows itself, with no link
      if (m.paired && !L.mate && alike(agreed, m.mate)) { L.mate = agreed; agreed = null; } // she came in while he was away
      // the same, in the place of an earlier phone of hers: what that one had written still waits for him
      const moved = m.paired && L.mate && !alike(L.mate, m.mate) && alike(agreed, m.mate); if (moved) { was = L.mate; L.mate = agreed; agreed = null; }
      const first = L.role !== m.who || moved || Boolean(q), mates = L.mate; tries = 0;
      L.role = m.who; L.skew = m.now - Date.now(); doing = null;
      if (m.panel) { L.panel = { set: m.panel.set === true, salt: m.panel.salt }; if (proof && L.panel.set && proof.until > Date.now()) say({ t: 'panel-open', key: proof.key }); else proof = null; } // a new line knows nothing of the panel that is open here; and it is his way out also when the keys are wrong
      if (m.paired && mates && !alike(m.mate, mates)) { set({ state: 'changed', paired: false, problem: 'keys' }); return; }
      if (m.paired && !mates) { set({ state: 'changed', paired: false, problem: 'keys' }); return; } // never agreed on here: only his yes to the keys he was shown makes a pair
      if (!m.paired && mates) { L.mate = null; }
      set({ state: 'on', paired: m.paired, doc: m.doc, online: m.online, where: mine(m.where), push: m.push, prefs: m.prefs, problem: null, saves: m.saves ?? {}, door: m.door ?? null, locked: Boolean(m.door?.locked) });
      await keep();
      if (L.role === 'ryan') await standing(m.door?.link, true);
      if (!shown) say({ t: 'eyes', on: false });
      if (inWorld) say({ t: 'world', on: true, build: inWorld });
      for (const [id, p] of pending) say({ t: 'do', id, move: p.move });
      if (first && m.paired) await waiting();
      if (!m.paired) await noOrder(); else await press();
      if (first) emit('paired');
      emit('hello', first);
      if (L.role === 'anji') say({ t: 'here' }); await arrived(); q?.end('in');
      handed.clear(); clearTimeout(rest); rest = 0; emit('ready'); flush(); settle(); await ensure();
    },
    async linked(m) { await standing(m.of); emit('change'); },
    async paired(m) {
      if (L.paired && alike(L.mate, m.mate)) { if (m.door) { set({ door: m.door, locked: Boolean(m.door.locked) }); await arrived(); } return; }
      if (L.role !== 'ryan' || !alike(agreed, m.mate)) return set({ state: 'changed', paired: false, problem: 'keys' }); // not the ones he put into the link
      if (L.mate) was = L.mate; L.mate = agreed; agreed = null; set({ paired: true, again: m.again === true, door: m.door ?? null, locked: false }); await press(); await keep(); await waiting(); emit('paired'); emit('hello', true); flush(); await arrived();
    },
    panel(m) {
      const mine = answer && m.q === answer.q;
      if (!m.open) proof = null; else if (mine && answer.key) proof = { key: answer.key, until: m.open - L.skew };
      set({ panel: { set: m.set === true, salt: m.salt } }); if (mine) ended(m.why ?? 'ok'); return ensure();
    },
    async door(m) { const had = L.door; if (m.door?.locked) sharing = 0; Object.assign(L, { door: m.door, locked: Boolean(m.door?.locked) }); await standing(m.door?.link); if (L.locked) await press(); emit('change'); emit('door', had); await arrived(); await ensure(); },
    /** What the vault (duo/vault.js) asked the room, and what the other device keeps for it. */
    ...Object.fromEntries(['keep-ok', 'keep-no', 'keep-got', 'kept', 'part', 'saves', 'pass-ok'].map((t) => [t, (m) => { if (m.saves) set({ saves: m.saves }); emit('vault', m); }])),
    async pass(m) { if (!ready() || !['hold', 'yours'].includes(m.k)) return; let v = null; try { v = await openTheirs(m.k, m.id, m.ct); } catch { /* not from the other one: thrown away */ } if (v) await L.onPass?.(m.k, v); say({ t: 'passed', k: m.k, id: m.id }); },
    async unpaired(m) { await noOrder(); if (L.state === 'changed') L.state = 'on'; await noInvite(); agreed = null; was = null; sharing = 0; if (m.doc) L.doc = m.doc; if (L.role === 'ryan') { set({ paired: false, mate: null, locked: false, door: m.door ?? null, problem: null }); await keep(); emit('unpaired', m.why); await ensure(); } },
    async no(m) {
      if (doing?.link) return noWay(OUT.includes(String(m.why).split(' ')[0]) || m.why === 'unknown' ? 'invite' : m.why);
      if (OUT.includes(String(m.why).split(' ')[0])) { drop(ws); return shutOut(m.why); }
      if (m.why === 'old' && doing) { doing = null; me = null; await box.del('me'); await keep(); drop(ws); return set({ state: 'off', problem: 'old' }); }
      if (['code', 'wait', 'exists', 'closed'].includes(m.why) && doing?.owner) { doing = null; drop(ws); return set({ state: 'off', problem: m.why }); }
      if (m.why === 'unknown') { drop(ws); return forget('replaced'); }
      if (m.of && m.of === L.invite?.hash) { await noInvite(); await keep(); set({ problem: m.why === 'bad' ? 'often' : L.problem }); }
      if (m.why === 'panel') { proof = null; ended('panel'); emit('change'); }
      emit('refused', m.why);
    },
    online(m) { set({ online: m.online }); },
    doc(m) { if (m.doc.rev < L.doc.rev && m.doc.v === L.doc.v && !m.say) return; L.doc = m.doc; emit('doc', m.say ?? null); emit('change'); },
    done(m) { const p = pending.get(m.id); if (p) { pending.delete(m.id); p.end(m); } },
    b(m) { emit('b', m.b); }, fx(m) { emit('fx', m.e); }, sc(m) { emit('sc', m); },
    typing(m) { clearTimeout(typeT); set({ typing: m.on }); if (m.on) typeT = setTimeout(() => set({ typing: false }), 6000); },
    'where-state'(m) { set({ where: mine(m.where) }); emit('where-state'); },
    async where(m) { try { emit('where', await open(me, L.mate, 'where', 'where', m.ct)); } catch { /* not from the other one */ } },
    push(m) { set({ push: m.on, prefs: m.prefs }); }, 'push-gone'() { set({ push: false }); emit('push-gone'); }, 'push-tested'(m) { emit('push-tested', m.r); },
    async letter(m) {
      if (!isId(m.id) || !Number.isSafeInteger(m.seq) || !ready()) return; // not taken, so not confirmed either: the room keeps it
      const here = L.letters.find((l) => l.id === m.id);
      if (!here || here.bad) { // one that could not be opened gives way to one that can
        const l = { id: m.id, at: Number.isFinite(m.at) ? m.at : L.now(), me: false, st: 'new' };
        try { const v = await openTheirs('letter', m.id, m.ct); if (typeof v.t !== 'string') throw new Error('form'); l.t = v.t.slice(0, TEXT_MAX); l.w = Number.isFinite(v.w) ? v.w : 0; if (spent.ids.some(([id]) => id === m.id) || (spent.floor && l.w <= spent.floor)) return say({ t: 'got', seqs: [m.seq] }); if (typeof v.g === 'string') l.g = v.g.slice(0, 20); } catch { if (here) return say({ t: 'got', seqs: [m.seq] }); l.bad = true; }
        // written down first: only what this device really has is confirmed
        try { await change(l.id, (had) => (had && !had.bad ? null : l)); } catch { return emit('refused', 'device'); }
        L.typing = false; emit('letter', l);
      }
      say({ t: 'got', seqs: [m.seq] });
    },
    'read-ok': (m) => settled(m.ids ?? [], 'read'),
    'unsend-ok': (m) => settled([m.id], 'unsend'),
    async 'letter-ok'(m) { await change(m.id, (l) => (l?.st === 'wait' || l?.st === 'full' ? { ...l, st: 'sent', at: m.at } : null)); flush(); },
    async 'letter-no'(m) { handed.delete(m.id); if (m.why === 'locked') return set({ locked: true }); if (m.why === 'slow') { clearTimeout(rest); rest = setTimeout(() => { rest = 0; flush(); }, 1200); return; } await change(m.id, (l) => (l && !l.gone ? { ...l, st: 'full' } : null)); flush(); },
    // until her copy is back on this phone, what the room says about old letters is left with the room: it says it again
    async got(m) { if (L.hold) return; await changes(m.ids, (l) => (l?.me && l.st !== 'read' && !l.gone ? { ...l, st: 'got' } : null)); noted('got', m); },
    async read(m) { if (L.hold) return; await changes(m.ids, (l) => (l?.me && l.st !== 'read' && !l.gone ? { ...l, st: 'read' } : null)); noted('read', m); },
    /** Nobody fetched it for thirty days and the room let it go: it can be sent again from here. */
    async expired(m) { if (L.hold) return; await changes(m.ids, (l) => (l?.me && l.st === 'sent' && !l.gone ? { ...l, st: 'full' } : null)); noted('expired', m); },
    async unsend(m) {
      if (!ready()) return; // not held back for a copy that waits: the mark stays, and what comes from the copy does not cover it
      const hers = []; for (const id of m.ids.filter(isId)) if (typeof m.sigs?.[id] === 'string' && ((await isSigned(L.mate.sign, m.sigs[id], 'unsend', id)) || (was && (await isSigned(was.sign, m.sigs[id], 'unsend', id))))) hers.push(id); // whoever wrote it signed that; the room cannot take one back by itself
      await changes(hers, (l, id) => (l?.me ? null : { id, at: l?.at ?? L.now(), me: false, gone: true, st: 'read' })); noted('unsend', m);
    },
  };
  /** The room keeps such a note until it hears that it was written down here. */
  const noted = (k, m) => say({ t: 'noted', k, ids: m.ids });
  /** What the room says about who can be seen, less what this device never agreed to: that is taken back at once. */
  const mine = (w) => { const o = { ryan: Number(w?.ryan) || 0, anji: Number(w?.anji) || 0 }; if (o[L.role] > 0 && sharing <= Date.now()) { o[L.role] = 0; say({ t: 'where-off' }); } return o; };
  const hear = (m) => (Object.hasOwn(HEAR, m?.t) ? HEAR[m.t](m) : null);

  // ── the way in ──
  const fresh = async (d) => { if (d.owner) await identity(); doing?.link?.end('off'); doing = d; tries = 0; const s = ws; if (s) drop(s); connect(); };
  /** His device, with the code only the owner has. */
  L.asOwner = async (code, twice = false) => { await begun.catch(() => {}); return fresh({ owner: { code: String(code).trim(), again: twice } }); };
  /** The link opened nothing. A phone that is in already stays in with the keys it has. */
  const noWay = (why) => { const q = doing.link; doing = null; drop(ws); tries = 0; if (L.role) { set({ problem: null }); again(true); q.end('in'); } else { set({ state: 'off', problem: why }); q.end(why); } };
  /**
   * The link he sent, opened: that is all there is to it. It is good every time and on every phone of hers, and nobody is asked.
   * `seen` is waited for first, so that a preview nobody looks at is not taken for her coming in. → 'in', or why not.
   */
  L.enter = async (link, seen = async () => {}) => {
    const asked = gaveUp; await begun.catch(() => {}); const v = readLink(link); if (!v) { set({ problem: 'link' }); return 'link'; }
    const of = await sha(await authOf(v.token)), here = async () => { if (L.role === 'ryan') return 'self'; if (L.role !== 'anji' || via !== of) return null; if (L.state === 'elsewhere') await L.here(); return 'in'; };
    const now1 = await here(); if (now1) return now1;
    await seen(); await busy; await shelf; if (!L.role && !doing) await recall().catch(() => {}); // while nobody looked at this page, another one of this phone may have come in
    const now2 = await here(); if (now2) return now2; if (gaveUp !== asked) return 'off';
    return new Promise((end) => { fresh({ link: { ...v, of, end } }); });
  };
  // ── his panel: 'ok', or why not: 'wrong' | 'wait' | 'weak' | 'code' | 'panel' (it closed meanwhile) | 'line' ──
  const ended = (r) => { const f = answer; answer = null; f?.(r); };
  const ask = (m, key = null) => new Promise((ok) => { ended('line'); const t = setTimeout(() => { if (answer === end) ended('line'); }, 15000), end = (r) => { clearTimeout(t); ok(r); }; end.key = key; end.q = ++asks; answer = end; if (!say({ ...m, q: end.q })) ended('line'); });
  /** Open on this page, whether or not the line is there just now. The room decides for itself, by its own clock. */
  L.panelOn = () => L.role === 'ryan' && Boolean(proof) && proof.until > Date.now();
  L.panelSet = async (words) => { if (!goodWord(words)) return 'weak'; const salt = newToken(), key = await panelKey(words, salt); return ask({ t: 'panel-set', salt, key }, key); };
  L.panelOpen = async (words) => { if (!L.panel.salt) return 'line'; const key = await panelKey(words, L.panel.salt); return ask({ t: 'panel-open', key }, key); };
  L.panelReset = (code) => ask({ t: 'panel-reset', code: String(code).trim() });
  L.panelShut = () => { proof = null; say({ t: 'panel-close' }); emit('change'); };
  /** She does not wait for it any longer. */
  L.giveUp = async () => {
    gaveUp++; const q = doing?.link; doing = null; clearTimeout(timer); if (ws) drop(ws); tries = 0;
    if (L.role && L.mate) again(); else set({ state: 'off', problem: null }); // the two are a pair: giving up on a try is not giving up on that
    q?.end('off');
  };
  /** This link is over, for whoever has it. One that nobody has come in with yet; hers ends with `lock`, for it carries her keys. */
  L.dropInvite = () => L.panelOn() && say({ t: 'unlink' });
  /** His alone: to end the pair, and to shut out a lost phone. The room refuses them from anybody else. */
  L.unpair = () => L.panelOn() && say({ t: 'unpair' });
  /** Written down before it is said: with no line, or one that has died unnoticed, it goes with the next. True only means that it was taken down here; `L.locked` is the room's own word. */
  L.lock = async (on = true) => { if (L.role !== 'ryan' || !L.mate) return false; if (!on) { await noOrder(); emit('change'); return true; } order = { sign: L.mate.sign, sig: await signed(me, 'lock', L.mate.sign), pub: L.invite?.pub ?? null }; L.locking = true; sharing = 0; await box.put('lock', order); emit('change'); if (L.state === 'elsewhere') await L.here(); /* the other page knows nothing of it, and this one has no line */ else await press(); return true; };
  /** Hers: this phone steps out, by her own word. Her seat stays. */
  L.leave = () => L.role === 'anji' && say({ t: 'leave' });
  // ── for the vault: the room's box, and a key given to the other device, sealed as a letter is ──
  L.say = say; L.pass = async (k, value) => { if (!open2()) return null; const id = newId(), line = ws, ct = await seal(me, L.mate, k, id, value); return line === ws && say({ t: 'pass', k, id, ct }) ? id : null; };
  L.matePrint = async () => (L.mate ? printOf(L.mate) : null); L.spent = () => structuredClone(spent);
  /** Letters of an earlier phone, put beside the ones that are here. What never got its mark is said again: the other device knows it by its number. */
  L.adopt = (letters, old) => onShelf(async () => {
    const have = new Set(L.letters.map((l) => l.id)), more = letters.filter((l) => l && isId(l.id) && Number.isFinite(l.at) && (l.gone || l.bad || typeof l.t === 'string') && !have.has(l.id)).map((l) => (l.me && l.st === 'sent' && !l.gone ? { ...l, st: 'wait' } : l));
    const ids = [...new Map([...(old?.ids ?? []).filter((x) => Array.isArray(x) && isId(x[0])), ...spent.ids].map((x) => [x[0], x])).values()];
    spent = { ids: ids.slice(-2000), floor: Math.max(spent.floor, Number.isFinite(old?.floor) ? old.floor : 0) }; await box.put('spent', spent);
    for (const l of more) await box.keep(l);
    L.letters = [...L.letters, ...more].sort(inOrder); emit('letters'); return more.length;
  });

  // ── letters ──
  let shelf = Promise.resolve();
  const onShelf = (f) => { const r = shelf.then(f); shelf = r.catch(() => {}); return r; };
  /**
   * One change after another, each worked out from how the letter is at that moment, and written down before it is shown or confirmed.
   * `f(letter, id)` gives the new letter, or null to leave it. A screen full of them is told once.
   */
  const changes = (ids, f) => onShelf(async () => {
    let n = 0;
    try {
      for (const id of ids) { const i = L.letters.findIndex((x) => x.id === id), l = f(L.letters[i], id); if (!l) continue; await box.keep(l); if (i < 0) L.letters.push(l); else L.letters[i] = l; n++; }
    } finally { if (n) { L.letters.sort(inOrder); emit('letters'); } }
    return n;
  });
  const change = (id, f) => changes([id], f);
  /** Paired anew: what the room was still holding went with the old pair, so it is sealed again for the one there now. Letters keep their id, so none is shown twice. */
  const waiting = () => { handed.clear(); return changes(L.letters.filter((l) => l.me && l.st === 'sent').map((l) => l.id), (l) => (l && !l.gone && l.st === 'sent' ? { ...l, st: 'wait' } : null)); };
  /** Handed to this very line already: not again until it breaks. */
  const handed = new Set();
  let flushing = false, rest = 0;
  /** One at a time: the next leaves when the room has answered for the one before, so none overtakes another it was too fast for. */
  async function flush() {
    if (flushing || rest) return; flushing = true;
    try {
      // looked up afresh each time: it may have been taken back while it was being sealed
      for (let l; open2() && (l = L.letters.find(queued)) && !handed.has(l.id);) { handed.add(l.id); const line = ws, to = await sha(L.mate.sign), ct = await seal(me, L.mate, 'letter', l.id, { t: l.t, w: l.w ?? l.at, ...(l.g ? { g: l.g } : {}) }); if (L.letters.find((x) => x.id === l.id)?.gone) continue; /* taken back meanwhile: its text does not leave */ if (line !== ws || !say({ t: 'letter', id: l.id, to, ct })) handed.delete(l.id); }
    } finally { flushing = false; }
  }
  L.write = async (text, g = null) => { const t = String(text).replace(/\r/g, '').trim().slice(0, TEXT_MAX); if (!t || !L.mate) return null; const now = L.now(), l = { id: newId(), at: now, w: now, me: true, st: 'wait', t, ...(g ? { g } : {}) }; await change(l.id, () => Object.assign(l, { at: Math.max(now, (L.letters.at(-1)?.at ?? 0) + 1) })); flush(); return l; };
  L.retry = async (id) => { handed.delete(id); if (await change(id, (l) => (l?.st === 'full' ? { ...l, st: 'wait' } : null))) flush(); };
  L.unread = () => L.letters.filter((l) => !l.me && l.st === 'new' && !l.gone).length;
  L.seen = async () => { const n = L.letters.filter((l) => !l.me && l.st === 'new').map((l) => l.id); if (n.length && (await changes(n, (l) => (l && !l.gone && l.st === 'new' ? { ...l, st: 'read', ...(L.share.read ? { owe: 'read' } : {}) } : null)))) settle(); };
  /** What the other one should still be told: repeated on every line until the room has it, so a letter read with no network is marked as read later. */
  function settle() { if (!ready()) return; const o = L.letters.filter((l) => l.owe), r = o.filter((l) => l.owe === 'read').map((l) => l.id); for (let i = 0; i < r.length; i += 100) say({ t: 'read', ids: r.slice(i, i + 100) }); for (const l of o) if (l.owe === 'unsend') signed(me, 'unsend', l.id).then((sig) => say({ t: 'unsend', id: l.id, sig })); }
  const settled = (ids, k) => changes(ids, (l) => { if (l?.owe !== k) return null; const { owe, ...rest } = l; void owe; return rest; });
  /** From here only, or from both (what the other one already read cannot be unread). */
  L.remove = async (id, both = false) => { await change(id, (l) => (l ? { id, at: l.at, me: l.me, gone: true, st: 'read', ...(both && l.me ? { owe: 'unsend' } : l.owe ? { owe: l.owe } : {}) } : null)); settle(); };
  L.wipe = () => onShelf(async () => {
    // only what came from the other one can come again; past two thousand the oldest are known by their time instead
    const all = [...spent.ids, ...L.letters.filter((l) => !l.me).map((l) => [l.id, l.w || l.at])];
    spent = { ids: all.slice(-2000), floor: Math.max(spent.floor, ...all.slice(0, -2000).map(([, w]) => w)) };
    const owed = L.letters.filter((l) => l.owe === 'unsend'); // taken back with no network: the word has still to get there
    await box.put('spent', spent); await box.wipe(); L.letters = owed; for (const l of owed) await box.keep(l); emit('letters'); emit('wiped');
  });
  let typed = 0; L.type = () => { if (!L.share.typing || Date.now() - typed < 2500) return; typed = Date.now(); say({ t: 'typing', on: true }); };
  L.sharing = async (o) => { L.share = { ...L.share, ...o }; await keep(); emit('change'); };

  // ── «حديقة أنجي» ──
  L.world = (build) => { inWorld = build || null; if (L.state === 'on') say(build ? { t: 'world', on: true, build } : { t: 'world', on: false }); };
  L.body = (b) => { if (L.state === 'on') say({ t: 'b', b }); };
  L.fx = (e) => { if (L.state === 'on') say({ t: 'fx', e }); };
  L.scene = (n, e) => say({ t: 'sc', n, e });
  /** Something that counts: sent once, repeated after a broken line under the same number, decided by the room. */
  L.act = (move, { ms = 15000 } = {}) => new Promise((ok) => { const id = newId(), end = (r) => { clearTimeout(q); ok(r); }, q = setTimeout(() => { pending.delete(id); ok({ ok: false, why: 'late' }); }, ms); pending.set(id, { move, end }); if (L.state === 'on') say({ t: 'do', id, move }); });
  // ── places and knocking ──
  /** The yes lives here, in this open page: a page that was closed, or a line that broke before the no got out, never goes on sharing. */
  L.whereOn = (min) => { if (!open2() || !say({ t: 'where-on', min })) return false; sharing = Date.now() + min * 60000; return true; };
  L.whereOff = () => { const had = sharing > 0 || L.where[L.role] > 0; sharing = 0; if (!had) return; L.where = { ...L.where, [L.role]: 0 }; say({ t: 'where-off' }); emit('change'); };
  L.sendWhere = async (p) => { const may = () => ready() && sharing > Date.now(); if (!may()) return; const ct = await seal(me, L.mate, 'where', 'where', p); if (may()) say({ t: 'where', ct }); };
  L.pushOn = (sub, prefs) => say({ t: 'push-on', sub, prefs }); L.pushOff = () => say({ t: 'push-off' }); L.setPrefs = (prefs) => say({ t: 'prefs', prefs }); L.pushTest = () => say({ t: 'push-test' });
  /** Free, busy or away, as this person says it. Kept in the room, so the other one sees it at once. */
  L.status = (s) => say({ t: 'status', s }); L.as = () => (L.role ? L.online[L.role]?.said ?? 'free' : 'free');
  L.idle = () => busy;
  return L;
}
