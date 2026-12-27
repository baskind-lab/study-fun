/**
 * Math topics that follow the Shvilim books (CET): solid parts (into grade 2 shapes), angles, triangles and gematria (grade 3),
 * primes and powers, symmetry, data and chance, and box volume (grade 4).
 */
import type { QGen, QOption, TopicsBy } from '../types.ts';
import { addTo, grow, numOpts, one, others, pick, rnd, shuffle } from '../util.ts';
import { G_ } from './games.ts';
import { shapesLearn } from './grade2.ts';
import { GL } from '../progress.ts';
import { tip } from './early-years.ts';
import { opts4 } from './grades34.ts';

const words = (ans: string, all: readonly string[]): QOption[] =>
  shuffle([ans, ...others(all, ans)]).map((v) => ({ v, l: v, w: 1 }));
import { sticks } from '../cabin/drawings.ts';
import { type Solid, solidSlot } from './solids.ts';
import { chain, m, n2 } from './solution-steps.ts';

const svg = (vb: string, body: string, cls = 'mpic') =>
  `<svg class="${cls}" viewBox="${vb}" aria-hidden="true" fill="#f3d9a4" stroke="#3a2414" stroke-width="2.5" stroke-linejoin="round">${body}</svg>`;

/* ---------- solids ---------- */
const SOLIDS: [name: string, faces: number, edges: number, corners: number, kind: Solid][] = [
  ['קובייה', 6, 12, 8, 'cube'],
  ['תיבה', 6, 12, 8, 'box'],
  ['פירמידה', 5, 8, 5, 'pyramid'],
  ['גליל', 3, 2, 0, 'cylinder'],
  ['כדור', 1, 0, 0, 'sphere'],
  ['חרוט', 2, 1, 1, 'cone'],
];
const SOLIDHOW: Record<string, string> = {
  קובייה: 'כל הפאות ריבועים שווים, כמו קוביית משחק – קובייה',
  תיבה: 'הפאות מלבנים, כמו קופסת נעליים – תיבה',
  פירמידה: 'בסיס שטוח ומשולשים שנפגשים בנקודה אחת למעלה – פירמידה',
  גליל: 'שני עיגולים וצד מתגלגל, כמו פחית – גליל',
  כדור: 'עגול מכל הכיוונים, בלי פאות שטוחות – כדור',
  חרוט: 'עיגול למטה ונקודה אחת למעלה, כמו גביע גלידה – חרוט',
};
const MANY: Record<string, string> = { קובייה: 'קוביות', תיבה: 'תיבות', פירמידה: 'פירמידות' };
const solidParts: QGen = (l, level) => {
  if (l === 1) {
    const [n, , , , k] = one(SOLIDS);
    return {
      q: 'איזה גוף זה?',
      html: solidSlot(k),
      opts: words(
        n,
        SOLIDS.map((x) => x[0]),
      ),
      ans: n,
      how: [SOLIDHOW[n]!],
    };
  }
  const [n, f, e, c, k] = one(SOLIDS.slice(0, 3)),
    many = rnd(1, grow(level, 1, 6)),
    [what, ans] = one([
      ['פאות', f],
      ['מקצועות', e],
      ['קודקודים', c],
    ] as const);
  return {
    q: `כמה ${what} יש ${many === 1 ? `ל${n}` : `ל־${many} ${MANY[n]} ביחד`}? (מסובבים כדי לראות גם מאחור)`,
    html: solidSlot(k),
    opts: numOpts(ans * many, 4, 1),
    ans: ans * many,
    how: [
      {
        פאות: 'פאה היא צד שטוח. סופרים: למעלה, למטה, ומסביב.',
        מקצועות: 'מקצוע הוא הקו שבו שתי פאות נפגשות. סופרים: למטה, למעלה, ומה שמחבר.',
        קודקודים: 'קודקוד הוא הפינה החדה. סופרים: למטה ואז למעלה.',
      }[what],
      `ל${n} אחת יש ${m(ans)} ${what}`,
      ...(many === 1 ? [] : [m(`${many} × ${ans} = ${many * ans}`)]),
    ],
  };
};

