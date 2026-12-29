/**
 * Puts the room online, from the owner's own computer and account, in one go: node scripts/pair/setup.mjs
 * Before it, once: `npm install` and `npx wrangler login` in server/pair (the owner signs in, nobody else can).
 *
 *   --dry-run    checks everything that can be checked without an account, says what would be done, and changes nothing
 *   --new-keys   makes new keys although there are some: notifications have to be switched on again afterwards, and the
 *                owner's code is a new one. Pairing and waiting letters stay.
 *
 * It deploys the Worker, makes the keys, hands the two secrets straight to Cloudflare's secret store, asks /health whether
 * the room is ready and whether its two keys belong together, and only then writes the two public values into
 * server/pair/wrangler.toml and pair.config.json. A run that fails or is interrupted before that leaves both files as they
 * were. The secrets are never written to disk; the owner's code is shown here once, to be kept in a password manager.
 * Run again with keys in place it only deploys the Worker again.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { webcrypto as c } from 'node:crypto';

const LINE = /^VAPID_PUBLIC = "([^"\r\n]*)"(?=\r?$)/m;
/** The public key inside wrangler.toml. */
export const publicKeyOf = (toml) => LINE.exec(toml)?.[1] ?? null;
export const withPublicKey = (toml, key) => toml.replace(LINE, () => `VAPID_PUBLIC = "${key}"`);
/** The address the Worker got, from what `wrangler deploy` prints. */
export const addressOf = (out, name = 'secret-garden-pair') => new RegExp(`https://(${name}\\.[a-z0-9-]+\\.workers\\.dev)`).exec(out)?.[1] ?? null;

/** Something the owner has to know or do. The message is for them; it never holds a secret. */
export class Stop extends Error {}
const isKey = (k) => /^[A-Za-z0-9_-]{87}$/.test(k), b64 = (b) => Buffer.from(b).toString('base64url');
export async function makeKeys() {
  const k = await c.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { key: b64(await c.subtle.exportKey('raw', k.publicKey)), secrets: { VAPID_PRIVATE: (await c.subtle.exportKey('jwk', k.privateKey)).d, OWNER_CODE: b64(c.getRandomValues(new Uint8Array(18))) } };
}

