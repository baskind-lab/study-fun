// Outside the cabin and in the stories: the journey of ten tasks, a story the child leads, and a drawing that wakes up.
import { draw, expect, test } from './site.mjs';

const trip = (page) => page.evaluate(() => me().trip);
/** A task in a subject, with so many questions right at the first try; what it was: [subject, questions, level]. */
async function task(page, subject, right) {
  await page.click(`[data-subject="${subject}"]`);
  await page.waitForFunction(() => G?.task && G.q && !G.done && location.hash === '#game');
  const was = await page.evaluate(() => [G.key.split('-')[0], G.n, G.l]);
  await page.evaluate((good) => {
    G.i = G.n - 1;
    G.good = good - 1;
    correct();
  }, right);
  await page.locator('.subjects, #newtrip').first().waitFor();
  await page.waitForTimeout(400);
  return was;
}

test('from the window out, in through the door, and away on a journey', async ({ page, site }) => {
  await page.click('.goout');
  await page.click('.way.in');
  await expect(page.locator('.door').first()).toBeVisible();
  expect(await site.hash()).toBe('');
  await site.go('outside');
  await page.click('.way:not(.in)');
  await expect(page.locator('.subjects')).toBeVisible();
  expect(await site.hash()).toBe('#journey');
  expect((await trip(page)).n).toBe(0);
  await expect(page.locator('.part.next')).toBeVisible();
  await expect(page.locator('.part')).toHaveCount(1);
});
test('a task passed builds a part, a failed one breaks it, and the tenth ends the journey', async ({ page, site }) => {
  await site.go('journey');
  const [subject, questions, first] = await task(page, 'eng', 4);
  expect([subject, questions]).toEqual(['eng', 6]);
  expect((await trip(page)).n).toBe(1);
  await expect(page.locator('.steps .on')).toHaveCount(1);
  await task(page, 'math', 3); // half right is not enough
  expect((await trip(page)).n).toBe(1);
  await expect(page.locator('.part.broke')).toHaveCount(1);
  expect(await page.evaluate(() => me().hist.at(-1).sub)).toBe('math');

  const { purse, build } = await page.evaluate(() => {
    me().trip.n = 9;
    return { purse: me().coins, build: me().trip.build };
  });
  await site.go('');
  await site.go('journey');
  const [, , last] = await task(page, 'eng', 6);
  expect(last, 'the tasks get harder on the way').toBeGreaterThan(first);
  expect(await page.evaluate(() => me().coins)).toBeGreaterThanOrEqual(purse + 50);
  await page.click('.celebr', { timeout: 2000 }).catch(() => {}); // it leaves by itself too
  await page.click('#newtrip');
  const next = await trip(page);
  expect(next.n).toBe(0);
  expect(next.build).not.toBe(build);
});
test('a story of the child’s own is read to its end, which is kept', async ({ page, site }) => {
  await site.go('story');
  await page.click('a[href="#story-dragon"]');
  await page.locator('.tale').waitFor();
  while (!(await page.locator('#again').count())) {
    while (await page.locator('.qpic').count()) {
      await page.locator('.opt:not(.ok, .no)').first().click();
      await page.waitForTimeout(300);
    }
    await page.locator('.ways button').first().click();
  }
  expect(await page.evaluate(() => me().tales)).toEqual([expect.stringMatching(/^dragon-/)]);
  await page.click('header a.back, .top a.back');
  await expect.poll(site.hash).toBe('#story');
});
test('a drawing wakes up and lives in the cabin; an empty sheet does not', async ({ page, site }) => {
  await site.go('draw');
  await page.click('#wake');
  expect(await page.evaluate(() => me().pals ?? [])).toEqual([]);
  await draw(page, page.locator('.sheet'), [
    [0.3, 0.3],
    [0.6, 0.6],
  ]);
  await page.click('#wake');
  await expect(page.locator('.doors .pal')).toBeVisible();
  expect(await page.evaluate(() => me().pals[0].eyes.length)).toBe(2);
});
test('a place of the journey that was seen before is there at once, and does not fade in again', async ({
  page,
  site,
}) => {
  await site.go('journey');
  await expect(page.locator('.soil.whole')).toBeVisible();
  await site.go('math');
  await page.evaluate(() => {
    globalThis.first = undefined;
    new MutationObserver((_, watch) => {
      const place = document.querySelector('.soil');
      if (!place) return;
      watch.disconnect();
      globalThis.first = getComputedStyle(place).opacity;
    }).observe(document.body, { childList: true, subtree: true });
  });
  await site.go('journey');
  await expect.poll(() => page.evaluate(() => globalThis.first)).toBe('1');
});
test('once a part is built the hero walks on to the next, and turns to it', async ({ page, site }) => {
  await page.evaluate(() => (me().trip = { build: 'mill', season: 'summer', n: 3 }));
  await site.go('journey');
  const hero = page.locator('.walker'),
    doing = (what) => expect(hero.locator('img').last()).toHaveAttribute('src', new RegExp(`-standing-${what}-.*avif`));
  await doing('rest');
  const left = () => hero.evaluate((x) => x.offsetLeft),
    from = await left();
  await expect(hero, 'the mill is on the right').toHaveClass(/mirrored/);
  await task(page, 'math', 6);
  await doing('walk');
  await doing('rest');
  expect(await left()).toBeGreaterThan(from + 50);
  await expect(hero, 'and now on the left').not.toHaveClass(/mirrored/);
});
