// Who plays: a guest, brothers and sisters with secret codes, the parents' lock, and signing out by itself.
import {
  endRound,
  expect,
  goIn,
  helpers,
  pickGrade,
  signIn,
  signUp,
  startRound,
  test,
  typeCode,
  unlock,
} from './site.mjs';

const cards = (page) => page.locator('.pcard');

test('after signing out the site asks who plays, and no screen opens without a player', async ({ page, site }) => {
  await page.click('[popovertarget="mine"]');
  await page.click('[data-exit]');
  await expect(cards(page)).toHaveCount(1);
  await site.go('shop');
  await expect(cards(page)).toHaveCount(1);
});
test('a guest gets in with one choice, plays, and leaves nothing behind', async ({ page, site }) => {
  await page.click('[popovertarget="mine"]');
  await page.click('[data-exit]');
  await cards(page).waitFor();
  await site.go('shop');
  await page.click('#guest');
  await page.click('.reg [data-gr="2"]');
  await expect.poll(site.hash).toBe('#shop'); // the screen asked for before
  expect(await page.evaluate(() => [me().name, me().gr])).toEqual(['אורח', 2]);
  await site.go('math');
  await startRound(page, 'a.play[href="#math-addsub-play"]');
  await endRound(page);
  await page.reload();
  await expect(cards(page)).toHaveCount(1);
  expect(await page.evaluate(() => !me() && !localStorage.hmf1.includes('אורח'))).toBe(true);
});
test('another player: added and deleted behind the lock, and switched to with a code', async ({ page, site }) => {
  await site.go('players');
  await page.click('.join');
  await unlock(page);
  await signUp(page, { name: 'שני', sex: 'f', gr: 2, code: [5, 6, 7, 8] });
  await site.go('players');
  await page.locator('.hc').first().click();
  await typeCode(page, [9, 9, 9, 9]);
  await page.waitForTimeout(200);
  await typeCode(page);
  await expect.poll(() => page.evaluate(() => me().name)).toBe('בודק');
  await site.go('players');
  await page.locator('.hc').nth(1).click();
  await page.click('.pcard .x');
  await page.click('.pcard .x');
  await unlock(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.hmf1).players.map((p) => p.name))).toEqual(['בודק']);
});
test('the grade changes only with the right answer to the parents’ lock', async ({ site: { page } }) => {
  const grade = () => page.evaluate(() => me().gr);
  await pickGrade(page, 1, false);
  expect(await grade()).toBe(3);
  await pickGrade(page, 1);
  expect(await grade()).toBe(1);
});
test('a refresh does not sign out; a new visit, or a quarter of an hour without a touch, does', async ({
  site: { page },
}) => {
  await page.reload();
  await expect(page.locator('.menub .hav')).toBeVisible();
  const visit = await page.context().newPage();
  await visit.clock.install();
  await visit.goto('?e2e');
  await signIn(visit);
  await visit.clock.fastForward(14 * 60_000);
  await expect(visit.locator('.outside')).toBeVisible();
  await visit.clock.fastForward(2 * 60_000);
  await expect(cards(visit)).toHaveCount(1);
  // guessing a brother's code: after five wrong ones even the right one has to wait
  await visit.locator('.pcard .hc').first().click();
  for (let i = 0; i < 6; i++) {
    await typeCode(visit, i < 5 ? [9, 9, 9, 9] : undefined);
    await visit.waitForTimeout(300);
  }
  await expect(visit.locator('.fb')).toContainText('חצי דקה');
  await visit.clock.runFor(31_000);
  await typeCode(visit);
  await expect(visit.locator('.outside')).toBeVisible();
});
test('a saved backup opens again behind the lock, and a wrong file is turned away', async ({ page, site }) => {
  await site.set({ coins: 77 });
  await site.go('report');
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#bksave')]),
    saved = Buffer.concat(await (await file.createReadStream()).toArray()),
    load = (name, buffer) => page.setInputFiles('#bkload', { name, mimeType: 'application/json', buffer });
  await load('bad.json', Buffer.from('{"app":"x"}'));
  await page.waitForTimeout(300);
  await expect(page.locator('.gate')).toHaveCount(0);
  await site.set({ coins: 0 });
  page.once('dialog', (d) => d.accept());
  await load('backup.json', saved);
  await unlock(page).catch(() => {}); // the page opens anew under it
  await cards(page).waitFor();
  await signIn(page);
  await goIn(page);
  expect(await page.evaluate(() => me().coins)).toBe(77);
  await helpers(page).go('report');
  await expect(page.locator('#bksave')).toBeVisible();
});
test('a forgotten code: behind the parents’ lock a new one is pressed twice, and the player is in', async ({
  page,
  site,
}) => {
  await site.go('players');
  await page.locator('.pcard .hc').first().click();
  await page.click('#forgot');
  await unlock(page);
  const codes = page.locator('#codes');
  const press = async (...code) => {
    for (const k of code) await codes.locator(`[data-k="${k}"]`).click();
    await page.waitForTimeout(250);
  };
  await press(5, 6, 7, 8);
  await press(5, 6, 7, 9);
  await expect(codes).toContainText('לא היו אותו דבר');
  await press(5, 6, 7, 8);
  await press(5, 6, 7, 8);
  await expect(codes).toHaveCount(0);
  await expect(page.locator('.outside')).toBeVisible();
  // and from the menu, back to the one before
  await page.click('[popovertarget="mine"]');
  await page.click('#newcode');
  await unlock(page);
  await press(1, 2, 3, 4);
  await press(1, 2, 3, 4);
  await expect(page.locator('.toast')).toContainText('הקוד הוחלף');
  await site.go('players');
  await signIn(page);
});
test('the secret code is four dots in a row, one for each digit', async ({ page, site }) => {
  await site.go('players');
  await page.locator('.pcard .hc').first().click();
  await page.click('.kp [data-k="1"]');
  const dots = page.locator('.codedots');
  await expect(dots.locator('i')).toHaveCount(4);
  await expect(dots.locator('i.on')).toHaveCount(1);
  expect((await dots.boundingBox()).height, 'only the dots, no sheet of paper').toBeLessThan(30);
  const place = (k) => page.locator(`.kp [data-k="${k}"]`).boundingBox(),
    [eight, zero, nine, erase] = await Promise.all(['8', '0', '9', '⌫'].map(place));
  expect([zero.x, erase.x], 'as on a phone: 0 under the 8, and the eraser on its right').toEqual([eight.x, nine.x]);
  expect(erase.y).toBe(zero.y);
});

