/**
 * Sculpts the cars. Every shape here is an original sculpt written for this game: proportions and a few well-known
 * traits make each one recognisable, and none carries a maker's badge or name plate.
 *   zefiro  a muscle coupe in the spirit of a Camaro SS      gtr     a square-shouldered coupe, four round lamps, a wing
 *   lambo   a low mid-engined wedge (no exact model claimed)  rav4    a family SUV with dark cladding
 *   hilux   a double-cab work pickup                          navara  a double-cab pickup, V grille, sports bar
 *   hers    a small round hatchback (her car in the story)
 * All are hollow, so whoever drives is really inside, and the two front doors are parts of their own.
 *
 * node scripts/winter/sculpt-cars.mjs                  all (JOBS=6 processes)
 * node scripts/winter/sculpt-cars.mjs navara,hilux     some      DRAFT=1: coarser and four times as quick, for looking
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { deserialize, serialize } from 'node:v8';
import { ellipsoid, limb, box, rot, mirror, su, sub, inter, smooth, clamp, mix, part, pack } from './lib/sdf.mjs';

const curve = (pts) => (v) => {
  // a smooth line through [at, value] points
  if (v <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++)
    if (v <= pts[i][0]) {
      const [a, b] = [pts[i - 1], pts[i]], t = (v - a[0]) / (b[0] - a[0]);
      const m = (k) => { const l = pts[k - 1] ?? pts[k], r = pts[k + 1] ?? pts[k]; return r[0] === l[0] ? 0 : (r[1] - l[1]) / (r[0] - l[0]); };
      const h = b[0] - a[0], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m(i - 1) + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * h * m(i);
    }
  return pts.at(-1)[1];
};
const smax = (a, b, k) => inter(a, b, k);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const min = Math.min, max = Math.max, abs = Math.abs;
/** A convex outline in two axes ([u, v] points, anticlockwise), as a distance: the larger of its edges'. */
const outline = (pts) => {
  const E = pts.map((a, i) => { const b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l, (a[0] * dy - a[1] * dx) / l]; });
  return (u, v) => { let d = -9; for (const [nx, ny, c] of E) d = max(d, nx * u + ny * v - c); return d; };
};
/** A round lamp or pipe along z. */
const tube = (p, x, y, r, z, h) => max(Math.hypot(p[0] - x, p[1] - y) - r, abs(p[2] - z) - h);
const none = () => 1;
const DARK = '#101113', CHROME = [0.8, 0.82, 0.85];

