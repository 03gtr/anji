/** Development only: the winter on its own, on throw-away storage. ?tier=low&free=1 */
import '@fontsource/baloo-bhaijaan-2/arabic-500.css';
import '@fontsource/baloo-bhaijaan-2/arabic-700.css';
import '@fontsource/baloo-bhaijaan-2/latin-500.css';
import '../src/game/styles/game.css';
import { createWinter } from '../src/game/winter/index.js';

const q = new URLSearchParams(location.search);
const mem = new Map();
const storage = q.has('keep') ? sessionStorage : { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
if (q.has('tier')) storage.setItem('snooki-game:winter-settings', JSON.stringify({ quality: q.get('tier') }));
// ?first: as on a device that was never asked anything. Without it the first page is passed over; ?self=anji|ryan names the player
if (!q.has('first') && !(q.has('keep') && storage.getItem('snooki-game:winter-device'))) storage.setItem('snooki-game:winter-device', JSON.stringify({ asked: true, self: q.get('self') ?? '' }));
const pair = q.has('pair') ? { server: q.get('pair'), push: q.get('push') ?? '' } : undefined, invite = /^#sg-/.test(location.hash) ? location.hash : null;
const w = createWinter({ storage, owner: 1, pair, invite, onExit: (m) => { document.body.dataset.exit = m || 'yes'; } });
window.__w = w;
document.getElementById('app').append(w.el);
await w.enter();
if (q.has('bare')) { const g = w.game; g.home(); g.setWho('ryan'); w.el.querySelector('.w-hud').hidden = false; }
document.body.dataset.ready = '1';
