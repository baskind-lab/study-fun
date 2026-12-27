// The shortest program that leads along a trail: move after move, or one part of it in a loop. For the unit tests and the browser tests.
import { SIDES, size, type Move, type Step, type Trail } from '../../src/program.ts';

/** Every move along the trail, by the blocks there are. */
function moves({ cells, way, blocks }: Trail): Move[] {
  const all: Move[] = [];
  for (let i = 1; i < cells.length; i++) {
    const [dx, dy] = [cells[i]![0] - cells[i - 1]![0], cells[i]![1] - cells[i - 1]![1]],
      to = dx ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
    if (blocks.includes('ahead')) {
      if (to !== way) all.push((to - way + 4) % 4 === 1 ? 'turnRight' : 'turnLeft');
      all.push('ahead');
      way = to;
    } else all.push(SIDES[to]!);
  }
  return all;
}
/** The shortest of `list` written with loops, none inside another. After the treasure nothing matters: the last turn of a loop may be cut. */
export function shortest(trail: Trail): Step[] {
  const list = moves(trail),
    loops = trail.blocks.includes('repeat'),
    best: Step[][] = [[]]; // best[i]: for what is left when i moves are
  for (let left = 1; left <= list.length; left++) {
    const from = list.length - left;
    let pick: Step[] = [{ do: list[from]! }, ...best[left - 1]!];
    for (let long = 1; loops && long <= left; long++) {
      const part = list.slice(from, from + long),
        fits = (n: number) => part.every((m, i) => (list[from + n * long + i] ?? m) === m);
      for (let times = 2; times <= 5 && fits(times - 1) && (times - 1) * long < left; times++) {
        const after = best[Math.max(0, left - times * long)]!,
          whole: Step[] = [{ do: 'repeat', times, steps: part.map((m) => ({ do: m })) }, ...after];
        if (size(whole) < size(pick)) pick = whole;
      }
    }
    best.push(pick);
  }
  return best.at(-1)!;
}
