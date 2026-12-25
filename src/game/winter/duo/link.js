/**
 * The line between the two devices: pairing, staying connected, letters, and what is done in the shared world. It knows
 * nothing about three.js or pages; ui/duo.js shows it and duo/world.js lives on it.
 *   state: 'off' (never paired or left) | 'connecting' | 'on' | 'elsewhere' (open on another page) | 'changed' (the other
 *          one's keys are not the ones that were agreed on: nothing is sent)
 */
import { authOf, goodWord, isSigned, linkOf, macOf, newDevice, newId, newToken, numberOf, open, panelKey, printOf, readLink, seal, sha, signed } from './keys.js';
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
  const L = { door: null, locked: false, locking: false, saves: {}, again: false, state: 'off', loaded: false, role: null, mate: null, paired: false, online: { ryan: {}, anji: {} }, doc: freshDoc(), where: { ryan: 0, anji: 0 }, push: false, prefs: null, letters: [], claim: null, number: null, waiting: false, invite: null, problem: null, typing: false, skew: 0, invited: null, declined: 0, panel: { set: false, salt: null }, share: { read: true, typing: true } };
  let me = null, ws = null, tries = 0, timer = 0, pulse = 0, heard = 0, alive = true, inWorld = null, doing = null, shown = true, busy = Promise.resolve(), typeT = 0, probe = 0;
  let agreed = null; // the keys he said yes to: no others can become the pair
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
  const keep = async () => { await box.put('who', { role: L.role, mate: L.mate, claiming: doing?.claim ?? null, share: L.share, agreed }); };
  let read, begun = new Promise((ok) => { read = ok; }); // until this device has read what it remembers, nobody knows whose it is: what is asked before waits for that
  const recall = () => (begun = remember().finally(read));
  const remember = async () => {
    me = (await box.get('me')) ?? null;
    const w = await box.get('who');
    L.letters = (await box.letters()).sort(inOrder);
    L.role = w?.role ?? null; L.mate = w?.mate ?? null; L.share = { ...L.share, ...w?.share }; agreed = w?.agreed ?? null; doing = w?.claiming ? { claim: w.claiming } : null;
    spent = { ids: [], floor: 0, ...(await box.get('spent')) };
    order = (await box.get('lock')) ?? null; L.locking = Boolean(order);
    const v = await box.get('invite'); L.invite = null; proof = null; if (v?.until > Date.now()) L.invite = v; else if (v && !(v.until > Date.now() - 10 * 60000)) await box.del('invite'); // over, but somebody may have said yes in its last minutes
    await L.onRecall?.(); L.loaded = true; emit('change'); emit('letters');
    if (me && (L.role || doing)) connect();
    return L;
  };
  L.start = recall;
  const identity = async () => { if (!me) { me = await newDevice(); await box.put('me', me); } return me; };

  // ── the connection ──
  function connect() {
    clearTimeout(timer);
    if (!alive || !server || ws) return;
    sharing = 0; // the yes was for the line that is gone: a new one is a new question
    set({ state: 'connecting', problem: null });
    let s; try { s = new Socket(server); } catch { return again(); }
    ws = s; heard = Date.now();
    clearInterval(pulse); pulse = setInterval(() => { if (ws !== s) return; if (Date.now() - heard > beat * 2.4) { drop(s); if (L.state === 'on') emit('lost'); return again(); } if (s.readyState === 1) s.send('ping'); }, beat);
    s.onmessage = (e) => { if (ws !== s) return; heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (m === 'pong') return; busy = busy.then(() => (ws === s ? hear(m) : null)).catch((x) => console.error('[winter] duo', x)); };
    s.onclose = (e) => { if (ws !== s) return; ws = null; clearInterval(pulse); busy = busy.then(() => closed(e.code, e.reason)); };
    s.onerror = () => {};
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
  async function shutOut(word) {
    let [why, proof] = String(word).split(' '), lost = false;
    if (L.role === 'ryan' && why !== 'replaced') return again(); // nobody can say that of his phone
    // «lost» erases, so it counts only with his own signature on it for this very phone: a room that makes it up erases nothing
    if (why === 'revoked') { lost = Boolean(me && L.mate && proof) && (await isSigned(L.mate.sign, proof, 'lock', me.pub.sign)); if (!lost) why = 'unpaired'; }
    me = null;
    // erased before anything here says «not paired»: a page killed in between asks the room again next time, and is told again
    if (lost) { L.letters = []; spent = { ids: [], floor: 0 }; emit('lost-phone'); await box.erase(); }
    L.role = null; L.mate = null; await forget(why); if (lost) emit('letters'); else await box.del('me');
    emit('out', why);
  }
  const noOrder = async () => { order = null; L.locking = false; await box.del('lock'); };
  /** Said again on every line until the room answers that her phone is out; over when it is, or when that phone is not hers any more. */
  const press = async () => { if (!order) return; if (L.locked || (L.mate && order.sign !== L.mate.sign)) { await noOrder(); return emit('change'); } if (ready()) say({ t: 'lock', ...order }); };
  async function forget(why) {
    doing = null; agreed = null; proof = null; sharing = 0; await noOrder(); pending.forEach((p) => p.end({ ok: false, why: 'unpaired' })); pending.clear();
    const wasRyan = L.role === 'ryan' && why !== 'replaced';
    set({ paired: false, mate: null, claim: null, number: null, waiting: false, role: wasRyan ? 'ryan' : null, state: 'off', problem: why || 'unpaired', doc: freshDoc() });
    await keep(); emit('unpaired', why);
    if (wasRyan) again(true); else { const s = ws; ws = null; try { s?.close(1000); } catch { /* gone */ } }
  }

  /** The link shown here is no good any more; `of`: only if it is that one. */
  const noInvite = async (of = L.invite?.hash) => { if (L.invite && L.invite.hash !== of) return; L.invite = null; await box.del('invite'); };
  /** Whoever asked with it is gone: the room had spent it on them. One that nobody has asked with yet stays. */
  const spentInvite = async () => { if (L.invite?.asked) await noInvite(); };
  const HEAR = {
    async ask(m) {
      L.skew = m.now - Date.now(); L.n = m.n;
      if (doing?.owner) { const { code, again: twice } = doing.owner; return say({ t: 'owner', code, again: twice, sign: me.pub.sign, box: me.pub.box, sig: await signed(me, 'owner', m.n, me.pub.sign, me.pub.box) }); }
      if (doing?.ask === 'wish') return say({ t: 'wish' });
      if (doing?.ask) return say({ t: doing.ask, auth: await authOf(doing.token) });
      if (doing?.claim && !doing.claim.sent) { const { token, print } = doing.claim; return say({ t: 'claim', auth: await authOf(token), sign: me.pub.sign, box: me.pub.box, mac: await macOf(token, me.pub, print), sig: await signed(me, 'claim', m.n, me.pub.sign, me.pub.box) }); }
      say({ t: 'in', id: me.id, sig: await signed(me, 'in', m.n, me.id) });
    },
    async peeked(m) {
      const q = doing; if (q?.ask !== 'peek') return; doing = null; drop(ws);
      const his = Boolean(m.mate) && (await printOf(m.mate)) === q.print; // the link says which device made it; the room does not decide that
      set({ state: 'off', problem: his ? null : 'keys', invited: his ? { link: q.link, until: m.until - L.skew } : null }); q.end(his ? 'ok' : 'keys');
    },
    async declined(m) {
      if (doing?.ask === 'decline') { const q = doing; doing = null; drop(ws); set({ state: 'off', problem: null, invited: null }); return q.end('ok'); }
      if (L.role === 'ryan') { L.invite = null; await box.del('invite'); set({ declined: Number(m.at) || L.now() }); emit('declined'); }
    },
    async claimed(m) {
      const c = doing?.claim; if (!c) return;
      // the room hands over his keys; the link says which ones they have to be
      if (!m.mate || (await printOf(m.mate)) !== c.print) { doing = null; await keep(); drop(ws); set({ state: 'off', problem: 'keys' }); return; }
      // his device has seen her keys and signed its part of the number for them; until then there is no number to read out
      if (m.n && !(await isSigned(m.mate.sign, m.sig, 'number', m.n, me.pub.sign, me.pub.box))) { doing = null; L.mate = null; await keep(); drop(ws); set({ state: 'off', problem: 'keys', number: null, waiting: false }); return; }
      c.sent = true; L.mate = m.mate; tries = 0;
      set({ state: 'connecting', number: m.n ? await numberOf(c.token, m.mate, me.pub, m.n) : null, waiting: !m.n, problem: null }); await keep();
    },
    async you(m) {
      if (!ROLES.includes(m.who)) return;
      if (m.paired && !L.mate && alike(agreed, m.mate)) L.mate = agreed; // he said yes, and the line broke before the answer
      // he confirmed her new phone, and the line broke before he heard that it is in
      const moved = m.paired && L.mate && !alike(L.mate, m.mate) && alike(agreed, m.mate); if (moved) { L.mate = agreed; agreed = null; }
      const first = L.role !== m.who || moved, mates = L.mate; tries = 0;
      L.role = m.who; L.skew = m.now - Date.now(); L.number = null; L.waiting = false; doing = null;
      if (m.panel) { L.panel = { set: m.panel.set === true, salt: m.panel.salt }; if (proof && L.panel.set && proof.until > Date.now()) say({ t: 'panel-open', key: proof.key }); else proof = null; } // a new line knows nothing of the panel that is open here; and it is his way out also when the keys are wrong
      if (m.paired && mates && !alike(m.mate, mates)) { set({ state: 'changed', paired: false, problem: 'keys' }); return; }
      if (m.paired && !mates) { set({ state: 'changed', paired: false, problem: 'keys' }); return; } // never agreed on here: only his yes to the keys he was shown makes a pair
      if (!m.paired && mates) { L.mate = null; }
      if (m.claim && agreed?.sign === m.claim.sign) agreed = null; // his yes never got there: it is asked again
      set({ state: 'on', paired: m.paired, doc: m.doc, online: m.online, where: mine(m.where), push: m.push, prefs: m.prefs, claim: null, declined: m.declined || 0, invited: null, problem: null, saves: m.saves ?? {}, door: m.door ?? null, locked: Boolean(m.door?.locked) });
      await keep();
      if (!m.claim && L.role === 'ryan' && (!m.invite || m.of !== L.invite?.hash)) { await noInvite(); if (m.invite) say({ t: 'uninvite' }); } // what is shown here and what is good there are one and the same
      if (m.claim) await HEAR.claim({ claim: m.claim });
      if (!shown) say({ t: 'eyes', on: false });
      if (inWorld) say({ t: 'world', on: true, build: inWorld });
      for (const [id, p] of pending) say({ t: 'do', id, move: p.move });
      if (first && m.paired) await waiting();
      if (!m.paired) await noOrder(); else await press();
      if (first) emit('paired');
      emit('hello', first);
      handed.clear(); clearTimeout(rest); rest = 0; emit('ready'); flush(); settle();
    },
    async claim(m) {
      const v = (await box.get('invite')) ?? null;
      if (!v || (await macOf(v.token, m.claim, await printOf(me.pub))) !== m.claim.mac) { say({ t: 'refuse' }); await spentInvite(); return set({ claim: null, problem: 'claim' }); }
      const k = `${m.claim.sign}|${m.claim.box}`; v.asked ??= {};
      // one link, one device: a room that keeps coming with others is trying numbers
      if (!v.asked[k] && Object.keys(v.asked).length >= 3) { say({ t: 'refuse' }); await L.dropInvite(); return set({ claim: null, problem: 'claim' }); }
      v.asked[k] ??= { n: newToken() }; await box.put('invite', v); L.invite = v;
      const { n } = v.asked[k];
      say({ t: 'nonce', sign: m.claim.sign, n, sig: await signed(me, 'number', n, m.claim.sign, m.claim.box) });
      set({ claim: { ...m.claim, n, number: await numberOf(v.token, me.pub, m.claim, n) } }); emit('asked');
    },
    async invited(m) { if (!m.until) { if (!L.claim && m.of) await noInvite(m.of); } else if (L.invite?.hash === m.of) L.invite.until = m.until; emit('change'); },
    async paired(m) {
      if (L.paired && alike(L.mate, m.mate)) return m.door ? set({ door: m.door, locked: Boolean(m.door.locked) }) : null;
      if (L.role !== 'ryan' || !alike(agreed, m.mate)) return set({ state: 'changed', paired: false, problem: 'keys' }); // not the ones he agreed to
      L.mate = agreed; agreed = null; L.invite = null; await box.del('invite'); set({ paired: true, claim: null, again: m.again === true, door: m.door ?? null, locked: false }); await press(); await keep(); await waiting(); emit('paired'); emit('hello', true); flush();
    },
    async refused(m) { await spentInvite(); set({ claim: null, ...(m.why === 'late' ? { problem: 'gone' } : {}) }); },
    panel(m) {
      const mine = answer && m.q === answer.q;
      if (!m.open) proof = null; else if (mine && answer.key) proof = { key: answer.key, until: m.open - L.skew };
      set({ panel: { set: m.set === true, salt: m.salt } }); if (mine) ended(m.why ?? 'ok');
    },
    async door(m) { const was = L.door; if (m.door?.locked) sharing = 0; Object.assign(L, { door: m.door, locked: Boolean(m.door?.locked), ...(m.door?.moving ? { claim: null } : {}) }); if (L.locked) await press(); emit('change'); emit('door', was); },
    'wished'() { if (doing?.ask === 'wish') { const q = doing; doing = null; drop(ws); set({ state: 'off', problem: null }); q.end('ok'); } else emit('wished'); },
    /** What the vault (duo/vault.js) asked the room, and what the other device keeps for it. */
    ...Object.fromEntries(['keep-ok', 'keep-no', 'keep-got', 'kept', 'part', 'saves', 'pass-ok'].map((t) => [t, (m) => { if (m.saves) set({ saves: m.saves }); emit('vault', m); }])),
    async pass(m) { if (!ready() || !['hold', 'yours'].includes(m.k)) return; let v = null; try { v = await open(me, L.mate, m.k, m.id, m.ct); } catch { /* not from the other one: thrown away */ } if (v) await L.onPass?.(m.k, v); say({ t: 'passed', k: m.k, id: m.id }); },
    async unpaired(m) { await noOrder(); if (L.state === 'changed') L.state = 'on'; agreed = null; sharing = 0; if (m.doc) L.doc = m.doc; L.invite = null; await box.del('invite'); if (L.role === 'ryan') { set({ paired: false, mate: null, claim: null, locked: false, door: m.door ?? null, problem: null }); await keep(); emit('unpaired', m.why); } },
    async no(m) {
      if (doing?.ask) { const q = doing; doing = null; drop(ws); set({ state: 'off', problem: m.why, invited: null }); return q.end(m.why); }
      if (OUT.includes(String(m.why).split(' ')[0])) { drop(ws); if (doing?.claim) doing = null; return shutOut(m.why); }
      if (m.why === 'old' && doing) { doing = null; me = null; await box.del('me'); await keep(); drop(ws); return set({ state: 'off', problem: 'old' }); }
      if (['code', 'wait', 'exists', 'closed'].includes(m.why) && doing?.owner) { doing = null; drop(ws); return set({ state: 'off', problem: m.why }); }
      if (['invite', 'self', 'wait'].includes(m.why) && doing?.claim) { doing = null; await keep(); drop(ws); return set({ state: 'off', problem: m.why }); }
      if (m.why === 'refused' || m.why === 'late') { doing = null; L.mate = null; await keep(); drop(ws); return set({ state: 'off', number: null, waiting: false, problem: m.why }); }
      if (m.why === 'unknown') { drop(ws); if (doing?.claim) { doing = null; L.mate = null; await keep(); return set({ state: 'off', number: null, waiting: false, problem: 'late' }); } L.role = null; return forget('replaced'); }
      if (m.of && m.of === L.invite?.hash) { await noInvite(); set({ problem: m.why === 'bad' ? 'often' : L.problem }); }
      if (m.of && m.of === agreed?.sign) { agreed = null; await keep(); if (m.why === 'gone') { await spentInvite(); set({ claim: null, problem: 'gone' }); } }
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
        try { const v = await open(me, L.mate, 'letter', m.id, m.ct); if (typeof v.t !== 'string') throw new Error('form'); l.t = v.t.slice(0, TEXT_MAX); l.w = Number.isFinite(v.w) ? v.w : 0; if (spent.ids.some(([id]) => id === m.id) || (spent.floor && l.w <= spent.floor)) return say({ t: 'got', seqs: [m.seq] }); if (typeof v.g === 'string') l.g = v.g.slice(0, 20); } catch { if (here) return say({ t: 'got', seqs: [m.seq] }); l.bad = true; }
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
      const hers = []; for (const id of m.ids.filter(isId)) if (typeof m.sigs?.[id] === 'string' && (await isSigned(L.mate.sign, m.sigs[id], 'unsend', id))) hers.push(id); // whoever wrote it signed that; the room cannot take one back by itself
      await changes(hers, (l, id) => (l?.me ? null : { id, at: l?.at ?? L.now(), me: false, gone: true, st: 'read' })); noted('unsend', m);
    },
  };
  /** The room keeps such a note until it hears that it was written down here. */
  const noted = (k, m) => say({ t: 'noted', k, ids: m.ids });
  /** What the room says about who can be seen, less what this device never agreed to: that is taken back at once. */
  const mine = (w) => { const o = { ryan: Number(w?.ryan) || 0, anji: Number(w?.anji) || 0 }; if (o[L.role] > 0 && sharing <= Date.now()) { o[L.role] = 0; say({ t: 'where-off' }); } return o; };
  const hear = (m) => (Object.hasOwn(HEAR, m?.t) ? HEAR[m.t](m) : null);

  // ── pairing ──
  const fresh = async (d) => { if (!d.ask) await identity(); doing = d; if (d.claim) await keep(); /* a page closed before the answer says the same yes again when it is opened */ tries = 0; const s = ws; if (s) drop(s); connect(); };
  /** His device, with the code only the owner has. */
  L.asOwner = async (code, twice = false) => { await begun.catch(() => {}); return fresh({ owner: { code: String(code).trim(), again: twice } }); };
  /** `again`: a link for her new phone. The old one goes on working until he has said yes to the new one. */
  L.newInvite = async (again = false) => { if (L.role !== 'ryan' || L.state !== 'on' || L.paired !== again || L.door?.moving || !L.panelOn()) return null; agreed = null; await keep(); const token = newToken(), hash = await sha(await authOf(token)); L.problem = null; L.invite = { token, hash, link: await linkOf(token, me.pub, page), until: Date.now() + 30 * 60000 }; await box.put('invite', L.invite); L.claim = null; say({ t: 'invite', hash, ...(again ? { again: true } : {}) }); L.declined = 0; emit('change'); return L.invite; };
  L.dropInvite = async () => { L.invite = null; await box.del('invite'); say({ t: 'uninvite' }); emit('change'); };
  /** Before any yes: is the link good, and was it made by the device it names? No key is made and nothing is kept here for it. */
  const askRoom = (ask, link) => begun.catch(() => {}).then(() => new Promise((ok) => { const v = readLink(link); if (!v) { set({ problem: 'link' }); return ok('link'); } if (L.role || L.paired || (doing && !doing.ask)) { set({ problem: 'already' }); return ok('already'); } fresh({ ask, link, ...v, end: ok }); }));
  /** A phone that is not paired asks him for a link. It opens nothing. From her own signed-in phone the room says so to him. */
  L.wish = () => begun.catch(() => {}).then(() => new Promise((ok) => { if (L.role === 'anji') return ok(say({ t: 'wish' }) ? 'ok' : 'line'); if (L.role || L.paired || doing || !server) return ok('already'); const t = setTimeout(() => { if (doing?.ask === 'wish') { doing = null; if (ws) drop(ws); set({ state: 'off' }); ok('line'); } }, 15000); fresh({ ask: 'wish', end: (r) => { clearTimeout(t); ok(r); } }); }));
  L.look = (link) => askRoom('peek', link);
  L.decline = (link) => askRoom('decline', link);
  /** Her device, with the link he sent. A device that belongs to a pair already does not take another. */
  L.accept = async (link) => { await begun.catch(() => {}); const v = readLink(link); if (!v) { set({ problem: 'link' }); return false; } if (L.role || L.paired) { set({ problem: 'already' }); return false; } await fresh({ claim: { ...v, sent: false } }); return true; };
  /**
   * His yes, to the device he was shown (`sign`) and to no other. That it holds his link was checked when it asked (HEAR.claim).
   * `L.claim.number` stands on both screens: comparing it by voice shows whether somebody else got hold of the link first.
   */
  L.approve = async (sign) => {
    const c = L.claim; if (!c || c.sign !== sign) return 'gone';
    if (!L.panelOn()) return 'panel';
    if (!(await box.get('invite'))?.asked?.[`${c.sign}|${c.box}`]) return 'gone';
    agreed = { sign: c.sign, box: c.box }; await keep();
    return say({ t: 'approve', sign: c.sign }) ? 'ok' : 'line';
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
  L.refuse = async () => { say({ t: 'refuse' }); await spentInvite(); set({ claim: null }); };
  L.giveUp = async () => {
    if (L.role && L.mate) { doing = null; if (ws) drop(ws); tries = 0; return again(); } // the two are a pair: giving up on a try is not giving up on that
    doing = null; L.mate = null; await keep(); if (ws) drop(ws); clearTimeout(timer); set({ state: 'off', number: null, waiting: false, problem: null }); };
  /** His alone: to end the pair, to shut out a lost phone, to say no to who asks. The room refuses them from anybody else. */
  L.unpair = () => L.panelOn() && say({ t: 'unpair' });
  /** Written down before it is said: with no line, or one that has died unnoticed, it goes with the next. True only means that it was taken down here; `L.locked` is the room's own word. */
  L.lock = async (on = true) => { if (L.role !== 'ryan' || !L.mate) return false; if (!on) { await noOrder(); emit('change'); return true; } order = { sign: L.mate.sign, sig: await signed(me, 'lock', L.mate.sign) }; L.locking = true; sharing = 0; await box.put('lock', order); emit('change'); if (L.state === 'elsewhere') await L.here(); /* the other page knows nothing of it, and this one has no line */ else await press(); return true; };
  L.noWish = () => L.role === 'ryan' && say({ t: 'wish-no' });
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

  // ── the shared world ──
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
