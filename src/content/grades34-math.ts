/** Grades 3–4, more maths: division with a remainder and long division, two-digit multiplication,
 *  the missing number, converting units, and decimal fractions. */
import type { QGen, QOption, TopicsBy } from '../types.ts';
import { eq, grow, one, rnd, shuffle, tips, wordOpts } from '../util.ts';
import { G_ } from './games.ts';
import { GL } from '../progress.ts';
import { NUMW } from './early-years.ts';
import { opts4 } from './grades34.ts';
import { inOrder, m, n2 } from './solution-steps.ts';

/** Four different text options: the answer first, then wrong ones (repeats and the answer itself are skipped). */
const textOpts = (ans: string, wrong: string[]): QOption[] =>
  shuffle([...new Set([ans, ...wrong])].slice(0, 4)).map((v) => ({ v, l: v }));

/* ---------- division: with a remainder, and long division ---------- */
const divrem: QGen = (l) => {
  const b = rnd(2, l === 1 ? 5 : 9),
    q = l === 3 ? rnd(12, 60) : rnd(2, 9),
    r = rnd(1, b - 1),
    a = q * b + r,
    say = (x: number, y: number) => `${x} שארית ${y}`;
  const wrong = [
    say(q, r === b - 1 ? r - 1 : r + 1),
    say(q + 1, r),
    say(q - 1, r),
    say(q, b),
    say(q + 1, r - 1),
  ].filter((w) => !/-|שארית 0$/.test(w));
  return {
    q: 'כמה זה? (חילוק עם שארית)',
    html: eq(`${a} : ${b} = ?`),
    opts: wordOpts(say(q, r), wrong),
    ans: say(q, r),
  };
};
const ldiv: QGen = (l) => {
  const b = rnd(2, l === 1 ? 5 : 9),
    ans = l === 1 ? rnd(11, 40) : l === 2 ? rnd(21, 99) : rnd(101, 250),
    a = ans * b;
  return {
    q: 'חילוק ארוך – כמה זה?',
    html: eq(`${a} : ${b} = ?`),
    opts: opts4(ans, [ans + 1, ans - 1, ans + 10, ans - 10]),
    ans,
  };
};

/* ---------- multiplying two-digit numbers ---------- */
const mul2: QGen = (l, level) => {
  const [a, b] =
      l === 1
        ? [rnd(12, 49), rnd(2, 9)]
        : l === 2
          ? [rnd(4 * level - 5, 8 * level - 6), rnd(11, 19)]
          : [rnd(21, 99), rnd(11, 39)],
    ans = a * b;
  return {
    q: 'כפל במאונך – כמה זה?',
    html: eq(`${a} × ${b} = ?`),
    opts: opts4(ans, [ans + 10, ans - 10, ans + a, ans - b]),
    ans,
  };
};

/* ---------- the missing number ---------- */
const missNum: QGen = (l) => {
  const big = l === 1 ? 50 : l === 2 ? 100 : 1000,
    kind = rnd(0, 3);
  let t: string, ans: number;
  if (kind === 0) {
    ans = rnd(2, big - 10);
    const b = rnd(5, big - ans);
    t = `? + ${b} = ${ans + b}`;
  } else if (kind === 1) {
    const a = rnd(10, big);
    ans = rnd(1, a - 1);
    t = `${a} − ? = ${a - ans}`;
  } else if (kind === 2) {
    const b = rnd(2, 9);
    ans = rnd(2, l === 3 ? 25 : 10);
    t = `? × ${b} = ${ans * b}`;
  } else {
    const b = rnd(2, 9),
      res = rnd(2, l === 3 ? 25 : 10);
    ans = res * b;
    t = `? : ${b} = ${res}`;
  }
  return { q: 'איזה מספר חסר?', html: eq(t), opts: opts4(ans, [ans + 1, ans - 1, ans + 10, ans * 2]), ans };
};

