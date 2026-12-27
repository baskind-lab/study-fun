// @vitest-environment happy-dom
/** Coding: every question has a program that leads to the treasure, and the hero goes exactly where the program says. */
import { describe, expect, it } from 'vitest';
import { size, walk, type Cell, type Step } from '../../src/program.ts';
import { shortest } from './coding-answer.ts';

await import('./quiet-app.ts');
const { loadContent } = await import('../../src/content/knowledge.ts');
await loadContent();
const { ask } = await import('../../src/content/games.ts');

describe.each(['kcode', 'code'])('%s', (g) => {
  const asked = Array.from({ length: 1000 }, (_, seed) => ask(g, 1 + (seed % 10), seed).code!);
  it('the trail is one way, step after step, and all of it in the picture', () => {
    for (const { cells, wide, high } of asked) {
      expect(cells.length).toBeGreaterThan(2);
      expect(new Set(cells.map(String)).size).toBe(cells.length);
      for (const [i, [x, y]] of cells.entries()) {
        expect(x >= 0 && x < wide && y >= 0 && y < high).toBe(true);
        // whoever stands here has only the cell before and the cell after beside them
        const beside = cells.filter(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1).length;
        expect(beside).toBe(i && i < cells.length - 1 ? 2 : 1);
      }
    }
  });
  it('there is a program that fits', () => {
    for (const trail of asked) {
      const program = shortest(trail);
      expect(size(program), JSON.stringify(trail)).toBeLessThanOrEqual(trail.most);
      expect(walk(program, trail.cells, trail.way).end).toBe('there');
    }
  });
  it('where there is a loop it is needed: move after move is too long', () => {
    for (const trail of asked.filter((x) => x.blocks.includes('repeat')))
      expect(
        size(shortest({ ...trail, blocks: trail.blocks.filter((b) => b !== 'repeat') })),
        JSON.stringify(trail),
      ).toBeGreaterThan(trail.most);
  });
});

describe('the walk', () => {
  const L: Cell[] = [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ];
  it('ends at the treasure, off the trail, or where the program ends', () => {
    const there: Step[] = [
      { do: 'repeat', times: 2, steps: [{ do: 'ahead', id: 'a' }] },
      { do: 'turnRight', id: 'b' },
      { do: 'ahead', id: 'c' },
    ];
    const { walked, end } = walk(there, L, 1);
    expect(end).toBe('there');
    expect(walked.map((s) => s.id).join('')).toBe('aabc');
    expect(walked.at(-1)).toEqual({ id: 'c', at: [2, 1], way: 2 });
    expect(walk(there.slice(0, 2), L, 1).end).toBe('short');
    expect(walk([{ do: 'turnLeft' }, { do: 'ahead' }], L, 1)).toMatchObject({
      end: 'off',
      walked: [{ way: 0 }, { at: [0, -1] }],
    });
    expect(walk([], L, 1)).toEqual({ walked: [], end: 'short' });
  });
  it('a side of the picture is a side of the picture, whichever way the hero looks', () => {
    const { walked, end } = walk([{ do: 'right' }, { do: 'right' }, { do: 'down' }], L, 3);
    expect([end, ...walked.map((s) => s.way)]).toEqual(['there', 1, 1, 2]);
  });
  it('what is left of the program after the treasure is not walked', () => {
    expect(walk([{ do: 'repeat', times: 5, steps: [{ do: 'ahead' }] }], L.slice(0, 3), 1).walked).toHaveLength(2);
  });
});
