// @vitest-environment node
/**
 * The owner's setup script, with no account and no network: a project folder of its own in the temporary directory, and a
 * wrangler that only pretends. Whatever goes wrong, and wherever it is cut off, the owner's two files stay as they were.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import { NAME, rehearsalConfig, rehearse, siteOf } from '../../scripts/pair/rehearse.mjs';
import { addressOf, publicKeyOf, setup, Stop, withPublicKey, writeBoth } from '../../scripts/pair/setup.mjs';
import { samePair } from '../../server/pair/room.mjs';

const toml = readFileSync('server/pair/wrangler.toml', 'utf8'), HOST = 'secret-garden-pair.some-name.workers.dev', OUT = `Uploaded\n  https://${HOST}\n`, KEY = `B${'k'.repeat(86)}`;
let root, printed;
const at = (p) => join(root, p), read = (p) => readFileSync(at(p), 'utf8'), files = () => ({ toml: read('server/pair/wrangler.toml'), config: read('pair.config.json') });
/** Nothing half-written is left beside them either. */
const left = () => [...readdirSync(root), ...readdirSync(at('server/pair'))].filter((f) => f.endsWith('.new'));
const project = (o = {}) => {
  root = mkdtempSync(join(tmpdir(), 'sg-setup-')); mkdirSync(at('server/pair/node_modules/wrangler/bin'), { recursive: true });
  writeFileSync(at('server/pair/wrangler.toml'), o.toml ?? withPublicKey(toml, '')); writeFileSync(at('pair.config.json'), o.config ?? '{ "server": "", "push": "" }\n'); writeFileSync(at('server/pair/node_modules/wrangler/bin/wrangler.js'), o.wrangler ?? 'throw new Error("not for this test")');
};
/** A Cloudflare that remembers what it was given, as the real one does between two runs. */
const cloud = (o = {}) => {
  const C = { calls: [], pub: null, secrets: null, ...o };
  C.run = (args, input) => {
    C.calls.push(args.join(' ')); const step = args[0];
    if (C.fail === step) return { ok: false, out: `✘ failed at ${step} ${input ?? ''}` };
    if (step === 'whoami') return { ok: true, out: C.out ? 'You are not authenticated.' : 'You are logged in with an OAuth Token.' };
    if (step === 'deploy') { if (args.includes('--dry-run')) return { ok: true, out: 'Total Upload' }; C.pub = args.at(-1).replace('VAPID_PUBLIC:', ''); return { ok: true, out: C.noAddress ? 'done' : OUT }; }
    C.secrets = JSON.parse(input); return { ok: true, out: '' };
  };
  C.get = async (url) => { C.asked = url; if (C.dead) throw new Error('no such address'); return { ok: true, ready: (C.secrets?.OWNER_CODE ?? '').length >= 20, push: await samePair(C.pub, C.secrets?.VAPID_PRIVATE) }; };
  return C;
};
const go = (C, args = [], o = {}) => setup({ root, args, run: C.run, get: C.get, print: (t) => printed.push(t), pause: async () => {}, tries: 3, ...o });
const said = () => printed.join('\n');
beforeEach(() => { printed = []; project(); });

describe('the lines it writes', () => {
  it('puts the public key into its one line of wrangler.toml, whatever the line endings', () => {
    for (const t of [toml.replace(/\r\n/g, '\n'), toml.replace(/\r?\n/g, '\r\n')]) {
      expect(publicKeyOf(t)).not.toBe(null); const next = withPublicKey(t, 'B-new_$&key'); expect(publicKeyOf(next)).toBe('B-new_$&key');
      expect(next.split('\n').filter((l, i) => l !== t.split('\n')[i])).toHaveLength(1); expect(next.includes('\r')).toBe(t.includes('\r'));
    }
  });
  it('takes the address only from our own Worker', () => { expect(addressOf(OUT)).toBe(HOST); expect(addressOf('https://other.some-name.workers.dev')).toBe(null); expect(addressOf('')).toBe(null); });
});

