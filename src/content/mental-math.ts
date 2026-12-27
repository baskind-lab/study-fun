/** Mental math: short sums to answer fast, ten levels from +10 to ×100. The "time challenge" makes it a one-minute race. */
import type { QGen, TopicsBy } from '../types.ts';
import { eq, numOpts, one, rnd } from '../util.ts';
import { G_ } from './games.ts';
import { GL } from '../progress.ts';

const sum = (m: number) => {
  const a = rnd(1, m - 1);
  return [a, rnd(1, m - a)] as const;
};
/** One sum at level l: [shown, answer]. */
const LEVEL: ((l: number) => [string, number])[] = [
  () => {
    const [a, b] = sum(10);
    return [`${a} + ${b}`, a + b];
  },
  () => {
    const a = rnd(2, 10),
      b = rnd(1, a);
    return [`${a} − ${b}`, a - b];
  },
  () => {
    const [a, b] = sum(20);
    return Math.random() < 0.5 ? [`${a} + ${b}`, a + b] : [`${a + b} − ${b}`, a];
  },
  () => {
    const [a, b] = sum(10);
    return Math.random() < 0.5 ? [`${a * 10} + ${b * 10}`, (a + b) * 10] : [`${(a + b) * 10} − ${b * 10}`, a * 10];
  },
  () => {
    const a = rnd(11, 89),
      b = rnd(2, 9);
    return Math.random() < 0.5 || a + b > 100 ? [`${a} − ${b}`, a - b] : [`${a} + ${b}`, a + b];
  },
  () => {
    const a = one([2, 5, 10]),
      b = rnd(1, 10);
    return [`${b} × ${a}`, a * b];
  },
  () => {
    const a = rnd(2, 10),
      b = rnd(2, 10);
    return [`${a} × ${b}`, a * b];
  },
  () => {
    const a = rnd(2, 10),
      b = rnd(2, 10);
    return [`${a * b} ÷ ${a}`, b];
  },
  () => {
    const a = rnd(2, 99),
      k = one([10, 100]);
    return Math.random() < 0.6 ? [`${a} × ${k}`, a * k] : [`${a * 10} ÷ 10`, a];
  },
  () => LEVEL[rnd(4, 8)]!(0),
];
const quick: QGen = (_, l) => {
  const [t, n] = LEVEL[l - 1]!(l);
  return { q: 'מהר – כמה זה?', html: eq(`${t} = ?`), opts: numOpts(n), ans: n };
};
Object.assign(G_, { quick });
GL.quick = 'חשבון בעל פה';

export const TOPICS: TopicsBy = {
  math: [
    {
      id: 'quick',
      t: 'חשבון בעל פה',
      ic: '⚡',
      d: 'מהר מהר – אתגר של דקה!',
      gr: [2, 5],
      g: ['quick'],
      learn: (el) => {
        el.innerHTML = `<div class="tip">⚡ <b>חשבון בעל פה</b> – פותרים בראש, בלי לכתוב.<br>💡 בחיבור מתחילים מהמספר הגדול: <b class="eq">8 + 3 → 9, 10, 11</b>.<br>💡 עשרות הן כמו יחידות: <b class="eq">30 + 40</b> זה כמו <b class="eq">3 + 4</b>, ומוסיפים אפס.<br>💡 כפול 10 – מוסיפים אפס בסוף: <b class="eq">7 × 10 = 70</b>.<br>💡 חילוק הוא כפל הפוך: <b class="eq">24 ÷ 6</b> – כמה פעמים 6 זה 24? ארבע!</div>
  <p class="center">אחרי המסלול היומי מחכה <b>⏱️ אתגר זמן</b>: כמה תספיקו בדקה אחת? 🏆</p>`;
      },
    },
  ],
};
