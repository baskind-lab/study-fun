// How the screens look: each is photographed at half its size and compared with its picture in tests/looks/, so nothing moves by accident.
// When the design changed on purpose: npm run looks takes the pictures again.
import { devices } from '@playwright/test';
import { expect, signUp, test } from './site.mjs';

const NOW = new Date('2026-01-14T10:00:00+02:00');
const SCREENS = {
  home: '#',
  maths: '#math',
  learn: '#math-addsub-learn',
  round: '#math-addsub-play',
  hebrew: '#heb',
  map: '#mol-ilmap-learn',
  clock: '#time-clock-learn',
  daily: '#daily',
  stories: '#story',
  drawing: '#draw',
  outside: '#outside',
  journey: '#journey',
  shop: '#shop',
  report: '#report',
  accessibility: '#a11y',
};
/** The same luck on every screen: every run draws the same ones. */
const LUCK = () => {
  let seed = 7;
  Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  addEventListener('hashchange', () => (seed = 7));
};
test.use({ deviceScaleFactor: 0.5, reducedMotion: 'reduce', timezoneId: 'Asia/Jerusalem', child: null });

for (const [device, { weather, only = Object.keys(SCREENS), viewport }] of Object.entries({
  phone: devices['Pixel 5'],
  computer: { viewport: { width: 1366, height: 768 } },
  'hot-phone': { ...devices['Pixel 5'], weather: { t: 31, code: 0 }, only: ['home'] },
}))
  test.describe(`on a ${device}`, () => {
    test.use({ viewport });
    for (const name of only)
      test(`${name} looks as it did`, async ({ page, site }) => {
        await page.clock.setFixedTime(NOW);
        if (weather) await page.route('**/weather.json', (r) => r.fulfill({ json: { ...weather, at: +NOW } }));
        await page.addInitScript(LUCK);
        await page.reload();
        await signUp(page, { sex: 'f' });
        await site.go('a11y'); // so that every screen is drawn anew, with the same luck
        await page.evaluate(() => loadContent());
        await site.go(SCREENS[name], 900);
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`${name}-${device}.webp`, { scale: 'device', maxDiffPixelRatio: 0.01 });
      });
  });
