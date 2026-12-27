/** Math topics from the newer schoolbooks: places and directions, balanced sums, buildings of cubes, and numbers below zero. */
import grain from '../images/textures/pine-horizontal.webp';
import type { QGen, QOption, TopicsBy } from '../types.ts';
import { grow, numOpts, one, pick, rnd, shuffle, tips } from '../util.ts';
import { G_ } from './games.ts';
import { GL } from '../progress.ts';
import { chain, m, solve } from './solution-steps.ts';

/* ---------- places and directions ---------- */
const PICS = [...'🐶🐱🐭🐰🦊🐻🐼🐸🐵🦁🐷🐮🍎🍌🍇🍓⚽🎈🚗🚌🌳🌸🌙🔑'];
type Step = [say: string, dx: number, dy: number];
const ACROSS: Step[] = [
    ['יָמִינָה', 1, 0],
    ['שְׂמֹאלָה', -1, 0],
  ],
  UPDOWN: Step[] = [
    ['לְמַעְלָה', 0, -1],
    ['לְמַטָּה', 0, 1],
  ];
const steps = (n: number, [dir]: Step) => `${n === 1 ? 'צַעַד אֶחָד' : 'שְׁנֵי צְעָדִים'} ${dir}`;
/** A square board with a star in the middle: walk from it and say what is there. */
const where: QGen = (l) => {
  const half = l === 3 ? 2 : 1,
    size = 2 * half + 1,
    mid = half * size + half,
    cells: string[] = pick(PICS, size * size - 1);
  cells.splice(mid, 0, '⭐');
  const walk = (l === 1 ? [one([...ACROSS, ...UPDOWN])] : shuffle([one(ACROSS), one(UPDOWN)])).map(
    (s) => [rnd(1, half), s] as const,
  );
  const to = walk.reduce((at, [n, [, dx, dy]]) => at + n * (dx + dy * size), mid),
    ans = cells[to]!,
    // the cell on the other side is the one a child gets when right and left are mixed up
    mirror = cells[2 * mid - to]!,
    rest = pick(
      cells.filter((c) => c !== ans && c !== mirror && c !== '⭐'),
      2,
    ),
    way = walk.map(([n, s]) => steps(n, s));
  return {
    q: `מַתְחִילִים בַּכּוֹכָב וְהוֹלְכִים ${way.join(' וְאָז ')}. לְאָן מַגִּיעִים?`,
    html: `<div class="wgrid" style="--n:${size}">${cells.map((c) => `<span>${c}</span>`).join('')}</div>`,
    opts: shuffle([ans, mirror, ...rest]).map((v) => ({ v, l: v, emo: 1 })),
    ans,
    how: ['שָׂמִים אֶצְבַּע עַל הַכּוֹכָב, וּמְזִיזִים אוֹתָהּ.', ...way, `הִגַּעְנוּ אֶל ${ans}`],
  };
};

/* ---------- the same on both sides ---------- */
/** Real wood for the drawings here: a photographed grain over a colour, darker away from the lamp. */
const WOOD = `<defs><pattern id="mgrain" width="120" height="120" patternUnits="userSpaceOnUse"><image href="${grain}" width="120" height="120"/></pattern>
<linearGradient id="mlit" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".45"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1203" stop-opacity=".5"/></linearGradient></defs>`;
const wooden = (shape: string, color: string) =>
  [`fill="${color}"`, 'fill="url(#mgrain)"', 'fill="url(#mlit)"']
    .map((fill) => shape.replace(' ', ` ${fill} `))
    .join('');
/** One side of the scales: a board on the beam with its sum burnt in. */
const pan = (x: number, sum: string) =>
  wooden(`<rect x="${x}" y="8" width="108" height="42" rx="8"/>`, '#e2ad68') +
  `<text x="${x + 54}" y="38">${sum}</text>`;
