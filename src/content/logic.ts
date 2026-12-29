/** 🧠 Thinking and logic: patterns, a small sudoku, the odd one out and picture equations. */
import { numOpts, one, pick, rnd, shuffle } from '../util.ts';
import { spk } from './learn-pages.ts';
import { KSKILL } from './knowledge.ts';
import type { QGen, QOption, Question, Topic } from '../types.ts';
import { m } from './solution-steps.ts';

const emoOpts = (ans: string, others: string[]): QOption[] =>
  shuffle([ans, ...others]).map((v) => ({ v, l: v, emo: +!/^\d+$/.test(v) }));
const SETS = {
  fruit: ['🍎', '🍌', '🍇', '🍓', '🍉', '🍒', '🍐', '🍍'],
  veg: ['🥕', '🥦', '🌽', '🥒', '🍆', '🧅', '🥔'],
  pet: ['🐶', '🐱', '🐮', '🐷', '🐴', '🦁', '🐘', '🐰'],
  sea: ['🐟', '🐙', '🦀', '🐳', '🐬', '🦈', '🐠', '🦑'],
  ride: ['🚗', '🚌', '🚲', '🚂', '🚀', '🚁', '🛵', '🚜'],
  wear: ['👕', '👖', '👗', '🧦', '🧢', '👟', '🧤', '🧣'],
  ball: ['⚽', '🏀', '🎾', '🏈', '🏐', '🎱'],
  music: ['🎸', '🎹', '🥁', '🎺', '🎻', '🪗'],
  sweet: ['🍦', '🍩', '🍪', '🎂', '🍫', '🍭', '🧁'],
  shape: ['🔴', '🟦', '🔺', '⭐', '🟢', '🔶', '💜', '🟨'],
};
type SetId = keyof typeof SETS;
const SETNAME: Record<SetId, string> = {
  fruit: 'פֵּרוֹת',
  veg: 'יְרָקוֹת',
  pet: 'חַיּוֹת יַבָּשָׁה',
  sea: 'חַיּוֹת יָם',
  ride: 'כְּלֵי תַּחְבּוּרָה',
  wear: 'בְּגָדִים',
  ball: 'כַּדּוּרִים',
  music: 'כְּלֵי נְגִינָה',
  sweet: 'מַמְתַּקִּים',
  shape: 'צוּרוֹת',
};
/** Groups for "odd one out" (shapes are left out: a ball is round too). */
const GROUPS = (Object.keys(SETS) as SetId[]).filter((k) => k !== 'shape');
/** Sets that look alike: the hardest "odd one out" mixes these. */
const NEAR: [SetId, SetId][] = [
  ['fruit', 'veg'],
  ['pet', 'sea'],
  ['fruit', 'sweet'],
  ['ball', 'music'],
];

/* ---------- what comes next ---------- */
const UNITS = [
  [0, 1],
  [0, 1, 2],
  [0, 0, 1],
  [0, 1, 1],
  [0, 1, 2, 3],
  [0, 0, 1, 1],
];
const seq = (items: (string | number)[]) =>
  `<div class="seq">${items.map((x) => `<span>${x}</span>`).join('')}<span class="qm">❓</span></div>`;
const pattern: QGen = (l) => {
  if (l > 1 && Math.random() < 0.5) {
    const step = one(l === 2 ? [2, 5, 10] : [3, 4, 10, -2, -5]),
      a = step < 0 ? rnd(20, 40) : rnd(0, 10),
      xs = [0, 1, 2, 3].map((i) => a + i * step),
      ans = a + 4 * step;
    return {
      q: 'אֵיזֶה מִסְפָּר בָּא אַחַר כָּךְ?',
      say: 'אֵיזֶה מִסְפָּר בָּא אַחַר כָּךְ?',
      html: seq(xs),
      opts: numOpts(ans),
      ans,
      how: [
        `בְּכַמָּה גָּדֵל אוֹ קָטֵן הַמִּסְפָּר בְּכָל פַּעַם? ${m(`${step > 0 ? '+' : '−'}${Math.abs(step)}`)}`,
        m(`${xs[3]} ${step > 0 ? '+' : '−'} ${Math.abs(step)} = ${ans}`),
      ],
    };
  }
  const unit = one(UNITS.slice(0, l * 2)),
    pics = pick(SETS[one(Object.keys(SETS) as SetId[])], 4),
    len = unit.length * 2 + rnd(0, unit.length - 1),
    xs = Array.from({ length: len }, (_, i) => pics[unit[i % unit.length]!]!),
    ans = pics[unit[len % unit.length]!]!;
  return {
    q: 'מָה בָּא אַחַר כָּךְ?',
    say: 'מָה בָּא אַחַר כָּךְ?',
    html: seq(xs),
    opts: emoOpts(
      ans,
      pics.filter((p) => p !== ans),
    ),
    ans,
    how: ['אוֹמְרִים בְּקוֹל וּמְחַפְּשִׂים מָה חוֹזֵר שׁוּב וָשׁוּב.', `זֶה חוֹזֵר: ${unit.map((i) => pics[i]).join(' ')}`],
  };
};