/* ---------- angles and triangles ---------- */
const ANGLES = ['זווית חדה', 'זווית ישרה', 'זווית קהה', 'זווית שטוחה'];
const angleDeg: QGen = (_, l) => {
  // with the levels, closer to a right angle or to a flat one
  const near = grow(l, 40, 10),
    name = one([...ANGLES, ANGLES[0]!, ANGLES[2]!]),
    deg = [rnd(90 - near - 25, 90 - near), 90, rnd(90 + near, Math.min(165, 90 + near + 25)), 180][
      ANGLES.indexOf(name)
    ]!;
  return {
    q: 'איזו זווית זו?',
    html: svg('0 0 120 80', `${sticks(60, 70, 50, deg)}${deg === 90 ? '<path d="M74 70v-14h-14" fill="none"/>' : ''}`),
    opts: words(name, ANGLES),
    ans: name,
    how: [
      'משווים לפינה של דף, שהיא זווית ישרה (90 מעלות).',
      {
        'זווית חדה': 'צרה מפינה של דף – חדה',
        'זווית ישרה': 'בדיוק כמו פינה של דף – ישרה',
        'זווית קהה': 'רחבה מפינה של דף – קהה',
        'זווית שטוחה': 'קו ישר לגמרי – שטוחה',
      }[name]!,
    ],
  };
};
/** A triangle from its three sides, drawn to scale, optionally with the lengths written on. */
function triangle(a: number, b: number, c: number, labels: boolean) {
  const x = (b * b + c * c - a * a) / (2 * c),
    h = Math.sqrt(Math.max(0, b * b - x * x)),
    k = 70 / Math.max(c, h, Math.abs(x) + 1),
    P = [
      [0, 0],
      [c * k, 0],
      [x * k, -h * k],
    ] as const,
    minX = Math.min(0, x * k) - 14,
    w = Math.max(c * k, x * k) - minX + 14;
  const mid = (i: number, j: number) => [(P[i]![0] + P[j]![0]) / 2, (P[i]![1] + P[j]![1]) / 2];
  const label = (v: number, i: number, j: number, dy: number) => {
    const [mx, my] = mid(i, j);
    return `<text x="${mx!.toFixed(0)}" y="${(my! + dy).toFixed(0)}" fill="#3a2414" stroke="none" font-size="11" text-anchor="middle">${v}</text>`;
  };
  const lab = labels ? label(c, 0, 1, 12) + label(b, 0, 2, -6) + label(a, 1, 2, -6) : '';
  return `<svg class="tri" viewBox="${minX.toFixed(0)} ${(-h * k - 14).toFixed(0)} ${w.toFixed(0)} ${(h * k + 30).toFixed(0)}" role="img" aria-label="משולש" fill="#f3d9a4" stroke="#3a2414" stroke-width="2">
<path class="lit" d="M${P.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}z"/>${lab}</svg>`;
}
type Sides = [number, number, number];
/** Every triangle with whole sides from 4 to 12 that is not too thin to see. */
const TRIANGLES = Array.from({ length: 9 ** 3 }, (_, i): Sides => [
  4 + Math.floor(i / 81),
  4 + (Math.floor(i / 9) % 9),
  4 + (i % 9),
]).filter(([a, b, c]) => a <= b && Math.abs(a - b) + 2 <= c && c + 2 <= a + b);
/** By how many of its sides are different. */
const BY_SIDES = ['שווה צלעות', 'שווה שוקיים', 'שונה צלעות'].map((name, i): [string, Sides[]] => [
  name,
  TRIANGLES.filter((sides) => new Set(sides).size === i + 1),
]);
const BY_ANGLES: [string, Sides[]][] = [
  [
    'ישר זווית',
    [
      [3, 4, 5],
      [5, 12, 13],
      [8, 15, 17],
      [4, 3, 5],
    ],
  ],
  [
    'חד זווית',
    [
      [5, 6, 7],
      [6, 6, 5],
      [7, 8, 9],
      [8, 8, 7],
      [7, 6, 8],
    ],
  ],
  [
    'קהה זווית',
    [
      [3, 5, 7],
      [4, 6, 9],
      [5, 5, 9],
      [4, 5, 8],
      [7, 4, 10],
    ],
  ],
];
const tri: QGen = (l, level) => {
  const sides = l === 1 || Math.random() < 0.5,
    groups = sides ? BY_SIDES : BY_ANGLES,
    i = rnd(0, groups.length - 1),
    // an equilateral triangle is also isosceles, so it never stands as a wrong answer to "isosceles"
    others = groups.filter((_, j) => j !== i && !(sides && i === 1 && j === 0)).flatMap((g) => g[1]),
    // the sides get longer with the levels
    fit = (all: Sides[]) => (sides ? all.filter((s) => Math.max(...s) <= grow(level, 7, 12)) : all),
    right = one(fit(groups[i]![1])),
    O = [right, ...pick(fit(others), 3)].map((s) => s.join('-'));
  return {
    q: `איזה משולש הוא ${groups[i]![0]}?`,
    html: '',
    opts: shuffle(O).map((v) => {
      const [a, b, c] = v.split('-').map(Number) as Sides;
      return { v, h: triangle(a, b, c, sides) };
    }),
    ans: right.join('-'),
    how: sides
      ? [
          'מסתכלים על המספרים שליד הצלעות.',
          { 'שווה צלעות': 'שלושה מספרים שווים', 'שווה שוקיים': 'שני מספרים שווים', 'שונה צלעות': 'שלושה מספרים שונים' }[
            groups[i]![0]
          ]!,
        ]
      : [
          'מחפשים את הזווית הגדולה במשולש, ומשווים לפינה של דף.',
          {
            'ישר זווית': 'היא בדיוק כמו פינה של דף',
            'חד זווית': 'כל הזוויות צרות מפינה של דף',
            'קהה זווית': 'היא רחבה מפינה של דף',
          }[groups[i]![0]]!,
        ],
  };
};

