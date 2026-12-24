/**
 * The one human skeleton (Ryan, Anji and every villager): joint positions in the rest pose — arms a little out, feet
 * flat, facing +z, metres. The sculpting scripts and the game read the same numbers, so skin and bones always agree.
 */
export const BONES = [
  'hips', 'spine', 'chest', 'neck', 'head',
  'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR',
  'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR',
  'fingL', 'fingR', 'hair',
];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
export const PARENT = {
  spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck',
  clavL: 'chest', armL: 'clavL', foreL: 'armL', handL: 'foreL', clavR: 'chest', armR: 'clavR', foreR: 'armR', handR: 'foreR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR',
  fingL: 'handL', fingR: 'handR', hair: 'head',
};
/** Body measures. eye: the eye line's height; everything about the face is measured from it. */
export const BODY = {
  ryan: { height: 1.86, hips: 0.99, spine: 1.1, chest: 1.27, neck: 1.54, eye: 1.742, shX: 0.198, shY: 1.505, upper: 0.3, fore: 0.27, hipX: 0.098, knee: 0.53, ankle: 0.1, out: 0.3, headZ: 0.012 },
  jojo: { height: 1.72, hips: 0.92, spine: 1.02, chest: 1.17, neck: 1.42, eye: 1.606, shX: 0.182, shY: 1.385, upper: 0.278, fore: 0.25, hipX: 0.095, knee: 0.49, ankle: 0.097, out: 0.3, headZ: 0.018 },
  anji: { height: 1.68, hips: 0.905, spine: 1.005, chest: 1.15, neck: 1.395, eye: 1.571, shX: 0.158, shY: 1.36, upper: 0.268, fore: 0.24, hipX: 0.088, knee: 0.485, ankle: 0.095, out: 0.28, headZ: 0.01 },
};
export function joints(b) {
  const o = {};
  o.hips = [0, b.hips, 0];
  o.spine = [0, b.spine, 0.004];
  o.chest = [0, b.chest, 0];
  o.neck = [0, b.neck, -0.022];
  o.head = [0, b.eye - 0.062, -0.008 + b.headZ - 0.012];
  o.hair = [0, b.eye - 0.02, -0.075];
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    const sx = Math.sin(b.out), cx = Math.cos(b.out);
    o[`clav${s}`] = [k * 0.03, b.shY - 0.01, -0.005];
    o[`arm${s}`] = [k * b.shX, b.shY, -0.012];
    o[`fore${s}`] = [k * (b.shX + sx * b.upper), b.shY - cx * b.upper, -0.016];
    const w = [k * (b.shX + sx * (b.upper + b.fore)), b.shY - cx * (b.upper + b.fore), 0.016];
    o[`hand${s}`] = w;
    o[`fing${s}`] = [w[0] + k * sx * 0.088, w[1] - cx * 0.088, w[2] + 0.008];
    o[`thigh${s}`] = [k * b.hipX, b.hips - 0.045, 0];
    o[`shin${s}`] = [k * b.hipX * 0.97, b.knee, 0.012];
    o[`foot${s}`] = [k * b.hipX * 0.95, b.ankle, -0.018];
  }
  return o;
}
