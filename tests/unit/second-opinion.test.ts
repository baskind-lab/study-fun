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
  /** the picture or the board of the question, as it is written */
  html: string;
  /** all the answers offered */
  all: string[];
}
const text = (h = '') =>
  h
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/(?<=\d),(?=\d)/g, '')
    .trim();
const numbers = (t: string) => (t.match(/\d+/g) ?? []).map(Number) as Numbers;
const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);

/** What stands behind the first of these words that is in the text. */
function named<T>(t: string, words: Record<string, T>): T {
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
/** The numbers of a text below zero too (−5 is written with a minus of its own). */
const signed = (t: string) => (t.replace(/[−–]/g, '-').match(/-?\d+/g) ?? []).map(Number) as Numbers;
/** How many pictures there are of this kind, or of any kind. */
const pictures = (t: string, kind?: string) =>
  [...t.matchAll(/\p{RGI_Emoji}/gv)].filter(([e]) => !kind || e === kind).length;
/** A sum worked out: first what is in brackets, then × and :, then + and −. */
const work = (e: string): number => {
  const inside = e.match(/\(([^()]*)\)/);
  if (inside) return work(e.replace(inside[0], String(work(inside[1]!))));
  return sum(
    (
      e
        .replace(/[−–]/g, '-')
        .replace(/\s/g, '')
        .match(/[+-]?[^+-]+/g) ?? []
    ).map((term) =>
      [...term.matchAll(/([×:÷]?)([+-]?\d+)/g)].reduce(
        (v, [, sign, n]) => (!sign ? Number(n) : sign === '×' ? v * Number(n) : v / Number(n)),
        0,
      ),
    ),
  );
};
/** Are both sides of the sum the same with this number in place of the question mark? */
const levelWith = (a: string, shown: string) => {
  const [left, right] = shown.replace('?', a).split('=');
  return work(left!) === work(right!);
};
/** "3 עשרות", "עשרת אחת": how many of each place there are. */
const places = (t: string) =>
  Object.entries({
    100_000: /(\d+) מאות אלפים|מאה אלף()/,
    10_000: /(\d+) עשרות אלפים|עשרת אלפים()/,
    1000: /(\d+) אלפים|אלף אחד()/,
    100: /(\d+) מאות(?! אלפים)|מאה אחת()/,
    10: /(\d+) עשרות(?! אלפים)|עשרת אחת()/,
    1: /(\d+) יחידות|יחידה אחת()/,
  }).reduce((n, [worth, how]) => n + Number(worth) * (t.match(how) ? Number(t.match(how)![1] ?? 1) : 0), 0);
const PLACE = { 'המאות אלפים': 5, 'העשרות אלפים': 4, האלפים: 3, המאות: 2, העשרות: 1, היחידות: 0 };
const FRUIT = { תפוחים: '🍎', בננות: '🍌', ענבים: '🍇', תותים: '🍓' };
/** Can the board of four by four be filled to its end, every sign once in a row, a column and a square? */
function fills(board: string[], signs: string[]): boolean {
  const at = board.indexOf('');
  const near = (i: number, j: number) =>
    i >> 2 === j >> 2 || i % 4 === j % 4 || (i >> 3 === j >> 3 && (i % 4) >> 1 === (j % 4) >> 1);
  if (board.some((s, i) => s && board.some((t, j) => j > i && s === t && near(i, j)))) return false;
  return at < 0 || signs.some((s) => fills(board.with(at, s), signs));
}
const TENTHS = {
  'שלוש עשרה': 13,
  'אחת עשרה': 11,
  'שתים עשרה': 12,
  'ארבע עשרה': 14,
  'חמש עשרה': 15,
  'שש עשרה': 16,
  'שבע עשרה': 17,
  'שמונה עשרה': 18,
  'תשע עשרה': 19,
  שתי: 2,
  שלוש: 3,
  ארבע: 4,
  חמש: 5,
  שמונה: 8,
  שש: 6,
  שבע: 7,
  תשע: 9,
};
/** A decimal fraction said in words, in hundredths. */
const hundredths = (t: string) =>
  ({ חצי: 50, רבע: 25, 'שלושה רבעים': 75, חמישית: 20, עשירית: 10, מאית: 1 })[t] ??
  named(t, TENTHS) * (t.includes('עשיריות') ? 10 : 1);
const first = (a: string, b: string) => a.localeCompare(b, 'he') <= 0;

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
  count: (a, { shown }) => +a === pictures(shown),
  kadd: (a, { q, shown }) => +a === pictures(shown) - (/הלך|הלכו/.test(q) ? (numbers(q)[1] ?? 1) : 0),
  ten: (a, { shown }) => levelWith(a, shown),
  missNum: (a, { shown }) => levelWith(a, shown),
  opord: (a, { shown }) => +a === work(shown.split('=')[0]!),
  tens: (a, { q, n: [x] }) => {
    if (q.startsWith('איזה מספר')) return +a === places(q);
    return +a === (q.includes('עשרות') ? Math.floor(x / 10) : x % 10);
  },
  bigpv: (a, { q, seen: [x] }) =>
    +a.replaceAll(',', '') === (q.startsWith('איזה מספר') ? places(q) : Math.floor(x / 10 ** named(q, PLACE)) % 10),
  div: (a, { q, seen }) => {
    const [whole, by] = q.includes('מחלקים') ? numbers(q) : seen;
    return +a * by === whole;
  },
  neg: (a, { q, all, html }) => {
    if (q.includes('מצביע')) {
      const at = [...html.matchAll(/<text[^>]* x="([\d.]+)"[^>]*>([^<]+)/g)].map(([, x, n]) => [
          Number(x),
          signed(n!)[0],
        ]),
        [[x0, n0], [x1, n1]] = [at[0], at.at(-1)] as [[number, number], [number, number]],
        arrow = Number(html.match(/d="M([\d.]+) 30l/)![1]);
      return signed(a)[0] === Math.round(n0 + ((arrow - x0) / (x1 - x0)) * (n1 - n0));
    }
    const [from, by] = signed(q) as number[],
      steps = by ?? 1,
      [is] = signed(a),
      others = all.map((o) => signed(o)[0]);
    if (q.includes('הכי')) return is === (q.includes('חמה') ? Math.max(...others) : Math.min(...others));
    return is === from! + steps * (/ימינה|התחמם/.test(q) ? 1 : -1);
  },
  chart: (a, { q, html, all }) => {
    const there = (name: string) => pictures(html, named(text(name), FRUIT));
    if (q.includes('הכי')) {
      const many = all.map(there);
      return there(text(a)) === (q.includes('הרבה') ? Math.max(...many) : Math.min(...many));
    }
    if (q.includes('בסך הכל')) return +a === pictures(html);
    const [more = '', less] = q.split(' מ');
    return +a === there(more) - (less ? there(less) : 0);
  },
  logic_sudoku: (a, { html }) => {
    const board = [...html.matchAll(/<span[^>]*>(.*?)<\/span>/g)].slice(0, 16).map((m) => m[1]!),
      signs = [...new Set([...board.filter((s) => s && s !== '❓'), a])];
    expect(board).toHaveLength(16);
    return signs.length <= 4 && fills(board.with(board.indexOf('❓'), a), signs);
  },
  logic_pattern: (a, { shown }) => {
    const row = shown.split(/\s+/).slice(0, -1);
    if (!Number.isNaN(+a))
      return [...row, a].every((n, i, all) => i < 2 || +n - Number(all[i - 1]) === Number(all[1]) - Number(all[0]));
    // the shortest part that comes again and again
    const part = row.findIndex((_, p) => p > 1 && row.every((e, i) => i < p || e === row[i - p]));
    return a === row[row.length - part];
  },
  logic_sym: (a, { html }) => {
    const worth = new Map<string, number>();
    for (const [, line] of html.matchAll(/<div[^>]*>([^<]*=[^<]*)<\/div>/g)) {
      const [left, right] = line!.split('=') as [string, string],
        things = left.split('+').map((x) => x.trim()),
        unknown = things.filter((x) => !worth.has(x));
      if (right.includes('❓')) return +a === worth.get(things[0]!);
      expect(new Set(unknown).size, `${line}: one new picture in a line`).toBeLessThanOrEqual(1);
      const known = sum(things.map((x) => worth.get(x) ?? 0));
      if (unknown[0]) worth.set(unknown[0], (Number(right) - known) / unknown.length);
    }
    throw new Error(`nothing is asked in: ${html}`);
  },
  chance: (a, { shown }) => {
    const more = pictures(shown, '🔴') - pictures(shown, '🔵');
    return a === (more > 0 ? 'אדום' : more < 0 ? 'כחול' : 'סיכוי שווה');
  },
  fcmp: (a, { q, all }) => {
    const size = (f: string) => numbers(f)[0] / numbers(f)[1],
      sizes = all.map(size);
    return size(a) === (q.includes('גדול') ? Math.max(...sizes) : Math.min(...sizes));
  },
  decRead: (a, { q, shown }) => {
    const [words, digits] = q.includes('"') ? [q.split('"')[1]!, a] : [a, shown];
    return hundredths(words) === Math.round(Number(digits) * 100);
  },
  solidParts: (a, { q }) => {
    const pyramid = q.includes('פירמיד'),
      one = named(q, { פאות: pyramid ? 5 : 6, מקצועות: pyramid ? 8 : 12, קודקודים: pyramid ? 5 : 8 });
    return +a === one * (numbers(q)[0] ?? 1);
  },
  order: (a, { q, shown }) => {
    const abc = 'אבגדהוזחטיכלמנסעפצקרשת',
      at = abc.indexOf(a);
    if (q.includes('חסרה')) return shown[0] === abc[at - 1] && shown.at(-1) === abc[at + 1];
    return abc[at + (q.includes('אחרי') ? -1 : 1)] === q.at(-2);
  },
  dicto: (a, { q, all }) => {
    if (q.includes('"')) return text(a) === q.split('"')[1]![0];
    return all.every((o) => (q.includes('ראשונה') ? first(text(a), text(o)) : first(text(o), text(a))));
  },
};

describe.each(Object.entries(FITS))('%s', (id, fits) => {
  it('only the answer marked right fits', () => {
    for (let level = 1; level <= 10; level++)
      for (let i = 0; i < RUNS; i++) {
        const { q, html, ans, opts } = ask(id, level),
          [asked, shown] = [text(q), text(html)],
          read = {
            q: asked,
            shown,
            n: numbers(`${asked} ${shown}`),
            seen: numbers(shown),
            html: html ?? '',
            all: opts!.map((o) => String(o.v)),
          },
          said = `${asked} | ${shown} | ${opts!.map((o) => o.v).join(', ')}`;
        if (id === 'solidParts' && asked.startsWith('איזה')) continue; // the solid is in its picture
        if (id === 'time_cal' && dayAt(asked) < 0 && !/ב־?\d/.test(asked)) continue; // known by heart
        expect(
          opts!.filter((o) => fits(String(o.v), read)).map((o) => o.v),
          said,
        ).toEqual([ans]);
      }
  });
});
