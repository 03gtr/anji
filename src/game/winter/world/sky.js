/**
 * Time and weather: a sky that goes from dawn to night, the sun and moon that light the village, haze, clouds, stars,
 * snow and rain. Everything eases from one state to the next; nothing snaps.
 */
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DirectionalLight, DynamicDrawUsage, Fog, HemisphereLight, Mesh, PMREMGenerator, Points, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { world } from '../engine/materials.js';
import { height } from './terrain.js';

// hour: zenith, horizon, sun colour, sun strength, sky light, ground light, sky-light strength, night 0…1
const KEYS = [
  [0, '#070b1c', '#141c36', '#a9bdec', 0.5, '#46578a', '#2a2c3a', 0.86, 1],
  [5.2, '#0c1430', '#2a3154', '#9db4e8', 0.42, '#4d5e8c', '#2b2c38', 0.84, 1],
  [6.4, '#3b5486', '#e6a27a', '#ffb27a', 0.9, '#8298c4', '#4a3f38', 0.85, 0.45],
  [8, '#5b8fd0', '#dcd8cf', '#ffe0b8', 2.3, '#b4cbee', '#6d6050', 1.05, 0],
  [12.5, '#4f8cd6', '#cddbe6', '#fff2dc', 3.0, '#bdd4f4', '#7b6c58', 1.15, 0],
  [15.6, '#5a8cc8', '#e6d6bd', '#ffdba8', 2.6, '#b3c6e6', '#74634e', 1.05, 0],
  [17.1, '#4c6da6', '#f2a868', '#ffa45e', 1.75, '#93a2ca', '#5e4a3c', 0.9, 0.3],
  [18.1, '#26335f', '#c2705c', '#ff8a5c', 0.55, '#6474a4', '#3c3237', 0.8, 0.8],
  [19.2, '#0d1430', '#2c2f50', '#9db4e8', 0.46, '#4a5a8a', '#2b2b38', 0.86, 1],
  [24, '#070b1c', '#141c36', '#a9bdec', 0.5, '#46578a', '#2a2c3a', 0.86, 1],
].map(([h, ...v]) => ({ h, v: v.map((x) => (typeof x === 'string' ? new Color(x) : x)) }));

const A = new Color(), CLOUD = new Color();
function at(hour, out) {
  let i = 1;
  while (KEYS[i].h < hour) i++;
  const a = KEYS[i - 1], b = KEYS[i], t = (hour - a.h) / (b.h - a.h || 1);
  a.v.forEach((v, k) => { if (typeof v === 'number') out[k] = v + (b.v[k] - v) * t; else out[k].copy(v).lerp(b.v[k], t); });
  return out;
}
export const WEATHERS = {
  clear: { cloud: 0.12, snow: 0, rain: 0, haze: 0, cover: 0, wet: 0 },
  cloudy: { cloud: 0.72, snow: 0, rain: 0, haze: 0.25, cover: 0, wet: 0 },
  rain: { cloud: 1, snow: 0, rain: 1, haze: 0.5, cover: 0, wet: 1 },
  snow: { cloud: 0.85, snow: 0.45, rain: 0, haze: 0.42, cover: 0.62, wet: 0.35 },
  heavy: { cloud: 1, snow: 1, rain: 0, haze: 0.8, cover: 1, wet: 0.2 },
  after: { cloud: 0.2, snow: 0, rain: 0, haze: 0.08, cover: 0.85, wet: 0.35 }, // the morning after: white and still
};

