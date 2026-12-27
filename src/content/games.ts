/** The question generators by name, and the topics of maths, Hebrew, English and Torah that began it all. */
import type { QGen, Question, TopicsBy } from '../types.ts';
import { addTo, eq, forLevel, grow, numOpts, one, others, pick, wordOpts, rnd, seeded, shuffle } from '../util.ts';
import type { EngWord, Pos } from './word-banks.ts';
import {
  ABC,
  ADJ,
  COLORS,
  DAYS,
  LETTERS,
  LNAME,
  NOUN,
  NUMS,
  ORD,
  POSN,
  POSQ,
  QUIZZES,
  VERB,
  VOCAB,
  WORDS,
} from './word-banks.ts';
import { byFives, inOrder, m, solve, tensAndOnes } from './solution-steps.ts';
import { clockSVG, fmt, timeWords, randTime, timeSet, clockHow } from './clock.ts';
import { blocks, carryEx, L_, merged } from './learn-pages.ts';

/* ===================== question generators ===================== */
/* each returns {q, html, opts:[{v,l|h,w,en,emo}], ans, say, lang} */

// ---- math ----
const tensOf = (n: number) => {
  const [t, u] = [Math.floor(n / 10), n % 10];
  return [
    `${t === 1 ? 'עשרת אחת היא' : `${t} עשרות הן`} ${m(t * 10)}`,
    `ועוד ${u} יחידות: ${m(`${t * 10} + ${u} = ${n}`)}`,
  ];
};
/** What an English word means, for a word chosen by mistake. */
export const means = ([en, he]: readonly string[]) => `${en} = ${he}`;
/** An English word is heard, and its picture chosen. */
export function hearWord(words: readonly EngWord[]): Question {
  const w = one(words);
  return {
    q: 'מה שמעתם?',
    say: w[0],
    lang: 'en',
    html: '<div class="big">👂</div>',
    opts: shuffle([w, ...others(words, w)]).map((x) => ({ v: x[0], l: x[2], emo: 1, why: means(x) })),
    ans: w[0],
  };
}
/** A picture is shown, and its English word chosen; or, harder, a word is said `inHebrew`. */
export function nameWord(words: readonly EngWord[], inHebrew = false): Question {
  const w = one(words);
  return {
    ...(inHebrew
      ? { q: `איך אומרים באנגלית: <b>${w[1]}</b>?`, say: `איך אומרים באנגלית ${w[1]}?` }
      : { q: 'איך אומרים באנגלית?' }),
    html: `<div class="big">${w[2]}</div>`,
    opts: shuffle([w, ...others(words, w)]).map((x) => ({ v: x[0], l: x[0], w: 1, en: 1, why: means(x) })),
    ans: w[0],
  };
}
/** A question on a day of the creation: `ask` gives what is said and the picture, `tell` how each day is named and why it is not that one. */
function askDay(ask: (d: number) => [q: string, picture: string], tell: (d: number) => [l: string, why: string]) {
  const ans = rnd(0, 6),
    [q, picture] = ask(ans);
  return {
    q,
    html: `<div class="big">${picture}</div>`,
    opts: shuffle([ans, ...others([0, 1, 2, 3, 4, 5, 6], ans)]).map((v) => {
      const [l, why] = tell(v);
      return { v, l, w: 1, why };
    }),
    ans,
  };
}
/** Four numbers up to ten to choose the n-th from: their names in English, or their digits. */
const numberOpts = (n: number, digits = false) =>
  shuffle([n, ...others([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], n)]).map((x) => ({
    v: x,
    why: means([NUMS[x]!, String(x)]),
    ...(digits ? { l: x } : { l: NUMS[x], w: 1, en: 1 }),
  }));
