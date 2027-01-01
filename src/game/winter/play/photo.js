/** Photographs: the player holds the camera, the game notices what is in it, and the album stays on this device. */
import { Vector3 } from 'three';
import { h, esc } from '../../ui/dom.js';
import { SITES } from '../world/places.js';
import { W_ALBUM, W_KEEPSAKE } from './save.js';

export const MAX_SHOTS = 18;
export const SUBJECTS = [
  { id: 'both', title: 'إحنا الاثنين', of: ['ryan', 'anji'], r: 14 }, { id: 'dogs', title: 'الاثنين بالشقاوة', of: ['snooki', 'husky'], r: 12 }, { id: 'zefiro', title: 'زفيرو', car: 'zefiro', r: 22 },
  { id: 'garden', title: 'بيت الحديقة', site: 'garden', r: 60 }, { id: 'lights', title: 'أضوية القرية بالليل', site: 'market', r: 60, when: (g) => g.sky.night > 0.6 }, { id: 'church', title: 'جرس الكنيسة', site: 'church', r: 80, up: 8 },
  { id: 'hormizd', title: 'دير بالصخر', site: 'hormizd', r: 260, up: 10 }, { id: 'snow', title: 'الثلج وهو ينزل', any: true, when: (g) => g.sky.state.w.snow > 0.3 && !g.indoors }, { id: 'dawn', title: 'أول ضو من المطل', near: 'lookout', any: true, when: (g) => g.sky.state.hour > 5.6 && g.sky.state.hour < 8 },
  { id: 'square', title: 'شجرة الشرفية', site: 'meeting', r: 60, up: 4 }, { id: 'tree', title: 'شجرة العيد', home: [-5.7, 0.15], r: 9, when: (g) => g.indoors && Boolean(g.w.home.tree) },
];
const v = new Vector3();
/** Is this point inside the picture (not at its very edge)? */
export const framed = (camera, x, y, z, m = 0.86) => { v.set(x, y, z).project(camera); return v.z < 1 && Math.abs(v.x) < m && Math.abs(v.y) < m; };

