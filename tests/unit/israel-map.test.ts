// @vitest-environment happy-dom
/** The map of Israel: the sea is where the sea is, every place stands on its own ground, and a name is not on another. */
import { expect, it } from 'vitest';

await import('./quiet-app.ts');
const { L_ } = await import('../../src/content/learn-pages.ts');
await import('../../src/content/israel-map.ts');

const page = document.createElement('div');
L_.ilmap!(page);
const map = page.querySelector('svg')!;
type Point = [x: number, y: number];
/** Longitude and latitude, as the map draws them. */
const at = (lon: number, lat: number): Point => [(lon - 34.2) * 34, (33.4 - lat) * 40];
const shape = (el: Element) =>
  el
    .getAttribute('points')!
    .trim()
    .split(/\s+/)
    .map((p) => p.split(',').map(Number) as Point);
const inside = ([x, y]: Point, around: Point[]) =>
  around.reduce((odd, [x1, y1], i) => {
    const [x2, y2] = around.at(i - 1)!;
    return y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !odd : odd;
  }, false);
const water = (p: Point) => [...map.querySelectorAll('.sea')].some((s) => inside(p, shape(s)));
const land = shape(map.querySelector('.land')!);

it.each([
  ['the open sea west of Haifa', 34.2, 32.8, true],
  ['the sea off Tyre, in Lebanon', 34.9, 33.35, true],
  ['the sea off El Arish', 33.8, 31.4, true],
  ['the gulf of Eilat', 34.9, 29.4, true],
  ['Sinai', 33.9, 30.5, false],
  ['Sinai, by the border', 34.3, 30.2, false],
  ['Lebanon', 35.4, 33.35, false],
  ['Amman', 35.93, 31.95, false],
])('%s', (_, lon, lat, wet) => expect(water(at(lon, lat))).toBe(wet));

it('every town is on land, or right by its coast', () => {
  const dry = [...map.querySelectorAll('circle')].map((c): Point => [
    Number(c.getAttribute('cx')),
    Number(c.getAttribute('cy')),
  ]);
  expect(dry).toHaveLength(12);
  const near = ([x, y]: Point) =>
    [-2, 0, 2].flatMap((dx) => [-2, 0, 2].map((dy): Point => [x + dx, y + dy])).some((p) => inside(p, land));
  expect(dry.filter((p) => !near(p))).toEqual([]);
});
it('the Kinneret and the Dead Sea lie along the Jordan', () => {
  const [kinneret, dead] = [...map.querySelectorAll('.lake')].map(shape) as [Point[], Point[]],
    river = shape(map.querySelector('.river')!);
  expect(inside(at(35.59, 32.82), kinneret)).toBe(true);
  expect(inside(at(35.5, 31.5), dead)).toBe(true);
  expect(river.at(-1)).toEqual(dead[0]);
});