export function createSky(scene, renderer, { tier = 'balanced', shadows = true, far = 520 } = {}) {
  const cur = [new Color(), new Color(), new Color(), 0, new Color(), new Color(), 0, 0];
  const u = { zen: { value: new Color() }, hor: { value: new Color() }, sunC: { value: new Color() }, sunD: { value: new Vector3(0, 1, 0) }, moonD: { value: new Vector3(0, 1, 0) }, uCloud: { value: 0 }, uNight: world.uNight, uTime: world.uTime };
  const dome = new Mesh(
    new SphereGeometry(1, 32, 20),
    new ShaderMaterial({
      side: BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: u,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: /* glsl */ `uniform vec3 zen, hor, sunC, sunD, moonD; uniform float uCloud, uNight, uTime; varying vec3 vD;
        float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
        void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.); vec3 c = mix(hor, zen, pow(y, .52));
          float s = max(dot(d, sunD), 0.); float up = smoothstep(-.12, .05, sunD.y);
          c += sunC * (pow(s, 6.) * .12 + pow(s, 60.) * .22) * up * (1. - uCloud * .8); c = mix(c, sunC * 1.5, smoothstep(.99955, .9997, s) * up * (1. - uCloud));
          float m = max(dot(d, moonD), 0.); c += vec3(.75, .82, 1.) * (smoothstep(.99965, .9998, m) * 1.1 + pow(m, 300.) * .12) * uNight * (1. - uCloud * .9);
          vec2 sp = d.xz / (d.y + .35) * 90.; vec2 id = floor(sp); float r = h(id); float tw = .6 + .4 * sin(uTime * 2. + r * 40.);
          c += vec3(.9, .94, 1.) * smoothstep(.16, .0, length(fract(sp) - .5 - .3 * (vec2(h(id + 3.), h(id + 9.)) - .5))) * step(.955, r) * tw * uNight * (1. - uCloud) * smoothstep(.02, .3, d.y);
          vec2 q = d.xz / (d.y + .16) * 1.15 + uTime * .0035; float cl = fbm(q); cl = smoothstep(.78 - uCloud * .62, 1.02 - uCloud * .38, cl + .18) * smoothstep(.0, .22, d.y);
          vec3 cc = mix(mix(hor, vec3(1.), .35) * mix(1., .16, uNight), hor * .8, .4 + .35 * fbm(q * 2.3 + 4.)); c = mix(c, cc, cl * mix(.62, .95, uCloud));
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  scene.add(dome);
  const fog = (scene.fog = new Fog('#fff', far * 0.35, far));
  const hemi = new HemisphereLight('#fff', '#444', 1);
  const sun = new DirectionalLight('#fff', 1);
  scene.add(hemi, sun, sun.target);
  const span = { low: 0, balanced: 26, high: 38 }[tier];
  if (shadows && span) {
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(tier === 'high' ? 2048 : 1024);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 190 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.045;
    sun.shadow.radius = 2.4;
  }

  // ── what falls ──
  const N = { low: 900, balanced: 2200, high: 4200 }[tier];
  const g = new BufferGeometry();
  const P = new Float32Array(N * 3), S = new Float32Array(N);
  for (let i = 0; i < N; i++) (P[i * 3] = Math.random()), (P[i * 3 + 1] = Math.random()), (P[i * 3 + 2] = Math.random()), (S[i] = Math.random());
  g.setAttribute('position', new BufferAttribute(P, 3).setUsage(DynamicDrawUsage));
  g.setAttribute('aS', new BufferAttribute(S, 1));
  const fu = { uTime: world.uTime, uNight: world.uNight, uC: { value: new Vector3() }, uSnowA: { value: 0 }, uRainA: { value: 0 }, uH: { value: 800 }, uWind: { value: 0 } };
  const flakes = new Points(g, new ShaderMaterial({
    uniforms: fu, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `attribute float aS; uniform float uTime, uSnowA, uRainA, uH, uWind; uniform vec3 uC; varying float vA; varying float vR;
      void main(){ vec3 b = vec3(34., 20., 34.); float rain = step(.5, uRainA); float sp = mix(1.1 + aS * .9, 15. + aS * 4., rain); vec3 p = position * b;
        p.y -= uTime * sp; p.x += mix(sin(uTime * (.5 + aS) + aS * 40.) * .7 + uTime * uWind * 1.6, uTime * uWind, rain); p.z += mix(cos(uTime * (.4 + aS) + aS * 20.) * .6, 0., rain);
        p = mod(p - uC, b) - b * .5 + uC; vec4 m = viewMatrix * vec4(p, 1.); float d = -m.z; gl_Position = projectionMatrix * m;
        gl_PointSize = clamp(uH / d * mix(.022 + .03 * aS, .16, rain), 1., mix(14., 40., rain)); vR = rain; vA = step(aS, max(uSnowA, uRainA)) * smoothstep(17., 9., d) * smoothstep(.3, 1.2, d); }`,
    fragmentShader: 'uniform float uNight; varying float vA, vR; void main(){ vec2 q = gl_PointCoord - .5; float a = vR > .5 ? smoothstep(.035, .0, abs(q.x)) * smoothstep(.5, .1, abs(q.y)) * .34 : smoothstep(.5, .12, length(q)) * .85; a *= vA; if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.95, .97, 1.), vec3(.5, .56, .72), uNight * .75), a); }',
  }));
  flakes.frustumCulled = false; flakes.renderOrder = 8; flakes.visible = false;
  scene.add(flakes);

  // ── reflections: a small picture of this sky, refreshed as it changes ──
  const pm = new PMREMGenerator(renderer);
  const envScene = new Scene();
  const envDome = new Mesh(dome.geometry, dome.material);
  envScene.add(envDome);
  let env = null, envHour = -99, envCloud = -1;

  const s = { hour: 16.2, rate: 0, w: { ...WEATHERS.clear }, to: WEATHERS.clear, name: 'clear', ease: 0.35 };
  const dir = new Vector3();
  let api = null, flash = 0;
  const flashC = new Color();
  function apply(dt) {
    at(((s.hour % 24) + 24) % 24, cur);
    const [zen, hor, sc, si, sk, gr, hi, night] = cur;
    const cl = s.w.cloud;
    CLOUD.set('#aeb6c2').multiplyScalar(1 - night * 0.84);
    A.copy(hor).lerp(CLOUD, cl * 0.62);
    u.zen.value.copy(zen).lerp(CLOUD, cl * 0.7);
    u.hor.value.copy(A);
    u.uCloud.value = cl;
    u.sunC.value.copy(sc);
    const a = ((s.hour - 6) / 12) * Math.PI;
    u.sunD.value.set(Math.cos(a), Math.sin(a) * 0.72, 0.52).normalize();
    u.moonD.value.set(-0.55, 0.5, 0.42).normalize();
    fog.color.copy(A).lerp(zen, 0.12);
    fog.near = far * (0.36 - 0.3 * s.w.haze); fog.far = far * (1 - 0.42 * s.w.haze);
    const day = u.sunD.value.y > 0.03 && night < 0.9;
    dir.copy(day ? u.sunD.value : u.moonD.value);
    if (dir.y < 0.13) (dir.y = 0.13), dir.normalize();
    sun.color.copy(sc);
    sun.intensity = si * (1 - cl * 0.78) * (day ? 1 : 1.25);
    hemi.color.copy(sk).lerp(CLOUD, cl * 0.4); hemi.groundColor.copy(gr);
    // snow on the ground sends the light back up
    if (s.w.cover > 0) hemi.groundColor.lerp(A, 0.45 * s.w.cover);
    hemi.intensity = hi * (1.35 + 0.5 * cl) * (1 + 0.15 * s.w.cover);
    if (flash > 0) { flash = Math.max(0, flash - dt * 1.7); hemi.color.lerp(flashC, Math.min(0.8, flash)); hemi.intensity += flash * 1.5; }
    if (api?.indoor) { sun.intensity = 0; hemi.color.set('#ffe2bd'); hemi.groundColor.set('#8a6a4c'); hemi.intensity = 1.25; fog.near = 60; fog.far = 120; }
    world.uNight.value = api?.indoor ? 0 : night; world.uSnow.value = api?.indoor ? 0 : s.w.cover; world.uWet.value = api?.indoor ? 0 : s.w.wet;
    const D = api?.dream;
    if (D) {
      u.zen.value.set(D.zen); u.hor.value.set(D.hor); u.uCloud.value = D.cloud ?? 0.2; u.sunD.value.set(0, -1, 0);
      fog.color.set(D.hor); fog.near = D.near ?? 9; fog.far = D.far ?? 46;
      hemi.color.set(D.light); hemi.groundColor.set(D.ground); hemi.intensity = D.power ?? 1.2;
      sun.color.set(D.light); sun.intensity = D.sun ?? 0; sun.target.position.y = 0;
      world.uNight.value = D.night ?? 1;
    }
    void dt;
  }
  api = {
    /** While she dreams: { zen, hor, light, ground, near, far, power, sun, night, cloud, snow }. */
    dream: null,
    indoor: false, state: s, sun, hemi, dome, fog,
    get night() { return cur[7]; },
    setHour(h) { s.hour = h; },
    /** Light from something bursting overhead. */
    flash(c, v) { flashC.set(c); flash = Math.max(flash, v); },
    /** Hours of the day that pass per second (0: the light stands still). */
    setRate(r) { s.rate = r; },
    setWeather(name, { now = false } = {}) { s.name = name; s.to = WEATHERS[name] ?? WEATHERS.clear; if (now) s.w = { ...s.to }; },
    update(dt, focus, camera, heightPx = 800) {
      s.hour = (s.hour + s.rate * dt + 24) % 24;
      for (const k of Object.keys(s.w)) s.w[k] += (s.to[k] - s.w[k]) * (1 - Math.exp(-dt * (k === 'cover' ? 0.22 : s.ease)));
      apply(dt);
      // the shadow map follows in whole texels, so edges do not shimmer
      const size = span ? (span * 2) / sun.shadow.mapSize.x : 1;
      const fx = Math.round(focus.x / size) * size, fz = Math.round(focus.z / size) * size;
      sun.target.position.set(fx, focus.y, fz);
      sun.position.copy(sun.target.position).addScaledVector(dir, 95);
      sun.target.updateMatrixWorld();
      flakes.visible = api.dream ? Boolean(api.dream.snow) : !api.indoor && (s.w.snow > 0.02 || s.w.rain > 0.02);
      if (camera && flakes.visible) { fu.uC.value.copy(camera.position); fu.uSnowA.value = s.w.rain > 0.5 ? 0 : s.w.snow; fu.uRainA.value = s.w.rain > 0.5 ? s.w.rain : 0; fu.uH.value = heightPx; fu.uWind.value = 0.4 + s.w.snow * 1.3; if (api.dream) (fu.uSnowA.value = api.dream.snow), (fu.uRainA.value = 0), (fu.uWind.value = 0.05); }
      if (tier !== 'low' && (Math.abs(envHour - s.hour) > 0.45 || Math.abs(envCloud - s.w.cloud) > 0.18)) {
        envHour = s.hour; envCloud = s.w.cloud;
        const old = env;
        env = pm.fromScene(envScene, 0.02, 0.1, 10);
        scene.environment = env.texture;
        old?.dispose();
      }
      scene.environmentIntensity = (api.indoor ? 0.3 : 0.42) * (1 - cur[7] * 0.35);
    },
    dispose() { env?.dispose(); pm.dispose(); g.dispose(); flakes.material.dispose(); dome.geometry.dispose(); dome.material.dispose(); sun.shadow.map?.dispose(); scene.environment = null; [dome, hemi, sun, sun.target, flakes].forEach((o) => o.removeFromParent()); },
  };
  apply(0);
  return api;
}

/** The far land: one coarse sheet under the detailed squares, so the mountain is always on the horizon. */
export function createHorizon(scene, material, { x0, x1, z0, z1 }) {
  const NX = 46, NZ = 84, g = new BufferGeometry();
  const pos = [], nor = [], uv = [], col = [], kind = [], idx = [];
  const pad = 1700;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = x0 - pad + ((x1 - x0 + pad * 2) * i) / NX, z = z0 - pad + ((z1 - z0 + pad * 2) * j) / NZ, e = 60;
    const y = height(x, z);
    pos.push(x, y - 9, z);
    const nx = height(x - e, z) - height(x + e, z), nz = height(x, z - e) - height(x, z + e), l = Math.hypot(nx, 2 * e, nz);
    nor.push(nx / l, (2 * e) / l, nz / l); uv.push(x, z); col.push(1, 1, 1); kind.push(14, 0);
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i; idx.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2); }
  for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['aKind', kind, 2]]) g.setAttribute(n, new BufferAttribute(new Float32Array(a), s));
  g.setIndex(idx);
  const m = new Mesh(g, material);
  m.frustumCulled = false;
  m.renderOrder = 1;
  scene.add(m);
  return m;
}
void AdditiveBlending;
