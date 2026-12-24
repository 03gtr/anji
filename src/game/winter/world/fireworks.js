/** Fireworks: a few bursts that live in the shader. The computer only says where, when and what colour. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3 } from 'three';

const SHELLS = 10, SPARKS = { low: 60, balanced: 120, high: 200 };
export function createFireworks(scene, { tier = 'balanced', onBurst = () => {} } = {}) {
  const N = SPARKS[tier], n = SHELLS * N;
  const dir = new Float32Array(n * 3), id = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = i % N, y = 1 - (2 * (k + 0.5)) / N, a = k * 2.39996, q = Math.sqrt(1 - y * y); dir.set([Math.cos(a) * q, y, Math.sin(a) * q], i * 3); id[i] = Math.floor(i / N); r[i] = Math.random(); }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(dir, 3)); g.setAttribute('aShell', new BufferAttribute(id, 1)); g.setAttribute('aR', new BufferAttribute(r, 1));
  const at = Array.from({ length: SHELLS }, () => new Vector3()), age = new Float32Array(SHELLS).fill(99), rise = new Float32Array(SHELLS).fill(1), size = new Float32Array(SHELLS).fill(30), c1 = Array.from({ length: SHELLS }, () => new Color());
  const mat = new ShaderMaterial({
    uniforms: { uAt: { value: at }, uAge: { value: age }, uRise: { value: rise }, uSize: { value: size }, uC: { value: c1 }, uH: { value: 800 } },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `attribute float aShell, aR; uniform vec3 uAt[${SHELLS}]; uniform float uAge[${SHELLS}]; uniform float uRise[${SHELLS}]; uniform float uSize[${SHELLS}]; uniform vec3 uC[${SHELLS}]; uniform float uH; varying vec3 vC; varying float vA;
      void main(){ int s = int(aShell + .5); float t = uAge[s]; vec3 p = uAt[s]; float b = t - uRise[s]; vC = uC[s]; vA = 0.; float px = 0.;
        if (b < 0.) { float k = clamp(t / uRise[s] - aR * .1, 0., 1.); p.y -= 62. * (1. - k) * (1. - k * .25); p.x += sin(k * 9. + aR * 6.) * .2; vA = step(aR, .16) * .8; vC = vec3(1., .75, .45); px = .5; }
        else { float e = 1. - exp(-b * 2.1); p += position * uSize[s] * e * (.82 + .26 * aR); p.y -= b * b * 2.6; vA = smoothstep(3.1, .5, b) * (.55 + .45 * step(.5, fract(aR * 7. + b * (2. + aR * 5.)))); vC = mix(vec3(1.), vC, smoothstep(0., .35, b)); px = 1.05; }
        vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = t > 6. ? 0. : clamp(uH / -m.z * px * 1.9, 2., 22.); if (vA < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .05, d) * vA; if (a < .01) discard; gl_FragColor = vec4(vC * a * 2.6, 1.); }',
  });
  const m = new Points(g, mat);
  m.frustumCulled = false; m.renderOrder = 9;
  scene.add(m);
  const COLS = ['#ffcf5a', '#ff6a6a', '#7ab8ff', '#8ee6a0', '#e6a2ff', '#ffffff', '#4d7dff'];
  let next = 0;
  const burst = new Uint8Array(SHELLS).fill(1);
  return {
    launch(x, y, z, { colour = COLS[Math.floor(Math.random() * COLS.length)], s = 26 + Math.random() * 16 } = {}) { const i = next++ % SHELLS; at[i].set(x, y, z); age[i] = 0; rise[i] = 1 + Math.random() * 0.5; size[i] = s; c1[i].set(colour); burst[i] = 0; return i; },
    update(dt, h) { mat.uniforms.uH.value = h; for (let i = 0; i < SHELLS; i++) { age[i] += dt; if (!burst[i] && age[i] >= rise[i]) { burst[i] = 1; onBurst(at[i], `#${c1[i].getHexString()}`); } } },
    dispose() { m.removeFromParent(); g.dispose(); mat.dispose(); },
  };
}
