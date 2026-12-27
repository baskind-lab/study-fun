/** Grades 3–4, after the Ministry of Education curriculum: big numbers, ×/÷, order of operations, fractions, area,
 *  roots and word families, reading without nikud, and first English sentences. */
import type { QGen, QOption, TopicsBy } from '../types.ts';
import { eq, forLevel, grow, numOpts, one, pick, wordOpts, rnd, shuffle, tips } from '../util.ts';
import { QUIZZES, VOCAB, WORDS } from './word-banks.ts';
import { G_, means } from './games.ts';
import { GL } from '../progress.ts';
import { grOf } from '../core.ts';
import { PLACE, inOrder, inPlace, m, n2, solve } from './solution-steps.ts';

/** Unique number options from candidates (topped up around the answer). */
export const opts4 = (ans: number, near: number[]): QOption[] => {
  const s = new Set([ans]),
    step = ans >= 100 ? 10 : 1;
  for (const x of near) if (s.size < 4 && x >= 0) s.add(x);
  for (let k = 1; s.size < 4; k++) s.add(ans + k * step);
  return shuffle([...s].slice(0, 4)).map((v) => ({ v, l: n2(v) }));
};

/* ---------- big numbers: place value, comparing, rounding, divisibility ---------- */
const BIG = [100, 1000, 10000, 1000000];
/** Grade 3 reaches 10,000; grade 4 (the top level) a million. */
const bigOf = (l: number) => rnd(BIG[l - 1]!, BIG[l]! - 1);
const bigpv: QGen = (l) => {
  const n = bigOf(l),
    ds = String(n).split('').toReversed().map(Number);
  if (Math.random() < 0.5) {
    const i = rnd(0, ds.length - 1);
    return {
      q: `מה הספרה במקום ה${PLACE[i]} במספר?`,
      html: eq(n2(n)),
      opts: shuffle([...new Set([ds[i]!, ...shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])])].slice(0, 4)).map((v) => ({
        v,
        l: v,
      })),
      ans: ds[i],
      how: [`סופרים מימין: ${PLACE.slice(0, i + 1).join(', ')}`, `במקום ה${PLACE[i]} כתוב ${m(ds[i]!)}`],
    };
  }
  const parts = ds.map(inPlace).toReversed(),
    swap = Number(String(n).split('').toReversed().join('')),
    near = [swap, n + 10 ** rnd(0, ds.length - 1), n - 10 ** rnd(0, ds.length - 2)];
  return {
    q: `איזה מספר: ${parts.join(', ')}?`,
    html: '',
    opts: opts4(n, near),
    ans: n,
    how: ['כותבים את הספרות משמאל לימין, מהמקום הגדול לקטן. אם חסר מקום – כותבים בו 0.', m(n)],
  };
};
const bigcmp: QGen = (l) => {
  const base = bigOf(l),
    s = new Set<number>();
  // the same digits in another order are the hardest to tell apart
  while (s.size < 4) {
    const d = String(base).split('');
    const i = rnd(0, d.length - 1),
      j = rnd(0, d.length - 1);
    [d[i], d[j]] = [d[j]!, d[i]!];
    const v = Number(d.join(''));
    s.add(v !== base && String(v).length === d.length ? v : base + rnd(1, 99));
  }
  const all = [...s],
    big = Math.random() < 0.5;
  return {
    q: big ? 'איזה מספר הכי גדול?' : 'איזה מספר הכי קטן?',
    html: '',
    opts: shuffle(all).map((v) => ({ v, l: n2(v) })),
    ans: big ? Math.max(...all) : Math.min(...all),
    how: ['משווים ספרה אחרי ספרה, מהשמאלית (הגדולה) והלאה. הראשונה ששונה – היא שקובעת.', inOrder(all)],
  };
};
const round: QGen = (l) => {
  const to = l === 1 ? 10 : l === 2 ? 100 : 1000,
    n = rnd(1, 98) * to + rnd(1, to - 1),
    lo = Math.floor(n / to) * to,
    ans = n - lo >= to / 2 ? lo + to : lo;
  const name = { 10: 'לעשרת הקרובה', 100: 'למאה הקרובה', 1000: 'לאלף הקרוב' }[to];
  return {
    q: `עגלו את המספר ${name}`,
    html: eq(n2(n)),
    opts: opts4(ans, [lo, lo + to, ans + to, lo - to]),
    ans,
    how: [
      `${m(n)} נמצא בין ${m(lo)} ל־${m(lo + to)}`,
      `האמצע הוא ${m(lo + to / 2)}. ${n < lo + to / 2 ? 'המספר לפני האמצע – יורדים' : 'המספר באמצע או אחריו – עולים'}`,
      m(ans),
    ],
  };
};
/** How to tell, without dividing. */
const DIVRULE: Record<number, string> = {
  2: 'מתחלק ב־2: הספרה האחרונה זוגית (0, 2, 4, 6, 8)',
  5: 'מתחלק ב־5: הספרה האחרונה היא 0 או 5',
  10: 'מתחלק ב־10: הספרה האחרונה היא 0',
  3: 'מתחלק ב־3: סכום הספרות מתחלק ב־3',
  6: 'מתחלק ב־6: המספר זוגי, וסכום הספרות מתחלק ב־3',
  9: 'מתחלק ב־9: סכום הספרות מתחלק ב־9',
};
/** About how much: round both numbers, then work it out in the head. */
const estim: QGen = (l) => {
  const to = l === 1 ? 10 : 100,
    near = () => rnd(2, 9) * to + rnd(1, to * 0.3) * (Math.random() < 0.5 ? -1 : 1),
    r = (n: number) => Math.round(n / to) * to,
    [x, y] = [near(), near()],
    minus = l === 3 && Math.abs(r(x) - r(y)) > to,
    [a, b] = [Math.max(x, y), Math.min(x, y)],
    ans = minus ? r(a) - r(b) : r(a) + r(b),
    op = minus ? '−' : '+';
  return {
    q: 'בערך כמה זה? לא מחשבים בדיוק!',
    html: eq(`${a} ${op} ${b} ≈ ?`),
    opts: opts4(ans, [ans - 2 * to, ans + 2 * to, ans + 4 * to]),
    ans,
    how: [
      `מעגלים כל מספר: ${m(`${a} ≈ ${r(a)}`)}, ${m(`${b} ≈ ${r(b)}`)}`,
      `ומחשבים בקלות: ${m(`${r(a)} ${op} ${r(b)} = ${n2(ans)}`)}`,
    ],
  };
};
const divis: QGen = (l) => {
  // divisibility by 3, 6 and 9 comes in grade 4 (Shvilim Plus 11)
  const d = one(l === 1 ? [2, 10] : l === 3 && grOf() >= 5 ? [3, 6, 9] : [2, 5, 10]),
    top = l === 3 ? 9999 : 999,
    yes = rnd(2, Math.floor(top / d)) * d,
    s = new Set([yes]);
  while (s.size < 4) {
    const v = rnd(11, top);
    if (v % d) s.add(v);
  }
  return {
    q: `איזה מספר מתחלק ב־${d} בלי שארית?`,
    html: '',
    opts: shuffle([...s]).map((v) => ({ v, l: n2(v) })),
    ans: yes,
    how: [
      DIVRULE[d]!,
      `${m(yes)} ${d === 2 || d === 5 || d === 10 ? `נגמר ב־${yes % 10}` : `: ${m(`${[...String(yes)].join(' + ')} = ${[...String(yes)].reduce((a, c) => a + Number(c), 0)}`)}`}`,
    ],
  };
};

