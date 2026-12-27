/** Kindergarten listening games: hear a word in Hebrew or English and tap its picture, say it aloud, and paint a picture by spoken instructions. */
import type { QGen, QOption, Topic, TopicsBy } from '../types.ts';
import { esc, forLevel, one, others, pick, shuffle } from '../util.ts';
import * as data from './word-banks.ts';
import { G_, means } from './games.ts';
import { GL } from '../progress.ts';
import { NUMW, SHAPES, shapeOpt, tip } from './early-years.ts';

/** A word in both languages, its answer option and a big picture of it. */
interface Item {
  en: string;
  he: string;
  o: QOption;
  pic: string;
}
const dot = (c: string) => `<span class="dot" style="--c:${c}"></span>`;
const COL: Item[] = data.COLORS.map(([en, he, c]) => ({
  en,
  he,
  o: { v: en, h: dot(c) },
  pic: `<div class="swatch" style="background:${c}"></div>`,
}));
const emo = (rows: [string, string, string][]): Item[] =>
  rows.map(([en, he, e]) => ({ en, he, o: { v: en, l: e, emo: 1 }, pic: `<div class="big">${e}</div>` }));
const ANIMALS = emo(data.ANIMALS),
  FRUIT = emo(data.FRUIT);
const SHAPE_EN = ['circle', 'square', 'triangle', 'rectangle', 'star', 'heart'];
const SHAPE: Item[] = SHAPES.map(([he], i) => {
  const o = { ...shapeOpt(i, i), v: SHAPE_EN[i]! };
  return { en: SHAPE_EN[i]!, he, o, pic: `<div class="kshapebig">${o.h}</div>` };
});
const NUMBER: Item[] = Array.from({ length: 10 }, (_, i) => ({
  en: data.NUMS[i + 1]!,
  he: NUMW[i + 1]!,
  o: { v: data.NUMS[i + 1]!, l: i + 1 },
  pic: `<div class="big eq">${i + 1}</div>`,
}));
const ALL = [COL, ANIMALS, FRUIT, SHAPE, NUMBER];

/** Something to ask about, and three more of its kind: colours first, and every level goes on to other kinds. */
const fourOf = (banks: Item[][], level: number) => {
  const [c, kind] = one(
    forLevel(
      banks.flatMap((bank) => bank.map((x) => [x, bank] as const)),
      level,
    ),
  );
  return [c, ...others(kind, c)] as const;
};
/** Hear the word, tap its picture. */
const hear =
  (en: boolean, banks: Item[][]): QGen =>
  (_, l) => {
    const O = fourOf(banks, l),
      c = O[0];
    return {
      q: 'מה שמעתם?',
      say: en ? c.en : c.he,
      lang: en ? 'en' : 'he',
      html: '<div class="big">👂</div>',
      opts: shuffle(O).map((x) => ({ ...x.o, why: `זה ${en ? means([x.en, x.he]) : x.he}` })),
      ans: c.en,
    };
  };
/** See a picture and say its name into the microphone (or tap the word). */
const sayIt =
  (en: boolean): QGen =>
  (_, l) => {
    const O = fourOf([COL, ANIMALS, FRUIT], l),
      c = O[0];
    return {
      q: en ? 'איך אומרים באנגלית?' : 'מה זה?',
      html: c.pic,
      talk: en ? 'en' : 'he',
      opts: shuffle(O).map((x) =>
        en ? { v: x.en, l: x.en, w: 1, en: 1, why: means([x.en, x.he]) } : { v: x.en, l: x.he, w: 1 },
      ),
      ans: c.en,
    };
  };

