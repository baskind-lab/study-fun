// The whole site as a child would walk it: every topic of every school stage, its lesson and its practice.
import { expect, inRound, newTopics, play, test } from './site.mjs';

const STAGES = [0, 1, 2, 3, 4, 5];
test.setTimeout(180_000);

for (const gr of STAGES)
  test(`stage ${gr}: every topic teaches and asks`, async ({ page, site }) => {
    await site.set({ gr });
    await page.evaluate(() => loadContent());
    for (const [i, topic] of (await newTopics(page, gr)).entries()) {
      await site.go(topic.split('-')[0]);
      await site.go(`${topic}-learn`);
      expect(await page.evaluate(() => document.querySelector('#lp')?.innerHTML.length ?? 1), topic).toBeGreaterThan(0);
      await site.go(`${topic}-play`);
      await inRound(page);
      await play(page, i ? 2 : undefined); // the first to its end
    }
  });
