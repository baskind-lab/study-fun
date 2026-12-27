// Accessibility (IS 5568 / WCAG 2.2 AA), the keyboard alone, and that what moves all the time is easy on the battery.
import { HtmlValidate } from 'html-validate';
import { barriers, expect, inRound, test } from './site.mjs';

/** The page's structure: nothing inside what may not hold it, no name twice, labels that lead somewhere. */
const structure = new HtmlValidate({
  root: true,
  extends: ['html-validate:standard', 'html-validate:a11y'],
  rules: { 'no-implicit-button-type': 'off' }, // there is no form to send
});

test('no WCAG problems on the main screens, well built, and nothing repaints all the time', async ({ page, site }) => {
  const problems = [],
    heavy = new Set();
  // a tall screen: what is always at the bottom ("now we practise") covers nothing
  await page.setViewportSize({ width: page.viewportSize().width, height: 2400 });
  for (const h of [
    '',
    'math',
    'math-addsub-learn',
    'math-addsub-play',
    'report',
    'shop',
    'a11y',
    'privacy',
    'daily',
    'search',
    'journey',
  ]) {
    await site.go(h, 600);
    problems.push(...(await barriers(page)));
    const { results } = await structure.validateString(await page.evaluate(() => document.body.outerHTML));
    problems.push(...results.flatMap((r) => r.messages.map((m) => `#${h}: ${m.message} (${m.selector})`)));
    // it may only move (the graphics chip does it)
    const names = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.effect.getTiming().iterations === Infinity)
        .filter((a) =>
          a.effect
            .getKeyframes()
            .flatMap(Object.keys)
            .some(
              (p) => !/^(offset|computedOffset|easing|composite|transform|translate|rotate|scale|opacity)$/.test(p),
            ),
        )
        .map((a) => a.animationName),
    );
    names.forEach((n) => heavy.add(n));
  }
  expect(problems).toEqual([]);
  expect([...heavy]).toEqual([]);
});
test('the site works with the keyboard alone', async ({ page, site }) => {
  await site.go('math', 600);
  const play = page.locator('a.play[href="#math-addsub-play"]');
  await expect(async () => {
    await page.keyboard.press('Tab');
    await expect(play).toBeFocused({ timeout: 50 });
  }).toPass({ intervals: [0] });
  await page.keyboard.press('Enter');
  await inRound(page);
  await page.keyboard.press(String(1 + (await page.evaluate(() => G.q.opts.findIndex((o) => o.v === G.q.ans)))));
  await page.waitForFunction(() => G.i === 1);
});
