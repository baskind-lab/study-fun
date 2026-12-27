// @vitest-environment happy-dom
/** The small helpers: dates over a change of the clock, chance, answer options, and safe text. */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { addTo, esc, forLevel, numOpts, one, others, pick, rnd, season, seeded, shake, shuffle, tips, today, wordOpts } =
  await import('../../src/util.ts');

const times = <T>(n: number, f: () => T) => Array.from({ length: n }, f),
  sorted = (a: readonly number[]) => a.toSorted((x, y) => x - y);

describe('yesterday, also when the clock changes in the night', () => {
  const zone = process.env.TZ;
  beforeAll(() => void (process.env.TZ = 'Asia/Jerusalem'));
  afterAll(() => {
    if (zone) process.env.TZ = zone;
    else delete process.env.TZ;
    vi.setSystemTime(new Date().setHours(12));
  });
  it.each([
    ['an ordinary day', [2026, 11, 24, 0, 5], '2026-12-24', '2026-12-23'],
    ['a day of 25 hours', [2026, 9, 25, 23, 30], '2026-10-25', '2026-10-24'],
    ['after a day of 23 hours', [2026, 2, 28, 0, 30], '2026-03-28', '2026-03-27'],
    ['the first of the year', [2027, 0, 1, 9, 0], '2027-01-01', '2026-12-31'],
  ] as const)('%s', (_, at, now, before) => {
    vi.setSystemTime(new Date(...(at as unknown as [number, number])));
    expect([today(), today(1)]).toEqual([now, before]);
  });
});

describe('chance', () => {
  it('a random number is any of the range, its ends included', () =>
    expect(sorted([...new Set(times(300, () => rnd(2, 5)))])).toEqual([2, 3, 4, 5]));
  it('shuffling keeps everything, leaves the list alone, and any item may come first', () => {
    const list = [1, 2, 3, 4];
    expect(sorted(shuffle(list))).toEqual(list);
    expect(sorted([...new Set(times(300, () => shuffle(list)[0]!))])).toEqual(list);
    expect(sorted([...new Set(times(300, () => shuffle(list)[3]!))])).toEqual(list);
    expect(list).toEqual([1, 2, 3, 4]);
  });
  it('picks different items, and never the one that is not wanted', () => {
    for (let i = 0; i < 50; i++) {
      expect(new Set(pick([1, 2, 3, 4], 3)).size).toBe(3);
      expect(sorted(others([1, 2, 3, 4], 2))).toEqual([1, 3, 4]);
      expect([1, 3]).toContain(others([1, 2, 3], 2, 1)[0]);
      expect([7, 8]).toContain(one([7, 8]));
    }
  });
  it('a seed always gives the same row, spread over 0 to 1', () => {
    const row = (seed: number) => {
      const next = seeded(seed);
      return times(1000, next);
    };
    expect(row(7)).toEqual(row(7));
    expect(row(7)[0]).not.toBe(row(8)[0]);
    expect(Math.min(...row(-1))).toBeGreaterThanOrEqual(0);
    expect(Math.max(...row(-1))).toBeLessThan(1);
    expect(row(7).reduce((a, b) => a + b) / 1000).toBeCloseTo(0.5, 1);
  });
});

describe('what suits a level, of a list from the easy to the hard', () => {
  const list = Array.from({ length: 40 }, (_, i) => i);
  it('goes from the first half to the last, a little with every level', () => {
    expect(forLevel(list, 1)).toEqual(list.slice(0, 20));
    expect(forLevel(list, 10)).toEqual(list.slice(20));
    for (let level = 2; level <= 10; level++) {
      expect(forLevel(list, level)).toHaveLength(20);
      expect(forLevel(list, level)[0]).toBeGreaterThan(forLevel(list, level - 1)[0]!);
    }
  });
  it('is never too short for a round', () => {
    expect(forLevel(list.slice(0, 16), 1)).toHaveLength(12);
    expect(forLevel(list.slice(0, 5), 10)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('answer options', () => {
  it.each([
    [0, 4, 0],
    [1, 4, 0],
    [1, 4, 1],
    [50, 4, 0],
    [200, 3, 0],
  ])('around %i: %i different numbers, near it, on both sides, and not below %i', (ans, n, min) => {
    const seen = times(200, () => numOpts(ans, n, min).map((o) => o.v as number));
    for (const opts of seen) {
      expect(new Set(opts).size).toBe(n);
      expect(opts).toContain(ans);
      expect(Math.min(...opts)).toBeGreaterThanOrEqual(min);
      expect(Math.max(...opts.map((v) => Math.abs(v - ans)))).toBeLessThanOrEqual(Math.max(3, Math.round(ans * 0.3)));
    }
    const all = seen.flat();
    expect(Math.max(...all)).toBeGreaterThan(ans);
    if (ans > min) expect(Math.min(...all)).toBeLessThan(ans);
    if (ans < 5) expect(all).toContain(min); // the lowest is allowed too
  });
  it('of words: the answer and 3 different wrong ones, each in its turn', () => {
    const wrong = ['רותי', 'יוסי', 'תמר', 'נועם'],
      seen = times(100, () => wordOpts('דני', wrong).map((o) => o.v));
    for (const v of seen) {
      expect(new Set(v).size).toBe(4);
      expect(v).toContain('דני');
    }
    expect(new Set(seen.flat())).toEqual(new Set(['דני', ...wrong]));
    expect(wordOpts('דני', wrong, { en: 1 })[0]).toMatchObject({ w: 1, en: 1 });
  });
});

it('text goes into the page as text', () =>
  expect(esc(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;'));

it('a learn page: tips one under the other, and more lines after them', () => {
  const el = document.createElement('div');
  addTo(tips('א', 'ב'), '<p>ג</p>')(el);
  expect(el.innerHTML).toBe('<div class="tip">א</div><div class="tip">ב</div><p>ג</p>');
});
it('an element shakes again each time', () => {
  const el = document.createElement('div'),
    remove = vi.spyOn(el.classList, 'remove');
  shake(el);
  shake(el);
  expect(remove).toHaveBeenCalledWith('shk');
  expect(el.className).toBe('shk');
});
it('the seasons change in December, March, June and September', () =>
  expect(
    Array.from({ length: 12 }, (_, m) => season(new Date(2026, m, 1))[0]! + season(new Date(2026, m, 1))[1]!),
  ).toEqual(['wi', 'wi', 'sp', 'sp', 'sp', 'su', 'su', 'su', 'au', 'au', 'au', 'wi']));