/* ---------- 4×4 sudoku: every row, column and 2×2 box holds each sign once ---------- */
const BASE = [
  [0, 1, 2, 3],
  [2, 3, 0, 1],
  [1, 0, 3, 2],
  [3, 2, 1, 0],
];
/** A random full grid: shuffle rows inside each band, the bands, columns likewise, and maybe transpose. */
function grid() {
  const order = () =>
    shuffle([0, 1]).flatMap((band) => (Math.random() < 0.5 ? [band * 2, band * 2 + 1] : [band * 2 + 1, band * 2]));
  const r = order(),
    c = order(),
    g = r.map((i) => c.map((j) => BASE[i]![j]!));
  return Math.random() < 0.5 ? g : g.map((_, i) => g.map((row) => row[i]!));
}
/** The cells that share a row, column or box with cell `k` (0–15). */
const peers = (k: number) =>
  [...Array(16).keys()].filter((j) => {
    if (j === k) return false;
    const [r, c, R, C] = [k >> 2, k & 3, j >> 2, j & 3];
    return r === R || c === C || (r >> 1 === R >> 1 && c >> 1 === C >> 1);
  });
const sudoku: QGen = (l) => {
  const g = grid().flat(),
    signs = l === 2 ? ['1', '2', '3', '4'] : pick(SETS[l === 1 ? 'fruit' : 'shape'], 4),
    k = rnd(0, 15),
    hidden = new Set([k]);
  // hide more cells while the marked one can still be worked out from its row, column and box
  for (const j of shuffle([...Array(16).keys()])) {
    if (hidden.size > l * 3) break;
    if (j === k) continue;
    hidden.add(j);
    if (
      new Set(
        peers(k)
          .filter((p) => !hidden.has(p))
          .map((p) => g[p]),
      ).size < 3
    )
      hidden.delete(j);
  }
  const ans = signs[g[k]!]!;
  return {
    q: 'מָה חָסֵר בַּמִּשְׁבֶּצֶת עִם ❓?',
    say: 'מָה חָסֵר בַּמִּשְׁבֶּצֶת עִם סִימַן הַשְּׁאֵלָה?',
    html: `<div class="sudo">${g.map((v, j) => `<span${j === k ? ' class="qm"' : ''}>${j === k ? '❓' : hidden.has(j) ? '' : signs[v]}</span>`).join('')}</div><p class="hint">בְּכָל שׁוּרָה, טוּר וְרִבּוּעַ – כָּל סִימָן פַּעַם אַחַת</p>`,
    opts: emoOpts(
      ans,
      signs.filter((s) => s !== ans),
    ),
    ans,
    how: [
      'מִסְתַּכְּלִים עַל הַשּׁוּרָה, עַל הַטּוּר וְעַל הָרִבּוּעַ שֶׁל הַמִּשְׁבֶּצֶת.',
      `כְּבָר יֵשׁ שָׁם: ${signs.filter((s) => s !== ans).join(' ')}. מָה חָסֵר?`,
    ],
  };
};