/* ---------- gematria ---------- */
const LET = 'אבגדהוזחטיכלמנסעפצקרשת'.split(''),
  VAL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400],
  FINAL: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const gemOf = (w: string) => [...w].reduce((a, ch) => a + VAL[LET.indexOf(FINAL[ch] ?? ch)]!, 0);
/** A number up to 99 in letters (15 and 16 are written ט״ו and ט״ז). */
const lettersOf = (n: number) =>
  n === 15
    ? 'טו'
    : n === 16
      ? 'טז'
      : (n >= 10 ? LET[8 + Math.floor(n / 10)]! : '') + (n % 10 ? LET[(n % 10) - 1]! : '');
const GEM_WORDS = [
  'אב',
  'יד',
  'לב',
  'חי',
  'גן',
  'דג',
  'עץ',
  'אור',
  'ים',
  'גשם',
  'ספר',
  'שמש',
  'אח',
  'בית',
  'דבש',
  'דוד',
  'זהב',
  'חלב',
  'טוב',
  'כלב',
  'לילה',
  'מלך',
  'נר',
  'שיר',
  'חג',
  'שם',
  'עם',
  'יום',
  'פרח',
  'ילד',
  'שלום',
  'חתול',
  'תורה',
  'אריה',
  'ירוק',
  'שולחן',
];
const gem: QGen = (l, level) => {
  if (l === 1) {
    const i = rnd(0, [13, 18, 21][level - 1]!);
    return {
      q: `כמה שווה האות ${LET[i]} בגימטרייה?`,
      html: `<div class="big">${LET[i]}</div>`,
      opts: opts4(VAL[i]!, pick(VAL, 3)),
      ans: VAL[i],
      how: ['א–ט הן 1 עד 9, י–צ הן עשרות (10 עד 90), ק–ת הן מאות (100 עד 400).', `<b>${LET[i]}</b> = ${m(VAL[i]!)}`],
    };
  }
  if (l === 2) {
    const near = () => rnd(11, 24 * (level - 3) + 3),
      n = near(),
      s = new Set([n]);
    while (s.size < 4) s.add(near());
    return {
      q: `איך כותבים את המספר ${n} באותיות?`,
      html: '',
      opts: shuffle([...s]).map((x) => ({ v: lettersOf(x), l: lettersOf(x), w: 1 })),
      ans: lettersOf(n),
      how: [
        `מפרקים לעשרות ויחידות: ${m(n % 10 && n > 10 ? `${n - (n % 10)} + ${n % 10}` : n)}`,
        n === 15 || n === 16
          ? `מקרה מיוחד! ${n} כותבים ${m(`9 + ${n - 9}`)}: <b>${lettersOf(n)}</b>`
          : `כותבים אות לעשרות ואות ליחידות: <b>${lettersOf(n)}</b>`,
      ],
    };
  }
  // longer words
  const w = one(GEM_WORDS.filter((x) => (level === 10 ? x.length > 2 : x.length <= level - 6))),
    ans = gemOf(w);
  return {
    q: `כמה שווה המילה ${w} בגימטרייה?`,
    html: `<div class="big">${w}</div>`,
    opts: numOpts(ans, 4, 1),
    ans,
    how: [
      `כל אות והמספר שלה: ${[...w].map((ch) => `<b>${ch}</b> = ${m(gemOf(ch))}`).join(', ')}`,
      ...chain([...w].map(gemOf)),
    ],
  };
};

