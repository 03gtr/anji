/**
 * The gate before a release. Plays the tests group by group and says of each how many passed, failed and were skipped, and why.
 *
 *   npm test                                  every group, one after the other
 *   node scripts/test-gate.mjs edge gpu       only these
 *   node scripts/test-gate.mjs webkit --only s2-m02,s2-m05
 *   node scripts/test-gate.mjs --report       adds up what runs on several machines left in test-results/ (CI)
 *
 * A group that is a must fails when one of its tests was skipped, whatever the colour of the rest. On a computer every group
 * is a must: the fourteen 3D suites have to be played there, on a graphics card. GitHub's machines (CI is set) have no card, so
 * there the 3D groups may be skipped; they are then written down as SKIPPED, with the reason, and never as passed.
 * --must a,b names the musts by hand. A test that is skipped by design says so in its name and is allowed everywhere.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = join(ROOT, 'test-results');
const OTHER_GROUP = 'played in the group of its own engine'; // as tests/browser/lib-engines.js says it

/** Which file is played in which group: read from the files, so a new suite cannot be forgotten. */
export function plan(files) {
  const g = { unit: [], edge: [], webkit: [], gpu: [], 'gpu-webkit': [] };
  for (const { name, text } of files) {
    if (!name.startsWith('tests/browser/')) { g.unit.push(name); continue; }
    if (/from '\.\/lib-(pair|gl)\.js'/.test(text)) { g.gpu.push(name); if (text.includes('lib-pair.js')) g['gpu-webkit'].push(name); continue; }
    g.edge.push(name); if (text.includes('lib-engines.js')) g.webkit.push(name);
  }
  return g;
}
export const GROUPS = {
  unit: { label: 'Unit tests (Node)' },
  edge: { label: 'Browser, Edge', env: { BROWSERS: 'chromium' } },
  webkit: { label: 'Browser, WebKit', env: { BROWSERS: 'webkit' } },
  gpu: { label: '3D on a graphics card, Edge' },
  'gpu-webkit': { label: '3D on a graphics card, WebKit', env: { PAIR_BROWSER: 'webkit' } },
};

/** One Vitest report (its JSON) as numbers and reasons. */
export function count(json, group) {
  const r = { group, files: [], passed: 0, failed: 0, skipped: 0, reasons: {}, broken: [] };
  for (const f of json.testResults) {
    const name = f.name.replace(/\\/g, '/').replace(/^.*\/(tests\/)/, '$1'); r.files.push(name);
    if (f.status === 'failed' && !f.assertionResults.some((t) => t.status === 'failed')) { r.failed++; r.broken.push(`${name}: ${(f.message || 'the file did not run').split('\n')[0]}`); }
    for (const t of f.assertionResults) {
      if (t.status === 'passed') { r.passed++; continue; }
      if (t.status === 'failed') { r.failed++; r.broken.push(`${name}: ${t.title}`); continue; }
      const why = [...t.ancestorTitles, t.title].map((x) => x.match(/\(skipped: (.*)\)$/s)?.[1]).find(Boolean) ?? 'NO REASON GIVEN';
      if (why === OTHER_GROUP) continue;
      r.skipped++; r.reasons[why] = (r.reasons[why] ?? 0) + 1;
    }
  }
  return r;
}
/** Several parts of one group (the machines of CI) as one. */
export const add = (a, b) => ({
  group: a.group, files: [...a.files, ...b.files], passed: a.passed + b.passed, failed: a.failed + b.failed, skipped: a.skipped + b.skipped, broken: [...a.broken, ...b.broken],
  reasons: Object.fromEntries([...new Set([...Object.keys(a.reasons), ...Object.keys(b.reasons)])].map((k) => [k, (a.reasons[k] ?? 0) + (b.reasons[k] ?? 0)])),
});
/** PASSED, FAILED or SKIPPED, and what is wrong. `want`: the files the group should have played. */
export function judge(r, must, want = r.files) {
  const wrong = [...r.broken], missing = want.filter((f) => !r.files.includes(f)), open = Object.entries(r.reasons).filter(([why]) => !why.startsWith('by design'));
  if (missing.length) wrong.push(`never played: ${missing.join(', ')}`);
  if (r.reasons['NO REASON GIVEN']) wrong.push(`${r.reasons['NO REASON GIVEN']} skipped without a reason in the name`);
  if (must && open.length) wrong.push(`${open.reduce((n, [, k]) => n + k, 0)} skipped in a group that has to be played here`);
  if (must && !r.passed) wrong.push('nothing was played');
  return { verdict: wrong.length ? 'FAILED' : r.passed ? 'PASSED' : 'SKIPPED', wrong };
}
export function table(rows) {
  const L = ['| Group | Result | Passed | Failed | Skipped |', '|---|---|---:|---:|---:|', ...rows.map(({ r, j }) => `| ${GROUPS[r.group].label} | ${j.verdict === 'SKIPPED' ? 'SKIPPED, not tested' : j.verdict} | ${r.passed} | ${r.failed} | ${r.skipped} |`), ''];
  for (const { r, j } of rows) { for (const w of j.wrong) L.push(`- **${GROUPS[r.group].label}: ${w}**`); for (const [why, n] of Object.entries(r.reasons)) L.push(`- ${GROUPS[r.group].label}: ${n} skipped, ${why}`); }
  return L.join('\n');
}