/* ---------- converting units ---------- */
const UNITS: [big: string, small: string, k: number][] = [
  ['מטר', 'ס״מ', 100],
  ['ק״מ', 'מטר', 1000],
  ['ק״ג', 'גרם', 1000],
  ['ליטר', 'מ״ל', 1000],
  ['שעות', 'דקות', 60],
  ['דקות', 'שניות', 60],
  ['ס״מ', 'מ״מ', 10],
  ['שקלים', 'אגורות', 100],
];
/** The unit, when there is one of it. */
const ONE: Record<string, string> = { שעות: 'שעה', דקות: 'דקה', שקלים: 'שקל' };
/** Numbers with their units are read from right to left, as words are. */
const units = (t: string) => eq(`<bdi dir="rtl">${t}</bdi>`);
const conv: QGen = (l, level) => {
  const [B, s, k] = one(l === 1 ? UNITS.filter((u) => u[2] === 100 || u[2] === 60) : UNITS),
    n = rnd(grow(level, 2, 5), grow(level, 6, 20)),
    unit = `זוכרים: ב־1 ${ONE[B] ?? B} יש ${m(k)} ${s}`;
  if (l === 3 && Math.random() < 0.5) {
    const extra = rnd(1, k - 1),
      ans = n * k + extra;
    return {
      q: `כמה ${s} יש ב־${n} ${B} ו־${extra} ${s}?`,
      html: units(`${n} ${B} + ${extra} ${s}`),
      opts: opts4(ans, [n * 10 + extra, n + extra, ans + k, ans - k]),
      ans,
      how: [unit, m(`${n} × ${k} = ${n2(n * k)}`), m(`${n2(n * k)} + ${extra} = ${n2(ans)}`)],
    };
  }
  if (Math.random() < 0.5)
    return {
      q: `כמה ${s} יש ב־${n} ${B}?`,
      html: units(`${n} ${B} = ? ${s}`),
      opts: opts4(n * k, [n * 10, n * 100, n * 1000, n * 60]),
      ans: n * k,
      how: [unit, m(`${n} × ${k} = ${n2(n * k)}`)],
    };
  return {
    q: `כמה ${B} הם ${n * k} ${s}?`,
    html: units(`${n * k} ${s} = ? ${B}`),
    opts: opts4(n, [n * 10, n + 1, n - 1, n * 2]),
    ans: n,
    how: [unit, m(`${n2(n * k)} : ${k} = ${n}`)],
  };
};

/* ---------- decimal fractions ---------- */
const fix = (n: number, d = 1) => n.toFixed(d);
const DEC_NAMES: [string, string][] = [
  ['0.5', 'חצי'],
  ['0.25', 'רבע'],
  ['0.75', 'שלושה רבעים'],
  ['0.1', 'עשירית'],
  ['0.2', 'חמישית'],
  ['0.01', 'מאית'],
  ...[3, 4, 6, 7, 8, 9].map((n): [string, string] => [`0.${n}`, `${NUMW[n]} עשיריות`]),
  ...[3, 4, 6, 7, 8, 9, 11, 12, 13, 15, 17, 19].map((n): [string, string] => [
    `0.${String(n).padStart(2, '0')}`,
    `${NUMW[n]} מאיות`,
  ]),
];
const decHow = (d: string, name: string) => {
  const [, digits = ''] = d.split('.');
  return [
    'הספרה הראשונה אחרי הנקודה – עשיריות. השנייה – מאיות.',
    `${m(d)} זה ${Number(digits)} ${digits.length === 1 ? 'עשיריות' : 'מאיות'}, כלומר ${name}`,
  ];
};
const decRead: QGen = (_, l) => {
  const [d, name] = one(DEC_NAMES.slice(0, grow(l, 10, DEC_NAMES.length)));
  if (Math.random() < 0.5)
    return {
      q: 'איזה שבר זה?',
      html: eq(d),
      opts: textOpts(name, shuffle(DEC_NAMES.map((x) => x[1]))),
      ans: name,
      how: decHow(d, name),
    };
  return {
    q: `איך כותבים "${name}" כשבר עשרוני?`,
    html: eq('?'),
    opts: textOpts(d, shuffle(DEC_NAMES.map((x) => x[0]))),
    ans: d,
    how: decHow(d, name),
  };
};
const decCmp: QGen = (l, level) => {
  // tenths, hundredths, and a mix that tricks the eye (0.3 is more than 0.25)
  const d = l === 1 ? 1 : 2,
    set = new Set<number>();
  while (set.size < 4) set.add(rnd(1, d === 1 ? 9 : 99) / 10 ** d + rnd(0, l === 1 ? level : l - 1));
  const all = [...set].map((x) => Math.round(x * 100) / 100),
    max = Math.max(...all),
    show = (x: number) => String(x);
  return {
    q: 'איזה מספר הכי גדול?',
    html: eq('⬆️'),
    opts: shuffle(all).map((x) => ({ v: show(x), l: show(x) })),
    ans: show(max),
    how: [
      'משווים קודם את המספר השלם, אחר כך את העשיריות, ורק אז את המאיות.',
      ...(l === 3 ? [`אפשר להוסיף אפס בסוף בלי לשנות: ${m('0.3 = 0.30')}`] : []),
      inOrder(all),
    ],
  };
};
const decAdd: QGen = (l) => {
  // in tenths (or agorot) as whole numbers, so the sum is exact
  const k = l === 3 ? 100 : 10,
    a = rnd(l === 1 ? 1 : 5, l === 1 ? 4 : 9) * k + rnd(1, l === 1 ? 4 : k - 1),
    b = rnd(1, 4) * k + rnd(1, l === 1 ? 4 : k - 1),
    minus = l > 1 && Math.random() < 0.4,
    ans = minus ? a - b : a + b,
    d = l === 3 ? 2 : 1,
    s = (x: number) => fix(x / k, d);
  return {
    q: l === 3 ? 'כמה שקלים? (שקלים ואגורות)' : 'כמה זה?',
    html: eq(`${s(a)} ${minus ? '−' : '+'} ${s(b)} = ?`),
    opts: textOpts(s(ans), [ans + 1, ans - 1, ans + k, ans - k, ans + 10].filter((x) => x > 0).map(s)),
    ans: s(ans),
  };
};