/* ---------- multiplication, division, order of operations ---------- */
const mulx: QGen = (l) => {
  let a: number, b: number;
  if (l === 1) [a, b] = [rnd(2, 9) * 10, rnd(2, 5)];
  else if (l === 2)
    [a, b] = one([
      [rnd(2, 9) * 10, rnd(2, 9)],
      [rnd(2, 9) * 100, rnd(2, 5)],
      [rnd(11, 99), one([10, 100])],
    ]);
  else [a, b] = [rnd(12, 99), rnd(3, 9)];
  const ans = a * b;
  return {
    q: 'כמה זה?',
    html: eq(`${a} × ${b} = ?`),
    opts: opts4(ans, [ans + a, ans - a, ans + b * 10, ans - 10]),
    ans,
  };
};
const divx: QGen = (l) => {
  const b = rnd(2, 9),
    ans = l === 1 ? rnd(2, 10) : l === 2 ? rnd(2, 9) * 10 : rnd(11, 30),
    a = ans * b;
  return { q: 'כמה זה?', html: eq(`${a} : ${b} = ?`), opts: opts4(ans, [ans + 1, ans - 1, ans + 10, ans * 2]), ans };
};
const opord: QGen = (l) => {
  const a = rnd(2, 20),
    b = rnd(2, 9),
    c = rnd(2, 9);
  if (l < 3) {
    const [t, ans, wrong] =
      Math.random() < 0.5
        ? [`${a} + ${b} × ${c}`, a + b * c, (a + b) * c]
        : [`${a + b * c} − ${b} × ${c}`, a, (a + b * c - b) * c];
    return {
      q: 'כפל וחילוק לפני חיבור וחיסור – כמה זה?',
      html: eq(`${t} = ?`),
      opts: opts4(ans, [wrong, ans + c, ans - b]),
      ans,
    };
  }
  const ans = (a + b) * c;
  return {
    q: 'קודם מה שבסוגריים – כמה זה?',
    html: eq(`(${a} + ${b}) × ${c}`),
    opts: opts4(ans, [a + b * c, ans + c, ans - a]),
    ans,
  };
};

