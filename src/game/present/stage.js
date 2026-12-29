/**
 * An empty page that turns into the owner's page, to the last letter, when the present hands it over (main.js): this site has
 * no such page, it comes to her phone by itself. It listens to the page it stands in, on this very site, and to nobody else:
 * what is written here runs. What it may reach is nothing (vite.config.js, STAGE_CSP).
 */
if (parent !== window) {
  addEventListener('message', function take(e) {
    if (e.source !== parent || e.origin !== location.origin || typeof e.data?.stage !== 'string') return;
    removeEventListener('message', take);
    document.open(); document.write(e.data.stage); document.close();
  });
  parent.postMessage({ stage: 'ready' }, location.origin);
}
