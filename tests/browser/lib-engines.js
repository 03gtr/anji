/**
 * The two engines the suites of the older seasons are played in: the installed Edge (or Chrome), and Playwright's WebKit.
 * An engine that is not there comes back with the reason, and the reason stands in the name of every test it takes along
 * («(skipped: …)»): scripts/test-gate.mjs counts by it. BROWSERS=chromium or BROWSERS=webkit plays one of the two alone.
 */
import { chromium, webkit } from 'playwright-core';

const ASKED = process.env.BROWSERS?.split(',');
export const OTHER_GROUP = 'played in the group of its own engine';
/** What a skipped test says in its name; nothing where there is no reason to skip. */
export const skipped = (why) => (why ? ` (skipped: ${why})` : '');

async function launch(name) {
  if (ASKED && !ASKED.includes(name)) return { reason: OTHER_GROUP };
  let last = '';
  for (const channel of name === 'webkit' ? [undefined] : ['msedge', 'chrome']) {
    try {
      return { browser: await (name === 'webkit' ? webkit : chromium).launch({ headless: true, ...(channel ? { channel } : {}) }) };
    } catch (e) {
      last = `${channel ?? name}: ${String(e.message).split('\n')[0]}`;
    }
  }
  return { reason: last };
}

export const openEngines = async () => ({ chromium: await launch('chromium'), webkit: await launch('webkit') });
