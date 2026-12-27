// Every way into practice and back out: from the board, a schoolbook, the daily path and a learn page,
// into a round, its finish screen, each game it opens, and back again – by the ✕, the back arrow and the phone's back button.
import { endRound, expect, openBonus, startRound, test, today, withPairs } from './site.mjs';

/** From page `from`, the link `link` starts a round; ✕, each of the `games` its finish screen may offer, and both ways back lead to `from`. */
async function flow({ page, site }, from, link, games) {
  const back = page.locator('.top a.back').first(),
    home = `#${from}`,
    at = () => expect.poll(site.hash).toBe(home);
  await site.go(from);
  await startRound(page, link);
  await expect(back).toHaveAttribute('href', home);
  await page.goBack(); // the phone's back button: back where the child was, not into another round
  await at();
  await startRound(page, link);
  await endRound(page);
  await expect(back).toHaveAttribute('href', home);
  await expect(page.locator('[data-mode]')).toHaveCount(1);
  for (const m of games) {
    await openBonus(page, m);
    await expect.poll(site.hash).toBe(`#${m}`);
    await expect(back).toHaveAttribute('href', home);
    await back.click();
    await at();
    await startRound(page, link); // the next game starts from a fresh finish screen
    await endRound(page);
  }
  await startRound(page, '#again');
  await expect(back).toHaveAttribute('href', home);
}
const WAYS = {
  'the board': ['math', 'a.play[href="#math-addsub-play"]', ['balloons', 'speed']],
  'the money card': ['math', 'a.play[href="#fin-mix-play"]', []],
  'the thinking card': ['math', 'a.play[href="#logic-mix-play"]', []],
  'a Shvilim book': ['books-math', '.bookc', ['balloons', 'speed']],
  'a Kesem ve-Haverim book': ['books-heb', '.bookc', ['speed']],
  'a learn page': ['math-addsub-learn', 'a.lgo', ['balloons', 'speed']],
  'the daily path': ['daily', '.path a', ['speed']],
};
for (const [name, way] of Object.entries(WAYS))
  test(`in from ${name}, and back`, async ({ page, site }) => {
    // the path is random, and some topics (writing) have no games
    await site.set({ quest: today(), path: { d: today(), stops: [['new', 'math-addsub']] } });
    await flow({ page, site }, ...way);
  });
