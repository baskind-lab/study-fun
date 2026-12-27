// The saved copy opens at once; a new version arrives behind it and the page switches by itself, also when it comes back
// to the screen, but never in the middle of a game; without a network the saved copy opens.
import { cp, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { preview } from 'vite';
import { signIn, signUp } from './site.mjs';

test.use({ serviceWorkers: 'allow' });
test.setTimeout(120_000);

test('new versions come by themselves, and the site opens without a network', async ({ context }, info) => {
  const dir = info.outputPath('site');
  await cp('dist', dir, { recursive: true });
  /** Publishes the same site under another version: a new name for the entry script, in the page and the service worker. */
  async function publish(name) {
    const old = (await readdir(`${dir}/assets`)).find((f) => /^index-.*\.js$/.test(f)),
      now = `index-${name}.js`;
    await rename(`${dir}/assets/${old}`, `${dir}/assets/${now}`);
    for (const f of ['index.html', 'sw.js']) {
      const text = (await readFile(`${dir}/${f}`, 'utf8')).replaceAll(old, now);
      await writeFile(`${dir}/${f}`, text.replace(/(url:"index.html",revision:")[^"]*/, `$1${name}`));
    }
  }
  const server = await preview({ logLevel: 'error', build: { outDir: dir }, preview: { port: 0 } }),
    [url] = server.resolvedUrls.local;
  let page = await context.newPage();
  const version = () =>
      page.evaluate(() => /index-(.*)\.js/.exec(document.querySelector('script[type=module]').src)[1]),
    /** The page switched to this version by itself. The old service worker leaves when it rests. A watched one (as here)
     *  never rests, so if the new one still waits for it, it is sent to rest, as the browser does by itself after half a minute. */
    becomes = async (name) => {
      const browser = await context.newCDPSession(page);
      await browser.send('ServiceWorker.enable');
      await expect(async () => {
        if ((await version()) === name) return;
        if (
          await page.evaluate(
            async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state === 'installed',
          )
        )
          await browser.send('ServiceWorker.stopAllWorkers');
        throw Error(`not yet ${name}`);
      }).toPass({ timeout: 30_000, intervals: [3000] });
    },
    visible = async () => {
      await page.locator('[popovertarget="menu"]').waitFor(); // the site has started and listens
      await page.evaluate(() => dispatchEvent(new Event('visibilitychange')));
    },
    visit = async () => {
      await page.close();
      page = await context.newPage();
      await page.goto(url);
    };
  await publish('one');
  await page.goto(`${url}?e2e`);
  await signUp(page);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await visit();
  expect(await version()).toBe('one');

  await page.evaluate(() => caches.open('voice'));
  await publish('two');
  await visit();
  await becomes('two');
  expect(await page.evaluate(() => caches.has('voice')), 'the recordings of the former voice are gone').toBe(false);
  await page.locator('[popovertarget="menu"]').waitFor();
  await signIn(page);

  // a message shared into the app opens in the dictation panel, and its words never leave the phone
  const sent = [];
  context.on('request', (r) => r.serviceWorker() && sent.push(r.url()));
  await page.goto(`${url}?text=${encodeURIComponent('הכתבה ביום רביעי: שמש, ירח, כוכב')}`);
  await expect(page.locator('.dictl li')).toHaveCount(3);
  await expect(page).toHaveURL(`${url}#report`);
  expect(sent.length).toBeGreaterThan(0);
  expect(sent.filter((u) => u.includes('text='))).toEqual([]);

  await publish('three');
  await page.evaluate(() => (location.hash = 'math-addsub-play'));
  await expect(page).toHaveURL(/#game$/);
  await visible();
  await page.waitForFunction(async () =>
    (await (await caches.match('index.html', { ignoreSearch: true })).text()).includes('index-three.'),
  );
  await page.waitForTimeout(300);
  expect(await version(), 'a game is not interrupted').toBe('two');
  await page.evaluate(() => (location.hash = 'math'));
  await becomes('three');
  await expect(page).toHaveURL(/#math$/);
  await page.locator('[popovertarget="menu"]').waitFor(); // it has all its files, before the next version replaces them

  await publish('four');
  await visible();
  await becomes('four');

  await page.waitForTimeout(1000);
  await context.setOffline(true);
  await server.close();
  await visit();
  await expect(page.locator('.pcard')).toBeVisible();
});