describe('a run that goes well', () => {
  it('ends with a ready room, two public values in the files and one code on the screen', async () => {
    const C = cloud(), r = await go(C); expect(C.calls).toEqual(['whoami', `deploy --var VAPID_PUBLIC:${r.key}`, 'secret bulk']); expect(C.asked).toBe(`https://${HOST}/health`);
    expect(files().toml).toBe(withPublicKey(toml, r.key)); expect(JSON.parse(files().config)).toEqual({ server: `wss://${HOST}/room`, push: r.key });
    expect(await samePair(r.key, C.secrets.VAPID_PRIVATE)).toBe(true); expect(C.secrets.OWNER_CODE.length).toBeGreaterThanOrEqual(24); expect(said().split(C.secrets.OWNER_CODE)).toHaveLength(2);
    // the private key is nowhere: not on the screen, not in a command line, not in a file
    const kept = C.calls.join() + files().toml + files().config; expect(said() + kept).not.toContain(C.secrets.VAPID_PRIVATE); expect(kept).not.toContain(C.secrets.OWNER_CODE); expect(left()).toEqual([]);
  });
  it('run again it keeps the keys, the code and both files, byte for byte', async () => {
    const C = cloud(); await go(C); const was = files(), secrets = { ...C.secrets }; printed = []; C.calls = [];
    const r = await go(C); expect([r.fresh, r.changed]).toEqual([false, []]); expect(files()).toEqual(was); expect(C.secrets).toEqual(secrets); expect(C.calls.some((x) => x.startsWith('secret'))).toBe(false); expect(said()).not.toContain('CODE');
  });
  it('--new-keys replaces the whole set, and other things in the config stay', async () => {
    const C = cloud(), a = await go(C); writeFileSync(at('pair.config.json'), JSON.stringify({ note: 'mine', ...JSON.parse(files().config) })); const code = C.secrets.OWNER_CODE;
    const b = await go(C, ['--new-keys']); expect(b.key).not.toBe(a.key); expect(C.secrets.OWNER_CODE).not.toBe(code); expect(JSON.parse(files().config)).toEqual({ note: 'mine', server: `wss://${HOST}/room`, push: b.key }); expect(publicKeyOf(files().toml)).toBe(b.key);
  });
  it('says so when the config named another room before', async () => { project({ config: '{ "server": "wss://old.example/room", "push": "" }' }); await go(cloud()); expect(said()).toContain('named wss://old.example/room before'); });
});