/* ---------- fractions ---------- */
const fr = (k: number, m: number) =>
  `<span class="fr" role="img" aria-label="${k} מתוך ${m}"><b>${k}</b><i>${m}</i></span>`;
const frOpt = (k: number, m: number): QOption => ({ v: `${k}/${m}`, h: fr(k, m) });
const bar = (k: number, m: number) =>
  `<svg class="fbar" viewBox="0 0 ${m * 30} 34" aria-hidden="true">${Array.from({ length: m }, (_, i) => `<rect x="${i * 30 + 1}" y="1" width="28" height="32" rx="3" fill="${i < k ? '#d9822b' : '#fff8e8'}" stroke="#3a2414" stroke-width="2"/>`).join('')}</svg>`;
const fpart: QGen = (_, l) => {
  const m = rnd(grow(l, 3, 7), grow(l, 6, 12)),
    k = rnd(1, m - 1),
    cand = [
      [m - k, m],
      [k, m + 1],
      [k + 1 < m ? k + 1 : k - 1, m],
      [m, k + m],
      [k, m + 2],
    ],
    seen = new Set([`${k}/${m}`]),
    o = [frOpt(k, m)];
  for (const [x, y] of cand) {
    const key = `${x}/${y}`;
    if (o.length < 4 && x! > 0 && !seen.has(key)) {
      seen.add(key);
      o.push(frOpt(x!, y!));
    }
  }
  return {
    q: 'איזה חלק צבוע?',
    html: `<div class="big">${bar(k, m)}</div>`,
    opts: shuffle(o),
    ans: `${k}/${m}`,
    how: [`לכמה חלקים שווים מחולק הפס? ${m}. זה המספר למטה.`, `כמה מהם צבועים? ${k}. זה המספר למעלה: ${fr(k, m)}`],
  };
};
const UNIT = ['', '', 'חצי', 'שליש', 'רבע', 'חמישית', 'שישית', 'שביעית', 'שמינית', 'תשיעית', 'עשירית'];
const fof: QGen = (_, l) => {
  const m = rnd(2, grow(l, 4, 10)),
    ans = rnd(grow(l, 2, 5), grow(l, 6, 14)),
    n = ans * m;
  return {
    q: `כמה זה ${UNIT[m]} מ־${n}?`,
    html: fr(1, m),
    opts: numOpts(ans, 4, 1),
    ans,
    how: [`${UNIT[m]} – מחלקים ל־${m} חלקים שווים, ולוקחים אחד`, ...solve(n, ':', m).slice(1)],
  };
};
const fcmp: QGen = (l) => {
  const big = Math.random() < 0.5;
  if (l === 1) {
    const m = rnd(5, 12),
      ks = pick(
        Array.from({ length: m - 1 }, (_, i) => i + 1),
        4,
      );
    const ans = big ? Math.max(...ks) : Math.min(...ks);
    return {
      q: big ? 'איזה שבר הכי גדול?' : 'איזה שבר הכי קטן?',
      html: '',
      opts: shuffle(ks.map((k) => frOpt(k, m))),
      ans: `${ans}/${m}`,
      how: ['המספרים למטה שווים: כל החלקים באותו גודל. אז רק סופרים כמה חלקים יש.', inOrder(ks)],
    };
  }
  // so many pieces of a cake: the more it is cut into, the smaller each one
  const k = l === 2 ? 1 : rnd(2, 4),
    ms = pick(
      [2, 3, 4, 5, 6, 7, 8, 9, 10, 12].filter((m) => m > k),
      4,
    ),
    ans = big ? Math.min(...ms) : Math.max(...ms);
  return {
    q: big ? 'איזה שבר הכי גדול?' : 'איזה שבר הכי קטן?',
    html: '',
    opts: shuffle(ms.map((m) => frOpt(k, m))),
    ans: `${k}/${ans}`,
    how: [
      `בכל השברים אותו מספר חלקים: ${k}. ככל שמחלקים את העוגה ליותר חלקים – כל חלק קטן יותר!`,
      `${fr(k, Math.min(...ms))} הוא הגדול, ${fr(k, Math.max(...ms))} הוא הקטן`,
    ],
  };
};