Object.assign(G_, { divrem, ldiv, mul2, missNum, conv, decRead, decCmp, decAdd });
Object.assign(GL, {
  divrem: 'חילוק עם שארית',
  ldiv: 'חילוק ארוך',
  mul2: 'כפל דו־ספרתי',
  missNum: 'המספר החסר',
  conv: 'המרת מידות',
  decRead: 'קריאת שברים עשרוניים',
  decCmp: 'השוואת שברים עשרוניים',
  decAdd: 'חיבור וחיסור עשרוניים',
});

export const TOPICS: TopicsBy = {
  math: [
    {
      id: 'divr',
      t: 'חילוק עם שארית',
      ic: '🍪',
      d: 'חילוק ארוך ומה שנשאר',
      gr: [4, 5],
      g: ['divrem', 'ldiv'],
      learn: tips(
        '🍪 17 עוגיות לחלק ל־5 ילדים: כל ילד מקבל 3 (כי <b class="eq">3 × 5 = 15</b>), ונשארות 2. כותבים: <b class="eq">17 : 5 = 3</b> שארית 2. השארית תמיד קטנה מהמספר שמחלקים בו.',
        '✍️ חילוק ארוך: <b class="eq">84 : 4</b> – קודם העשרות: <b class="eq">8 : 4 = 2</b>, אחר כך היחידות: <b class="eq">4 : 4 = 1</b>. התשובה <b>21</b>. בודקים בכפל: <b class="eq">21 × 4 = 84</b> ✔',
      ),
    },
    {
      id: 'mul2',
      t: 'כפל במאונך',
      ic: '✖️',
      d: 'כופלים מספרים דו־ספרתיים',
      gr: [5, 5],
      g: ['mul2'],
      learn: tips(
        '✖️ כמה זה <b class="eq">23 × 14</b>? מפרקים את 14 לעשרות ויחידות, כופלים כל חלק, ומחברים:<br><b class="eq">23 × 10 = 230</b><br><b class="eq">23 × 4 = 92</b><br><b class="eq">230 + 92 = 322</b>',
      ),
    },
    {
      id: 'unknown',
      t: 'המספר החסר',
      ic: '❓',
      d: '? + 8 = 15',
      gr: [4, 5],
      g: ['missNum'],
      learn: tips(
        '❓ <b class="eq">? + 8 = 15</b> – חושבים הפוך: <b class="eq">15 − 8 = 7</b>. <b class="eq">? × 6 = 42</b> – מחלקים: <b class="eq">42 : 6 = 7</b>. כפל וחילוק הם "פעולות הפוכות", וגם חיבור וחיסור.',
      ),
    },
    {
      id: 'units',
      t: 'המרת מידות',
      ic: '📏',
      d: 'מטר, קילוגרם, שעה',
      gr: [4, 5],
      g: ['conv'],
      learn: tips(
        '📏 1 מטר = 100 ס״מ • 1 ס״מ = 10 מ״מ • 1 ק״מ = 1,000 מטר',
        '⚖️ 1 ק״ג = 1,000 גרם • 🥛 1 ליטר = 1,000 מ״ל • 🪙 1 שקל = 100 אגורות',
        '⏰ 1 שעה = 60 דקות • 1 דקה = 60 שניות',
      ),
    },
    {
      id: 'dec',
      t: 'שברים עשרוניים',
      ic: '🔟',
      d: '0.5 זה חצי',
      gr: [5, 5],
      g: ['decRead', 'decCmp', 'decAdd'],
      learn: tips(
        '🔟 הנקודה מפרידה בין השלמים לחלקים: <b>2.5</b> = שניים וחצי. ספרה אחת אחרי הנקודה = עשיריות, שתיים = מאיות.',
        '🪙 בכסף: <b>3.50 ₪</b> = 3 שקלים ו־50 אגורות.',
        '⚖️ מי גדול יותר, 0.3 או 0.25? משווים עשיריות קודם: 3 עשיריות גדול מ־2 עשיריות, לכן <b>0.3</b> גדול יותר.',
      ),
    },
  ],
};
