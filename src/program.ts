/** A program that leads the hero along a trail (content/coding.ts asks for one): what its blocks do, and the walk by it. */

/** Which way: 0 up the picture, and on with the clock. */
export type Way = 0 | 1 | 2 | 3;
export type Cell = readonly [x: number, y: number];
/** What a block does. Little children choose a side of the picture; older ones turn the hero, and walk ahead. */
export type Move = 'up' | 'right' | 'down' | 'left' | 'ahead' | 'turnRight' | 'turnLeft';
/** A block of the program; `id` is that of the block on the screen, which lights up in its turn. */
export type Step = { id?: string } & ({ do: Move } | { do: 'repeat'; times: number; steps: Step[] });
/** The trail, from where the hero stands to the treasure; the blocks there are, and how many of them may be used. */
export interface Trail {
  wide: number;
  high: number;
  cells: Cell[];
  way: Way;
  blocks: Step['do'][];
  most: number;
}
/** What the hero did at one block, and where they are after it. */
export interface Walked {
  id?: string;
  at: Cell;
  way: Way;
}

export const SIDES: Move[] = ['up', 'right', 'down', 'left'];
export const ahead = ([x, y]: Cell, way: Way): Cell => [x + [0, 1, 0, -1][way]!, y + [-1, 0, 1, 0][way]!];
export const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

/** The moves of a program, one after the other: what repeats is there again and again. */
export const moves = (steps: Step[]): { do: Move; id?: string }[] =>
  steps.flatMap((s) => (s.do === 'repeat' ? Array.from({ length: s.times }, () => moves(s.steps)).flat() : [s]));
/** Walks by the program: every move, until it is over, the treasure is found or the hero is off the trail. */
export function walk(steps: Step[], cells: Cell[], way: Way): { walked: Walked[]; end: 'there' | 'off' | 'short' } {
  const walked: Walked[] = [];
  let at = cells[0]!;
  for (const { do: move, id } of moves(steps)) {
    const side = SIDES.indexOf(move);
    if (side >= 0) way = side as Way;
    if (move.startsWith('turn')) way = ((way + (move === 'turnRight' ? 1 : 3)) % 4) as Way;
    else at = ahead(at, way);
    walked.push({ id, at, way });
    if (same(at, cells.at(-1)!)) return { walked, end: 'there' };
    if (!cells.some((c) => same(c, at))) return { walked, end: 'off' };
  }
  return { walked, end: 'short' };
}
/** How many blocks a program is made of. */
export const size = (steps: Step[]): number =>
  steps.reduce((n, s) => n + 1 + (s.do === 'repeat' ? size(s.steps) : 0), 0);

/** What a block says. */
export const NAMES: Record<Move, string> = {
  up: 'לְמַעְלָה',
  right: 'יָמִינָה',
  down: 'לְמַטָּה',
  left: 'שְׂמֹאלָה',
  ahead: 'קָדִימָה',
  turnRight: 'פּוֹנִים יָמִינָה',
  turnLeft: 'פּוֹנִים שְׂמֹאלָה',
};

/** The bench where a program is built (cabin/code-blocks.ts). */
export interface CodeBlocks {
  /** the program as it is now */
  program: () => Step[];
  light: (id?: string) => void;
  /** puts a new block after the one that was put or tapped last; into a loop, when the loop is still empty */
  add: (kind: Step['do']) => void;
  /** takes away the block that was put or tapped last */
  remove: () => void;
  close: () => void;
}