/* ---------- the odd one out ---------- */
const odd: QGen = (_, l) => {
  if (Math.random() < (l - 3) / 12) {
    // numbers: all even but one, or all tens but one
    const tens = Math.random() < 0.5,
      ns = pick(tens ? [10, 20, 30, 40, 50, 60, 70, 80, 90] : [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], 3);
    let x: number;
    do x = tens ? rnd(11, 89) : rnd(1, 19);
    while (tens ? x % 10 === 0 : x % 2 === 0);
    const opts = shuffle([...ns, x]).map((v) => ({ v: String(v), l: v }));
    return {
      q: 'אֵיזֶה מִסְפָּר לֹא שַׁיָּךְ?',
      say: 'אֵיזֶה מִסְפָּר לֹא שַׁיָּךְ?',
      html: '',
      opts,
      ans: String(x),
      how: [
        tens ? 'מָה מְשֻׁתָּף? מִסְפָּרִים שֶׁנִּגְמָרִים בְּ־0 הֵם עֲשָׂרוֹת שְׁלֵמוֹת.' : 'מָה מְשֻׁתָּף? בּוֹדְקִים מִי זוּגִי וּמִי אִי־זוּגִי.',
        `${m(x)} ${tens ? 'לֹא נִגְמָר בְּ־0' : 'הוּא הָאִי־זוּגִי הַיָּחִיד'}`,
      ],
    };
  }
  // groups that are close to each other, more and more
  const [a, b] = Math.random() < (l - 1) / 9 ? shuffle(one(NEAR)) : pick(GROUPS, 2);
  const ans = one(SETS[b!]);
  return {
    q: 'מִי לֹא שַׁיָּךְ?',
    say: 'מִי לֹא שַׁיָּךְ לַקְּבוּצָה?',
    html: '',
    opts: emoOpts(ans, pick(SETS[a!], 3)),
    ans,
    how: [
      'אוֹמְרִים מָה כָּל אֶחָד, וּמְחַפְּשִׂים מָה מְשֻׁתָּף לִשְׁלוֹשָׁה.',
      `שְׁלוֹשָׁה הֵם ${SETNAME[a!]}, וְרַק ${ans} שַׁיָּךְ לִקְבוּצָה אַחֶרֶת: ${SETNAME[b!]}`,
    ],
  };
};

/* ---------- picture equations: each picture stands for a number ---------- */
const sym: QGen = (l) => {
  const [A, B, C] = pick(SETS[one(['fruit', 'sweet', 'ball'] as SetId[])], 3),
    a = rnd(1, 9),
    b = rnd(1, 9),
    c = rnd(1, 9);
  let lines: string[], ans: number, how: string[];
  if (l === 1) {
    const n = one([2, 3]);
    lines = [`${Array(n).fill(A).join(' + ')} = ${n * a}`, `${A} = ❓`];
    ans = a;
    how = [`${n} פְּעָמִים אוֹתוֹ מִסְפָּר הֵם ${m(n * a)}`, `${A} = ${m(a)}`];
  } else if (l === 2) {
    lines = [`${A} = ${a}`, `${A} + ${B} = ${a + b}`, `${B} = ❓`];
    ans = b;
    how = [`בִּמְקוֹם ${A} כּוֹתְבִים ${m(a)}`, `${m(`${a} + `)}${B} ${m(`= ${a + b}`)}`, `${B} = ${m(b)}`];
  } else {
    lines = [`${A} + ${A} = ${2 * a}`, `${A} + ${B} = ${a + b}`, `${B} + ${C} = ${b + c}`, `${C} = ❓`];
    ans = c;
    how = [
      `מֵהַשּׁוּרָה הָרִאשׁוֹנָה: ${A} = ${m(a)}`,
      `מֵהַשְּׁנִיָּה: ${B} = ${m(`${a + b} − ${a} = ${b}`)}`,
      `מֵהַשְּׁלִישִׁית: ${C} = ${m(`${b + c} − ${b} = ${c}`)}`,
    ];
  }
  return {
    q: 'כַּמָּה שָׁוֶה כָּל צִיּוּר?',
    say: 'כָּל צִיּוּר שָׁוֶה מִסְפָּר. כַּמָּה שָׁוֶה הַצִּיּוּר עִם סִימַן הַשְּׁאֵלָה?',
    html: `<div class="eqs">${lines.map((x) => `<div>${x}</div>`).join('')}</div>`,
    opts: numOpts(ans, 4, 1),
    ans,
    how,
  };
};

