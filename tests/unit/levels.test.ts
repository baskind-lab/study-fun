// @vitest-environment happy-dom
/** The level of each topic follows the child: where it starts, how it climbs and slips, and what it says on the way. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Player } from '../../src/types.ts';

await import('./quiet-app.ts');
const { newPlayer, played, saved } = await import('./player.ts');
const { grade } = await import('../../src/core.ts');
const { lvAdj, lvGet, lvPick, lvStep } = await import('../../src/levels.ts');
const { setGrade, topicsFor } = await import('../../src/grades.ts');
const { ask, keyOf } = await import('../../src/content/games.ts');
const { loadContent } = await import('../../src/content/knowledge.ts');
const { SUBJECTS } = await import('../../src/content/subjects.ts');

const KEY = 'math-addsub';
let p: Player;
beforeEach(() => {
  vi.runOnlyPendingTimers();
  p = newPlayer();
});

describe('the level', () => {
  it('starts higher in grades 3 and 4', () =>
    expect([0, 1, 2, 3, 4, 5].map((gr) => (newPlayer({ gr }), lvGet(KEY)))).toEqual([1, 1, 1, 1, 3, 5]));
  it('three right answers climb one, a mistake takes half back, and it stays within 1 to 10', () => {
    for (let i = 0; i < 3; i++) lvAdj(KEY, true);
    expect(Math.floor(lvGet(KEY))).toBe(2);
    lvAdj(KEY, false);
    expect(lvGet(KEY)).toBeCloseTo(1.52);
    p.lv = { [KEY]: 1.2 };
    lvAdj(KEY, false);
    expect(lvGet(KEY)).toBe(1);
    p.lv = { [KEY]: 10.9 };
    lvAdj(KEY, true);
    expect(lvGet(KEY)).toBe(10.99);
  });
  it('between two levels, asks sometimes from the higher one, and never above 10', () => {
    const asked = (x: number) => [...new Set(Array.from({ length: 200 }, () => lvPick(x)))].toSorted((a, b) => a - b);
    expect([asked(3), asked(3.5), asked(10.99)]).toEqual([[3], [3, 4], [10]]);
  });
  it('a parent moves it by whole levels, and it is saved', () => {
    p.lv = { [KEY]: 9.6 };
    lvStep(p, KEY, 1);
    lvStep(p, KEY, 1);
    expect(saved()!.lv![KEY]).toBe(10);
    p.lv = { [KEY]: 1.6 };
    lvStep(p, KEY, -1);
    expect(lvGet(KEY)).toBe(1);
  });
  it('is not told to the child; only a sticker, at level 5 of a topic', () => {
    const says = (key: string, from: number) => {
      document.querySelectorAll('.toast').forEach((x) => x.remove());
      p.lv = { [key]: from };
      lvAdj(key, true);
      vi.advanceTimersByTime(600);
      return document.querySelector('.toast')?.textContent ?? '';
    };
    expect(says(KEY, 2.9)).toBe('');
    expect(says(KEY, 4.9)).toContain('מדבקה');
    expect(says(KEY, 5.1)).toBe('');
    expect(says('balloons', 4.9)).toBe('');
  });
});

it('the average is of the last ten rounds, in one subject or all', () => {
  p.hist = [
    played('math-mul', 1, 0),
    ...Array.from({ length: 9 }, () => played('math-mul', 1, 80)),
    played('heb-read', 1, 55),
  ];
  expect([grade(p), grade(p, 'math'), grade(p, 'heb'), grade(p, 'eng')]).toEqual([78, 72, 55, null]);
});

/** Closed sets, such as the letters and the colours: there is nothing else to ask, only a harder way to. */
const CLOSED = ['kwrite', 'kscript'];
describe('the questions grow with the level', async () => {
  await loadContent();
  const topics = SUBJECTS.flatMap((s) => s.topics).filter((t) => !t.mix);
  it.each(topics.map((t) => [t.id, t] as const))('%s', (_, t) => {
    newPlayer({ gr: 5 });
    const asked = Array.from(
      { length: 10 },
      (__, i) =>
        new Set(
          Array.from({ length: 300 }, (___, n) => {
            const q = ask(t.g[n % t.g.length]!, i + 1, i * 1000 + n); // the same questions in every run
            return keyOf(q) + JSON.stringify((q.opts ?? []).map((o) => o.v).toSorted());
          }),
        ),
    );
    // on the scales and the tower the numbers are few, and the ways to build them many
    const enough = ask(t.g[0]!, 1).opts?.length ? 10 : 3;
    asked.forEach((qs, i) => expect(qs.size, `level ${i + 1}: enough for a round`).toBeGreaterThanOrEqual(enough));
    if (CLOSED.includes(t.id)) return;
    for (let i = 2; i < 10; i++)
      expect(
        [...asked[i]!].filter((q) => !asked[i - 2]!.has(q)).length,
        `level ${i + 1} has something new`,
      ).toBeGreaterThan(0);
    const share = [...asked[9]!].filter((q) => asked[0]!.has(q)).length / asked[9]!.size;
    expect(share, 'the last level is not the first').toBeLessThan(0.5);
  });
});

describe('the school stage', () => {
  const math = SUBJECTS.find((s) => s.id === 'math')!,
    ids = (gr?: number) => topicsFor(math, gr).map((t) => t.id);
  it('chooses the topics, without the mixed one', () => {
    const from = (gr: [number, number]) => ({ ...math, topics: [{ ...math.topics.find((t) => !t.mix)!, gr }] });
    expect([1, 2, 3, 4].map((gr) => topicsFor(from([2, 3]), gr).length)).toEqual([0, 1, 1, 0]);
    expect(topicsFor(math, 3).some((t) => t.mix)).toBe(false);
    expect(ids(0)).not.toContain('mul');
    expect(ids()).toEqual(ids(p.gr));
  });
  it('a topic that names no stage is for grades 1 to 4', () => {
    const { gr: _, ...t } = math.topics.find((x) => !x.mix)!;
    expect([1, 2, 5].map((gr) => topicsFor({ ...math, topics: [t] }, gr).length)).toEqual([0, 1, 1]);
  });
  it('changing it draws a new daily path, and is saved', () => {
    p.path = { d: '2026-12-24', stops: [] };
    setGrade(p, 1);
    expect(p.path).toBeUndefined();
    expect(saved()!.gr).toBe(1);
  });
});