test.describe('before anyone signs up', () => {
  test.use({ child: null });
  test('the pages on privacy and accessibility are open, and lead back to signing up', async ({ page, site }) => {
    for (const [name, title] of [
      ['privacy', 'פרטיות ותנאים'],
      ['a11y', 'נגישות'],
    ]) {
      await page.locator(`.foot a[href="#${name}"]`).click();
      await expect(page.locator('h1')).toHaveText(title);
      expect(await site.hash()).toBe(`#${name}`);
      await page.locator('.top .back').click();
      await expect(page.locator('#pname')).toBeVisible();
    }
  });
  test('what is missing is said beside it, and only until it is filled in', async ({ site: { page } }) => {
    const note = page.locator('.reg .fb');
    await page.click('#go');
    await expect(note).toContainText('בֵּן');
    await expect(note).toBeInViewport();
    await page.click('[data-g="f"]');
    await page.click('.reg [data-gr="3"]');
    await expect(note).toContainText('4 ספרות');
    for (const k of [1, 2, 3, 4]) await page.click(`.kp [data-k="${k}"]`);
    await expect(note).toHaveText('כתבו את השם שלכם');
    await page.fill('#pname', 'נועה');
    await expect(note).toHaveCount(0);
  });
  test('nothing moves while the code is pressed, and the keyboard for the name opens only after it', async ({
    site: { page },
  }) => {
    const key = page.locator('.kp [data-k="5"]'),
      top = async () => Math.round((await key.boundingBox()).y);
    await key.scrollIntoViewIfNeeded();
    const before = await top();
    for (let i = 0; i < 4; i++) {
      await key.click();
      expect(await top()).toBe(before);
    }
    expect((await page.locator('#pname').boundingBox()).y).toBeGreaterThan(before);
  });
  test('a sign-up in the middle is not lost by the sign on top or the page on privacy', async ({ site: { page } }) => {
    await page.fill('#pname', 'נועה');
    await page.click('[data-g="f"]');
    await page.click('.reg [data-gr="3"]');
    await page.click('.top .home');
    await expect(page.locator('#pname')).toHaveValue('נועה');
    await page.locator('.foot a[href="#privacy"]').click();
    await page.locator('.top .back').click();
    await expect(page.locator('#pname')).toHaveValue('נועה');
    await expect(page.locator('.sex .on')).toHaveAttribute('data-g', 'f');
    await expect(page.locator('.grades .on')).toHaveAttribute('data-gr', '3');
  });
});
