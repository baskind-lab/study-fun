// What moves by itself: the friends, the visitors of the home screen, and the world outside.
import { expect, signUp, test } from './site.mjs';

test.use({ child: null });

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
  await page.evaluate(() => {
    globalThis.views = [];
    const open = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...how) {
      const c = open.call(this, kind, ...how);
      if (kind === 'webgl' && how[0]?.alpha === false) globalThis.views.push(c);
      return c;
    };
  });
  await signUp(page);
  await site.go('outside');
  await moving.first().waitFor({ state: 'attached' });
  await site.go('math');
  await expect(moving).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => globalThis.views.length && globalThis.views.every((c) => c.isContextLost())))
    .toBe(true);
});
test('who asked for no movement gets a still world', async ({ site }) => {
  await site.page.emulateMedia({ reducedMotion: 'reduce' });
  await signUp(site.page);
  await site.go('outside', 2500);
  await expect(site.page.locator('.landscape > canvas')).toHaveCount(0);
  await expect(site.page.locator('.walker img')).toHaveAttribute('src', /webp/);
});