/* ---------- primes and powers ---------- */
const isPrime = (n: number) => n > 1 && [...Array(Math.floor(Math.sqrt(n)) - 1).keys()].every((i) => n % (i + 2) !== 0);
const factor = (n: number) => [2, 3, 5, 7].find((d) => n % d === 0) ?? n;
const prime: QGen = (_, l) => {
  const from = grow(l, 4, 30),
    all = [...Array(grow(l, 30, 100) - from + 1).keys()].map((i) => i + from),
    P = all.filter(isPrime),
    C = all.filter((n) => !isPrime(n)),
    want = Math.random() < 0.5,
    ans = one(want ? P : C),
    O = [ans, ...pick(want ? C : P, 3)];
  return {
    q: want ? 'איזה מספר ראשוני?' : 'איזה מספר פריק?',
    html: '',
    opts: shuffle(O).map((v) => ({ v, l: v })),
    ans,
    how: [
      'מספר ראשוני מתחלק רק ב־1 ובעצמו. בודקים אם הוא מתחלק ב־2, ב־3, ב־5 או ב־7.',
      want
        ? `${m(ans)} לא מתחלק באף אחד מהם – ראשוני`
        : `${m(`${ans} = ${factor(ans)} × ${ans / factor(ans)}`)} – פריק`,
    ],
  };
};
const SUP = ['', '', '²', '³', '⁴', '⁵'];
const power: QGen = (l, level) => {
  const [b, e] =
    l === 1
      ? [rnd(level + 1, 9 + level), 2]
      : l === 2
        ? one<[number, number]>([
            [rnd(2, level - 1), 3],
            [rnd(level + 1, 8 + level), 2],
          ])
        : one<[number, number]>([
            [10, rnd(2, 5)],
            [2, rnd(4, 5)],
            [rnd(3, 5), 4],
            [rnd(3, level), 3],
          ]);
  const ans = b ** e;
  return {
    q: 'כמה זה?',
    html: `<div class="big eq">${b}${SUP[e]}</div>`,
    opts: opts4(ans, [b * e, b ** (e - 1), ans + b]),
    ans,
    how: [
      `המספר הקטן למעלה אומר כמה פעמים כופלים: ${m(Array(e).fill(b).join(' × '))}`,
      ...[...Array(e - 1).keys()].map((i) => m(`${n2(b ** (i + 1))} × ${b} = ${n2(b ** (i + 2))}`)),
    ],
  };
};

