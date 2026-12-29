/** Pre-K and kindergarten: counting, more and less, small sums in pictures, shapes and colours, first sounds. Every question is read aloud. */
import type { QGen, QOption, TopicsBy } from '../types.ts';
import { forLevel, grow, numOpts, one, pick, rnd, shuffle } from '../util.ts';
import { LNAME, WORDS } from './word-banks.ts';
import { G_ } from './games.ts';
import { spk } from './learn-pages.ts';
import { GL } from '../progress.ts';
import { inOrder, oneByOne } from './solution-steps.ts';

const PICS = ['🍎', '⭐', '🐞', '🍓', '🎈', '🐟', '🌸', '🍪', '🐥', '🚗'];
/** Number words as children count (feminine): 0–20. */
export const NUMW = [
  'אפס',
  'אחת',
  'שתיים',
  'שלוש',
  'ארבע',
  'חמש',
  'שש',
  'שבע',
  'שמונה',
  'תשע',
  'עשר',
  'אחת עשרה',
  'שתים עשרה',
  'שלוש עשרה',
  'ארבע עשרה',
  'חמש עשרה',
  'שש עשרה',
  'שבע עשרה',
  'שמונה עשרה',
  'תשע עשרה',
  'עשרים',
];
const row = (e: string, n: number) => `<div class="emojis kpics">${e.repeat(n)}</div>`;
/** Groups that are put together, each on a mat of its own, so it is seen where one ends and the other begins. */
const together = (e: string, ...groups: number[]) =>
  `<div class="emojis kpics kjoin">${groups.map((n) => `<span class="kset">${e.repeat(n)}</span>`).join('<b class="kop">+</b>')}</div>`;
/** Ask aloud as well as on screen. */
const said = (q: string) => ({ q, say: q });

/** Counting on the finger. */
const countHow = (n: number) => ['מצביעים על כל ציור וסופרים. כל ציור – פעם אחת!', oneByOne(n)];
const kcount: QGen = (_, l) => {
  const n = rnd(grow(l, 1, 6), grow(l, 5, 14)),
    e = one(PICS);
  return { ...said('כמה יש כאן?'), html: row(e, n), opts: numOpts(n, 4, 1), ans: n, how: countHow(n) };
};
const kdigit: QGen = (_, l) => {
  const from = grow(l, 1, 9),
    ns = pick(
      Array.from({ length: grow(l, 5, 12) }, (__, i) => from + i),
      4,
    ),
    n = ns[0]!;
  return {
    ...said(`איפה המספר ${NUMW[n]}?`),
    html: '',
    opts: shuffle(ns).map((v) => ({ v, l: v, why: `זה ${NUMW[v]}` })),
    ans: n,
  };
};
const kmore: QGen = (_, l) => {
  // from level to level more things, so the difference is harder to see
  const ns = pick(
      Array.from({ length: 5 }, (__, i) => l + i),
      4,
    ),
    e = one(PICS),
    most = Math.random() < 0.5;
  return {
    ...said(most ? 'איפה יש הכי הרבה?' : 'איפה יש הכי מעט?'),
    html: '',
    opts: ns.map((v) => ({ v, h: `<span class="kgrp" role="img" aria-label="${v}">${e.repeat(v)}</span>` })),
    ans: most ? Math.max(...ns) : Math.min(...ns),
    how: ['סופרים כמה יש בכל תמונה, ומשווים.', inOrder(ns)],
  };
};
const kadd: QGen = (_, l) => {
  const e = one(PICS);
  // first only putting together, then more and more taking away
  if (Math.random() > (l - 3) / 7) {
    const top = grow(l, 5, 12),
      a = rnd(grow(l, 1, 4), top - 1),
      b = rnd(1, top - a);
    return {
      ...said('כמה יש ביחד?'),
      html: together(e, a, b),
      opts: numOpts(a + b, 4, 1),
      ans: a + b,
      how: ['סופרים את כולם ביחד, אחד אחרי השני.', oneByOne(a + b)],
    };
  }
  const a = rnd(grow(l, 2, 7), grow(l, 3, 14)),
    b = rnd(1, a - 1);
  return {
    ...said(`היו ${a}. ${b === 1 ? 'אחד הלך' : `${b} הלכו`}. כמה נשארו?`),
    html: `<div class="emojis kpics">${e.repeat(a - b)}<span class="kgone">${e.repeat(b)}</span></div>`,
    opts: numOpts(a - b, 4, 0),
    ans: a - b,
    how: ['סופרים רק את אלה שנשארו.', oneByOne(a - b)],
  };
};

