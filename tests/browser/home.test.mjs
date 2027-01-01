// The home screen: its doors, the search, the rooms behind the doors, and that it fits a phone and lets it rest.
import { expect, pickGrade, test } from './site.mjs';

const doors = (page) => page.locator('.door');

test('sign-up is asked for first', async ({ page }) => {
  await page.goto('?e2e');
  await expect(page.locator('#pname')).toBeVisible();
});
test('six doors, the cuckoo clock that leads to Time, and today’s path', async ({ page, site }) => {
  await expect(doors(page)).toHaveCount(6);
  await expect(page.locator('a.cuckoo[href="#time"]')).toHaveCount(1);
  await expect(page.locator('#mine a[href="#daily"]')).toHaveCount(1);
  await expect(page.locator('.hometiles')).toHaveCount(0);
  await expect(page).toHaveTitle(/לומדים עם חברים/);
  // the younger see only doors with topics for them
  await pickGrade(page, 1);
  await site.go('');
  expect(await doors(page).count()).toBeGreaterThan(0);
  await pickGrade(page, 3);
  await site.go('');
  await expect(doors(page)).toHaveCount(6);
});
test('a door creaks as it opens', async ({ site: { page } }) => {
  await page.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...at) {
      globalThis.creaked = this.buffer.duration;
      return start.apply(this, at);
    };
  });
  await doors(page).first().click();
  await page.waitForFunction(() => globalThis.creaked > 1, null, { timeout: 20_000 });
});
test('time, money and thinking lead back to where they open from', async ({ page, site }) => {
  const back = page.locator('.top .back');
  await site.go('math');
  await expect(page.locator('.topic a[href="#fin"], .topic a[href="#logic"]')).toHaveCount(2);
  await expect(page.locator('.topic a[href="#time"]')).toHaveCount(0); // only from the clock
  await site.go('time');
  await expect(back).toHaveAttribute('href', '#');
  await site.go('fin');
  await expect(back).toHaveAttribute('href', '#math');
});
test('the search hangs what it finds in place of the doors', async ({ page, site }) => {
  const search = async () => {
    await page.click('[popovertarget="menu"]');
    await page.click('#menu [href="#search"]');
    await page.fill('.find', 'כפל');
  };
  await search();
  await expect(page.locator('.topic a.play[href="#math-mul-play"]')).toHaveCount(1);
  await expect(doors(page)).toHaveCount(0);
  await page.locator('.topic a.learn').first().click();
  await expect(page).toHaveURL(/#math-mul-learn$/);
  await site.go('');
  await search();
  await page.click('.top .back');
  await expect(doors(page)).toHaveCount(6);
});
test('a round is played in the room that was seen through the door', async ({ page, site }) => {
  const picture = (sel) =>
    page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundImage.match(/[^/]+\.webp/)?.[0]);
  const seen = await picture('.door[href="#sci"] .droom');
  expect(seen).toMatch(/^sci/);
  await site.go('sci');
  await expect.poll(() => picture('#bg')).toBe(seen);
  await page.locator('.topic a.play').first().click();
  await expect(page).toHaveURL(/#game$/);
  await expect.poll(() => picture('#bg')).toBe(seen);
  await site.go('');
  await expect.poll(() => picture('#bg')).not.toBe(seen);
});
test('the house on the sign is on every screen, and leads home even out of a round', async ({ page, site }) => {
  for (const h of ['math', 'math-addsub-learn', 'math-addsub-play', 'report', 'shop', 'players']) {
    await site.go(h);
    await page.click('.top .home');
    await expect(page.locator('.outside')).toBeVisible();
  }
});
test('the whole sign leads home; in a round only the house on it does', async ({ page, site }) => {
  const name = page.locator('.top .ttl');
  await site.go('math-addsub-play');
  await name.click({ force: true });
  expect(await site.hash()).toBe('#game');
  await site.go('math');
  await name.click({ force: true });
  await expect.poll(site.hash).toBe('#outside');
});
test('each menu is whole on the screen under its button, and the genie tells how the site works', async ({
  site: { page },
}) => {
  for (const [menu, things] of [
    ['mine', 8],
    ['menu', 6],
  ]) {
    await page.click(`[popovertarget="${menu}"]`);
    await expect(page.locator(`#${menu} > :is(a, button):visible`)).toHaveCount(things);
    await expect(page.locator(`#${menu}`)).toBeInViewport({ ratio: 1 });
  }
  await page.click('[popovertarget="howto"]');
  await expect(page.locator('#howto .hpic')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.move(0, 0);
  await page.hover('[popovertarget="howto"]'); // with a mouse, resting on the i calls it too
  await expect(page.locator('#howto')).toBeVisible();
});

test.describe('on an ordinary phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the whole room is seen without scrolling, and the doors stand on the floor beside the stove', async ({
    page,
    site,
  }) => {
    await site.set({ last: 'math-numbers' }); // a long name on the board that leads back
    await site.go('math');
    await site.go('');
    await page.evaluate(() => document.documentElement.classList.add('dusk')); // the stove lights up the wall
    // the doors are still rising to their places when the screen opens
    await page.waitForFunction(() => {
      const foot = (el) => el.getBoundingClientRect().bottom,
        [left, right] = [...document.querySelectorAll('.door:not(.win)')].map(foot);
      return (
        document.documentElement.scrollHeight <= innerHeight &&
        Math.abs(left - right) < 2 &&
        foot(document.querySelector('.stove')) > left
      );
    });
  });
});
test('a phone lying on the table with the home screen on does not get warm', async ({
  site: { page },
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium tells');
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Performance.enable');
  const layouts = async () =>
    (await devtools.send('Performance.getMetrics')).metrics.find((m) => m.name === 'LayoutCount').value;
  await page.waitForTimeout(1500);
  const rested = await layouts();
  await page.waitForTimeout(3000);
  expect(((await layouts()) - rested) / 3, 'laid out times a second').toBeLessThanOrEqual(8);
});
