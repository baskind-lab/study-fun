// The icon of the app: friends from the woods behind an open book. Writes public/icon-512.png and icon-192.png:
// node tools/icon.mjs (CHROME_PATH=… for a browser that is already here). All that matters is in the middle, as phones cut the corners.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const data = (type, file) => `data:${type};base64,${readFileSync(file).toString('base64')}`;
const FONTS = 'node_modules/@fontsource-variable/fredoka/files/';
const fonts = readdirSync(FONTS)
  .filter((f) => /-(hebrew|latin)-wght-normal/.test(f))
  .map((f) => {
    const range = f.includes('hebrew') ? 'U+590-5FF' : 'U+0-FF';
    return `@font-face{font-family:Fredoka;font-weight:300 700;src:url(${data('font/woff2', FONTS + f)});unicode-range:${range}}`;
  });
const ray = (k) => {
  const at = (turn) => `${512 + 1100 * Math.cos(turn)} ${560 + 1100 * Math.sin(turn)}`;
  return `<path d="M512 560L${at((k * Math.PI) / 8)}L${at(((k + 0.5) * Math.PI) / 8)}z"/>`;
};
const friend = (src, x, y, size) =>
  `<image href="${src}" x="${x - size / 2}" y="${y}" width="${size}" height="${size}" filter="url(#shade)"/>`;
const star = (x, y, turn) =>
  `<path transform="translate(${x} ${y}) rotate(${turn})" filter="url(#shade)" d="M0-50 14.700-20.200 47.600-15.500 23.800 7.700 29.400 40.500 0 25-29.400 40.500-23.800 7.700-47.600-15.500-14.700-20.200z" fill="url(#gold)" stroke="#fff6cf" stroke-width="5" stroke-linejoin="round"/>`;
const still = (id) => data('image/webp', `src/images/friends/${id}.webp`);
const icon = (fox) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
<radialGradient id="sky" cy=".52" r=".75"><stop stop-color="#7fd4ff"/><stop offset="1" stop-color="#1f77d8"/></radialGradient>
<linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffe98a"/><stop offset="1" stop-color="#ffb01f"/></linearGradient>
<linearGradient id="cover" x2="0" y2="1"><stop stop-color="#f0503c"/><stop offset="1" stop-color="#b92b20"/></linearGradient>
<linearGradient id="left"><stop stop-color="#fffdf5"/><stop offset=".8" stop-color="#fff4d9"/><stop offset="1" stop-color="#e3c794"/></linearGradient>
<linearGradient id="right"><stop stop-color="#e3c794"/><stop offset=".2" stop-color="#fff4d9"/><stop offset="1" stop-color="#fffdf5"/></linearGradient>
<filter id="shade" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#0a1f45" flood-opacity=".4"/></filter>
<clipPath id="coat"><path d="M0 0H1024V606H840V1024H0z"/></clipPath>
<clipPath id="tail"><path d="M0 0H760V1024H0z"/></clipPath>
<path d="M0 0h1024v1024H0z" fill="url(#sky)"/><g fill="#fff" opacity=".13">${Array.from({ length: 16 }, (_, k) => ray(k)).join('')}</g>
${friend(still('bunny'), 300, 190, 480)}<g clip-path="url(#coat)">${friend(still('bear'), 742, 215, 460)}</g><g clip-path="url(#tail)">${friend(fox, 508, 240, 470)}</g>
<g filter="url(#shade)"><path d="M150 630Q340 575 512 640 684 575 874 630V880Q684 830 512 892 340 830 150 880z" fill="url(#cover)" stroke="#8d1c14" stroke-width="6" stroke-linejoin="round"/>
<path d="M178 606Q350 555 512 628V862Q350 795 178 846z" fill="url(#left)"/><path d="M846 606Q674 555 512 628V862Q674 795 846 846z" fill="url(#right)"/>
<g font-family="Fredoka" font-weight="700" font-size="132" text-anchor="middle"><text x="335" y="762" fill="#2b7de0" transform="rotate(5 335 762)">אב</text><text x="689" y="762" fill="#e2452f" transform="rotate(-5 689 762)">123</text></g></g>
${star(180, 200, -14)}${star(840, 200, 14)}</svg>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH }),
  page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
await page.goto(new URL('../package.json', import.meta.url).href); // pictures of a film are read only on a page of this computer
// the fox cheers: one picture out of its film
const fox = await page.evaluate(async (film) => {
  const type = 'image/avif',
    decoder = new ImageDecoder({ type, data: await new Response(Uint8Array.fromBase64(film)).arrayBuffer() }),
    { image } = await decoder.decode({ frameIndex: 4 }),
    canvas = Object.assign(document.createElement('canvas'), {
      width: image.displayWidth,
      height: image.displayHeight,
    });
  canvas.getContext('2d').drawImage(image, 0, 0);
  return canvas.toDataURL();
}, readFileSync('src/images/friends/fox-cheer.avif').toString('base64'));
await page.setContent(`<style>${fonts.join('')}body{margin:0}svg{display:block}</style>${icon(fox)}`);
await page.evaluate(() => document.fonts.ready);
const big = await page.screenshot();
for (const size of [512, 192]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>body{margin:0}img{display:block;width:100%}</style><img src="data:image/png;base64,${big.toString('base64')}">`,
  );
  await page.locator('img').evaluate((img) => img.decode());
  writeFileSync(`public/icon-${size}.png`, await page.screenshot());
}
await browser.close();