/* ---------- shapes and colours ---------- */
export const SHAPES: [name: string, draw: string][] = [
  ['עיגול', '<circle cx="30" cy="30" r="24"/>'],
  ['ריבוע', '<rect x="7" y="7" width="46" height="46"/>'],
  ['משולש', '<path d="M30 5 L56 53 H4Z"/>'],
  ['מלבן', '<rect x="2" y="15" width="56" height="30"/>'],
  ['כוכב', '<path d="M30 3 L37 22 L57 22 L41 35 L47 55 L30 43 L13 55 L19 35 L3 22 L23 22Z"/>'],
  ['לב', '<path d="M30 54 C8 38 2 26 8 15 C14 5 27 7 30 17 C33 7 46 5 52 15 C58 26 52 38 30 54Z"/>'],
];
const COLS: [name: string, fill: string][] = [
  ['אדום', '#c62828'],
  ['כחול', '#1e5bb8'],
  ['צהוב', '#f2c200'],
  ['ירוק', '#2e7d32'],
  ['כתום', '#ef7d10'],
  ['סגול', '#7b3fa6'],
];
export const shapeOpt = (s: number, c: number): QOption => ({
  v: `${s}-${c}`,
  why: `זה ${SHAPES[s]![0]} ${COLS[c]![0]}`,
  h: `<svg class="kshape" viewBox="0 0 60 60" role="img" aria-label="${SHAPES[s]![0]} ${COLS[c]![0]}"><g fill="${COLS[c]![1]}" stroke-linejoin="round">${SHAPES[s]![1]}</g></svg>`,
});
const kshape: QGen = (l) => {
  const ss = pick([0, 1, 2, 3, 4, 5], 4),
    cs = pick([0, 1, 2, 3, 4, 5], 4),
    [s, c] = [ss[0]!, cs[0]!];
  if (l === 1)
    return {
      ...said(`איפה ה${SHAPES[s]![0]}?`),
      html: '',
      opts: shuffle(ss.map((x, i) => shapeOpt(x, cs[i]!))),
      ans: `${s}-${c}`,
    };
  // the same shape in another colour and the same colour on another shape: look at both
  const opts = [shapeOpt(s, c), shapeOpt(s, cs[1]!), shapeOpt(ss[1]!, c), shapeOpt(ss[2]!, cs[2]!)];
  return { ...said(`איפה ה${SHAPES[s]![0]} ה${COLS[c]![0]}?`), html: '', opts: shuffle(opts), ans: `${s}-${c}` };
};

/* ---------- first sounds ---------- */
/** Letters that sound alike are never offered together. */
const ALIKE = ['אע', 'כק', 'טת', 'סש', 'בו', 'חכ'];
const clash = (a: string, b: string) => a === b || ALIKE.some((g) => g.includes(a) && g.includes(b));
const ksound: QGen = (_, l) => {
  const w = one(forLevel(WORDS, l)),
    opts = [w];
  for (const x of shuffle(WORDS)) if (opts.length < 4 && opts.every((o) => !clash(o[2], x[2]))) opts.push(x);
  return {
    ...said(`איזו תמונה מתחילה באות ${LNAME[w[2]]}?`),
    html: `<div class="big">${w[2]}</div>`,
    opts: shuffle(opts).map((x) => ({ v: x[0], l: x[0], emo: 1, why: `זה ${x[1]}, מתחיל באות ${LNAME[x[2]]}` })),
    ans: w[0],
  };
};

Object.assign(G_, { kcount, kdigit, kmore, kadd, kshape, ksound });
Object.assign(GL, {
  kcount: 'ספירה',
  kdigit: 'הכרת המספרים',
  kmore: 'יותר ופחות',
  kadd: 'חיבור וחיסור בתמונות',
  kshape: 'צורות וצבעים',
  ksound: 'צליל פותח',
});

/* ---------- learn pages: a picture and a sentence read aloud ---------- */
export const tip =
  (t: string, html = '') =>
  (el: HTMLElement) => {
    el.innerHTML = `<div class="tip big2">${t} ${spk(t)}</div>${html}`;
  };
const KG: [number, number] = [0, 1];

export const TOPICS: TopicsBy = {
  math: [
    {
      id: 'kcount',
      t: 'סופרים',
      ic: '🖐️',
      d: 'כמה יש? איזה מספר?',
      gr: KG,
      g: ['kcount', 'kdigit'],
      learn: tip(
        'סופרים כל דבר פעם אחת, ומצביעים עליו עם האצבע.',
        `<div class="cards">${[1, 2, 3, 4, 5].map((n) => `<div class="wcard"><span class="kpics">${'🍎'.repeat(n)}</span><b class="eq">${n}</b>${spk(NUMW[n]!)}</div>`).join('')}</div>`,
      ),
    },
    {
      id: 'kmore',
      t: 'יותר ופחות',
      ic: '⚖️',
      d: 'איפה יש הכי הרבה?',
      gr: KG,
      g: ['kmore'],
      learn: tip(
        'סופרים כל קבוצה. במקום שיש בו מספר גדול יותר – יש יותר.',
        `<div class="cards"><div class="wcard"><span class="kpics">🍓🍓</span><b>מעט</b></div><div class="wcard"><span class="kpics">🍓🍓🍓🍓🍓</span><b>הרבה</b></div></div>`,
      ),
    },
    {
      id: 'kadd',
      t: 'מוסיפים ומורידים',
      ic: '🧺',
      d: 'חיבור וחיסור בתמונות',
      gr: [0, 2],
      g: ['kadd'],
      learn: tip(
        'מוסיפים – יש יותר. מורידים – נשאר פחות. סופרים מה יש בסוף.',
        together('🍎', 2, 1) + together('🍎', 3).replace('<span', '<b class="kop">=</b><span'),
      ),
    },
    {
      id: 'kshape',
      t: 'צורות וצבעים',
      ic: '🎨',
      d: 'עיגול, ריבוע, משולש',
      gr: KG,
      g: ['kshape'],
      learn: (el) => {
        el.innerHTML = `<div class="cards">${SHAPES.map(([n], i) => `<div class="wcard">${shapeOpt(i, i).h}<b>${n}</b>${spk(n)}</div>`).join('')}</div>`;
      },
    },
  ],
  heb: [
    {
      id: 'ksound',
      t: 'צלילים',
      ic: '👂',
      d: 'במה מתחילה המילה?',
      gr: [0, 2],
      g: ['ksound'],
      learn: tip(
        'אומרים את המילה לאט, ומקשיבים לצליל הראשון. אריה מתחיל באלף, בננה מתחילה בבית.',
        `<div class="cards">${WORDS.slice(0, 8)
          .map(([e, w, L]) => `<div class="wcard"><span class="big">${e}</span><b>${L}</b>${spk(w)}</div>`)
          .join('')}</div>`,
      ),
    },
  ],
};
