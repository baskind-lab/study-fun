// Every kind of answer in a practice round, by its own controls: a wrong try is marked and explained, a right one moves on.
import { shortest } from '../unit/coding-answer.ts';
import { draw, expect, inRound, test } from './site.mjs';

const bare = (t) => t.normalize('NFD').replace(/[\u0591-\u05C7]/g, ''),
  fb = (page) => page.locator('#fb'),
  wrong = (page) => page.evaluate(() => G.wrong),
  /** Its place among the options: the right one, or a wrong one. */
  option = async (page, right) =>
    page.locator('.opt').nth(await page.evaluate((r) => G.q.opts.findIndex((o) => (o.v === G.q.ans) === r), right));

/** Opens rounds of a topic until its question passes `ok` (a function run in the page). */
async function open({ page, site }, topic, ok) {
  await expect(async () => {
    await site.go('', 50);
    await site.go(`${topic}-play`);
    await inRound(page);
    expect(await page.evaluate(ok)).toBe(true);
  }, `${topic}: this kind of question comes up`).toPass({ intervals: [0], timeout: 40_000 });
}
/** The answer was accepted: the squishy got a part and the next question opened. */
async function accepted(page) {
  await page.waitForFunction(() => G.i === 1 && !G.busy);
  await expect(page.locator('.sqlab')).toContainText('נוסף');
}
// speech recognition that hears what the test tells it
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    globalThis.HEARD = '';
    const Rec = class {
      start() {
        setTimeout(() => {
          this.onresult?.({ results: [[{ transcript: globalThis.HEARD }]] });
          this.onend?.();
        }, 30);
      }
    };
    for (const k of ['SpeechRecognition', 'webkitSpeechRecognition'])
      Object.defineProperty(globalThis, k, { value: Rec, configurable: true });
  }),
);

