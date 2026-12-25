/**
 * The telephone itself, one for the story's phone and for the real two of them: it is lifted in the hand, the camera comes
 * over the shoulder to it, and then it is the whole screen. While it covers the picture the world is not drawn. Putting it
 * away gives back the camera, the body and whatever was being done, exactly as they were.
 */
import { BoxGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import { esc, h } from '../../ui/dom.js';
import { openSheet } from './papers.js';
import { line } from './icons.js';

/** Seconds from the pocket to a full screen. */
export const RISE = 0.62;
const head = new Vector3(), at = new Vector3(), from = new Vector3();

export function addDevice(g) {
  const { hud, cam } = g;
  let open = null, prop = null, power = null, off = null;
  try { globalThis.navigator?.getBattery?.().then((b) => { power = b; }, () => {}); } catch { /* not told here: nothing is shown */ }

  const body = () => {
    prop ??= (() => { const m = new Mesh(new BoxGeometry(0.075, 0.15, 0.01), new MeshStandardMaterial({ color: '#15171c', roughness: 0.35 })), f = new Mesh(new BoxGeometry(0.068, 0.138, 0.002), new MeshBasicMaterial({ color: '#8fb4e8' })); f.position.z = -0.006; m.add(f); return m; })();
    return prop;
  };
  /** Where it is held: in front of the chest, a little to the right, facing the eyes. */
  function held(a) {
    a.h.headBone.getWorldPosition(head);
    const s = Math.sin(a.yaw), c = Math.cos(a.yaw);
    return at.set(head.x + s * 0.34 - c * 0.07, head.y - 0.2, head.z + c * 0.34 + s * 0.07);
  }
  /** The body and the camera, for as long as it is in the hand. Returns what puts both back. */
  function lift() {
    const a = g.me;
    if (!a?.h || a.car || g.inMenu || g.asleep || cam.directed || a.kind !== 'human') return () => {};
    const was = { mode: cam.state.mode, yaw: cam.state.yaw, pitch: cam.state.pitch, dist: cam.state.dist }, m = body();
    g.scene.add(m);
    const point = new Vector3();
    const stop = g.each(() => {
      point.copy(held(a)); a.h.reach({ hand: 'R', point });
      m.position.copy(point); a.h.headBone.getWorldPosition(head); m.lookAt(head.x, head.y, head.z); m.rotateY(Math.PI);
    });
    a.h.lookAt(point);
    // over the right shoulder, looking at what is in the hand
    const eye = () => { a.h.headBone.getWorldPosition(head); const s = Math.sin(a.yaw), c = Math.cos(a.yaw); return from.set(head.x - s * 0.3 - c * 0.2, head.y + 0.2, head.z - c * 0.3 + s * 0.2); };
    cam.shot({ from: eye, look: () => point, fov: 34 }, { ease: RISE });
    return () => {
      stop(); m.removeFromParent(); a.h.reach(null); a.h.lookAt(null);
      // somebody else may have taken the camera meanwhile (a scene, a dream): then it is theirs
      if (cam.directed && g.me === a && !g.dead) { cam.mode(was.mode, { time: 0.5 }); Object.assign(cam.state, { yaw: was.yaw, pitch: was.pitch, dist: was.dist }); }
    };
  }
  const battery = () => { if (!power) return ''; const n = Math.round(power.level * 100); return `<span class="w-batt" role="img" aria-label="البطارية ${n.toLocaleString('ar-IQ')} بالمية${power.charging ? '، دا تنشحن' : ''}" data-low="${n <= 20 && !power.charging}"><i style="width:${n}%"></i></span>`; };

  g.device = {
    get isOpen() { return Boolean(open); },
    /**
     * { title, cls, time(): text of the clock, line(): what the network says, onClose() }. Returns { el, close, bar(), settle(draw) }: `el`
     * holds .w-ph-title, [data-back], [data-x] and .w-ph-body, which belong to whoever opened it. `settle` is for what arrives by
     * itself: a page redrawn while a finger is on one of its buttons takes the button away, and the press was for nothing.
     */
    open({ title, cls = '', time, line: net = () => '', onClose = null }) {
      open?.close();
      for (const t of hud.el.querySelectorAll('.w-toast')) t.remove(); // what they said is inside, with a badge on it
      const back = lift(), slow = !g.calm(), el = h(`<div class="w-phwrap"><div class="w-ph ${cls}"><div class="w-ph-bar"><b></b><span></span><em></em></div><div class="w-ph-head"><button type="button" class="w-ph-x" data-back aria-label="رجوع">${line('<path d="M9 5l7 7-7 7"/>')}</button><h2 class="w-ph-title"></h2><button type="button" class="w-ph-x" data-x aria-label="سد التلفون">${line('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div><div class="w-ph-body"></div></div></div>`);
      const sheet = openSheet(g, el, { cls: `w-device ${slow ? 'is-rising' : ''}`, title, onClose: () => { off?.(); off = null; clearTimeout(up); clearInterval(tick); g.covered = false; back(); if (open === me) open = null; onClose?.(); } });
      const bar = () => {
        const b = el.querySelector('.w-ph-bar'), put = (q, t) => { const x = b.querySelector(q); if (x.innerHTML !== t) x.innerHTML = t; };
        put('b', esc(time())); put('span', esc(net())); put('em', battery());
      };
      // the world is drawn until the phone has come all the way up, and not after
      const up = setTimeout(() => { sheet.el.classList.remove('is-rising'); g.covered = true; }, slow ? RISE * 1000 : 0), tick = setInterval(bar, 5000);
      let held = false, owed = null, lifted = 0;
      const free = () => { clearTimeout(lifted); held = false; const f = owed; owed = null; if (open === me) f?.(); }, soon = (ms) => { clearTimeout(lifted); lifted = setTimeout(free, ms); };
      const me = { el: sheet.el, close: () => sheet.close(), bar, settle: (f) => { if (held) owed = f; else f(); } };
      sheet.el.addEventListener('pointerdown', () => { held = true; soon(1500); }, true); sheet.el.addEventListener('pointerup', () => { if (held) soon(80); }, true); sheet.el.addEventListener('pointercancel', free, true); sheet.el.addEventListener('click', () => { if (held) soon(0); }, true);
      open = me; off = g.onHalt(() => sheet.close()); bar();
      return me;
    },
  };
  const old = g.dispose;
  g.dispose = () => { open?.close(); if (prop) prop.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); old(); };
}