describe('--dry-run', () => {
  it('asks no account for anything and changes nothing', async () => {
    const was = files(), C = cloud({ out: true }), r = await go(C, ['--dry-run'], { get: () => { throw new Error('the network was used'); } });
    expect(r.dry).toBe(true); expect(C.calls).toHaveLength(1); expect(C.calls[0]).toMatch(/^deploy --dry-run /); expect(C.secrets).toBe(null); expect(files()).toEqual(was); expect(left()).toEqual([]); expect(said()).not.toMatch(/OWNER'S CODE/);
  });
  it('says when the Worker does not build', async () => { await expect(go(cloud({ fail: 'deploy' }), ['--dry-run'])).rejects.toThrow('does not build'); });
  it('a word it does not know stops it, instead of a real run by a slip of the hand', async () => { const C = cloud(); await expect(go(C, ['--dryrun'])).rejects.toThrow('Not known: --dryrun'); expect(C.calls).toEqual([]); });
});

describe('a run that fails leaves both files exactly as they were, and shows no secret', () => {
  const had = () => project({ toml: withPublicKey(toml, KEY), config: `{"server":"wss://${HOST}/room","push":"${KEY}","mine":1}` });
  const cases = [['not signed in', { out: true }, 'wrangler login'], ['Cloudflare refuses the Worker', { fail: 'deploy' }, 'did not take it'], ['no address comes back', { noAddress: true }, 'no workers.dev address'], ['the secrets are refused', { fail: 'secret' }, 'not stored'], ['the room never answers', { dead: true }, 'does not answer yet']];
  for (const [name, o, text] of cases) for (const [kind, make, args] of [['first setup', () => project(), []], ['existing setup, new keys', had, ['--new-keys']]]) {
    it(`${name} (${kind})`, async () => {
      make(); const was = files(), C = cloud(o); let input = ''; const run = C.run; C.run = (a, i) => { input += i ?? ''; return run(a, i); };
      const e = await go(C, args).catch((x) => x); expect(e).toBeInstanceOf(Stop); expect(e.message).toContain(text); expect(files()).toEqual(was); expect(left()).toEqual([]);
      for (const v of Object.values(input ? JSON.parse(input) : {})) expect(e.message + said()).not.toContain(v);
    });
  }
  it('the file system refuses: at the first file, and between the two', async () => {
    for (const nth of [0, 1]) {
      had(); const was = files(); let n = 0; const fs = { writeFileSync, unlinkSync, renameSync: (a, b) => { if (n++ === nth) throw Object.assign(new Error('locked'), { code: 'EPERM' }); renameSync(a, b); } };
      await expect(go(cloud(), ['--new-keys'], { write: (f) => writeBoth(f, fs) })).rejects.toThrow('EPERM'); expect(files()).toEqual(was); expect(left()).toEqual([]);
    }
  });
  it('files it cannot understand stop it before Cloudflare is asked for anything', async () => {
    for (const o of [{ toml: 'name = "x"\n' }, { toml: withPublicKey(toml, 'short') }, { config: '{ "server": ' }, { config: '[]' }]) { project(o); const was = files(), C = cloud(); await expect(go(C)).rejects.toBeInstanceOf(Stop); expect(C.calls).toEqual([]); expect(files()).toEqual(was); }
  });
});

describe('after a run that was cut off', () => {
  it('a first setup that ended after the secrets: the next one makes a whole new set by itself', async () => {
    const C = cloud({ dead: true }); await expect(go(C)).rejects.toThrow('Run it again so'); const old = { ...C.secrets }; C.dead = false; const r = await go(C);
    expect(C.secrets.OWNER_CODE).not.toBe(old.OWNER_CODE); expect(await samePair(r.key, C.secrets.VAPID_PRIVATE)).toBe(true); expect(said().split(C.secrets.OWNER_CODE)).toHaveLength(2); expect(said()).not.toContain(old.OWNER_CODE);
  });
  it('--new-keys that ended after the secrets: a plain run notices the two keys do not match, and --new-keys heals it', async () => {
    const C = cloud(); await go(C); const was = files(); C.dead = true; await expect(go(C, ['--new-keys'])).rejects.toThrow('--new-keys'); C.dead = false;
    await expect(go(C)).rejects.toThrow('do not belong together'); expect(files()).toEqual(was); const r = await go(C, ['--new-keys']); expect(publicKeyOf(files().toml)).toBe(r.key); expect(await samePair(r.key, C.secrets.VAPID_PRIVATE)).toBe(true);
  });
  it('ended between the two files: the next run finishes it with the same keys and the same code', async () => {
    const C = cloud(), r = await go(C), secrets = { ...C.secrets }; writeFileSync(at('pair.config.json'), '{ "server": "", "push": "" }\n'); await go(C); expect(JSON.parse(files().config).push).toBe(r.key); expect(C.secrets).toEqual(secrets);
  });
});

/** The script as a real process, killed while wrangler is at work. The pretended wrangler writes down where it is and hangs there. */
describe('killed in the middle', () => {
  const FAKE = `const fs = require('node:fs'), path = require('node:path'), step = process.argv[2], root = path.join(process.cwd(), '../..');
if (step === fs.readFileSync(path.join(root, 'hang'), 'utf8')) { fs.writeFileSync(path.join(root, 'here'), step); setTimeout(() => process.exit(1), 4000); }
else console.log(step === 'whoami' ? 'You are logged in' : step === 'deploy' ? 'https://${HOST}' : '');`;
  const DRIVER = `import { setup } from ${JSON.stringify(pathToFileURL(join(process.cwd(), 'scripts/pair/setup.mjs')).href)};
import { writeFileSync } from 'node:fs'; const root = process.argv[2];
await setup({ root, args: ['--new-keys'], get: async () => { writeFileSync(root + '/here', 'health'); await new Promise((r) => setTimeout(r, 4000)); } });`;
  for (const step of ['whoami', 'deploy', 'secret', 'health']) it(`at ${step}`, async () => {
    project({ wrangler: FAKE, toml: withPublicKey(toml, KEY), config: '{"server":"wss://mine.example/room","push":""}' }); writeFileSync(at('hang'), step); writeFileSync(at('drive.mjs'), DRIVER);
    const was = files(), p = spawn(process.execPath, [at('drive.mjs'), root], { stdio: ['ignore', 'pipe', 'pipe'] }), over = new Promise((r) => p.once('exit', r)); let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; });
    const end = Date.now() + 15000; while (!existsSync(at('here')) && Date.now() < end) await new Promise((r) => setTimeout(r, 25)); expect(existsSync(at('here')), out).toBe(true); expect(read('here')).toBe(step);
    p.kill('SIGKILL'); await over; expect(files()).toEqual(was); expect(left()).toEqual([]); expect(out).not.toMatch(/OWNER'S CODE/);
  }, 25000);
});

