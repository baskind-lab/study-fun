// The main screens on a small phone, a tablet (both ways) and a computer, and with large text: nothing spills, and all is there.
import { devices } from '@playwright/test';
import { expect, faults, inRound, spills, test } from './site.mjs';

const SCREENS = [
  '#',
  '#math',
  '#math-addsub-learn',
  '#math-addsub-play',
  '#heb',
  '#mol-ilmap-learn',
  '#daily',
  '#story',
  '#story-dragon',
  '#outside',
  '#journey',
  '#draw',
  '#books-math',
  '#books-heb',
  '#shop',
  '#report',
  '#cert',
  '#a11y',
  '#privacy',
];
test.use({ reducedMotion: 'reduce', child: { name: 'אלכסנדרה', sex: 'f', gr: 4 } });

/** The messages that pop up, short and long, which leave the screen (they grow by a tenth on landing) or hang off its middle. */
const lostMessages = (page) =>
  page.evaluate(() =>
    [
      ['מעולה! ⭐'],
      ['🔥 10 ברצף!', 'fire'],
      ['⬆️ עָלִית לְשָׁלָב 10 🏅 מדבקה חדשה!', 'fire'],
      ['📜 המסלול היומי הושלם! +20 🪙'],
      ['המצלמה לא נפתחה. אפשר לסובב את הגוף כאן, עם האצבע 🙂'],
    ].flatMap(([text, cls]) => {
      toast(text, cls);
      const el = document.querySelector('.toast');
      el.style.animation = 'none';
      const r = el.getBoundingClientRect(),
        [left, right] = [r.left - r.width / 20, innerWidth - r.right - r.width / 20];
      el.remove();
      return left < 0 || right < 0 || Math.abs(left - right) > 2 ? [`${text} (${left | 0}, ${right | 0})`] : [];
    }),
  );

for (const [name, { viewport }] of Object.entries({
  'a small phone': devices['Galaxy S8'],
  'a tablet': devices['Galaxy Tab S4'],
  'a tablet on its side': devices['Galaxy Tab S4 landscape'],
  'a computer': { viewport: { width: 1366, height: 768 } },
}))
  test.describe(`on ${name}`, () => {
    test.use({ viewport });
    test('nothing spills', async ({ page, site }) => {
      const found = [];
      for (const h of SCREENS) {
        await site.go(h, 500);
        found.push(...(await faults(page)));
      }
      expect([...found, ...(await lostMessages(page))]).toEqual([]);
      await site.go('math-addsub-play');
      await inRound(page);
      await expect(page.locator('.opt')).toHaveCount(4);
    });
  });
for (const by of ['the site', 'the phone'])
  test.describe(`large text by ${by}`, () => {
    test.use({ viewport: devices['Galaxy S8'].viewport });
    if (by === 'the phone')
      test.beforeEach(({ page }) =>
        page.addInitScript(() =>
          addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = '130%')),
        ),
      );
    test('nothing spills', async ({ page, site }) => {
      if (by === 'the site') {
        await site.go('a11y');
        await page.locator('.zooms button').last().click();
      }
      await page.evaluate(() => loadContent());
      const found = await lostMessages(page);
      for (const h of [...SCREENS, '#players', '#fin', '#eng-colors-learn', '#fin-smart-play', '#math-meas-play']) {
        await site.go(h, 400);
        found.push(...(await spills(page)));
        if (h !== '#players' && !(await page.locator('.menub .hav').isVisible()))
          found.push(`${h}: the player cannot be reached`);
      }
      await site.go('report');
      await page.fill('#dict textarea', 'הכתבה ביום רביעי:\nשָׁלוֹם, אנציקלופדיה');
      await page.getByRole('button', { name: /מוצאים את המילים/ }).click();
      expect([...found, ...(await spills(page))]).toEqual([]);
    });
  });