/** Adding and taking away parts of the same size: only the number on top changes. */
const fadd: QGen = (l, level) => {
  const minus = l > 1 && Math.random() < 0.5,
    m = rnd(grow(level, 4, 7), grow(level, 7, 13)),
    whole = rnd(2, m - 1),
    a = rnd(1, whole - 1),
    [x, y, k] = minus ? [whole, a, whole - a] : [a, whole - a, whole];
  return {
    q: 'כמה זה?',
    html: `<div class="big eq">${fr(x, m)} ${minus ? '−' : '+'} ${fr(y, m)}</div>`,
    // both numbers added (or only the bottom one) is the usual mistake
    opts: shuffle([frOpt(k, m), frOpt(k, 2 * m), frOpt(k + 1, m), frOpt(k, m + 1)]),
    ans: `${k}/${m}`,
    how: [
      `כל החלקים באותו גודל, אז המספר למטה נשאר ${m}. ${minus ? 'מורידים' : 'מחברים'} רק את המספרים למעלה.`,
      `${fr(k, m)} ${bar(k, m)}`,
    ],
  };
};

/* ---------- area and perimeter ---------- */
const area: QGen = (l, level) => {
  const w = rnd(grow(level, 2, 5), grow(level, 6, 14)),
    h = rnd(2, grow(level, 4, 10)),
    per = Math.random() < 0.5,
    ans = per ? 2 * (w + h) : w * h,
    u = 22,
    grid =
      l < 3
        ? Array.from(
            { length: w * h },
            (_, i) =>
              `<rect x="${(i % w) * u}" y="${Math.floor(i / w) * u}" width="${u}" height="${u}" fill="#f3d9a4" stroke="#7a4e22"/>`,
          ).join('')
        : `<rect width="${w * u}" height="${h * u}" fill="#f3d9a4" stroke="#7a4e22" stroke-width="2"/>`,
    names =
      l < 3
        ? ''
        : `<text x="${(w * u) / 2}" y="-6" text-anchor="middle">${w} ס״מ</text><text x="${w * u + 6}" y="${(h * u) / 2}">${h} ס״מ</text>`;
  return {
    q: per
      ? `מה ההיקף של המלבן${l < 3 ? ' (כל משבצת = 1 ס״מ)' : ''}?`
      : `מה השטח של המלבן${l < 3 ? ' (בכמה משבצות)' : ''}?`,
    html: `<svg class="garea" viewBox="-4 -22 ${w * u + (l < 3 ? 8 : 60)} ${h * u + 30}" aria-hidden="true"><g class="lit">${grid}</g>${names}</svg>`,
    opts: opts4(ans, per ? [w * h, w + h, ans + 2] : [2 * (w + h), ans + w, ans - h]),
    ans,
    how: per
      ? ['היקף – כמה הולכים מסביב. מחברים את כל ארבע הצלעות.', m(`${w} + ${h} + ${w} + ${h} = ${ans}`)]
      : [`שטח – כמה משבצות יש בפנים: ${h} שורות, ובכל שורה ${w}`, m(`${h} × ${w} = ${ans}`)],
  };
};

