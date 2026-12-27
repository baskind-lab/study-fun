/** Building a tower of an exact height, from blocks whose numbers are their heights. */
import type { QGen, TopicsBy } from '../types.ts';
import { grow, rnd, tips } from '../util.ts';
import { GL } from '../progress.ts';
import { tip } from './early-years.ts';
import { G_ } from './games.ts';
import { partsOf } from './scales.ts';
import { m } from './solution-steps.ts';

/** Builds up to `goal`, which `n` of the blocks make; `sum`: the goal is written as this. */
function build(goal: number, n: number, sum = '', how: string[] = []) {
  const { parts, stock } = partsOf(goal, n, Math.ceil(goal / 14)); // a thinner block has no room for its number
  return {
    type: 'tower' as const,
    q: 'בּוֹנִים מִגְדָּל בְּדִיּוּק עַד הַדֶּגֶל!',
    say: 'בּוֹנִים מִגְדָּל בְּדִיּוּק עַד הַדֶּגֶל!',
    html: `<div class="q">גֹּבַהּ הַדֶּגֶל: ${m(sum || String(goal))}</div>`,
    ans: goal,
    tower: { goal, stock },
    how: [...how, 'מַתְחִילִים מִקֻּבִּיָּה גְּדוֹלָה, וּבוֹדְקִים כַּמָּה עוֹד חָסֵר עַד הַדֶּגֶל.', m(`${parts.join(' + ')} = ${goal}`)],
  };
}
const ktower: QGen = (l, level) => build(rnd(grow(level, 4, 7), grow(level, 6, 10)), l === 3 ? 3 : 2);
const tower: QGen = (l, level) => build(rnd(grow(level, 6, 25), grow(level, 10, 40)), l === 1 ? 2 : 3);
const towerMul: QGen = (l, level) => {
  const a = rnd(2, grow(level, 4, 9)),
    b = rnd(3, grow(level, 5, 10)),
    more = l === 3 ? rnd(2, 9) : 0,
    goal = a * b + more,
    sum = `${a} × ${b}${more ? ` + ${more}` : ''}`;
  return build(goal, l === 1 ? 2 : 3, sum, [`קֹדֶם מְחַשְּׁבִים אֶת גֹּבַהּ הַדֶּגֶל: ${m(`${sum} = ${goal}`)}`]);
};
Object.assign(G_, { ktower, tower, towerMul });
Object.assign(GL, { ktower: 'חיבור גבהים', tower: 'חיבור גבהים', towerMul: 'כפל וחיבור גבהים' });

export const TOPICS: TopicsBy = {
  math: [
    {
      id: 'ktower',
      t: 'בונים מגדל',
      ic: '🧱',
      d: 'עד הדגל בדיוק',
      gr: [0, 1],
      g: ['ktower'],
      learn: tip('הַמִּסְפָּר עַל הַקֻּבִּיָּה אוֹמֵר מָה הַגֹּבַהּ שֶׁלָּהּ. קֻבִּיָּה 2 וְעָלֶיהָ קֻבִּיָּה 3 – מִגְדָּל בְּגֹבַהּ 5.'),
    },
    {
      id: 'tower',
      t: 'בונים מגדל',
      ic: '🧱',
      d: 'עד הדגל בדיוק',
      gr: [2, 3],
      g: ['tower'],
      learn: tips(
        '🧱 המספר על הקובייה הוא <b>הגובה</b> שלה. גובה המגדל = סכום כל הקוביות: <b class="eq">3 + 5 = 8</b>.',
        'הקובייה מתנדנדת על החבל. משחררים אותה כשהיא בדיוק מעל המגדל, אחרת הוא ייפול!',
        '👆 גוררים את התמונה באצבע, כדי להסתכל על המגדל מכל צד.',
      ),
    },
    {
      id: 'towermul',
      t: 'מגדל וכפל',
      ic: '🧱',
      d: 'גובה 4 × 6',
      gr: [4, 5],
      g: ['towerMul'],
      learn: tips(
        '🧱 קודם מחשבים את גובה הדגל: <b class="eq">4 × 6 = 24</b>. אחר כך בוחרים קוביות שהסכום שלהן 24.',
        'הקובייה מתנדנדת על החבל. משחררים אותה כשהיא בדיוק מעל המגדל, אחרת הוא ייפול!',
      ),
    },
  ],
};
