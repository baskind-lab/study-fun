// One world: what is seen through the cabin's window is what is found on going out – the season, the light and what falls.
import { expect, signIn, test } from './site.mjs';

const WEATHERS = {
  'a snowy night': { hour: 21, month: 1, t: -3, code: 73, is: ['winter', 'night', 'snow'] },
  'a rainy morning in autumn': { hour: 7, month: 10, t: 9, code: 61, is: ['autumn', 'dawn', 'rain'] },
  'a clear day in spring': { hour: 12, month: 4, t: 14, code: 0, is: ['spring', 'day', ''] },
  'a hot evening': { hour: 17, month: 7, t: 28, code: 1, is: ['summer', 'dusk', ''] },
  'a clear night in summer': { hour: 23, month: 7, t: 21, code: 0, is: ['summer', 'night', ''] },
  'a clear night in autumn': { hour: 22, month: 10, t: 11, code: 0, is: ['autumn', 'night', ''] },
};
/** The season of the picture, the light on it, what falls, and that every picture is there. */
const seen = (page) =>
  page.locator('.landscape').evaluate(async (world) => {
    const pictures = [...world.querySelectorAll('img')];
    // a film may take the place of a friend's picture just then
    await Promise.all(pictures.map((p) => p.decode().catch(() => p.decode())));
    const light = ['night', 'dawn', 'dusk', 'day'].find((l) => document.documentElement.classList.contains(l));
    return {
      is: [
        pictures[0].src.match(/(winter|spring|summer|autumn)-/)[1],
        light,
        ['rain', 'snow'].find((f) => world.querySelector(`.falls.${f}`)) ?? '',
      ],
      air: getComputedStyle(world.querySelector('.air')).background,
      shines: !!world.querySelector('.shine'),
    };
  });

for (const [name, { hour, month, t, code, is }] of Object.entries(WEATHERS))
  test(`${name} is the same through the window, outside and on the journey`, async ({ page, site }) => {
    const now = new Date(2026, month - 1, 14, hour);
    await page.clock.setFixedTime(now);
    await page.route('**/weather.json', (r) => r.fulfill({ json: { t, code, at: +now } }));
    await page.evaluate(() => localStorage.removeItem('weather'));
    await page.reload();
    if (await page.locator('.pcard').count()) await signIn(page);
    await site.go('', 600);
    const inside = await seen(page);
    expect(inside.is).toEqual(is);
    expect(inside.shines).toBe(is[1] === 'night');
    for (const where of ['outside', 'journey']) {
      await site.go(where, 600);
      expect(await seen(page), where).toEqual(inside);
    }
  });
