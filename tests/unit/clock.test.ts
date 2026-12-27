// @vitest-environment happy-dom
/** 🕒 The clock: where its hands point, how a time is said, and which times each grade gets. */
import { beforeEach, describe, expect, it } from 'vitest';

await import('./quiet-app.ts');
const { newPlayer } = await import('./player.ts');
const { clockHow, clockSVG, fmt, randTime, timeSet, timeWords } = await import('../../src/content/clock.ts');

const draw = (h: number, m: number, num?: boolean) => {
  const el = document.createElement('div');
  el.innerHTML = clockSVG(h, m, num);
  return el;
};
/** Where a hand points, in degrees from 12, and how long it is. */
const hands = (h: number, m: number) =>
  [...draw(h, m).querySelectorAll('.hand')].map((l) => {
    const [x, y] = [Number(l.getAttribute('x2')) - 100, 100 - Number(l.getAttribute('y2'))];
    return [Math.round((Math.atan2(x, y) * 180) / Math.PI + 360) % 360, Math.round(Math.hypot(x, y))];
  });

describe('the drawing', () => {
  it.each([
    [12, 0, 0, 0],
    [3, 0, 90, 0],
    [6, 30, 195, 180],
    [9, 45, 292.5, 270],
    [11, 5, 332.5, 30],
  ])('%i:%i: the short hand shows the hour, the long one the minutes', (h, m, hour, minute) => {
    const [short, long] = hands(h, m);
    expect(Math.abs(short![0]! - hour)).toBeLessThanOrEqual(1);
    expect(Math.abs(long![0]! - minute)).toBeLessThanOrEqual(1);
    expect(short![1]).toBeLessThan(long![1]!);
  });
  it('the numbers stand around in their places, or are left out', () => {
    const at = [...draw(1, 0).querySelectorAll('text')].map((t) => [
      t.textContent,
      Math.round(Number(t.getAttribute('x'))),
      Math.round(Number(t.getAttribute('y')) - 7),
    ]);
    expect(at.map(([n]) => n)).toEqual(Array.from({ length: 12 }, (_, i) => String(i + 1)));
    expect([at[2], at[5], at[8], at[11]]).toEqual([
      ['3', 165, 100],
      ['6', 100, 165],
      ['9', 35, 100],
      ['12', 100, 35],
    ]);
    expect(draw(1, 0, false).querySelector('text')).toBeNull();
  });
  it('has a mark for every minute, a bold one every five', () => {
    const marks = [...draw(1, 0).querySelectorAll('line:not(.hand)')].map((l) => l.getAttribute('stroke-width'));
    expect(marks).toHaveLength(60);
    expect(marks.flatMap((w, i) => (w === '3' ? [i] : []))).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  });
});

it.each([
  [1, 0, '1:00', 'השעה אחת'],
  [4, 5, '4:05', 'ארבע ו־5 דקות'],
  [2, 15, '2:15', 'שתיים ורבע'],
  [12, 30, '12:30', 'שתים עשרה וחצי'],
  [2, 45, '2:45', 'רבע לשלוש'],
  [12, 45, '12:45', 'רבע לאחת'],
  [11, 29, '11:29', 'אחת עשרה ו־29 דקות'],
  [11, 31, '11:31', '29 דקות לשתים עשרה'],
  [12, 50, '12:50', '10 דקות לאחת'],
])('%i:%i is written and said right', (h, m, written, said) => {
  expect(fmt(h, m)).toBe(written);
  expect(timeWords(h, m)).toBe(said);
});

describe('times to read', () => {
  const minutes = (gr: number, l: number) => {
    newPlayer({ gr });
    const all = Array.from({ length: 600 }, () => randTime(l));
    expect(new Set(all.map(([h]) => h)).size).toBe(12);
    expect(all.every(([h]) => h >= 1 && h <= 12)).toBe(true);
    return [...new Set(all.map(([, m]) => m))].toSorted((a, b) => a - b);
  };
  const FIVES = Array.from({ length: 12 }, (_, i) => i * 5);
  it.each([
    [1, 10, [0]],
    [2, 1, [0]],
    [2, 10, [0, 15, 30, 45]],
    [3, 2, [0, 30]],
    [4, 1, [0]],
    [4, 2, [0, 30]],
    [4, 4, [0, 15, 30, 45]],
    [4, 6, FIVES],
  ])('stage %i, level %i', (gr, l, all) => expect(minutes(gr, l)).toEqual(all));
  it('from grade 3 any minute', () => expect(minutes(4, 8).some((m) => !FIVES.includes(m))).toBe(true));

  beforeEach(() => void newPlayer({ gr: 4 }));
  it.each([1, 2, 6])('level %i: four different times, the right one first', (l) => {
    for (let i = 0; i < 100; i++) {
      const ans = randTime(l),
        set = timeSet(l, ans);
      expect(set[0]).toEqual(ans);
      expect(new Set(set.map((t) => fmt(...t))).size).toBe(4);
      expect(set.every(([h, m]) => h >= 1 && h <= 12 && m >= 0 && m < 60)).toBe(true);
    }
  });
});

describe('how to read it', () => {
  const how = (h: number, m: number) => clockHow([h, m]).map((s) => s.replace(/<[^>]*>/g, ''));
  it.each<[number, number, string[]]>([
    [3, 0, ['המחוג הקצר מראה את השעה: הוא בדיוק על 3', 'המחוג הארוך על 12: שעה שלמה, 0 דקות', 'השעה היא 3:00']],
    [
      12,
      20,
      [
        'המחוג הקצר מראה את השעה: הוא עבר את 12 ועוד לא הגיע ל־1',
        'המחוג הארוך מראה את הדקות: הוא על 4, וכל מספר הוא 5 דקות: 20 דקות',
        'השעה היא 12:20',
      ],
    ],
    [
      7,
      13,
      ['המחוג הקצר מראה את השעה: הוא עבר את 7 ועוד לא הגיע ל־8', 'המחוג הארוך מראה את הדקות: 13 דקות', 'השעה היא 7:13'],
    ],
  ])('%i:%i', (h, m, steps) => expect(how(h, m)).toEqual(steps));
});
