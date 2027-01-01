// @vitest-environment happy-dom
/** What the calendar makes of the window. */
import { expect, it } from 'vitest';
import { outside } from '../../src/cabin/weather.svelte.ts';

it.each([
  ['snow in winter', '2026-01-10', { looks: 'winter', snow: true, rain: false }],
  ['spring', '2026-04-09', { looks: 'spring', snow: false, rain: false }],
  ['summer', '2026-07-09', { looks: 'summer', snow: false, rain: false }],
  ['a wet day in autumn', '2026-10-09', { looks: 'autumn', snow: false, rain: true }],
  ['a dry day in autumn', '2026-10-10', { looks: 'autumn', snow: false, rain: false }],
] as const)('%s', (_, day, seen) => expect(outside(new Date(`${day}T12:00:00`))).toEqual(seen));
