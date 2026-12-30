import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { offlinePlugin } from './build/offline-plugin.js';
import { modelPlugin } from './build/model-pack.js';
import { presentFrom, presentPlugin } from './build/present-plugin.js';

const ROOT = dirname(fileURLToPath(import.meta.url));

// Where the two paired devices meet (docs/winter/TOGETHER.md). Both values are public; empty means no shared world.
const PAIR = (() => {
  const c = JSON.parse(readFileSync(resolve(ROOT, 'pair.config.json'), 'utf8')), server = process.env.PAIR_SERVER ?? c.server, push = process.env.PAIR_PUSH ?? c.push;
  if (server && !/^(wss:\/\/[a-z0-9.-]+|ws:\/\/127\.0\.0\.1:\d+)\/room$/.test(server)) throw new Error('pair.config.json: server must be wss://<host>/room');
  if (push && !/^[A-Za-z0-9_-]{87}$/.test(push)) throw new Error('pair.config.json: push must be a VAPID public key');
  return { server, push };
})();

// Strict CSP for the published site: everything is local, and connect-src
// allows the one pairing server and nothing else ('none' without one). Added only to the
// production build so the dev server's live-reload socket keeps working.
const CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "script-src 'self'",
  "worker-src 'self'",
  "frame-src 'self' blob:", // Safari counts a download out of the memory of a page in a frame as that frame going somewhere, and asks the page round it (docs/winter/PRESENT.md)
  "manifest-src 'self'",
  `connect-src ${PAIR.server ? new URL(PAIR.server).origin : "'none'"}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

// The page over the game that shows what waits for her (src/game/present) is not the game's: it fetches from the room's server
// and plays a film from memory. The page inside it (stage.js) becomes the owner's own, whose script stands in it: that may run
// there, and reach nothing. Each is allowed there and only there.
const PRESENT_CSP = CSP.replace(/connect-src [^;]+/, `connect-src ${PAIR.server ? new URL(PAIR.server).origin.replace(/^ws/, 'http') : "'none'"}`).replace("default-src 'self'", `default-src 'self'; media-src 'self' blob:${PAIR.server ? ` ${new URL(PAIR.server).origin.replace(/^ws/, 'http')}` : ''}`);
const STAGE_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

const cspPlugin = {
  name: 'secret-garden-csp',
  apply: 'build',
  transformIndexHtml: (_html, { filename }) => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: /[\\/]present\.html$/.test(filename) ? PRESENT_CSP : /[\\/]present-stage\.html$/.test(filename) ? STAGE_CSP : CSP }, injectTo: 'head-prepend' },
  ],
};

// The same page under a second name, which the one link into «حديقة أنجي» leads to. The offline worker answers from its
// cache first: a phone that still keeps an earlier version of the game would open the link with that one, and the way in
// there was another. No earlier version has this name in its cache, so the link always comes from the site itself.
const gardenPlugin = {
  name: 'secret-garden-link-page',
  apply: 'build',
  enforce: 'post',
  generateBundle(_options, bundle) {
    this.emitFile({ type: 'asset', fileName: 'garden.html', source: bundle['index.html'].source });
  },
};

// Every browser that can run the game (it is made of modules) reads .woff2. The .woff beside each face was downloaded for
// offline play by all of them and opened by none.
const fontsPlugin = {
  name: 'secret-garden-fonts',
  enforce: 'pre',
  transform: (code, id) => (/@fontsource[\\/].*\.css$/.test(id.split('?')[0]) ? { code: code.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ''), map: null } : null),
};

// Private owner content (private-art/, private/memories.json) is bundled only
// by the dev server and `npm run build:private` (--mode private). Tests and the
// normal build get an empty module, so a public build cannot leak it.
const privateSources = (command, mode) =>
  resolve(ROOT, 'src/game/art', (command === 'serve' && mode !== 'test') || mode === 'private' ? 'private-sources.js' : 'private-none.js');

export default defineConfig(({ command, mode }) => { const present = presentFrom(ROOT, command, mode); return {
  // Relative base: the built site works from any sub-path, e.g.
  // https://<user>.github.io/anji/ or a renamed repository, without rebuilding.
  base: './',
  define: { __PAIR__: JSON.stringify(PAIR), __PRESENT__: JSON.stringify(present?.list ?? null) },
  resolve: { alias: { '@private-sources': privateSources(command, mode) } },
  plugins: [modelPlugin(), fontsPlugin, cspPlugin, gardenPlugin, presentPlugin(present), offlinePlugin()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    sourcemap: false,
    rollupOptions: {
      input: {
        // The game is the main page; the original 24-hour gift stays available.
        main: resolve(ROOT, 'index.html'),
        gift: resolve(ROOT, 'gift.html'),
        present: resolve(ROOT, 'present.html'),
        stage: resolve(ROOT, 'present-stage.html'),
      },
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.js'],
    // the multi-step DOM flow tests pass in ~2–4 s alone but can exceed the
    // 5 s default when every file runs in parallel on a slow machine
    testTimeout: 20000,
  },
}; });