const CARS = {
  zefiro: {
    front: 2.4, rear: -2.38, wf: 1.44, wr: -1.4, track: 0.8, R: 0.352, tyre: 0.13, arch: 0.4, belt: 0.64, soft: 0.1, up: 0, H: 1.42, width: 1.9,
    top: curve([[-2.4, 0.985], [-2.1, 1.035], [-1.6, 1.0], [-1, 0.965], [0, 0.955], [0.9, 0.965], [1.5, 0.935], [2.0, 0.86], [2.25, 0.77], [2.42, 0.66]]),
    bot: curve([[-2.4, 0.36], [-2.0, 0.24], [-1, 0.19], [1, 0.18], [2.0, 0.185], [2.42, 0.2]]),
    wide: curve([[-2.4, 0.85], [-2.0, 0.925], [-1.4, 0.968], [-0.7, 0.915], [0.3, 0.893], [0.9, 0.912], [1.44, 0.948], [2.0, 0.91], [2.42, 0.8]]),
    nose: 0.2, tail: 0.1,
    roof: curve([[-1.95, 1.0], [-1.5, 1.105], [-1.0, 1.245], [-0.45, 1.335], [0.0, 1.342], [0.3, 1.3], [0.62, 1.16], [1.02, 0.94]]),
    green: { y: 0.9, h: 0.44, w: [0.79, 0.55], z: [-2.0, 1.06], join: 0.03 },
    win: { a: [0.42, 0.98], top: 1.285, fw: [0.7, 0.52, 0.95, 0.38], back: { z: [-1.93, -0.98], y: [1.06, 1.24], w: [0.66, 0.46, 1, 0.35] }, lo: 0.022, hi: 0.105, side: [0.95, 0.3], c: [-1.28, -0.95], posts: [[-0.42, 0.028]] },
    cabin: [-1.1, 0.86], dash: 0.7, door: { z: [0.86, -0.52], y: 0.275 }, mirrorX: 0.985,
    head: (q) => box(rot(q, [0.66, 0.665, 2.24], 1, 0.42), [0.66, 0.67, 2.24], [0.165, 0.042, 0.12], 0.02),
    tailL: (q) => min(box(q, [0.69, 0.82, -2.3], [0.095, 0.052, 0.14], 0.025), box(q, [0.45, 0.82, -2.36], [0.095, 0.052, 0.12], 0.025)),
    ind: (q) => min(box(rot(q, [0.72, 0.52, 2.2], 1, 0.42), [0.72, 0.52, 2.2], [0.09, 0.013, 0.12], 0.01), box(q, [0.57, 0.735, -2.34], [0.2, 0.012, 0.1], 0.01)),
    grille: (p) => min(box(p, [0, 0.655, 2.42], [0.46, 0.04, 0.16], 0.02), box(p, [0, 0.4, 2.42], [0.62, 0.085, 0.2], 0.04)),
    body: (p, d, top) => su(d, max(abs(p[0]) - mix(0.36, 0.26, smooth(1, 2.1, p[2])), p[1] - top - 0.016, top - 0.12 - p[1], 1.0 - p[2], p[2] - 2.12), 0.03), // the bonnet's dome with its two creases
    shell: (p, d) => su(d, box(p, [0, 1.047, -2.22], [0.58, 0.012, 0.1], 0.01), 0.03), // the deck's lip
    trim: (p, q, body) => min(max(box(p, [0, 0.185, 2.16], [0.8, 0.016, 0.26], 0.012), body - 0.035), max(box(p, [0, 0.42, -2.36], [0.7, 0.1, 0.1], 0.03), body - 0.006)),
    chrome: (p, q) => min(limb(q, [0.56, 0.36, -2.16], [0.56, 0.36, -2.4], 0.048), limb(q, [0.42, 0.36, -2.16], [0.42, 0.36, -2.4], 0.048)),
    rim: { n: 5, split: (r) => 0.026 + r * 0.06, w: () => 0.015 }, caliper: '#1f4fd1',
    seat: '#231f20', stripe: '#2b57b8', dashC: '#19191b', rows: 1,
  },

  gtr: {
    front: 2.35, rear: -2.34, wf: 1.43, wr: -1.35, track: 0.805, R: 0.355, tyre: 0.138, arch: 0.4, belt: 0.67, soft: 0.075, up: 0.01, H: 1.46, width: 1.9,
    top: curve([[-2.34, 1.02], [-2.05, 1.05], [-1.5, 1.02], [-1, 0.98], [0, 0.962], [0.9, 0.98], [1.4, 0.955], [1.9, 0.885], [2.2, 0.8], [2.36, 0.68]]),
    bot: curve([[-2.34, 0.36], [-2.0, 0.24], [-1, 0.185], [1, 0.18], [2.0, 0.18], [2.36, 0.2]]),
    wide: curve([[-2.34, 0.89], [-2.0, 0.945], [-1.35, 0.962], [-0.75, 0.912], [0.3, 0.898], [0.85, 0.908], [1.1, 0.946], [1.43, 0.952], [1.9, 0.93], [2.36, 0.83]]),
    nose: 0.17, tail: 0.07, rearRake: 0.1,
    roof: curve([[-1.98, 1.02], [-1.6, 1.135], [-1.15, 1.262], [-0.6, 1.355], [-0.1, 1.372], [0.25, 1.335], [0.6, 1.185], [1.04, 0.95]]),
    green: { y: 0.92, h: 0.44, w: [0.81, 0.575], z: [-2.0, 1.07], join: 0.02, soft: 0.07 },
    win: { a: [0.4, 1.0], top: 1.31, fw: [0.735, 0.56, 0.95, 0.38], back: { z: [-1.9, -1.06], y: [1.08, 1.27], w: [0.62, 0.47, 1, 0.35] }, lo: 0.022, hi: 0.1, side: [0.96, 0.33], c: [-1.02, -1.17], posts: [[-0.44, 0.03]] }, // the last side window leans the other way: its best known line
    cabin: [-1.14, 0.86], dash: 0.7, door: { z: [0.84, -0.54], y: 0.275 }, mirrorX: 0.985,
    head: (q) => { const r = rot(q, [0.735, 0.76, 2.08], 1, 0.62); return min(box(r, [0.735, 0.775, 2.08], [0.075, 0.075, 0.2], 0.02), box(rot(q, [0.68, 0.7, 2.18], 1, 0.4), [0.66, 0.695, 2.18], [0.085, 0.03, 0.13], 0.012)); },
    tailL: (q) => min(tube(q, 0.695, 0.835, 0.084, -2.3, 0.14), tube(q, 0.475, 0.835, 0.074, -2.34, 0.12)),
    ind: (q) => min(box(rot(q, [0.74, 0.44, 2.16], 1, 0.4), [0.74, 0.44, 2.16], [0.02, 0.075, 0.12], 0.008), box(q, [0.6, 0.69, -2.33], [0.17, 0.011, 0.1], 0.008)),
    grille: (p) => { const G = outline([[-0.34, 0.27], [0.34, 0.27], [0.47, 0.55], [0.36, 0.685], [-0.36, 0.685], [-0.47, 0.55]]); return min(max(G(p[0], p[1]), 2.05 - p[2]) , box(mirror(p), [0.665, 0.37, 2.2], [0.075, 0.07, 0.22], 0.02), box(rot(mirror(p), [0.3, 0.98, 1.5], 1, 0.2), [0.3, 0.985, 1.5], [0.032, 0.035, 0.11], 0.012)); },
    bars: (p) => (p[2] > 1.9 ? 0.006 - abs((((p[1] + 1) * 100) % 5) / 100 - 0.025) : 1),
    body: (p, d, top) => { const q = mirror(p); let e = su(d, max(abs(q[0] - 0.44) - 0.028 * smooth(2.25, 1.4, p[2]) - 0.02, p[1] - top - 0.012, top - 0.12 - p[1], 0.95 - p[2], p[2] - 2.05), 0.03); e = sub(e, box(rot(q, [0.95, 0.62, 0.93], 0, 0.25), [0.95, 0.62, 0.93], [0.05, 0.13, 0.03], 0.01), 0.015); return e; },
    shell: (p, d) => { const q = mirror(p); let e = su(d, box(p, [0, 1.185, -2.18], [0.79, 0.014, 0.1], 0.012), 0.004); e = su(e, box(q, [0.62, 1.1, -2.17], [0.016, 0.09, 0.07], 0.01), 0.02); return su(e, box(q, [0.785, 1.165, -2.17], [0.01, 0.045, 0.11], 0.008), 0.01); },
    trim: (p, q, body) => min(max(box(p, [0, 0.185, 2.13], [0.86, 0.014, 0.27], 0.01), body - 0.045), max(box(p, [0, 0.36, -2.34], [0.66, 0.13, 0.1], 0.03), body - 0.006), max(box(q, [0.93, 0.21, 0], [0.05, 0.025, 0.95], 0.01), body - 0.03)),
    chrome: (p, q, body) => min(max(abs(outline([[-0.34, 0.27], [0.34, 0.27], [0.47, 0.55], [0.36, 0.685], [-0.36, 0.685], [-0.47, 0.55]])(p[0], p[1])) - 0.009, abs(body) - 0.012, 2.0 - p[2], 0.5 - p[1]), limb(q, [0.6, 0.34, -2.12], [0.6, 0.34, -2.42], 0.06), limb(q, [0.45, 0.34, -2.12], [0.45, 0.34, -2.42], 0.06)),
    rim: { n: 5, split: (r) => 0.012 + r * 0.24, w: (r) => 0.0105 + 0.004 * smooth(0.2, 0.05, r) }, caliper: '#c8a23a',
    seat: '#1d1e21', stripe: '#8c2a2a', dashC: '#17181a', rows: 1,
  },

  lambo: {
    front: 2.3, rear: -2.24, wf: 1.42, wr: -1.27, track: 0.835, R: 0.348, tyre: 0.15, arch: 0.392, belt: 0.55, soft: 0.05, up: -0.09, H: 1.3, width: 1.98, tuck: [0.3, 0.09], archIn: 0.655,
    top: curve([[-2.24, 0.84], [-1.95, 0.91], [-1.3, 0.93], [-0.6, 0.86], [0.2, 0.795], [0.8, 0.79], [1.3, 0.785], [1.6, 0.735], [1.95, 0.6], [2.2, 0.48], [2.32, 0.4]]),
    bot: curve([[-2.24, 0.34], [-1.9, 0.2], [-1, 0.13], [1, 0.12], [2.0, 0.13], [2.32, 0.15]]),
    wide: curve([[-2.24, 0.93], [-1.8, 1.0], [-1.27, 1.01], [-0.75, 0.985], [-0.3, 0.93], [0.4, 0.905], [0.9, 0.94], [1.42, 0.985], [1.95, 0.95], [2.32, 0.84]]),
    nose: 0.4, tail: 0.05, rearRake: 0.42, crown: 0.02,
    roof: curve([[-1.95, 0.88], [-1.5, 0.95], [-1.0, 1.045], [-0.5, 1.135], [-0.1, 1.17], [0.15, 1.155], [0.5, 1.055], [0.95, 0.9], [1.4, 0.75]]),
    green: { y: 0.76, h: 0.42, w: [0.8, 0.49], z: [-1.75, 1.42], join: 0.015, soft: 0.05, taper: 0.22 },
    win: { a: [0.2, 1.3], top: 1.112, fw: [0.69, 0.45, 0.8, 0.34], back: null, lo: 0.03, hi: 0.075, side: [0.82, 0.28], c: [-0.72, -0.34], posts: [] },
    cabin: [-0.72, 0.98], dash: 0.76, door: { z: [0.9, -0.44], y: 0.2, up: true }, mirrorX: 0.95, mirrorY: -0.08,
    head: (q) => { const r = rot(q, [0.7, 0.58, 1.93], 1, 0.75); return min(box(rot(r, [0.7, 0.58, 1.93], 0, 0.3), [0.7, 0.6, 1.93], [0.05, 0.05, 0.22], 0.01), box(rot(q, [0.6, 0.5, 2.1], 1, 0.35), [0.62, 0.505, 2.1], [0.11, 0.014, 0.16], 0.006)); },
    tailL: (q) => min(box(rot(q, [0.66, 0.72, -2.2], 2, 0.16), [0.66, 0.725, -2.2], [0.2, 0.018, 0.18], 0.008), box(rot(q, [0.78, 0.68, -2.2], 2, -0.5), [0.76, 0.685, -2.2], [0.08, 0.014, 0.18], 0.006), box(rot(q, [0.55, 0.68, -2.2], 2, 0.75), [0.54, 0.685, -2.2], [0.06, 0.014, 0.18], 0.006)),
    ind: (q) => min(box(rot(q, [0.78, 0.44, 2.02], 1, 0.7), [0.78, 0.44, 2.02], [0.06, 0.011, 0.14], 0.006), box(q, [0.8, 0.6, -2.18], [0.075, 0.012, 0.16], 0.006)),
    grille: (p) => { const q = mirror(p), F = outline([[0.3, 0.2], [0.8, 0.2], [0.74, 0.4], [0.5, 0.35]]), S = outline([[-1.0, 0.36], [-0.5, 0.36], [-0.42, 0.7], [-0.62, 0.78]]); // the front mouths, the side intakes, the slats over the engine, the back
      return min(max(F(q[0], q[1]), 1.98 - p[2]), max(S(p[2], p[1]), 0.84 - q[0]), max(box(q, [0, 0.98, -1.35], [0.4, 0.14, 0.42], 0.02), abs((((p[2] + 9) * 100) % 14) / 100 - 0.07) - 0.045), max(outline([[-0.6, 0.42], [0.6, 0.42], [0.74, 0.6], [0.4, 0.64], [-0.4, 0.64], [-0.74, 0.6]])(p[0], p[1]), p[2] + 2.02)); },
    bars: (p) => (p[2] < -2 || p[2] > 1.9 ? 0.005 - abs((((p[0] + 3) * 100) % 6) / 100 - 0.03) : 1),
    body: (p, d) => { const q = mirror(p); let e = su(d, ellipsoid(q, [0.79, 0.6, 1.4], [0.2, 0.245, 0.62]), 0.09); e = su(e, max(box(rot(q, [0.98, 0.5, 0.2], 0, 0.06), [0.93, 0.44, 0.1], [0.02, 0.016, 0.9], 0.008)), 0.03); return e; },
    shell: (p, d) => su(d, box(p, [0, 0.928, -2.15], [0.6, 0.01, 0.08], 0.008), 0.03),
    trim: (p, q, body) => min(max(box(p, [0, 0.135, 2.05], [0.9, 0.012, 0.33], 0.008), body - 0.05), max(box(p, [0, 0.28, -2.2], [0.78, 0.09, 0.12], 0.02), body - 0.01), max(min(...[0.15, 0.4, 0.62].map((x) => box(q, [x, 0.25, -2.16], [0.008, 0.07, 0.1], 0.005)))), max(box(q, [0.95, 0.15, 0], [0.05, 0.022, 0.9], 0.008), body - 0.03)),
    chrome: (p, q) => max(abs(max(Math.hypot((p[0]) / 1.9, p[1] - 0.47) - 0.062)) - 0.012, abs(p[2] + 2.18) - 0.12),
    rim: { n: 5, split: (r) => smooth(0.09, 0.26, r) * 0.085, w: (r) => 0.013 + 0.008 * smooth(0.16, 0.06, r) }, caliper: '#d6a514',
    seat: '#1b1b1d', stripe: '#d6a514', dashC: '#161618', rows: 1,
  },

  rav4: {
    front: 2.29, rear: -2.31, wf: 1.36, wr: -1.33, track: 0.8, R: 0.36, tyre: 0.115, arch: 0.42, belt: 0.8, soft: 0.085, up: 0.2, H: 1.8, width: 1.87,
    top: curve([[-2.31, 1.1], [-1.9, 1.1], [-1, 1.075], [0, 1.045], [0.9, 1.07], [1.3, 1.075], [1.8, 1.03], [2.1, 0.965], [2.31, 0.84]]),
    bot: curve([[-2.31, 0.5], [-2, 0.36], [-1, 0.3], [1, 0.3], [2, 0.32], [2.31, 0.4]]),
    wide: curve([[-2.31, 0.85], [-1.9, 0.915], [-1.33, 0.93], [-0.6, 0.905], [0.5, 0.905], [1.36, 0.928], [1.9, 0.9], [2.31, 0.8]]),
    nose: 0.2, tail: 0.1, rearRake: 0.08,
    roof: curve([[-2.27, 1.32], [-2.12, 1.52], [-1.8, 1.622], [-1, 1.672], [-0.2, 1.685], [0.2, 1.65], [0.6, 1.47], [1.0, 1.24], [1.24, 1.08]]),
    green: { y: 1.0, h: 0.68, w: [0.845, 0.625], z: [-2.27, 1.27], join: 0.03, soft: 0.08, taper: 0.06 },
    win: { a: [0.42, 1.2], top: 1.6, fw: [0.74, 0.585, 1.05, 0.55], back: { z: [-2.3, -1.9], y: [1.18, 1.52], w: [0.7, 0.58, 1.1, 0.45] }, lo: 0.028, hi: 0.125, side: [1.07, 0.48], c: [-2.02, -1.72], posts: [[-0.16, 0.042], [-1.2, 0.05]] },
    cabin: [-1.75, 1.0], dash: 0.88, door: { z: [0.98, -0.16], y: 0.45, framed: true, back: -1.1 }, mirrorX: 0.99, mirrorY: 0.14,
    head: (q) => min(box(rot(q, [0.66, 0.92, 2.1], 1, 0.45), [0.67, 0.93, 2.1], [0.17, 0.045, 0.16], 0.015), box(rot(q, [0.79, 0.965, 1.98], 1, 0.75), [0.8, 0.955, 1.98], [0.05, 0.03, 0.16], 0.01)),
    tailL: (q) => min(box(q, [0.76, 1.06, -2.2], [0.14, 0.05, 0.16], 0.016), box(q, [0.84, 0.97, -2.18], [0.06, 0.085, 0.17], 0.016)),
    ind: (q) => min(box(rot(q, [0.7, 0.6, 2.18], 1, 0.4), [0.7, 0.6, 2.18], [0.075, 0.02, 0.12], 0.008), box(q, [0.6, 1.06, -2.28], [0.035, 0.03, 0.1], 0.008)),
    grille: (p) => min(max(outline([[-0.36, 0.86], [0.36, 0.86], [0.52, 0.96], [-0.52, 0.96]])(p[0], p[1]), 2.0 - p[2]), max(outline([[-0.62, 0.42], [0.62, 0.42], [0.5, 0.78], [-0.5, 0.78]])(p[0], p[1]), 2.02 - p[2])),
    bars: (p) => 0.007 - abs((((p[1] + 1) * 100) % 5.2) / 100 - 0.026),
    shell: (p, d) => su(d, max(box(rot(p, [0, 1.6, -2.18], 0, -0.12), [0, 1.6, -2.18], [0.56, 0.016, 0.13], 0.012)), 0.03),
    // the dark skirt: a band round each wheel and along the bottom
    clad: (p, c) => { let d = p[1] - 0.44 - 0.02 * smooth(1.2, 2, abs(p[2])); for (const wz of [c.wf, c.wr]) d = min(d, max(abs(p[2] - wz), abs(p[1] - c.R) * 1.0, (abs(p[2] - wz) + abs(p[1] - c.R)) * 0.76) - c.arch - 0.052); return d; },
    trim: (p, q, body) => min(limb(q, [0.6, 1.69, -1.62], [0.61, 1.725, -0.8], 0.021), limb(q, [0.61, 1.725, -0.8], [0.61, 1.71, 0.06], 0.021), limb(q, [0.6, 1.63, -1.74], [0.6, 1.69, -1.6], 0.021), limb(q, [0.61, 1.64, 0.16], [0.61, 1.74, 0.04], 0.021), max(box(p, [0, 0.47, -2.3], [0.7, 0.1, 0.12], 0.03), body - 0.012)),
    chrome: (p, q, body) => min(max(box(p, [0, 0.36, 2.2], [0.42, 0.022, 0.12], 0.01), body - 0.02), limb(q, [0.6, 0.4, -2.16], [0.6, 0.4, -2.36], 0.036)),
    rim: { n: 5, split: (r) => 0.024 + r * 0.12, w: () => 0.016 }, caliper: '#6d7075',
    seat: '#3a3a3d', stripe: null, dashC: '#232426', rows: 2,
  },

  hilux: {
    front: 2.6, rear: -2.72, wf: 1.66, wr: -1.42, track: 0.775, R: 0.39, tyre: 0.13, arch: 0.47, belt: 0.94, soft: 0.075, up: 0.36, H: 1.96, width: 1.88,
    top: curve([[-2.72, 1.23], [-1.1, 1.23], [-0.8, 1.2], [0.2, 1.17], [1.0, 1.185], [1.5, 1.19], [2.1, 1.16], [2.4, 1.11], [2.62, 1.0]]),
    bot: curve([[-2.72, 0.66], [-2.2, 0.58], [-0.9, 0.47], [1, 0.46], [2.1, 0.47], [2.62, 0.52]]),
    wide: curve([[-2.72, 0.895], [-2.3, 0.915], [-1.42, 0.925], [-0.95, 0.905], [0.5, 0.9], [1.1, 0.905], [1.66, 0.925], [2.2, 0.91], [2.62, 0.83]]),
    nose: 0.17, tail: 0.02, rearRake: 0.02, crown: 0.035, tuck: [0.2, 0.03],
    roof: curve([[-1.0, 1.7], [-0.75, 1.775], [-0.3, 1.8], [0.2, 1.8], [0.48, 1.755], [0.85, 1.54], [1.28, 1.22]]),
    green: { y: 1.12, h: 0.66, w: [0.855, 0.64], z: [-0.93, 1.3], join: 0.025, soft: 0.075, taper: 0 },
    win: { a: [0.62, 1.24], top: 1.715, fw: [0.755, 0.6, 1.18, 0.54], back: { z: [-1.05, -0.8], y: [1.3, 1.62], w: [0.64, 0.58, 1.3, 0.3] }, lo: 0.03, hi: 0.125, side: [1.19, 0.44], c: [-0.82, -0.78], posts: [[0.0, 0.045]] },
    cabin: [-0.87, 1.05], dash: 0.93, door: { z: [1.05, 0.0], y: 0.57, framed: true, back: -0.86 }, mirrorX: 1.02, mirrorY: 0.24, bed: { z: [-2.64, -1.03], x: 0.755, y: 0.76, slot: -0.965 },
    head: (q) => min(box(rot(q, [0.7, 1.0, 2.38], 1, 0.4), [0.705, 1.015, 2.38], [0.15, 0.055, 0.16], 0.02), box(rot(q, [0.82, 1.03, 2.22], 1, 0.8), [0.84, 1.03, 2.22], [0.045, 0.045, 0.16], 0.015)),
    tailL: (q) => box(q, [0.862, 1.0, -2.66], [0.055, 0.165, 0.13], 0.018),
    ind: (q) => min(box(rot(q, [0.74, 0.77, 2.44], 1, 0.4), [0.74, 0.77, 2.44], [0.05, 0.03, 0.12], 0.01), box(q, [0.862, 0.8, -2.66], [0.05, 0.022, 0.12], 0.008)),
    grille: (p) => min(max(outline([[-0.44, 0.76], [0.44, 0.76], [0.52, 0.9], [0.5, 1.055], [-0.5, 1.055], [-0.52, 0.9]])(p[0], p[1]), 2.3 - p[2]), max(outline([[-0.56, 0.56], [0.56, 0.56], [0.5, 0.69], [-0.5, 0.69]])(p[0], p[1]), 2.32 - p[2])),
    bars: (p) => 0.011 - abs((((p[1] + 1) * 100) % 7.2) / 100 - 0.036),
    body: (p, d, top) => { const q = mirror(p); return sub(su(d, max(abs(q[0] - 0.5) - 0.05, p[1] - top - 0.02, top - 0.12 - p[1], 1.2 - p[2], p[2] - 2.3), 0.05), box(p, [0, 1.0, -2.75], [0.24, 0.05, 0.05], 0.02), 0.02); }, // two folds along the bonnet; the tailgate's handle
    clad: (p, c) => { let d = 1; for (const wz of [c.wf, c.wr]) d = min(d, Math.hypot(p[2] - wz, (p[1] - c.R) * 1.0) - c.arch - 0.05); return max(d, 0.42 - p[1]); },
    trim: (p, q, body) => min(limb(q, [0.9, 0.46, -0.85], [0.9, 0.46, 1.05], 0.042, 0.042, [1.2, 0.75, 1]), limb(q, [0.7, 0.5, -0.6], [0.9, 0.46, -0.6], 0.022), limb(q, [0.7, 0.5, 0.75], [0.9, 0.46, 0.75], 0.022), max(box(p, [0, 0.6, 2.56], [0.8, 0.05, 0.12], 0.03), body - 0.015)),
    chrome: (p, q, body) => min(max(abs(outline([[-0.44, 0.76], [0.44, 0.76], [0.52, 0.9], [0.5, 1.055], [-0.5, 1.055], [-0.52, 0.9]])(p[0], p[1])) - 0.014, abs(body - 0.004) - 0.014, 2.2 - p[2]), box(p, [0, 0.66, -2.7], [0.8, 0.06, 0.09], 0.02), box(p, [0, 1.0, -2.722], [0.12, 0.018, 0.014], 0.008)),
    rim: { n: 6, split: () => 0, w: (r) => 0.034 - 0.02 * smooth(0.1, 0.2, r) + 0.024 * smooth(0.2, 0.28, r) }, caliper: '#55585c',
    seat: '#4a4640', stripe: null, dashC: '#2a2927', rows: 2,
  },

  navara: {
    front: 2.56, rear: -2.7, wf: 1.62, wr: -1.53, track: 0.785, R: 0.385, tyre: 0.13, arch: 0.455, belt: 0.93, soft: 0.11, up: 0.35, H: 1.98, width: 1.88,
    top: curve([[-2.7, 1.25], [-2.2, 1.235], [-1.53, 1.24], [-1.0, 1.225], [-0.6, 1.2], [0.2, 1.155], [0.9, 1.165], [1.5, 1.19], [2.0, 1.165], [2.35, 1.09], [2.58, 0.94]]),
    bot: curve([[-2.7, 0.66], [-2.2, 0.57], [-0.9, 0.46], [1, 0.45], [2.1, 0.46], [2.58, 0.5]]),
    wide: curve([[-2.7, 0.88], [-2.25, 0.905], [-1.53, 0.945], [-1.0, 0.905], [-0.4, 0.89], [0.5, 0.888], [1.0, 0.9], [1.62, 0.945], [2.1, 0.92], [2.58, 0.79]]),
    nose: 0.25, tail: 0.04, rearRake: 0.05, crown: 0.045, tuck: [0.32, 0.03],
    roof: curve([[-1.0, 1.66], [-0.78, 1.75], [-0.35, 1.8], [0.1, 1.81], [0.42, 1.765], [0.82, 1.53], [1.26, 1.2]]),
    green: { y: 1.11, h: 0.68, w: [0.85, 0.625], z: [-0.95, 1.3], join: 0.035, soft: 0.1, taper: 0 },
    win: { a: [0.56, 1.22], top: 1.72, fw: [0.755, 0.59, 1.16, 0.55], back: { z: [-1.07, -0.8], y: [1.32, 1.61], w: [0.62, 0.56, 1.3, 0.3] }, lo: 0.03, hi: 0.125, side: [1.17, 0.46], c: [-0.66, -0.82], posts: [[-0.02, 0.042]] },
    cabin: [-0.88, 1.05], dash: 0.92, door: { z: [1.03, -0.02], y: 0.57, framed: true, back: -0.88 }, mirrorX: 1.02, mirrorY: 0.23, bed: { z: [-2.6, -1.05], x: 0.75, y: 0.77, slot: -0.985 },
    // lamps that hook round the corner like a boomerang
    head: (q) => { const r = rot(q, [0.72, 1.0, 2.24], 1, 0.62); return min(box(rot(r, [0.72, 1.02, 2.24], 2, -0.14), [0.71, 1.025, 2.24], [0.19, 0.05, 0.18], 0.02), box(rot(r, [0.84, 0.97, 2.24], 2, 0.16), [0.845, 0.965, 2.24], [0.055, 0.095, 0.18], 0.02)); },
    tailL: (q) => min(box(rot(q, [0.85, 1.03, -2.62], 2, -0.08), [0.85, 1.03, -2.62], [0.062, 0.15, 0.13], 0.03), box(q, [0.8, 1.12, -2.64], [0.1, 0.05, 0.1], 0.02)),
    ind: (q) => min(box(rot(q, [0.75, 0.74, 2.3], 1, 0.6), [0.75, 0.74, 2.3], [0.07, 0.022, 0.12], 0.01), box(q, [0.85, 0.845, -2.62], [0.052, 0.022, 0.12], 0.008)),
    grille: (p) => min(max(outline([[-0.26, 0.66], [0.26, 0.66], [0.47, 1.055], [-0.47, 1.055]])(p[0], p[1]), 2.2 - p[2]), max(outline([[-0.5, 0.52], [0.5, 0.52], [0.42, 0.62], [-0.42, 0.62]])(p[0], p[1]), 2.25 - p[2]), box(rot(mirror(p), [0.7, 0.66, 2.35], 1, 0.6), [0.7, 0.66, 2.35], [0.08, 0.045, 0.14], 0.02)),
    bars: (p) => max(0.006 - abs((((p[1] + 1) * 100) % 4.4) / 100 - 0.022), 0.62 - p[1]),
    // the bonnet's two long ridges that run into the V, a line along the flank, haunches over the back wheels
    body: (p, d, top) => { const q = mirror(p), x = mix(0.62, 0.42, smooth(1.2, 2.4, p[2])); let e = su(d, max(abs(q[0] - x) - 0.045, p[1] - top - 0.026, top - 0.12 - p[1], 1.15 - p[2], p[2] - 2.36), 0.05); e = sub(e, limb(q, [0.93, 0.76, -0.75], [0.935, 0.8, 0.95], 0.022), 0.05); return sub(e, box(p, [0, 1.03, -2.735], [0.2, 0.045, 0.05], 0.02), 0.02); },
    shell: (p, d) => su(d, box(p, [0, 1.262, -2.66], [0.6, 0.012, 0.05], 0.01), 0.025),
    trim: (p, q, body) => min(limb(q, [0.9, 0.45, -0.85], [0.9, 0.45, 1.02], 0.045, 0.045, [1.35, 0.6, 1]), limb(q, [0.7, 0.5, -0.6], [0.9, 0.45, -0.6], 0.022), limb(q, [0.7, 0.5, 0.75], [0.9, 0.45, 0.75], 0.022), max(box(p, [0, 0.55, 2.5], [0.7, 0.05, 0.14], 0.03), body - 0.012),
      // rails on the roof, and the sports bar over the bed
      limb(q, [0.585, 1.79, -0.72], [0.6, 1.805, 0.18], 0.017), limb(q, [0.585, 1.72, -0.8], [0.585, 1.79, -0.7], 0.017), limb(q, [0.6, 1.72, 0.27], [0.6, 1.805, 0.16], 0.017)),
    chrome: (p, q, body) => { // the V: two broad arms down from the lamps, joined at the bottom
      const V = min(limb([q[0], q[1], 0], [0.52, 1.07, 0], [0.3, 0.67, 0], 0.03, 0.036), limb([q[0], q[1], 0], [0.3, 0.67, 0], [0, 0.645, 0], 0.036, 0.03));
      const bar = min(limb(q, [0.7, 1.27, -1.62], [0.62, 1.63, -1.16], 0.034), limb(q, [0.62, 1.63, -1.16], [0, 1.645, -1.16], 0.034), limb(q, [0.7, 1.27, -1.16], [0.62, 1.63, -1.16], 0.03));
      return min(max(V, abs(body - 0.006) - 0.018, 2.1 - p[2]), bar, box(p, [0, 0.66, -2.69], [0.78, 0.055, 0.09], 0.024), box(p, [0, 1.03, -2.705], [0.11, 0.016, 0.014], 0.008)); },
    rim: { n: 6, split: (r) => 0.01 + r * 0.12, w: () => 0.0135 }, caliper: '#55585c',
    seat: '#2c2b2d', stripe: '#7a6a4a', dashC: '#1f1f21', rows: 2,
  },

  hers: {
    front: 1.96, rear: -1.95, wf: 1.24, wr: -1.24, track: 0.735, R: 0.305, tyre: 0.1, arch: 0.35, belt: 0.62, soft: 0.15, up: 0.05, H: 1.6, width: 1.72,
    top: curve([[-1.96, 0.96], [-1.6, 0.97], [-0.5, 0.94], [0.6, 0.945], [1.0, 0.95], [1.4, 0.9], [1.75, 0.79], [1.97, 0.66]]),
    bot: curve([[-1.96, 0.34], [-1.6, 0.24], [0, 0.2], [1.5, 0.2], [1.97, 0.24]]),
    wide: curve([[-1.96, 0.75], [-1.6, 0.83], [-1.1, 0.862], [-0.3, 0.838], [0.6, 0.84], [1.24, 0.858], [1.7, 0.8], [1.97, 0.68]]),
    nose: 0.24, tail: 0.14,
    roof: curve([[-1.93, 1.0], [-1.72, 1.3], [-1.35, 1.455], [-0.5, 1.505], [0.05, 1.475], [0.4, 1.36], [0.8, 1.14], [1.12, 0.95]]),
    green: { y: 0.9, h: 0.6, w: [0.755, 0.56], z: [-1.95, 1.14], join: 0.045 },
    win: { a: [0.52, 1.06], top: 1.435, fw: [0.7, 0.52, 0.95, 0.38], back: { z: [-1.97, -1.6], y: [1.04, 1.37], w: [0.66, 0.46, 1, 0.35] }, lo: 0.025, hi: 0.12, side: [0.95, 0.42], c: [-1.42, -1.42], posts: [[-0.18, 0.04], [-1.0, 0.03]] },
    cabin: [-1.22, 0.98], dash: 0.78, door: { z: [0.82, -0.2], y: 0.29, framed: true, back: -1.02 }, mirrorX: 0.93,
    head: (q) => ellipsoid(rot(q, [0.58, 0.72, 1.7], 1, 0.6), [0.58, 0.72, 1.72], [0.15, 0.1, 0.14]),
    tailL: (q) => box(q, [0.67, 0.86, -1.86], [0.07, 0.16, 0.14], 0.04),
    ind: (q) => min(ellipsoid(q, [0.63, 0.53, 1.74], [0.06, 0.028, 0.1]), box(q, [0.68, 0.66, -1.86], [0.055, 0.025, 0.13], 0.02)),
    grille: (p) => min(box(p, [0, 0.4, 1.95], [0.48, 0.075, 0.16], 0.05), box(p, [0, 0.64, 2.0], [0.2, 0.022, 0.12], 0.02)),
    bars: none,
    trim: (p, q, body) => max(box(p, [0, 0.22, 1.72], [0.8, 0.016, 0.26], 0.012), body - 0.035),
    rim: { n: 7, split: () => 0, w: (r) => mix(0.026, 0.014, r / 0.305) }, caliper: '#777777',
    seat: '#cbbba6', stripe: null, dashC: '#3a3836', rows: 2,
  },
};

