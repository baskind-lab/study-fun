// The report and what a parent does there: levels, the teacher's words, mistakes that were reported, the topic of the week.
import { expect, inRound, play, test, today, unlock } from './site.mjs';

test('the report maps the skills of every subject', async ({ page, site }) => {
  await site.go('report');
  await page.locator('.rsub').evaluateAll((all) => all.forEach((d) => (d.open = true)));
  await expect(page.locator('.skills')).toHaveCount(9);
  await page.getByRole('button', { name: /העתקת הדוח/ }).click();
});
test('a parent sets a topic’s level, and the lock is asked once', async ({ page, site }) => {
  await site.go('report');
  await page.locator('.rsub').evaluateAll((all) => all.forEach((d) => (d.open = true)));
  const level = page.locator('[data-lv="math-addsub"]'),
    up = page.locator('.levels li', { has: level }).locator('button').last(),
    was = Number(await level.innerText());
  await up.click();
  await unlock(page, false);
  await expect(level).toHaveText(String(was));
  await up.click();
  await unlock(page);
  await up.click();
  await expect(level).toHaveText(String(was + 2));
  expect(await page.evaluate(() => Math.floor(me().lv['math-addsub']))).toBe(was + 2);
});
test('a mistake reported from a question reaches the report, and can be cleared', async ({ page, site }) => {
  await site.go('math-addsub-play');
  await inRound(page);
  await page.click('[popovertarget="menu"]');
  await page.click('[data-flag]');
  await page.click('.flagd[open] label:nth-child(2)');
  await page.fill('.flagd[open] textarea', 'ניקוד');
  await page.click('.flagd[open] button[value="send"]');
  await site.go('report');
  await expect(page.locator('.flags li')).toHaveCount(1);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: /ניקוי/ }).click();
  await expect(page.locator('.flags li')).toHaveCount(0);
});
test('the flag is in the menu of every screen, and a report from outside a game keeps nothing of what was on it', async ({
  page,
  site,
}) => {
  for (const screen of ['', 'report', 'a11y']) {
    await site.go(screen);
    await page.click('[popovertarget="menu"]');
    await page.click('[data-flag]');
    await page.fill('.flagd[open] textarea', 'לא עובד');
    await page.click('.flagd[open] button[value="send"]');
  }
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('reports')));
  expect(kept.map((r) => [r.where, r.note, r.seen])).toEqual([
    ['מסך ראשי', 'לא עובד', ''],
    ['דוח התקדמות', 'לא עובד', ''],
    ['נגישות', 'לא עובד', ''],
  ]);
});
test('the teacher’s message: its words, a reminder at home, the lesson, and removing it', async ({ page, site }) => {
  await site.go('report');
  await page.fill('#dict textarea', 'הורים יקרים, הכתבה ביום רביעי:\nשָׁלוֹם, בַּיִת\nיֶלֶד יָפֶה');
  await page.getByRole('button', { name: /מוצאים את המילים/ }).click();
  await expect(page.locator('.dictl li')).toHaveCount(3);
  await page.fill('.dicton input', today(5));
  await page.getByRole('button', { name: /✔ שמירה/ }).click();
  await unlock(page);
  await expect(page.locator('#dict a[href*="calendar.google.com"]')).toHaveCount(1);
  await site.go('');
  await expect(page.locator('#dictn')).toContainText('עוד 5 ימים');
  await site.go('heb-dict-learn');
  await expect(page.locator('.wl').first()).toContainText('שָׁלוֹם');
  await site.go('report');
  await page.locator('#dict').getByRole('button', { name: /מחיקה/ }).click();
  await unlock(page);
  await expect(page.locator('#dict textarea')).toHaveCount(1);
});
test('the daily path marks what is done, and the topic of the week leads it', async ({ page, site }) => {
  await site.set({ gr: 4 });
  await site.go('daily');
  await page.locator('.path a').first().click();
  await inRound(page);
  await play(page);
  await site.go('daily');
  await expect(page.locator('.path li.done')).toHaveCount(1);
  await site.go('report');
  await page.selectOption('.focus select', { index: 1 });
  await page.click('.focus button');
  await unlock(page);
  await site.go('daily');
  await expect(page.locator('.path li small').first()).toContainText('נושא השבוע');
});