/** The biggest number in sums and differences at each of the 10 levels. */
const UPTO = [10, 15, 20, 30, 40, 50, 60, 80, 100, 100];
const tier = (l: number) => (l <= 3 ? 1 : l <= 7 ? 2 : 3);
/** Generators that carry on from the question before (a picture painted part by part): they cannot be rebuilt from a seed. */
export const STATEFUL = new Set(['kpaint']);
/** What makes a question the same as another. */
export const keyOf = (q: Question) => `${q.q}|${q.html}|${q.ans}`;
/** A question from generator `g` at level `l` (1–10). */
export function ask(g: string, l: number, seed = (Math.random() * 2 ** 32) >>> 0): Question {
  // the generator draws from a seeded random, so (g, l, seed) is enough to build the same question again
  const real = Math.random;
  Math.random = seeded(seed);
  try {
    const q = G_[g]!(tier(l), l);
    return STATEFUL.has(g) ? { ...q, g } : { ...q, g, lv: l, seed };
  } finally {
    Math.random = real;
  }
}
/** Every question generator by name. Registering a name twice is a bug, so it stops loudly. */
export const G_: Record<string, QGen> = new Proxy<Record<string, QGen>>(
  {
    add: (_, l) => {
      const m = UPTO[l - 1]!;
      let a = rnd(1, m - 1),
        b = rnd(1, m - a);
      if (l >= 9) {
        a = rnd(10, 80);
        b = rnd(5, 100 - a);
      }
      return { q: 'כמה זה?', html: eq(`${a} + ${b} = ?`), opts: numOpts(a + b), ans: a + b };
    },
    sub: (_, l) => {
      const m = UPTO[l - 1]!;
      const a = rnd(l >= 9 ? 30 : 2, m),
        b = rnd(1, a);
      return { q: 'כמה זה?', html: eq(`${a} − ${b} = ?`), opts: numOpts(a - b), ans: a - b };
    },
    carry: (l) => {
      const c = carryEx(l);
      return { q: 'חיבור עם המרה – כמה זה?', html: eq(`${c.t} = ?`), opts: numOpts(c.s, 4, 1), ans: c.s };
    },
    mul: (_, l) => {
      const T = [
        [2, 10],
        [2, 5, 10],
        [2, 3, 5, 10],
        [3, 4],
        [2, 3, 4, 5],
        [6],
        [6, 7],
        [2, 3, 4, 5, 6, 7, 8],
        [8, 9],
        [2, 3, 4, 5, 6, 7, 8, 9, 10],
      ][l - 1]!;
      const a = one(T),
        b = rnd(1, 10);
      return { q: 'כמה זה?', html: eq(`${a} × ${b} = ?`), opts: numOpts(a * b), ans: a * b, tag: `לוח הכפל של ${a}` };
    },
    groups: (l) => {
      if (l === 1) {
        const a = rnd(2, 5),
          b = rnd(2, 5),
          e = one(['🍎', '⭐', '🐞', '🍓', '🎈', '🍪', '🌸']);
        return {
          q: `${a} קבוצות, בכל קבוצה ${b}. כמה בסך הכול?`,
          html: `<div class="rows">${Array(a)
            .fill(`<div>${(e + ' ').repeat(b)}</div>`)
            .join('')}</div>`,
          opts: numOpts(a * b, 4, 1),
          ans: a * b,
          how: [`בכל שורה יש ${m(b)}, ויש ${m(a)} שורות`, ...solve(a, '×', b)],
        };
      }
      if (l === 2) {
        const a = rnd(3, 6),
          b = rnd(2, 10);
        return {
          q: 'חיבור חוזר – כמה יצא?',
          html: eq(Array(a).fill(b).join(' + ') + ' = ?'),
          opts: numOpts(a * b, 4, 1),
          ans: a * b,
        };
      }
      const a = rnd(3, 6);
      let b = rnd(2, 9);
      while (a === b) b = rnd(2, 9);
      const ans = `${a} × ${b}`;
      return {
        q: 'איזה תרגיל כפל שווה לחיבור?',
        html: eq(Array(a).fill(b).join(' + ')),
        opts: shuffle([ans, `${a + 1} × ${b}`, `${a} × ${b + 1}`, `${a} + ${b}`]).map((v) => ({ v, l: v })),
        ans,
      };
    },
    count: (_, l) => {
      const n = rnd(grow(l, 1, 11), grow(l, 10, 25)),
        e = one(['🍎', '⭐', '🐞', '🍓', '🎈', '🐟', '🌸', '🍪']);
      return {
        q: 'כמה יש כאן?',
        html: `<div class="emojis">${(e + ' ').repeat(n)}</div>`,
        opts: numOpts(n, 4, 1),
        ans: n,
        how: ['סופרים בקבוצות של חמש, וכל ציור רק פעם אחת.', byFives(n)],
      };
    },
    cmp: (_, l) => {
      const m = UPTO[l - 1]!,
        base = rnd(1, m - 12),
        ns = new Set<number>();
      // higher levels: the numbers sit close together
      while (ns.size < 4) ns.add(l >= 7 ? base + rnd(0, 12) : rnd(1, m));
      const big = Math.random() < 0.5,
        all = [...ns];
      return {
        q: big ? 'איזה מספר הכי גדול?' : 'איזה מספר הכי קטן?',
        html: '<div class="big">🐊</div>',
        opts: shuffle(all).map((v) => ({ v, l: v })),
        ans: big ? Math.max(...all) : Math.min(...all),
        how: ['קודם משווים את העשרות. אם הן שוות – משווים את היחידות.', inOrder(all)],
      };
    },
    ten: (l) => {
      const T = l === 1 ? 10 : l === 2 ? 20 : 100;
      const a = l === 3 ? rnd(1, 9) * 10 : rnd(1, T - 1);
      return { q: `כמה חסר כדי להגיע ל־${T}?`, html: eq(`${a} + ? = ${T}`), opts: numOpts(T - a), ans: T - a };
    },
    tens: (l, level) => {
      const n = rnd(grow(level, 11, 40), grow(level, 40, 99)),
        t = Math.floor(n / 10),
        u = n % 10;
      if (l === 1)
        return {
          q: `איזה מספר: ${tensAndOnes(n)}?`,
          html: blocks(n),
          opts: numOpts(n, 4, 1),
          ans: n,
          how: tensOf(n),
        };
      const askT = l === 2 || Math.random() < 0.5;
      return {
        q: `כמה ${askT ? 'עשרות' : 'יחידות'} יש במספר ${n}?`,
        html: eq(n),
        opts: numOpts(askT ? t : u, 4, 0),
        ans: askT ? t : u,
        how: ['הספרה הימנית היא היחידות, והספרה שלידה היא העשרות.', `${m(n)}: ${tensAndOnes(n)}`],
      };
    },
    clock: (_, l) => {
      const a = randTime(l);
      return {
        q: 'מה השעה בשעון?',
        html: clockSVG(...a),
        opts: shuffle(timeSet(l, a)).map((t) => ({ v: fmt(...t), l: fmt(...t) })),
        ans: fmt(...a),
        how: clockHow(a),
      };
    },
    clock2: (l, level) => {
      const a = randTime(level);
      return {
        q: l === 3 ? `איזה שעון מראה: ${timeWords(...a)}?` : 'איזה שעון מראה את השעה?',
        html: l === 3 ? '' : eq(fmt(...a)),
        opts: shuffle(timeSet(level, a)).map((t) => ({ v: fmt(...t), h: clockSVG(t[0], t[1], false), clk: 1 })),
        ans: fmt(...a),
        how: clockHow(a).slice(0, 2),
      };
    },

    // ---- Hebrew ----
    letter: () => {
      const L = pick(LETTERS, 4),
        a = L[0]!;
      return {
        q: `איפה האות ${LNAME[a]}?`,
        say: LNAME[a],
        html: '',
        opts: L.map((v) => ({ v, l: v, why: `זו האות ${LNAME[v]}` })),
        ans: a,
      };
    },
    order: (l) => {
      const i = rnd(1, LETTERS.length - 3);
      let q,
        ans,
        html = '';
      if (l === 1) {
        ans = LETTERS[i + 1];
        q = `איזו אות באה אחרי ${LETTERS[i]}?`;
      } else if (l === 2) {
        ans = LETTERS[i - 1];
        q = `איזו אות באה לפני ${LETTERS[i]}?`;
      } else {
        ans = LETTERS[i];
        q = 'איזו אות חסרה?';
        html = `<div class="big">${LETTERS[i - 1]} &nbsp;_&nbsp; ${LETTERS[i + 1]}</div>`;
      }
      return {
        q,
        html,
        opts: shuffle([ans, ...others(LETTERS, ans)]).map((v) => ({ v, l: v })),
        ans,
        how: ['אומרים את האל״ף־בי״ת לפי הסדר:', `<b>${LETTERS.slice(Math.max(0, i - 3), i + 4).join(' ')}</b>`],
      };
    },
    first: (l, level) => {
      const w = one(forLevel(WORDS, level));
      const L = [w[2], ...others(LETTERS, w[2])];
      return {
        q: 'באיזו אות מתחילה המילה?',
        say: w[1],
        html: `<div class="big">${w[0]}</div>${l === 1 ? `<div class="q">${w[1]}</div>` : ''}`,
        opts: shuffle(L).map((v) => ({ v, l: v })),
        ans: w[2],
        how: ['אומרים את המילה לאט, ומקשיבים לצליל הראשון.', `<b>${w[1]}</b>`],
      };
    },
    read: (_, l) => {
      const w = one(forLevel(WORDS, l));
      const O = [w, ...others(WORDS, w)];
      return {
        q: 'איזו מילה מתאימה לתמונה?',
        html: `<div class="big">${w[0]}</div>`,
        opts: shuffle(O).map((x) => ({ v: x[1], l: x[1], w: 1, why: `${x[1]} – ${x[0]}` })),
        ans: w[1],
      };
    },
    pos: (_, l) => {
      const cats: Record<Pos, string[]> = { n: NOUN, v: VERB, a: ADJ },
        K: Pos[] = ['n', 'v', 'a'];
      const k = one(K),
        w = one(forLevel(cats[k], l)),
        others = new Set<string>();
      while (others.size < 3) others.add(one(forLevel(cats[one(K.filter((x) => x !== k))], l)));
      return {
        q: `איזו מילה היא ${POSN[k]}?`,
        html: '',
        opts: shuffle([w, ...others]).map((v) => ({ v, l: v, w: 1 })),
        ans: w,
        how: [`${POSN[k]} – ${POSQ[k]}`],
      };
    },
    comp: (_, l) => {
      const { text, quiz } = one(forLevel(QUIZZES, l)),
        [q, ans, wrong] = quiz;
      return {
        q,
        say: text,
        noAuto: 1,
        html: `<div class="passage">${text}</div>`,
        opts: wordOpts(ans, wrong),
        ans,
      };
    },

    // ---- English ----
    abcCase: () => {
      const L = pick(ABC, 4).map((x) => x[0]),
        a = L[0]!;
      const up = Math.random() < 0.5;
      return {
        q: up ? 'מצאו את האות הקטנה של:' : 'מצאו את האות הגדולה של:',
        html: `<div class="big en">${up ? a : a.toLowerCase()}</div>`,
        opts: L.map((x) => ({ v: x, l: up ? x.toLowerCase() : x, en: 1, why: `זו האות ${x} ${x.toLowerCase()}` })),
        ans: a,
        say: a,
        lang: 'en',
      };
    },
    abcHear: () => {
      const L = pick(ABC, 4).map((x) => x[0]);
      return {
        q: 'איזו אות שמעתם?',
        html: '<div class="big">👂</div>',
        say: L[0],
        lang: 'en',
        opts: shuffle(L).map((x) => ({ v: x, l: x, en: 1 })),
        ans: L[0],
        how: ['מקשיבים שוב לאות, ואומרים אותה בקול.', `<b class="eq">${L[0]} ${L[0]!.toLowerCase()}</b>`],
      };
    },
    abcFirst: (l) => {
      const w = one(ABC);
      const L = [w[0], ...others(ABC, w).map((x) => x[0])];
      return {
        q: 'באיזו אות מתחילה המילה באנגלית?',
        say: w[1],
        lang: 'en',
        html: `<div class="big">${w[2]}</div>${l === 1 ? `<div class="q en">${w[1]}</div>` : ''}`,
        opts: shuffle(L).map((x) => ({ v: x, l: x, en: 1 })),
        ans: w[0],
        how: ['אומרים את המילה באנגלית, ומקשיבים לצליל הראשון.', `<b class="eq">${w[1]}</b>`],
      };
    },
    vPic: (_, l) => nameWord(forLevel(VOCAB, l)),
    vHeb: (_, l) => {
      const w = one(forLevel(VOCAB, l)),
        O = [w, ...others(VOCAB, w)];
      return {
        q: 'מה הפירוש בעברית?',
        say: w[0],
        lang: 'en',
        html: `<div class="big en">${w[0]}</div>`,
        opts: shuffle(O).map((x) => ({ v: x[1], l: x[1], w: 1, why: means(x) })),
        ans: w[1],
      };
    },
    vHear: (_, l) => hearWord(forLevel(VOCAB, l)),
    colWord: () => {
      const c = one(COLORS),
        O = [c, ...others(COLORS, c)];
      return {
        q: 'איזה צבע זה באנגלית?',
        html: `<div class="swatch" style="background:${c[2]}"></div>`,
        opts: shuffle(O).map((x) => ({ v: x[0], l: x[0], w: 1, en: 1, why: means(x) })),
        ans: c[0],
      };
    },
    colPick: () => {
      const c = one(COLORS),
        O = [c, ...others(COLORS, c)];
      return {
        q: 'מצאו את הצבע:',
        say: c[0],
        lang: 'en',
        html: `<div class="big en">${c[0]}</div>`,
        opts: shuffle(O).map((x) => ({
          v: x[0],
          h: `<span class="dot" style="--c:${x[2]}"></span>`,
          why: means(x),
        })),
        ans: c[0],
      };
    },
    numWord: () => {
      const n = rnd(1, 10);
      if (Math.random() < 0.5)
        return {
          q: 'איך כותבים את המספר באנגלית?',
          html: eq(n),
          opts: numberOpts(n),
          ans: n,
        };
      return {
        q: 'איזה מספר זה?',
        say: NUMS[n],
        lang: 'en',
        html: `<div class="big en">${NUMS[n]}</div>`,
        opts: numberOpts(n, true),
        ans: n,
      };
    },
    numCount: () => {
      const n = rnd(1, 10),
        e = one(['🍎', '⭐', '🐞', '🎈', '🐟']);
      return {
        q: 'How many? כמה יש?',
        html: `<div class="emojis">${(e + ' ').repeat(n)}</div>`,
        opts: numberOpts(n),
        ans: n,
      };
    },

    // ---- Tanakh ----
    dayWhat: () =>
      askDay(
        (d) => [`מָה הָיָה בַּיּוֹם ${ORD[d]}?`, '📜'],
        (x) => [`${DAYS[x]!.e} ${DAYS[x]!.s}`, `זֶה הָיָה בַּיּוֹם ${ORD[x]}`],
      ),
    dayWhich: () =>
      askDay(
        (d) => [DAYS[d]!.which, DAYS[d]!.e],
        (x) => [`בַּיּוֹם ${ORD[x]}`, `בַּיּוֹם ${ORD[x]}: ${DAYS[x]!.s}`],
      ),
  },
  {
    set(gens, k: string, g: QGen) {
      if (k in gens) throw new Error(`generator "${k}" defined twice`);
      gens[k] = g;
      return true;
    },
  },
);
/* ===================== the topics defined here (their order is in subjects.ts) ===================== */
export const TOPICS: TopicsBy = {
  math: [
    merged({ id: 'addsub', gr: [2, 4], t: 'חיבור וחיסור', ic: '➕', d: 'עד 100, גם עם המרה' }, [
      { id: 'addsub', t: 'חיבור וחיסור', ic: '➕', learn: L_.addsub, g: ['add', 'sub'] },
      { id: 'carry', t: 'חיבור עם המרה', ic: '🔁', learn: L_.carry, g: ['carry'] },
    ]),
    {
      id: 'mul',
      gr: [3, 4],
      t: 'כפל וחילוק',
      ic: '✖️',
      d: 'קבוצות, לוח הכפל וחלוקה',
      learn: addTo(
        L_.mul!,
        `<div class="tip">➗ <b>חִלּוּק</b> הוּא חֲלֻקָּה שָׁוָה: 12 עוּגִיּוֹת בֵּין 3 יְלָדִים – כָּל אֶחָד מְקַבֵּל 4, כִּי <span class="eq">3 × 4 = 12</span>, וְלָכֵן <span class="eq">12 : 3 = 4</span>.</div>`,
      ),
      g: ['mul', 'groups', 'div'],
    },
    {
      id: 'numbers',
      gr: [2, 3],
      t: 'מספרים עד 100',
      ic: '💯',
      d: 'עשרות, יחידות, גדול וקטן',
      learn: addTo(
        L_.numbers!,
        `<div class="tip">👫 <b>זוּגִי</b>: אֶפְשָׁר לְסַדֵּר בְּזוּגוֹת בְּלִי שֶׁיִּשָּׁאֵר אֶחָד לְבַד – 2, 4, 6, 8, 10. <b>אִי־זוּגִי</b>: נִשְׁאָר אֶחָד – 1, 3, 5, 7, 9. מַסְתַּכְּלִים עַל סִפְרַת הָאֲחָדוֹת!</div>`,
      ),
      g: ['tens', 'cmp', 'count', 'ten', 'even'],
    },
  ],
  time: [{ id: 'clock', t: 'השעון', ic: '⏰', d: 'קוראים שעון', gr: [1, 5], learn: L_.clock, g: ['clock', 'clock2'] }],
  heb: [
    merged({ id: 'letters', gr: [1, 2], t: 'אותיות ומילים', ic: '📗', d: 'אלף־בית וקריאה' }, [
      { id: 'letters', t: 'האותיות', ic: '📗', learn: L_.letters, g: ['letter', 'order'] },
      { id: 'words', t: 'מילים ותמונות', ic: '🖼️', learn: L_.words, g: ['first', 'read'] },
    ]),
    { id: 'pos', gr: [3, 5], t: 'חלקי הדיבר', ic: '🧩', d: 'שם עצם, פועל, שם תואר', learn: L_.pos, g: ['pos'] },
    { id: 'comp', gr: [2, 3], t: 'הבנת הנקרא', ic: '📚', d: 'קוראים ועונים', learn: L_.comp, g: ['comp'] },
  ],
  eng: [
    {
      id: 'abc',
      gr: [1, 4],
      t: 'ABC',
      ic: '🅰️',
      d: 'האותיות באנגלית',
      learn: L_.abc,
      g: ['abcCase', 'abcHear', 'abcFirst'],
    },
    {
      id: 'vocab',
      gr: [1, 5],
      t: 'מילים',
      ic: '🐶',
      d: 'חיות, אוכל וחפצים',
      learn: L_.vocab,
      g: ['vPic', 'vHeb', 'vHear'],
    },
    merged({ id: 'colors', gr: [2, 3], t: 'צבעים ומספרים', ic: '🎨', d: 'Colors & Numbers' }, [
      { id: 'colors', t: 'צבעים', ic: '🎨', learn: L_.colors, g: ['colWord', 'colPick'] },
      { id: 'nums', t: 'מספרים', ic: '🔢', learn: L_.nums, g: ['numWord', 'numCount'] },
    ]),
  ],
  tanakh: [
    {
      id: 'creation',
      gr: [0, 5],
      t: 'בריאת העולם',
      ic: '🌍',
      d: 'שבעת ימי הבריאה',
      learn: L_.creation,
      g: ['dayWhat', 'dayWhich', 'creation_scenes'],
    },
  ],
};
