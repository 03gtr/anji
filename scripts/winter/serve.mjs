/** Development only: one page server kept running, so the photographs and play scripts start at once. */
import { createServer } from 'vite';
const server = await createServer({ mode: 'test', cacheDir: 'node_modules/.vite-lab', logLevel: 'error', server: { port: 5391, strictPort: true, hmr: false } });
await server.listen();
console.log('winter dev server on 5391');