const scale = (
  left: string,
  right: string,
) => `<svg class="mpic wide wood" viewBox="0 0 260 122" aria-hidden="true">${WOOD}
<g>${wooden('<path d="M130 54l30 60q-30 7-60 0z"/>', '#b87a3d')}</g><g>${wooden('<rect x="18" y="50" width="224" height="11" rx="5"/>', '#9a5f2b')}</g>
<g fill="#3a1d07" font-size="25" font-weight="800" text-anchor="middle" direction="ltr">${pan(6, left)}${pan(146, right)}</g>
<circle cx="130" cy="56" r="8" fill="#8a6414"/><circle cx="129" cy="55" r="7" fill="#e3b341"/><circle cx="127" cy="52.5" r="2.2" fill="#fff6d0"/></svg>`;
const balance: QGen = (l) => {
  const top = [10, 20, 60][l - 1]!,
    sum = rnd(5, top),
    a = rnd(1, sum - 1),
    b = sum - a;
  let c: number;
  do c = rnd(1, sum - 1);
  while (c === a);
  const ans = sum - c;
  return {
    q: 'אֵיזֶה מִסְפָּר חָסֵר, כְּדֵי שֶׁיִּהְיֶה שָׁוֶה בִּשְׁנֵי הַצְּדָדִים?',
    html: scale(`${a} + ${b}`, `${c} + ?`),
    opts: numOpts(ans, 4, 0),
    ans,
    how: [
      `קֹדֶם הַצַּד שֶׁיּוֹדְעִים: ${m(`${a} + ${b} = ${sum}`)}`,
      `גַּם בַּצַּד הַשֵּׁנִי צָרִיךְ לָצֵאת ${m(sum)}. יֵשׁ שָׁם ${m(c)}, וְחָסֵר:`,
      ...solve(sum, '−', c).slice(-1),
    ],
  };
};

/* ---------- buildings of cubes ---------- */
/** Towers in rows, drawn from the back to the front; no tower hides the top of another. */
function building(h: number[][]) {
  const [w, d, up] = [22, 11, 24],
    out: string[] = [];
  h.forEach((row, y) =>
    row.forEach((n, x) => {
      for (let z = 0; z < n; z++) {
        const X = (x - y) * w,
          Y = (x + y) * d - z * up;
        const side = (path: string, color: string, shade: number) =>
          `<path fill="${color}" d="${path}"/><path fill="url(#mgrain)" d="${path}"/><path fill="#1f0d02" opacity="${shade}" d="${path}"/>`;
        out.push(
          side(`M${X} ${Y - d}l${w} ${d}l${-w} ${d}l${-w} ${-d}z`, '#fbdca0', 0),
          side(`M${X - w} ${Y}l${w} ${d}v${up}l${-w} ${-d}z`, '#dda055', 0.12),
          side(`M${X + w} ${Y}l${-w} ${d}v${up}l${w} ${-d}z`, '#b87636', 0.38),
          // the near edges are worn and catch the light
          `<path d="M${X - w} ${Y}l${w} ${d}l${w} ${-d}M${X} ${Y + d}v${up}" fill="none" stroke="#fff0cc" stroke-opacity=".6"/>`,
        );
      }
    }),
  );
  const rows = h.length,
    cols = h[0]!.length,
    high = Math.max(...h.flat());
  const left = -rows * w - 4,
    top = -(high - 1) * up - d - 4;
  return `<svg class="mpic wide wood" viewBox="${left} ${top} ${(rows + cols) * w + 8} ${(rows + cols) * d + high * up + 8}" role="img" aria-label="מבנה מקוביות" stroke="#5a3413" stroke-width=".8" stroke-linejoin="round">${WOOD}${out.join('')}</svg>`;
}
/** How big a building is at each level. */
const PLANS: [rows: number, cols: number, high: number][] = [
  [1, 2, 5],
  [1, 3, 3],
  [1, 3, 4],
  [2, 2, 3],
  [2, 2, 4],
  [2, 3, 3],
  [2, 3, 4],
  [3, 3, 3],
  [3, 3, 4],
  [3, 4, 4],
];
const cubes: QGen = (_, l) => {
  const [rows, cols, high] = PLANS[l - 1]!,
    h: number[][] = [];
  // towers only get lower towards the viewer, so every one of them can be seen
  for (let y = 0; y < rows; y++) {
    h.push([]);
    for (let x = 0; x < cols; x++) h[y]!.push(rnd(1, Math.min(h[y]![x - 1] ?? high, h[y - 1]?.[x] ?? high)));
  }
  const towers = h.flat(),
    ans = towers.reduce((s, n) => s + n, 0);
  return {
    q: 'כַּמָּה קֻבִּיּוֹת יֵשׁ בַּמִּבְנֶה? (גַּם אֵלֶּה שֶׁמִּתַּחַת)',
    html: building(h),
    opts: numOpts(ans, 4, 1),
    ans,
    how: ['סוֹפְרִים כַּמָּה קֻבִּיּוֹת יֵשׁ בְּכָל מִגְדָּל, מִלְּמַעְלָה עַד לָרִצְפָּה, וּמְחַבְּרִים.', ...chain(towers)],
  };
};

