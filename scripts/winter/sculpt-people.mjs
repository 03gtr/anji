/** Sculpts Ryan, Anji and the old lantern-keeper (original models). */
import fs from 'node:fs';
import { sphere, ellipsoid, limb, box, rot, mirror, su, sub, inter, noise, smooth, clamp, mix, part, pack } from './lib/sdf.mjs';
import { BODY, joints, B } from '../../src/game/winter/actors/rig.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const only = process.argv[2];

/** The face, in head space (origin between the eyes; metres). `f` holds what makes it theirs. */
function headSdf(f) {
  return (p0) => {
    const p = mirror(p0);
    const [x, y, z] = p;
    let d = ellipsoid(p, [0, 0.03, -0.018], [f.skullW, 0.09, 0.099]);
    d = su(d, ellipsoid(p, [0, -0.012, 0.016], [f.faceW, 0.082, 0.071]), 0.03);
    // jaw and chin
    d = su(d, limb(p, [f.jawW, -0.05, -0.004], [f.jawW * 0.52, -0.098 - f.chinDrop, 0.05], 0.018, 0.015), 0.03);
    d = su(d, ellipsoid(p, [0, -0.1 - f.chinDrop, 0.064], [f.chinW, 0.016, 0.017]), 0.026);
    d = su(d, ellipsoid(p, [0, -0.07, 0.05], [0.04, 0.03, 0.035]), 0.02);
    // cheeks
    d = su(d, ellipsoid(p, [0.044, -0.02, 0.05], [0.021, 0.015 + f.cheek, 0.022]), 0.022);
    d = su(d, ellipsoid(p, [0.036, -0.044, 0.056], [0.018, 0.02, 0.018 + f.cheek]), 0.024);
    // brow
    d = su(d, limb(p, [0.012, 0.018, 0.0775], [0.048, 0.02, 0.058], f.brow, f.brow * 0.8), 0.02);
    // sockets, then lids over the eyeball
    d = sub(d, ellipsoid(p, [0.0315, 0.0, 0.094], [0.021, 0.0125, 0.0155]), 0.014);
    const e = [f.eyeX, 0, f.eyeZ];
    d = su(d, ellipsoid(p, e, [0.0158, 0.0136, 0.0139]), 0.006);
    // the opening: an almond, a touch higher at the outer corner
    const ex = (x - f.eyeX) / f.eyeW, tilt = ex * f.eyeTilt;
    const open = 1 - ex * ex;
    const up = f.eyeUp * Math.max(0, open) ** 0.62 + tilt, lo = -f.eyeLo * Math.max(0, open) ** 0.75 + tilt;
    const al = Math.max(y - up, lo - y, (Math.abs(ex) - 1) * f.eyeW, 0.06 - z);
    d = sub(d, al, 0.0016);
    // upper-lid fold
    d = sub(d, limb(p, [f.eyeX - 0.012, 0.0098, f.eyeZ + 0.0115], [f.eyeX + 0.013, 0.0098, f.eyeZ + 0.009], 0.0011), 0.0035);
    // nose
    let n = limb(p, [0, 0.014, 0.0775], [0, -0.03, 0.0975 + f.noseLen], f.noseB, f.noseB * 1.18);
    n = su(n, ellipsoid(p, [0, -0.0345, 0.0985 + f.noseLen], [f.noseT, 0.0088, 0.0098]), 0.01);
    n = su(n, ellipsoid(p, [f.ala, -0.0385, 0.0885], [0.0072, 0.0066, 0.0098]), 0.007);
    d = su(d, n, 0.014);
    d = sub(d, ellipsoid(p, [0.0062, -0.0455, 0.0945], [0.0036, 0.0036, 0.0058]), 0.003);
    // philtrum and mouth
    d = su(d, ellipsoid(p, [0, -0.0665, 0.071], [0.027, 0.016, 0.0185]), 0.014);
    const mz = 0.0865 - x * x * 14;
    const U = f.lipU, Lw = f.lipL, mw = f.mouthW;
    const t = clamp(x / mw);
    const upper = ellipsoid(p, [0.0075, f.mouthY + 0.0035 + U * 0.35, 0.0842 - 0.0005], [mw * 0.78, U, 0.0062]);
    const lower = ellipsoid(p, [0, f.mouthY - 0.0045 - Lw * 0.4, 0.0826], [mw * 0.74, Lw, 0.0072]);
    d = su(d, upper, 0.0045);
    d = su(d, lower, 0.0045);
    d = sub(d, limb([x, y - f.mouthY, z], [0, 0, 0.0912], [mw, 0.0004, 0.0912 - mw * mw * 17], 0.0009, 0.0006), 0.0022);
    // ears
    const q = rot(p, [0.074, -0.006, -0.012], 1, 0.42);
    let ear = ellipsoid(q, [0.0765, -0.004, -0.014], [0.0055, 0.031, 0.0175]);
    ear = sub(ear, ellipsoid(q, [0.0815, -0.004, -0.0115], [0.0045, 0.021, 0.0105]), 0.004);
    ear = su(ear, ellipsoid(q, [0.077, -0.028, -0.007], [0.0048, 0.0085, 0.0075]), 0.006);
    d = su(d, ear, 0.006);
    // neck
    let nk = limb(p, [0, -0.045, -0.03], [0, -0.215, -0.042], f.neck, f.neck * 1.06, [1, 1, 1.04]);
    nk = su(nk, limb(p, [0.045, -0.06, -0.03], [0.014, -0.2, 0.004], 0.011, 0.012), 0.02);
    if (f.adam) nk = su(nk, ellipsoid(p, [0, -0.142, 0.012], [0.009, 0.012, 0.012]), 0.016);
    return su(d, nk, 0.026);
  };
}
export const FACE = {
  ryan: { skullW: 0.0785, faceW: 0.069, jawW: 0.056, chinDrop: 0.004, chinW: 0.022, cheek: -0.001, brow: 0.0098, eyeX: 0.0325, eyeZ: 0.0735, eyeW: 0.0143, eyeTilt: 0.0004, eyeUp: 0.0042, eyeLo: 0.0039, noseB: 0.0083, noseT: 0.0118, noseLen: 0.0035, ala: 0.0128, lipU: 0.0042, lipL: 0.0055, mouthW: 0.026, mouthY: -0.0695, mouthDown: 0, neck: 0.058, adam: true },
  // an invented face: nobody's portrait
  jojo: { skullW: 0.0765, faceW: 0.0655, jawW: 0.05, chinDrop: 0.001, chinW: 0.017, cheek: 0.001, brow: 0.0108, eyeX: 0.0322, eyeZ: 0.0728, eyeW: 0.0138, eyeTilt: -0.0012, eyeUp: 0.0036, eyeLo: 0.0036, noseB: 0.0088, noseT: 0.0135, noseLen: 0.0055, ala: 0.0138, lipU: 0.003, lipL: 0.0045, mouthW: 0.025, mouthY: -0.0695, mouthDown: 0, neck: 0.053, adam: true },
  anji: { skullW: 0.0735, faceW: 0.0635, jawW: 0.043, chinDrop: -0.0115, chinW: 0.0125, cheek: 0.0026, brow: 0.0052, eyeX: 0.0308, eyeZ: 0.0722, eyeW: 0.0156, eyeTilt: 0.0013, eyeUp: 0.0054, eyeLo: 0.0043, noseB: 0.0052, noseT: 0.0082, noseLen: -0.0008, ala: 0.0088, lipU: 0.0052, lipL: 0.0066, mouthW: 0.0225, mouthY: -0.0635, mouthDown: 0, neck: 0.0435, adam: false },
};

