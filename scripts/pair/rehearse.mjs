/**
 * A rehearsal for two real phones, before the shared world is published: node scripts/pair/rehearse.mjs
 * Before it, once: `npm install` and `npx wrangler login` in server/pair (the owner signs in, nobody else can).
 *
 * A phone needs a page with https, and the real room listens to the published game only. So this puts one more Worker in the
 * owner's account, `secret-garden-rehearsal`: the same room code and the same built game, together on one address of its own,
 * with keys, an owner's code and a storage of its own. The published game, the real room, pair.config.json and wrangler.toml
 * are neither read by it at run time nor changed. A pair made there ends with it:
 *   npx wrangler delete secret-garden-rehearsal      (in server/pair)
 *
 * The code is shown here once and written nowhere. Run again it makes new keys and a new code.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { addressOf, health, makeKeys, sleep, Stop, withPublicKey, wranglerIn } from './setup.mjs';

export const NAME = 'secret-garden-rehearsal';

/** The real wrangler.toml, with another name, the page it serves itself, and that page as the only one it listens to. */
export function rehearsalConfig(toml, { worker, site, key = '', origin = '' }) {
  const put = (t, line, v) => { const r = new RegExp(`^${line} = "[^"\\r\\n]*"`, 'm'); if (!r.test(t)) throw new Stop(`server/pair/wrangler.toml has no  ${line} = "…"  line.`); return t.replace(r, () => `${line} = ${JSON.stringify(v)}`); };
  const t = put(put(put(withPublicKey(toml, key), 'name', NAME), 'main', worker), 'ORIGINS', origin);
  // what waits for her (PRESENT) is not for a rehearsal. Files are given out as they are: a page that answers with a redirect could not be kept for playing without a network
  return `${t.replace(/\r?\n\[\[kv_namespaces\]\][^[]*/, '\n')}\n[assets]\ndirectory = ${JSON.stringify(site)}\nhtml_handling = "none"\n`;
}
/** The game under /anji/, as the published one is. */
export function siteOf(dir, dist = null) {
  mkdirSync(join(dir, 'anji'), { recursive: true });
  if (dist) cpSync(dist, join(dir, 'anji'), { recursive: true }); else writeFileSync(join(dir, 'anji/index.html'), '<!doctype html><title>…</title>');
  writeFileSync(join(dir, '_redirects'), '/anji/ /anji/index.html 200\n');
  return dir;
}
/** The public build, against this room. Never the private one. */
function buildWith(root) {
  return (out, server, push) => { const r = spawnSync(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, encoding: 'utf8', env: { ...process.env, PAIR_SERVER: server, PAIR_PUSH: push } }); if (r.status !== 0) throw new Stop(`The game does not build:\n${r.stdout ?? ''}${r.stderr ?? ''}`); };
}

export async function rehearse({ root, run = wranglerIn(root), build = buildWith(root), get = health, print = console.log, pause = sleep, tries = 40 }) {
  if (!/You are logged in/i.test(run(['whoami']).out)) throw new Stop('First, in server/pair:  npx wrangler login');
  const dir = mkdtempSync(join(tmpdir(), 'sg-rehearsal-')), site = join(dir, 'site'), config = join(dir, 'wrangler.toml');
  try {
    const toml = readFileSync(join(root, 'server/pair/wrangler.toml'), 'utf8'), { key, secrets } = await makeKeys();
    const clean = (t) => Object.values(secrets).reduce((x, v) => x.replaceAll(v, '…'), String(t));
    const put = (origin) => { writeFileSync(config, rehearsalConfig(toml, { worker: join(root, 'server/pair/worker.mjs'), site, key, origin })); const d = run(['deploy', '--config', config]); if (!d.ok) throw new Stop(`Cloudflare did not take it:\n${clean(d.out)}\n\nIf it asks for a workers.dev subdomain, open Workers & Pages once in the Cloudflare dashboard and choose one (free), then run this again.`); return d.out; };

    print('Asking Cloudflare for an address…');
    siteOf(site); const out = put(''), host = addressOf(out, NAME); // it listens to nobody yet
    if (!host) throw new Stop(`Deployed, but no workers.dev address was printed:\n${clean(out)}`);
    const s = run(['secret', 'bulk', '--config', config], JSON.stringify(secrets));
    if (!s.ok) throw new Stop(`The secrets were not stored:\n${clean(s.out)}\nRun this again.`);
    print('Building the game for it…');
    build(join(dir, 'dist'), `wss://${host}/room`, key); siteOf(site, join(dir, 'dist')); put(`https://${host}`);
    print('Waiting for the room…');
    let h = null;
    for (let i = 0; i < tries; i++) { try { h = await get(`https://${host}/health`); } catch { h = null; } if (h?.ready && h?.push) break; if (i < tries - 1) await pause(3000); }
    if (!h?.ready || !h?.push) throw new Stop(`The room at https://${host} does not answer yet; a new address can take some minutes. Run this again.`);
    const page = `https://${host}/anji/`;
    print(`\n  OWNER'S CODE OF THE REHEARSAL (Ryan's phone only; not the real one, tell nobody):\n\n      ${secrets.OWNER_CODE}\n\nOpen on Ryan's phone:  ${page}\nWhat to try on the two phones: docs/winter/TOGETHER.md, «The rehearsal».\nAfterwards, in server/pair:  npx wrangler delete ${NAME}`);
    return { host, page, key };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { if (process.argv.length > 2) throw new Stop(`Not known: ${process.argv.slice(2).join(' ')}. It takes nothing.`); await rehearse({ root: fileURLToPath(new URL('../../', import.meta.url)) }); } catch (e) { if (!(e instanceof Stop)) throw e; console.error(`\n${e.message}`); process.exitCode = 1; }
}
