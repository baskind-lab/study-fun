// Coins, the shop and the collection of squishies.
import { expect, test } from './site.mjs';

test('buying: the change question gives a bonus, and the squishy joins the collection until it bursts', async ({
  page,
  site,
}) => {
  await site.set({ coins: 500 });
  await site.go('shop');
  await page.locator('.buy').first().click();
  await page.click('.flagd[open] button[value="455"]'); // how many coins are left?
  await expect.poll(() => page.evaluate(() => me().coins)).toBe(458);
  expect(await page.evaluate(() => me().squishies.some((x) => x.shopId === 'sq0'))).toBe(true);
  const mine = page.locator('.mineg button'),
    collection = async () => {
      await site.go('');
      await site.go('shop');
      await page.click('.tabs button:last-child');
    };
  await collection();
  await expect(mine.first()).toBeVisible();
  const had = await mine.count();
  await mine.first().evaluate((b) => {
    for (let i = 0; i < 10; i++) b.click();
  });
  await page.waitForTimeout(600);
  await collection();
  await expect(mine).toHaveCount(had - 1);
});
test('a pressed button keeps the size of its text', async ({ page, site }) => {
  test.skip(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)); // then there is no ripple
  await site.go('shop');
  const [ripple, before, after] = await page
    .locator('.tabs button')
    .first()
    .evaluate(async (tab) => {
      const size = () => getComputedStyle(tab).fontSize,
        before = size();
      tab.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      const ripple = !!tab.querySelector('.inkwrap'); // now: on a busy computer it may be gone two frames later
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return [ripple, before, size()];
    });
  expect(ripple).toBe(true);
  expect(after).toBe(before);
});
