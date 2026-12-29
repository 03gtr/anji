// @vitest-environment node
/** The gate itself: a skipped test may never pass for a played one. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { add, count, judge, plan, table } from '../scripts/test-gate.mjs';
import { OTHER_GROUP, skipped } from './browser/lib-engines.js';

const t = (status, title, ...ancestorTitles) => ({ status, title, ancestorTitles });
const file = (name, ...assertionResults) => ({ name: `D:\\x\\tests\\browser\\${name}`, status: 'passed', message: '', assertionResults });
const NONE = 'no graphics card here: SwiftShader (0x0000C0DE)';

describe('the gate before a release', () => {
  it('counts what was played and gives each skipped test its reason', () => {
    const r = count({ testResults: [file('a.browser.test.js', t('passed', 'one'), t('skipped', 'two', `3D${skipped(NONE)}`), t('skipped', `three${skipped('by design, Edge only')}`), t('skipped', 'four', `other${skipped(OTHER_GROUP)}`))] }, 'gpu');
    expect(r).toMatchObject({ files: ['tests/browser/a.browser.test.js'], passed: 1, failed: 0, skipped: 2, reasons: { [NONE]: 1, 'by design, Edge only': 1 } });
  });
  it('a group that has to be played fails on a skip, also when everything else is green; elsewhere it is SKIPPED, not PASSED', () => {
    const all = count({ testResults: [file('w.browser.test.js', t('skipped', 'a', `x${skipped(NONE)}`))] }, 'gpu');
    expect(judge(all, true).verdict).toBe('FAILED'); expect(judge(all, false)).toEqual({ verdict: 'SKIPPED', wrong: [] });
    expect(table([{ r: all, j: judge(all, false) }])).toContain('| SKIPPED, not tested | 0 | 0 | 1 |');
    const one = count({ testResults: [file('w.browser.test.js', t('passed', 'a'), t('skipped', 'b', `x${skipped(NONE)}`))] }, 'gpu'); expect(judge(one, true).verdict).toBe('FAILED');
    const byDesign = count({ testResults: [file('w.browser.test.js', t('passed', 'a'), t('skipped', `b${skipped('by design, Edge only')}`))] }, 'webkit'); expect(judge(byDesign, true).verdict).toBe('PASSED');
  });
  it('fails on a failed test, a file that broke before its tests, a skip without a reason, a suite nobody played, and an empty group', () => {
    const v = (x, ...a) => judge(count({ testResults: [x] }, 'edge'), ...a).verdict, ok = t('passed', 'a');
    expect(v(file('a.browser.test.js', ok, t('failed', 'b')), false)).toBe('FAILED');
    expect(v({ ...file('a.browser.test.js'), status: 'failed', message: 'SyntaxError' }, false)).toBe('FAILED');
    expect(v(file('a.browser.test.js', ok, t('skipped', 'b')), false)).toBe('FAILED');
    expect(v(file('a.browser.test.js', ok), true, ['tests/browser/a.browser.test.js', 'tests/browser/b.browser.test.js'])).toBe('FAILED');
    expect(judge(count({ testResults: [] }, 'unit'), true).verdict).toBe('FAILED');
  });
  it('adds up the parts of one group', () => {
    const a = count({ testResults: [file('a.browser.test.js', t('passed', 'a'), t('skipped', 'x', `d${skipped(NONE)}`))] }, 'edge'), b = count({ testResults: [file('b.browser.test.js', t('failed', 'b'), t('skipped', 'x', `d${skipped(NONE)}`))] }, 'edge');
    expect(add(a, b)).toMatchObject({ passed: 1, failed: 1, skipped: 2, reasons: { [NONE]: 2 }, files: ['tests/browser/a.browser.test.js', 'tests/browser/b.browser.test.js'] });
  });
  it('puts every suite of the project in a group, the fourteen 3D ones on the graphics card', () => {
    const names = readdirSync('tests/browser').filter((f) => f.endsWith('.test.js')).map((f) => `tests/browser/${f}`), g = plan(names.map((name) => ({ name, text: readFileSync(name, 'utf8') })));
    expect(g.gpu.length).toBe(14); expect(g['gpu-webkit'].length).toBe(13); expect([...g.edge, ...g.gpu].sort()).toEqual(names.sort());
    expect(g.edge.filter((f) => /webkit/.test(readFileSync(f, 'utf8')) && !g.webkit.includes(f))).toEqual([]);
  });
});
describe('who may publish', () => {
  const yml = (f) => readFileSync(`.github/workflows/${f}`, 'utf8');
  it('only the workflow of main can touch the published site; the one of the tests can only read', () => {
    const tests = yml('tests.yml'), deploy = yml('deploy.yml');
    expect(readdirSync('.github/workflows').sort()).toEqual(['deploy.yml', 'tests.yml']);
    expect(tests).toMatch(/^permissions:\r?\n {2}contents: read\r?\n\r?\n/m); expect(tests).not.toMatch(/: write|deploy-pages|upload-pages-artifact|environment:|pull_request_target|secrets\./);
    expect(deploy).toMatch(/push:\r?\n {4}branches: \[main\]\r?\n/); expect(deploy).toMatch(/ {2}deploy:\r?\n(?: {4}#.*\r?\n)* {4}if: github\.ref == 'refs\/heads\/main'\r?\n/);
  });
  it('every suite of a browser group is in exactly one part of it on GitHub', () => {
    const names = readdirSync('tests/browser').filter((f) => f.endsWith('.test.js')), g = plan(names.map((f) => ({ name: `tests/browser/${f}`, text: readFileSync(`tests/browser/${f}`, 'utf8') }))), jobs = yml('tests.yml').split(/\r?\n(?= {2}[a-z0-9-]+:\r?\n)/);
    for (const k of ['edge', 'webkit']) {
      const parts = [...jobs.find((j) => j.startsWith(`  ${k}:`)).matchAll(/^ +- ([a-z0-9,-]+)\r?$/gm)].flatMap((m) => m[1].split(','));
      expect(parts.sort(), k).toEqual(g[k].map((f) => f.replace(/.*\/|\.browser.*/g, '')).sort());
    }
  });
});
