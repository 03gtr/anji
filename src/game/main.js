import '@fontsource/baloo-bhaijaan-2/arabic-500.css';
import '@fontsource/baloo-bhaijaan-2/arabic-700.css';
import '@fontsource/baloo-bhaijaan-2/latin-500.css';
import './styles/game.css';
import './styles/v2.css';
import './styles/race3d.css';
import './styles/v3.css';
import './styles/sp1.css';
import './styles/sp2.css';
import './styles/deep.css';
import './styles/team.css';
import './styles/s2.css';
import './styles/s3.css';
import { createGameApp } from './app.js';

if (import.meta.env.DEV && new URLSearchParams(location.search).has('timer')) globalThis.__timerLoop = true;

// The page was reloaded inside the winter: its entries in the history lead nowhere now, so Back does not have to go through them.
if (history.state?.winter) history.go(-history.state.winter);

// The one link into «حديقة أنجي» (docs/winter/TOGETHER.md). The secret leaves the address bar at once and is written nowhere.
const takeInvite = () => {
  const m = /^#sg-[A-Za-z0-9_-]{43}\.[0-9a-f]{32}$/.exec(location.hash);
  if (m) history.replaceState(history.state, '', location.pathname + location.search);
  return m?.[0] ?? null;
};
// Without a room to meet in, such a link opens nothing: the game starts as always.
const PAIRED = typeof __PAIR__ !== 'undefined' && Boolean(__PAIR__.server);
const invite = PAIRED ? takeInvite() : (takeInvite(), null);
// A notification that was pressed says which of the winter's shared pages it is about; news of the game only opens the game.
const SHARED = ['letter', 'world', 'plan', 'activity', 'joined'];
const takeKnock = () => {
  const m = /^#sg-open-([a-z]{4,8})$/.exec(location.hash);
  if (m) history.replaceState(history.state, '', location.pathname + location.search);
  return PAIRED && SHARED.includes(m?.[1]) ? m[1] : null;
};
const knock = takeKnock();

const app = createGameApp(document.getElementById('app'), {
  // the offline worker only exists in production builds
  swEnabled: import.meta.env.PROD,
});

// Development shortcuts (stripped from production builds):
//   ?scene=conservatory&flags=met-snooki,maze-done   jump straight into a scene
//   &game=race-night / &puzzle=library-candles        then open a minigame / puzzle
if (import.meta.env.DEV) {
  const q = new URLSearchParams(location.search);
  for (const f of (q.get('flags') || '').split(',').filter(Boolean)) app.game.setFlag(f);
  window.__game = app;
  //   &playtest=1   measure a session (dev/playtest.js): window.__playtest.report()
  if (q.has('playtest')) import('./dev/playtest.js').then(({ startPlaytest }) => startPlaytest(app));
  const open = () => {
    if (q.get('game')) app.ui.minigame(q.get('game'));
    if (q.get('puzzle')) app.ui.puzzle(q.get('puzzle'));
  };
  if (q.get('scene')) app.go(q.get('scene')).then(open);
  else app.toTitle().then(() => (invite ? app.winter({ invite }) : open()));
} else {
  app.toTitle().then(() => { if (invite) app.winter({ invite }); else if (knock) app.winter({ knock }); });
  // the page was open already: inside the winter it hears this itself (ui/duo.js)
  navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.type === 'knock' && PAIRED && SHARED.includes(e.data.kind) && !document.querySelector('.winter')) app.winter({ knock: e.data.kind }); });
}
if (typeof addEventListener === 'function') addEventListener('hashchange', () => { const link = takeInvite(); if (link && PAIRED) app.winter({ invite: link }); });

app.offline.start();