/* ---------- below zero ---------- */
const signed = (n: number) => (n < 0 ? `−${-n}` : String(n));
const signedOpts = (ns: number[]): QOption[] => shuffle(ns).map((v) => ({ v, h: `<b class="eq">${signed(v)}</b>` }));
/** A number line from −10 to 10 with a pointer on one number (without its name when that is the question). */
const zeroLine = (at: number, hide = false) => {
  const x = (n: number) => 150 + n * 13.5;
  const marks = Array.from({ length: 21 }, (_, i) => i - 10).map(
    (n) =>
      `<path d="M${x(n)} ${n % 5 ? 38 : 34}V46"/>${n % 5 || (hide && n === at) ? '' : `<text x="${x(n)}" y="62">${signed(n)}</text>`}`,
  );
  return `<svg class="nline" viewBox="0 0 300 66" direction="ltr" aria-hidden="true"><path d="M6 42h288"/>${marks.join('')}<path d="M${x(at)} 30l-7-14h14z" fill="#ffb43a"/></svg>`;
};
/** The answer and three different numbers around it. */
const near = (ans: number) => [
  ans,
  ...pick(
    [-ans, ans + 1, ans - 1, ans + 2, ans - 2].filter((v, i, all) => v !== ans && all.indexOf(v) === i),
    3,
  ),
];
const neg: QGen = (l, level) => {
  if (l === 1 && Math.random() < 0.6) {
    // from a number so many steps along the line, over the zero too
    const by = rnd(1, level + 2),
      left = Math.random() < 0.5,
      from = left ? rnd(by - 10, 4) : rnd(-9, 5 - by),
      ans = left ? from - by : from + by;
    return {
      q: `עומדים על המספר ${m(signed(from))}. הולכים ${by === 1 ? 'צעד אחד' : `${by} צעדים`} ${left ? 'שמאלה' : 'ימינה'}. לאן מגיעים?`,
      html: `<div class="slate">${zeroLine(from)}</div>`,
      opts: signedOpts(near(ans)),
      ans,
      how: ['ימינה המספרים גדלים, ושמאלה הם קטנים.', `${zeroLine(ans)} ${m(signed(ans))}`],
    };
  }
  if (l === 1) {
    const ans = rnd(-9, -1);
    return {
      q: 'על איזה מספר מצביע החץ?',
      html: `<div class="slate">${zeroLine(ans, true)}</div>`,
      opts: signedOpts(near(ans)),
      ans,
      how: [`יוצאים מהאפס שמאלה וסופרים צעדים: ${m(-ans)}`, `משמאל לאפס המספרים שליליים: ${m(signed(ans))}`],
    };
  }
  if (l === 2) {
    const cold = Math.random() < 0.5,
      // two below zero and two above
      ns = [-1, -1, 1, 1].reduce<number[]>(
        (all, side) => [
          ...all,
          one(Array.from({ length: grow(level, 1, 30) }, (_, n) => (n + 1) * side).filter((n) => !all.includes(n))),
        ],
        [],
      ),
      ans = cold ? Math.min(...ns) : Math.max(...ns);
    return {
      q: `איזו טמפרטורה היא הכי ${cold ? 'קרה' : 'חמה'}?`,
      html: '<div class="big">🌡️</div>',
      opts: signedOpts(ns),
      ans,
      how: [
        'על ישר המספרים: כמה ששמאלה יותר – קטן יותר וקר יותר.',
        m(
          ns
            .toSorted((a, b) => a - b)
            .map(signed)
            .join(' &lt; '),
        ),
      ],
    };
  }
  const from = rnd(-5, 6),
    up = from < 0 && Math.random() < 0.5,
    by = up ? rnd(2, 9) : rnd(Math.max(2, from + 1), from + 4 < 3 ? 5 : from + 4),
    ans = up ? from + by : from - by;
  return {
    q: `בבוקר היו ${m(signed(from))} מעלות. אחר כך ${up ? 'התחמם' : 'התקרר'} ב־${by} מעלות. כמה מעלות עכשיו?`,
    html: '<div class="big">🌡️</div>',
    opts: signedOpts(near(ans)),
    ans,
    how: [
      `מתחילים מ־${m(signed(from))} והולכים ${m(by)} צעדים ${up ? 'ימינה' : 'שמאלה'}`,
      `${zeroLine(ans)} ${m(signed(ans))}`,
    ],
  };
};