function main(argv) {
  const opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv.splice(i, 2)[1]; };
  const only = opt('--only')?.split(','), named = opt('--must')?.split(','), report = argv.includes('--report');
  const asked = argv.filter((a) => !a.startsWith('--')), bad = asked.filter((a) => !GROUPS[a]);
  if (bad.length) { console.error(`no such group: ${bad.join(', ')} (${Object.keys(GROUPS).join(', ')})`); process.exit(2); }
  const must = named ?? (process.env.CI ? ['unit', 'edge'] : Object.keys(GROUPS)), groups = asked.length ? asked : Object.keys(GROUPS);
  const walk = (d) => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.test.js') ? [`${d}/${e.name}`] : []));
  const files = plan(walk('tests').map((name) => ({ name, text: readFileSync(join(ROOT, name), 'utf8') }))), rows = [];
  mkdirSync(OUT, { recursive: true });
  for (const g of groups) {
    let r = { group: g, files: [], passed: 0, failed: 0, skipped: 0, reasons: {}, broken: [] };
    const want = only ? files[g].filter((f) => only.includes(basename(f).replace(/\..*/, ''))) : files[g];
    if (report) {
      for (const f of readdirSync(OUT).filter((f) => f.startsWith(`${g}.`) && f.endsWith('.count.json'))) r = add(r, JSON.parse(readFileSync(join(OUT, f), 'utf8')));
    } else {
      const part = `${g}.${only?.join('+') ?? 'all'}`, raw = join(OUT, `${part}.vitest.json`); writeFileSync(raw, ''); console.log(`\n=== ${GROUPS[g].label}: ${want.length} files`);
      const e = spawnSync(process.execPath, [join(ROOT, 'node_modules/vitest/vitest.mjs'), 'run', ...want, ...(g === 'unit' ? [] : ['--no-file-parallelism']), '--reporter=default', '--reporter=json', `--outputFile=${raw}`], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...GROUPS[g].env } });
      const text = existsSync(raw) ? readFileSync(raw, 'utf8') : '';
      if (text) r = count(JSON.parse(text), g); else r.broken.push('Vitest left no report');
      if (e.status !== 0 && !r.failed) { r.failed++; r.broken.push(`Vitest ended with ${e.status ?? e.signal}`); }
      writeFileSync(join(OUT, `${part}.count.json`), JSON.stringify(r));
    }
    rows.push({ r, j: judge(r, must.includes(g), want) });
  }
  const said = table(rows); console.log(`\n${said}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report ? '## All groups' : `### ${groups.join(', ')}${only ? ` (${only.join(', ')})` : ''}`}\n\n${said}\n\n`);
  if (process.env.GITHUB_ACTIONS) for (const { r, j } of rows) if (j.verdict === 'SKIPPED') console.log(`::warning title=${GROUPS[r.group].label}: not tested here::${r.skipped} tests were skipped, ${Object.keys(r.reasons).join('; ')}`);
  process.exit(rows.some((x) => x.j.verdict === 'FAILED') ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
