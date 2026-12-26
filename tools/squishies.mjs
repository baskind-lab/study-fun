/** Takes the pictures of the squishies, src/images/squishies: node tools/squishies.mjs [name…] */
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { chrome } from '../playwright.config.mjs';
import { fileOf } from './studio.mjs';

const server = await createServer({ server: { port: 0 }, logLevel: 'error' }).then((s) => s.listen()),
  browser = await chromium.launch(chrome(true)),
  page = await browser.newPage();
await page.route('**/studio', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
await page.goto(`${server.resolvedUrls.local[0]}studio`);
const names = await page.evaluate(async () => {
  const { pictures, take } = await import('/tools/squishy-models.ts');
  /** Painted three times larger, so its edges are smooth. */
  globalThis.shoot = (name) => {
    const [big, c] = [720, 240].map((size) =>
      Object.assign(document.createElement('canvas'), { width: size, height: size }),
    );
    take(big, name);
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(big, 0, 0, c.width, c.height);
    return c.toDataURL('image/webp', 0.62);
  };
  return pictures.map(([name]) => name);
});
const only = process.argv.slice(2);
for (const name of names.filter((n) => !only.length || only.includes(n)))
  writeFileSync(
    new URL(`../src/images/squishies/${name}.webp`, import.meta.url),
    fileOf(await page.evaluate((n) => shoot(n), name)),
  );
await browser.close();
await server.close();
