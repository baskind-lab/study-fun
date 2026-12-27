/**
 * What the site reads aloud, sentence by sentence, as {recording's name: text}: node tools/spoken-texts.mjs > texts.json
 * A question whose sentences change with its numbers has too many of them, and is left to the device's voice.
 */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { chrome } from '../playwright.config.mjs';

const MOST = 170; // sentences of one kind of question
const server = await createServer({ server: { port: 0 }, logLevel: 'error' }).then((s) => s.listen()),
  browser = await chromium.launch(chrome()),
  page = await browser.newPage();
page.on('pageerror', (e) => console.error(e));
await page.goto(`${server.resolvedUrls.local[0]}?e2e`);
await page.waitForFunction(() => globalThis.loadContent);
const texts = await page.evaluate(async (MOST) => {
  const load = (f) => import(`/src/${f}.ts`);
  const [{ sentences }, { fingerprint }, { S, enter }, { timeWords }, { explain }, { spoken }, { LNAME }] =
    await Promise.all(
      [
        'device/voice',
        'util',
        'core',
        'content/clock',
        'content/explain',
        'content/solution-steps',
        'content/word-banks',
      ].map(load),
    );
  await loadContent();
  const all = new Set(),
    /** Every way a kind of question is read, or none of them when they never end. */
    keep = (said) => said.size <= MOST && said.forEach((t) => all.add(t));
  const topics = SUBJECTS.flatMap((s) => s.topics).filter((t) => !t.mix),
    early = new Set(topics.filter((t) => t.gr?.[0] <= 1).flatMap((t) => t.g)); // not reading yet: the steps are read to them
  for (const g of ['m', 'f']) {
    const p = { name: 'x', avatar: '', g, gr: 2, coins: 0, hist: [], squishies: [], code: '' };
    S.players = [p];
    enter(p);
    for (const k of Object.keys(G_)) {
      const asked = new Set(),
        shown = new Set();
      for (let i = 0; i < 3000; i++) {
        const q = ask(k, 1 + (i % 10), i * 7919);
        for (const s of sentences(q.say ?? q.q.replace(/<[^>]*>/g, ''))) asked.add(s);
        if (q.type === 'order') for (const s of sentences(q.target)) asked.add(s);
        if (early.has(k) && shown.size <= MOST)
          for (const s of explain(q).flatMap((x) => sentences(spoken(x)))) shown.add(s);
      }
      keep(asked);
      keep(shown);
    }
    const { ADVENTURES, choices, told } = await load('content/adventures'),
      { ARRIVED, BUILDS, CHOOSE, FAILED, says } = await load('journey');
    for (const { pages } of ADVENTURES)
      for (const page of Object.values(pages))
        sentences(`${told(page.text)} ${choices(page)}`).forEach((s) => all.add(s));
    for (const build of Object.keys(BUILDS))
      for (let n = 0; n <= 10; n++) sentences(says({ build, n }, true)).forEach((s) => all.add(s));
    for (const s of [ARRIVED, CHOOSE, FAILED].flatMap(sentences)) all.add(s);
    for (const t of topics) {
      const page = document.createElement('div');
      document.body.append(page);
      t.learn?.(page);
      for (const b of page.querySelectorAll('[data-say]')) sentences(b.dataset.say).forEach((s) => all.add(s));
      page.remove();
    }
  }
  for (const name of Object.values(LNAME)) all.add(name);
  for (let n = 1; n <= 100; n++) all.add(String(n));
  for (let h = 1; h <= 12; h++) for (let m = 0; m < 60; m += 5) all.add(timeWords(h, m));
  return Object.fromEntries(
    [...all]
      .filter((t) => /[\p{L}\p{N}]/u.test(t) && !/\p{Extended_Pictographic}/u.test(t))
      .filter((t) => !/[א-ת]/.test(t) || !/[a-z]/.test(t)) // two languages in one sentence
      .map((t) => [fingerprint(t), t]),
  );
}, MOST);
console.log(JSON.stringify(texts, null, 1));
await browser.close();
await server.close();
