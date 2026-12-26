// A practice round from its first question to what it leaves behind, the three bonus games, and what is drawn in lessons.
import { draw, endRound, expect, inRound, openBonus, play, test, today, withPairs } from './site.mjs';

test('ten right answers: coins, a higher level, a day streak, and one line in the history', async ({ page, site }) => {
  await site.go('math-addsub-play');
  await inRound(page);
  for (let i = 0; i < 10; i++) {
    await page.waitForFunction((i) => G.i === i && !G.busy, i);
    // with the number keys
    if (await page.evaluate(() => !G.q.type))
      await page.keyboard.press(String(1 + (await page.evaluate(() => G.q.opts.findIndex((o) => o.v === G.q.ans)))));
    else await page.evaluate(() => correct());
  }
  await expect(page.locator('.score')).toContainText('10 מתוך 10');
  await expect.poll(() => page.evaluate(() => me().streak?.n)).toBe(1);
  await expect.poll(() => page.evaluate(() => me().coins)).toBeGreaterThanOrEqual(10);
  const scores = () => page.evaluate(() => me().hist.map((h) => h.s));
  expect(await scores()).toEqual([100]);
  expect(await page.evaluate(() => me().lv['math-addsub'])).toBeGreaterThan(3);
  await endRound(page); // the finish screen once more does not count it again
  expect(await scores()).toEqual([100]);
});
test('what a right answer sends flying is there, and gone again', async ({ page, site }) => {
  test.skip(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));
  await site.go('math-addsub-play');
  await inRound(page);
  await play(page, 1);
  await expect(page.locator('body > canvas')).toHaveCount(1); // canvas-confetti
  await expect(page.locator('body > canvas')).toHaveCount(0, { timeout: 25_000 }); // slow where frames are few
});

test.describe('the bonus games', () => {
  test.beforeEach(async ({ page, site }) => {
    await site.set({ quest: today(), gr: 1 });
    const [s, t] = await withPairs(page);
    await site.go(`${s}-${t}-play`);
    await inRound(page);
  });
  test('the time challenge ends with a score', async ({ page }) => {
    await openBonus(page, 'speed');
    await expect(page.locator('.timer')).toBeVisible(); // the chest opens first
    await page.locator('#sp .opt').first().click();
    await page.evaluate(() => (SP.left = 0));
    await expect(page.locator('#again')).toBeVisible();
  });
  test('the memory game can be won', async ({ page }) => {
    await openBonus(page, 'memory');
    const card = (i) => page.locator('.memc').nth(i);
    await card(0).waitFor();
    const n = await page.locator('.memc').count(),
      seen = [];
    // turn the cards two by two to learn them, then match the pairs
    for (let i = 0; i < n; i++) {
      // turned and read in one go: it soon turns back
      seen[i] = await card(i).evaluate(async (b) => {
        b.click();
        await new Promise((done) => setTimeout(done));
        return b.ariaLabel;
      });
      if (i % 2) await page.waitForTimeout(1300);
    }
    for (let i = 0; i < n; i++) {
      const j = seen.indexOf(seen[i], i + 1);
      if (j < 0 || (await card(i).evaluate((b) => b.classList.contains('got')))) continue;
      await card(i).click();
      await card(j).click();
      await page.waitForTimeout(300);
    }
    await expect(page.locator('#again')).toBeVisible();
  });
});
test('the balloon race ends with a score', async ({ page, site }) => {
  await site.set({ quest: today() });
  await site.go('math-addsub-play');
  await inRound(page);
  await openBonus(page, 'balloons');
  await page.waitForFunction(() => globalThis.B?.bals?.length > 1);
  for (const right of [false, true]) {
    await page.evaluate((right) => {
      B.qn = B.total;
      const { el } = B.bals.find((x) => (x.o.v === B.q.ans) === right && !x.popped) ?? {};
      el?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      el?.click();
    }, right);
    await page.waitForTimeout(1500);
  }
  await expect(page.locator('#again')).toBeVisible();
});
test('the solids of the shapes lesson turn under a finger', async ({ page, site }) => {
  await site.go('math-shapes-learn');
  const solids = page.locator('.solid3d canvas');
  await expect(solids).toHaveCount(6);
  await draw(page, solids.first(), [
    [0.3, 0.4],
    [0.7, 0.6],
  ]);
});
test('the two numbers of a sum are told apart by the colour of their dots', async ({ site: { page } }) => {
  const colours = await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<div class="tenf"><i class="on"></i><i class="on two"></i></div>');
    return [...document.querySelectorAll('.tenf i')].map((i) => getComputedStyle(i, '::after').backgroundColor);
  });
  expect(new Set(colours).size).toBe(2);
});
