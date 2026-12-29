/**
 * What the village does without being asked: steps that stay in the snow, crows that fly up when somebody comes, a fox at
 * dusk that wants no company, a star that falls, and people who do something with themselves while they stand about. All of it
 * is only for the open world, costs one drawing each, and changes nothing anybody has.
 */
import { BufferAttribute, BufferGeometry, CanvasTexture, DynamicDrawUsage, InstancedMesh, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, SphereGeometry, ConeGeometry, Group } from 'three';
import { SITES } from '../world/places.js';
import { local } from '../world/buildings.js';

export const PRINTS = 140, STRIDE = 0.62;
/** What somebody does who stands about: by the weather, by the hour, and never twice the same in a row. Pure. */
export function idleOf({ cover = 0, night = 0, who = 'ryan', last = '', r = 0 }) {
  const l = [...(cover > 0.4 ? ['warm', 'shiver'] : []), ...(night > 0.6 ? ['stretch', 'glance'] : ['glance', 'stretch']), who === 'anji' ? 'warm' : 'glance'].filter((x) => x !== last);
  return l[Math.min(l.length - 1, Math.floor(r * l.length))];
}
/** Where crows sit: [site, x, z]. */
export const PERCH = [['church', 9.5, 17], ['market', -10, 14], ['school', 9, 15.5], ['garden', 14.5, 21], ['lookout', 5, 5.5]];

