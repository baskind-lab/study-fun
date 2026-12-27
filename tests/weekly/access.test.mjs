// Accessibility of all there is: the lesson, the question and the help of every topic, as it is and in strong contrast.
import { barriers, expect, inRound, newTopics, test } from '../browser/site.mjs';

test.use({ reducedMotion: 'reduce' });
test.setTimeout(15 * 60_000);

for (const gr of [0, 1, 2, 3, 4, 5])
  for (const contrast of [false, true])
    test(`stage ${gr}${contrast ? ', in strong contrast' : ''}: nothing keeps anyone out`, async ({ page, site }) => {
      // a tall screen: what is always at the bottom ("now we practise") covers nothing
      await page.setViewportSize({ width: page.viewportSize().width, height: 2400 });
      await site.set({ gr });
      if (contrast) {
        await site.go('a11y');
        await page.getByRole('button', { name: 'ניגודיות' }).click();
      }
      await page.evaluate(() => loadContent());
      const found = [];
      for (const topic of await newTopics(page, gr)) {
        await site.go(`${topic}-learn`, 300);
        found.push(...(await barriers(page)));
        await site.go(`${topic}-play`, 300);
        await inRound(page);
        found.push(...(await barriers(page)).map((b) => `${topic} ${b}`));
      }
      expect(found).toEqual([]);
    });
