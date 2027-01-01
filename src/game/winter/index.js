/**
 * «الشتاء اللي ما نسيناه»: the door between the garden's 2D game and its winter in 3D. The game loads this file only when
 * she opens that door; closing it gives everything back (renderer, sound, listeners, memory).
 */
import './ui/winter.css';
import './ui/device.css';
import './trail/trail.css';
import './coop/coop.css';
import { Vector3 } from 'three';
import { h } from '../ui/dom.js';
import { whoHere } from '../core/who-here.js';
import { createStage, webglReady } from './engine/stage.js';
import { createControls } from './engine/input.js';
import { createSound } from './engine/sound.js';
import { createHud } from './ui/hud.js';
import { createProgress, createWinterSettings } from './play/save.js';
import { createCore } from './play/core.js';
import { addDirector } from './play/direct.js';
import { addPlayer } from './play/self.js';
import { addLife } from './play/life.js';
import { addStory } from './story/index.js';
import { addFree } from './play/free.js';
import { addLiving } from './play/living.js';
import { addHelp } from './play/help.js';
import { addEvents } from './play/events.js';
import { addDreams } from './play/dreams.js';
import { addPhone } from './play/phone.js';
import { addCompanion } from './play/companion.js';
import { addGarage } from './play/garage.js';
import { addPhoto } from './play/photo.js';
import { addGrow } from './play/grow.js';
import { addFight } from './play/fight.js';
import { addPranks } from './play/pranks.js';
import { addPresent } from './play/present.js';
import { addQuests } from './play/quests.js';
import { addWear } from './play/wear.js';
import { addReal } from './play/real.js';
import { addWonders } from './play/wonders.js';
import { addWits } from './play/wits.js';
import { addTrail } from './trail/index.js';
import { addMail } from './play/mail.js';
import { addPocket } from './play/pocket.js';
import { addSummon } from './play/summon.js';
import { addDrift } from './drift/index.js';
import { addMenu } from './ui/menu.js';
import { addGps } from './ui/gps.js';
import { addFirst } from './ui/first.js';
import { addTogether } from './duo/index.js';
import { addDevice } from './ui/device.js';
import { addApps } from './ui/apps.js';

/** Where the two devices meet, from pair.config.json at build time; empty: the winter is for one, and nothing offers otherwise. */
const PAIR = typeof __PAIR__ === 'undefined' ? { server: '', push: '' } : __PAIR__;

/**
 * A screen for the game's shell: { el, enter, exit }.
 * opts: { storage, owner, husky, carColour, onExit(message?), reduced() }
 */
