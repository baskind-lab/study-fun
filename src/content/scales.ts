/** Weighing on real scales: as many apples, weights that make a sum, a missing number, and equal groups. */
import type { QGen, Question, TopicsBy } from '../types.ts';
import { grow, numOpts, one, pick, rnd, shuffle, tips } from '../util.ts';
import { type Load, openScales } from '../cabin/scales.ts';
import { GL } from '../progress.ts';
import { tip } from './early-years.ts';
import { G_ } from './games.ts';
import { onButtons } from './learn-pages.ts';
import { m, oneByOne, solve } from './solution-steps.ts';

const sack = (v: number, text = String(v)): Load => ({ v, sack: text }),
  weights = (ns: number[]): Load[] => ns.map((v) => ({ v })),
  apples = (n: number): Load[] => Array.from({ length: n }, () => ({ v: 1, pic: '🍎' }));
const sum = (t: string) => `<div class="q">${m(t)}</div>`;
/** The question; read out as it is written. */
const asked = (q: string, ans: number, weigh: NonNullable<Question['weigh']>, how: string[], html = ''): Question => ({
  type: 'weigh',
  q,
  say: q,
  html,
  ans,
  weigh,
  how,
});

/** `n` different numbers (from `least` up) that make `goal` together, and two more to choose from. */
export function partsOf(goal: number, n: number, least = 1) {
  let parts: number[];
  do {
    const cuts = pick([...Array(goal - 1).keys()], n - 1)
      .map((x) => x + 1)
      .toSorted((a, b) => a - b);
    parts = [...cuts, goal].map((x, i) => x - (cuts[i - 1] ?? 0));
  } while (new Set(parts).size < n || Math.min(...parts) < least);
  const more = [...Array(goal - least).keys()].map((x) => x + least).filter((x) => !parts.includes(x));
  return { parts, stock: shuffle([...parts, ...pick(more, 2)]) };
}
/** A sack, and weights of which `n` make it together. */
function makeUp(goal: number, n: number): Question {
  const { parts, stock } = partsOf(goal, n);
  return asked('אֵילוּ מִשְׁקוֹלוֹת שׁוֹקְלוֹת בְּיַחַד כְּמוֹ הַשַּׂק?', goal, { left: [], right: [sack(goal)], stock: weights(stock) }, [
    `בַּשַּׂק יֵשׁ ${m(goal)}. מַתְחִילִים מִמִּשְׁקֹלֶת אַחַת, וּבוֹדְקִים כַּמָּה עוֹד חָסֵר.`,
    m(`${parts.join(' + ')} = ${goal}`),
  ]);
}
const kscale: QGen = (l, level) => {
  if (l === 3) return makeUp(rnd(level - 3, level), 2);
  const n = rnd(grow(level, 2, 6), grow(level, 5, 9)),
    there = l === 1 ? 0 : rnd(1, Math.min(3, n - 1));
  return asked(
    'כַּמָּה תַּפּוּחִים צָרִיךְ לָשִׂים, כְּדֵי שֶׁהַמֹּאזְנַיִם יִהְיוּ יְשָׁרִים?',
    n,
    { left: apples(there), right: apples(n), stock: apples(n - there + 2) },
    ['סוֹפְרִים אֶת הַתַּפּוּחִים בַּצַּד הַשֵּׁנִי, וְשָׂמִים אוֹתוֹ מִסְפָּר.', oneByOne(n)],
  );
};
const scale: QGen = (l, level) => {
  const goal = rnd(grow(level, 6, 30), grow(level, 10, 60));
  if (Math.random() < 0.5) return makeUp(goal, l === 3 ? 3 : 2);
  const a = rnd(1, goal - 1),
    ans = goal - a;
  return asked(
    'מָה חָסֵר, כְּדֵי שֶׁהַמֹּאזְנַיִם יִהְיוּ יְשָׁרִים?',
    ans,
    { left: weights([a]), right: [sack(goal)], stock: weights(numOpts(ans, 4, 1).map((o) => Number(o.v))) },
    [`בִּשְׁנֵי הַצְּדָדִים צָרִיךְ לִהְיוֹת ${m(goal)}. יֵשׁ כְּבָר ${m(a)}, וְחָסֵר:`, ...solve(goal, '−', a).slice(-1)],
    sum(`${a} + ? = ${goal}`),
  );
};
const TIMES = { 2: 'שְׁתֵּי', 3: 'שָׁלוֹשׁ', 4: 'אַרְבַּע', 5: 'חָמֵשׁ' };
/** `n` equal weights at every tap; harder, something is there already, or two sacks. */
const scaleMul: QGen = (l, level) => {
  const n = one([2, 3, 4, 5] as const),
    ans = rnd(grow(level, 2, 5), grow(level, 6, 12)),
    there = l === 1 ? 0 : rnd(1, 9),
    all = n * ans,
    goal = all + there,
    first = l === 3 ? rnd(1, goal - 1) : 0;
  return asked(
    `בְּכָל לְחִיצָה נוֹפְלוֹת ${TIMES[n]} מִשְׁקוֹלוֹת שָׁווֹת. אֵיזוֹ מִשְׁקֹלֶת מַתְאִימָה?`,
    ans,
    {
      left: there ? weights([there]) : [],
      right: first ? [sack(first), sack(goal - first)] : [sack(goal)],
      stock: weights(numOpts(ans, 4, 1).map((o) => Number(o.v))),
      times: n,
    },
    [
      ...(first ? [`קֹדֶם מְחַבְּרִים אֶת הַשַּׂקִּים: ${m(`${first} + ${goal - first} = ${goal}`)}`] : []),
      ...(there ? [`מוֹרִידִים אֶת מָה שֶׁכְּבָר יֵשׁ: ${m(`${goal} − ${there} = ${all}`)}`] : []),
      `מְחַלְּקִים לְ־${n} חֲלָקִים שָׁוִים: ${m(`${all} : ${n} = ${ans}`)}`,
    ],
    sum(`${n} × ?${there ? ` + ${there}` : ''} = ${first ? `${first} + ${goal - first}` : goal}`),
  );
};
Object.assign(G_, { kscale, scale, scaleMul });
Object.assign(GL, { kscale: 'שקילה וספירה', scale: 'שוויון במאזניים', scaleMul: 'משוואות במאזניים' });