/* ---------- paint by instructions: every right answer paints one more part of the picture ---------- */
/** A picture: [part name, svg shape] in painting order. */
const PICTURES: [string, string][][] = [
  [
    ['השמש', '<circle cx="102" cy="18" r="11"/>'],
    ['הגג', '<path d="M14 46 50 14l36 32z"/>'],
    ['הקיר', '<rect x="20" y="46" width="60" height="40"/>'],
    ['הדלת', '<rect x="44" y="60" width="16" height="26"/>'],
    ['החלון', '<rect x="26" y="53" width="12" height="12"/>'],
    ['הדשא', '<rect x="0" y="86" width="120" height="14"/>'],
  ],
  [
    [
      'עלי הכותרת',
      '<g><circle cx="60" cy="16" r="10"/><circle cx="74" cy="27" r="10"/><circle cx="68" cy="43" r="10"/><circle cx="52" cy="43" r="10"/><circle cx="46" cy="27" r="10"/></g>',
    ],
    ['מרכז הפרח', '<circle cx="60" cy="31" r="8"/>'],
    ['הגבעול', '<rect x="58" y="50" width="5" height="28"/>'],
    ['העלה', '<ellipse cx="74" cy="64" rx="11" ry="5"/>'],
    ['העציץ', '<path d="M38 78h44l-6 20H44z"/>'],
  ],
  [
    ['גג המכונית', '<path d="M30 50 42 30h38l12 20z"/>'],
    ['גוף המכונית', '<rect x="8" y="50" width="104" height="24" rx="6"/>'],
    ['החלון', '<path d="M45 35h32l7 13H39z"/>'],
    ['הגלגלים', '<g><circle cx="32" cy="76" r="10"/><circle cx="88" cy="76" r="10"/></g>'],
    ['הכביש', '<rect x="0" y="88" width="120" height="12"/>'],
  ],
];
let paint = { pic: 0, part: 0, fills: [] as string[] };
const kpaint: QGen = () => {
  if (paint.part >= PICTURES[paint.pic]!.length) paint = { pic: (paint.pic + 1) % PICTURES.length, part: 0, fills: [] };
  const parts = PICTURES[paint.pic]!,
    i = paint.part,
    O = pick(data.COLORS, 4),
    c = O[0]!;
  const svg = `<svg class="paint" viewBox="0 0 120 100" role="img" aria-label="ציור">${parts
    .map(
      ([, d], k) =>
        `<g class="${k === i ? 'ptarget' : paint.fills[k] ? 'done' : ''}" fill="${paint.fills[k] ?? '#fffdf6'}" stroke="#2e1a0b" stroke-width="1.6">${d}</g>`,
    )
    .join('')}</svg>`;
  paint.fills[i] = c[2]; // the next question shows this part painted
  paint.part++;
  return {
    q: `צבעו את ${parts[i]![0]} ב${c[1]}`,
    html: svg,
    opts: shuffle(O).map((x) => ({ v: x[0], h: dot(x[2]) })),
    ans: c[0],
  };
};

Object.assign(G_, {
  kcolHe: hear(false, [COL]),
  kcolEn: hear(true, [COL]),
  khearHe: hear(false, ALL),
  khearEn: hear(true, ALL),
  ksayHe: sayIt(false),
  ksayEn: sayIt(true),
  kpaint,
});
Object.assign(GL, {
  kcolHe: 'צבעים בעברית – שומעים',
  kcolEn: 'צבעים באנגלית – שומעים',
  khearHe: 'שומעים ובוחרים – עברית',
  khearEn: 'שומעים ובוחרים – אנגלית',
  ksayHe: 'אומרים בקול – עברית',
  ksayEn: 'אומרים בקול – אנגלית',
  kpaint: 'צובעים לפי הוראות',
});

/* ---------- learn pages and topics ---------- */
const cards = (en: boolean, banks: Item[][]) =>
  `<div class="cards">${banks
    .flat()
    .map(
      (x) =>
        `<button class="wcard" data-say="${esc(en ? x.en : x.he)}" data-lang="${en ? 'en' : 'he'}">${x.o.h ?? `<span class="big">${x.o.l}</span>`}<b>${en ? x.en : x.he}</b></button>`,
    )
    .join('')}</div>`;
/** Colour pairs for the memory game. */
const colPairs = (en: boolean) => () => COL.map((x) => ({ h: x.o.h!, say: en ? x.en : x.he, lang: en ? 'en' : 'he' }));
const KG: [number, number] = [0, 1];
const hebTopics: Topic[] = [
  {
    id: 'khear',
    t: 'שומעים ובוחרים',
    ic: '👂',
    d: 'צבעים, חיות, פירות ומספרים',
    gr: KG,
    g: ['kcolHe', 'khearHe'],
    pairs: colPairs(false),
    learn: tip('לוחצים על תמונה ושומעים את השם שלה.', cards(false, [COL, ANIMALS, FRUIT])),
  },
  {
    id: 'ksay',
    t: 'אומרים בקול',
    ic: '🎙️',
    d: 'רואים תמונה ואומרים מה זה',
    gr: KG,
    g: ['ksayHe'],
    learn: tip('רואים תמונה, לוחצים על המיקרופון ואומרים את השם שלה בקול.', cards(false, [COL, ANIMALS])),
  },
  {
    id: 'kpaint',
    t: 'צובעים ציור',
    ic: '🖍️',
    d: 'מקשיבים ובוחרים צבע',
    gr: KG,
    g: ['kpaint'],
    learn: tip('מקשיבים: איזה חלק בציור צובעים, ובאיזה צבע? בוחרים את הצבע והציור מתמלא.', cards(false, [COL])),
  },
];

export const TOPICS: TopicsBy = {
  heb: [...hebTopics],
  eng: [
    {
      id: 'khear',
      t: 'שומעים ובוחרים',
      ic: '👂',
      d: 'red, cat, apple, one',
      gr: [0, 2],
      g: ['kcolEn', 'khearEn', 'ksayEn'],
      pairs: colPairs(true),
      learn: tip('לוחצים על תמונה ושומעים איך קוראים לה באנגלית.', cards(true, ALL)),
    },
  ],
};
