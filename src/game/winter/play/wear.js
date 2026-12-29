/** Things to wear that playing has opened. They hang on the body, over whatever a chapter dresses it in, and stay out of the chapters themselves. */
import { Group, Mesh, MeshStandardMaterial, SphereGeometry, CylinderGeometry, TorusGeometry, ConeGeometry, CircleGeometry, BoxGeometry } from 'three';

const mat = (color, o = {}) => new MeshStandardMaterial({ color, roughness: 0.9, ...o });
const M = (geo, m, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => { const o = new Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); return o; };
/** Each: the bone it hangs on, and what it is made of, in that bone's frame (y up, z ahead; metres); `at` and `k` seat the whole of it. */
export const WEAR = {
  scarf: { bone: 'neck', make: () => { const r = mat('#b3262d'); return [M(new TorusGeometry(0.082, 0.032, 8, 18), r, [0, 0.03, 0.005], [Math.PI / 2, 0, 0], [1, 1.1, 1.25]), M(new BoxGeometry(0.07, 0.26, 0.025), r, [0.05, -0.1, 0.125], [-0.12, 0, 0.08])]; } },
  beanie: { bone: 'head', at: [0, -0.046, 0], k: 0.98, make: () => { const w = mat('#2d57c4'), t = mat('#e8edf6'); return [M(new SphereGeometry(0.122, 16, 10, 0, 6.2832, 0, Math.PI / 2), w, [0, 0.135, -0.008], [-0.1, 0, 0], [1, 1.05, 1.1]), M(new TorusGeometry(0.119, 0.017, 8, 20), t, [0, 0.139, -0.008], [Math.PI / 2 - 0.1, 0, 0], [1, 1.1, 1]), M(new SphereGeometry(0.034, 10, 8), t, [0, 0.275, -0.02])]; } },
  santa: { bone: 'head', at: [0, -0.046, 0], k: 0.98, make: () => { const r = mat('#b3262d'), t = mat('#f4f6fb'); return [M(new SphereGeometry(0.121, 16, 9, 0, 6.2832, 0, Math.PI / 2), r, [0, 0.135, -0.008], [-0.1, 0, 0], [1, 1, 1.1]), M(new ConeGeometry(0.118, 0.27, 16), r, [0, 0.26, -0.03], [-0.28, 0, 0.12]), M(new TorusGeometry(0.119, 0.024, 8, 20), t, [0, 0.139, -0.008], [Math.PI / 2 - 0.1, 0, 0], [1, 1.1, 1]), M(new SphereGeometry(0.036, 10, 8), t, [-0.02, 0.395, -0.07])]; } },
  crown: { bone: 'head', at: [0, -0.058, 0], k: 0.95, make: () => { const i = mat('#bfe0ff', { roughness: 0.15, metalness: 0.1, emissive: '#3d6b9a', emissiveIntensity: 0.35 }), l = [M(new TorusGeometry(0.112, 0.011, 8, 20), i, [0, 0.185, -0.008], [Math.PI / 2 - 0.1, 0, 0], [1, 1.1, 1])]; for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; l.push(M(new ConeGeometry(0.017, k % 2 ? 0.075 : 0.11, 5), i, [Math.sin(a) * 0.112, 0.235, Math.cos(a) * 0.122 - 0.008])); } return l; } },
  lantern: { bone: 'hips', at: [-0.035, -0.02, 0.115], make: () => { const d = mat('#2a2522', { roughness: 0.6 }); return [M(new CylinderGeometry(0.035, 0.035, 0.075, 8), mat('#ffd38a', { emissive: '#ffb454', emissiveIntensity: 1.6 }), [0.2, -0.1, 0.03]), M(new CylinderGeometry(0.02, 0.043, 0.02, 8), d, [0.2, -0.055, 0.03]), M(new CylinderGeometry(0.043, 0.043, 0.012, 8), d, [0.2, -0.142, 0.03]), M(new TorusGeometry(0.02, 0.004, 6, 12), d, [0.2, -0.032, 0.03])]; } },
  wings: { bone: 'chest', make: () => { const p = mat('#f4efe2', { side: 2 }), l = []; for (const s of [1, -1]) for (const [y, r, a] of [[0.15, 0.21, 0.5], [0.0, 0.16, -0.25]]) l.push(M(new CircleGeometry(r, 5), p, [s * (0.1 + r * 0.7), y, -0.165], [0, s * 0.35, s * a], [1, 0.62, 1])); return l; } },
};
export function addWear(g) {
  const on = new Map();
  const off = (id) => { for (const x of on.get(id) ?? []) { x.removeFromParent(); x.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); } on.delete(id); };
  /** Dresses somebody as their own notebook says. In a chapter everybody is as the chapter wants them. */
  g.dressUp = (id) => {
    off(id); const a = g.actors[id]; if (!['ryan', 'anji'].includes(id) || a?.kind !== 'human' || !g.freeOn || (g.duo?.on && id !== g.who)) return; // what the other one wears is on their own device
    on.set(id, Object.values(g.w.grow?.[id]?.wear ?? {}).filter((k) => Object.hasOwn(WEAR, k)).map((k) => { const w = WEAR[k], G = new Group(); G.add(...w.make()); if (w.at) G.position.set(...w.at); G.scale.setScalar(w.k ?? 1); G.traverse((o) => { o.castShadow = Boolean(o.isMesh) && g.stage.spec.shadows; }); a.h.bone(w.bone).add(G); return G; }));
  };
  let was = null; g.each(() => { const k = `${g.freeOn}${g.duo?.on ?? false}${g.who}`; if (k === was) return; was = k; for (const id of ['ryan', 'anji']) g.dressUp(id); });
  const dispose = g.dispose; g.dispose = () => { for (const id of [...on.keys()]) off(id); dispose?.(); };
}