/* ---------- topics: a short "how to think" page with a worked example, then practice ---------- */
const TOPICS: [id: string, t: string, ic: string, d: string, gen: QGen, intro: string][] = [
  [
    'pattern',
    'סְדָרוֹת',
    '🚥',
    'מָה בָּא אַחַר כָּךְ?',
    pattern,
    '🔎 מְחַפְּשִׂים אֶת הַחֵלֶק שֶׁחוֹזֵר. כְּשֶׁמּוֹצְאִים אוֹתוֹ, יוֹדְעִים מָה יָבוֹא אַחַר כָּךְ. בְּמִסְפָּרִים בּוֹדְקִים בְּכַמָּה הֵם גְּדֵלִים אוֹ קְטֵנִים בְּכָל צַעַד.',
  ],
  [
    'sudoku',
    'סוּדוֹקוּ',
    '🔢',
    'כָּל סִימָן פַּעַם אַחַת',
    sudoku,
    '🧩 בַּלּוּחַ אַרְבַּע שׁוּרוֹת, אַרְבָּעָה טוּרִים וְאַרְבָּעָה רִבּוּעִים קְטַנִּים. בְּכָל אֶחָד מֵהֶם כָּל סִימָן מוֹפִיעַ פַּעַם אַחַת בִּלְבַד. בּוֹדְקִים מָה כְּבָר יֵשׁ בַּשּׁוּרָה, בַּטּוּר וּבָרִבּוּעַ – וּמָה שֶׁחָסֵר הוּא הַתְּשׁוּבָה.',
  ],
  [
    'odd',
    'מָה לֹא שַׁיָּךְ?',
    '🧐',
    'מוֹצְאִים אֶת הַשּׁוֹנֶה',
    odd,
    '👀 מִסְתַּכְּלִים עַל כֻּלָּם וְשׁוֹאֲלִים: מָה מְשֻׁתָּף לָהֶם? פֵּרוֹת? כְּלֵי רֶכֶב? חַיּוֹת יָם? מִי שֶׁלֹּא מַתְאִים לַקְּבוּצָה – הוּא הַתְּשׁוּבָה.',
  ],
  [
    'sym',
    'חִידוֹת צִיּוּרִים',
    '🍎',
    'כָּל צִיּוּר הוּא מִסְפָּר',
    sym,
    '🕵️ כָּל צִיּוּר שׁוֹמֵר מִסְפָּר סוֹדִי. מַתְחִילִים מֵהַשּׁוּרָה הַקַּלָּה בְּיוֹתֵר, מְגַלִּים מִסְפָּר אֶחָד – וְאִתּוֹ פּוֹתְרִים אֶת הַשּׁוּרָה הַבָּאָה.',
  ],
];
const SKILL: Record<string, string> = { pattern: 'סדרות', sudoku: 'סודוקו', odd: 'מה לא שייך', sym: 'חידות ציורים' };

/** A question that is all in its answers ("which does not belong?"): they are shown in a row. */
const choices = (q: Question) =>
  `<div class="emojis kpics kjoin">${(q.opts ?? []).map((o) => `<span class="kset">${o.h ?? o.l}</span>`).join('')}</div>`;
/** The learn page: the idea, then an example whose answer is revealed on a tap. */
const learn = (gen: QGen, intro: string) => (el: HTMLElement) => {
  const show = () => {
    const q = gen(1, 1),
      a = q.opts?.find((o) => o.v === q.ans);
    el.innerHTML = `<div class="tip">${intro} ${spk(intro.replace(/^\S+\s/, ''))}</div><h3>דֻּגְמָה: ${q.q}</h3>${q.html || choices(q)}
    <div class="center"><button class="btn2 alt" id="lgo">👀 מָה הַתְּשׁוּבָה?</button><button class="btn2" id="lnew" hidden>🔄 עוֹד דֻּגְמָה</button></div>`;
    el.querySelector<HTMLElement>('#lgo')!.onclick = (e) => {
      (e.currentTarget as HTMLElement).outerHTML = `<div class="big">${a?.l ?? q.ans}</div>`;
      el.querySelector<HTMLElement>('#lnew')!.hidden = false;
    };
    el.querySelector<HTMLElement>('#lnew')!.onclick = show;
  };
  show();
};

/** The thinking subject; its generators go into `gens` as logic_<topic>. */
/** The thinking topics; their generators go into `gens`. */
export const logicTopics = (gens: Record<string, QGen>): Topic[] =>
  TOPICS.map(([id, t, ic, d, gen, intro]) => {
    const g = `logic_${id}`;
    gens[g] = gen;
    KSKILL[g] = SKILL[id]!;
    return { id, t, ic, d, gr: GRADES[id] ?? [2, 5], learn: learn(gen, intro), g: [g] };
  });
/** School stages per thinking topic (the rest: grades 1–4). */
const GRADES: Record<string, [number, number]> = { odd: [0, 5], sudoku: [1, 5], pattern: [1, 5] };
