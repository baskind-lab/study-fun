// @vitest-environment happy-dom
/** The 4×4 sudoku: a real sudoku, and the marked cell can be worked out from what is shown. */
import { expect, it } from 'vitest';

await import('./quiet-app.ts');
const { G_ } = await import('../../src/content/games.ts');

const box = (k: number) => ((k >> 3) << 1) | ((k & 3) >> 1);
it.each([1, 2, 3])('sudoku level %i', (l) => {
  for (let n = 0; n < 300; n++) {
    const q = G_.logic_sudoku!(l, l * 3),
      el = document.createElement('div');
    el.innerHTML = q.html!;
    const cells = [...el.querySelectorAll('.sudo span')].map((c) => c.textContent),
      k = cells.indexOf('❓');
    const shown = cells.map((v, j) => (j === k ? String(q.ans) : v));
    const peers = (j: number) =>
      [...Array(16).keys()].filter((i) => i !== j && (i >> 2 === j >> 2 || (i & 3) === (j & 3) || box(i) === box(j)));
    for (let j = 0; j < 16; j++) if (shown[j]) for (const i of peers(j)) expect(shown[i], q.html).not.toBe(shown[j]);
    expect(
      new Set(
        peers(k)
          .map((i) => cells[i])
          .filter(Boolean),
      ).size,
      q.html,
    ).toBe(3);
  }
});
