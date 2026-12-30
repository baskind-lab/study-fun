// What moves by itself: the friends, the visitors of the home screen, and the world outside.
import { expect, signUp, test } from './site.mjs';

test.use({ child: null });

/** Remembers every use of the graphics chip that a big canvas makes; there is none here, so what asks for one is let through. */
const watchGraphics = (page, wanted) =>
  page.evaluate((wanted) => {
    globalThis.views = [];
    const open = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...how) {
      if (how[0]) how[0].failIfMajorPerformanceCaveat = false;
      const c = open.call(this, kind, ...how);
      if (kind === wanted && (kind === 'webgl2' || how[0]?.alpha === false)) globalThis.views.push(c);
      return c;
    };
  }, wanted);
/** The graphics chip was used, and is free again: later on a slow computer, which draws the last picture first. */
const expectNoGraphics = (page) =>
  expect
    .poll(() => page.evaluate(() => globalThis.views.length > 0 && globalThis.views.every((c) => c.isContextLost())), {
      timeout: 30_000,
    })
    .toBe(true);

test('the chosen hero moves, and so does the next one', async ({ site: { page } }) => {
  const hero = page.locator('.big-hero img');
  await expect(hero).toHaveAttribute('src', /-rest-.*avif/);
  const first = await hero.getAttribute('src');
  await page.click('.heroes .hc:not(.on)');
  await expect(hero).not.toHaveAttribute('src', first);
  await expect(hero).toHaveAttribute('src', /-rest-.*avif/);
});
test('a visitor comes and leaves', async ({ site: { page } }) => {
  await signUp(page);
  const guest = page.locator('#visitor img');
  await expect(guest).toHaveAttribute('src', /avif/, { timeout: 30_000 });
  await expect(guest).toHaveCount(0, { timeout: 30_000 });
});
test('the world outside moves, and lets the graphics chip go when it is left', async ({ site }) => {
  const { page } = site,
    moving = page.locator('.landscape > canvas');
  await watchGraphics(page, 'webgl');
  await signUp(page);
  await site.go('outside');
  await moving.first().waitFor({ state: 'attached' });
  await site.go('math');
  await expect(moving).toHaveCount(0);
  await expectNoGraphics(page);
});
test('who asked for no movement gets a still world', async ({ site }) => {
  await site.page.emulateMedia({ reducedMotion: 'reduce' });
  await signUp(site.page);
  await site.go('outside', 2500);
  await expect(site.page.locator('.landscape > canvas')).toHaveCount(0);
  for (const picture of await site.page.locator('.walker img').all())
    await expect(picture).toHaveAttribute('src', /webp/);
});
test('a tower stands in three dimensions, up to the flag', async ({ site }) => {
  test.slow(); // without a graphics chip the meadow takes its time
  const { page } = site;
  await page.emulateMedia({ reducedMotion: 'reduce' }); // the rope hangs still: every block lands on the tower
  await signUp(page);
  await watchGraphics(page, 'webgl2');
  await site.set({ lv: { 'math-tower': 1 } });
  await site.go('math-tower-play');
  const choice = await page.evaluate(() => {
    const { goal, stock } = G.q.tower,
      first = stock.findIndex((v) => stock.includes(goal - v) && goal !== 2 * v);
    return [first, stock.indexOf(goal - stock[first])];
  });
  for (const i of choice) {
    await page.locator('.stock button').nth(i).click({ timeout: 30_000 });
    await page.click('#drop', { timeout: 60_000 });
  }
  await expect.poll(() => page.evaluate(() => G.i)).toBe(1);
  expect(await page.evaluate(() => G.wrong)).toBe(0);
  await site.go('math');
  await expectNoGraphics(page);
});