Object.assign(G_, { where, balance, cubes, neg });
Object.assign(GL, { where: 'מיקום וכיוונים', balance: 'שוויון', cubes: 'מבנים מקוביות', neg: 'מספרים שליליים' });

export const TOPICS: TopicsBy = {
  math: [
    {
      id: 'where',
      t: 'מיקום וכיוונים',
      ic: '🧭',
      d: 'ימינה, שמאלה, למעלה ולמטה',
      gr: [1, 3],
      g: ['where'],
      learn: tips(
        '✋ הַיָּד שֶׁכּוֹתְבִים בָּהּ הִיא הַיָּד הַחֲזָקָה. לָרֹב זוֹ יָד יָמִין. שׁוֹאֲלִים מְבֻגָּר וְזוֹכְרִים!',
        '➡️ <b>יָמִינָה</b> – לְצַד יָמִין. ⬅️ <b>שְׂמֹאלָה</b> – לְצַד שְׂמֹאל. ⬆️ <b>לְמַעְלָה</b>. ⬇️ <b>לְמַטָּה</b>.',
        '⭐ כְּשֶׁיֵּשׁ שְׁנֵי כִּוּוּנִים, הוֹלְכִים קֹדֶם בָּרִאשׁוֹן, וּמִשָּׁם מַמְשִׁיכִים בַּשֵּׁנִי.',
      ),
    },
    {
      id: 'cubes',
      t: 'מבנים מקוביות',
      ic: '🧊',
      d: 'כמה קוביות יש במבנה?',
      gr: [3, 5],
      g: ['cubes'],
      learn: tips(
        building([[3, 2]]),
        '👀 קֻבִּיָּה לֹא יְכוֹלָה לַעֲמֹד בָּאֲוִיר. מִתַּחַת לְכָל קֻבִּיָּה גְּבוֹהָה יֵשׁ עוֹד קֻבִּיּוֹת.',
        'סוֹפְרִים כָּל מִגְדָּל, וּמְחַבְּרִים: <b class="eq">3 + 2 = 5</b>.',
      ),
    },
    {
      id: 'neg',
      t: 'מספרים שליליים',
      ic: '🌡️',
      d: 'מתחת לאפס',
      gr: [5, 5],
      g: ['neg'],
      learn: tips(
        '🌡️ כשקר מאוד, הטמפרטורה יורדת <b>מתחת לאפס</b>. כותבים סימן מינוס לפני המספר: <b class="eq">−3</b>, "מינוס שלוש".',
        `<div class="slate">${zeroLine(-3)}</div>`,
        `⬅️ ככל שהולכים שמאלה המספר קטן יותר: ${m('−8 &lt; −3 &lt; 0 &lt; 4')}.`,
      ),
    },
  ],
};
