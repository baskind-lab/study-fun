// @vitest-environment happy-dom
/**
 * A second opinion on the word problems: each is read as a child reads it and solved here, without the code that wrote it.
 * Of the four answers only the one marked right may fit. (Sums written as "34 + 7 = ?" are in content-check.test.ts.)
 */
import { describe, expect, it } from 'vitest';

await import('./quiet-app.ts');
const { loadContent } = await import('../../src/content/knowledge.ts');
await loadContent();
const { ask } = await import('../../src/content/games.ts');

const RUNS = Number(process.env.QUESTIONS ?? 50); // many more once a week

/** The numbers of a text by their order; which of them there are, the kind of question says. */
type Numbers = [number, number, number];
/** A question as it is read: what is asked, what is shown, and the numbers in both. */
interface Read {
  q: string;
  shown: string;
  n: Numbers;
  /** the numbers of what is shown alone */
  seen: Numbers;
}
const text = (h = '') =>
  h
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/(?<=\d),(?=\d)/g, '')
    .trim();
const numbers = (t: string) => (t.match(/\d+/g) ?? []).map(Number) as Numbers;
const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);

/** The number behind the first of these words that is in the text. */
function named(t: string, words: Record<string, number>) {
  const found = Object.entries(words).find(([w]) => t.includes(w));
  if (!found) throw new Error(`nothing known in: ${t}`);
  return found[1];
}
const LETTERS = Object.fromEntries(
  [...'אבגדהוזחטיכלמנסעפצקרשת'].map((c, i) => [c, i < 9 ? i + 1 : i < 18 ? (i - 8) * 10 : (i - 17) * 100]),
);
const gematria = (t: string) => sum([...t].map((c) => LETTERS[c] ?? LETTERS['כמנפצ'['ךםןףץ'.indexOf(c)] ?? ''] ?? 0));
const isPrime = (n: number) => n > 1 && Array.from({ length: n - 2 }, (_, i) => i + 2).every((d) => n % d);
const DAYS = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום ששי', 'שבת'];
const dayAt = (t: string) => DAYS.findIndex((d) => t.replace('שישי', 'ששי').includes(d));
/** How many small ones are in a big one. */
const UNITS = {
  'מ״ל|ליטר': 1000,
  'מטר|ק״מ': 1000,
  'גרם|ק״ג': 1000,
  'ס״מ|מטר': 100,
  'אגורות|שקלים': 100,
  'דקות|שעות': 60,
  'שניות|דקות': 60,
  'מ״מ|ס״מ': 10,
  'שעות|ימים': 24,
};