test('in from a topic with memory pairs, and back', async ({ page, site }) => {
  await site.set({ quest: today(), gr: 1 });
  const [s, t] = await withPairs(page);
  await flow({ page, site }, s, `a.play[href="#${s}-${t}-play"]`, ['speed', 'memory']);
});
test('every topic offers "learn" and "practise"; mixed practice only practises', async ({ page, site }) => {
  for (const gr of [0, 1, 2, 3, 4, 5]) {
    await site.set({ gr });
    for (const sub of await page.evaluate(() => SUBJECTS.map((s) => s.id))) {
      await site.go(sub);
      const bad = await page.locator('.topic:has(a.play)').evaluateAll((cards) =>
        cards
          .filter((c) => {
            const mix = c.querySelector('a.play').hash.endsWith('-mix-play');
            return mix === !!c.querySelector('a.learn[href$="-learn"]');
          })
          .map((c) => c.querySelector('a.play').hash),
      );
      expect(bad, `stage ${gr}, ${sub}`).toEqual([]);
    }
  }
});
test('the cards of money and thinking open their topics', async ({ page, site }) => {
  await site.go('math');
  for (const sub of ['fin', 'logic']) await expect(page.locator(`.topic a.learn[href="#${sub}"]`)).toHaveCount(1);
});
test('the games open only after the daily path', async ({ page, site }) => {
  await site.go('math');
  await startRound(page, 'a.play[href="#math-addsub-play"]');
  await endRound(page);
  await expect(page.locator('[data-mode]')).toHaveCount(0);
  await expect(page.getByText('אחרי המסלול היומי נפתח כאן משחק בונוס')).toBeVisible();
});
test('a round opened from a shared link leads home', async ({ site: { page } }) => {
  await page.goto('about:blank');
  await page.goto('?e2e#math-sh5-play');
  await page.waitForFunction(() => globalThis.G?.q);
  await expect(page.locator('.top a.back').first()).toHaveAttribute('href', '#');
});
test('"back" answers a tap the moment a screen opens', async ({ hasTouch, page, site }) => {
  test.skip(!hasTouch);
  for (let i = 0; i < 3; i++) {
    await site.go('math', 400);
    await site.go('math-addsub-learn', 120); // it is still sliding in
    const box = await page.locator('.top .back').boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(site.hash).toBe('#math');
  }
});
test('the way back is on the right of every screen but the first', async ({ page, site }) => {
  const back = page.locator('.top .back');
  for (const screen of [
    'shop',
    'report',
    'a11y',
    'privacy',
    'daily',
    'draw',
    'story',
    'journey',
    'math',
    'math-addsub-learn',
    '',
  ]) {
    await site.go(screen, 300);
    const box = await back.boundingBox();
    expect(box.x, screen).toBeGreaterThan(page.viewportSize().width / 2);
  }
  await back.click();
  await expect.poll(site.hash).toBe('#outside');
  await expect(page.locator('.menub').first()).toBeVisible();
  await expect(back).toHaveCount(0);
  await site.go('players');
  await page.click('#guest');
  await back.click(); // from the tour to the list
  await expect(page.locator('.pcard')).toHaveCount(1);
  await back.click(); // and to the one who still plays
  await expect.poll(site.hash).toBe('#outside');
});
test('the sign and the buttons on top never move: the same size and the same place on every screen', async ({
  page,
  site,
}) => {
  const places = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.top :is(.back, .plank, .menub)')].map((x) => {
        const { left, top, width, height } = x.getBoundingClientRect();
        return [left, top, width, height].map(Math.round).join(' ');
      }),
    );
  await site.go('');
  const first = await places();
  for (const screen of [
    'outside',
    'search',
    'math',
    'math-addsub-learn',
    'math-addsub-play',
    'shop',
    'report',
    'daily',
    'story',
    'journey',
    'a11y',
    'privacy',
  ]) {
    await site.go(screen, 400);
    await page.evaluate(() => scrollTo(0, 0));
    expect(await places(), screen).toEqual(screen === 'outside' ? first.slice(1) : first);
    const whole = await page.locator('.top .ttl').evaluate((el) => el.scrollWidth <= el.clientWidth);
    expect(whole, `${screen}: the name of the screen is not cut`).toBe(true);
  }
});
test('when the page scrolls the bar on top stays whole, in one piece, and all on it can be pressed', async ({
  page,
  site,
}) => {
  await page.setViewportSize({ width: 390, height: 560 });
  for (const screen of ['', 'math', 'math-addsub-learn', 'shop', 'report', 'daily', 'a11y']) {
    await site.go(screen, 400);
    await page.evaluate(() => scrollTo(0, 300));
    await expect.poll(() => page.evaluate(() => scrollY), `${screen}: scrolls`).toBeGreaterThan(30);
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('.top :is(.back, .menub, .home)')]
        .filter((x) => {
          const { left, top, width, height } = x.getBoundingClientRect();
          return top < 0 || !x.contains(document.elementFromPoint(left + width / 2, top + height / 2));
        })
        .map((x) => x.className),
    );
    expect(hidden, screen).toEqual([]);
  }
  await page.evaluate(() => scrollTo(0, 100));
  // pressed where it is, as by a finger: page.click may scroll first
  const { x, y, width, height } = await page.locator('.top [popovertarget="menu"]').boundingBox();
  await page.mouse.click(x + width / 2, y + height / 2);
  const gap = () =>
    page.evaluate(
      () =>
        document.getElementById('menu').getBoundingClientRect().top -
        document.querySelector('.top').getBoundingClientRect().bottom,
    );
  await expect.poll(async () => Math.abs(await gap()), 'the shelf hangs right under the bar').toBeLessThan(22);
  expect(await page.evaluate(() => scrollY), 'the page stays where it was').toBe(100);
});