/* ---------- symmetry ---------- */
const SYMM: [name: string, lines: number, draw: string][] = [
  ['ריבוע', 4, '<path d="M20 20h60v60H20z"/>'],
  ['מלבן', 2, '<path d="M5 30h90v40H5z"/>'],
  ['משולש שווה צלעות', 3, '<path d="M50 12 92 85H8z"/>'],
  ['משולש שווה שוקיים', 1, '<path d="M50 8 75 88H25z"/>'],
  ['מעוין', 2, '<path d="M50 5 85 50 50 95 15 50z"/>'],
  ['משושה', 6, '<path d="M28 12h44l22 38-22 38H28L6 50z"/>'],
  ['לב', 1, '<path d="M50 88C15 62 5 42 15 25c10-15 30-12 35 3 5-15 25-18 35-3 10 17 0 37-35 63z"/>'],
  ['מחומש משוכלל', 5, '<path d="M50 8 92 39 76 88H24L8 39z"/>'],
  ['טרפז שווה שוקיים', 1, '<path d="M30 25h40l24 50H6z"/>'],
  ['דלתון', 1, '<path d="M50 5 80 35 50 95 20 35z"/>'],
  ['אליפסה', 2, '<ellipse cx="50" cy="50" rx="44" ry="26"/>'],
  ['צורת חץ', 1, '<path d="M50 6 88 46H64v46H36V46H12z"/>'],
  ['משולש שונה צלעות', 0, '<path d="M12 84 34 16 92 84z"/>'],
  ['כוכב', 5, '<path d="M50 5l13 30 32 3-24 21 7 32-28-17-28 17 7-32L5 38l32-3z"/>'],
  ['מקבילית', 0, '<path d="M25 25h65L75 75H10z"/>'],
];
const symm: QGen = (_, l) => {
  const [n, k, d] = one(SYMM.slice(grow(l, 0, 5), grow(l, 9, SYMM.length)));
  return {
    q: `כמה קווי סימטרייה יש ל${n}?`,
    html: svg('0 0 100 100', `<g class="lit" fill="#d99a52" stroke="#6b3f1c">${d}</g>`),
    opts: numOpts(k, 4, 0),
    ans: k,
    how: [
      'קו סימטרייה הוא קו שאפשר לקפל לאורכו, ושני החצאים מתלכדים. מנסים: לאורך, לרוחב ובאלכסון.',
      k ? `ל${n} יש ${k === 1 ? 'קו אחד כזה' : `${m(k)} קווים כאלה`}` : `ל${n} אין אף קו כזה`,
    ],
  };
};

