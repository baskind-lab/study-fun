// Pictures that say something wrong when they are out of place: the moving photograph of a room, and the names on the map.
import { expect, inRound, test } from './site.mjs';

test('the photograph above a board fills its band all the way round the room', async ({ page, site }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' }); // the weekly tests ask for little motion, and then it stands still
  await site.go('math');
  const gaps = await page.locator('.room > div').evaluate((strip) => {
    const [around] = strip.getAnimations(),
      { duration } = around.effect.getComputedTiming();
    return [0, 0.25, 0.5, 0.75, 0.99].filter((part) => {
      around.currentTime = duration * part;
      const { left, right } = strip.getBoundingClientRect();
      return left > 0 || right < innerWidth;
    });
  });
  expect(gaps).toEqual([]);
});
test('no name on the map of Israel covers a place', async ({ page, site }) => {
  await site.go('mol-ilmap-learn');
  const covered = await page.locator('.ilmap').evaluate((map) => {
    const box = (el) => el.getBoundingClientRect(),
      places = [...map.querySelectorAll('circle')].map(box);
    return [...map.querySelectorAll('.sm')]
      .filter((name) => {
        const n = box(name),
          air = n.height / 4; // over the letters and under them
        // the middle of the place: Firefox measures a pixel more all around
        return places.some(({ x, y, width, height }) => {
          const across = x + width / 2,
            down = y + height / 2;
          return across > n.left - 2 && across < n.right + 2 && down > n.top + air && down < n.bottom - air;
        });
      })
      .map((name) => name.textContent);
  });
  expect(covered).toEqual([]);
});
test('the names on the map do not run into each other, nor out of it', async ({ page, site }) => {
  await site.go('mol-ilmap-learn');
  const bad = await page.locator('.ilmap').evaluate((map) => {
    const edge = map.getBoundingClientRect(),
      names = [...map.querySelectorAll('.sm')].map((n) => [n.textContent, n.getBoundingClientRect()]);
    return names.flatMap(([a, p], i) => [
      ...(p.left < edge.left || p.right > edge.right ? [`${a} is cut`] : []),
      ...names.slice(i + 1).flatMap(([b, q]) => {
        const across = Math.min(p.right, q.right) - Math.max(p.left, q.left),
          down = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        return across > 1 && down > p.height / 3 ? [`${a} is on ${b}`] : []; // over the letters there is air
      }),
    ]);
  });
  expect(bad).toEqual([]);
});
test.describe('in kindergarten', () => {
  test.use({ child: { gr: 0 } });
  test('things that are put together stand in two groups, with the plus between them', async ({ page, site }) => {
    await site.set({ lv: { 'math-kadd': 1 } });
    await site.go('math-kadd-play');
    await inRound(page);
    await page.locator('.qpic .kset').first().waitFor();
    const [a, plus, b] = await page
      .locator('.kjoin > *')
      .evaluateAll((parts) => parts.map((x) => ((r) => [r.left, r.right])(x.getBoundingClientRect())));
    expect(a[0]).toBeGreaterThanOrEqual(plus[1]); // from right to left
    expect(plus[0]).toBeGreaterThanOrEqual(b[1]);
  });
});
test('another example is offered only after the answer of this one', async ({ page, site }) => {
  await site.go('logic-odd-learn');
  await expect(page.locator('.kset')).toHaveCount(4);
  await expect(page.locator('#lnew')).toBeHidden();
  await page.click('#lgo');
  await expect(page.locator('#lnew')).toBeVisible();
});
