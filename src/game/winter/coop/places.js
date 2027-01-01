/**
 * Where the missions for two happen: a lighthouse without a sea, the yard of an inventor, and the ground of a festival, on
 * open land behind the garden. Each is put up while somebody is near. A `stage` is what a mission puts on it: it moves with
 * the state both devices hold, and shows on this one only what this one may see.
 */
import { AdditiveBlending, BufferAttribute, CanvasTexture, ConeGeometry, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { K, col } from '../world/batch.js';
import { hook } from '../story/kit.js';
import { MARKS } from '../trail/signs.js';
import { COLOURS, GRID, kindOf, ray, reaches } from './logic.js';

export const PLACES = { light: { x: 676, z: 204, name: 'المنارة' }, mad: { x: 622, z: 180, name: 'ورشة عمو برغي' }, fest: { x: 728, z: 192, name: 'ساحة المهرجان' }, vale: { x: 580, z: 150, name: 'وادي سنوكي' } };
export const placeOf = (id) => (['coLens', 'coMirrors', 'coTones', 'coBeacon'].includes(id) ? 'light' : ['coPlan', 'coPipes', 'coCrate', 'coLaunch'].includes(id) ? 'mad' : ['coBridge', 'coSignal', 'coGuide', 'coSled'].includes(id) ? 'vale' : 'fest');
const STONE = col('#b7a88c'), WHITE = col('#ece6da'), RED = col('#b8423a'), DARK = col('#3c2b20'), WOOD = col('#7a5535'), IRON = col('#35353b'), BRASS = col('#a8843f'), WARM = col('#ffd58a'), GLASS = col('#9fb6c4'), SNOW = col('#e9eef6'), EARTH = col('#6b5138'), GREEN = col('#4f7a4a'), BLUE = col('#4f86c8'), GREY = col('#8a8d92'), PINK = col('#e58bb0');
const HUES = COLOURS.map((c) => col(c.hex)), range = (n) => Array.from({ length: n }, (_, i) => i), turned = (x, y, z, a) => ({ x, y, z, s: Math.sin(a), c: Math.cos(a) });
/** Where a stage stands within its place, from the middle of it. Everybody works on its south side and looks north. */
const AT = { light: { mirrors: [7, 4], tones: [-7, 4], pressure: [2.7, 4.6], rings: [-2.7, 4.6] }, mad: { plan: [-4.4, -2], pipes: [3.4, -4.4], crate: [3.6, 3.4], launch: [-4.4, -2] }, fest: { mirrors: [6.4, 3.6], tones: [-6.4, 3.6], ribbon: [0, 14], cannon: [0, 4], parade: [0, -8.5], tents: 10 }, vale: { bridge: [0, -4.5], signal: [7, 1.5], guide: [-6.5, 3], carry: [0.6, 5.5] } };
const MOUNDS = { light: range(6).map((m) => { const a = ((m + 0.5) / 6) * 6.2832; return [Math.sin(a) * 9.6, Math.cos(a) * 9.6]; }), fest: [[-4.6, 7.4], [0, 7.4], [4.6, 7.4], [-4.6, 10.8], [0, 10.8], [4.6, 10.8]] };
const CELL = 0.62, STEP = 0.75;

export function createCoopPlaces(g, { done = () => ({}) } = {}) {
  const W = (p, x, z) => [PLACES[p].x + x, PLACES[p].z + z];
  // ── the three places as they stand ──
  const tower = (lit) => (b, f) => {
    for (let i = 0; i < 5; i++) { const r = (y) => 2.5 - (y / 8.6) * 0.75, a = i ? i * 1.72 : -1.2, z = (i + 1) * 1.72; b.tube(0, a, z, 0, r(Math.max(0, a)), r(z), 20, i % 2 ? RED : WHITE, K.plaster); }
    b.tube(0, 8.6, 8.82, 0, 2.5, 2.5, 20, STONE, K.stone, { cap: true }); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; b.tube(Math.sin(a) * 2.35, 8.82, 9.6, Math.cos(a) * 2.35, 0.035, 0.035, 5, IRON, K.metal); } b.tube(0, 9.56, 9.62, 0, 2.39, 2.39, 20, IRON, K.metal);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.2832; b.tube(Math.sin(a) * 1.25, 8.82, 10.7, Math.cos(a) * 1.25, 0.06, 0.06, 5, IRON, K.metal); } b.ball(0, 9.75, 0, 0.62, 0.72, 0.62, lit ? WARM : GLASS, lit ? K.bulb : K.paint, { seg: 12, lump: 0, r: 0.6 });
    b.tube(0, 10.7, 11.9, 0, 1.75, 0.08, 16, RED, K.paint); b.ball(0, 12, 0, 0.14, 0.14, 0.14, BRASS, K.metal, { seg: 6, lump: 0 });
    b.box(f, 0, 2.38, 1.2, 0.35, 0, 2.05, DARK, K.wood); b.box(f, 0, 2.5, 1.5, 0.3, 2.05, 2.25, STONE, K.stone); b.box(f, 0, 2.85, 1.8, 0.9, -0.5, 0.14, STONE, K.stone); for (const y of [3.4, 6.2]) b.box(f, 0, 2.5 - (y / 8.6) * 0.75 - 0.06, 0.5, 0.2, y, y + 0.8, lit ? WARM : GLASS, lit ? K.bulb : K.paint, { r: 0.15 });
  };
  const yard = (b, f) => {
    b.box(f, 0, -8.4, 11, 0.25, -0.5, 3.1, WOOD, K.wood); for (const x of [-5.4, 5.4]) b.box(f, x, -7.2, 0.25, 2.6, -0.5, 2.8, WOOD, K.wood); b.box(f, 0, -7.1, 11.6, 3.2, 3.1, 3.28, DARK, K.wood); for (const x of [-5.3, 0, 5.3]) b.box(f, x, -5.7, 0.18, 0.18, -0.5, 3.1, DARK, K.wood);
    for (let i = 0; i < 9; i++) b.box(f, -4.6 + i * 1.12, -8.2, 0.14, 0.1, 1.2 + (i % 3) * 0.3, 2.2, [BRASS, IRON, RED][i % 3], K.metal); b.box(f, -2, -7.6, 3, 0.9, 0.8, 0.9, WOOD, K.wood); for (const [x, z] of [[-3.3, -7.3], [-0.7, -7.3], [-3.3, -7.9], [-0.7, -7.9]]) b.box(f, x, z, 0.1, 0.1, -0.4, 0.8, DARK, K.wood);
    // the house of نرجس, and she herself on its roof
    b.box(f, -9, 2.4, 1.6, 1.4, -0.3, 1, WOOD, K.wood); b.box(f, -9, 2.4, 2, 1.7, 1, 1.14, RED, K.paint); b.box(f, -9, 3.12, 0.5, 0.06, 0.1, 0.65, DARK, K.wood); hen(b, f, -9, 1.36, 2.4, 0.34);
    b.box(f, 1.4, -5.6, 0.16, 0.16, -0.3, 2.1, DARK, K.wood); for (let i = 0; i < 4; i++) b.box(f, 1.4 + (i % 2 ? 0.45 : -0.45), -5.6, 1, 0.07, 0.95 + i * 0.3, 1.17 + i * 0.3, i % 2 ? WHITE : BRASS, K.paint);
  };
  function hen(b, f, x, y, z, s, { c = WHITE } = {}) { b.ball(x, y, z, s * 0.75, s * 0.7, s, c, K.cloth, { seg: 9, lump: 0.05 }); b.ball(x, y + s * 0.8, z + s * 0.75, s * 0.4, s * 0.42, s * 0.4, c, K.cloth, { seg: 8, lump: 0 }); b.ball(x, y + s * 0.78, z + s * 1.2, s * 0.1, s * 0.1, s * 0.22, BRASS, K.paint, { seg: 5, lump: 0 }); for (const k of [0, 1, 2]) b.ball(x, y + s * 1.25, z + s * (0.55 + k * 0.2), s * 0.1, s * 0.16, s * 0.1, RED, K.cloth, { seg: 5, lump: 0 }); for (const k of [-1, 1]) (b.ball(x + k * s * 0.27, y + s * 0.92, z + s * 1.02, s * 0.06, s * 0.06, s * 0.06, IRON, K.paint, { seg: 5, lump: 0 }), b.ball(x + k * s * 0.72, y + s * 0.1, z - s * 0.1, s * 0.16, s * 0.42, s * 0.62, WHITE, K.cloth, { seg: 7, lump: 0.04 })); b.ball(x, y + s * 0.5, z - s * 1.05, s * 0.2, s * 0.5, s * 0.3, c, K.cloth, { seg: 6, lump: 0.08 }); }
  const fair = (open) => (b, f) => {
    for (const k of [-1, 1]) { const x = k * AT.fest.tents, c = k < 0 ? BLUE : PINK; for (const [a, z] of [[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]]) b.box(f, x + a, z - 1, 0.1, 0.1, -0.4, 2.2, WOOD, K.wood); for (let i = 0; i < 8; i++) b.box(f, x - 1.75 + i * 0.5, -1, 0.5, 3.3, 2.2, 2.3 + (i < 4 ? i : 7 - i) * 0.16, i % 2 ? c : WHITE, K.cloth); b.box(f, x, -2.55, 3.4, 0.06, -0.2, 2.2, c, K.cloth); b.box(f, x, 0.2, 3.2, 0.7, -0.3, 0.85, WOOD, K.wood); for (let i = 0; i < 6; i++) b.box(f, x - 1.3 + i * 0.52, 0.2, 0.3, 0.3, 0.85, 1.02 + (i % 3) * 0.12, HUES[i], i % 2 ? K.cloth : K.paint); }
    for (const x of [-2.6, 2.6]) (b.box(f, x, 14, 0.3, 0.3, -0.5, 3.4, WOOD, K.wood), b.ball(x, 3.55, 14, 0.2, 0.2, 0.2, open ? WARM : GLASS, open ? K.bulb : K.paint, { seg: 7, lump: 0, r: 0.4 })); b.box(f, 0, 14, 5.6, 0.22, 3, 3.5, RED, K.paint); for (let i = 0; i < 9; i++) b.box(f, -2.2 + i * 0.55, 14.13, 0.3, 0.05, 3.12, 3.38, i % 2 ? WHITE : BRASS, K.paint);
    const poles = [[-7, -4], [7, -4], [7, 9.5], [-7, 9.5]]; for (const [x, z] of poles) b.box(f, x, z, 0.14, 0.14, -0.5, 4, WOOD, K.wood);
    poles.forEach(([x, z], n) => { const [u, w] = poles[(n + 1) % 4]; for (let i = 1; i < 14; i++) { const k = i / 14; b.ball(x + (u - x) * k, 3.95 - Math.sin(k * Math.PI) * 0.7, z + (w - z) * k, 0.09, 0.12, 0.09, open ? [WARM, HUES[0], HUES[3], HUES[1]][i % 4] : GREY, open ? K.bulb : K.paint, { seg: 6, lump: 0, r: 0.12 }); } });
  };
  /** A frozen brook across the open ground, the dog's own house beside it, and a post with a lantern on the far side. */
  const vale = (home) => (b, f) => {
    b.box(f, 0, -4.5, 24, 3.6, -0.5, 0.03, GLASS, K.metal); for (let i = 0; i < 16; i++) for (const k of [-1, 1]) b.ball(-11.5 + i * 1.53, 0, -4.5 + k * 2.15, 0.75, 0.3 + (i % 3) * 0.08, 0.5, SNOW, K.cloth, { seg: 8, lump: 0.1, seed: i });
    b.box(f, -9.4, -0.6, 2, 1.7, -0.3, 1.15, WOOD, K.wood); for (const k of [-1, 1]) b.box(f, -9.4 + k * 0.6, -0.6, 1.2, 2, 1.15, 1.32, RED, K.paint); b.box(f, -9.4, 0.27, 0.8, 0.06, 0, 0.85, DARK, K.wood); for (let i = 0; i < (home ? 5 : 1); i++) b.ball(-8 + i * 0.35, 0.12, 0.7 + (i % 2) * 0.3, 0.22, 0.1, 0.1, WHITE, K.plaster, { seg: 6, lump: 0 });
    for (const [x, z] of [[-3.4, 11], [3.4, 11]]) b.box(f, x, z, 0.22, 0.22, -0.5, 2.9, WOOD, K.wood); b.box(f, 0, 11, 7, 0.16, 2.5, 2.95, WOOD, K.wood); for (const k of [0, 1, 2, 3]) b.ball(-0.45 + k * 0.3, 2.8 + (k === 1 || k === 2 ? 0.06 : 0), 11.1, 0.09, 0.11, 0.05, WHITE, K.paint, { seg: 6, lump: 0 }); b.ball(0, 2.63, 11.1, 0.2, 0.13, 0.05, WHITE, K.paint, { seg: 8, lump: 0 });
  };
  const HANG = { light: [[-3.4, 7.2], [4.2, 7.4]], mad: [[-7.4, 1.6], [0.4, 0.4], [7.6, 1.2]], fest: [[-3.4, 12.6], [3.4, 12.6], [-8, 2.6], [8, 2.6]], vale: [[-3.4, 9.6], [3.4, 9.6], [-7.6, -1.4]] };
  const SOLID = { light: [[0, 0, 2.6, null, 12]], mad: [[0, -7.6, 11.4, 2, 3.2], [-9, 2.4, 1.7, 1.5, 1.2]], fest: [[-10, -0.6, 3.6, 2.6, 2.4], [10, -0.6, 3.6, 2.6, 2.4], [-2.6, 14, 0.35, 0.35, 4], [2.6, 14, 0.35, 0.35, 4]], vale: [[-9.4, -0.6, 2.2, 2, 1.4], [-3.4, 11, 0.35, 0.35, 3], [3.4, 11, 0.35, 0.35, 3]] };
  const up = new Map();
  let cone = null;
  function put(k) {
    const d = done(), P = PLACES[k], m = g.build(k === 'light' ? tower(Boolean(d.coBeacon)) : k === 'mad' ? yard : k === 'vale' ? vale(Boolean(d.coGuide)) : fair(Boolean(d.coFestival)), { x: P.x, z: P.z }), hung = HANG[k].map(([x, z]) => hook(g, W(k, x, z), { on: true, s: 1.5 })), old = k === 'mad' && d.coPlan && !st ? machine('mad', 5) : null;
    const s = SOLID[k].map(([x, z, w, dd, h]) => { const [a, c] = W(k, x, z), o = { x: a, z: c, yaw: 0, h: g.space.floor(a, c) + h, ...(dd === null ? { r: w } : { w, d: dd }) }; g.extra.add(o); return o; });
    if (k === 'light' && d.coBeacon) cone = beam();
    return () => { m.remove(); old?.remove(); hung.forEach((x) => x.remove()); s.forEach((x) => g.extra.delete(x)); if (k === 'light') { cone?.remove(); cone = null; } };
  }
  /** The two arms of light that go round. */
  function beam() {
    const geo = new ConeGeometry(5.5, 46, 20, 1, true); geo.translate(0, -23, 0); geo.rotateX(-Math.PI / 2); const at = geo.attributes.position, fade = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) fade.fill(Math.max(0, 1 - Math.abs(at.getZ(i)) / 45), i * 3, i * 3 + 3); geo.setAttribute('color', new BufferAttribute(fade, 3)); const mat = new MeshBasicMaterial({ color: '#ffdf9a', vertexColors: true, transparent: true, opacity: 0.1, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, fog: false }), l = [0, Math.PI].map((a) => { const m = new Mesh(geo, mat); m.position.set(PLACES.light.x, g.space.floor(PLACES.light.x, PLACES.light.z) + 9.75, PLACES.light.z); m.userData.a = a; m.renderOrder = 5; g.scene.add(m); return m; });
    return { step(t) { mat.opacity = 0.035 + 0.1 * g.sky.night; for (const m of l) m.rotation.y = m.userData.a + (g.calm?.() ? 0 : t * 0.45); }, remove() { l.forEach((m) => m.removeFromParent()); geo.dispose(); mat.dispose(); } };
  }
  const near = () => { if (g.dead) return; const [x, z] = g.indoors || g.space.name !== 'world' ? [1e6, 1e6] : g.pos(g.who); for (const [k, P] of Object.entries(PLACES)) { const d = Math.hypot(P.x - x, P.z - z); if (d < 340 && !up.has(k)) up.set(k, put(k)); else if (d > 420 && up.has(k) && st?.place !== k) (up.get(k)(), up.delete(k)); } };
  const redo = () => { for (const f of up.values()) f(); up.clear(); near(); };
  let st = null, t = 0; const off = g.each((dt) => { if ((t += dt) > 0.7) (t = 0), near(); if (g.paused) return; cone?.step(g.time); st?.step(dt); });
  const lamps = (x, z) => [...up.keys()].flatMap((k) => HANG[k].map(([a, c]) => W(k, a, c))).filter((p) => Math.hypot(p[0] - x, p[1] - z) < 32); (g.lit ??= new Set()).add(lamps);

  /** «نرجس ٧» with so many of her parts on. */
  function machine(place, n, slots = null) {
    const [x, z] = W(place, ...AT.mad.plan), F = (b, f) => { for (const [a, c] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) b.box(f, a, c, 0.12, 0.12, -0.3, 0.9, IRON, K.metal); hen(b, f, 0, 1.55, 0, 1, { c: BRASS }); b.tube(-0.5, 2.1, 3, -0.7, 0.16, 0.2, 9, IRON, K.metal);
      for (let i = 0; i < (slots?.length ?? 5); i++) { const a = -0.9 + i * 0.45, on = i < n, c = slots ? HUES[slots[i].c] : HUES[i % 3], s = slots ? slots[i].s : i % 3; if (!on) { b.box(f, a, 1.02, 0.3, 0.05, 0.98, 1.28, DARK, K.paint); continue; } if (s === 0) b.ball(a, 1.13, 1.06, 0.19, 0.19, 0.07, c, K.paint, { seg: 8, lump: 0 }); else if (s === 1) for (let q = 0; q < 4; q++) b.box(f, a, 1.06, 0.3, 0.09, 0.96 + q * 0.09, 1.01 + q * 0.09, c, K.paint); else b.tube(a, 0.96, 1.3, 1.06, 0.19, 0.06, 9, c, K.paint, { cap: true }); } };
    return g.build(F, { x, z, solid: { w: 2.2, d: 2, h: 3 } });
  }

  // ── what a mission puts there ──
  /** A paper with a mark on it, always turned to whoever looks. */
  function sign(x, z, y, m) {
    const c = document.createElement('canvas'); c.width = c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#efe3c8'; q.fillRect(0, 0, 96, 96); q.strokeStyle = '#6b4a2a'; q.lineWidth = 5; q.strokeRect(3, 3, 90, 90); q.translate(9, 9); q.scale(3.25, 3.25); q.strokeStyle = '#2b2119'; q.lineWidth = 2; q.lineCap = 'round'; q.stroke(new Path2D(MARKS[m].d));
    const map = new CanvasTexture(c), geo = new PlaneGeometry(0.72, 0.72), mat = new MeshBasicMaterial({ map, color: '#d8d2c6' }), o = new Mesh(geo, mat); o.position.set(x, g.space.floor(x, z) + y, z); g.scene.add(o); return { mesh: o, remove() { o.removeFromParent(); geo.dispose(); mat.dispose(); map.dispose(); } };
  }
  const BUILD = {
    lens(place, S) {
      const l = MOUNDS[place].map(([x, z], m) => { const [a, c] = W(place, x, z); return { at: [a, c], sign: sign(a, c, 1.5, m), mound: null, was: null }; }); let lamp = null, at = null;
      for (const q of l) S.keep(q.sign);
      S.keep({ remove: () => { l.forEach((q) => q.mound?.remove()); lamp?.remove(); } });
      return { spots: l.map((q) => q.at), draw(s) { const p = s.p; l.forEach((q, m) => { const flat = p.dug.includes(m); if (q.was === flat) return; q.was = flat; q.mound?.remove(); q.mound = g.build((b) => { b.tube(0, -0.2, 1.4, -0.12, 0.035, 0.035, 5, WOOD, K.wood); if (flat) { b.ball(0, -0.05, 0.4, 0.85, 0.14, 0.8, EARTH, K.dirt, { seg: 9, lump: 0.1, seed: m }); b.ball(0.7, 0.1, 0.7, 0.4, 0.22, 0.36, EARTH, K.dirt, { seg: 7, lump: 0.15 }); } else b.ball(0, 0, 0.4, 0.95, 0.5, 0.85, SNOW, K.cloth, { seg: 12, lump: 0.06, seed: m }); }, { x: q.at[0], z: q.at[1] }); }); if (at !== p.lamp) { at = p.lamp; lamp?.remove(); lamp = null; if (at !== null) { const [x, z] = l[at].at; lamp = g.prop('lantern', { x: x + 0.75, z: z + 0.95, on: true, s: 2.4 }); } } }, step: () => l.forEach((q) => q.sign.mesh.quaternion.copy(g.stage.camera.quaternion)) };
    },
    mirrors(place, S, role) {
      const [x, z] = W(place, ...AT[place].mirrors), P = (i, j) => [(i - 2) * CELL, (j - 2) * CELL]; S.keep(g.build((b, f) => { b.box(f, 0, 0, 3.7, 3.7, 0.66, 0.78, STONE, K.stone); for (const [a, c] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) b.box(f, a, c, 0.3, 0.3, -0.5, 0.66, STONE, K.stone); }, { x, z, solid: { w: 3.8, d: 3.8, h: 1 } }));
      let top = null; S.keep({ remove: () => top?.remove() });
      return { draw(s) { const p = s.p; top?.remove(); top = g.build((b) => {
        p.spots.forEach((k, i) => { const [a, c] = P(...k.split(',').map(Number)); b.box(turned(a, 0, c, p.lean[i] ? -Math.PI / 4 : Math.PI / 4), 0, 0, 0.56, 0.05, 0.78, 1.16, role === 'ryan' ? GLASS : GREY, K.metal); });
        if (role !== 'anji') return; const w = ray(p).path.map(([i, j]) => P(Math.max(-0.6, Math.min(4.6, i)), Math.max(-0.6, Math.min(4.6, j)))); for (let n = 1; n < w.length; n++) { const [a, c] = w[n - 1], [d, e] = w[n]; b.box({ x: 0, y: 0, z: 0, s: 0, c: 1 }, (a + d) / 2, (c + e) / 2, Math.abs(a - d) + 0.05, Math.abs(c - e) + 0.05, 0.95, 1, WARM, K.bulb, { r: 0.2 }); }
        const [a, c] = P(...p.target.split(',').map(Number)); b.ball(a, 0.98, c, 0.13, 0.17, 0.13, HUES[1], K.bulb, { seg: 8, lump: 0, r: 0.2 });
      }, { x, z }); } };
    },
    tones(place, S) {
      const [x, z] = W(place, ...AT[place].tones); let glow = -1, until = 0, top = null; const draw = () => { top?.remove(); top = g.build((b, f) => { for (const a of [-2.2, 2.2]) b.box(f, a, 0, 0.18, 0.18, -0.5, 2.9, WOOD, K.wood); b.box(f, 0, 0, 4.8, 0.2, 2.9, 3.08, WOOD, K.wood); for (let i = 0; i < 5; i++) { const a = -1.6 + i * 0.8, r = 0.34 - i * 0.035; b.tube(a, 2.5 - r, 2.9, 0, 0.02, 0.02, 4, IRON, K.metal); b.tube(a, 2.5 - r * 2.4, 2.5 - r, 0, r, r * 0.45, 11, i === glow ? WARM : BRASS, i === glow ? K.bulb : K.metal, { cap: true, ...(i === glow ? { r: 0.4 } : {}) }); } }, { x, z }); }; draw();
      S.keep({ remove: () => top?.remove() }); return { draw() {}, ring(f) { glow = f; until = g.time + 0.4; draw(); }, step() { if (glow >= 0 && g.time > until) (glow = -1), draw(); } };
    },
    beacon(place, S, role) {
      const [px, pz] = W(place, ...AT.light.pressure), [rx, rz] = W(place, ...AT.light.rings); let a = null, c = null; S.keep({ remove: () => { a?.remove(); c?.remove(); } });
      return { draw(s) { const k = kindOf(s.id, s.part), p = s.p; a?.remove(); a = g.build((b, f) => { b.tube(0, 0.1, 1.5, 0, 0.55, 0.55, 14, RED, K.paint, { cap: true }); b.box(f, 0, 0.5, 0.7, 0.12, 1.55, 2.1, WHITE, K.paint); const q = k === 'pressure' && role === 'anji' ? p.press / 20 : k === 'pressure' ? 0 : 0.6; b.box(f, -0.3 + q * 0.3, 0.57, Math.max(0.02, q * 0.6), 0.03, 1.72, 1.92, RED, K.bulb, { r: 0.1 }); b.box(f, 0.9, 0.1, 0.12, 0.12, 0, 0.9, IRON, K.metal); b.box(f, 0.9, 0.1, 0.8, 0.09, 0.9, 1, WOOD, K.wood); }, { x: px, z: pz });
        c?.remove(); c = g.build((b, f) => { b.box(f, 0, 0, 2.6, 0.14, 0.5, 0.62, WOOD, K.wood); for (const u of [-1.2, 1.2]) b.box(f, u, 0, 0.12, 0.12, -0.4, 0.5, WOOD, K.wood); for (let i = 0; i < 4; i++) { const mine = k === 'rings' && (i % 2 === 0) === (role === 'ryan'), on = k === 'spark' || (k === 'rings' && mine), v = k === 'rings' && mine ? p.now[i] : 0; b.tube(-0.95 + i * 0.63, 0.62, 0.8 + v * 0.13, 0, 0.24, 0.24, 11, on ? HUES[i] : GREY, on ? K.bulb : K.paint, { cap: true, r: 0.1 }); } }, { x: rx, z: rz }); },
      flash() { g.burst(PLACES.light.x, g.space.floor(PLACES.light.x, PLACES.light.z) + 9.9, PLACES.light.z, 14, 'star'); } };
    },
    plan(place, S) { let m = null, n = -1; S.keep({ remove: () => m?.remove() }); return { draw(s) { const k = `${s.run}:${s.tries}:${s.part}:${s.p.k}`; if (k === n) return; n = k; m?.remove(); m = machine('mad', s.p.k, s.p.slots); } }; },
    pipes(place, S, role) {
      const [x, z] = W(place, ...AT.mad.pipes); let m = null; S.keep({ remove: () => m?.remove() });
      return { draw(s) { const p = s.p, t = reaches(p.dir); m?.remove(); m = g.build((b, f) => { b.box(f, 0, -0.6, 6.2, 0.16, 2.5, 2.66, IRON, K.metal); b.tube(0, 2.6, 3.3, -0.6, 0.12, 0.12, 8, IRON, K.metal); for (let i = 0; i < 4; i++) { const a = -2.3 + i * 1.53; b.tube(a, 0, 1.7, 0, 0.55, 0.55, 14, role === 'anji' ? GLASS : GREY, K.metal); b.tube(a, 0, 0.1, 0, 0.6, 0.6, 14, IRON, K.metal, { cap: true }); if (role === 'anji' && p.lv[i]) b.tube(a, 0.1, 0.1 + p.lv[i] * 0.3, 0, 0.57, 0.57, 14, BLUE, K.bulb, { cap: true, r: 0.05 }); b.tube(a, 1.75, 2.55, -0.5, 0.09, 0.09, 7, role === 'ryan' && i === t ? HUES[1] : IRON, role === 'ryan' && i === t ? K.bulb : K.metal, { r: 0.1 }); if (role === 'ryan' && p.mark[i]) b.box(f, a, 0.58, 0.6, 0.04, 0.08 + p.mark[i] * 0.3, 0.14 + p.mark[i] * 0.3, RED, K.paint); } }, { x, z }); } };
    },
    crate(place, S, role) {
      const [x, z] = W(place, ...AT.mad.crate), P = (k) => (k - 2.5) * 0.74, C = [P(0), P(5)]; let floor = null, box = null, key = ''; S.keep({ remove: () => { floor?.remove(); box?.remove(); } });
      box = g.build((b, f) => { b.box(f, 0, 0, 0.6, 0.6, 0.5, 1.1, WOOD, K.wood); for (const a of [-0.24, 0.24]) b.box(f, a, 0, 0.08, 0.64, 0.48, 1.13, DARK, K.wood); b.tube(0, 1.1, 2.75, 0, 0.02, 0.02, 4, IRON, K.metal); b.box(f, 0, 0, 5.2, 0.14, 2.75, 2.9, IRON, K.metal); }, { x, z }); const y = g.space.floor(x, z);
      return { draw(s) { const p = s.p, see = [...new Set([...p.hid[role], ...p.bumps])], k = see.join(); if (k !== key) { key = k; floor?.remove(); floor = g.build((b, f) => { b.box(f, 0, 0, 4.7, 4.7, -0.5, 0.05, STONE, K.stone); for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) { const n = j * GRID + i, hole = see.includes(n); b.box(f, P(i), P(j), 0.66, 0.66, 0.05, hole ? 0.06 : 0.1, hole ? IRON : n === p.goal ? HUES[3] : WHITE, K.paint); } for (const [a, c] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) b.box(f, a, c, 0.16, 0.16, -0.4, 2.95, WOOD, K.wood); }, { x, z }); } S.to = [P(p.x), P(p.y)]; }, step(dt) { const q = Math.min(1, dt * 6), to = S.to ?? C; C[0] += (to[0] - C[0]) * q; C[1] += (to[1] - C[1]) * q; box.mesh.position.set(x + C[0], y, z + C[1]); } };
    },
    launch(place, S) {
      const m = S.keep(machine('mad', 5)), y = m.mesh.position.y; let fly = -1, tall = 1;
      return { draw() {}, fly(h) { fly = 0; tall = h; }, step(dt) { if (fly < 0) return; fly += dt; const T = 1.2 + tall * 0.7, k = fly / T; if (k >= 1) { fly = -1; m.mesh.position.y = y; m.mesh.rotation.y = 0; g.sound.play('bonk', { v: 0.5 }); return; } m.mesh.position.y = y + Math.sin(k * Math.PI) * tall; m.mesh.rotation.y = g.calm?.() ? 0 : k * 6.2832; if (Math.random() < dt * 14) g.burst(m.mesh.position.x, m.mesh.position.y + 0.4, m.mesh.position.z, 3, 'snow'); } };
    },
    baskets: () => ({ draw() {} }),
    parade(place, S) {
      const [x, z] = W(place, ...AT.fest.parade); let m = null, key = '', run = null; S.keep({ remove: () => m?.remove() }); const Z = (l) => 2.2 - l * 2.2, y = g.space.floor(x, z);
      const cart = S.keep(g.build((b, f) => { b.box(f, 0, 0, 1.6, 1, 0.35, 0.7, RED, K.paint); for (const a of [-0.55, 0.55]) for (const c of [-0.52, 0.52]) b.ball(a, 0.3, c, 0.28, 0.28, 0.06, DARK, K.wood, { seg: 9, lump: 0 }); for (const [yy, r] of [[1, 0.4], [1.55, 0.28], [1.95, 0.2]]) b.ball(0, yy, 0, r, r, r, SNOW, K.cloth, { seg: 10, lump: 0.04 }); b.box(f, 0.7, 0.4, 0.05, 0.05, 0.7, 2.2, WOOD, K.wood); }, { x: x - 7, z: z + 4.2 }));
      return { draw(s) { const k = String(s.p.lane); if (k !== key) { key = k; m?.remove(); m = g.build((b, f) => { for (let l = 0; l < 3; l++) { const on = l === s.p.lane; b.box(f, 0, Z(l), 13, 1.5, -0.4, 0.07, on ? BRASS : STONE, K.stone); for (let i = 0; i < 7; i++) b.box(f, -6 + i * 2, Z(l) - 0.8, 0.12, 0.12, 0, 0.5, on ? WARM : GREY, on ? K.bulb : K.paint, { r: 0.12 }); for (let i = 0; i <= l; i++) b.box(f, 6.7, Z(l) - 0.3 + i * 0.3, 0.1, 0.16, 0.9, 1.5, WHITE, K.paint); b.box(f, 6.7, Z(l), 0.08, 1.3, 0, 0.9, WOOD, K.wood); } }, { x, z }); } }, go(l, ok) { run = { l, ok, t: 0 }; }, step(dt) { if (!run) return; run.t += dt; const k = run.t / 3.2, c = cart.mesh; if (k >= 1) { run = null; c.position.set(x - 7, y, z + 4.2); c.rotation.y = 0; return; } const u = run.ok ? k : k < 0.5 ? k : 1 - k; c.position.set(x - 7 + 14 * u, y + Math.abs(Math.sin(run.t * 9)) * 0.05, z + Z(run.l)); c.rotation.y = !run.ok && k >= 0.5 ? Math.PI : 0; } };
    },
    cannon(place, S, role) {
      const [x, z] = W(place, ...AT.fest.cannon); let gun = null, aim = '', basket = null, shot = null; const y = g.space.floor(x, z), Z = (n) => -1.2 - n * STEP; S.keep({ remove: () => { gun?.remove(); basket?.remove(); } }); const candy = S.keep(g.build((b) => { b.ball(0, 0, 0, 0.16, 0.16, 0.16, PINK, K.bulb, { seg: 8, lump: 0, r: 0.1 }); b.ball(0.2, 0, 0, 0.1, 0.06, 0.1, WHITE, K.cloth, { seg: 5 }); b.ball(-0.2, 0, 0, 0.1, 0.06, 0.1, WHITE, K.cloth, { seg: 5 }); }, { x, z })); candy.mesh.visible = false;
      return { draw(s) { const p = s.p, up1 = role === 'ryan' ? p.angle : 3, k = `${up1}:${s.part}:${p.load}`; if (k === aim) return; aim = k; gun?.remove(); gun = g.build((b, f) => { for (const a of [-0.45, 0.45]) b.ball(a, 0.45, 0.2, 0.09, 0.45, 0.45, DARK, K.wood, { seg: 11, lump: 0 }); for (let i = 0; i < 7; i++) b.ball(0, 0.62 + i * (0.05 + up1 * 0.028), 0.4 - i * 0.24, 0.3 - i * 0.012, 0.3 - i * 0.012, 0.22, i === 6 ? BRASS : RED, K.paint, { seg: 9, lump: 0 }); if (p.load) b.ball(0, 0.62 + 7 * (0.05 + up1 * 0.028), 0.4 - 1.6, 0.17, 0.17, 0.12, PINK, K.bulb, { seg: 7, lump: 0, r: 0.1 }); for (let n = 1; n <= 17; n++) b.box(f, 1.2, Z(n), n % 5 ? 0.3 : 0.6, 0.07, -0.2, 0.05, WHITE, K.paint); }, { x, z }); basket?.remove(); basket = role === 'anji' ? g.build((b) => { b.tube(0, -0.1, 0.55, Z(p.T), 0.38, 0.5, 12, WOOD, K.cloth); b.tube(0, 0.5, 0.6, Z(p.T), 0.53, 0.53, 12, HUES[2], K.bulb, { r: 0.1 }); }, { x, z }) : null; },
      fire(n) { shot = { n, t: 0 }; candy.mesh.visible = true; g.burst(x, y + 1, z - 1.2, 8, 'snow'); }, step(dt) { if (!shot) return; shot.t += dt; const k = Math.min(1, shot.t / 1.5), to = Z(shot.n); candy.mesh.position.set(x, y + 1 + Math.sin(k * Math.PI) * 3.4 - k * 0.85, z - 1.2 + (to + 1.2) * k); candy.mesh.rotation.x = shot.t * 8; if (shot.t > 2.6) { shot = null; candy.mesh.visible = false; } else if (k === 1 && !shot.hit) { shot.hit = true; g.burst(x, y + 0.3, z + to, 9, 'star'); g.sound.play('boing', { v: 0.5 }); } } };
    },
    ribbon(place, S) { const [x, z] = W(place, ...AT.fest.ribbon); let m = null, was = null; S.keep({ remove: () => m?.remove() }); return { draw(s) { if (was === s.done) return; was = s.done; m?.remove(); m = s.done ? null : g.build((b, f) => { b.box(f, 0, 0, 5, 0.04, 1, 1.22, HUES[0], K.cloth); for (const a of [-0.22, 0.22]) b.ball(a, 1.12, 0.06, 0.24, 0.16, 0.07, HUES[0], K.cloth, { seg: 8, lump: 0 }); }, { x, z }); } }; },
    bridge(place, S, role) {
      const [x, z] = W(place, ...AT.vale.bridge); let m = null; S.keep({ remove: () => m?.remove() });
      return { draw(s) { const p = s.p, n = p.planks.length, w = 4.6 / n; m?.remove(); m = g.build((b, f) => { for (const a of [-1.15, 1.15]) for (const c of [-2.5, 2.5]) b.box(f, a, c, 0.16, 0.16, -0.5, 1.9, WOOD, K.wood); for (const a of [-1.15, 1.15]) b.box(f, a, 0, 0.05, 5, 1.55, 1.6, DARK, K.wood);
        p.planks.forEach((v, i) => { const c = -2.3 + w * (i + 0.5), seen = (i % 2 === 0) === (role === 'ryan'), y = seen ? 0.25 + v * 0.32 : 0.57; if (seen) b.box(f, 0, c, 2, w * 0.82, y, y + 0.12, v === 1 ? HUES[3] : WOOD, K.wood); else for (const a of [-0.6, 0, 0.6]) b.ball(a, y + 0.1, c, 0.45, 0.24, w * 0.42, SNOW, K.cloth, { seg: 8, lump: 0.12, seed: i }); for (const a of [-1.1, 1.1]) b.box(f, a, c, 0.04, 0.04, y, 1.56, DARK, K.wood); });
        p.wires.forEach((_, k) => { const mine = (k % 2 === 0) === (role === 'ryan'), a = (k % 2 ? 1 : -1) * (1.9 + Math.floor(k / 2) * 0.5); b.box(f, a, 2.9, 0.2, 0.2, -0.3, 0.6, IRON, K.metal); b.box(f, a, 2.9, 0.07, 0.07, 0.6, 1.15, mine ? HUES[2] : GREY, K.paint); b.ball(a, 1.2, 2.9, 0.1, 0.1, 0.1, mine ? HUES[2] : GREY, K.paint, { seg: 7, lump: 0 }); }); }, { x, z }); } };
    },
    /** The far lantern, for the one who may see it: long, short, and a pause. */
    signal(place, S, role) {
      const [x, z] = W(place, ...AT.vale.signal); let glow = null, on = null, code = null, t = 0; S.keep({ remove: () => glow?.remove() }); S.keep(g.build((b, f) => { b.box(f, 0, -9, 0.18, 0.18, -0.5, 3, WOOD, K.wood); b.box(f, 0.3, -9, 0.7, 0.1, 2.9, 3, WOOD, K.wood); b.box(f, 0, 0, 1.6, 0.7, 0.75, 0.85, WOOD, K.wood); for (const a of [-0.65, 0.65]) b.box(f, a, 0, 0.1, 0.5, -0.4, 0.75, DARK, K.wood); }, { x, z }));
      const lamp = (v) => { if (v === on) return; on = v; glow?.remove(); glow = g.build((b) => b.ball(0.55, 2.6, -9, 0.3, 0.36, 0.3, v ? HUES[code.glow ? 1 : 2] : GREY, v ? K.bulb : K.paint, { seg: 10, lump: 0, r: 0.9 }), { x, z }); };
      return { draw(s) { const p = s.p, w = p.msg[p.i], mine = (['ryan', 'anji'][(p.i + p.first) % 2] === role); const next = mine ? null : { bits: [4, 2, 1].map((b) => Boolean(w.f & b)), glow: w.c }; if (JSON.stringify(next) !== JSON.stringify(code)) { code = next; t = 0; on = null; lamp(false); } }, step(dt) { if (!code) return; t += dt; let at = 0.6, v = false; for (const l of code.bits) { const d = l ? 1.1 : 0.35; if (t > at && t < at + d) v = true; at += d + 0.55; } if (t > at + 1.2) t = 0; lamp(v); } };
    },
    guide(place, S, role) {
      const [x, z] = W(place, ...AT.vale.guide), P = (k) => (k - 2.5) * 0.74; let top = null, dog = null, key = '', h = 0; S.keep({ remove: () => { top?.remove(); dog?.remove(); } });
      S.keep(g.build((b, f) => { b.box(f, 0, 0, 4.7, 4.7, -0.5, 0.05, STONE, K.stone); for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) b.box(f, P(i), P(j), 0.68, 0.68, 0.05, 0.09, WHITE, K.paint); }, { x, z }));
      return { draw(s) { const p = s.p, map = (role === 'ryan') === (p.flip === 0), k = `${s.part}:${s.tries}:${map}:${p.got.length}`; if (k !== key) { key = k; top?.remove(); top = map ? g.build((b, f) => { for (const n of p.wall) b.ball(P(n % GRID), 0.1, P(Math.floor(n / GRID)), 0.36, 0.42, 0.36, SNOW, K.cloth, { seg: 9, lump: 0.1, seed: n }); for (const n of p.bones) if (!p.got.includes(n)) { const a = P(n % GRID), c = P(Math.floor(n / GRID)); b.box(f, a, c, 0.36, 0.09, 0.12, 0.2, BRASS, K.paint); for (const q of [-0.18, 0.18]) b.ball(a + q, 0.17, c, 0.08, 0.08, 0.11, BRASS, K.paint, { seg: 6, lump: 0 }); } b.box(f, P(p.goal % GRID), P(Math.floor(p.goal / GRID)), 0.6, 0.6, 0.09, 0.13, HUES[3], K.paint); }, { x, z }) : null; }
        if (map) { dog?.remove(); dog = null; } else { dog ??= g.build((b, f) => { b.ball(0, 0.36, 0, 0.13, 0.14, 0.24, GREY, K.cloth, { seg: 8, lump: 0.05 }); b.ball(0, 0.52, -0.24, 0.12, 0.12, 0.13, WHITE, K.cloth, { seg: 8, lump: 0 }); b.ball(0, 0.5, -0.36, 0.05, 0.05, 0.07, IRON, K.paint, { seg: 6, lump: 0 }); for (const a of [-0.07, 0.07]) { b.ball(a, 0.66, -0.22, 0.03, 0.07, 0.03, GREY, K.cloth, { seg: 5, lump: 0 }); for (const c of [-0.14, 0.14]) b.box(f, a, c, 0.05, 0.05, 0.09, 0.3, WHITE, K.cloth); } b.ball(0, 0.52, 0.26, 0.05, 0.14, 0.07, WHITE, K.cloth, { seg: 6, lump: 0 }); }, { x, z }); S.to = [P(p.x), P(p.y)]; h = -p.h * Math.PI / 2; } }, step(dt) { if (!dog || !S.to) return; const m = dog.mesh, q = Math.min(1, dt * 7), d = h - m.rotation.y; m.position.x += (x + S.to[0] - m.position.x) * q; m.position.z += (z + S.to[1] - m.position.z) * q; m.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * q; } };
    },
    carry(place, S, role) {
      const [x, z] = W(place, ...AT.vale.carry), X = (i) => 3.4 - i * 1.05; let top = null, key = ''; const sled = S.keep(g.build((b, f) => { for (const c of [-0.32, 0.32]) b.box(f, 0, c, 1.3, 0.08, 0.02, 0.1, RED, K.paint); b.box(f, 0, 0, 1.1, 0.7, 0.2, 0.28, WOOD, K.wood); b.box(f, -0.15, 0, 0.5, 0.45, 0.28, 0.65, BRASS, K.wood); b.ball(0.32, 0.42, 0, 0.18, 0.15, 0.2, BLUE, K.cloth, { seg: 8, lump: 0.1 }); }, { x: x + X(0), z })); S.keep({ remove: () => top?.remove() });
      return { draw(s) { const p = s.p, side = role === 'ryan' ? 1 : 0, k = `${s.part}:${s.tries}:${p.i}`; S.to = [X(p.i), p.pick[role] ?? 1]; if (k === key) return; key = k; top?.remove(); top = g.build((b, f) => { b.box(f, 0.2, 0, 8.4, 1.5, -0.4, 0.02, STONE, K.stone); const a = X(p.i) - 0.75, v = p.need[p.i][side]; if (v === 0) { b.box(f, a, -1, 0.16, 0.16, -0.4, 1.5, WOOD, K.wood); b.box(f, a, -0.1, 0.12, 1.9, 1.05, 1.17, WOOD, K.wood); b.ball(a, 1.2, 0.2, 0.3, 0.14, 0.5, SNOW, K.cloth, { seg: 8, lump: 0.1 }); } else if (v === 2) b.ball(a, 0, 0, 0.3, 0.42, 0.42, STONE, K.stone, { seg: 8, lump: 0.18, seed: p.i }); }, { x, z }); }, step(dt) { if (!S.to) return; const m = sled.mesh, q = Math.min(1, dt * 5); m.position.x += (x + S.to[0] - m.position.x) * q; m.rotation.z += ((S.to[1] - 1) * 0.12 - m.rotation.z) * q; } };
    },
  };
  const WITH = { manual: 'launch', pressure: 'beacon', rings: 'beacon', spark: 'beacon' };

  /** For each kind: where the two stand (from the middle of the place), and from where it is looked at. */
  function pose(place, kind, role) {
    const k = WITH[kind] ?? kind, side = role === 'ryan' ? 0.75 : -0.75, a = AT[place][k === 'beacon' ? '' : k] ?? [0, 0];
    if (k === 'beacon') return { stand: [side * 1.2, 6.6], from: [0, 2.5, 11.4], look: [0, 3.4, 1], fov: 46 };
    if (k === 'mirrors') return { stand: [a[0] + side, a[1] + 2.5], from: [a[0], 4.3, a[1] + 3.3], look: [a[0], 0.7, a[1] + 0.2], fov: 44 };
    if (k === 'tones') return { stand: [a[0] + side * 1.3, a[1] + 1.7], from: [a[0] + 0.6, 1.9, a[1] + 5.2], look: [a[0], 1.75, a[1]], fov: 46 };
    if (k === 'plan' || k === 'launch') return { stand: [a[0] + side * 1.7, a[1] + 2.3], from: [a[0] + 1, 2.1, a[1] + 6], look: [a[0], 1.6, a[1]], fov: 44 };
    if (k === 'pipes') return { stand: [a[0] + side * 1.6, a[1] + 1.8], from: [a[0], 2.6, a[1] + 6.6], look: [a[0], 1.3, a[1]], fov: 48 };
    if (k === 'crate') return role === 'ryan' ? { stand: [a[0] + 3.4, a[1] + 1.4], from: [a[0] + 0.6, 6.6, a[1] + 6], look: [a[0], 0, a[1] + 0.2], fov: 44 } : { stand: [a[0] - 1, a[1] + 3.4], from: [a[0] - 0.6, 6.6, a[1] + 6], look: [a[0], 0, a[1] + 0.2], fov: 44 };
    if (k === 'baskets') { const x = role === 'ryan' ? -AT.fest.tents : AT.fest.tents; return { stand: [x, 1.4], from: [x + (role === 'ryan' ? 1.6 : -1.6), 2, 5], look: [x, 1.2, -0.4], fov: 46 }; }
    if (k === 'parade') return { stand: [side * 3.2, -3.2], from: [0, 5, 1.6], look: [0, 0.3, -8.6], fov: 52 };
    if (k === 'cannon') return { stand: [role === 'ryan' ? -1.3 : 1.6, a[1] + 0.9], from: [2.6, 3.2, a[1] + 4.3], look: [0, 0.6, a[1] - 4.4], fov: 50 };
    if (k === 'bridge') return { stand: [a[0] + side * 2.6, a[1] + 3.9], from: [2.2, 4.4, a[1] + 7.4], look: [0, 0.4, a[1]], fov: 48 };
    if (k === 'signal') return { stand: [a[0] + side, a[1] + 1.2], from: [a[0] - 1.4, 2.3, a[1] + 4.6], look: [a[0], 1.7, a[1] - 5], fov: 46 };
    if (k === 'guide') return { stand: [a[0] + side * 1.8, a[1] + 3.2], from: [a[0], 6.4, a[1] + 5], look: [a[0], 0, a[1] + 0.1], fov: 46 };
    if (k === 'carry') return { stand: [a[0] + side * 2, a[1] + 1.5], from: [a[0] + 0.4, 2.7, a[1] + 5.6], look: [a[0], 0.5, a[1]], fov: 50 };
    if (k === 'ribbon') return { stand: [side, 15.4], from: [1.3, 2.1, 20.4], look: [0, 1.8, 14], fov: 46 };
    return { stand: place === 'light' ? [side, 6.4] : [side, 12.6], from: [0, 3, 14], look: [0, 1.4, 4], fov: 50 };
  }
  const WIDE = { light: { from: [13, 3.2, 17], look: [0, 6, 0], fov: 52 }, mad: { from: [5, 3.6, 8.5], look: [-4, 2.6, -2], fov: 50 }, fest: { from: [4, 3.2, 21], look: [0, 2.6, 6], fov: 54 }, vale: { from: [5, 3.4, 12.5], look: [-1, 1, 0], fov: 54 } };
  const NPC = { light: [['daw', 4.4, 7, 3.5]], mad: [['barghi', -0.7, -0.6, 3.5]], fest: [['daw', -2.9, 1.6, 0.6], ['barghi', 3, 1.4, -0.6]], vale: [['daw', 3.6, 2.6, -0.5]] };
  const world = (place, [x, y, z]) => { const [a, c] = W(place, x, z); return [a, g.space.floor(a, c) + y, c]; };
  /** Puts up what this part needs, and takes down what the part before it had. */
  function stage(id, role) {
    st?.remove(); const place = placeOf(id); near(); let kind = null, act = null, bits = [];
    const clear = () => { bits.splice(0).forEach((x) => x.remove()); act = null; }, S = { keep: (o) => { bits.push(o); return o; } };
    // the machine that stands here since it was built is the one that is worked on now
    if (place === 'mad' && up.has('mad')) { st = { place }; up.get('mad')(); up.set('mad', put('mad')); }
    st = {
      place, kind: () => kind,
      show(s) { const k = kindOf(s.id, s.part), b = WITH[k] ?? k; if (b !== kind) { clear(); kind = b; S.to = null; if (place === 'mad' && (b === 'pipes' || b === 'crate')) S.keep(machine('mad', 5)); if (BUILD[b]) act = BUILD[b](place, S, role); } act?.draw(s); },
      get act() { return act; }, stand: (k) => { const p = pose(place, k, role); return [...W(place, ...p.stand), Math.PI]; },
      shot(k) { const p = pose(place, k, role); return { from: world(place, p.from), look: world(place, p.look), fov: p.fov }; }, wide: () => ({ from: world(place, WIDE[place].from), look: world(place, WIDE[place].look), fov: WIDE[place].fov }),
      npc: () => NPC[place].map(([who, x, z, yaw]) => [who, ...W(place, x, z), yaw]), step(dt) { act?.step?.(dt); }, remove() { clear(); st = null; redo(); },
    };
    return st;
  }
  return { near, redo, stage, at: (k) => [PLACES[k].x, PLACES[k].z], get up() { return [...up.keys()]; }, dispose() { off(); g.lit.delete(lamps); st?.remove(); for (const f of up.values()) f(); up.clear(); } };
}