/** The parts of one car, as [name, make]: each can be made on its own, so several processes share a car. */
function car(id) {
  const c = CARS[id], parts = [], up = c.up, G = c.green, WIN = c.win, D = c.door, crownH = c.crown ?? 0.05, tuck = c.tuck ?? [0.42, 0.05];
  const topAt = (p) => c.top(p[2]) + crownH * (1 - (p[0] / 0.95) ** 2) - 0.035;
  const bodyD = (p) => {
    const ax = abs(p[0]), y = p[1], z = p[2], nx = ax / 0.95;
    const zf = c.front - c.nose * nx ** 2.6, zr = c.rear + c.tail * nx ** 3;
    let w = c.wide(z);
    // widest at the shoulder line; tucked in above it and below
    w -= y > c.belt ? tuck[0] * (y - c.belt) ** 2 + tuck[1] * smooth(0, 0.2, y - c.belt) : 0.3 * (c.belt - y) ** 2;
    // a crisp line along the side
    w += 0.012 * smooth(0.05, 0, abs(y - (c.belt + 0.08 + 0.02 * z))) - 0.02 * smooth(0.12, 0, abs(y - (c.belt - 0.16))) * smooth(1.2, 0.8, abs(z));
    let d = smax(ax - w, y - topAt(p), c.soft);
    d = smax(d, c.bot(z) - y, 0.06);
    const h = c.belt - 0.14;
    d = smax(d, z - zf + (y > h ? (y - h) * 0.18 : (h - y) * 0.1), c.soft);
    d = smax(d, zr - z + abs(y - c.belt - 0.16) * (c.rearRake ?? 0.16), c.soft);
    // wheel-arch lips
    for (const wz of [c.wf, c.wr]) {
      const r = Math.hypot(z - wz, y - c.R - 0.005);
      d = su(d, max(abs(r - c.arch - 0.02) - 0.02, ax - w - 0.016, 0.7 - ax, c.bot(z) - 0.01 - y), 0.05);
    }
    if (c.body) d = c.body(p, d, topAt(p));
    return d * 0.82;
  };
  const green = (p, grow = 0) => {
    const ax = abs(p[0]), y = p[1], z = p[2], t = clamp((y - G.y) / G.h);
    const w = mix(G.w[0], G.w[1], t ** 1.25) * (1 - (G.taper ?? 0.1) * smooth(-0.6, -2, z) - 0.05 * smooth(0.2, 1, z));
    let d = smax(ax - w, (y - (c.roof(z) - 0.05 * (ax / 0.6) ** 2 + 0.012)) * 0.72, G.soft ?? 0.09);
    d = smax(d, G.y - 0.1 - y, 0.02);
    d = smax(d, max(z - G.z[1], G.z[0] - z), c.bed ? 0.06 : 0.02);
    return d * 0.86 - grow;
  };
  // the openings: windscreen, back window, side windows (behind them: the cabin)
  const zfrAt = (y) => mix(WIN.a[1] - 0.1, WIN.a[0] - 0.12, clamp((y - WIN.side[0]) / WIN.side[1]));
  const fan = (w, y) => mix(w[0], w[1], clamp((y - w[2]) / w[3]));
  const sideGlass = (p) => {
    const ax = abs(p[0]), y = p[1], z = p[2];
    return max(c.top(z) + WIN.lo - y, y - (c.roof(z) - WIN.hi), z - zfrAt(y), mix(WIN.c[0], WIN.c[1], clamp((y - WIN.side[0]) / WIN.side[1])) - z, 0.36 - ax);
  };
  const glassAt = (p) => {
    const ax = abs(p[0]), y = p[1], z = p[2];
    let d = max(WIN.a[0] - 0.02 - z, ax - fan(WIN.fw, y), y - WIN.top, c.top(z) + 0.03 - y);
    const B = WIN.back;
    if (B) d = min(d, max(z - B.z[1], B.z[0] - z, ax - fan(B.w, y), y - B.y[1], B.y[0] - y));
    let s = sideGlass(p);
    for (const [pz, h] of WIN.posts) s = max(s, h - abs(z - pz));
    return min(d, s);
  };
  const add = (name, f, o) => parts.push([name, () => part(name, f, { ...o, cell: o.cell * (process.env.DRAFT ? 1.6 : 1) })]);
  const [cz0, cz1] = c.cabin;
  const cabin = (p) => min(max(green(p, -0.045), cz0 - p[2] - 0.02), box(p, [0, 0.62 + up, (cz0 + cz1) / 2], [0.7, 0.36, (cz1 - cz0) / 2], 0.08));
  const arches = (p) => {
    const ax = abs(p[0]);
    let d = 1;
    for (const wz of [c.wf, c.wr]) d = min(d, max(Math.hypot(p[2] - wz, p[1] - c.R - 0.005) - c.arch, (c.archIn ?? 0.5) - ax));
    return d;
  };
  const lampHead = (p) => c.head(mirror(p)), lampTail = (p) => c.tailL(mirror(p)), lampInd = (p) => c.ind(mirror(p));
  const lamps = (p) => min(lampHead(p), lampTail(p), lampInd(p)) - 0.004;
  const mirrorAt = (q) => { const mz = WIN.a[1] - 0.25, my = 1.0 + (c.mirrorY ?? 0); return su(ellipsoid(q, [c.mirrorX, my, mz - 0.01], [0.105, 0.058 + up * 0.09, 0.052]), limb(q, [0.82, my - 0.05, mz + 0.01], [c.mirrorX - 0.045, my - 0.015, mz], 0.018), 0.02); };
  const shell = (p) => {
    let d = su(bodyD(p), green(p), G.join);
    if (c.shell) d = c.shell(p, d);
    return su(d, mirrorAt(mirror(p)), 0.012);
  };
  const B = c.bed;
  const bed = B ? (p) => min(max(box(p, [0, B.y + 1, (B.z[0] + B.z[1]) / 2], [B.x, 1, (B.z[1] - B.z[0]) / 2], 0.03)), max(abs(p[2] - B.slot) - 0.018, 0.62 - p[1], p[1] - 1.5 + (abs(p[0]) > 0.4 ? 0 : 0))) : none;
  // the front doors: everything on the flank between two lines, its window frame where it has one, and its mirror
  const doorAt = (p) => {
    const q = mirror(p), y = p[1], z = p[2];
    const f = D.z[0] - (y - 0.6) * 0.12, r = D.z[1] + (y - 0.6) * 0.1;
    let d = max(z - f, r - z, D.y - y, 0.56 - q[0], y - c.top(z) - (D.framed ? 0.02 : 0.004) + (D.framed ? 0 : 0));
    if (D.framed) d = min(d, max(z - min(f, zfrAt(y) + 0.036), r + 0.012 - z, y - (c.roof(z) - WIN.hi + 0.036), c.top(z) - y, 0.36 - q[0]));
    return min(d, max(mirrorAt(q) - 0.012, 0.8 - q[0], c.top(z) - 0.02 - y));
  };
  const solid = (p) => {
    let d = shell(p);
    d = sub(d, cabin(p), 0.01);
    d = sub(d, max(glassAt(p), G.y - p[1]), 0.004);
    d = sub(d, arches(p), 0.006);
    d = sub(d, lamps(p), 0.004);
    d = sub(d, c.grille(p), 0.006);
    if (B) d = sub(d, bed(p), 0.008);
    return d;
  };
  const paint = (p) => max(solid(p), -doorAt(p));
  // the door carries a rest for the arm on its inner side
  const door = (p) => max(p[0] < 0.3 ? 1 : min(solid(p), max(box(p, [0.7, 0.63 + up, (D.z[0] + D.z[1]) / 2 - 0.05], [0.04, 0.028, 0.26], 0.02), 0.6 - p[0])), doorAt(p));
  const L = max(c.front, -c.rear) + 0.12, bounds = { min: [-1.16, 0.08, -L], max: [1.16, c.H, L] };
  const inCabin = (p) => cabin(p) < 0.02, inArch = (p) => arches(p) < 0.02 && abs(p[0]) < c.wide(p[2]) - 0.05;
  const cut = [[shell, (p) => max(glassAt(p), G.y - p[1])], [shell, doorAt], [shell, arches], [shell, lamps], [shell, c.grille], [cabin, (p) => max(glassAt(p), G.y - p[1])], [cabin, doorAt], ...(B ? [[shell, bed]] : [])];
  const skin = (p) => (inCabin(p) ? hex('#1c1b1d') : inArch(p) ? hex('#0c0c0d') : [1, 1, 1]);
  add('paint', paint, { ...bounds, cell: 0.019, tris: 12500, shine: 0.5, material: 'paint', aoDist: 0.12, normalEps: 0.007, crease: cut, colour: skin });
  add('door', door, { min: [0.3, 0.1, D.z[1] - 0.1], max: [1.18, c.H, D.z[0] + 0.2], cell: 0.0165, tris: 2300, shine: 0.5, material: 'paint', aoDist: 0.08, normalEps: 0.007, crease: cut, colour: (p) => (inCabin(p) || (p[0] < 0.76 && p[1] < c.top(p[2]) - 0.03) ? hex('#232326') : [1, 1, 1]) });
  const pane = (p) => shell(p) + 0.012, inPane = (p) => glassAt(p) < 0.03 && p[1] > G.y + 0.03 && green(p) > -0.035;
  const ofDoor = (p) => sideGlass(p) < 0.034 && p[2] > (WIN.posts[0]?.[0] ?? -9) && abs(p[0]) > 0.36 && p[2] < zfrAt(p[1]) + 0.034;
  add('glass', pane, { ...bounds, min: [-1, G.y - 0.02, -L], cell: 0.022, tris: 1000, material: 'glass', face: (p) => inPane(p) && !ofDoor(p), colour: () => [0.1, 0.12, 0.14] });
  add('pane', pane, { min: [0.3, G.y - 0.02, -1.4], max: [1, c.H, 1.4], cell: 0.022, tris: 260, material: 'glass', face: (p) => p[0] > 0 && inPane(p) && ofDoor(p), colour: () => [0.1, 0.12, 0.14] });

  // black trim: grille, splitter, sills, cladding, the bed's lining
  const bars = c.bars ?? ((p) => 0.006 - abs(((p[1] * 100) % 4.4) / 100 - 0.022));
  const trim = (p) => {
    const body = bodyD(p), g = c.grille(p);
    let d = max(body + 0.05, min(g - 0.03, box(p, [0, 0.3 + up * 0.5, 0], [2, 0.12, 0.96], 0.01)), -cabin(p) + 0.01);
    d = min(d, max(g - 0.004, body + 0.022, bars(p)));
    if (c.trim) d = min(d, c.trim(p, mirror(p), body));
    if (c.clad) d = min(d, max(body - 0.012, -body - 0.03, c.clad(p, c), -arches(p) - 0.004, -g, -lamps(p)));
    if (B) d = min(d, box(mirror(p), [0.42, 0.5, -0.1], [0.05, 0.07, 2.3], 0.02), limb(p, [-0.7, c.R, c.wr], [0.7, c.R, c.wr], 0.05), ellipsoid(p, [0.05, c.R, c.wr], [0.14, 0.13, 0.13]), limb(p, [-0.7, c.R, c.wf], [0.7, c.R, c.wf], 0.045)); // the ladder underneath and the axles
    if (B) d = min(d, max(abs(bed(p) - 0.002) - 0.008, p[1] - c.top(p[2]) + 0.012, B.y - 0.02 - p[1], p[2] - B.z[1] - 0.02));
    return d;
  };
  add('trim', trim, { min: [-1.02, 0.1, -L], max: [1.02, c.H, L], cell: 0.0165, tris: 4600, material: 'trim', colour: () => hex(DARK) });
  if (c.chrome) add('chrome', (p) => c.chrome(p, mirror(p), bodyD(p)), { min: [-0.95, 0.2, -L], max: [0.95, c.H, L], cell: 0.014, tris: 1500, material: 'metal', colour: () => CHROME });
  const lamp = (name, f, tris) => add(name, (p) => max(f(p), bodyD(p) + 0.006), { min: [-1, 0.36, -L], max: [1, 1.3, L], cell: 0.0115, tris, material: 'lamp', colour: () => [1, 1, 1] });
  lamp('head', lampHead, 800); lamp('tail', lampTail, 800); lamp('ind', lampInd, 500);

  // the cabin: seats, dashboard, console
  const sz = c.dash - 0.84;
  const inside = (p0) => {
    const p = [p0[0], p0[1] - up, p0[2]], q = mirror(p);
    const seat = (zz) => {
      let s = box(q, [0.37, 0.37, zz], [0.235, 0.085, 0.25], 0.06);
      const r = rot(q, [0.37, 0.4, zz - 0.24], 0, id === 'lambo' ? -0.5 : -0.33);
      s = su(s, box(r, [0.37, 0.72, zz - 0.24], [0.225, 0.32, 0.075], 0.06), 0.05);
      s = su(s, su(limb(r, [0.56, 0.5, zz - 0.18], [0.55, 0.86, zz - 0.19], 0.04), limb(r, [0.18, 0.5, zz - 0.18], [0.19, 0.86, zz - 0.19], 0.04), 0.01), 0.04);
      return su(s, box(r, [0.37, 1.0, zz - 0.235], [0.12, 0.075, 0.05], 0.04), 0.05);
    };
    let d = seat(sz);
    if (c.rows > 1) { const z2 = sz - (c.bed ? 0.68 : 0.86); d = min(d, box(q, [0.3, 0.42, z2], [0.34, 0.09, 0.22], 0.06), box(rot(q, [0.3, 0.5, z2 - 0.2], 0, c.bed ? -0.1 : -0.25), [0.3, 0.76, z2 - 0.2], [0.35, 0.28, 0.06], 0.05)); }
    // dashboard with its hood over the dials
    let dash = box(p, [0, 0.86, c.dash + 0.17], [0.72, 0.075, 0.18], 0.06);
    dash = su(dash, box(p, [0, 0.72, c.dash + 0.2], [0.7, 0.14, 0.14], 0.06), 0.05);
    dash = su(dash, box(p, [0.37, 0.93, c.dash + 0.08], [0.17, 0.035, 0.1], 0.03), 0.03);
    dash = sub(dash, box(p, [0.37, 0.905, c.dash - 0.02], [0.135, 0.038, 0.03], 0.02), 0.01);
    dash = sub(dash, box(p, [0, 0.86, c.dash - 0.02], [0.115, 0.055, 0.02], 0.012), 0.008);
    d = min(d, dash);
    let con = box(p, [0, 0.42, c.dash - 0.54], [0.095, 0.12, 0.55], 0.04);
    con = su(con, limb(p, [0, 0.52, c.dash - 0.4], [0, 0.63, c.dash - 0.42], 0.012), 0.02);
    con = su(con, ellipsoid(p, [0, 0.65, c.dash - 0.422], [0.025, 0.028, 0.025]), 0.005);
    d = min(d, con, box(p, [0, 0.27, (cz0 + cz1) / 2], [0.72, 0.03, (cz1 - cz0) / 2], 0.01));
    return max(d, shell(p0) + 0.03, cz0 - p0[2] - 0.02, -doorAt(p0) - 0.2);
  };
  const seatC = hex(c.seat), dashC = hex(c.dashC);
  add('inside', inside, { min: [-0.8, 0.12, cz0 - 0.05], max: [0.8, c.H, c.dash + 0.45], cell: 0.0195, tris: 5200, material: 'trim', aoDist: 0.1, colour: (p) => { const y = p[1] - up, seat = p[2] < c.dash - 0.35 && abs(abs(p[0]) - 0.36) < 0.27 && y > 0.32; return c.stripe && seat && abs(abs(abs(p[0]) - 0.37) - 0.1) < 0.012 ? hex(c.stripe) : seat ? seatC : dashC; } });

  // the steering wheel (centred, facing the driver) and a road wheel (centred, axle along x)
  const wheelRim = (p) => {
    let d = Math.hypot(Math.hypot(p[0], p[1]) - 0.17, p[2]) - 0.0145;
    d = su(d, limb(p, [-0.16, 0, 0.004], [0.16, 0, 0.004], 0.015, 0.015, [1, 1.2, 0.6]), 0.015);
    d = su(d, limb(p, [0, 0, 0.006], [0, -0.16, 0.002], 0.016, 0.016, [1.3, 1, 0.6]), 0.015);
    return su(d, ellipsoid(p, [0, 0, 0.008], [0.055, 0.052, 0.026]), 0.02);
  };
  add('steer', wheelRim, { min: [-0.2, -0.2, -0.05], max: [0.2, 0.2, 0.06], cell: 0.0095, tris: 700, material: 'trim', aoDist: 0.03, colour: () => hex('#1a1a1c') });
  const R = c.R, T = c.tyre, rough = c.rows > 1 && id !== 'hers';
  // the tyre, and the brake that stands still behind the spokes
  const brake = (p) => { const r = Math.hypot(p[1], p[2]), a = Math.atan2(p[1], p[2]); return min(max(r - R * 0.52, abs(p[0] - T * 0.25) - 0.009), max(abs(r - R * 0.47) - 0.04, abs(p[0] - T * 0.25) - 0.035, abs(a - 0.6) - 0.42)); };
  const tyre = (p) => {
    const r = Math.hypot(p[1], p[2]), q = [abs(p[0]) - T + 0.035, abs(r - (R + R * 0.72) / 2) - (R - R * 0.72) / 2 + 0.035];
    const d = Math.hypot(max(q[0], 0), max(q[1], 0)) + min(max(q[0], q[1]), 0) - 0.035, a = Math.atan2(p[1], p[2]);
    return min(brake(p), d + (rough ? 0.007 : 0.0035) * smooth(R - 0.012, R, r) * (Math.sin(a * (rough ? 40 : 64) + abs(p[0]) * 26) > 0.3 ? 1 : 0));
  };
  const rim = (p) => {
    const r = Math.hypot(p[1], p[2]), a = Math.atan2(p[1], p[2]), seg = (Math.PI * 2) / c.rim.n;
    let d = max(abs(r - R * 0.715) - 0.012, abs(p[0]) - T + 0.012);
    const b = abs(((a + Math.PI * 4) % seg) - seg / 2), across = abs(b * r - c.rim.split(r)) - c.rim.w(r), face = T - 0.03 - 0.03 * (1 - r / R);
    d = min(d, max(across, abs(p[0] - face) - 0.013, r - R * 0.72) * 0.8);
    return su(d, max(r - 0.062, abs(p[0] - face - 0.004) - 0.016), 0.02);
  };
  const wb = { min: [-T - 0.02, -R - 0.02, -R - 0.02], max: [T + 0.02, R + 0.02, R + 0.02] };
  const isCal = (p) => { const r = Math.hypot(p[1], p[2]); return r < R * 0.6 && abs(p[0] - T * 0.25) > 0.012; };
  add('tyre', tyre, { ...wb, cell: 0.0125, tris: 1900, material: 'trim', aoDist: 0.02, colour: (p) => { const r = Math.hypot(p[1], p[2]); return isCal(p) ? hex(c.caliper) : r < R * 0.6 ? hex('#6b6d70') : r > R - 0.012 ? hex('#141414') : hex('#1b1b1b'); } });
  add('rim', rim, { ...wb, cell: 0.0095, tris: 2400, material: 'metal', aoDist: 0.04, colour: () => [1, 1, 1] });
  return parts;
}

