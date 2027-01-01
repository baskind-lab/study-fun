// The menus on top: the same on every screen, whole at every width, and every link in them opens what it says.
import { expect, test } from './site.mjs';

const SCREENS = [
  '',
  'search',
  'outside',
  'math',
  'math-addsub-learn',
  'math-addsub-play',
  'daily',
  'shop',
  'story',
  'draw',
];
const MORE = ['journey', 'report', 'cert', 'a11y', 'privacy', 'time'];
const SITE = ['חיפוש', 'צלילים', 'עזרה', 'מצאתי טעות', 'נגישות', 'פרטיות ותנאי שימוש'];
const MINE = ['מסלול יומי', 'חנות', 'הסיפור שלי', 'ציור חי', 'דוח להורים', 'כיתה', 'החלפת קוד', 'החלפת שחקן'];

/** Opens a menu and reads it: what is written in it, and what is cut, covers another or stands at another height. */
async function read(page, id) {
  await page.click(`[popovertarget="${id}"]`);
  await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 1 });
  const menu = await page.locator(`#${id}`).evaluate((nav) => {
    const shelf = nav.getBoundingClientRect(),
      things = [...nav.querySelectorAll(':scope > :is(a, button)')],
      box = (el) => el.getBoundingClientRect(),
      wrong = [];
    for (const t of things) {
      const name = t.textContent.trim(),
        label = box(t.querySelector('span:not(.sr)')),
        art = t.querySelector('svg');
      if (label.left < shelf.left || label.right > shelf.right) wrong.push(`${name}: cut`);
      if (label.width > box(t).width + 1) wrong.push(`${name}: wider than its place`);
      if (!art || Math.abs(art.clientHeight - things[0].querySelector('svg').clientHeight) > 1)
        wrong.push(`${name}: a picture of another height`);
    }
    return { names: things.map((t) => t.textContent.trim().replace(/\s+/g, ' ')), wrong };
  });
  await page.click(`[popovertarget="${id}"]`);
  await expect(page.locator(`#${id}`)).toBeHidden();
  return menu;
}
const whole = async (page, id, names, where) => {
  const menu = await read(page, id);
  expect(menu.wrong, where).toEqual([]);
  expect(menu.names.length, where).toBe(names.length);
  names.forEach((name, i) => expect(menu.names[i], where).toContain(name));
};

for (const width of [320, 390, 1366])
  test.describe(`${width} wide`, () => {
    test.use({ viewport: { width, height: 740 }, reducedMotion: 'reduce' });
    test('both menus are the same on every screen', async ({ page, site }) => {
      for (const h of [...SCREENS, ...MORE]) {
        await site.go(h, 300);
        await whole(page, 'menu', SITE, h);
        await whole(page, 'mine', MINE, h);
      }
    });
  });
test.describe('before anyone is in', () => {
  test.use({ child: null, viewport: { width: 320, height: 740 }, reducedMotion: 'reduce' });
  test('the menu of the site is there, and its links open', async ({ page, site }) => {
    for (const [h, title] of [
      ['a11y', 'נגישות'],
      ['privacy', 'פרטיות ותנאים'],
    ]) {
      await whole(page, 'menu', SITE.slice(1), 'signing up');
      await page.click('[popovertarget="menu"]');
      await page.click(`#menu [href="#${h}"]`);
      await expect(page.locator('h1')).toHaveText(title);
      expect(await site.hash()).toBe(`#${h}`);
      await whole(page, 'menu', SITE.slice(1), h);
      await page.locator('.top .back').click();
      await expect(page.locator('#pname')).toBeVisible();
    }
  });
});
test('every link of the menus opens its screen', async ({ page, site }) => {
  await site.go('math', 300);
  const links = await page.$$eval(':is(#menu, #mine) > a', (as) => as.map((a) => [a.closest('nav').id, a.hash]));
  expect(links).toHaveLength(8);
  for (const [id, hash] of links) {
    await site.go('math', 300);
    await page.click(`[popovertarget="${id}"]`);
    await page.click(`#${id} [href="${hash}"]`);
    await expect.poll(site.hash).toBe(hash);
    await expect(page.locator(`#${id}`)).toBeHidden();
    await expect(page.locator('#app > *').first()).toBeVisible();
  }
});
