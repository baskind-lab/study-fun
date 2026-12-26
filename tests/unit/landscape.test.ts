// @vitest-environment happy-dom
/** The world outside is one: through the window, in front of the cabin and on a journey it is the same season, hour and weather. */
import { beforeEach, expect, it, vi } from 'vitest';
import type { Season } from '../../src/types.ts';

await import('./quiet-app.ts');
const { newPlayer } = await import('./player.ts');
const { render } = await import('../../src/app.ts');
const { lookOutside, outside } = await import('../../src/cabin/weather.svelte.ts');
const { walkTo } = await import('../../src/cabin/outdoors.ts');
const { buildsIn, seasonOf } = await import('../../src/journey.ts');

/** The weather in the middle of April at that hour, and the time to show it. */
async function when(hour: number, t: number, code: number) {
  vi.setSystemTime(new Date(2027, 3, 14, hour));
  globalThis.fetch = (() => Promise.resolve(new Response(JSON.stringify({ t, code, at: Date.now() })))) as never;
  await lookOutside();
  await vi.advanceTimersByTimeAsync(60_000);
}
/** What each of the three screens shows of the world. */
const seen = () =>
  ['', 'outside', 'journey'].map((hash) => {
    location.hash = hash;
    render();
    const view = document.querySelector('.landscape')!;
    return {
      season: /(winter|spring|summer|autumn)-/.exec(view.querySelector('img')!.src)?.[1],
      stars: !!view.querySelector('.shine'),
      falls: view.querySelector('.falls')?.className.replace('falls', '').trim(),
      light: ['dawn', 'day', 'dusk', 'night'].filter((x) => document.documentElement.classList.contains(x)).join(),
    };
  });
beforeEach(() => void newPlayer());

it.each([
  ['a clear morning', 7, 12, 0, { season: 'spring', stars: false, falls: undefined, light: 'dawn' }],
  ['a hot noon', 12, 30, 0, { season: 'summer', stars: false, falls: undefined, light: 'day' }],
  ['a wet evening', 17, 12, 61, { season: 'spring', stars: false, falls: 'rain', light: 'dusk' }],
  ['a night of snow', 22, -3, 73, { season: 'winter', stars: true, falls: 'snow', light: 'night' }],
  ['before sunrise', 5, 12, 0, { season: 'spring', stars: true, falls: undefined, light: 'night' }],
] as const)('%s is the same on every screen', async (_, hour, t, code, world) => {
  await when(hour, t, code);
  expect(seen()).toEqual([world, world, world]);
});
it('what cannot be built in the weather of now stays in the season it began in', async () => {
  await when(12, 30, 0);
  const only = buildsIn('winter').find((b) => !buildsIn('summer').includes(b))!;
  expect(outside().looks).toBe('summer');
  expect(seasonOf({ build: only, season: 'winter', n: 0 })).toBe('winter');
  const both = buildsIn('winter').find((b) => buildsIn('summer').includes(b))!;
  expect(seasonOf({ build: both, season: 'winter', n: 0 })).toBe<Season>('summer');
});
it('a walk takes longer the further it is, and says which way the hero faces', () => {
  const near = walkTo([60, 80, 20], [50, 80, 20]),
    far = walkTo([60, 80, 20], [10, 80, 20]);
  expect(near.ms).toBeLessThan(far.ms);
  expect(far.ms, 'nobody waits long').toBeLessThanOrEqual(2600);
  expect(near).toMatchObject({ toRight: false, away: false });
  expect(walkTo([20, 80, 20], [60, 80, 20])).toMatchObject({ toRight: true, away: false });
  expect(walkTo([60, 90, 25], [50, 60, 15]), 'into the picture').toMatchObject({ toRight: false, away: true });
});