const [only, piece] = process.argv.slice(2), JOBS = Number(process.env.JOBS || 6), HEAVY = ['paint', 'inside', 'trim', 'door', 'tyre', 'head'];
const child = (args) => new Promise((ok, no) => spawn(process.execPath, [process.argv[1], ...args], { stdio: 'inherit' }).on('exit', (k) => (k ? no(new Error(`${args.join(' ')} failed`)) : ok())));
if (piece) {
  // one share of a car: `file:name,name`
  const at = piece.lastIndexOf(':'), names = piece.slice(at + 1).split(',');
  fs.writeFileSync(piece.slice(0, at), serialize(car(only).filter(([n]) => names.includes(n)).map(([, make]) => make())));
} else {
  const ids = only ? only.split(',') : Object.keys(CARS), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cars-')), jobs = [], t0 = Date.now();
  for (const id of ids) {
    // the heavy parts alone, the small ones together
    const names = car(id).map(([n]) => n), shares = [...HEAVY.filter((n) => names.includes(n)).map((n) => [n]), names.filter((n) => !HEAVY.includes(n))];
    shares.forEach((l, i) => jobs.push({ id, i, l }));
  }
  const queue = [...jobs];
  await Promise.all(Array.from({ length: JOBS }, async () => { for (let j = queue.shift(); j; j = queue.shift()) await child([j.id, `${path.join(dir, `${j.id}-${j.i}`)}:${j.l.join(',')}`]); }));
  for (const id of ids) {
    const c = CARS[id], made = jobs.filter((j) => j.id === id).flatMap((j) => deserialize(fs.readFileSync(path.join(dir, `${id}-${j.i}`)))), parts = car(id).map(([n]) => made.find((p) => p.name === n)), f = `src/game/winter/assets/car-${id}.js`;
    const spec = { front: c.front, rear: c.rear, wf: c.wf, wr: c.wr, track: c.track, R: c.R, dash: c.dash, up: c.up, width: c.width, hinge: [c.wide(c.door.z[0]) - 0.04, 0.6 + c.up, c.door.z[0]], lift: Boolean(c.door.up) };
    fs.writeFileSync(f, `// Generated by scripts/winter/sculpt-cars.mjs (original sculpt). Do not edit.\nexport const SPEC = ${JSON.stringify(spec)};\nexport default ${JSON.stringify(pack(parts))};\n`);
    console.log(id, parts.map((p) => `${p.name} ${p.idx.length / 3}`).join(', '), `${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
  }
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
}