describe('the rehearsal for two phones', () => {
  const RHOST = `${NAME}.some-name.workers.dev`;
  /** Remembers each configuration as it was when Cloudflare was given it: the script takes its folder away afterwards. */
  const stage = (o = {}) => {
    const C = { configs: [], sites: [], calls: [], secrets: null, ...o };
    C.run = (args, input) => {
      C.calls.push(args.filter((a) => !a.includes('sg-rehearsal-')).join(' ')); if (C.fail === args[0]) return { ok: false, out: `✘ failed ${input ?? ''}` };
      if (args[0] === 'whoami') return { ok: true, out: C.out ? 'You are not authenticated.' : 'You are logged in with an OAuth Token.' };
      if (args[0] === 'deploy') { const t = readFileSync(args[2], 'utf8'), site = JSON.parse(/^directory = (".*")$/m.exec(t)[1]); C.dir = join(site, '..'); C.configs.push(t); C.sites.push(readFileSync(join(site, 'anji/index.html'), 'utf8')); return { ok: true, out: C.noAddress ? 'done' : `https://${RHOST}` }; }
      C.secrets = JSON.parse(input); return { ok: true, out: '' };
    };
    C.build = (out, server, push) => { C.built = { server, push }; mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'index.html'), 'the game'); };
    C.get = async (url) => { C.asked = url; if (C.dead) throw new Error('no such address'); return { ok: true, ready: C.secrets.OWNER_CODE.length >= 20, push: await samePair(publicKeyOf(C.configs.at(-1)), C.secrets.VAPID_PRIVATE) }; };
    return C;
  };
  const play = (C) => rehearse({ root, run: C.run, build: C.build, get: C.get, print: (t) => printed.push(t), pause: async () => {}, tries: 2 });

  it('is a Worker of its own that listens to its own page only; the real room and both files are left alone', async () => {
    const was = files(), C = stage(), r = await play(C); expect(r.page).toBe(`https://${RHOST}/anji/`); expect(C.calls).toEqual(['whoami', 'deploy --config', 'secret bulk --config', 'deploy --config']);
    expect(C.configs[0]).toMatch(/^ORIGINS = ""$/m); expect(C.configs[1]).toMatch(new RegExp(`^ORIGINS = "https://${RHOST}"$`, 'm')); // to nobody, until the page is there
    for (const t of C.configs) { expect(t).toMatch(/^name = "secret-garden-rehearsal"$/m); expect(t).not.toContain('secret-garden-pair"'); expect(t).not.toContain('kv_namespaces'); expect(t).toMatch(/^\[assets\]$/m); expect(t).not.toContain('github.io"\nVAPID_PUBLIC'); }
    expect(C.built).toEqual({ server: `wss://${RHOST}/room`, push: r.key }); expect(C.sites[1]).toBe('the game'); expect(files()).toEqual(was); expect(existsSync(C.dir)).toBe(false);
  });
  it('shows its code once, and no secret stands anywhere else', async () => {
    const C = stage(); await play(C); expect(said().split(C.secrets.OWNER_CODE)).toHaveLength(2); const kept = C.calls.join() + C.configs.join(); for (const v of Object.values(C.secrets)) expect(kept).not.toContain(v); expect(said()).not.toContain(C.secrets.VAPID_PRIVATE);
  });
  it.each([['not signed in', { out: true }, 'wrangler login'], ['refused', { fail: 'deploy' }, 'did not take it'], ['no address', { noAddress: true }, 'no workers.dev address'], ['secrets refused', { fail: 'secret' }, 'not stored'], ['no answer', { dead: true }, 'does not answer yet']])('%s: it stops, says why without a secret, and leaves nothing behind', async (_, o, text) => {
    const was = files(), C = stage(o); let input = ''; const run = C.run; C.run = (a, i) => { input += i ?? ''; return run(a, i); };
    const e = await play(C).catch((x) => x); expect(e).toBeInstanceOf(Stop); expect(e.message).toContain(text); for (const v of Object.values(input ? JSON.parse(input) : {})) expect(e.message + said()).not.toContain(v); expect(files()).toEqual(was); if (C.dir) expect(existsSync(C.dir)).toBe(false);
  });
  it('a wrangler.toml it cannot understand stops it; the page is served as the published one is', () => {
    expect(() => rehearsalConfig('VAPID_PUBLIC = ""\n', { worker: 'w', site: 's' })).toThrow(Stop); const d = siteOf(mkdtempSync(join(tmpdir(), 'sg-site-'))); expect(readFileSync(join(d, '_redirects'), 'utf8')).toBe('/anji/ /anji/index.html 200\n');
  });
});

it('two keys that do not belong together are not called ready', async () => {
  const C = cloud(); await go(C); const D = cloud(); project(); await go(D); expect(await samePair(C.pub, C.secrets.VAPID_PRIVATE)).toBe(true);
  for (const [a, b] of [[C.pub, D.secrets.VAPID_PRIVATE], ['', C.secrets.VAPID_PRIVATE], [C.pub, ''], [C.pub, undefined], ['nonsense', 'nonsense']]) expect(await samePair(a, b)).toBe(false);
});