export function addPhoto(g) {
  const cam = g.stage.camera;
  const store = g.storage ?? globalThis.localStorage;
  let shots = [];
  try { shots = (JSON.parse(store.getItem(W_ALBUM) || '[]') || []).filter((s) => typeof s?.src === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s.src)).slice(-MAX_SHOTS); } catch { shots = []; }
  const img = (s) => { if (s.img || typeof Image === 'undefined') return s; const i = new Image(); i.onload = () => { s.img = i; if (g.house?.isOpen) g.house.pictures(); }; i.src = s.src; return s; };
  shots.forEach(img);
  const write = () => { while (shots.length) { try { store.setItem(W_ALBUM, JSON.stringify(shots.map(({ src, id, t, at }) => ({ src, id, t, at })))); return true; } catch { return false; } } try { store.removeItem(W_ALBUM); } catch { /* nothing kept */ } return true; };
  g.album = () => shots;
  g.dropShot = (i) => { shots.splice(i, 1); write(); };
  // the family picture: chosen by the player from their own device, kept only there
  let keep = null;
  const loadKeep = (src) => { if (!src || typeof Image === 'undefined') { keep = null; return; } const i = new Image(); i.onload = () => { keep = i; if (g.house?.isOpen) g.house.pictures(); }; i.src = src; };
  try { const k = store.getItem(W_KEEPSAKE); if (k?.startsWith('data:image/')) loadKeep(k); } catch { /* none */ }
  g.keepsakeImg = () => keep;
  g.setKeepsake = async (file) => {
    if (!file) { keep = null; try { store.removeItem(W_KEEPSAKE); } catch { /* none */ } if (g.house?.isOpen) g.house.pictures(); return true; }
    const url = URL.createObjectURL(file);
    try {
      const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error('image')); i.src = url; });
      const k = Math.min(1, 1000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const src = c.toDataURL('image/jpeg', 0.82); store.setItem(W_KEEPSAKE, src); loadKeep(src); return true;
    } catch { return false; } finally { URL.revokeObjectURL(url); }
  };

  const sees = (s) => {
    if (s.when && !s.when(g)) return false;
    if (s.near && g.dist(g.who, s.near) > 45) return false;
    if (s.any) return true;
    const close = (x, z) => Math.hypot(x - cam.position.x, z - cam.position.z) < s.r;
    if (s.of) return s.of.every((id) => { const a = g.actors[id]; if (!a?.root.visible || a.car) return false; const p = g.headOf(id); return close(p.x, p.z) && framed(cam, p.x, p.y, p.z); });
    if (s.car) { const c = g.cars[s.car], d = c.d; return !g.indoors && c.root.visible && close(d.x, d.z) && framed(cam, d.x, d.y + 0.7, d.z); }
    if (s.home) return g.indoors && framed(cam, g.house.X + s.home[0], 1.2, g.house.Z + s.home[1]);
    const p = SITES[s.site]; return !g.indoors && close(p.x, p.z) && framed(cam, p.x, g.space.height(p.x, p.z) + (s.up ?? 2.5), p.z);
  };
  g.subjects = () => SUBJECTS.filter(sees);
  let ui = null, was = 'walk', view = null;
  g.photo = (on = !ui) => {
    if (on === Boolean(ui)) return;
    if (!on) { ui.remove(); ui = null; g.photoing = false; g.cam.mode(was, { time: 0.4 }); Object.assign(g.cam.state, view); g.hud.visible(true); return; }
    if (g.busy || g.paused || !g.me) return;
    was = g.me.car ? 'chase' : 'walk'; view = { pitch: g.cam.state.pitch, dist: g.cam.state.dist };
    g.photoing = true; g.hud.visible(false); g.hud.prompt(null);
    g.cam.mode('photo', { time: 0.4 });
    ui = h('<div class="w-shotui"><p role="status"></p><div class="w-row"><button type="button" class="w-b is-main" data-s>صوّر</button><button type="button" class="w-b" data-x>رجوع</button></div></div>');
    const note = ui.querySelector('p');
    const list = () => { const l = g.subjects(); note.textContent = l.length ? l.map((s) => s.title).join('، ') : 'اسحب الصورة وقرّب'; };
    const timer = setInterval(() => (ui && !g.dead ? list() : clearInterval(timer)), 400);
    ui.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) g.photo(false); if (e.target.closest('[data-s]')) snap(); });
    g.hud.el.append(ui); ui.querySelector('button').focus({ preventScroll: true });
  };
  function snap() {
    const got = g.subjects();
    g.house?.veil(true); try { g.stage.render(); } finally { g.house?.veil(false); }
    const src = g.stage.renderer.domElement, c = document.createElement('canvas'); c.width = 480; c.height = 270;
    const k = Math.max(480 / src.width, 270 / src.height), w = src.width * k, hh = src.height * k;
    c.getContext('2d').drawImage(src, (480 - w) / 2, (270 - hh) / 2, w, hh);
    const s = { src: c.toDataURL('image/jpeg', 0.72), id: got[0]?.id ?? null, t: got[0]?.title ?? 'لقطة', at: g.region ?? '' };
    const kept = [...shots];
    // a full album keeps what is in it: which one goes is not for the camera to say
    const full = shots.length >= MAX_SHOTS; if (!full) shots.push(img(s));
    const ok = !full && write(); if (!ok) shots = kept; // no room: the pictures she has are worth more than this one
    g.sound.play('shutter'); ui.classList.remove('is-flash'); void ui.offsetWidth; ui.classList.add('is-flash');
    if (ok) g.grow?.count('photos');
    for (const x of got) if (!g.w.shots.includes(x.id)) { g.w.shots.push(x.id); g.hud.toast(`صورة جديدة للألبوم: ${x.title}`, 'good'); }
    if (!ok) g.hud.toast(g.her(full ? `الألبوم مليان: ${MAX_SHOTS.toLocaleString('ar-IQ')} صورة. احذف وحدة منه حتى تنحفظ الجديدة.` : 'ماكو مكان لصورة جديدة. احذف وحدة من الألبوم حتى ينفتح مكان.'), 'hint', 5200);
    g.save();
    g.onSnap?.(cam); // last, because it may put the camera away: a riddle may be waiting for this picture (drift/booths.js)
  }
  g.controls.on('photo', () => { if (g.free && (ui || !g.busy)) g.photo(); });
  void esc;
}
