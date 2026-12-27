/** 🧩 Coding: a program made of blocks leads the hero along the trail to the treasure. What moves the blocks is cabin/code-blocks.ts. */
import type { Question, QGen, TopicsBy } from '../types.ts';
import { ahead, moves, NAMES, SIDES, size, type Cell, type Move, type Step, type Way } from '../program.ts';
import { GL } from '../progress.ts';
import { one, rnd, shuffle, tips } from '../util.ts';
import { tip } from './early-years.ts';
import { G_ } from './games.ts';

/* ---------------- making a trail ---------------- */
const WIDEST = 5;
const go = (n: number, move: Move = 'ahead'): Step[] => Array.from({ length: n }, () => ({ do: move }));
/** The trail that a program walks, moved into the picture; none when it is too big, or passes by a place where it has been. */
function trailOf(steps: Step[], way: Way): { cells: Cell[]; wide: number; high: number } | undefined {
  const cells: Cell[] = [[0, 0]];
  let at: Cell = [0, 0],
    now = way;
  for (const { do: move } of moves(steps)) {
    const side = SIDES.indexOf(move);
    if (side >= 0) now = side as Way;
    if (move.startsWith('turn')) {
      now = ((now + (move === 'turnRight' ? 1 : 3)) % 4) as Way;
      continue;
    }
    at = ahead(at, now);
    // beside an older part of the trail there would be a shorter way
    if (cells.slice(0, -1).some((c) => Math.abs(c[0] - at[0]) + Math.abs(c[1] - at[1]) < 2)) return;
    cells.push(at);
  }
  const [xs, ys] = [cells.map((c) => c[0]), cells.map((c) => c[1])],
    [left, top] = [Math.min(...xs), Math.min(...ys)],
    [wide, high] = [Math.max(...xs) - left + 1, Math.max(...ys) - top + 1];
  if (wide > WIDEST || high > 4) return;
  return { cells: cells.map(([x, y]) => [x - left, y - top]), wide, high };
}
/** Straight parts, each to another side than the one before. */
function byside(parts: number, longest: number): Step[] {
  let last = rnd(0, 3);
  return Array.from({ length: parts }, () => {
    last = (last + one([1, 3])) % 4;
    return go(rnd(1, longest), SIDES[last]);
  }).flat();
}
const turn = (): Step => ({ do: one(['turnRight', 'turnLeft']) });
const other = (t: Step): Step => ({ do: t.do === 'turnRight' ? 'turnLeft' : 'turnRight' });
const again = (times: number, steps: Step[]): Step => ({ do: 'repeat', times, steps });
/** Straight parts with a turn between them. */
const turning = (parts: number, longest: number): Step[] =>
  Array.from({ length: parts }, (_, i) => [...(i ? [turn()] : []), ...go(rnd(1, longest))]).flat();
/** Stairs: the same few moves, again and again. */
function stairs(times: number, first: number, then: number): Step {
  const t = turn();
  return again(times, [...go(first), t, ...go(then), other(t)]);
}

const told = (steps: Step[]): string =>
  steps.map((s) => (s.do === 'repeat' ? `חוֹזְרִים ${s.times} פְּעָמִים עַל: ${told(s.steps)}` : NAMES[s.do])).join(', ');

/** A question whose answer is a program that `make` thinks of; `blocks`: what there is to build with. */
function asked(make: () => Step[], blocks: Step['do'][], text: string, hint: string): Question {
  for (;;) {
    const program = make(),
      way: Way = blocks.includes('ahead') ? (rnd(0, 3) as Way) : 1,
      trail = trailOf(program, way),
      loops = program.some((s) => s.do === 'repeat');
    if (!trail || trail.cells.length < 3) continue;
    if (loops && moves(program).length < size(program) + 2) continue; // move after move would do
    return {
      type: 'code',
      q: text,
      say: text,
      ans: trail.cells.join(' '),
      // with a loop, only one block to spare: the long way does not fit
      code: { ...trail, way, blocks, most: loops ? size(program) + 1 : 20 },
      how: [hint, `${told(program)}.`],
    };
  }
}
const GO = 'בּוֹנִים תׇּכְנִית שֶׁמּוֹבִילָה אֶל הָאוֹצָר!',
  LOOP = 'בּוֹנִים תׇּכְנִית קְצָרָה אֶל הָאוֹצָר. מָה חוֹזֵר עַל עַצְמוֹ?',
  FOLLOW = 'הוֹלְכִים עִם הָאֶצְבַּע עַל הַשְּׁבִיל, וּבְכׇל צַעַד מוֹסִיפִים בְּלוֹק אֶחָד.',
  AGAIN = 'מְחַפְּשִׂים בַּשְּׁבִיל חֵלֶק שֶׁחוֹזֵר, וּבוֹנִים אוֹתוֹ פַּעַם אַחַת בְּתוֹךְ בְּלוֹק הַחֲזָרָה. כְּדֵי לְהַמְשִׁיךְ אַחֲרֶיהָ, לוֹחֲצִים עָלֶיהָ.';
