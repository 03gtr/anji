/** The two of them, when there is a place to meet. Without a server nothing of this is loaded into the game or offered. */
import { openBox } from './box.js';
import { createLink } from './link.js';
import { addDuo } from './world.js';
import { addWatch } from './watch.js';
import { addBouts } from './bouts.js';
import { addCoop } from '../coop/index.js';
import { createVault } from './vault.js';
import { addDuoScreen } from '../ui/duo.js';

export async function addTogether(g, { pair, page = '' }) {
  if (!pair?.server || !globalThis.crypto?.subtle) return null;
  const box = await openBox(), L = createLink({ server: pair.server, box, page });
  L.kept = box.kept;
  const V = createVault({ L, box, store: g.storage ?? globalThis.localStorage, save: () => g.save?.(), reload: () => globalThis.location.reload() }), old = g.dispose;
  g.dispose = () => { V.stop(); old(); };
  const D = addDuo(g, L);
  addWatch(g, D, L); addBouts(g, D, L); addCoop(g, D, L); addDuoScreen(g, D, L, { push: pair.push, vault: V });
  D.vault = V;
  const say = (e) => console.error('[winter] duo', e);
  V.load().catch(say).then(() => L.start()).catch(say);
  return D;
}
