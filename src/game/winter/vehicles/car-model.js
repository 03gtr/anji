/** A car you can see: the sculpted body on its springs, two doors that open, four turning wheels, lamps, glass and a real cabin. */
import { Group, Mesh, Vector3 } from 'three';
import { unpack } from '../engine/meshpack.js';
import { createCockpit } from './cockpit.js';
import { lampMaterial, paintMaterial, trimMaterial, windowMaterial } from '../engine/materials.js';
import { INFO, RIMS, SEAMS, colourOf } from './fleet.js';

/** Where the panel gaps run: doors [front, back, back of the second door], sill, the bonnet's edges (cowl, nose, hood), the boot. */
const LINES = {
  zefiro: { sideX: 0.72, belt: 0.955, sill: 0.265, door: [0.86, -0.52, null], cowl: 1.0, nose: 2.14, hood: 0.7, hoodY: 0.7, deck: -1.92 },
  gtr: { sideX: 0.72, belt: 0.96, sill: 0.275, door: [0.84, -0.54, null], cowl: 1.02, nose: 2.1, hood: 0.7, hoodY: 0.74, deck: -1.95 },
  lambo: { sideX: 0.72, belt: 0.79, sill: 0.2, door: [0.9, -0.44, null], cowl: 1.42, nose: 2.0, hood: 0.52, hoodY: 0.44, deck: -9 },
  rav4: { sideX: 0.7, belt: 1.05, sill: 0.45, door: [0.98, -0.16, -1.1], cowl: 1.2, nose: 2.1, hood: 0.72, hoodY: 0.86, deck: -9 },
  hilux: { sideX: 0.7, belt: 1.17, sill: 0.57, door: [1.05, 0, -0.86], cowl: 1.24, nose: 2.42, hood: 0.72, hoodY: 0.98, deck: -9 },
  navara: { sideX: 0.7, belt: 1.15, sill: 0.57, door: [1.03, -0.02, -0.88], cowl: 1.22, nose: 2.36, hood: 0.72, hoodY: 0.94, deck: -9 },
  hers: { sideX: 0.66, belt: 0.945, sill: 0.28, door: [0.82, -0.2, -1.02], cowl: 1.05, nose: 1.72, hood: 0.62, hoodY: 0.7, deck: -9 },
};
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/** look: { rim, seam } from fleet.js. */
export function createCarModel(id, { SPEC, default: pack }, { tier = 'balanced', colour = null, look = {}, shadows = true } = {}) {
  const parts = unpack(pack);
  const root = new Group();
  const body = new Group();
  root.name = id;
  root.add(body);
  let tint = colour ?? colourOf(id), dress = { rim: INFO[id].rim, seam: INFO[id].seam, ...look };
  const paint = paintMaterial(tier, tint, { id, ...LINES[id] });
  const trim = trimMaterial(tier), metal = trimMaterial(tier, true), rims = trimMaterial(tier, true), glass = windowMaterial();
  const lamps = { head: lampMaterial(tier, '#76818a', '#fff1d6'), tail: lampMaterial(tier, '#5a0b10', '#ff1a1a'), ind: lampMaterial(tier, '#8a5316', '#ff9a1f') };
  const indL = lamps.ind, indR = lampMaterial(tier, '#8a5316', '#ff9a1f');
  const still = ['glass', 'pane', 'head', 'tail', 'inside', 'steer', 'chrome'];
  const add = (name, mat, to = body) => {
    const m = new Mesh(parts.get(name).geometry, mat);
    m.castShadow = shadows && !still.includes(name);
    m.receiveShadow = shadows && name !== 'glass' && name !== 'pane';
    m.name = name;
    to.add(m);
    return m;
  };
  add('paint', paint); add('trim', trim); add('inside', trim); add('head', lamps.head); add('tail', lamps.tail);
  if (parts.has('chrome')) add('chrome', metal);
  // the indicators are one sculpted part: drawn once for each side
  const ind = parts.get('ind').geometry;
  const sideOf = (k) => {
    const g = ind.clone();
    const src = ind.index.array, P = ind.attributes.position, keep = [];
    for (let t = 0; t < src.length; t += 3) if (P.getX(src[t]) * k > 0) keep.push(src[t], src[t + 1], src[t + 2]);
    g.setIndex(keep);
    return g;
  };
  const il = new Mesh(sideOf(1), indL), ir = new Mesh(sideOf(-1), indR);
  body.add(il, ir);
  ind.dispose();
  add('glass', glass).renderOrder = 5;
  // the doors: sculpted once for the left, mirrored for the right, each hung on its hinge
  const [hx, hy, hz] = SPEC.hinge, doors = {};
  for (const [name, s] of [['driver', 1], ['front', -1]]) {
    const side = new Group(), hinge = new Group();
    side.scale.x = s;
    hinge.position.set(hx, hy, hz);
    side.add(hinge); body.add(side);
    const d = add('door', paint, hinge), w = add('pane', glass, hinge);
    d.position.set(-hx, -hy, -hz); w.position.copy(d.position); w.renderOrder = 5;
    doors[name] = { hinge, at: 0, to: 0 };
  }
  const steer = new Group();
  steer.position.set(0.37, 0.86 + SPEC.up, SPEC.dash - 0.13);
  steer.rotation.x = -0.42;
  add('steer', trim, steer);
  body.add(steer);
  const wheels = [];
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const hub = new Group(), spin = new Group();
    hub.position.set(x * SPEC.track, SPEC.R, z > 0 ? SPEC.wf : SPEC.wr);
    const flip = new Group();
    flip.rotation.y = x > 0 ? 0 : Math.PI;
    flip.add(new Mesh(parts.get('tyre').geometry, trim), new Mesh(parts.get('rim').geometry, rims));
    flip.children.forEach((m) => ((m.castShadow = shadows), (m.receiveShadow = shadows)));
    spin.add(flip);
    hub.add(spin);
    root.add(hub);
    wheels.push({ hub, spin, front: z > 0, side: x });
  }
  const shell = [...body.children];
  let inside = null;
  const setLook = (l) => { dress = { ...dress, ...l }; rims.color.set((RIMS[dress.rim] ?? RIMS.dark)[0]); inside?.seam((SEAMS[dress.seam] ?? SEAMS.red)[0]); };
  setLook({});
  const swing = (d) => { const a = d.at * d.at * (3 - 2 * d.at); if (SPEC.lift) d.hinge.rotation.set(1.02 * a, 0, -0.16 * a); else d.hinge.rotation.y = -1.08 * a; };
  return {
    id, root, body, spec: SPEC, wheels, steer, paint, doors,
    setColour(c) { tint = c; paint.userData.paint.set(c); inside?.colour(c); },
    setLook,
    /** 'driver' | 'front': 0 shut … 1 wide open; `now` skips the swing. */
    door(which, to, now = false) { const d = doors[which]; d.to = to; if (now) (d.at = to), swing(d); },
    /** Doors on their hinges. Costs nothing while they are still. */
    update(dt) { for (const d of [doors.driver, doors.front]) if (d.at !== d.to) { d.at = Math.abs(d.to - d.at) < 0.004 ? d.to : damp(d.at, d.to, 5.5, dt); swing(d); } },
    /** The driver's own view: the outside goes, the cabin comes. Built the first time it is asked for. */
    cabin(on) {
      if (!on && !inside) return null;
      inside ??= (() => { const k = createCockpit(id, { colour: tint, seam: (SEAMS[dress.seam] ?? SEAMS.red)[0], eye: new Vector3(0.37, (id === 'hers' ? 1.15 : id === 'lambo' ? 1.06 : 1.12) + SPEC.up, SPEC.dash - 0.72) }); body.add(k.root); return k; })();
      if (inside.visible !== on) { inside.visible = on; for (const o of shell) o.visible = !on; }
      return inside;
    },
    /** { head, tail, brake, left, right, reverse } 0…1 */
    lights({ head = 0, brake = 0, left = 0, right = 0 } = {}) {
      lamps.head.userData.lit = head * 3.2;
      lamps.tail.userData.lit = head * 0.55 + brake * 2.4;
      indL.userData.lit = left * 2.6;
      indR.userData.lit = right * 2.6;
    },
    dispose() {
      inside?.dispose();
      root.removeFromParent();
      root.traverse((o) => { o.geometry?.dispose(); });
      for (const m of [paint, trim, metal, rims, glass, lamps.head, lamps.tail, indL, indR]) m.dispose();
    },
  };
}
