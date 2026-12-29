/**
 * Every sound of the winter, made here from numbers: no recordings, nothing borrowed. The V8 is Season 3's idea of
 * Zefiro (an uneven cross-plane beat, core/engine-voice.js) turned into a loop whose speed is the engine's speed.
 * Four faders: music, effects, ambience, and the master over them.
 */
const RATE = 22050;
const seeded = (s) => () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * The engines' voices. beats: [when in the cycle 0…1, how hard]; deep: the body's note (Hz); fall: how fast a beat dies;
 * air: breath and clatter; rate: cycles a second in the loop; loud: [resting, under load, with revs]; open: the filter.
 */
export const VOICES = {
  v8: { beats: [[0, 1], [0.11, 0.62], [0.25, 0.9], [0.375, 0.55], [0.5, 1], [0.64, 0.7], [0.75, 0.86], [0.89, 0.5]], deep: 62, fall: 46, len: 0.06, air: 0.55, rate: 11, cycles: 12, seed: 5, loud: [0.34, 0.34, 0.16], open: [380, 1500, 1500] },
  v6: { beats: [[0, 1], [0.165, 0.8], [0.335, 0.94], [0.5, 0.86], [0.665, 0.97], [0.835, 0.78]], deep: 88, fall: 58, len: 0.045, air: 0.7, rate: 12, cycles: 13, seed: 21, loud: [0.22, 0.3, 0.2], open: [460, 1500, 2100], whistle: 0.05 },
  v10: { beats: [[0, 1], [0.1, 0.86], [0.2, 0.96], [0.3, 0.84], [0.4, 0.95], [0.5, 1], [0.6, 0.85], [0.7, 0.95], [0.8, 0.86], [0.9, 0.93]], deep: 128, fall: 90, len: 0.03, air: 0.4, rate: 12, cycles: 13, seed: 33, loud: [0.22, 0.32, 0.26], open: [560, 1900, 3000] },
  four: { beats: [[0, 1], [0.25, 0.94], [0.5, 1], [0.75, 0.92]], deep: 105, fall: 78, len: 0.035, air: 0.55, rate: 14, cycles: 14, seed: 11, loud: [0.13, 0.13, 0.1], open: [520, 900, 1500] },
  soft: { beats: [[0, 1], [0.25, 0.97], [0.5, 1], [0.75, 0.96]], deep: 92, fall: 60, len: 0.045, air: 0.3, rate: 14, cycles: 14, seed: 14, loud: [0.07, 0.13, 0.1], open: [380, 700, 1100] },
  diesel: { beats: [[0, 1], [0.25, 0.82], [0.5, 1], [0.75, 0.78]], deep: 58, fall: 64, len: 0.05, air: 1.5, rate: 12, cycles: 12, seed: 42, loud: [0.24, 0.24, 0.1], open: [900, 900, 900] },
  turbo: { beats: [[0, 1], [0.25, 0.9], [0.5, 0.98], [0.75, 0.88]], deep: 70, fall: 60, len: 0.045, air: 1.05, rate: 13, cycles: 13, seed: 57, loud: [0.2, 0.25, 0.12], open: [700, 1100, 1100], whistle: 0.07 },
};
/** One engine cycle after another, as a loop that meets its own beginning. Pure. */
export function engineLoop(name, rate = RATE) {
  const V = VOICES[name], per = Math.round(rate / V.rate); // samples in one cycle at the loop's own speed
  const out = new Float32Array(per * V.cycles), r = seeded(V.seed);
  for (let c = 0; c < V.cycles; c++) for (const [at, amp] of V.beats) {
    const a = amp * (0.9 + 0.2 * r()), i0 = Math.floor((c + at + (r() - 0.5) * 0.006) * per), n = Math.floor(rate * V.len), ph = r() * 0.3;
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate, env = Math.exp(-t * V.fall) * Math.min(1, i / 14);
      lp += 0.22 * (r() * 2 - 1 - lp);
      out[(i0 + i + out.length) % out.length] += a * env * (0.95 * Math.sin(2 * Math.PI * V.deep * t + ph) + 0.42 * Math.sin(2 * Math.PI * V.deep * 2.02 * t + ph * 2) + 0.2 * Math.sin(2 * Math.PI * V.deep * 3.1 * t) + V.air * lp);
    }
  }
  let peak = 0;
  for (const x of out) peak = Math.max(peak, Math.abs(x));
  for (let i = 0; i < out.length; i++) out[i] /= peak * 1.05;
  return { data: out, base: (rate / per) * 120 }; // the rpm this loop is at playbackRate 1
}
function noiseLoop(sec, colour, rate = RATE, seed = 9) {
  const n = Math.floor(sec * rate), d = new Float32Array(n), r = seeded(seed);
  let a = 0, b = 0;
  for (let i = 0; i < n; i++) { const w = r() * 2 - 1; a += 0.02 * (w - a); b += 0.2 * (w - b); d[i] = colour === 'brown' ? a * 5 : colour === 'pink' ? b * 1.6 : w * 0.7; }
  const f = Math.floor(rate * 0.2);
  for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; } // meets its own beginning
  return d;
}

