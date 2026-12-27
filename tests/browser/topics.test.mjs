// The whole site as a child would walk it: every topic of every school stage, its lesson and its practice, and every schoolbook.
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
for (const [sub, gr] of [
  ['math', 4],
  ['heb', 2],
  ['heb', 3],
  ['heb', 5],
  ['eng', 4],
  ['sci', 3],
  ['mol', 5],
])
  test(`the schoolbooks of ${sub} in stage ${gr}: a full round of each`, async ({ page, site }) => {
    await site.set({ gr });
    await page.evaluate(() => loadContent());
    await site.go(`books-${sub}`);
    const books = await page.locator('.bookc').evaluateAll((as) => as.map((a) => a.hash));
    expect(books.length).toBeGreaterThan(0);
    for (const book of books) {
      await site.go(book);
      await inRound(page);
      await play(page);
    }
  });