/** Both files or neither. Each is written beside its place first, so a file is never half there. */
export function writeBoth(files, fs = { writeFileSync, renameSync, unlinkSync }) {
  const done = [];
  try {
    for (const f of files) fs.writeFileSync(`${f.path}.new`, f.text);
    for (const f of files) { fs.renameSync(`${f.path}.new`, f.path); done.push(f); }
  } catch (e) {
    for (const f of files) { try { fs.unlinkSync(`${f.path}.new`); } catch { /* it was not there */ } }
    for (const f of done) fs.writeFileSync(f.path, f.was);
    throw e;
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const health = async (url) => (await fetch(url, { signal: AbortSignal.timeout(5000) })).json();

/**
 * The whole of it. Everything that reaches outside can be given instead, so all of it is tested with no account and no network:
 *   root     the project folder        run(args, input)  runs wrangler → { ok, out }
 *   get(url) → what /health answers    print(text)       where the owner reads it
 */
export async function setup({ root, args = [], run = wranglerIn(root), get = health, print = console.log, pause = sleep, write = writeBoth, tries = 40 }) {
  const TOML = join(root, 'server/pair/wrangler.toml'), CONFIG = join(root, 'pair.config.json');
  const dry = args.includes('--dry-run'), unknown = args.filter((a) => !['--dry-run', '--new-keys'].includes(a));
  if (unknown.length) throw new Stop(`Not known: ${unknown.join(' ')}. There are --dry-run and --new-keys.`);
  if (!existsSync(join(root, 'server/pair/node_modules/wrangler/bin/wrangler.js'))) throw new Stop('First, in server/pair:  npm install');

  // what is there now, looked at before anything is asked of Cloudflare
  const toml = readFileSync(TOML, 'utf8'), had = publicKeyOf(toml), config = readFileSync(CONFIG, 'utf8');
  if (had === null) throw new Stop('server/pair/wrangler.toml has no  VAPID_PUBLIC = "…"  line. Nothing was changed.');
  if (had && !isKey(had)) throw new Stop('VAPID_PUBLIC in server/pair/wrangler.toml is not a key. Empty it ("") or put the right one back. Nothing was changed.');
  let old; try { old = JSON.parse(config); } catch { old = null; }
  if (typeof old !== 'object' || old === null || Array.isArray(old)) throw new Stop('pair.config.json cannot be read as JSON. Nothing was changed.');
  const fresh = !had || args.includes('--new-keys');

  if (dry) {
    print('Dry run: no account is used, nothing is put online and no file of the project is changed.');
    const b = run(['deploy', '--dry-run', '--outdir', join(tmpdir(), 'secret-garden-dry-run')]);
    if (!b.ok) throw new Stop(`The Worker does not build:\n${b.out}`);
    print(`The Worker builds. The real run would:\n  1. put secret-garden-pair online in your account\n${fresh ? '  2. make new keys and a new owner’s code, and store the two secrets with Cloudflare\n' : '  2. leave the keys and the owner’s code as they are\n'}  3. wait until /health says that the room is ready\n  4. write ${fresh ? 'server/pair/wrangler.toml and ' : ''}pair.config.json${old.server ? ` (it names ${old.server} now)` : ''}`);
    return { dry: true, fresh };
  }

  if (!/You are logged in/i.test(run(['whoami']).out)) throw new Stop('First, in server/pair:  npx wrangler login');
  const { key, secrets } = fresh ? await makeKeys() : { key: had, secrets: null };
  const clean = (t) => Object.values(secrets ?? {}).reduce((x, v) => x.replaceAll(v, '…'), String(t));
  const again = `\nNo file on this computer was changed.${fresh ? ` Run it again${had ? ' with  --new-keys  ' : ' '}so that the room gets one whole set of keys.` : ''}`;

  print('Deploying the room…');
  const d = run(['deploy', '--var', `VAPID_PUBLIC:${key}`]);
  if (!d.ok) throw new Stop(`Cloudflare did not take it:\n${clean(d.out)}\n\nIf it asks for a workers.dev subdomain, open Workers & Pages once in the Cloudflare dashboard and choose one (free), then run this again.\nNo file on this computer was changed.`);
  const host = addressOf(d.out);
  if (!host) throw new Stop(`Deployed, but no workers.dev address was printed:\n${clean(d.out)}${again}`);
  if (secrets) {
    print('Storing the two secrets…');
    const r = run(['secret', 'bulk'], JSON.stringify(secrets)); // both or neither, and never in a file or a command line
    if (!r.ok) throw new Stop(`The secrets were not stored:\n${clean(r.out)}${again}`);
  }

  print('Waiting for the room…');
  let h = null;
  for (let i = 0; i < tries; i++) { try { h = await get(`https://${host}/health`); } catch { h = null; } if (h?.ready && h?.push) break; if (i < tries - 1) await pause(3000); }
  if (!h?.ready || !h?.push) {
    const why = !h ? 'does not answer yet; a new address can take some minutes' : fresh ? 'has not taken its secrets yet' : `${h.ready ? 'has two keys that do not belong together' : 'has no owner’s code'}: an earlier run was interrupted. Run this with  --new-keys`;
    throw new Stop(`The room at https://${host} ${why}.${again}`);
  }

  if (secrets) print(`\n  OWNER'S CODE (shown once; keep it in a password manager, tell nobody):\n\n      ${secrets.OWNER_CODE}\n`);
  const server = `wss://${host}/room`, files = [];
  // the key first: with it in place a run that ends here is finished by the next one, with the same keys and the same code
  if (fresh) files.push({ path: TOML, was: toml, text: withPublicKey(toml, key) });
  if (old.server !== server || old.push !== key) files.push({ path: CONFIG, was: config, text: `${JSON.stringify({ ...old, server, push: key }, null, 2)}\n` });
  try { write(files); } catch (e) { throw new Stop(`The room is ready, but the files could not be written (${e.code ?? e.message}).${again}${secrets ? '\nThe code above ends when you do: the next run shows a new one.' : ''}`); }
  if (old.server && old.server !== server) print(`pair.config.json named ${old.server} before.`);
  print(`The room is ready: https://${host}/health\npair.config.json now names it. Build and publish the game to switch the shared world on.`);
  return { host, key, fresh, changed: files.map((f) => f.path) };
}

/** The owner's own wrangler. Its log files are off: what goes to it may be a secret. */
export function wranglerIn(root) {
  const bin = join(root, 'server/pair/node_modules/wrangler/bin/wrangler.js');
  return (args, input = '') => { const r = spawnSync(process.execPath, [bin, ...args], { cwd: join(root, 'server/pair'), encoding: 'utf8', input, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_WRITE_LOGS: 'false', WRANGLER_LOG_SANITIZE: 'true' } }); return { ok: r.status === 0, text: r.stdout ?? '', out: `${r.stdout ?? ''}${r.stderr ?? ''}` }; };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await setup({ root: fileURLToPath(new URL('../../', import.meta.url)), args: process.argv.slice(2) }); } catch (e) { if (!(e instanceof Stop)) throw e; console.error(`\n${e.message}`); process.exitCode = 1; }
}