export function createSound(settings) {
  let ctx = null, bus = null, ready = false, dead = false;
  const buf = {};
  const loops = {};
  let music = null, bells = 0, voice = null;
  const vol = () => settings();
  function init() {
    if (ctx || dead) return;
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch { return; }
    const master = ctx.createGain(), comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    bus = { master };
    for (const n of ['music', 'fx', 'ambient']) { bus[n] = ctx.createGain(); bus[n].connect(master); }
    const mk = (name, data) => { const b = ctx.createBuffer(1, data.length, RATE); b.copyToChannel(data, 0); buf[name] = b; };
    mk('white', noiseLoop(1.6, 'white')); mk('pink', noiseLoop(2.7, 'pink')); mk('brown', noiseLoop(4.1, 'brown'));
    voice = (n) => { if (!buf[n]) { const e = engineLoop(n); mk(n, e.data); buf[n].base = e.base; } return n; }; // made the first time a car speaks
    ready = true;
    api.levels();
  }
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  function loop(name, source, { type = 'lowpass', f = 800, q = 0.6, to = 'ambient' } = {}) {
    if (!ready) return null;
    if (loops[name]) return loops[name];
    const g = gain(0, bus[to]), flt = ctx.createBiquadFilter(), src = ctx.createBufferSource();
    flt.type = type; flt.frequency.value = f; flt.Q.value = q;
    src.buffer = buf[source]; src.loop = true;
    src.connect(flt).connect(g);
    src.start(0, Math.random() * src.buffer.duration * 0.5);
    return (loops[name] = { g, flt, src });
  }
  const ease = (param, v, t = 0.08) => param.setTargetAtTime(v, ctx.currentTime, t);
  function quiet(name, t = 0.3) { const l = loops[name]; if (l) ease(l.g.gain, 0, t); }
  function burst({ dur = 0.2, f = 900, f2 = f, q = 0.8, v = 0.4, type = 'bandpass', src = 'white', at = 0, attack = 0.004, to = 'fx', pan = 0 }) {
    if (!ready || ctx.state !== 'running') return;
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf[src]; s.loop = true; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); out = p; }
    s.connect(b).connect(g); out.connect(bus[to]);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function tone({ f = 440, f2 = f, dur = 0.4, v = 0.2, type = 'sine', at = 0, attack = 0.005, to = 'fx', detune = 0 }) {
    if (!ready || ctx.state !== 'running') return;
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.detune.value = detune;
    o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus[to]); o.start(t); o.stop(t + dur + 0.05);
  }
  const bell = (f, v = 0.12, at = 0, to = 'fx', dur = 3) => { for (const [k, a] of [[1, 1], [2.01, 0.5], [2.98, 0.3], [4.1, 0.16], [0.5, 0.4]]) tone({ f: f * k, v: v * a, dur: dur / (0.6 + k * 0.4), at, to }); };

  const FX = {
    step: ({ on = 'stone', run = false, pan = 0 } = {}) => {
      const k = run ? 1.5 : 1;
      if (on === 'snow') { burst({ dur: 0.16, f: 1500, f2: 700, q: 0.7, v: 0.13 * k, src: 'pink', attack: 0.02, pan }); burst({ dur: 0.08, f: 3200, q: 1, v: 0.04 * k, at: 0.03, pan }); }
      else if (on === 'wood') burst({ dur: 0.1, f: 260, f2: 140, q: 2.4, v: 0.3 * k, pan });
      else if (on === 'dirt') burst({ dur: 0.12, f: 620, f2: 260, q: 0.8, v: 0.16 * k, src: 'pink', pan });
      else (burst({ dur: 0.07, f: 420, f2: 190, q: 1.4, v: 0.2 * k, pan }), burst({ dur: 0.035, f: 2300, q: 1, v: 0.035 * k, pan }));
    },
    door: () => (burst({ dur: 0.13, f: 190, f2: 80, q: 1.2, v: 0.9, src: 'pink' }), burst({ dur: 0.05, f: 1700, q: 2, v: 0.16, at: 0.01 })),
    doorOpen: () => (burst({ dur: 0.06, f: 1300, q: 3, v: 0.2 }), burst({ dur: 0.22, f: 320, f2: 240, q: 5, v: 0.12, at: 0.05 })),
    house: () => (burst({ dur: 0.3, f: 420, f2: 260, q: 7, v: 0.14 }), burst({ dur: 0.12, f: 150, f2: 80, q: 1, v: 0.6, at: 0.3, src: 'pink' })),
    starter: () => { for (let i = 0; i < 5; i++) burst({ dur: 0.09, f: 340 + i * 14, q: 3, v: 0.22, at: i * 0.105, type: 'bandpass', src: 'pink' }); },
    hit: ({ v = 1 } = {}) => (burst({ dur: 0.25, f: 160, f2: 60, q: 0.8, v: clamp(0.3 + v * 0.12, 0, 1), src: 'pink' }), burst({ dur: 0.1, f: 900, f2: 400, q: 1, v: 0.18 })),
    /** A soft glove, or a pillow: round, padded, a little silly. */
    bonk: ({ v = 0.6 } = {}) => (burst({ dur: 0.14, f: 240, f2: 90, q: 1, v: 0.25 + v * 0.35, src: 'pink' }), tone({ f: 330 + v * 120, f2: 150, dur: 0.16, v: 0.05 + v * 0.05, type: 'triangle' })),
    /** Things nobody admits to. */
    toot: () => { for (const [at, f] of [[0, 128], [0.13, 104], [0.24, 142]]) tone({ f, f2: f * 0.72, dur: 0.17, v: 0.07, type: 'sawtooth', at }); },
    boing: () => (tone({ f: 190, f2: 560, dur: 0.22, v: 0.08, type: 'triangle' }), tone({ f: 540, f2: 260, dur: 0.3, v: 0.06, at: 0.2, type: 'triangle' })),
    splash: () => (burst({ dur: 0.5, f: 1500, f2: 420, q: 0.8, v: 0.4 }), burst({ dur: 0.35, f: 3200, q: 1.4, v: 0.14, at: 0.08 })),
    click: () => burst({ dur: 0.03, f: 2400, q: 3, v: 0.1 }),
    tick: () => burst({ dur: 0.025, f: 1500, q: 6, v: 0.16 }),
    bark: ({ deep = false, pan = 0 } = {}) => { const f = deep ? 330 : 470; for (const at of deep ? [0] : [0, 0.19]) { tone({ f: f * 0.9, f2: f * 1.45, dur: 0.06, v: 0.12, type: 'sawtooth', at }); tone({ f: f * 1.4, f2: f * 0.7, dur: 0.13, v: 0.15, type: 'sawtooth', at: at + 0.05 }); burst({ dur: 0.15, f: f * 3.2, f2: f * 2, q: 1.6, v: 0.3, src: 'pink', at: at + 0.03, pan }); } },
    whine: () => tone({ f: 780, f2: 1040, dur: 0.4, v: 0.035, type: 'triangle', attack: 0.1 }),
    whistle: () => (tone({ f: 1500, f2: 2300, dur: 0.18, v: 0.08 }), tone({ f: 2300, f2: 1750, dur: 0.3, v: 0.08, at: 0.2 })),
    throw: () => burst({ dur: 0.22, f: 700, f2: 1900, q: 1.1, v: 0.1, attack: 0.06 }),
    pick: () => (tone({ f: 880, dur: 0.14, v: 0.09, type: 'triangle' }), tone({ f: 1320, dur: 0.3, v: 0.08, at: 0.08, type: 'triangle' })),
    phone: () => { for (const at of [0, 0.09, 0.18, 0.27, 0.36, 0.45]) tone({ f: at % 0.18 < 0.05 ? 1320 : 1108, dur: 0.1, v: 0.045, type: 'triangle', at }); },
    glow: ({ n = 0 } = {}) => { const f = [587, 698, 784, 880, 1047, 1175, 1397][n % 7]; tone({ f, dur: 1.9, v: 0.05, attack: 0.03 }); tone({ f: f * 1.5, dur: 2.4, v: 0.025, attack: 0.2, at: 0.06 }); tone({ f: f * 2.01, dur: 1.2, v: 0.012, attack: 0.1, at: 0.12 }); },
    message: () => (tone({ f: 1175, dur: 0.14, v: 0.05, type: 'triangle' }), tone({ f: 1568, dur: 0.22, v: 0.045, type: 'triangle', at: 0.11 })),
    clue: () => (bell(587, 0.07, 0, 'fx', 2.4), bell(880, 0.05, 0.16, 'fx', 2.4)),
    done: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, dur: 0.6, v: 0.07, type: 'triangle', at: i * 0.1 })),
    wrong: () => tone({ f: 240, f2: 190, dur: 0.24, v: 0.09, type: 'triangle' }),
    shutter: () => (burst({ dur: 0.03, f: 3200, q: 1, v: 0.3 }), burst({ dur: 0.05, f: 1800, q: 1, v: 0.22, at: 0.07 })),
    pour: () => burst({ dur: 1.1, f: 900, f2: 1700, q: 2.6, v: 0.12, src: 'pink', attack: 0.15 }),
    stir: () => { for (let i = 0; i < 4; i++) burst({ dur: 0.1, f: 2600 + i * 60, q: 9, v: 0.09, at: i * 0.17 }); },
    bell: () => { for (let i = 0; i < 3; i++) bell(262, 0.13, i * 1.7, 'ambient', 5); },
    rocket: ({ pan = 0 } = {}) => burst({ dur: 0.9, f: 500, f2: 2600, q: 3, v: 0.05, attack: 0.1, pan }),
    boom: ({ pan = 0, v = 1 } = {}) => (burst({ dur: 0.9, f: 130, f2: 46, q: 0.7, v: 0.55 * v, src: 'pink', pan }), burst({ dur: 1.5, f: 4200, f2: 1900, q: 0.6, v: 0.05 * v, at: 0.2, attack: 0.25, pan })),
    ring: ({ f = 262 } = {}) => bell(f, 0.14, 0, 'fx', 3.4),
    purr: () => tone({ f: 660, dur: 0.12, v: 0.05 }),
  };

  // ── music: slow and sparse, in hijaz-tinged D minor; the same few notes never quite the same way twice ──
  const SONGS = {
    still: { gap: 1.05, chords: [[146.8, 220, 293.7], [116.5, 174.6, 293.7], [130.8, 196, 261.6], [110, 164.8, 277.2]], tune: [587.3, 698.5, 659.3, 554.4, 587.3, 440, 466.2, 440], v: 0.05 },
    warm: { gap: 0.72, chords: [[174.6, 261.6, 349.2], [146.8, 220, 349.2], [116.5, 233.1, 293.7], [130.8, 196, 329.6]], tune: [698.5, 784, 880, 1046.5, 880, 784, 698.5, 587.3], v: 0.05 },
    grey: { gap: 1.5, chords: [[110, 164.8, 220], [98, 146.8, 233.1], [116.5, 174.6, 220], [110, 164.8, 207.7]], tune: [440, 466.2, 415.3, 440, 349.2, 329.6], v: 0.04 },
    road: { gap: 0.5, chords: [[146.8, 220, 293.7], [174.6, 261.6, 349.2], [130.8, 196, 329.6], [110, 220, 329.6]], tune: [587.3, 659.3, 698.5, 880, 784, 698.5, 659.3, 587.3], v: 0.035 },
    dream: { gap: 1.25, chords: [[174.6, 261.6, 392], [146.8, 261.6, 349.2], [130.8, 233.1, 392], [174.6, 293.7, 440]], tune: [1046.5, 1174.7, 784, 880, 1396.9, 1174.7, 1046.5, 784], v: 0.042 },
    feast: { gap: 0.42, chords: [[174.6, 261.6, 349.2], [233.1, 293.7, 349.2], [196, 293.7, 392], [130.8, 261.6, 329.6]], tune: [1046.5, 1174.7, 1046.5, 880, 784, 880, 698.5, 784], v: 0.05 },
  };
  function step() {
    if (!music || !ready || ctx.state !== 'running') return;
    const S = SONGS[music.name];
    while (music.next < ctx.currentTime + 0.3) {
      const at = Math.max(0, music.next - ctx.currentTime), n = music.n++;
      if (n % 8 === 0) for (const f of S.chords[(n / 8) % S.chords.length | 0]) (tone({ f, dur: S.gap * 9, v: S.v * 0.42, type: 'triangle', at, attack: S.gap * 1.4, to: 'music' }), tone({ f: f * 1.003, dur: S.gap * 9, v: S.v * 0.25, at, attack: S.gap * 2, to: 'music' }));
      const r = music.r();
      if (r < 0.52 || n % 8 === 0) { const f = S.tune[Math.floor(music.r() * 3 + (n % S.tune.length)) % S.tune.length] * (music.r() < 0.12 ? 0.5 : 1); tone({ f, dur: S.gap * 3.2, v: S.v, type: 'triangle', at, attack: 0.012, to: 'music' }); tone({ f: f * 2, dur: S.gap * 1.4, v: S.v * 0.16, at, attack: 0.008, to: 'music' }); }
      music.next += S.gap * (0.97 + 0.06 * music.r());
    }
  }

  const api = {
    /** Browsers only allow sound after a touch or a key: call from one. */
    unlock() { init(); if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); },
    get on() { return ready && ctx.state === 'running'; },
    levels() {
      if (!ready) return;
      const v = vol();
      ease(bus.master.gain, v.sound ? v.master : 0, 0.05); ease(bus.music.gain, v.music * 1.1, 0.2); ease(bus.fx.gain, v.fx, 0.05); ease(bus.ambient.gain, v.ambient, 0.1);
    },
    play(name, opts) { if (ready && FX[name]) FX[name](opts); },
    /** null: silence, which is also a choice. */
    song(name) { if (music?.name === name) return; music = name && SONGS[name] ? { name, next: ready ? ctx.currentTime + 0.4 : 0, n: 0, r: seeded(name.length * 77 + 5) } : null; },
    get playing() { return music?.name ?? null; },
    /** The car you are in or near. car: drive state; near 0…1; inside: windows between you and it. */
    engine(car, near = 1, inside = false) {
      if (!ready) return;
      const n = car.spec.voice, V = VOICES[n], L = loop(car.id, voice(n), { f: 500, q: 0.7, to: 'fx' });
      if (!L) return;
      const load = car.throttle, r = car.rpm / car.spec.red;
      L.src.playbackRate.setTargetAtTime(Math.max(0.3, car.rpm / buf[n].base), ctx.currentTime, 0.03);
      ease(L.flt.frequency, (inside ? 0.42 : 1) * (V.open[0] + load * V.open[1] + r * V.open[2]), 0.05);
      ease(L.g.gain, car.on ? near * (V.loud[0] + V.loud[1] * load + V.loud[2] * r) : 0, 0.06);
      if (V.whistle) { const S = loop(`${car.id}-t`, 'white', { type: 'bandpass', f: 3000, q: 14, to: 'fx' }); ease(S.g.gain, car.on ? near * V.whistle * load * r * (inside ? 0.6 : 1) * 4 : 0, 0.12); ease(S.flt.frequency, 2400 + r * 4200, 0.15); }
      const own = near >= 1;
      if (!own) return;
      const sp = Math.abs(car.v);
      const T = loop('tyres', 'white', { type: 'bandpass', f: 1250, q: 5, to: 'fx' }), R = loop('roll', 'brown', { f: 480, to: 'fx' }), W = loop('air', 'pink', { type: 'bandpass', f: 700, q: 0.5, to: 'fx' });
      ease(T.g.gain, car.snowy ? 0 : clamp((car.slip - 0.32) * 0.5) * clamp(sp / 5) * (inside ? 0.5 : 1), 0.05); ease(T.flt.frequency, 950 + sp * 14, 0.1);
      ease(R.g.gain, clamp(sp / 26) * 0.5, 0.1); ease(R.flt.frequency, (car.snowy ? 900 : 380) + sp * 12, 0.1);
      ease(W.g.gain, clamp((sp - 8) / 40) ** 1.3 * (inside ? 0.16 : 0.34), 0.15);
    },
    engineOff(id) { quiet(id, 0.16); quiet(`${id}-t`, 0.16); for (const n of ['tyres', 'roll', 'air']) quiet(n, 0.2); },
    /** The air: { wind, rain, night, village } 0…1. */
    air({ wind = 0.2, rain = 0, snow = 0, village = 0, dt = 0, bell: ring = false }) {
      if (!ready) return;
      const w = loop('wind', 'brown', { f: 420 }), g = loop('gust', 'pink', { type: 'bandpass', f: 520, q: 1.6 }), r = loop('rain', 'white', { type: 'highpass', f: 1800 }), h = loop('hum', 'brown', { f: 210 });
      const t = ctx.currentTime;
      ease(w.g.gain, 0.12 + wind * 0.4 - snow * 0.05, 0.6); ease(g.g.gain, (0.014 + wind * 0.09) * (0.5 + 0.5 * Math.sin(t * 0.31) * Math.sin(t * 0.13)), 0.8); ease(g.flt.frequency, 460 + 210 * Math.sin(t * 0.23), 0.8);
      ease(r.g.gain, rain * 0.11, 0.5); ease(h.g.gain, village * 0.16, 1);
      bells += dt;
      if (ring && bells > 150) (bells = 0), FX.bell();
      step();
    },
    hush() { for (const n of Object.keys(loops)) quiet(n, 0.15); },
    suspend(on) { if (!ctx) return; (on ? ctx.suspend() : ctx.resume()).catch?.(() => {}); },
    dispose() { dead = true; music = null; for (const l of Object.values(loops)) { try { l.src.stop(); } catch { /* already */ } } ctx?.close?.().catch?.(() => {}); ctx = null; ready = false; },
  };
  return api;
}
