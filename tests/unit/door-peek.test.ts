// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { S } = await import('../../src/core.ts');
const { render } = await import('../../src/app.ts');
const { others } = await import('../../src/cabin/heroes.ts');
const { newPlayer } = await import('./player.ts');

const peeking = () => document.querySelectorAll('.door.ajar .dpeek img');
beforeEach(() => {
  newPlayer({ avatar: 'h:fox' });
  S.a11y = {};
  location.hash = '';
  render();
});
/** Time passes on the home screen; a visitor that comes by goes at once. */
const wait = async (s: number) => {
  for (let i = 0; i < s; i++) {
    await vi.advanceTimersByTimeAsync(1000);
    document.getElementById('visitor')?.dispatchEvent(new Event('animationend'));
  }
};

it('a friend looks out of one door, hides, and another comes later', async () => {
  await wait(6);
  expect(peeking()).toHaveLength(1);
  peeking()[0]!.dispatchEvent(new Event('animationend'));
  await wait(1);
  expect(peeking()).toHaveLength(0);
  await wait(17);
  expect(peeking()).toHaveLength(1);
});
it('is never the hero who is playing', () => {
  expect(others('fox')).toHaveLength(11);
  expect(others('fox').join()).not.toContain('fox');
});
it('"no animations": the doors stay shut', async () => {
  S.a11y = { still: true };
  await wait(40);
  expect(peeking()).toHaveLength(0);
});
