// Outside the cabin and in the stories: the journey of ten tasks, a story the child leads, and a drawing that wakes up.
import { draw, expect, signIn, test } from './site.mjs';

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
  await page.locator('.journey').waitFor();
  await page.waitForTimeout(400);
  return was;
}

test('from the window out, in through the door, and away on a journey', async ({ page, site }) => {
  await page.click('.top .back');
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
test('a task passed builds a part, a failed one breaks it, and the way goes on by itself to its end', async ({
  page,
  site,
}) => {
  await site.go('journey');
  const [subject, questions, first] = await task(page, 'eng', 4);
  expect([subject, questions]).toEqual(['eng', 6]);
  expect((await trip(page)).n).toBe(1);
  await expect(page.locator('.steps .on')).toHaveCount(1);
  await task(page, 'math', 3); // half right is not enough
  expect((await trip(page)).n).toBe(1);
  await expect(page.locator('.part.broke')).toHaveCount(1);
  expect(await page.evaluate(() => me().hist.at(-1).sub)).toBe('math');

  // the last task here, and the way goes on by itself, with nothing to press
  await page.evaluate(() => (me().trip = { build: 'mill', season: 'summer', n: 9 }));
  await site.go('');
  await site.go('journey');
  const [, , last] = await task(page, 'eng', 6);
  expect(last, 'the tasks get harder on the way').toBeGreaterThan(first);
  await expect.poll(async () => (await trip(page)).build, { timeout: 15_000 }).toMatch(/boat|sled/); // a sled when there is snow
  await expect(page.locator('.subjects')).toBeVisible();
  // and at the end: home, where the friends wait
  const purse = await page.evaluate(() => {
    me().trip.n = 9;
    return me().coins;
  });
  await site.go('');
  await site.go('journey');
  await task(page, 'eng', 6);
  await expect(page.locator('#newtrip')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.walker')).toHaveCount(5);
  expect(await page.evaluate(() => me().coins)).toBeGreaterThanOrEqual(purse + 150);
  await page.click('.celebr', { timeout: 2000 }).catch(() => {}); // it leaves by itself too
  await page.click('#newtrip');
  expect(await trip(page)).toMatchObject({ build: 'bridge', n: 0 });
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
      const place = document.querySelector('.soil .landscape');
      if (!place) return;
      watch.disconnect();
      globalThis.first = getComputedStyle(place).opacity;
    }).observe(document.body, { childList: true, subtree: true });
  });
  await site.go('journey');
  await expect.poll(() => page.evaluate(() => globalThis.first)).toBe('1');
});
test('the hero stays by the work, is glad of every part, and walks only when the work moves', async ({
  page,
  site,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' }); // the weekly tests ask for little motion, and then no film is shown
  await page.evaluate(() => (me().trip = { build: 'mill', season: 'summer', n: 3 }));
  await site.go('journey');
  const hero = page.locator('.walker'),
    doing = (what) =>
      expect(hero.locator('> img').last()).toHaveAttribute('src', new RegExp(`-standing-${what}-.*avif`));
  // the cheer is short, and may be over before a busy computer looks
  await page.evaluate(() => {
    globalThis.cheers = 0;
    new MutationObserver((seen) => {
      for (const { target } of seen)
        if (target.closest('.walker') && target.dataset.doing === 'cheer') globalThis.cheers++;
    }).observe(document.body, { subtree: true, attributeFilter: ['data-doing'] });
  });
  await doing('rest');
  const left = () => hero.evaluate((x) => x.offsetLeft),
    from = await left();
  await expect(hero, 'the mill is on the left').not.toHaveClass(/mirrored/);
  await task(page, 'math', 6);
  await expect(page.locator('.part.grows')).toHaveCount(1);
  await expect(page.locator('.part.next'), 'what is seen through stays under the part that grows').toHaveCount(1);
  await expect.poll(() => page.evaluate(() => globalThis.cheers)).toBeGreaterThan(0);
  await doing('rest');
  expect(await left(), 'no walk without a reason').toBe(from);
  await task(page, 'math', 6);
  await doing('walk');
  await doing('rest');
  await expect.poll(left).toBeLessThan(from - 50);
  await expect(hero, 'and now on the right').toHaveClass(/mirrored/);
});
test('at night the hero gets a lantern after the first task, and all is seen well, also late in the evening', async ({
  page,
  site,
}) => {
  await page.clock.setFixedTime(new Date(2026, 9, 14, 22, 37));
  const at = async (n) => {
    await page.evaluate((n) => {
      me().trip = { build: 'bridge', season: 'autumn', n };
      save();
    }, n);
    await page.reload();
    if (await page.locator('.pcard').count()) await signIn(page);
    await site.go('journey');
    await expect(page.locator('.soil.whole .landscape')).toHaveCSS('opacity', '1');
    const picture = (await page.locator('.site').screenshot()).toString('base64');
    return page.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const small = Object.assign(new OffscreenCanvas(1, 1).getContext('2d'), { imageSmoothingQuality: 'high' });
      small.drawImage(img, 0, 0, 1, 1);
      return Math.max(...small.getImageData(0, 0, 1, 1).data.slice(0, 3));
    }, picture);
  };
  const dark = await at(0);
  await expect(page.locator('.guide p')).toContainText('עֲשָׁשִׁית');
  await expect(page.locator('.lantern')).toHaveCount(0);
  expect(dark, 'the moon is enough to see by').toBeGreaterThan(55);
  const lit = await at(1);
  await expect(page.locator('.lantern img')).toBeVisible();
  expect(lit, 'and with the lantern there is more light').toBeGreaterThan(dark + 5);
});
for (const [width, height] of [
  [360, 640],
  [412, 743],
  [820, 1180],
])
  test(`${width}×${height}: the journey fits the screen, and the hero is whole wherever they stand`, async ({
    page,
    site,
  }) => {
    await page.setViewportSize({ width, height });
    for (const build of ['bridge', 'mill', 'boat'])
      for (const n of [0, 1, 10]) {
        await page.evaluate((trip) => (me().trip = trip), { build, season: 'summer', n });
        await site.go('journey');
        const [hero, panel, overflow] = await page.evaluate(() => [
          document.querySelector('.walker').getBoundingClientRect().toJSON(),
          document.querySelector('.guide').getBoundingClientRect().toJSON(),
          document.documentElement.scrollHeight - innerHeight,
        ]);
        const where = `${build} ${n}`;
        // a tenth of the hero's picture is empty on each side
        expect(hero.left, where).toBeGreaterThan(-hero.width / 8);
        expect(hero.right, where).toBeLessThan(width + hero.width / 8);
        expect(hero.bottom, where).toBeLessThan(panel.top + 2);
        if (height > 700) expect(overflow, `${where}: nothing to scroll to`).toBeLessThanOrEqual(0);
        await site.go('outside');
      }
  });