/* ---------- data and chance ---------- */
const FAV = ['🍎', '🍌', '🍇', '🍓', '🍉', '🍒'];
const BLOCKS = ['#4aa3d4', '#ea6f55', '#7dba45', '#efb02a'];
const chartRead: QGen = (l, level) => {
  const items = pick(FAV, 4),
    unit = l === 3 ? 10 : 1,
    n = items.map(() => rnd(1, grow(level, 6, 15)) * unit),
    // all different, so "most" and "how many more" have one answer
    ok = new Set(n).size === 4;
  if (!ok) return chartRead(l, level);
  const top = Math.max(...n),
    bars = items
      .map(
        (e, i) =>
          // a painted block: its front, the side in shade and the top in light
          `<g transform="translate(${18 + i * 44} ${100 - (n[i]! / top) * 74})"><g fill="${BLOCKS[i]}" stroke="none"><path d="M0 0h26v${(n[i]! / top) * 74}H0z"/><path d="M26 0l7-6v${(n[i]! / top) * 74}l-7 6z" style="filter:brightness(.62)"/><path d="M0 0l7-6h26l-7 6z" style="filter:brightness(1.25)"/></g><text x="16" y="-10" text-anchor="middle" font-size="11" fill="#3a2414" stroke="none">${n[i]}</text></g><g transform="translate(${18 + i * 44} 0)"><text x="15" y="118" text-anchor="middle" font-size="18" stroke="none">${e}</text></g>`,
      )
      .join('');
  const html = svg(
    '0 0 196 124',
    `<path class="lit" d="M6 100l8-7h182l-8 7v4H6z" fill="#b97a3c" stroke="none"/>${bars}`,
    'mpic wide',
  );
  const kind = l === 1 ? one([0, 1]) : one([0, 1, 2]);
  if (kind === 0) {
    const i = rnd(0, 3);
    return {
      q: `כמה ילדים בחרו ב־${items[i]}?`,
      html,
      opts: opts4(
        n[i]!,
        n.filter((_, j) => j !== i),
      ),
      ans: n[i],
      how: [`מוצאים את העמודה שמעל ${items[i]}`, `המספר שעליה: ${m(n[i]!)}`],
    };
  }
  if (kind === 1) {
    const i = n.indexOf(top);
    return {
      q: 'איזה פרי בחרו הכי הרבה ילדים?',
      html,
      opts: items.map((v) => ({ v, l: v, emo: 1 })),
      ans: items[i],
      how: ['מחפשים את העמודה הכי גבוהה.', `${items[i]} – ${m(top)} ילדים`],
    };
  }
  const [i, j] = n[0]! > n[1]! ? [0, 1] : [1, 0],
    ans = n[i]! - n[j]!;
  return {
    q: `בכמה ילדים יותר בחרו ב־${items[i]} מאשר ב־${items[j]}?`,
    html,
    opts: opts4(ans, [n[i]!, n[j]!, n[i]! + n[j]!]),
    ans,
    how: [
      `קוראים את שתי העמודות: ${items[i]} ${m(n[i]!)}, ${items[j]} ${m(n[j]!)}`,
      '"בכמה יותר" – מחסרים.',
      m(`${n[i]} − ${n[j]} = ${ans}`),
    ],
  };
};
const CHANCE = ['אדום', 'כחול', 'סיכוי שווה', 'אי אפשר לשלוף'];
const chance: QGen = (_, l) => {
  // more and more marbles, and their numbers closer
  const r = rnd(grow(l, 0, 5), grow(l, 6, 10)),
    b = rnd(grow(l, 1, 5), grow(l, 6, 10)),
    ans = r > b ? 'אדום' : r < b ? 'כחול' : 'סיכוי שווה';
  return {
    q: 'שולפים כדור אחד מהשקית בלי להסתכל. איזה צבע יותר סביר?',
    html: `<div class="emojis">${'🔴'.repeat(r)}${'🔵'.repeat(b)}</div>`,
    opts: CHANCE.map((v) => ({ v, l: v, w: 1 })),
    ans,
    how: [
      'סופרים כמה כדורים יש מכל צבע. צבע שיש ממנו יותר – סביר יותר לשלוף.',
      `🔴 ${m(r)} &nbsp; 🔵 ${m(b)} – ${ans}`,
    ],
  };
};

/* ---------- box volume ---------- */
const vol: QGen = (_, l) => {
  const [a, b, c] = [rnd(grow(l, 2, 4), grow(l, 5, 10)), rnd(2, grow(l, 4, 7)), rnd(2, grow(l, 3, 6))],
    ans = a * b * c;
  return {
    q: 'מה הנפח של התיבה (בקוביות של סנטימטר)?',
    html: svg(
      '-40 -4 196 120',
      `<g class="lit" stroke="#6b3f1c" stroke-width="1.2"><path d="M10 40h90v50H10z" fill="#d99a52"/><path d="M10 40l30-25h90l-30 25z" fill="#f3cb91"/><path d="M100 90l30-25V15l-30 25z" fill="#a4662c"/></g><g fill="#3a2414" stroke="none" font-size="14" text-anchor="middle"><text x="55" y="108">${a} ס״מ</text><text x="138" y="92">${b} ס״מ</text><text x="-18" y="70">${c} ס״מ</text></g>`,
    ),
    opts: opts4(ans, [a * b, a + b + c, 2 * (a * b + a * c + b * c)]),
    ans,
    how: [
      `כמה קוביות בשכבה אחת למטה? ${m(`${a} × ${b} = ${a * b}`)}`,
      `ויש ${m(c)} שכבות, אחת על השנייה`,
      m(`${a * b} × ${c} = ${ans}`),
    ],
  };
};