/** Scales to play with, a weight at a time on either side. */
const lab = (el: HTMLElement) => {
  const sides: [Load[], Load[]] = [weights([5]), weights([3])];
  el.insertAdjacentHTML(
    'beforeend',
    `<h3>🧪 שׁוֹקְלִים בְּעַצְמֵנוּ</h3><canvas class="scales" aria-hidden="true"></canvas><div class="big eq" dir="ltr" aria-live="polite"></div>
<div class="lab" dir="ltr">${[0, 1].map((i) => `<div class="step">${[1, 5].map((v) => `<button data-x="${i}${v}" aria-label="${v} ${i ? 'בצד ימין' : 'בצד שמאל'}">${v}</button>`).join('')}<button data-x="${i}-" aria-label="${i ? 'מנקים את צד ימין' : 'מנקים את צד שמאל'}">🧹</button></div>`).join('')}</div>`,
  );
  const canvas = el.querySelector('canvas')!,
    line = el.querySelector('.big.eq[dir]')!;
  let show: Awaited<ReturnType<typeof openScales>> | undefined;
  function draw() {
    const [a, b] = sides.map((s) => s.reduce((sum, { v }) => sum + v, 0)) as [number, number];
    line.textContent = `${a} ${a < b ? '<' : a > b ? '>' : '='} ${b}`;
    show?.(...sides);
  }
  onButtons(el, ([i, v]) => {
    const side = sides[Number(i)]!;
    if (v === '-') side.length = 0;
    else if (side.length < 8) side.push({ v: Number(v) });
    draw();
  });
  draw();
  void openScales(canvas).then((s) => {
    show = s;
    draw();
  });
};
const learn = (explain: (el: HTMLElement) => void) => (el: HTMLElement) => {
  explain(el);
  lab(el);
};
export const TOPICS: TopicsBy = {
  math: [
    {
      id: 'kscale',
      t: 'מאזניים',
      ic: '⚖️',
      d: 'שוקלים עד ששווה',
      gr: [0, 1],
      g: ['kscale'],
      learn: learn(tip('הַצַּד הַכָּבֵד יוֹרֵד, וְהַצַּד הַקַּל עוֹלֶה. כְּשֶׁשְּׁנֵי הַצְּדָדִים שָׁוִים – הַמֹּאזְנַיִם יְשָׁרִים.')),
    },
    {
      id: 'balance',
      t: 'מאזניים',
      ic: '⚖️',
      d: 'שווה בשני הצדדים',
      gr: [2, 3],
      g: ['scale', 'balance'],
      learn: learn(
        tips(
          '⚖️ הַסִּימָן <b class="eq">=</b> אוֹמֵר: בִּשְׁנֵי הַצְּדָדִים יֵשׁ אוֹתוֹ דָּבָר. כְּמוֹ מֹאזְנַיִם יְשָׁרִים.',
          'קֹדֶם מְחַשְּׁבִים אֶת הַצַּד שֶׁיּוֹדְעִים, וְאָז מַשְׁלִימִים אֶת הַצַּד הַשֵּׁנִי לְאוֹתוֹ מִסְפָּר.',
        ),
      ),
    },
    {
      id: 'scalemul',
      t: 'משוואות במאזניים',
      ic: '⚖️',
      d: '3 × ? = 12',
      gr: [4, 5],
      g: ['scaleMul'],
      learn: learn(
        tips(
          '⚖️ <b>משוואה</b> היא מאזניים ישרים: מה שמשמאל לסימן <b class="eq">=</b> שווה למה שמימין לו.',
          'ב־<b class="eq">3 × ? + 2 = 14</b> קודם מורידים 2 משני הצדדים: <b class="eq">3 × ? = 12</b>. אחר כך מחלקים ל־3: <b class="eq">12 : 3 = 4</b>.',
        ),
      ),
    },
  ],
};