test('choosing, and the way to solve step by step', async ({ page, site }) => {
  await open({ page, site }, 'math-addsub', () => !G.q.type);
  await (await option(page, false)).click();
  await expect(page.locator('.opt.no')).toHaveCount(1);
  expect(await wrong(page)).toBe(1);
  await expect(page.locator('.slate')).toHaveCount(0); // it waits behind its button
  for (let n = 1; await page.locator('#how').count(); n++) {
    await page.click('#how');
    await expect(page.locator('.slate li')).toHaveCount(n);
  }
  await expect(page.locator('.slate li').last()).toContainText(String(await page.evaluate(() => G.q.ans)));
  await (await option(page, true)).click();
  await accepted(page);
});
test('choosing by voice', async ({ page, site }) => {
  await open({ page, site }, 'heb-ksay', () => !!G.q.talk);
  await page.evaluate(() => (HEARD = 'קשקוש'));
  await page.click('#talk');
  await expect(fb(page)).toContainText('לא שמעתי');
  await page.evaluate(() => {
    const o = G.q.opts.find((x) => x.v === G.q.ans);
    HEARD = String(o.say ?? o.l ?? o.v);
  });
  await page.click('#talk');
  await accepted(page);
});
test('typing', async ({ page, site }) => {
  await open({ page, site }, 'heb-write', () => G.q.type === 'write' && !G.q.nik);
  const key = (k) => page.evaluate((key) => dispatchEvent(new KeyboardEvent('keydown', { key })), k),
    target = await page.evaluate(() => G.q.target);
  await key('א');
  await key('Enter');
  await expect(fb(page)).toContainText('נסו שוב');
  expect(await wrong(page)).toBe(1);
  await page.click('[data-hint]');
  await expect(fb(page)).toHaveText(target);
  await page.click('[data-bs]');
  for (const c of bare(target)) await page.locator(`.kb [data-k="${c}"]`).first().click();
  await page.click('[data-ok]');
  await accepted(page);
});
test('putting nikud on a word', async ({ page, site }) => {
  await site.set({ lv: { 'heb-write': 10 } });
  await open({ page, site }, 'heb-write', () => G.q.type === 'write' && G.q.nik === true);
  const word = await page.evaluate(() => G.q.target.normalize('NFD'));
  for (const c of bare(word)) await page.locator(`.kb:not(.nik) [data-k="${c}"]`).first().click();
  await page.click('[data-ok]');
  await expect(fb(page)).toContainText('בדקו את הניקוד'); // letters alone are not enough
  await page.waitForTimeout(700); // the word stops shaking
  let at = -1,
    dragged = false;
  for (const ch of word) {
    if (bare(ch)) {
      at++;
      continue;
    }
    // the first mark is dragged; for the others the letter is chosen and the mark tapped
    const mark = page.locator(`.nkk[data-k="${ch}"]`),
      letter = page.locator('.tc').nth(at);
    if (dragged) {
      if (!(await letter.evaluate((e) => e.classList.contains('sel')))) await letter.click();
      await mark.click();
      continue;
    }
    await page.locator('.kb.nik').evaluate((e) => e.scrollIntoView({ block: 'end' }));
    await page.waitForTimeout(100);
    const [a, b] = [await mark.boundingBox(), await letter.boundingBox()];
    expect(b.y, 'the word and the marks fit on a phone screen together').toBeGreaterThan(0);
    expect(a.y + a.height).toBeLessThan(page.viewportSize().height);
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
    await expect(page.locator('.tc.hov')).toHaveAttribute('data-ci', String(at)); // it lights up under the mark
    await page.mouse.up();
    dragged = true;
  }
  await page.click('[data-ok]');
  await accepted(page);
});
/** Moves tiles with these words up, one after another. */
async function tap(page, words) {
  for (const w of words) {
    const all = await page.locator('#tiles button').allInnerTexts();
    await page
      .locator('#tiles button')
      .nth(all.findIndex((t) => t === w || t.includes(w)))
      .click();
  }
}
test('building a sentence', async ({ page, site }) => {
  await open({ page, site }, 'heb-sentence', () => G.q.type === 'order');
  const [good, bad] = await page.evaluate(() => {
    const perm = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perm(a.toSpliced(i, 1)).map((r) => [x, ...r])));
    const good = G.q.alts[0].split(' ');
    return [good, perm(good).find((x) => !G.q.alts.includes(x.join(' ')))];
  });
  await tap(page, good.slice(0, 1));
  await page.locator('#line button').click(); // a word goes back when tapped
  await expect(page.locator('#line button')).toHaveCount(0);
  await tap(page, bad);
  await expect(fb(page)).not.toBeEmpty();
  expect(await wrong(page)).toBe(1);
  await page.click('#how');
  await expect(page.locator('.slate')).toContainText(good[0]); // the help starts with its first word
  await page.click('[data-clr]');
  await tap(page, good);
  await accepted(page);
});
test('putting a story in order', async ({ page, site }) => {
  await open({ page, site }, 'tanakh-creation', () => !!G.q.scenes);
  const scenes = await page.evaluate(() => Object.keys(G.q.scenes)); // in their order
  await tap(page, scenes.toReversed());
  await expect(fb(page)).not.toBeEmpty();
  expect(await wrong(page)).toBe(1);
  await page.click('[data-clr]');
  await tap(page, scenes);
  await accepted(page);
});
test('paying with coins and notes', async ({ page, site }) => {
  await open({ page, site }, 'fin-money', () => G.q.type === 'pay');
  const pay = async (left) => {
    for (const v of [100, 50, 20, 10, 5, 2, 1])
      while (left >= v && (await page.locator(`[data-add="${v}"]`).count())) {
        await page.click(`[data-add="${v}"]`);
        left -= v;
      }
  };
  const price = await page.evaluate(() => G.q.price);
  await pay(price);
  await page.locator('[data-rm]').first().click();
  await page.click('[data-pay]');
  await expect(fb(page)).toContainText('חסר');
  expect(await wrong(page)).toBe(1);
  await page.click('[data-clr]');
  await pay(price);
  await page.click('[data-pay]');
  await accepted(page);
});
test('weighing, until the scales are level', async ({ page, site }) => {
  await site.set({ lv: { 'math-balance': 1 } });
  await open({ page, site }, 'math-balance', () => G.q.type === 'weigh' && G.q.weigh.left.length === 1);
  const weight = (n) => page.locator('.stock').getByText(String(n), { exact: true }),
    [ans, most] = await page.evaluate(() => [G.q.ans, Math.max(...G.q.weigh.stock.map((x) => x.v))]);
  // too much: the heaviest there is, or with it the right one
  await weight(most).click();
  if (most === ans) await page.locator('.stock [aria-pressed="false"]').first().click();
  await expect(fb(page)).toContainText('כָּבֵד');
  expect(await wrong(page)).toBe(1);
  const on = page.locator('.stock [aria-pressed="true"]');
  while (await on.count()) await on.first().click();
  await weight(ans).click();
  await accepted(page);
});
test('a tower that is too high, and then as high as the flag', async ({ page, site }) => {
  await site.set({ lv: { 'math-tower': 1 } });
  await open({ page, site }, 'math-tower', () => {
    const { goal, stock } = G.q?.tower ?? { stock: [] };
    return stock.some((v) => v + Math.max(...stock) > goal && stock.includes(goal - v) && goal !== 2 * v);
  });
  const block = (n) => page.locator('.stock').getByText(String(n), { exact: true }),
    put = async (n) => {
      await block(n).click();
      await page.click('#drop');
    },
    { goal, stock } = await page.evaluate(() => G.q.tower),
    most = Math.max(...stock),
    first = stock.find((v) => v !== most && v + most > goal);
  await put(most);
  await put(first);
  await expect(fb(page)).toContainText('גָּבוֹהַּ');
  expect(await wrong(page)).toBe(1);
  for (const n of [most, first]) await block(n).click();
  const part = stock.find((v) => stock.includes(goal - v) && goal !== 2 * v);
  await put(part);
  await put(goal - part);
  await accepted(page);
});
test('writing by hand, and comparing with the answer', async ({ page, site }) => {
  await site.set({ lv: { 'heb-write': 10 } });
  await open({ page, site }, 'heb-write', () => G.q.type === 'draw' && G.q.mode !== 'trace' && G.q.target.length > 1);
  const pad = page.locator('#padink'),
    line = [
      [0.3, 0.3],
      [0.6, 0.6],
    ],
    check = () => page.click('[data-chk]');
  await page.waitForTimeout(500);
  await check();
  await expect(fb(page)).toContainText('עוד לא כתבתם');
  await draw(page, pad, line);
  await page.click('[data-undo]');
  await draw(page, pad, line);
  await check();
  await expect(fb(page)).toContainText('הַתְּשׁוּבָה');
  await page.click('[data-no]'); // the pad is clear, to try again
  await expect(fb(page)).toBeEmpty();
  expect(await wrong(page)).toBe(1);
  await draw(page, pad, line);
  await check();
  await page.locator('#fb button').first().click();
  await accepted(page);
});
test('tracing a letter', async ({ page, site }) => {
  await site.set({ lv: { 'heb-write': 1 } });
  await open({ page, site }, 'heb-write', () => G.q.type === 'draw' && G.q.mode === 'trace');
  const pad = page.locator('#padink');
  await page.waitForTimeout(500);
  await draw(page, pad, [
    [0.02, 0.02],
    [0.1, 0.05],
  ]);
  await page.click('[data-chk]');
  await expect(fb(page)).not.toBeEmpty();
  expect(await wrong(page)).toBe(1);
  await page.click('[data-clr]');
  // scribble over the letter alone: back and forth on its purple pixels (not the blue lines)
  const rows = await page.locator('#padbg').evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
      out = [];
    for (let y = 0; y < c.height; y += Math.round(c.height / 28)) {
      let from = -1;
      for (let x = 0; x <= c.width; x += 2) {
        const i = (y * c.width + x) * 4,
          on = x < c.width && d[i + 2] - d[i + 1] > 18 && d[i] > d[i + 1] && d[i] < 245;
        if (on && from < 0) from = x;
        if (!on && from >= 0) {
          if (x - from > 8) out.push([(from + 3) / c.width, (x - 3) / c.width, y / c.height]);
          from = -1;
        }
      }
    }
    return out;
  });
  for (const [a, b, y] of rows)
    await draw(page, pad, [
      [a, y],
      [b, y],
    ]);
  await page.click('[data-chk]');
  await accepted(page);
});
test('a letter written from memory is read by the network', async ({ page, site }) => {
  const LINES = {
    ר: [[0.2, 0.15], [0.75, 0.15], [0.76, 0.9]], // prettier-ignore
    ל: [[0.25, 0.05], [0.25, 0.3], [0.75, 0.3], [0.5, 0.95]], // prettier-ignore
    ו: [[0.5, 0.1], [0.52, 0.9]], // prettier-ignore
    נ: [[0.35, 0.1], [0.6, 0.1], [0.6, 0.9], [0.3, 0.9]], // prettier-ignore
  };
  await site.set({ gr: 2 });
  await open({ page, site }, 'heb-kwrite', () => 'רלונ'.includes(G.q.target));
  await page.waitForTimeout(500);
  const line = LINES[await page.evaluate(() => G.q.target)];
  await draw(
    page,
    page.locator('#padink'),
    line.map(([x, y]) => [0.25 + x * 0.5, 0.1 + y * 0.8]),
  );
  await page.click('[data-chk]');
  await accepted(page);
});
test('saying a word', async ({ page, site }) => {
  await open({ page, site }, 'eng-esay', () => G.q.type === 'say');
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => (HEARD = 'zzz'));
    await page.click('#sayb');
    await page.waitForTimeout(300);
  }
  await expect(page.locator('#saynext')).toHaveCount(1); // after two tries the child may move on
  await page.evaluate(() => (HEARD = G.q.ans));
  await page.click('#sayb');
  await accepted(page);
});

