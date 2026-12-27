// How much of the site's code the browser tests ran: each page adds what it ran (site.mjs), and the report is in .preview/coverage.
// With COVER_MIN set (npm run check), less than that fails the run; only a run of all the tests can reach it.
import { CoverageReport } from 'monocart-coverage-reports';

const report = () =>
  new CoverageReport({
    name: 'לומדים עם חברים',
    outputDir: '.preview/coverage',
    reports: ['v8', 'console-summary'],
    entryFilter: (entry) => entry.url.includes('/assets/'),
    sourceFilter: (path) => /(^|\/)src\/.*\.(ts|svelte)$/.test(path),
    logging: 'error',
  });
export const add = async (ran) => void (ran.length && (await report().add(ran)));

/** Before the tests: a new report. After them: what it says. */
export default function () {
  report().cleanCache();
  return async () => {
    const least = Number(process.env.COVER_MIN ?? 0),
      { lines } = (await report().generate())?.summary ?? {};
    if (lines && lines.pct < least) throw new Error(`the tests ran ${lines.pct}% of the code, less than ${least}%`);
  };
}