/* ---------- roots and word families (no nikud: grade 3–4 readers) ---------- */
const ROOTS: [root: string, words: string[]][] = [
  ['כתב', ['כותב', 'מכתב', 'כתיבה', 'כתובת']],
  ['שמר', ['שומר', 'שמירה', 'משמר']],
  ['למד', ['לומד', 'תלמיד', 'מלמד', 'למידה']],
  ['אכל', ['אוכל', 'מאכל', 'אכילה']],
  ['רקד', ['רוקד', 'ריקוד', 'רקדן']],
  ['שחק', ['משחק', 'שחקן', 'משחקים']],
  ['ספר', ['סופר', 'ספרייה', 'סיפור']],
  ['הלך', ['הולך', 'הליכה', 'מהלך']],
  ['זכר', ['זוכר', 'זיכרון', 'מזכרת']],
  ['עזר', ['עוזר', 'עזרה', 'עוזרת']],
  ['קרא', ['קורא', 'קריאה', 'מקרא']],
  ['שלח', ['שולח', 'משלוח', 'שליח']],
  ['נסע', ['נוסע', 'נסיעה', 'מסע']],
  ['צבע', ['צובע', 'צבעוני', 'צבעים']],
  ['חשב', ['חושב', 'מחשבה', 'חשבון']],
  ['גדל', ['גדול', 'גודל', 'מגדל']],
  ['פתח', ['פותח', 'מפתח', 'פתיחה']],
  ['סגר', ['סוגר', 'סגירה', 'מסגרת']],
  ['רכב', ['רוכב', 'רכיבה', 'מרכבה']],
  ['שכן', ['שכנים', 'שכונה', 'משכן']],
  ['בשל', ['מבשל', 'בישול', 'תבשיל']],
  ['דלק', ['מדליק', 'הדלקה', 'דליקה']],
  ['ישב', ['יושב', 'מושב', 'התיישבות']],
  ['ירד', ['יורד', 'ירידה', 'הורדה']],
];
const dash = (r: string) => r.split('').join('־');
const root: QGen = (_, l) => {
  const [r, ws] = one(forLevel(ROOTS, l)),
    others = pick(
      ROOTS.filter((x) => x[0] !== r),
      3,
    ).map((x) => x[0]);
  return {
    q: 'מה השורש של המילה?',
    html: `<div class="big">${one(ws)}</div>`,
    opts: shuffle([r, ...others]).map((v) => ({ v, l: dash(v), w: 1 })),
    ans: r,
    how: [`אומרים עוד מילים מאותה משפחה: ${ws.join(', ')}`, `האותיות שחוזרות בכולן: <b>${dash(r)}</b>`],
  };
};
const fam: QGen = (_, l) => {
  const [r, ws] = one(forLevel(ROOTS, l)),
    [a, b] = pick(ws, 2),
    others = pick(
      ROOTS.filter((x) => x[0] !== r),
      3,
    ).map((x) => one(x[1]));
  return {
    q: 'איזו מילה מאותה משפחה?',
    html: `<div class="big">${a}</div>`,
    opts: shuffle([b!, ...others]).map((v) => ({ v, l: v, w: 1 })),
    ans: b,
    how: [`במילים מאותה משפחה חוזר אותו שורש. מוצאים את השורש של ${a}: <b>${dash(r)}</b>`, `<b>${b}</b>`],
  };
};

/* ---------- reading without nikud ---------- */
/** Text without vowel marks (the maqaf stays). */
const plain = (s: string) => s.replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, '');
const plainw: QGen = (_, l) => {
  const [w, ...rest] = pick(forLevel(WORDS, l), 4);
  return {
    q: 'איזו תמונה מתאימה למילה?',
    html: `<div class="big">${plain(w![1])}</div>`,
    opts: shuffle([w!, ...rest]).map((x) => ({ v: x[0], l: x[0], emo: 1, why: `זה ${x[1]}` })),
    ans: w![0],
    how: ['קוראים לאט, אות אחרי אות, ומנחשים את הניקוד.', `עם ניקוד: <b>${w![1]}</b>`],
  };
};
const plaint: QGen = (_, l) => {
  const { text, quiz } = one(forLevel(QUIZZES, l)),
    [q, ans, wrong] = quiz;
  return {
    q: plain(q),
    html: `<div class="passage">${plain(text)}</div>`,
    opts: wordOpts(plain(ans), wrong.map(plain)),
    ans: plain(ans),
  };
};