/** Builds a program as a child does: tap by tap, and the number of a loop from its list. */
async function build(page, steps) {
  for (const s of steps) {
    await page.click(`[data-kind="${s.do}"]`);
    if (s.do !== 'repeat') continue;
    const loop = page.locator('.program .blocklySelected').first();
    await loop.locator('.blocklyDropdownField').first().click();
    await page.locator('.blocklyMenuItem', { hasText: String(s.times) }).click();
    await build(page, s.steps);
    await loop.locator('.blocklyImageField').first().click(); // what comes next is after the loop
  }
}
const heroAt = (page) => page.locator('.goes').getAttribute('data-at');
for (const [topic, level, gr] of [
  ['kcode', 1, 1],
  ['code', 3, 3],
  ['code', 9, 4],
])
  test(`coding: ${topic}, level ${level}`, async ({ page, site }) => {
    await site.set({ gr, lv: { [`logic-${topic}`]: level } });
    await open({ page, site }, `logic-${topic}`, () => G.q.type === 'code');
    await expect(page.locator('[data-kind] img').first()).toBeVisible(); // the blocks are here
    const trail = await page.evaluate(() => G.q.code),
      start = trail.cells[0].join();
    await page.click('#run');
    await expect(fb(page)).toContainText(/\S/); // nothing to run yet
    expect(await wrong(page)).toBe(0);

    // on the way, but too short: the hero comes back and the program stays
    const program = shortest(trail),
      flat = shortest({ ...trail, blocks: trail.blocks.filter((b) => b !== 'repeat') });
    await build(page, flat.slice(0, 1));
    await page.click('#run');
    await expect(fb(page)).toContainText(/\S/);
    await expect(page.locator('#run')).toBeEnabled();
    expect(await heroAt(page)).toBe(start);
    expect(await wrong(page)).toBe(0);
    await page.click('#unblock');
    await expect(page.locator('#unblock')).toBeDisabled();

    // off the trail
    const off = trail.blocks.includes('ahead')
      ? Array.from({ length: Math.min(trail.most, 6) }, () => ({ do: 'ahead' }))
      : trail.blocks
          .filter((b) => b !== flat[0].do && b !== 'repeat')
          .slice(0, 1)
          .map((b) => ({ do: b }));
    await build(page, off);
    await page.click('#run');
    await expect.poll(() => wrong(page)).toBe(1);
    await expect(page.locator('#run')).toBeEnabled();
    for (const _ of off) await page.click('#unblock');

    await build(page, program);
    await page.click('#run');
    await accepted(page);
  });
