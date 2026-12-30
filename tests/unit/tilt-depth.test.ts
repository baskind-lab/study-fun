// @vitest-environment happy-dom
import { beforeEach, expect, it } from 'vitest';

await import('./quiet-app.ts');
const { S } = await import('../../src/core.ts');
document.body.insertAdjacentHTML('afterbegin', '<div id="bg"></div>');
const { lean } = await import('../../src/cabin/tilt-depth.ts');

const wall = document.getElementById('bg')!,
  plumb = () => document.getElementById('app')!.style.getPropertyValue('--plumb');
beforeEach(() => {
  S.a11y = {};
  lean(0, 0);
});

it('the wall slides behind the signs, and the ropes swing the other way', () => {
  lean(1, -0.5);
  expect(wall.style.translate).toBe('14px -7px');
  expect(plumb()).toBe('-2.5deg');
});
it('the signs turn to the hand', () => {
  lean(-1, 0.5);
  const { style } = document.getElementById('app')!;
  expect([style.getPropertyValue('--turn'), style.getPropertyValue('--nod')]).toEqual(['-9.0deg', '-4.5deg']);
});
it('however far the phone turns, the edge of the wall never shows', () => {
  lean(9, -9);
  expect(wall.style.translate).toBe('14px -14px');
});
it('"no animations" leaves the cabin still', () => {
  S.a11y = { still: true };
  lean(1, 1);
  expect(wall.style.translate).toBe('0px 0px');
});
