// Coins, the shop, the collection of squishies and the weekly chest.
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
test('five days of practice in a week open the chest', async ({ page, site }) => {
  const owned = await page.evaluate(() => {
    const p = me(),
      sun = new Date();
    sun.setHours(12, 0, 0, 0);
    sun.setDate(sun.getDate() - sun.getDay());
    for (let d = 0; d < 5; d++) p.hist.push({ sub: 'math', tp: 'add', l: 1, s: 90, t: +sun + d * 864e5 });
    p.chest = undefined;
    save();
    return p.squishies.length;
  });
  await site.go('shop');
  await site.go('');
  await page.click('.menub.ready');
  await page.click('#chest.ready');
  await expect.poll(() => page.evaluate(() => me().squishies.length)).toBe(owned + 1);
  await page.locator('#menu').waitFor({ state: 'hidden' });
  await page.click('.menub');
  await page.click('#chest');
  await expect(page.locator('.toast')).toContainText('יום ראשון'); // when the next one comes
});
