/** What both phones have: the pictures she and he took, and the face beside a name. */
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';
import { esc } from '../../ui/dom.js';
import { num } from './hud.js';
import { MAX_SHOTS } from '../play/photo.js';

export function addApps(g) {
  const faces = new Map(), v = new Vector3(), f = new Vector3();
  let studio = null;
  /**
   * The face of somebody of the game, taken once from their own model: a data address of a small picture, or '' where it
   * cannot be drawn. The model stands in a small lit room for the length of one drawing and goes back where it was.
   */
  g.portrait = (id) => {
    if (faces.has(id)) return faces.get(id);
    const a = g.actors[id]; if (!a?.h?.headBone || g.dead) return '';
    const { renderer, camera } = g.stage, root = a.root, home = root.parent, seen = root.visible, size = 176;
    try {
      studio ??= (() => { const s = new Scene(), k = new DirectionalLight('#ffe9cf', 2.2); s.background = new Color('#53678c'); s.add(new HemisphereLight('#e6edff', '#7c6d5a', 1.5), k, k.target); return { s, k, c: new PerspectiveCamera(24, 1, 0.05, 20) }; })();
      root.visible = true; studio.s.environment = g.scene.environment; studio.s.add(root); root.updateWorldMatrix(true, true);
      a.h.headBone.getWorldPosition(v); root.getWorldDirection(f);
      const c = studio.c; c.aspect = camera.aspect; c.position.set(v.x + f.x * 1.25 + f.z * 0.28, v.y + 0.1, v.z + f.z * 1.25 - f.x * 0.28); c.lookAt(v.x, v.y + 0.03, v.z);
      // a tall picture sees less to the sides: the square in its middle has to hold the whole face
      c.fov = c.aspect < 1 ? (2 * Math.atan(Math.tan((12 * Math.PI) / 180) / c.aspect) * 180) / Math.PI : 24; c.updateProjectionMatrix();
      studio.k.position.set(v.x + f.x * 2 - f.z * 1.4, v.y + 1.6, v.z + f.z * 2 + f.x * 1.4); studio.k.target.position.copy(v); studio.k.target.updateMatrixWorld();
      renderer.render(studio.s, c);
      const src = renderer.domElement, d = document.createElement('canvas'), n = Math.min(src.width, src.height); d.width = d.height = size;
      const x = d.getContext('2d'); x.fillStyle = '#2a3a55'; x.fillRect(0, 0, size, size); x.drawImage(src, (src.width - n) / 2, (src.height - n) / 2, n, n, 0, 0, size, size);
      faces.set(id, d.toDataURL('image/jpeg', 0.85));
    } catch { faces.set(id, ''); } finally { (home ?? g.scene).add(root); root.visible = seen; g.stage.render(); }
    return faces.get(id);
  };
  g.faceOf = (id, c = '') => { const s = g.portrait(id); return s ? `<img class="w-face ${c}" src="${s}" alt="">` : `<i class="w-face ${c}" aria-hidden="true">${esc(g.names(id).slice(0, 1))}</i>`; };

  /** The album. `one`: the picture that is open, `sure`: it was asked to go. */
  g.albumPage = ({ one = null, sure = false } = {}) => {
    const l = g.album(), s = one === null ? null : l[one];
    if (s) return `<figure class="w-shot1"><img src="${s.src}" alt="${esc(s.t)}"><figcaption>${esc(s.t)}</figcaption></figure><div class="w-row">${sure ? `<button type="button" class="w-b is-main" data-shotdrop="${one}">أكيد، احذفها</button><button type="button" class="w-b" data-shot="${one}">لا</button>` : `<button type="button" class="w-b" data-shotask="${one}">احذفها</button><button type="button" class="w-b" data-go="album">كل الصور</button>`}</div>`;
    return `${l.length ? `<div class="w-album">${l.map((x, i) => `<button type="button" data-shot="${i}" aria-label="${esc(x.t)}"><img src="${x.src}" alt="" loading="lazy"></button>`).reverse().join('')}</div>` : '<p class="w-empty">ماكو صور بعد. الكاميرا بالصفحة الأولى.</p>'}<p class="w-ph-q">${num(l.length)} من ${num(MAX_SHOTS)}. محفوظة على هذا الجهاز بس.</p>`;
  };
}