export function addWonders(g) {
  const { scene, sound, cam } = g, o = new Object3D(), snow = () => g.sky.state.w.cover, offs = [];
  const out = () => g.freeOn && !g.indoors && !g.dreams?.on;

  // ── steps in the snow ──
  let prints = null, at = 0; const trail = new Map();
  const sole = () => { const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d'); if (x) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 20, 10, 17, 0, 0, 7); x.ellipse(16, 50, 8, 10, 0, 0, 7); x.fill(); } return new CanvasTexture(c); };
  const lay = () => { if (prints) return; const geo = new PlaneGeometry(0.12, 0.3); geo.rotateX(-Math.PI / 2); prints = new InstancedMesh(geo, new MeshBasicMaterial({ color: '#4a5a78', map: sole(), transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), PRINTS); prints.instanceMatrix.setUsage(DynamicDrawUsage); prints.frustumCulled = false; prints.renderOrder = 1; for (let i = 0; i < PRINTS; i++) { o.scale.setScalar(0); o.updateMatrix(); prints.setMatrixAt(i, o.matrix); } scene.add(prints); };
  function print(x, z, yaw, s, side) { lay(); const y = g.space.floor(x, z); o.position.set(x + Math.cos(yaw) * side, y + 0.012, z - Math.sin(yaw) * side); o.rotation.set(0, yaw + Math.PI, 0); o.scale.setScalar(s); o.updateMatrix(); prints.setMatrixAt(at, o.matrix); prints.instanceMatrix.needsUpdate = true; at = (at + 1) % PRINTS; }
  function wipe() { if (!prints) return; o.scale.setScalar(0); o.position.set(0, -50, 0); o.updateMatrix(); for (let i = 0; i < PRINTS; i++) prints.setMatrixAt(i, o.matrix); prints.instanceMatrix.needsUpdate = true; trail.clear(); }
  function steps() {
    if (snow() < 0.4) return;
    for (const a of Object.values(g.actors)) {
      if (a.car || !a.root.visible || a.space !== 'world' || a.m?.air || Math.hypot(a.x - g.me.x, a.z - g.me.z) > 32) { trail.delete(a.id); continue; }
      const p = trail.get(a.id); if (!p) { trail.set(a.id, { x: a.x, z: a.z, n: 0 }); continue; }
      const d = Math.hypot(a.x - p.x, a.z - p.z), dog = a.kind === 'dog', far = dog ? 0.42 : STRIDE * (1 + Math.min(0.7, (a.v ?? 0) * 0.14)); if (d < far) continue; if (d > 3) { Object.assign(p, { x: a.x, z: a.z }); continue; } // put there, not walked
      p.n++; print(a.x, a.z, Math.atan2(a.x - p.x, a.z - p.z), dog ? 0.42 : a.id === 'anji' ? 0.88 : 1, (p.n % 2 ? 1 : -1) * (dog ? 0.07 : 0.1)); p.x = a.x; p.z = a.z;
    }
  }

  // ── crows ──
  const N = 7, rest = {}; let crows = null, flock = null; const black = new MeshStandardMaterial({ color: '#1a1c22', roughness: 0.8, side: 2 });
  const wing = () => { const b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0.07, 0, 0, -0.1, 0.34, 0, -0.06]), 3)); b.computeVertexNormals(); return b; };
  function hatch() { const W = wing(), B = new SphereGeometry(0.075, 7, 5); B.scale(0.8, 0.8, 1.7); crows = Array.from({ length: N }, () => { const G = new Group(), b = new Mesh(B, black), l = new Mesh(W, black), r = new Mesh(W, black); r.scale.x = -1; G.add(b, l, r); G.visible = false; scene.add(G); return { G, l, r }; }); }
  function birds(dt) {
    if (!flock) { for (const [s, x, z] of PERCH) { const p = local(SITES[s], x, z); if (Math.hypot(p[0] - g.me.x, p[1] - g.me.z) < 60 && g.sky.night < 0.6 && !(rest[s] > g.time)) { if (!crows) hatch(); flock = { s, p, up: 0, a: 0, l: crows.map((_, i) => ({ x: p[0] + Math.sin(i * 2.4) * (0.5 + i * 0.22), z: p[1] + Math.cos(i * 2.4) * (0.5 + i * 0.22), h: Math.random() * 6, y: 0 })) }; break; } } if (!flock) return; }
    const f = flock, d = Math.hypot(f.p[0] - g.me.x, f.p[1] - g.me.z);
    if (!f.up && (d < (g.me.v > 3 ? 8 : 4.5) || ['snooki', 'husky'].some((k) => g.actors[k]?.space === 'world' && Math.hypot(g.actors[k].x - f.p[0], g.actors[k].z - f.p[1]) < 3))) { f.up = 0.01; f.dir = Math.atan2(f.p[0] - g.me.x, f.p[1] - g.me.z); sound.play('step', { on: 'snow', run: true }); }
    if (f.up) f.up += dt;
    for (const [i, c] of crows.entries()) {
      const b = f.l[i], y0 = g.space.floor(b.x, b.z); c.G.visible = true;
      if (!f.up) { const hop = Math.max(0, Math.sin(g.time * 2.1 + b.h * 3) - 0.9) * 0.6; c.G.position.set(b.x, y0 + 0.08 + hop, b.z); c.G.rotation.set(Math.max(0, Math.sin(g.time * 1.3 + b.h * 5)) * 0.7, b.h, 0); c.l.rotation.z = -1.35; c.r.rotation.z = 1.35; continue; }
      const t = Math.max(0, f.up - i * 0.09), q = f.dir + Math.sin(i * 1.7) * 0.7, s = 5.5 * t; c.G.position.set(b.x + Math.sin(q) * s, y0 + 0.1 + 2.6 * t + Math.sin(t * 2 + i) * 0.3, b.z + Math.cos(q) * s); c.G.rotation.set(-0.35, q, 0); const w = t > 0 ? Math.sin(g.time * 17 + i) * 0.9 : -1.3; c.l.rotation.z = w; c.r.rotation.z = -w;
    }
    if (f.up > 6 || d > 75) { for (const c of crows) c.G.visible = false; rest[f.s] = g.time + (f.up ? 90 : 0); flock = null; }
  }

  // ── the fox ──
  let fox = null, foxT = 25;
  const den = () => local(SITES.garden, -50, 47);
  function make() { const m = new MeshStandardMaterial({ color: '#c8662c', roughness: 0.9 }), w = new MeshStandardMaterial({ color: '#f1ece2', roughness: 0.9 }), k = new MeshStandardMaterial({ color: '#33221a', roughness: 0.9 }), G = new Group(), add = (geo, mat, x, y, z, rx = 0) => { const q = new Mesh(geo, mat); q.position.set(x, y, z); q.rotation.x = rx; G.add(q); return q; }; const b = new SphereGeometry(0.12, 10, 7); b.scale(0.72, 0.8, 2); add(b, m, 0, 0.27, 0); const bib = new SphereGeometry(0.075, 8, 6); add(bib, w, 0, 0.26, 0.17); const hd = new SphereGeometry(0.075, 10, 8); hd.scale(1.05, 0.92, 1.2); add(hd, m, 0, 0.38, 0.26); add(new ConeGeometry(0.046, 0.15, 8), m, 0, 0.365, 0.385, Math.PI / 2); const jaw = new SphereGeometry(0.05, 8, 6); jaw.scale(1.1, 0.6, 1.5); add(jaw, w, 0, 0.345, 0.32); add(new SphereGeometry(0.013, 6, 5), k, 0, 0.368, 0.457); for (const s of [1, -1]) add(new ConeGeometry(0.032, 0.085, 5), m, s * 0.05, 0.455, 0.23); const t = new SphereGeometry(0.07, 9, 7); t.scale(0.95, 0.95, 2.5); const tail = add(t, m, 0, 0.27, -0.33, 0.25); const tip = new SphereGeometry(0.05, 7, 6); add(tip, w, 0, 0.31, -0.49); const legs = [[0.06, 0.15], [-0.06, 0.15], [0.06, -0.14], [-0.06, -0.14]].map(([x, z]) => { const q = add(new ConeGeometry(0.026, 0.25, 6), k, x, 0.125, z, Math.PI); return q; }); G.visible = false; scene.add(G); return { G, tail, legs, x: 0, z: 0, yaw: 0, v: 0, on: false }; }
  function vulpes(dt) {
    foxT -= dt; const [hx, hz] = den(), near = Math.hypot(hx - g.me.x, hz - g.me.z);
    if (!fox?.on) { if (foxT > 0 || g.sky.night < 0.25 || near > 85 || near < 14) return; fox ??= make(); Object.assign(fox, { on: true, x: hx, z: hz, a: Math.random() * 6, t: 0, v: 0, flee: 0 }); fox.G.visible = true; }
    const f = fox; f.t += dt; const dx = f.x - g.me.x, dz = f.z - g.me.z, d = Math.hypot(dx, dz) || 1; if (d < 9 && !f.flee) { f.flee = 0.01; sound.play('whine'); }
    let tx, tz, v; if (f.flee) { f.flee += dt; tx = hx; tz = hz; v = 6.2; if (Math.hypot(hx - g.me.x, hz - g.me.z) < d) { tx = f.x + (dx / d) * 9; tz = f.z + (dz / d) * 9; } } else { f.a += dt * 0.16; tx = hx + Math.sin(f.a) * 13; tz = hz + Math.cos(f.a * 1.3) * 11; v = Math.sin(f.t * 0.7) > -0.1 ? 1.5 : 0; }
    const q = Math.atan2(tx - f.x, tz - f.z), n = Math.hypot(tx - f.x, tz - f.z); f.v += (v - f.v) * Math.min(1, dt * 5); if (n > 0.2) { f.yaw += Math.atan2(Math.sin(q - f.yaw), Math.cos(q - f.yaw)) * Math.min(1, dt * 6); f.x += Math.sin(f.yaw) * f.v * dt; f.z += Math.cos(f.yaw) * f.v * dt; }
    const k = g.time * (3 + f.v * 3.2); f.G.position.set(f.x, g.space.floor(f.x, f.z) + Math.abs(Math.sin(k)) * 0.03 * f.v, f.z); f.G.rotation.set(0, f.yaw, 0); f.legs.forEach((l, i) => { l.rotation.x = Math.PI + Math.sin(k + (i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.7, f.v * 0.35); }); f.tail.rotation.y = Math.sin(g.time * 3) * 0.3;
    if ((f.flee > 1 && (d > 30 || n < 1)) || f.t > 80 || d > 95) { f.on = false; f.G.visible = false; foxT = 100 + Math.random() * 120; }
  }

  // ── a falling star ──
  let star = null;
  /** Called by the task that waits for it, and now and then by the night itself. */
  g.wonder = (k) => { if (k !== 'star' || star) return; const y = cam.state.yaw + (Math.random() - 0.5) * 0.5, c = g.stage.camera.position, geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(6), 3)); const L = new Line(geo, new LineBasicMaterial({ color: '#fdf6dc', transparent: true, fog: false, depthWrite: false })); L.frustumCulled = false; scene.add(L); star = { L, geo, t: 0, a: [c.x + Math.sin(y - 0.35) * 260, c.y + 150, c.z + Math.cos(y - 0.35) * 260], b: [c.x + Math.sin(y + 0.35) * 260, c.y + 82, c.z + Math.cos(y + 0.35) * 260] }; sound.play('glow', { n: 5 }); };
  function fall(dt) { const s = star; s.t += dt / 1.25; const e = Math.min(1, s.t), h = Math.max(0, e - 0.24), p = s.geo.attributes.position; for (let i = 0; i < 3; i++) { p.array[i] = s.a[i] + (s.b[i] - s.a[i]) * h; p.array[i + 3] = s.a[i] + (s.b[i] - s.a[i]) * e; } p.needsUpdate = true; s.L.material.opacity = Math.sin(Math.min(1, s.t) * Math.PI); if (s.t >= 1) { s.L.removeFromParent(); s.geo.dispose(); s.L.material.dispose(); star = null; } }

  // ── standing about ──
  const about = new Map(); let starT = 60;
  function idle(dt) {
    for (const id of ['ryan', 'anji']) {
      const a = g.actors[id]; if (!a || a.remote || (g.duo?.on && id !== g.who)) continue; const q = about.get(id) ?? { t: 9, last: '' }; about.set(id, q);
      const still = !a.car && a.root.visible && a.h.state.pose === 'stand' && !a.h.state.gesture && Math.abs(a.real ?? a.v ?? 0) < 0.1 && !g.busy && !g.fight.on && !a.guard && !g.onCall && !g.photoing; if (!still) { q.t = 8 + Math.random() * 6; continue; }
      q.t -= dt; if (q.t > 0) continue; q.t = 9 + Math.random() * 11; q.last = idleOf({ cover: snow(), night: g.sky.night, who: id, last: q.last, r: Math.random() }); a.h.gesture(q.last);
    }
  }
  let was = '';
  offs.push(g.each((dt) => {
    if (star) fall(dt);
    if (!out()) { if (was) { was = ''; wipe(); if (crows) for (const c of crows) c.G.visible = false; flock = null; if (fox) { fox.on = false; fox.G.visible = false; } } return; }
    was = 'out'; if (g.paused) return; const calm = g.calm?.();
    steps(); birds(dt); vulpes(dt); idle(dt);
    if (!calm && g.sky.night > 0.75 && g.sky.state.w.cloud < 0.4) { starT -= dt; if (starT <= 0) { starT = 140 + Math.random() * 160; g.wonder('star'); } }
  }));
  g.wonders = { get prints() { return prints ? at : 0; }, get flying() { return Boolean(flock?.up); }, get crowsAt() { return flock?.p ?? null; }, get fox() { return Boolean(fox?.on); }, get star() { return Boolean(star); }, call(k) { if (k === 'fox') foxT = 0; } };
  const old = g.dispose; g.dispose = () => { offs.forEach((f) => f()); const junk = [prints, ...(crows ?? []).map((c) => c.G), fox?.G, star?.L].filter(Boolean); for (const x of junk) { x.removeFromParent(); x.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); } black.dispose(); old?.(); };
}
