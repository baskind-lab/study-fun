// What the browser tests share: a page that fails its test for any error, a child who is signed up, and moving around the site.
import { test as base, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { add } from './coverage.mjs';

export { expect };

/** The site's own pauses (a cheer before the next question, a toast) pass four times faster: tests check where things lead. */
const HURRY = () => {
  const real = globalThis.setTimeout;
  globalThis.setTimeout = (f, ms = 0, ...args) => real(f, ms / 4, ...args);
};

/** Moving around on a page: `go` to a screen, `set` fields of the player, `hash` of the screen that shows. */
export const helpers = (page) => ({
  page,
  go: async (hash, ms = 150) => {
    await page.evaluate((h) => (location.hash = h), hash);
    await page.waitForTimeout(ms);
  },
  set: (fields) =>
    page.evaluate((f) => {
      Object.assign(me(), f);
      save();
    }, fields),
  hash: () => page.evaluate(() => location.hash),
});

export const test = base.extend({
  /** Who signs up before the test; null: nobody yet. */
  child: [{}, { option: true }],
  page: async ({ page, baseURL, browserName }, use) => {
    const wrong = [],
      covers = browserName === 'chromium' && test.info().project.name !== 'alone'; // measuring the code slows it
    page.on('pageerror', (e) => wrong.push(`${page.url()}: ${e.message}`));
    page.on('console', (m) => /Content Security Policy/i.test(m.text()) && wrong.push(m.text()));
    // a children's site: nothing may be asked of other servers
    page.on('request', (r) => r.url().startsWith('http') && !r.url().startsWith(baseURL) && wrong.push(r.url()));
    await page.addInitScript(HURRY);
    if (covers) await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await use(page);
    if (covers) await add(await page.coverage.stopJSCoverage());
    expect(wrong, 'no page errors, and nothing asked of other servers').toEqual([]);
    expect(await page.context().cookies(), 'as the privacy page says').toEqual([]);
  },
  site: async ({ page, child }, use) => {
    await page.goto('?e2e');
    if (child) await signUp(page, child);
    await use(helpers(page));
  },
});

/** What on this screen keeps someone out, by the rules of WCAG 2.2 AA (IS 5568). */
export async function barriers(page) {
  // the screen slides in half transparent
  await page.waitForFunction(() => document.getAnimations().every((a) => a.animationName !== 'enter'));
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map((v) => `${new URL(page.url()).hash}: ${v.id} (${v.nodes[0]?.html.slice(0, 200)})`);
}
/** The topics that this stage is the first to see: a walk over all the stages passes each topic once. */
export const newTopics = (page, gr) =>
  page.evaluate((gr) => {
    const seen = (g) => SUBJECTS.flatMap((s) => topicsFor(s, g).map((t) => `${s.id}-${t.id}`)),
      before = new Set(Array.from({ length: gr }, (_, g) => seen(g)).flat());
    return seen(gr).filter((t) => !before.has(t));
  }, gr);

/** The first screen of a child who is in is outside the cabin; tests go on from the doors inside. */
export async function goIn(page) {
  await page.locator('.menub .hav').waitFor();
  await page.evaluate(() => (location.hash = ''));
  await page.locator('.door').first().waitFor();
}
/** Fills in the sign-up screen: hero as offered, secret code 1234; and into the cabin. */
export async function signUp(page, { name = 'בודק', sex = 'm', gr = 3, code } = {}) {
  await page.fill('#pname', name);
  await page.click(`[data-g="${sex}"]`);
  await page.click(`.reg [data-gr="${gr}"]`);
  await typeCode(page, code);
  await page.click('#go');
  await goIn(page);
}
export async function typeCode(page, code = [1, 2, 3, 4]) {
  for (const k of code) await page.click(`.kp [data-k="${k}"]`);
}
/** The first player on the list comes back with their code. */
export async function signIn(page) {
  await page.locator('.pcard .hc').first().click();
  await typeCode(page);
  await expect(page.locator('.pcard')).toHaveCount(0);
}
/** Answers the parents' lock (a wrong answer is told so, and then given up) and waits for it to close. */
export async function unlock(page, right = true) {
  const [a, b] = (await page.locator('.gate .sub').textContent()).match(/\d+/g).map(Number);
  await page.fill('.gate input', String(right ? a * b : 1));
  await page.click('.gate [value="ok"]');
  if (!right) {
    await expect(page.locator('.gate .fb')).toContainText('לא נכונה');
    await expect(page.locator('.gate input')).toHaveValue('');
    await page.click('.gate .alt');
  }
  await page.locator('.gate').waitFor({ state: 'detached' });
  await page.waitForTimeout(300);
}
/** A parent picks another grade in the menu, on any screen that has it (or fails the lock). */
export async function pickGrade(page, gr, right = true) {
  await page.click('[popovertarget="mine"]');
  await page.click('#grade');
  await page.click(`dialog [data-gr="${gr}"]`);
  await unlock(page, right);
}
/** Today (or a few days on), as the site writes it (the daily path is done when `quest` is today). */
export const today = (plus = 0) => new Date(Date.now() + plus * 864e5).toLocaleDateString('sv');

/** Clicks `link` and waits for the new round it starts (not the one before it). */
export async function startRound(page, link) {
  await page.evaluate(() => G && (G.old = true));
  await page.locator(link).first().click();
  await inRound(page);
}
export const inRound = (page) =>
  page.waitForFunction(() => location.hash === '#game' && G?.q && !G.busy && !G.old, null, { timeout: 8000 });
/** Answers the current question right: taps the right option, or finishes the other kinds directly. */
export const answerRight = (page) =>
  page.evaluate(() => {
    const i = G.q.opts?.findIndex((o) => o.v === G.q.ans) ?? -1,
      option = document.querySelector(`.opt[data-k="${i}"]`);
    if (option) option.click();
    else correct();
  });
/** Answers `most` questions of the round right, or all of them, to its finish screen. */
export async function play(page, most = Infinity) {
  const n = await page.evaluate(() => G.n);
  for (let i = 0; i < Math.min(n, most); i++) {
    await answerRight(page);
    await page.waitForFunction((i) => G.i > i && (G.i >= G.n || (G.q && !G.busy)), i, { timeout: 8000 });
  }
  if (most >= n) await expect(page.locator('.score')).toBeVisible();
}
/** Shows the finish screen of the round now playing, without recording it. */
export async function endRound(page) {
  await page.mouse.move(200, 700); // off the top bar, so hovering the ? does not open the help
  await page.evaluate(() => {
    G.done = true;
    render();
  });
  await page.locator('#again').waitFor();
}
/** The bonus game is picked at random: shows the finish screen again until it offers game `m`, and opens it. */
export async function openBonus(page, m) {
  const game = page.locator(`.bonus[data-mode="${m}"]`);
  await expect(async () => {
    await endRound(page);
    await expect(game).toBeVisible({ timeout: 100 });
  }).toPass({ intervals: [0] });
  await game.click({ force: true }); // it bounces
}
/** A line on the drawing pad, between points given as parts of its size. */
export async function draw(page, pad, points) {
  const b = await pad.boundingBox(),
    at = ([x, y]) => [b.x + b.width * x, b.y + b.height * y];
  await page.mouse.move(...at(points[0]));
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...at(p), { steps: 8 });
  await page.mouse.up();
}

