/** Grades 3–4, language: roots and word families, reading without nikud, and first English sentences. */
import type { QGen, TopicsBy } from '../types.ts';
import { forLevel, one, pick, shuffle, tips, wordOpts } from '../util.ts';
import { QUIZZES, VOCAB, WORDS } from './word-banks.ts';
import { G_, means } from './games.ts';
import { GL } from '../progress.ts';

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

Object.assign(G_, { root, fam, plainw, plaint, esent });
Object.assign(GL, {
  root: 'שורשים',
  fam: 'משפחות מילים',
  plainw: 'קריאת מילים בלי ניקוד',
  plaint: 'הבנת הנקרא בלי ניקוד',
  esent: 'קריאת משפטים באנגלית',
});

/* ---------- learn pages ---------- */
const UP: [number, number] = [4, 5];

export const TOPICS: TopicsBy = {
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
