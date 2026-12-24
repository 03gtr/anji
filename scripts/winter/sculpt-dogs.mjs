/** Sculpts the husky both dogs share (their eyes, collars and manners differ in the game). Canon: two white Siberian huskies. */
import fs from 'node:fs';
import { sphere, ellipsoid, limb, rot, mirror, su, sub, noise, smooth, clamp, mix, part, pack } from './lib/sdf.mjs';
import { DOG_JOINTS as J, D } from '../../src/game/winter/actors/dog-rig.js';
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const m3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

const body = (p0) => {
  const p = mirror(p0);
  let d = ellipsoid(p, [0, 0.475, 0.13], [0.15, 0.162, 0.195]);
  d = su(d, ellipsoid(p, [0, 0.5, -0.07], [0.128, 0.13, 0.22]), 0.08);
  d = su(d, ellipsoid(p, [0, 0.495, -0.26], [0.135, 0.142, 0.14]), 0.07);
  // the ruff and the neck
  d = su(d, limb(p, [0, 0.535, 0.21], [0, 0.71, 0.31], 0.14, 0.1), 0.07);
  d = su(d, ellipsoid(p, [0, 0.52, 0.27], [0.105, 0.13, 0.092]), 0.05);
  // legs
  const f = [J.upFL, J.loFL, J.pawFL], b = [J.upBL, J.loBL, J.pawBL];
  d = su(d, su(limb(p, f[0], f[1], 0.072, 0.05), limb(p, f[1], f[2], 0.047, 0.038), 0.03), 0.05);
  d = su(d, limb(p, [f[2][0], 0.03, f[2][2] - 0.004], [f[2][0], 0.026, f[2][2] + 0.034], 0.041, 0.039, [1.1, 0.8, 1]), 0.022);
  d = su(d, su(limb(p, [0.076, 0.45, -0.245], b[1], 0.108, 0.06), limb(p, b[1], [b[2][0], 0.15, b[2][2] - 0.012], 0.054, 0.037), 0.03), 0.05);
  d = su(d, limb(p, [b[2][0], 0.15, b[2][2] - 0.012], b[2], 0.037, 0.036), 0.02);
  d = su(d, limb(p, [b[2][0], 0.03, b[2][2] - 0.002], [b[2][0], 0.026, b[2][2] + 0.036], 0.039, 0.038, [1.1, 0.8, 1]), 0.022);
  // toes
  for (const q of [f[2], b[2]]) d = sub(d, limb(p, [q[0] + 0.011, 0.04, q[2] + 0.07], [q[0] + 0.011, 0.03, q[2] + 0.045], 0.0028), 0.008), (d = sub(d, limb(p, [q[0] - 0.011, 0.04, q[2] + 0.07], [q[0] - 0.011, 0.03, q[2] + 0.045], 0.0028), 0.008));
  // the plume of a tail, curled over the back
  const t = [J.tail1, m3(J.tail1, J.tail2, 0.6), J.tail2, m3(J.tail2, J.tail3, 0.6), J.tail3, [0, 0.76, -0.235]];
  for (let i = 0; i < t.length - 1; i++) d = su(d, limb(p, t[i], t[i + 1], [0.044, 0.055, 0.066, 0.066, 0.052][i], [0.055, 0.066, 0.066, 0.052, 0.026][i]), i ? 0.03 : 0.04);
  // head
  const H = [0, 0.745, 0.345];
  let h = ellipsoid(p, H, [0.09, 0.084, 0.09]);
  h = su(h, ellipsoid(p, [0.06, 0.718, 0.345], [0.052, 0.06, 0.06]), 0.03);
  h = su(h, limb(p, [0, 0.722, 0.4], [0, 0.71, 0.472], 0.05, 0.033, [1, 0.88, 1]), 0.028);
  h = su(h, limb(p, [0, 0.684, 0.39], [0, 0.683, 0.452], 0.032, 0.023, [1.1, 0.7, 1]), 0.012);
  h = sub(h, ellipsoid(p, [0.041, 0.76, 0.434], [0.0165, 0.0135, 0.02]), 0.012);
  // the line of the mouth
  h = sub(h, limb(p, [0, 0.691, 0.5], [0.038, 0.7, 0.415], 0.0017), 0.004);
  // ears: upright, rounded triangles, cupped forward
  const e0 = rot(p, J.earL, 2, -0.16);
  let ear = limb(e0, [0.054, 0.8, 0.325], [0.056, 0.894, 0.322], 0.043, 0.008, [1, 1, 0.42]);
  ear = sub(ear, limb(e0, [0.054, 0.806, 0.348], [0.055, 0.877, 0.34], 0.029, 0.004, [1, 1, 0.6]), 0.006);
  h = su(h, ear, 0.012);
  d = su(d, h, 0.05);
  // fur: tufts that follow the body, longest on the ruff, the haunches and the tail
  const long = 0.4 + 0.9 * smooth(0.12, 0.02, Math.abs(p[1] - 0.55)) * smooth(0.12, 0.3, p[2]) * smooth(0.36, 0.3, p[2]) + 0.9 * smooth(0.62, 0.7, p[1]) * smooth(-0.15, -0.25, p[2]) + 0.4 * smooth(-0.2, -0.3, p[2]);
  const face = smooth(0.36, 0.43, p[2]);
  const legs = smooth(0.3, 0.15, p[1]);
  d += 0.0125 * long * (1 - 0.92 * face) * (1 - 0.7 * legs) * (noise(p0[0] * 42, p[1] * 26, p[2] * 24) * 0.7 + noise(p0[0] * 90, p[1] * 60, p[2] * 50) * 0.45);
  return d;
};
const eyeAt = [0.04, 0.757, 0.414];
const nose = (p0) => { const p = mirror(p0); let d = ellipsoid(p, [0, 0.722, 0.5], [0.018, 0.0145, 0.014]); d = sub(d, sphere(p, [0.0082, 0.72, 0.5125], 0.0036), 0.003); return d; };
const collar = (p) => { const a = [0, 0.585, 0.235], b = [0, 0.66, 0.29]; const l = Math.hypot(b[1] - a[1], b[2] - a[2]); const t = ((p[1] - 0.628) * (b[1] - a[1]) + (p[2] - 0.262) * (b[2] - a[2])) / l; return Math.max(Math.abs(limb(p, a, b, 0.139, 0.121)) - 0.0065, Math.abs(t) - 0.013); };
const tag = (p) => Math.max(Math.hypot(p[0], p[1] - 0.535) - 0.021, Math.abs(p[2] - 0.402) - 0.004);