/** Texts on the screen that spill out of it, or out of their button or sheet: "where, by how much, what". */
export const spills = (page) =>
  page.evaluate(async () => {
    // long words are made to fit when the screen is painted, which takes a busy computer a while
    for (let frame = 0; frame < 2; frame++) await new Promise(requestAnimationFrame);
    const out = [],
      walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
      range = document.createRange();
    for (let n; (n = walk.nextNode());) {
      const p = n.parentElement;
      if (!n.data.trim() || p.closest('svg, script, style, .sr, .skip, #live, .kid')) continue;
      if (!p.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      range.selectNodeContents(n);
      const t = range.getBoundingClientRect(),
        box = p.closest('button, a, .plank, .opt, .plaque, .panel')?.getBoundingClientRect();
      if (t.width < 2) continue;
      const over = Math.max(-t.left, t.right - innerWidth, box ? box.left - t.left : 0, box ? t.right - box.right : 0);
      if (over > 2) out.push(`${location.hash} +${Math.round(over)}px "${n.data.trim().slice(0, 20)}"`);
    }
    return out;
  });
/** What is wrong with the screen that shows, whatever it is: empty, wider than the phone, a picture missing, buttons on each other, texts that spill. */
export const faults = async (page) => [
  ...(await page.evaluate(() => {
    const out = [],
      say = (what) => out.push(`${location.hash} ${what}`),
      { scrollWidth } = document.documentElement;
    if (scrollWidth > innerWidth + 1) say(`+${scrollWidth - innerWidth}px`);
    if ((document.querySelector('#app')?.textContent.trim().length ?? 0) < 20) say('is empty');
    if (document.querySelector('.site')?.clientHeight > document.querySelector('.soil')?.clientHeight)
      say('the frame is taller than the picture in it');
    for (const img of document.images)
      if (img.complete && !img.naturalWidth && img.checkVisibility()) say(`no picture ${img.src.split('/').pop()}`);
    const boxes = [...document.querySelectorAll('#app :is(button, a[href]:not(.way))')] // .way: the sign in front of the cabin
      .filter((b) => b.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      .filter((b) => getComputedStyle(b).position !== 'sticky') // it stays while the page moves under it
      .map((b) => [b, b.getBoundingClientRect()])
      .filter(([, r]) => r.width && r.height);
    boxes.forEach(([a, p], i) => {
      for (const [b, q] of boxes.slice(i + 1)) {
        const w = Math.min(p.right, q.right) - Math.max(p.left, q.left),
          h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        if (w > 4 && h > 4 && !a.contains(b) && !b.contains(a))
          say(`"${a.textContent.trim().slice(0, 15)}" is on "${b.textContent.trim().slice(0, 15)}"`);
      }
    });
    return out;
  })),
  ...(await spills(page)),
];
/** The first topic that has memory pairs, as [subject, topic]. */
export const withPairs = (page) =>
  page.evaluate(() =>
    SUBJECTS.flatMap((s) =>
      topicsFor(s)
        .filter((t) => t.pairs && !t.mix)
        .map((t) => [s.id, t.id]),
    ).at(0),
  );