/* ---------- English sentences ---------- */
const esent: QGen = (l, level) => {
  const four = pick(forLevel(VOCAB, level), 4),
    [w, , pic] = four[0]!,
    onlyOne = w === 'sun' || w === 'moon',
    art = onlyOne ? 'the' : /^[aeiou]/.test(w) ? 'an' : 'a',
    uncountable = ['bread', 'milk', 'cheese'].includes(w),
    t = one(
      [
        uncountable
          ? [`I like ${w}.`]
          : [`I can see ${art} ${w}.`, `This is ${onlyOne ? 'the' : 'my'} ${w}.`, `Look at the ${w}.`],
        [`Where is the ${w}?`, `The ${w} is here.`, `Do you like the ${w}?`],
        [`I am looking for the ${w}.`, `Can you show me the ${w}?`, `We want to draw the ${w}.`],
      ][l - 1]!,
    );
  return {
    q: 'איזו תמונה מתאימה למשפט?',
    say: t,
    lang: 'en',
    html: `<div class="big en" dir="ltr">${t}</div>`,
    opts: shuffle(four).map((x) => ({ v: x[2], l: x[2], emo: 1, why: means(x) })),
    ans: pic,
  };
};

Object.assign(G_, {
  bigpv,
  bigcmp,
  round,
  divis,
  mulx,
  divx,
  opord,
  fpart,
  fof,
  fcmp,
  fadd,
  estim,
  area,
  root,
  fam,
  plainw,
  plaint,
  esent,
});
Object.assign(GL, {
  bigpv: 'ערך הספרה',
  bigcmp: 'השוואת מספרים גדולים',
  round: 'עיגול מספרים',
  divis: 'התחלקות ב־2, 5 ו־10',
  mulx: 'כפל',
  divx: 'חילוק',
  opord: 'סדר פעולות',
  fpart: 'זיהוי שברים',
  fof: 'שבר מכמות',
  fcmp: 'השוואת שברים',
  fadd: 'חיבור וחיסור שברים',
  estim: 'אומדן',
  area: 'שטח והיקף',
  root: 'שורשים',
  fam: 'משפחות מילים',
  plainw: 'קריאת מילים בלי ניקוד',
  plaint: 'הבנת הנקרא בלי ניקוד',
  esent: 'קריאת משפטים באנגלית',
});

/* ---------- learn pages ---------- */
const UP: [number, number] = [4, 5];