export function createWinter({ storage, owner = null, husky = 'ثلجة', carColour = null, onExit = () => {}, reduced = () => false, pair = PAIR, play = false, invite = null, knock = null, panel = false } = {}) {
  const el = h('<section class="winter" lang="ar" aria-label="الشتاء اللي ما نسيناه"><div class="w-look"></div><div class="w-load"><h2>الشتاء اللي ما نسيناه</h2><i><u></u></i><p>نجهّز القرية…</p></div></section>');
  const settings = createWinterSettings({ storage });
  const progress = createProgress({ storage, owner });
  const calm = () => settings.get().motion === 'reduce' || (settings.get().motion === 'system' && reduced());
  let g = null, stage = null, controls = null, sound = null, hud = null, gone = false, unsub = null;
  const names = (id) => ({ ryan: 'ريان', anji: 'أنجي', salam: 'سلام', jojo: 'العم جوجو', hanna: 'العم حنّا', sarkis: 'سركيس الخباز', marius: 'ماريوس', sabri: 'صبري', rabi: 'ربيع', lama: 'لمى', jalal: 'جلال', daw: 'أبو الضوّ', barghi: 'عمو برغي', snooki: 'سنوكي', husky }[id] ?? id);
  const applySettings = (s) => { el.style.setProperty('--w-k', s.text); sound?.levels(); hud?.calm(); };

  // Back (the phone's gesture or button) goes one page back in the telephone, closes what is open, then pauses; it leaves the winter only from the opening menu.
  // Our own entries stand in the history while the winter is open, as many as there are pages to go back through. They are laid
  // when she touches something: Chrome's Back button skips an entry that a page adds by itself, and two in a row would leave the game.
  const DEEP = 6, depth = () => Number(globalThis.history?.state?.winter) || 0;
  const mark = () => { try { for (let i = depth() + 1; i <= DEEP; i++) globalThis.history?.pushState({ winter: i }, ''); } catch { /* no history here */ } };
  const back = () => {
    if (gone) return;
    if (!api.game) { api.exit(); onExit(); return; } // still loading: there is nothing yet to go back through
    const top = hud.sheets.lastElementChild; // over the opening menu too: the phone, with an invitation on it
    if (g.inMenu && !top) return g.exit();
    if (!depth()) mark(); // the last of them: better one the browser may skip than none
    const page = top?.querySelector('.w-ph-head [data-back]:not([hidden])'); if (page) return page.click();
    if (top) top.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape' })); else g.menu.pause();
  };
  async function enter() {
    mark(); globalThis.addEventListener('popstate', back); el.addEventListener('pointerup', mark); globalThis.addEventListener('keyup', mark);
    const bar = el.querySelector('.w-load u'), say = el.querySelector('.w-load p');
    const at = (n) => { bar.style.width = `${n}%`; };
    if (!webglReady()) { say.textContent = 'هذا الجهاز ما يگدر يعرض العالم الثلاثي الأبعاد. الحچايات السابقة كاملة وموجودة، وتشتغل عليه.'; const b = h('<button type="button" class="w-b is-main" style="pointer-events:auto">رجوع للعبة</button>'); b.onclick = () => onExit(); say.after(b); return; }
    await new Promise((r) => setTimeout(r, 30));
    if (gone) return;
    if (carColour && !progress.started) progress.w.colour.zefiro = carColour;
    stage = createStage(el, { tier: settings.get().quality, onLost: () => { if (!gone) { g?.save?.(); exit(); onExit('الشاشة احتاجت ترتاح شوية. تقدمچ محفوظ، افتحي الشتا مرة ثانية.'); } } });
    controls = createControls(el.querySelector('.w-look'), { sensitivity: () => settings.get().look, reverseLook: () => settings.get().invert, keys: () => settings.get().keys });
    sound = createSound(() => settings.get());
    hud = createHud(el, { controls, settings, reduced: calm });
    hud.v = new Vector3();
    el.append(el.querySelector('.w-load'));
    const unlock = () => sound?.unlock();
    el.addEventListener('pointerdown', unlock);
    el.addEventListener('keydown', unlock);
    globalThis.addEventListener('keydown', unlock);
    unsub = () => globalThis.removeEventListener('keydown', unlock);
    applySettings(settings.get());
    settings.subscribe(applySettings);
    at(12);
    const core = await createCore({ stage, controls, sound, progress, settings, hud, reduced: calm });
    if (gone) return core.dispose();
    g = core;
    Object.assign(g, { names, husky, el, storage, calm });
    g.exit = (m) => { g.save(); exit(); onExit(m); };
    addDirector(g, { names });
    await addLife(g, at);
    if (gone) return;
    addPlayer(g);
    addGrow(g); addPhoto(g); addStory(g); addGarage(g); addCompanion(g); addLiving(g); addFree(g); addFight(g); addPranks(g); addPresent(g); addQuests(g); addWear(g); addReal(g); addWonders(g); addWits(g); addHelp(g); addTrail(g); addDreams(g); addApps(g); addDevice(g); addPhone(g); addMail(g); addPocket(g); addSummon(g); addEvents(g); addDrift(g); addMenu(g); addGps(g); addFirst(g);
    await addTogether(g, { pair, page: globalThis.location ? new URL('garden.html', `${globalThis.location.origin}${globalThis.location.pathname}`).href : '' }); // garden.html: vite.config.js says why
    if (gone) return core.dispose();
    // whose device this is: what the garden of the two of them says, always; else what was answered here once
    const mine = (r = g.duo?.link.role) => { if (r && settings.get().self !== r) settings.set({ self: r }); g.setSelf(r ?? (settings.get().self || null)); };
    mine(g.duo?.link.role ?? (g.duo ? await whoHere() : null)); // read here and now: the garden's own reading is still under way
    if (gone) return core.dispose();
    g.duo?.link.on('change', () => { if (!gone && g.duo.link.role) mine(); });
    at(100);
    // the world is put together and every shader compiled side by side before the first frame asks for one
    g.update(1 / 60);
    await stage.warm();
    if (gone) return;
    stage.run((dt) => { if (gone) return; g.update(dt); hud.update(g); stage.rest = Boolean(g.covered); if (!g.covered) stage.render(); });
    el.querySelector('.w-load').classList.add('is-out');
    setTimeout(() => el.querySelector('.w-load')?.remove(), 700);
    api.game = g;
    await g.opened?.();
    if (invite && !gone) { if (g.duo) g.duo.accept(invite); else g.hud.toast('حديقة أنجي مو متوفرة بهذه النسخة. الرابط ما يشتغل هنا.', 'hint', 5000); } else if (knock && !gone) g.duo?.knock(knock); else if (panel && !gone) g.duo?.panel(); else if (play && !gone) g.menu.start();
  }
  function exit() {
    if (gone) return;
    gone = true;
    globalThis.removeEventListener('popstate', back); globalThis.removeEventListener('keyup', mark);
    if (depth()) globalThis.history.go(-depth());
    unsub?.();
    g?.dispose(); controls?.dispose(); sound?.dispose(); hud?.dispose(); stage?.dispose();
    api.game = null; g = null;
  }
  const api = { el, enter, exit: () => { g?.save?.(); exit(); }, game: null, progress, settings };
  return api;
}
