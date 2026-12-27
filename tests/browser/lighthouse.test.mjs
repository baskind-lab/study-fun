// Lighthouse, Google's check of a site: how fast it opens on a phone, whether everyone can use it, and whether it is built as it should be.
import { chromium, expect, test } from '@playwright/test';
import lighthouse from 'lighthouse';

// A busy computer measures slower; and the weather is there only on the real site, so here its request fails.
const LEAST = { performance: 0.6, accessibility: 1, 'best-practices': 0.95 },
  PORT = 9223;

test('the scores of Lighthouse are high', async ({ baseURL, launchOptions }) => {
  test.setTimeout(120_000);
  const browser = await chromium.launch({
    ...launchOptions,
    args: [...launchOptions.args, `--remote-debugging-port=${PORT}`],
  });
  try {
    const { lhr } = await lighthouse(baseURL, { port: PORT, onlyCategories: Object.keys(LEAST), logLevel: 'error' });
    for (const [what, least] of Object.entries(LEAST)) {
      const { score, auditRefs } = lhr.categories[what],
        lost = auditRefs.filter((a) => a.weight && lhr.audits[a.id].score < 0.9).map((a) => lhr.audits[a.id].title);
      console.log(what, score, lost);
      expect.soft(score, `${what}: ${lost.join(', ')}`).toBeGreaterThanOrEqual(least);
    }
  } finally {
    await browser.close();
  }
});