const kcode: QGen = (_, level) =>
  level < 8
    ? asked(() => byside(level < 3 ? 1 : level < 6 ? 2 : 3, level < 3 ? 4 : level < 4 ? 2 : 3), SIDES, GO, FOLLOW)
    : asked(
        () => [
          again(rnd(2, 3), shuffle([go(1, one(['up', 'down'])), go(rnd(1, 2), one(['left', 'right']))]).flat()),
          ...(level > 8 ? go(rnd(1, 2), one(SIDES)) : []),
        ],
        [...SIDES, 'repeat'],
        LOOP,
        AGAIN,
      );
const TURNS: Step['do'][] = ['ahead', 'turnRight', 'turnLeft'];
const code: QGen = (_, level) => {
  if (level < 4) return asked(() => turning(level === 1 ? 2 : 3, 3), TURNS, GO, FOLLOW);
  const row = () => again(rnd(3, 4), go(1)),
    make = () =>
      level < 5
        ? [row(), turn(), ...go(rnd(1, 2))]
        : level < 6
          ? [row(), turn(), row()]
          : level < 8
            ? [stairs(rnd(2, 3), rnd(1, 2), 1), ...(level > 6 ? go(1) : [])]
            : level < 10
              ? [...go(rnd(0, 1)), stairs(rnd(2, 3), rnd(1, 2), rnd(1, 2)), ...go(rnd(0, 1))]
              : [again(rnd(2, 3), go(1)), turn(), stairs(2, rnd(1, 2), rnd(1, 2))];
  return asked(make, [...TURNS, 'repeat'], LOOP, AGAIN);
};
Object.assign(G_, { kcode, code });
Object.assign(GL, { kcode: 'תוכנית צעד אחר צעד', code: 'תכנות: פניות וחזרות' });

/** Few in a round: every one is thought out, built and tried. */
const n = 5;
export const TOPICS: TopicsBy = {
  logic: [
    {
      id: 'kcode',
      t: 'תִּכְנוּת בִּבְלוֹקִים',
      ic: '🧩',
      d: 'מוֹבִילִים אֶל הָאוֹצָר',
      gr: [0, 1],
      g: ['kcode'],
      n,
      learn: tip('כׇּל בְּלוֹק הוּא צַעַד אֶחָד. לוֹחֲצִים עַל הַבְּלוֹקִים לְפִי הַסֵּדֶר, וְאָז עַל "הַפְעָלָה" – וְהֶחָבֵר הוֹלֵךְ בַּשְּׁבִיל אֶל הָאוֹצָר!'),
    },
    {
      id: 'code',
      t: 'תִּכְנוּת בִּבְלוֹקִים',
      ic: '🧩',
      d: 'מוֹבִילִים אֶל הָאוֹצָר',
      gr: [2, 5],
      g: ['code'],
      n,
      learn: tips(
        '🧩 תׇּכְנִית הִיא רְשִׁימַת הוֹרָאוֹת, וְהַמַּחְשֵׁב מְבַצֵּעַ אוֹתָן לְפִי הַסֵּדֶר – מִלְמַעְלָה לְמַטָּה.',
        '↪️ "פּוֹנִים יָמִינָה" רַק מְסוֹבֵב אֶת הֶחָבֵר בַּמָּקוֹם. הַחֵץ שֶׁלְּיָדוֹ מַרְאֶה לְאָן הוּא יֵלֵךְ בַּ"קָדִימָה" הַבָּא.',
        '🔁 בְּתוֹךְ "חוֹזְרִים" שָׂמִים מָה שֶׁקּוֹרֶה שׁוּב וָשׁוּב. כָּכָה תׇּכְנִית קְצָרָה עוֹשָׂה הַרְבֵּה! כְּדֵי לְהַמְשִׁיךְ אַחֲרֵי הַחֲזָרָה, לוֹחֲצִים עָלֶיהָ.',
        '🐞 הִגַּעְתֶּם לְמָקוֹם אַחֵר? מְחַפְּשִׂים אֵיזֶה בְּלוֹק טָעָה וּמְתַקְּנִים רַק אוֹתוֹ. לָזֶה קוֹרְאִים "דִּיבָּאג".',
      ),
    },
  ],
};