/* ---------- word problems in two steps (grade 4) ---------- */
/** Each story, its answer and its two steps, with numbers that grow with the level. */
const STORIES: ((k: number) => [story: string, ans: number, first: string, then: string])[] = [
  (k) => {
    const a = rnd(3, 4 + 2 * k),
      b = rnd(2, 6),
      c = rnd(1, b * a - 1);
    return [
      `בכיתה ${a} קבוצות, ובכל קבוצה ${b} ילדים. ${c} ילדים יצאו להפסקה. כמה ילדים נשארו בכיתה?`,
      a * b - c,
      `כמה ילדים בכיתה? ${m(`${a} × ${b} = ${a * b}`)}`,
      `יצאו ${c}: ${m(`${a * b} − ${c} = ${a * b - c}`)}`,
    ];
  },
  (k) => {
    const c = rnd(2, 3 + k),
      each = rnd(2, 4 * k + 2),
      total = c * each,
      b = one([2, 3, 4, 5, 6, 8, 10].filter((d) => total % d === 0 && total / d >= 2).concat(c)),
      a = total / b;
    return [
      `קנינו ${a} חבילות, ובכל חבילה ${b} מדבקות. חילקנו את כל המדבקות שווה בשווה בין ${c} ילדים. כמה מדבקות קיבל כל ילד?`,
      each,
      `כמה מדבקות יש? ${m(`${a} × ${b} = ${total}`)}`,
      `מחלקים בין ${c} ילדים: ${m(`${total} : ${c} = ${each}`)}`,
    ];
  },
  (k) => {
    const b = rnd(2, 5),
      c = rnd(3, 6 * k),
      a = b * c + rnd(1, 20 * k);
    return [
      `בארנק של נועם ${a} ₪. הוא קנה ${b} מחברות, כל מחברת ב־${c} ₪. כמה כסף נשאר בארנק?`,
      a - b * c,
      `כמה עלו המחברות? ${m(`${b} × ${c} = ${b * c}`)}`,
      `כמה נשאר? ${m(`${a} − ${b * c} = ${a - b * c}`)}`,
    ];
  },
  (k) => {
    const a = rnd(10, 30 * k),
      b = rnd(2, a - 1),
      c = rnd(3, 15 * k);
    return [
      `באוטובוס היו ${a} נוסעים. בתחנה ירדו ${b} ועלו ${c}. כמה נוסעים יש עכשיו באוטובוס?`,
      a - b + c,
      `ירדו: ${m(`${a} − ${b} = ${a - b}`)}`,
      `ועלו: ${m(`${a - b} + ${c} = ${a - b + c}`)}`,
    ];
  },
  (k) => {
    const a = rnd(2, 4 + k),
      b = rnd(3, 9),
      c = rnd(2, 5);
    return [
      `בחווה ${a} לולים, ובכל לול ${b} תרנגולות. כל תרנגולת הטילה ${c} ביצים. כמה ביצים יש בסך הכול?`,
      a * b * c,
      `כמה תרנגולות? ${m(`${a} × ${b} = ${a * b}`)}`,
      `כמה ביצים? ${m(`${a * b} × ${c} = ${a * b * c}`)}`,
    ];
  },
];
const word2: QGen = (l) => {
  const [q, ans, first, then] = one(STORIES)(l);
  return { q, opts: numOpts(ans, 4, 0), ans, how: ['יש כאן שני שלבים. מה צריך לדעת קודם?', first, then] };
};

Object.assign(G_, { solidParts, angleDeg, tri, gem, prime, power, symm, chartRead, chance, vol, word2 });
Object.assign(GL, {
  solidParts: 'פאות, מקצועות וקודקודים',
  angleDeg: 'סוגי זוויות',
  tri: 'סוגי משולשים',
  gem: 'גימטרייה',
  prime: 'ראשוניים ופריקים',
  power: 'חזקות',
  symm: 'סימטרייה',
  chartRead: 'קריאת דיאגרמה',
  chance: 'סיכויים',
  vol: 'נפח תיבה',
  word2: 'בעיות בשני שלבים',
});

