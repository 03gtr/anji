/** What the driver sees: a dashboard with gauges that work, a wheel that turns, a bonnet ahead and a mirror overhead. Shown instead of the car's outside in cockpit view. */
import { COCKPIT } from './fleet.js';
import { BoxGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, Shape, ExtrudeGeometry, SRGBColorSpace, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';

const UP = new Vector3(0, 1, 0), V = new Vector3();
/** A long soft bar across the car: a profile in (z, y) pulled along x, bowed a little forward at the middle. */
function across(points, width, bow = 0) {
  const s = new Shape(points.map(([z, y]) => new Vector2(z, y)));
  const g = new ExtrudeGeometry(s, { depth: width, steps: 14, bevelEnabled: false });
  g.rotateY(-Math.PI / 2); g.translate(width / 2, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getX(i) / (width / 2); p.setZ(i, p.getZ(i) * 1 + bow * (1 - k * k)); }
  g.computeVertexNormals();
  return g;
}
/** eye: where the driver's eyes are in the car's frame. */
export function createCockpit(id, { colour, eye, seam: stitch = '#c23a2e' }) {
  const T = COCKPIT[id] ?? COCKPIT.hers, root = new Group(), trash = [];
  const keep = (x) => (trash.push(x), x);
  const mat = (color, o = {}) => keep(new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.1, ...o }));
  const dash = mat(T.dash), low = mat(T.low), seam = mat(stitch), metal = keep(new MeshStandardMaterial({ color: '#aeb4bb', metalness: 0.8, roughness: 0.3 }));
  const paint = keep(new MeshStandardMaterial({ color: colour, metalness: 0.42, roughness: 0.3 }));
  const roof = mat('#4a4844');
  const add = (geo, m, x = 0, y = 0, z = 0, to = root) => { const o = new Mesh(keep(geo), m); o.position.set(x, y, z); to.add(o); return o; };
  root.position.copy(eye);
  const w = T.w, X = -eye.x; // the car's middle line, seen from the driver
  // the dashboard: a padded brow, a face, a lower shelf
  add(across([[0.52, -0.62], [0.5, -0.44], [0.55, -0.31], [0.63, -0.255], [0.8, -0.235], [1.15, -0.25], [1.15, -0.62]], w, 0.06), dash, X, 0, 0);
  add(across([[0.44, -0.8], [0.44, -0.62], [0.54, -0.6], [1.0, -0.6], [1.0, -0.8]], w, 0.04), low, X, 0, 0);
  add(across([[0.512, -0.45], [0.5, -0.443], [0.512, -0.436]], w - 0.02, 0.062), seam, X, 0, 0);
  // the hood over the gauges
  const brow = add(new CylinderGeometry(0.172, 0.178, 0.15, 28, 1, true, Math.PI * 0.5, Math.PI), keep(new MeshLambertMaterial({ color: T.dash, emissive: T.dash, emissiveIntensity: 0.1, side: 2 })), 0, -0.262, 0.575); brow.rotation.set(Math.PI / 2, 0, 0); brow.scale.set(1.16, 1, 0.66);
  // gauges, drawn
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d'), tex = keep(new CanvasTexture(c)); tex.colorSpace = SRGBColorSpace;
  const face = add(new PlaneGeometry(0.3, 0.15), keep(new MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })), 0, -0.258, 0.625); face.rotation.set(-0.3, Math.PI, 0, 'YXZ');
  // the middle: screen and vents
  for (const vx of [X - 0.13, X + 0.13]) for (let i = 0; i < 4; i++) add(new BoxGeometry(0.19, 0.005, 0.02), low, vx, -0.33 - i * 0.02, 0.553);
  add(new BoxGeometry(0.26, 0.11, 0.012), mat('#0c1118', { emissive: '#23405e', emissiveIntensity: 0.55 }), X, -0.5, 0.535);
  for (const k of [-0.09, 0, 0.09]) { const o = add(new CylinderGeometry(0.019, 0.021, 0.022, 18), metal, X + k, -0.585, 0.52); o.rotation.x = Math.PI / 2; }
  // the wheel turns about its own axis
  const column = new Group(); column.position.set(0, -0.306, 0.405); column.rotation.x = 0.36; root.add(column);
  const wheel = new Group(); column.add(wheel);
  add(new TorusGeometry(0.176, 0.0165, 12, 48), low, 0, 0, 0, wheel);
  add(new SphereGeometry(0.054, 20, 12), dash, 0, 0, 0.012, wheel).scale.set(1.15, 0.9, 0.42);
  for (const a of [0, Math.PI, -Math.PI / 2]) { const s = add(new BoxGeometry(0.135, 0.032, 0.013), a === -Math.PI / 2 ? dash : metal, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.006, wheel); s.rotation.z = a; }
  for (const a of [0.45, Math.PI - 0.45]) { const s = add(new TorusGeometry(0.176, 0.0171, 10, 3, 0.05), seam, 0, 0, 0, wheel); s.rotation.z = a - 0.025; }
  // pillars, the edge of the roof, the doors
  const bar = (a, b, t, m) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), o = add(new BoxGeometry(t[0], l, t[1]), m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.quaternion.setFromUnitVectors(UP, V.set(...d).normalize()); return o; };
  for (const s of [-1, 1]) {
    const ex = X + s * (w / 2 - 0.02);
    bar([ex, -0.27, 1.1], [X + s * (w / 2 - 0.15), 0.27, 0.26], [0.075, 0.05], roof);
    add(new BoxGeometry(0.07, 0.4, 1.7), low, ex + s * 0.03, -0.48, -0.1);
    add(new BoxGeometry(0.006, 0.006, 1.7), seam, ex - s * 0.006, -0.29, -0.1);
    bar([X + s * (w / 2 - 0.14), 0.29, 0.28], [X + s * (w / 2 - 0.14), 0.27, -0.8], [0.07, 0.07], roof);
    // door mirrors
    const m = add(new SphereGeometry(0.1, 18, 12), paint, ex + s * 0.17, -0.21, 0.72); m.scale.set(1.05, 0.68, 0.5);
    const g = add(new CircleGeometry(0.085, 28), keep(new MeshStandardMaterial({ color: '#9fb2c4', metalness: 1, roughness: 0.08 })), ex + s * 0.17, -0.21, 0.668); g.rotation.y = Math.PI; g.scale.set(1.08, 0.66, 1);
  }
  add(new BoxGeometry(w - 0.24, 0.05, 1.3), roof, X, 0.33, -0.36);
  const vis = add(new BoxGeometry(w - 0.26, 0.05, 0.07), roof, X, 0.29, 0.27); vis.rotation.x = 0.4;
  add(new BoxGeometry(0.22, 0.058, 0.016), low, X, 0.205, 0.33); const mir = add(new PlaneGeometry(0.206, 0.046), keep(new MeshStandardMaterial({ color: '#a9b8c6', metalness: 1, roughness: 0.1 })), X, 0.205, 0.321); mir.rotation.y = Math.PI;
  // the bonnet, bowed, with the raised middle of a big engine on his
  const bonnet = (width, x0, lift, m) => {
    const b = new PlaneGeometry(width, 1.3, Math.max(4, Math.round(width * 14)), 12); b.rotateX(-Math.PI / 2);
    const p = b.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + x0) / (w / 2), v = Math.max(0, p.getZ(i) / 1.3 + 0.5); const a = Math.abs(u), bulge = T.stripes ? T.bulge * (1 - Math.min(1, a / 0.42) ** 6) : T.ridge ? T.bulge * Math.exp(-(((a - 0.52 + 0.18 * v) / 0.1) ** 2)) : T.bulge * (1 - u * u); p.setY(i, lift + bulge - 0.07 * u ** 4 - (T.fall ?? 0.15) * v ** 2.2); }
    b.computeVertexNormals();
    add(b, m, X + x0, T.y, 1.78);
  };
  bonnet(w - 0.02, 0, 0, paint);
  if (T.stripes) for (const s of [-0.17, 0.17]) bonnet(0.12, s, 0.004, low);
  root.visible = false;
  let shownV = -1, shownR = -1, shownG = null;
  function gauges(d, lit) {
    const v = Math.round(Math.abs(d.v) * 3.6), r = Math.round((d.rpm ?? 0) / 70), gear = d.v < -0.3 ? 'R' : String(d.gear ?? 1);
    if (v === shownV && r === shownR && gear === shownG) return;
    shownV = v; shownR = r; shownG = gear;
    x.fillStyle = '#07090d'; x.fillRect(0, 0, 512, 256);
    const dial = (cx, k, marks, red) => {
      x.save(); x.translate(cx, 132); x.lineCap = 'round';
      x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 106, 0, 7); x.stroke();
      for (let i = 0; i <= marks; i++) { const a = -2.36 + (i / marks) * 4.72; x.strokeStyle = i / marks > red ? T.needle : T.dial; x.lineWidth = 5; x.beginPath(); x.moveTo(Math.sin(a) * 84, -Math.cos(a) * 84); x.lineTo(Math.sin(a) * 98, -Math.cos(a) * 98); x.stroke(); }
      const a = -2.36 + Math.min(1, k) * 4.72; x.strokeStyle = T.needle; x.lineWidth = 6; x.beginPath(); x.moveTo(-Math.sin(a) * 14, Math.cos(a) * 14); x.lineTo(Math.sin(a) * 78, -Math.cos(a) * 78); x.stroke(); x.fillStyle = '#1c2027'; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill();
      x.restore();
    };
    const most = Math.ceil(((d.spec?.red ?? 6500) + 900) / 1000); dial(128, (d.rpm ?? 0) / (most * 1000), most, (d.spec?.red ?? 6500) / (most * 1000) - 0.01); dial(384, v / T.most, Math.round(T.most / 20), 2);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '600 40px system-ui, sans-serif'; x.fillText(String(v), 384, 214); x.font = '600 34px system-ui, sans-serif'; x.fillStyle = T.dial; x.fillText(gear, 128, 212);
    tex.needsUpdate = true;
    void lit;
  }
  return {
    root,
    set visible(v) { root.visible = v; },
    get visible() { return root.visible; },
    /** night 0…1 lights the cabin a little, the way dials do. */
    update(d, night = 0) { wheel.rotation.z = d.steer * 3.6; gauges(d, night); const e = 0.1 + 0.16 * night; dash.emissiveIntensity = low.emissiveIntensity = roof.emissiveIntensity = e * 0.7; },
    colour(c) { paint.color.set(c); },
    seam(c) { seam.color.set(c); seam.emissive.set(c); },
    dispose() { root.removeFromParent(); for (const t of trash) t.dispose(); },
  };
}
