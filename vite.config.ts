import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import subsetFont from 'subset-font';
import { appendFile, readFile } from 'node:fs/promises';
import { COUNTER } from './src/visit-counter.ts';
import { dependencies } from './package.json' with { type: 'json' };
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Strict Content-Security-Policy for the built site: only our own scripts run (no inline JS,
// no eval), nothing is loaded from other servers (fonts ship with the site), and only the counter of visits is written to. Added at build time so the dev server's
// hot-reload keeps working. Inline style="" attributes are still used by the UI.
const CSP = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'", // WebAssembly of our own: the physics of the tower (Rapier)
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data:",
  `connect-src 'self' ${COUNTER}`.trim(),
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
  "require-trusted-types-for 'script'", // markup and scripts pass through src/trusted.ts
  'trusted-types default',
].join('; ');

/** A file once fetched stays on the phone. Those not used for the longest time make room for new ones, or every version of a picture would stay for good. */
const kept = (cacheName: string, maxEntries: number) => ({
  handler: 'CacheFirst' as const,
  options: { cacheName, expiration: { maxEntries, purgeOnQuotaError: true } },
});

/** What the Latin half of the fonts is used for: English words, digits and signs (they come with 200+ accented letters). */
const LATIN = String.fromCharCode(...Array.from({ length: 95 }, (_, i) => 32 + i)) + '\u00a0©°×÷·–—‘’“”•…→−≠≤≥';

// base './' keeps every URL relative, so the build works on GitHub Pages under /study-fun/
// and on any other host or sub-folder without changes.
export default defineConfig({
  base: './',
  appType: 'mpa', // a file that is missing is missing, also on this computer
  server: { port: 8765 },
  test: {
    dir: 'tests/unit',
    // npm run cover: which lines of the site the unit tests ran (the browser tests measure their own)
    coverage: {
      include: ['src/**'],
      reporter: ['text', 'html'],
      reportsDirectory: '.preview/unit-coverage',
      thresholds: { lines: 80 },
    },
  },
  // unit tests mount the real screens, as a browser does
  ...(process.env.VITEST && { resolve: { conditions: ['browser'] } }),
  // Fonts stay real files (never data: URLs), so the CSP can keep font-src 'self'; photos do not weigh on the scripts.
  build: {
    license: { fileName: 'licenses.txt' }, // linked from the privacy page
    sourcemap: true, // where an error happened, and which code the browser tests ran; phones do not fetch it
    assetsInlineLimit: (file) => (/\.(woff2|webp|avif)$/.test(file) ? false : undefined),
  },
  plugins: [
    svelte(),
    {
      name: 'csp',
      apply: 'build',
      // Right after <meta charset>, whatever its formatting; fail the build rather than ship without it.
      transformIndexHtml(html) {
        const out = html.replace(
          /<meta charset[^>]*>/,
          (m) =>
            `${m}\n<meta http-equiv="Content-Security-Policy" content="${CSP}">\n<meta name="referrer" content="no-referrer">`,
        );
        if (out === html) throw new Error('CSP: <meta charset> not found in index.html');
        return out;
      },
    },
    {
      name: 'more-licenses', // of what is not code: the pictures, the voice, the sounds and the fonts
      apply: 'build',
      async closeBundle() {
        const fonts = Object.keys(dependencies).filter((d) => d.startsWith('@fontsource')),
          files = ['tools/more-licenses.txt', ...fonts.map((f) => `node_modules/${f}/LICENSE`)];
        for (const f of files) await appendFile('dist/licenses.txt', `${await readFile(f, 'utf8')}\n`);
      },
    },
    {
      name: 'small-fonts',
      apply: 'build',
      async generateBundle(_, bundle) {
        for (const f of Object.values(bundle))
          if (f.type === 'asset' && /-latin-.*\.woff2$/.test(f.fileName))
            f.source = await subsetFont(Buffer.from(f.source), LATIN, { targetFormat: 'woff2' });
      },
    },
    VitePWA({
      injectRegister: false, // src/update.ts registers it
      manifest: {
        name: 'לומדים עם חברים',
        short_name: 'לומדים עם חברים',
        description: 'משחקי לימוד מטרום חובה עד כיתה ד׳ – מתמטיקה, שפה, אנגלית, תורה, מדע ומולדת',
        lang: 'he',
        dir: 'rtl',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#3b2412',
        theme_color: '#5e3a1e',
        // the parent shares the teacher's message from WhatsApp straight into the dictation (main.ts reads it)
        share_target: { action: './', method: 'GET', params: { text: 'text' } },
        shortcuts: [
          { name: 'המסלול היומי', url: './#daily' },
          { name: 'מתרגלים להכתבה', url: './#heb-dict-play' },
        ],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      includeManifestIcons: false, // the phone fetches them itself when the site is installed
      workbox: {
        // Scripts, styles and words are cached up front so the app opens offline too; fonts are cached
        // once they are actually used.
        globPatterns: ['**/*.{js,css,html,svg,json,webp,mp3}'],
        // what most visits do without is fetched when it is needed: the season's view, the big icons
        globIgnores: [
          '**/{e2e-hooks,handwriting-model,tower-view,code-blocks}*.js',
          '**/{winter,spring,summer,autumn}-*.webp', // and the world outside the cabin
          '**/*-standing-*.webp',
          '**/icon-*',
          '**/meadow-*.webp',
        ],
        // the saved page opens at once; a new version is fetched behind it, and src/update.ts switches to it
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: null,
        directoryIndex: '',
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            // only the path goes out: what was shared into the site (?text=…) stays on the phone
            handler: async ({ url }) =>
              (await caches.match('index.html', { ignoreSearch: true })) ?? fetch(url.pathname, { cache: 'no-cache' }),
          },
          {
            urlPattern: ({ url }) => /\/words\.json$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'words' },
          },
          {
            urlPattern: ({ url }) => /\.(woff2?|webp|avif)$/.test(url.pathname),
            ...kept('fonts', 500),
          },
          {
            urlPattern: ({ url }) => url.pathname.endsWith('.ogg'),
            ...kept('noa', 1500),
          },
          {
            urlPattern: ({ url }) => /\/(handwriting-model|tower-view|code-blocks|rapier)[^/]*$/.test(url.pathname),
            ...kept('handwriting', 6), // and the tower, and the blocks of code
          },
        ],
      },
    }),
  ],
});