export const TOPICS: TopicsBy = {
  math: [
    {
      id: 'shapes',
      gr: [2, 4],
      t: 'צורות וגופים',
      ic: '🔷',
      d: 'משולש, ריבוע, גופים וזווית ישרה',
      g: ['shape', 'solid', 'angle', 'solidParts'],
      // the learn page gets the solids in 3D, to turn and count
      learn: addTo(
        shapesLearn,
        `<div class="tip">🧊 מסובבים כל גוף עם האצבע וסופרים: <b>פאות</b> (המשטחים), <b>מקצועות</b> (הקווים) ו<b>קודקודים</b> (הנקודות האדומות).</div>
  <div class="cards">${SOLIDS.map(([n, f, e, c, k]) => `<div class="wcard">${solidSlot(k)}<b>${n}</b><small>${f} פאות • ${e} מקצועות • ${c} קודקודים</small></div>`).join('')}</div>`,
      ),
    },
    {
      id: 'angles',
      t: 'זוויות ומשולשים',
      ic: '📐',
      d: 'חדה, ישרה, קהה',
      gr: [4, 5],
      g: ['angleDeg', 'tri'],
      learn: tip(
        'זווית ישרה היא כמו פינה של דף. זווית חדה קטנה ממנה, וזווית קהה גדולה ממנה. משולש שווה צלעות – כל הצלעות שוות; שווה שוקיים – שתיים שוות; שונה צלעות – כולן שונות.',
      ),
    },
    {
      id: 'gem',
      t: 'גימטרייה',
      ic: '🔣',
      d: 'אותיות שהן מספרים',
      gr: [4, 5],
      g: ['gem'],
      learn: tip(
        'לכל אות יש ערך: א עד ט הן 1 עד 9, י עד צ הן העשרות 10 עד 90, ק ר ש ת הן 100, 200, 300, 400. 15 כותבים טו ו־16 כותבים טז.',
        `<div class="cards">${LET.map((x, i) => `<div class="wcard"><b class="big">${x}</b><small>${VAL[i]}</small></div>`).join('')}</div>`,
      ),
    },
    {
      id: 'prime',
      t: 'ראשוניים וחזקות',
      ic: '🔑',
      d: 'מספרים שמתחלקים רק בעצמם',
      gr: [5, 5],
      g: ['prime', 'power'],
      learn: tip(
        'מספר ראשוני מתחלק רק ב־1 ובעצמו, כמו 2, 3, 5, 7, 11. מספר פריק מתחלק גם במספרים אחרים, כמו 4, 6, 9. חזקה היא כפל חוזר: <b class="eq">2³ = 2 × 2 × 2 = 8</b>.',
      ),
    },
    {
      id: 'data',
      t: 'נתונים וסיכויים',
      ic: '📊',
      d: 'קוראים דיאגרמה',
      gr: [5, 5],
      g: ['chartRead', 'chance'],
      learn: tip(
        'בדיאגרמת עמודות – העמודה הגבוהה ביותר היא הכי הרבה. סיכוי: אם בשקית יש יותר כדורים אדומים, יותר סביר לשלוף אדום.',
      ),
    },
    {
      id: 'vol',
      t: 'נפח וסימטרייה',
      ic: '📦',
      d: 'אורך × רוחב × גובה, קווי סימטרייה',
      gr: [5, 5],
      g: ['vol', 'symm'],
      learn: tip(
        'נפח של תיבה הוא כמה קוביות נכנסות בה: כופלים אורך × רוחב × גובה. תיבה של 2 על 3 על 4 – נפחה 24.',
        '<div class="tip">🦋 קו סימטרייה חוצה צורה לשני חלקים שמתאימים זה לזה בדיוק, כמו בפרפר. לריבוע יש 4 קווים, למלבן 2.</div>',
      ),
    },
    {
      id: 'word2',
      t: 'בעיות בשני שלבים',
      ic: '📝',
      d: 'סיפור, שני שלבים ותשובה אחת',
      gr: [5, 5],
      g: ['word2'],
      learn: tip(
        'בבעיה בשני שלבים שואלים: מה אני יודע? מה צריך למצוא קודם? למשל: 3 קופסאות של 4 עוגיות, ואכלנו 2. קודם <b class="eq">3 × 4 = 12</b>, ואחר כך <b class="eq">12 − 2 = 10</b>.',
      ),
    },
  ],
};