const CLOTHES = {
  ryan: { denim: '#23262e', leather: '#2a211b', knit: '#3a3d46', coat: '#17181c', lining: '#24252b', skin: '#d9a988' },
  anji: { denim: '#39465e', leather: '#5b3a28', knit: '#efe9df', coat: '#1b1b20', lining: '#b9bcc4', skin: '#f0cdb8' },
  jojo: { denim: '#4a4239', leather: '#33251a', knit: '#a39a86', coat: '#55503a', lining: '#3f3b2c', skin: '#c99a78' },
};
function person(id) {
  const b = BODY[id], J = joints(b), f = FACE[id];
  const man = id !== 'anji', old = id === 'jojo', C = CLOTHES[id];
  const s = b.height / 1.86;
  const E = [0, b.eye, b.headZ]; // head space origin
  const head0 = headSdf(f);
  const head = (p) => head0([p[0] - E[0], p[1] - E[1], p[2] - E[2]]);
  const parts = [];
  // ── bones for the weights ──
  const mid = (a, c, t = 0.5) => lerp3(J[a], J[c], t);
  const seg = {
    hips: [B.hips, [0, b.hips - 0.05, 0], mid('hips', 'spine'), 1.35], spine: [B.spine, J.spine, mid('spine', 'chest', 0.6), 1.35], chest: [B.chest, J.chest, [0, b.shY - 0.03, 0], 1.6],
    neck: [B.neck, J.neck, J.head, 0.6], head: [B.head, J.head, [0, b.eye + 0.08, 0], 1],
  };
  const side = (S) => {
    const k = S === 'L' ? 1 : -1;
    const on = (p) => p[0] * k > -0.03;
    return {
      clav: [B[`clav${S}`], mid(`clav${S}`, `arm${S}`, 0.35), mid(`clav${S}`, `arm${S}`, 0.8), 0.8, on], arm: [B[`arm${S}`], J[`arm${S}`], J[`fore${S}`], 0.8, on], fore: [B[`fore${S}`], J[`fore${S}`], J[`hand${S}`], 0.7, on],
      hand: [B[`hand${S}`], J[`hand${S}`], J[`fing${S}`], 0.6, on], fing: [B[`fing${S}`], J[`fing${S}`], add(J[`fing${S}`], [k * 0.025, -0.075, 0.01]), 0.6, on],
      thigh: [B[`thigh${S}`], J[`thigh${S}`], J[`shin${S}`], 1, on], shin: [B[`shin${S}`], J[`shin${S}`], J[`foot${S}`], 0.8, on], foot: [B[`foot${S}`], J[`foot${S}`], add(J[`foot${S}`], [0, -0.06, 0.13 * s]), 0.8, on],
    };
  };
  const L = side('L'), R = side('R');
  const W = { torso: [seg.hips, seg.spine, seg.chest, seg.neck, L.clav, R.clav, L.arm, R.arm, L.fore, R.fore], legs: [seg.hips, seg.spine, L.thigh, R.thigh, L.shin, R.shin], foot: [L.shin, R.shin, L.foot, R.foot], hand: [L.hand, L.fing, R.hand, R.fing, L.fore, R.fore], head: [seg.head, seg.neck, seg.chest] };

  // ── body under the clothes ──
  const torso = (p0) => {
    const p = mirror(p0);
    const w = man ? 1 : 0.86;
    let d = ellipsoid(p, [0, b.chest + 0.09 * s, -0.004], [0.172 * w * s, 0.17 * s, 0.118 * s]);
    d = su(d, ellipsoid(p, [0.075 * s, b.chest + 0.085 * s, 0.045 * s], man ? [0.085, 0.07, 0.066] : [0.062, 0.056, 0.074]), 0.05);
    d = su(d, limb(p, [0, b.hips + 0.02, 0], [0, b.chest + 0.02, 0], (man ? 0.137 : 0.112) * s, (man ? 0.15 : 0.112) * s, [1.05, 1, 0.8]), 0.07);
    d = su(d, ellipsoid(p, [0, b.hips - 0.03, -0.008], [(man ? 0.165 : 0.172) * s, 0.12 * s, 0.118 * s]), 0.07);
    // shoulders and the slope up to the neck
    d = su(d, limb(p, [0.02, b.neck + 0.005, -0.022], [b.shX - 0.016, b.shY - 0.006, -0.012], 0.046 * s, (man ? 0.054 : 0.043) * s), 0.04);
    return d;
  };
  const arm = (p0, rU, rE, rW) => {
    const p = mirror(p0);
    return su(limb(p, J.armL, J.foreL, rU, rE), limb(p, J.foreL, J.handL, rE, rW), 0.02);
  };
  const leg = (p0, rT, rK, rA) => {
    const p = mirror(p0);
    let d = limb(p, [J.thighL[0], J.thighL[1], 0], J.shinL, rT, rK);
    d = su(d, limb(p, J.shinL, J.footL, rK, rA), 0.03);
    d = su(d, ellipsoid(p, [J.shinL[0], b.knee - 0.12 * s, -0.022], [0.05 * s, 0.11 * s, 0.05 * s]), 0.03);
    return d;
  };
  // folds: broken bands across a limb, strongest near a joint
  const folds = (p, amp, f1 = 46) => amp * (Math.sin(p[1] * f1 + noise(p[0] * 9, p[1] * 7, p[2] * 9) * 5) * (0.5 + 0.5 * noise(p[0] * 13 + 5, p[1] * 9, p[2] * 13)));
  const near = (p, y, w) => Math.exp(-(((p[1] - y) / w) ** 2));
  const bone = (list, sharp = 5) => ({ list, sharp });

  // ── trousers ──
  const denim = hex(C.denim);
  const trousers = (p) => {
    let d = leg(p, (man ? 0.092 : 0.086) * s, (man ? 0.064 : 0.056) * s, (man ? 0.054 : 0.047) * s);
    d = su(d, inter(torso(p) - 0.006, p[1] - (b.hips + 0.07)), 0.05);
    d += folds(p, 0.0042, 60) * (near(p, b.knee, 0.09) + near(p, b.ankle + 0.06, 0.07) * 1.3 + near(p, b.hips - 0.09, 0.05) * 0.8);
    return Math.max(d, b.ankle - 0.012 - p[1]);
  };
  parts.push(part('trousers', trousers, { min: [-0.28, 0.04, -0.2], max: [0.28, b.hips + 0.12, 0.2], cell: 0.0105, tris: 3000, material: 'denim', bones: bone(W.legs, 6), colour: (p) => { const seam = Math.abs(p[2]) < 0.004 && Math.abs(p[0]) > b.hipX + 0.03 ? 0.72 : 1; const wear = 1 + 0.16 * near(p, b.knee + 0.05, 0.12) * smooth(0, 0.05, p[2]); return denim.map((c) => c * seam * wear); } }));

  // ── boots ──
  const boot = (p0) => {
    const p = mirror(p0);
    const a = J.footL, k = s;
    let d = limb(p, [a[0], 0.17 * k, a[2] - 0.002], [a[0], 0.07, a[2]], 0.058 * k, 0.052 * k);
    d = su(d, limb(p, [a[0], 0.052, a[2] - 0.012], [a[0] + 0.012, 0.04, a[2] + 0.165 * k], 0.046 * k, 0.037 * k, [1, 0.95, 1]), 0.035);
    d = su(d, ellipsoid(p, [a[0] + 0.011, 0.045, a[2] + 0.155 * k], [0.046 * k, 0.034, 0.052 * k]), 0.02);
    d += 0.0016 * Math.sin(p[1] * 150) * smooth(0.09, 0.12, p[1]);
    d = Math.max(d, -(p[1] - 0.012));
    const sole = Math.max(limb([p[0], 0, p[2]], [a[0], 0, a[2] - 0.022], [a[0] + 0.012, 0, a[2] + 0.168 * k], 0.044 * k, 0.047 * k), Math.abs(p[1] - 0.013) - 0.013);
    return Math.max(Math.min(d, sole), p[1] - 0.19 * k);
  };
  const leather = hex(C.leather);
  parts.push(part('boots', boot, { min: [-0.2, -0.01, -0.12], max: [0.2, 0.2, 0.24], cell: 0.0075, tris: 2000, material: 'leather', bones: bone(W.foot, 7), colour: (p) => (p[1] < 0.024 ? hex('#15120f') : leather) }));

  // ── knit under the coat ──
  const knitC = hex(C.knit);
  const knit = (p) => {
    let d = torso(p) - 0.008;
    const q = mirror(p);
    // a soft collar round the neck (his: a turtleneck; hers: a round neck, and the fine chain above it)
    if (man) d = su(d, limb(q, [0, b.neck - 0.02, -0.024], [0, b.neck + 0.05, -0.022], 0.0685, 0.0665), 0.014) + 0.0012 * Math.sin(Math.atan2(p[0], p[2] + 0.02) * 60) * smooth(b.neck, b.neck + 0.02, p[1]);
    d = Math.max(d, b.hips - 0.045 - p[1]);
    if (!man) d = sub(d, limb(p, [0, b.neck + 0.075, 0.02], [0, b.neck + 0.005, 0.03], 0.075, 0.062), 0.008);
    return d + folds(p, 0.0025, 40) * near(p, b.spine, 0.09);
  };
  parts.push(part('knit', knit, { min: [-0.3, b.hips - 0.07, -0.2], max: [0.3, b.neck + 0.08, 0.2], cell: 0.0095, tris: 1900, material: 'knit', bones: bone(W.torso), colour: () => knitC }));

  // ── coat ──
  const coatC = hex(C.coat);
  const hem = man ? b.hips - 0.17 : b.hips - 0.09;
  const lining = hex(C.lining);
  const openW = (y) => (man ? mix(0.03, 0.07, smooth(b.hips - 0.1, b.chest + 0.12, y)) + 0.022 * smooth(b.chest + 0.1, b.neck, y) : mix(0.026, 0.05, smooth(b.hips, b.chest + 0.1, y)) + 0.03 * smooth(b.chest + 0.08, b.neck, y));
  const coatBody = (p) => {
    const q = mirror(p);
    let d = torso(p) - (man ? 0.021 : 0.026);
    // the skirt of the coat falls straight from the hips
    d = su(d, limb(q, [0, hem - 0.08, -0.002], [0, b.chest, 0], (man ? 0.182 : 0.178) * s, (man ? 0.168 : 0.142) * s, [1.03, 1, man ? 0.78 : 0.82]), 0.04);
    const sl = arm(p, (man ? 0.067 : 0.055) * s, (man ? 0.056 : 0.049) * s, (man ? 0.046 : 0.042) * s);
    d = su(d, inter(sl, wrist(p) - 0.004, 0.006), 0.035);
    const el = Math.exp(-((limb(q, J.foreL, J.foreL, 0) / 0.085) ** 2)), wr = Math.exp(-((limb(q, J.handL, J.handL, 0) / 0.08) ** 2));
    d += folds(p, 0.0052, 58) * (el * 1.1 + wr + 0.25 + near(p, b.spine, 0.07) * 0.6);
    if (man) {
      // cloth hangs from the shoulder: it slopes, it shows the blades and the waist, and a seam runs down the back
      d = inter(d, (q[0] - J.armL[0]) * 0.55 + (q[1] - J.armL[1]) * 0.835 - 0.047 * s, 0.035);
      const back = smooth(0.0, -0.06, p[2]);
      d -= 0.0075 * back * Math.exp(-(((q[0] - 0.085) / 0.045) ** 2) - ((p[1] - b.chest - 0.03) / 0.085) ** 2);
      d += 0.011 * near(p, b.spine + 0.02, 0.09) * smooth(0.24, 0.12, q[0]);
      d += 0.0032 * back * Math.exp(-((q[0] / 0.0075) ** 2)) * smooth(b.neck - 0.05, b.neck - 0.09, p[1]);
    }
    return d;
  };
  const wrist = (p0) => { const p = mirror(p0); const a = J.foreL, c = J.handL; const l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]); return ((p[0] - c[0]) * (c[0] - a[0]) + (p[1] - c[1]) * (c[1] - a[1]) + (p[2] - c[2]) * (c[2] - a[2])) / l; };
  const coat = (p) => {
    let d = coatBody(p);
    d = Math.max(d, hem - p[1]);
    // the neck hole
    d = sub(d, limb(p, [0, b.neck - 0.03, -0.018], [0, b.neck + 0.2, -0.018], man ? 0.074 : 0.068, man ? 0.084 : 0.078), 0.006);
    const q = mirror(p);
    if (man) {
      // a stand collar
      const c = Math.max(Math.abs(limb(p, [0, b.neck - 0.06, -0.018], [0, b.neck + 0.09, -0.026], 0.09, 0.077)) - 0.0052, p[1] - (b.neck + 0.05 - 0.022 * smooth(-0.02, 0.07, p[2])), b.neck - 0.045 - p[1]);
      d = su(d, c, 0.012);
    } else {
      // the hood, down on her shoulders, its grey lining showing
      let hd = ellipsoid(p, [0, b.neck - 0.012, -0.098], [0.122, 0.07, 0.07]);
      hd = su(hd, limb(q, [0.088, b.neck + 0.0, -0.06], [0.078, b.neck - 0.05, 0.06], 0.032, 0.02), 0.035);
      hd = sub(hd, ellipsoid(p, [0, b.neck + 0.035, -0.062], [0.09, 0.06, 0.082]), 0.014);
      d = su(d, hd + folds(p, 0.004, 70), 0.014);
    }
    // open down the front, collar and all
    d = sub(d, Math.max(Math.abs(p[0]) - openW(p[1]), 0.02 - p[2]), 0.01);
    // pockets' edge
    d = sub(d, limb(q, [0.09 * s, b.hips - 0.02, 0.135 * s], [0.125 * s, b.hips + 0.06 * s, 0.11 * s], 0.0022), 0.005);
    return d;
  };
  const inLining = (p, n) => {
    if (man) return Math.abs(p[0]) < openW(p[1]) + 0.004 && p[2] > 0.02 && Math.abs(n[0]) > 0.75;
    const v = [p[0], p[1] - (b.neck + 0.035), p[2] + 0.062];
    return Math.hypot(v[0] / 0.099, v[1] / 0.07, v[2] / 0.091) < 1.02 && n[1] * 1 - 0.0 > -0.2 && p[1] > b.neck - 0.075;
  };
  parts.push(part('coat', coat, { min: [-0.46, hem - 0.03, -0.24], max: [0.46, b.neck + 0.09, 0.24], cell: 0.0092, tris: man ? 5400 : 5600, material: 'coat', bones: bone(W.torso), colour: (p, n) => { if (inLining(p, n)) return lining; const zip = !man && p[2] > 0.05 && Math.abs(Math.abs(p[0]) - openW(p[1])) < 0.007 && p[1] < b.chest + 0.12 ? 2.6 : 1; return coatC.map((c) => c * zip); } }));

  // ── hands ──
  const handAt = (p0) => {
    const p = mirror(p0);
    const w = J.handL, sx = Math.sin(b.out), cx = Math.cos(b.out);
    // hand frame: u along the fingers, v across the palm (thumb side = +z), n out of the back of the hand
    const q = [p[0] - w[0], p[1] - w[1], p[2] - w[2]];
    const k = man ? 1.03 : 0.9;
    const u = (q[0] * sx - q[1] * cx) / k, n = (q[0] * cx + q[1] * sx) / k, v = (q[2] - 0.05 * u) / k;
    const h = [n, u, v];
    let d = limb(h, [0, -0.05, 0], [0, 0.012, 0], man ? 0.028 : 0.0245, man ? 0.027 : 0.024, [0.8, 1, 1]);
    d = su(d, box(h, [0.001, 0.052, 0.002], [0.0115, 0.04, 0.0365], 0.011), 0.02);
    const fr = man ? 0.0092 : 0.0078;
    [[-0.0285, 0.082, 0.056, 0.86], [-0.0098, 0.09, 0.071, 0.98], [0.0095, 0.092, 0.075, 1], [0.0285, 0.088, 0.066, 0.96]].forEach(([fv, fu, len, t]) => {
      const a = [0, fu - 0.006, fv], m = [-0.008, fu + len * 0.5, fv * 0.98], e = [-0.026, fu + len, fv * 0.95];
      d = su(d, su(limb(h, a, m, fr * t * 1.04, fr * t * 0.95), limb(h, m, e, fr * t * 0.95, fr * t * 0.78), 0.003), 0.0042);
    });
    d = su(d, su(limb(h, [-0.004, 0.018, 0.026], [-0.016, 0.052, 0.052], fr * 1.5, fr * 1.16), limb(h, [-0.016, 0.052, 0.052], [-0.022, 0.086, 0.054], fr * 1.12, fr * 0.86), 0.004), 0.012);
    return d * k;
  };
  const skinC = hex(C.skin);
  const hx = J.handL[0];
  parts.push(...[1, -1].map((k) => part(k > 0 ? 'handL' : 'handR', handAt, { min: [k > 0 ? hx - 0.08 : -hx - 0.13, J.handL[1] - 0.21, -0.08], max: [k > 0 ? hx + 0.13 : -hx + 0.08, J.handL[1] + 0.06, 0.12], cell: 0.0042, tris: 1100, material: 'skin', bones: bone(W.hand, 6), aoDist: 0.02, colour: (p, n) => skinC.map((c, i) => c * (i === 0 ? 1 : 0.985)) })));

  // ── head ──
  const headBones = bone(W.head, 7);
  parts.push(part('head', head, { min: [-0.12, b.eye - 0.2, -0.13], max: [0.12, b.eye + 0.15, 0.15], cell: 0.00255, tris: 9000, material: 'face', bones: headBones, aoDist: 0.016, normalEps: 0.0012, colour: () => skinC }));

  if (old) {
    // a flat cap, a white moustache, white hair below the cap
    const cap = (p0) => {
      const p = [p0[0], p0[1] - E[1], p0[2] - E[2]];
      let d = ellipsoid(p, [0, 0.074, -0.012], [0.099, 0.043, 0.122]);
      d = su(d, limb([Math.abs(p[0]), p[1], p[2]], [0, 0.056, 0.098], [0.045, 0.05, 0.084], 0.0105, 0.009, [1, 0.6, 1]), 0.02);
      d = Math.max(d, 0.046 + 0.006 * smooth(0, 0.09, p[2]) - p[1] - 0.012 * smooth(0.0, -0.1, p[2]));
      return sub(d, head0(p) - 0.003, 0.004) + folds(p0, 0.0012, 90);
    };
    parts.push(part('cap', cap, { min: [-0.12, b.eye + 0.02, -0.16], max: [0.12, b.eye + 0.14, 0.14], cell: 0.0048, tris: 1500, material: 'coat', bones: headBones, aoDist: 0.02, colour: (p) => hex('#5d5546').map((c) => c * (0.86 + 0.22 * noise(p[0] * 220, p[1] * 220, p[2] * 220))) }));
    const tache = (p0) => {
      const p = [Math.abs(p0[0]), p0[1] - E[1], p0[2] - E[2]];
      const z0 = f.noseLen * 0.4;
      let d = su(limb(p, [0.003, -0.0545, 0.0935 + z0], [0.02, -0.0605, 0.0865], 0.0075, 0.0066), limb(p, [0.02, -0.0605, 0.0865], [0.035, -0.0735, 0.0735], 0.0066, 0.0032), 0.004);
      // white hair round the sides and back, under the cap
      const face = head0([p0[0], p0[1] - E[1], p0[2] - E[2]]);
      const side = Math.max(face - 0.0052 * smooth(-0.06, -0.035, p[1]) * smooth(0.036, 0.008, p[2]), p[1] - 0.064, p[2] - 0.034 + 0.4 * Math.max(0, -p[1]), -0.058 - p[1]);
      return Math.min(d, Math.max(side, -(face - 0.0008))) + 0.0006 * noise(p0[0] * 150, p[1] * 80, p[2] * 150);
    };
    parts.push(part('beard', tache, { min: [-0.1, b.eye - 0.1, -0.14], max: [0.1, b.eye + 0.075, 0.12], cell: 0.0031, tris: 2600, material: 'hair', bones: headBones, aoDist: 0.012, colour: (p) => { const n = 0.86 + 0.2 * noise(p[0] * 300, p[1] * 80, p[2] * 300); return hex('#d9d5cc').map((c) => c * n); } }));
  } else if (man) {
    // the beard: full, dense, squared a little at the chin; it thins to nothing on the cheeks
    const beard = (p0) => {
      const p = [Math.abs(p0[0]), p0[1] - E[1], p0[2] - E[2]];
      const [x, y, z] = p;
      const face = head0([p0[0], p0[1] - E[1], p0[2] - E[2]]);
      const cheekLine = mix(-0.05, -0.018, smooth(0.02, 0.062, x)) + (x > 0.055 ? smooth(0.055, 0.07, x) * 0.022 : 0);
      const thick = -0.003 + (0.0105 - 0.0062 * smooth(0.045, 0.07, x)) * smooth(cheekLine + 0.004, cheekLine - 0.03, y) * smooth(-0.14, -0.108, y) * smooth(-0.022, 0.008, z) + 0.0035 * smooth(0.034, 0.01, x) * smooth(-0.085, -0.1, y);
      let d = face - thick;
      // moustache
      const mo = limb(p, [0.002, -0.0545, 0.0925], [0.026, -0.0665, 0.079], 0.0058, 0.0042);
      d = su(d, mo, 0.006);
      d += 0.0007 * noise(p0[0] * 130, y * 60, z * 130) * smooth(0.0, 0.006, thick);
      // the mouth stays clear
      d = sub(d, ellipsoid(p, [0, f.mouthY - 0.0012, 0.092], [0.0245, 0.0082, 0.02]), 0.004);
      return Math.max(d, -(z + 0.026), -0.146 - y);
    };
    parts.push(part('beard', beard, { min: [-0.1, b.eye - 0.16, -0.03], max: [0.1, b.eye - 0.004, 0.15], cell: 0.0029, tris: 3400, material: 'hair', bones: headBones, aoDist: 0.012, scene: beard, colour: (p) => { const n = 0.8 + 0.4 * noise(p[0] * 300, p[1] * 80, p[2] * 300); return hex('#1f1712').map((c) => c * n); } }));
    // glasses: a dark rectangular frame, rounded corners
    const gz = 0.0945, gy = -0.0025, gx = 0.0335;
    const rim = (p0) => {
      const p = [Math.abs(p0[0]), p0[1] - E[1], p0[2] - E[2]];
      const bend = p[2] - (gz - Math.max(0, p[0] - 0.012) ** 2 * 3.2);
      const q = [Math.abs(p[0] - gx) - 0.0205, Math.abs(p[1] - gy) - 0.0125];
      const r2 = Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0)) + Math.min(Math.max(q[0], q[1]), 0) - 0.0055;
      let d = Math.hypot(r2, bend) - (p[1] > gy + 0.012 ? 0.0017 : 0.00125);
      d = Math.min(d, limb(p, [0, gy + 0.0075, gz + 0.0005], [0.0095, gy + 0.0065, gz], 0.0014));
      d = Math.min(d, limb(p, [gx + 0.026, gy + 0.009, gz - 0.0075], [0.078, gy + 0.007, 0.062], 0.0017), limb(p, [0.078, gy + 0.007, 0.062], [0.0805, gy + 0.004, -0.012], 0.0016), limb(p, [0.0805, gy + 0.004, -0.012], [0.078, gy - 0.018, -0.03], 0.0016));
      return d;
    };
    parts.push(part('glasses', rim, { min: [-0.09, b.eye - 0.03, -0.04], max: [0.09, b.eye + 0.025, 0.115], cell: 0.00135, tris: 2600, material: 'frame', bones: { list: [seg.head], sharp: 5 }, aoDist: 0.002, colour: () => hex('#141416') }));
  } else {
    // her hair: long, brown, parted in the middle, loose waves past the shoulders
    const lock = (a, c, d0, w, r0, r1, ph) => (p) => {
      // a wavy lock through three points
      const t = clamp((a[1] - p[1]) / (a[1] - d0[1]));
      const c0 = t < 0.5 ? lerp3(a, c, t * 2) : lerp3(c, d0, t * 2 - 1);
      const wx = Math.sin(t * 9 + ph) * w * smooth(0.25, 0.7, t), wz = Math.cos(t * 8 + ph) * w * 0.7 * smooth(0.25, 0.7, t);
      const r = mix(r0, r1, t) * (1 - 0.35 * smooth(0.82, 1, t));
      const dx = p[0] - c0[0] - wx, dz = p[2] - c0[2] - wz;
      const dy = p[1] > a[1] ? p[1] - a[1] : p[1] < d0[1] ? d0[1] - p[1] : 0;
      return (Math.hypot(dx / 1.15, dz, dy) - r) * 0.72;
    };
    const locks = [];
    for (const k of [1, -1]) {
      locks.push(lock([k * 0.05, 0.05, 0.045], [k * 0.072, -0.06, 0.028], [k * 0.08, -0.27, 0.072], 0.009, 0.019, 0.026, k));
      locks.push(lock([k * 0.066, 0.03, 0.012], [k * 0.077, -0.08, -0.006], [k * 0.1, -0.285, 0.036], 0.011, 0.024, 0.029, 1.4 * k));
      locks.push(lock([k * 0.06, 0.02, -0.035], [k * 0.08, -0.09, -0.05], [k * 0.1, -0.3, -0.03], 0.011, 0.034, 0.032, 2.2 * k));
      locks.push(lock([k * 0.032, 0.02, -0.07], [k * 0.044, -0.1, -0.09], [k * 0.05, -0.31, -0.085], 0.01, 0.042, 0.034, 3 * k));
    }
    const hair0 = (p) => {
      const [x, y, z] = p, ax = Math.abs(x);
      let d = ellipsoid(p, [0, 0.034, -0.02], [0.082, 0.0915, 0.105]);
      // the parting and the volume either side of it
      d = su(d, limb([ax, y, z], [0.03, 0.083, 0.024], [0.062, 0.043, 0.045], 0.0225, 0.0175), 0.036);
      // clear of the face: hairline from the parting down past the temples
      const line = 0.0715 - 0.024 * smooth(0.004, 0.05, ax) - 0.15 * smooth(0.046, 0.0665, ax);
      d = sub(d, Math.max(y - line, -(z - mix(0.03, 0.044, smooth(0.03, 0.06, ax))), ax - 0.0655), 0.01);
      for (const l of locks) d = su(d, l(p), 0.014);
      d = sub(d, Math.max(Math.abs(x) - 0.0008, 0.06 - y, -(d + 0.0026), z < -0.05 ? 1 : -1), 0.003); // the parting: a line, not a valley
      d = Math.max(d, -(head0(p) + 0.004));
      // strands: fine grooves that follow the fall
      const a = Math.atan2(x, z + 0.02);
      const w = y * 26 + Math.sin(y * 34 + (x > 0 ? 1 : 3)) * 0.8 * smooth(0, -0.12, y);
      const n = noise(a * 9, y * 5 + w * 0.05, 3) * 2;
      d += 0.0016 * Math.sin(a * 30 + n * 3 + Math.sin(y * 26) * smooth(-0.02, -0.15, y) * 1.4) * smooth(0.125, 0.07, y) * smooth(0.004, 0.016, Math.max(ax - 0.062, y - (0.0715 - 0.024 * smooth(0.004, 0.05, ax)) + (z < 0.03 ? 1 : 0)));
      return d;
    };
    const hair = (p) => hair0([p[0], p[1] - E[1], p[2] - E[2]]);
    const dark = hex('#3b2618'), light = hex('#8a664a');
    parts.push(part('hair', hair, { min: [-0.18, b.eye - 0.36, -0.17], max: [0.18, b.eye + 0.15, 0.15], cell: 0.0046, tris: 8600, material: 'hair', bones: { list: [[B.head, [0, b.eye + 0.02, 0], [0, b.eye - 0.02, 0], 1.6], [B.hair, [0, b.eye - 0.16, -0.05], [0, b.eye - 0.3, -0.05], 1]], sharp: 3 }, aoDist: 0.03, colour: (p) => { const y = p[1] - b.eye, a = Math.atan2(p[0], p[2] + 0.02); const st = 0.5 + 0.5 * Math.sin(a * 60 + noise(a * 12, y * 9, 1) * 9); const t = clamp(smooth(0.08, -0.26, y) * 0.62 + (st - 0.5) * 0.38); return lerp3(dark, light, t); } }));
    // a fine chain
    const chain = (p) => { const q = [Math.abs(p[0]), p[1], p[2]]; const y0 = b.neck - 0.006 - 0.034 * (1 - (q[0] / 0.062) ** 2); const z0 = 0.062 - q[0] * q[0] * 9; return Math.min(Math.hypot(p[1] - y0, (p[2] - z0) * 0.7) - 0.0011, sphere(p, [0, b.neck - 0.0445, 0.066], 0.0034)) ; };
    void chain;
  }
  return parts;
}

for (const id of ['ryan', 'anji', 'jojo']) {
  if (only && only !== id) continue;
  const t = Date.now();
  const parts = person(id);
  const m = pack(parts);
  const f = `src/game/winter/assets/${id}.js`;
  fs.writeFileSync(f, `// Generated by scripts/winter/sculpt-people.mjs (original sculpt). Do not edit.\nexport default ${JSON.stringify(m)};\n`);
  console.log(id, parts.map((p) => `${p.name} ${p.idx.length / 3}`).join(', '), `${(fs.statSync(f).size / 1024).toFixed(0)} KB, ${Date.now() - t} ms`);
}
