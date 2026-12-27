// Every screen a link leads to, for children of every stage: it opens (and is not the home screen instead),
// nothing on it is out of place (site.mjs, faults), and nothing asked for is missing.
import { devices } from '@playwright/test';
import { expect, faults, test } from './site.mjs';

test.setTimeout(process.env.WEEKLY ? 600_000 : 240_000); // Safari on GitHub's computers takes four minutes, and on a slow day more
if (!process.env.WEEKLY) test.use({ viewport: devices['Galaxy S8'].viewport }); // the smallest; once a week, all sizes
test.use({ reducedMotion: 'reduce' });

for (const gr of [0, 1, 2, 3, 4, 5])
  test.describe(`stage ${gr}`, () => {
    test.use({ child: { gr } });
    test('every link opens a screen as it should be', async ({ page, site }) => {
      const found = new Set(),
        seen = new Set(['#']);
      page.on(
        'response',
        (r) => r.status() >= 400 && !r.url().endsWith('/weather.json') && found.add(`${r.status()} ${r.url()}`),
      ); // the weather is put there by GitHub
      await page.evaluate(() => loadContent());
      for (const hash of seen) {
        await site.go(hash, 200); // a link found on the way joins the end of the line
        const home = await page.locator('.lobby').count(); // it is only on the home screen, also with its search open
        if (!!home !== /^#(search)?$/.test(hash)) found.add(`${hash} leads home`);
        for (const f of await faults(page)) found.add(f);
        for (const h of await page.$$eval('a[href^="#"]', (as) => as.map((a) => a.hash || '#'))) seen.add(h);
      }
      expect([...found]).toEqual([]);
      expect(seen.size).toBeGreaterThan(50);
    });
  });