/** Does this answer fit the question? */
const FITS: Record<string, (answer: string, r: Read) => boolean> = {
  round: (a, { q, seen: [n] }) => {
    const to = named(q, { עשרת: 10, מאה: 100, אלף: 1000 });
    return +a === Math.floor((n + to / 2) / to) * to;
  },
  mTotal: (a, { seen }) => +a === sum(seen),
  mCount: (a, { seen }) => +a === sum(seen),
  mChange: (a, { q, shown }) => +a === numbers(q)[0] - sum(numbers(shown.split('🧒')[0]!)),
  mExchange: (a, { q }) => +a * numbers(q)[1] === numbers(q)[0],
  divis: (a, { q }) => +a % numbers(q)[0] === 0,
  even: (a, { q }) => (+a % 2 === 0) === !/אי־?זוגי/.test(q),
  prime: (a, { q }) => isPrime(+a) === q.includes('ראשוני'),
  fof: (a, { q, seen }) => +a * seen[1] === numbers(q)[0],
  groups: (a, { q, seen }) => {
    const [x, y] = numbers(q);
    if (q.includes('תרגיל כפל')) return a.includes('×') && numbers(a)[0] * numbers(a)[1] === sum(seen);
    return +a === (y ? x * y : sum(seen));
  },
  gem: (a, { q, shown }) => (q.includes('כותבים') ? gematria(a) === numbers(q)[0] : gematria(shown) === +a),
  power: (a, { shown }) => +a === numbers(shown)[0] ** ('²³⁴⁵'.indexOf(shown.at(-1)!) + 2),
  divrem: (a, { seen: [whole, by] }) => {
    const [times, rest] = numbers(a);
    return times * by + rest === whole && rest < by;
  },
  fadd: (a, { shown, seen: [x, of, y] }) => a === `${shown.includes('+') ? x + y : x - y}/${of}`,
  vol: (a, { seen }) => +a === seen[0] * seen[1] * seen[2],
  tri: (a, { q }) => {
    const [x, y, z] = numbers(a).toSorted((m, n) => m - n) as [number, number, number],
      equal = 4 - new Set([x, y, z]).size,
      corner = Math.sign(x * x + y * y - z * z); // over, at or under a right angle
    expect(x + y, `${a} closes`).toBeGreaterThan(z);
    return q.includes('זווית')
      ? corner === named(q, { 'חד זווית': 1, 'ישר זווית': 0, 'קהה זווית': -1 })
      : equal === named(q, { 'שונה צלעות': 1, 'שווה שוקיים': 2, 'שווה צלעות': 3 });
  },
  where: (a, { q, shown }) => {
    const all = shown.split(/\s+/),
      wide = Math.sqrt(all.length);
    let at = all.indexOf('⭐');
    for (const [, steps, way] of q.matchAll(/(צעד אחד|\S+ צעדים) (ימינה|שמאלה|למעלה|למטה)/g))
      at +=
        (numbers(steps!)[0] ?? named(steps!, { אחד: 1, שני: 2, שלושה: 3 })) *
        { ימינה: 1, שמאלה: -1, למעלה: -wide, למטה: wide }[way!]!;
    return all[at] === a;
  },
  conv: (a, { q, shown }) => {
    const [, small, big] = q.match(/^כמה (\S+) (?:יש ב־?|הם )[\d ]*([^\s?]+)/)!,
      times = UNITS[`${small}|${big}` as keyof typeof UNITS],
      [n, ...more] = numbers(shown);
    return times ? +a === n * times + sum(more) : +a * UNITS[`${big}|${small}` as keyof typeof UNITS] === n;
  },
  time_cal: (a, { q, n }) => {
    const day = (by: number) => dayAt(text(a)) === (dayAt(q) + by + 70) % 7;
    if (/חד?ו?שים יש ב־?\d/.test(q)) return +a === n[0] * 12;
    if (/ימים יש ב־?\d/.test(q)) return +a === n[0] * 7;
    if (/לפני/.test(q)) return day(-(n[0] ?? 1));
    return day(/אתמול/.test(q) ? -1 : (n[0] ?? 1));
  },
  story: (a, { shown, seen: [x, y, ...more] }) => {
    const many = shown.includes('בכל שקית') ? x * y : /עוד/.test(shown) ? x + y : x - y;
    return +a === many - sum(more);
  },
  word2: (a, { q, n: [x, y, z] }) =>
    +a ===
    named(q, {
      אוטובוס: x - y + z,
      חבילות: (x * y) / z,
      לולים: x * y * z,
      קבוצות: x * y - z,
      ארנק: x - y * z,
    }),
};

describe.each(Object.entries(FITS))('%s', (id, fits) => {
  it('only the answer marked right fits', () => {
    for (let level = 1; level <= 10; level++)
      for (let i = 0; i < RUNS; i++) {
        const { q, html, ans, opts } = ask(id, level),
          [asked, shown] = [text(q), text(html)],
          read = { q: asked, shown, n: numbers(`${asked} ${shown}`), seen: numbers(shown) },
          said = `${asked} | ${shown} | ${opts!.map((o) => o.v).join(', ')}`;
        if (id === 'time_cal' && dayAt(asked) < 0 && !/ב־?\d/.test(asked)) continue; // known by heart
        expect(
          opts!.filter((o) => fits(String(o.v), read)).map((o) => o.v),
          said,
        ).toEqual([ans]);
      }
  });
});