const seg = (n, to, r, on = null) => [D[n], J[n], to, r, on];
const left = (p) => p[0] > -0.015, right = (p) => p[0] < 0.015;
const x = (a, b) => m3(a, b, 0.96);
const bones = {
  sharp: 5,
  list: [
    seg('hips', J.spine, 1.1), seg('spine', J.chest, 1.1), seg('chest', J.neck, 1.2), seg('neck', x(J.neck, J.head), 0.9), seg('head', [0, 0.72, 0.44], 1, (p) => p[1] > 0.6 && p[2] > 0.2), seg('jaw', [0, 0.68, 0.47], 0.42, (p) => p[1] < 0.697 && p[2] > 0.38 && p[1] > 0.6),
    seg('earL', [0.06, 0.88, 0.33], 0.55, (p) => p[0] > 0 && p[1] > 0.79), seg('earR', [-0.06, 0.88, 0.33], 0.55, (p) => p[0] < 0 && p[1] > 0.79),
    seg('tail1', x(J.tail1, J.tail2), 0.7, (p) => p[2] < -0.27 && p[1] > 0.5), seg('tail2', x(J.tail2, J.tail3), 0.8, (p) => p[1] > 0.6 && p[2] < -0.1), seg('tail3', [0, 0.76, -0.22], 0.8, (p) => p[1] > 0.66 && p[2] < -0.1),
    ...['L', 'R'].flatMap((s) => { const on = s === 'L' ? left : right; const k = s === 'L' ? 1 : -1; return [seg(`upF${s}`, J[`loF${s}`], 0.75, on), seg(`loF${s}`, J[`pawF${s}`], 0.5, on), seg(`pawF${s}`, [k * 0.085, 0.02, 0.24], 0.5, on), seg(`upB${s}`, J[`loB${s}`], 0.95, on), seg(`loB${s}`, J[`pawB${s}`], 0.5, on), seg(`pawB${s}`, [k * 0.088, 0.02, -0.235], 0.5, on)]; }),
  ],
};
const white = hex('#f4f2f3'), shade = hex('#d9d6e0'), pink = hex('#e9b3b8'), dark = hex('#2a211f');
const furC = (p, n) => {
  const q = mirror(p);
  const inEar = q[1] > 0.8 && n[2] > 0.35 && Math.abs(q[0] - 0.06) < 0.024;
  if (inEar) return m3(pink, white, 0.25);
  const eye = Math.hypot(q[0] - eyeAt[0], (q[1] - eyeAt[1]) * 1.2, q[2] - eyeAt[2]);
  if (eye < 0.0165) return m3(dark, white, smooth(0.0125, 0.0165, eye));
  if (q[2] > 0.41 && Math.abs(q[1] - mix(0.7, 0.691, smooth(0.415, 0.5, q[2]))) < 0.0028 && q[0] < 0.04) return dark;
  const back = smooth(0.56, 0.66, p[1]) * smooth(0.2, 0.0, p[2]) * 0.35 + clamp(0.35 * noise(p[0] * 12, p[1] * 12, p[2] * 12)) + smooth(0.4, 0.3, p[1]) * 0.12;
  return m3(white, shade, clamp(back));
};
const parts = [
  part('fur', body, { min: [-0.24, -0.01, -0.52], max: [0.24, 0.94, 0.55], cell: 0.0082, tris: 11000, material: 'fur', bones, aoDist: 0.06, colour: furC }),
  part('nose', nose, { min: [-0.03, 0.69, 0.48], max: [0.03, 0.745, 0.54], cell: 0.0026, tris: 300, material: 'nose', bones: { sharp: 5, list: [bones.list[4].slice(0, 4)] }, aoDist: 0.004, colour: () => hex('#1b1513') }),
  part('collar', collar, { min: [-0.17, 0.47, 0.08], max: [0.17, 0.8, 0.44], cell: 0.0058, tris: 1300, material: 'collar', bones: { sharp: 5, list: [bones.list[3]] }, aoDist: 0.01, colour: () => [1, 1, 1] }),
  part('tag', tag, { min: [-0.03, 0.5, 0.385], max: [0.03, 0.57, 0.42], cell: 0.0032, tris: 200, material: 'tag', bones: { sharp: 5, list: [bones.list[3]] }, aoDist: 0.004, colour: () => [1, 1, 1] }),
];
const f = 'src/game/winter/assets/dog.js';
fs.writeFileSync(f, `// Generated by scripts/winter/sculpt-dogs.mjs (original sculpt). Do not edit.\nexport const EYE = ${JSON.stringify(eyeAt)};\nexport default ${JSON.stringify(pack(parts))};\n`);
console.log(parts.map((p) => `${p.name} ${p.idx.length / 3}`).join(', '), `${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
