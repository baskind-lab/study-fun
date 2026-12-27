// Memory: a child walks round the site again and again, and what the screens they left held must be let go.
import { expect, test } from './site.mjs';

const WALK = [
  'outside',
  '',
  'math',
  'math-addsub-learn',
  'math-addsub-play',
  'heb-write-play',
  'logic-code-play',
  'mol-ilmap-learn',
  'daily',
  'story-dragon',
  'draw',
  'journey',
  'shop',
  'report',
  'a11y',
  'privacy',
];
const WARM = 3, // what is kept on purpose (pictures, questions, sounds) is there after the first rounds
  ROUNDS = process.env.WEEKLY ? 40 : 6;
/** What one more round may leave behind: a leak of a screen leaves hundreds of elements, every time. */
const MOST = { Nodes: 60, JSEventListeners: 10, JSHeapUsedSize: 300_000 };

test.setTimeout(600_000);
test('walking round the site leaves nothing behind', async ({ page, site }) => {
  await page.coverage.stopJSCoverage(); // it keeps every function that ran
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Performance.enable');
  const walk = async (rounds) => {
    for (let i = 0; i < rounds; i++) for (const h of WALK) await site.go(h, 250);
    await site.go('', 1500);
    await devtools.send('HeapProfiler.collectGarbage');
    const { metrics } = await devtools.send('Performance.getMetrics');
    return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
  };
  const before = await walk(WARM),
    after = await walk(ROUNDS);
  for (const [what, most] of Object.entries(MOST))
    expect.soft((after[what] - before[what]) / ROUNDS, `${what} left by a round`).toBeLessThanOrEqual(most);
  await page.coverage.startJSCoverage();
});