export const TOPICS: TopicsBy = {
  math: [
    {
      id: 'big',
      t: 'מספרים גדולים',
      ic: '🔢',
      d: 'עד 10,000 ועד מיליון',
      gr: UP,
      g: ['bigpv', 'bigcmp', 'round', 'estim', 'divis'],
      learn: tips(
        `📍 לכל ספרה יש מקום: <b>יחידות, עשרות, מאות, אלפים</b>. במספר <span class="eq">4,305</span>: 4 אלפים, 3 מאות, 0 עשרות ו־5 יחידות.`,
        `⚖️ משווים מספרים: קודם כמה ספרות יש לכל אחד, ואז הספרה השמאלית ביותר.`,
        `🎯 עיגול לעשרת: מסתכלים על היחידות. 5 ומעלה – למעלה, פחות מ־5 – למטה. <span class="eq">47 → 50</span>, <span class="eq">43 → 40</span>.`,
        `🤏 אומדן: כמה זה בערך? מעגלים ואז מחשבים. <span class="eq">298 + 403</span> זה בערך <span class="eq">300 + 400 = 700</span>.`,
        `✂️ מתחלק ב־2: היחידות זוגיות. ב־5: היחידות 0 או 5. ב־10: היחידות 0.`,
      ),
    },
    {
      id: 'muldiv',
      t: 'כפל, חילוק וסדר פעולות',
      ic: '➗',
      d: 'כפל בעשרות, חילוק וסוגריים',
      gr: UP,
      g: ['mulx', 'divx', 'opord'],
      learn: tips(
        `🔟 כפל בעשרות: <span class="eq">30 × 4</span> = <span class="eq">3 × 4</span> עשרות = <b>120</b>. כפל ב־10 מוסיף אפס אחד, ב־100 – שני אפסים.`,
        `🧮 כפל דו־ספרתי: <span class="eq">23 × 4 = 20 × 4 + 3 × 4 = 80 + 12 = 92</span>.`,
        `➗ חילוק הוא הפוך מכפל: <span class="eq">56 : 7 = 8</span> כי <span class="eq">7 × 8 = 56</span>.`,
        `🥇 סדר פעולות: קודם סוגריים, אחר כך כפל וחילוק, ובסוף חיבור וחיסור.`,
      ),
    },
    {
      id: 'frac2',
      t: 'שברים',
      ic: '🍰',
      d: 'חלק מהשלם',
      gr: [5, 5],
      g: ['fpart', 'fof', 'fcmp', 'fadd'],
      learn: (el) => {
        el.innerHTML = `<div class="tip">🍰 שבר הוא חלק מהשלם. המספר למטה אומר לכמה חלקים שווים חילקנו, והמספר למעלה – כמה חלקים לקחנו.</div>
      <div class="big">${bar(3, 5)} ${fr(3, 5)}</div>
      <div class="tip">🔎 שליש מ־12: מחלקים 12 לשלוש קבוצות שוות – בכל קבוצה <b>4</b>.<br>🍕 ככל שמחלקים ליותר חלקים, כל חלק קטן יותר: ${fr(1, 2)} גדול מ־${fr(1, 8)}.<br>➕ כשהמספר למטה שווה, מחברים רק את המספרים למעלה: ${m(`${fr(1, 5)} + ${fr(2, 5)} = ${fr(3, 5)}`)}.</div>`;
      },
    },
    {
      id: 'area',
      t: 'שטח והיקף',
      ic: '🧱',
      d: 'משבצות וצלעות',
      gr: UP,
      g: ['area'],
      learn: tips(
        `🟧 <b>שטח</b> – כמה משבצות יש בתוך הצורה. במלבן: אורך × רוחב.`,
        `🧵 <b>היקף</b> – האורך של כל הקו מסביב. במלבן: מחברים את ארבע הצלעות.`,
      ),
    },
  ],
  heb: [
    {
      id: 'roots',
      t: 'שורשים ומשפחות מילים',
      ic: '🌳',
      d: 'כותב, מכתב, כתיבה',
      gr: UP,
      g: ['root', 'fam'],
      learn: tips(
        `🌳 לרוב המילים בעברית יש <b>שורש</b> – שלוש אותיות שנותנות את המשמעות.`,
        `✍️ כותב, מכתב, כתיבה, כתובת – כולן מהשורש <b>כ־ת־ב</b>, ולכן הן <b>משפחת מילים</b>.`,
        `💡 כשפוגשים מילה חדשה, מחפשים את השורש – והוא עוזר להבין אותה.`,
      ),
    },
    {
      id: 'plain',
      t: 'קוראים בלי ניקוד',
      ic: '👓',
      d: 'מילים וסיפורים',
      gr: UP,
      g: ['plainw', 'plaint'],
      learn: tips(
        `👓 בספרים של גדולים אין ניקוד. קוראים את כל המילה, וחושבים איזו מילה מתאימה למשפט.`,
        `💡 אם מילה לא ברורה – קוראים את המשפט עד הסוף, והוא עוזר לנחש.`,
      ),
    },
  ],
  eng: [
    {
      id: 'esent',
      t: 'קוראים משפטים',
      ic: '📘',
      d: 'I can see a cat',
      gr: UP,
      g: ['esent'],
      learn: tips(
        `📘 <span dir="ltr">I can see a cat.</span> – אני רואה חתול. לפני מילה שמתחילה ב־a, e, i, o, u אומרים <b dir="ltr">an</b>: <span dir="ltr">an apple</span>.`,
      ),
    },
  ],
};
