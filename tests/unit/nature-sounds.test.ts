// @vitest-environment happy-dom
/** What is heard outside, by the place, the season, the hour and the weather. */
import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { heardAt } from '../../src/cabin/nature-sounds.ts';

const names = (...[scene, season, now]: Parameters<typeof heardAt>) =>
  heardAt(scene, season, now).map(([name]) => name);

it('water is heard only where there is water', () => {
  expect(names('bridge', 'summer', {})).toContain('stream');
  expect(names('boat', 'summer', {})).toContain('waves');
  for (const dry of ['mill', 'sled', 'cabin-tall', 'cabin-wide'])
    expect(names(dry, 'summer', {}).filter((name) => name === 'stream' || name === 'waves')).toEqual([]);
});
it('birds sing by day, crickets by night, and neither in the snow or the rain', () => {
  expect(names('mill', 'spring', {})).toEqual(['wind', 'birds']);
  expect(names('mill', 'spring', { night: true })).toEqual(['wind', 'crickets']);
  expect(names('mill', 'winter', {})).toEqual(['wind']);
  expect(names('mill', 'autumn', { rain: true, night: true })).toEqual(['wind', 'rain']);
});
it('all that can be heard is recorded, and nothing is too loud', () => {
  for (const scene of ['bridge', 'boat', 'mill'])
    for (const now of [{}, { night: true }, { rain: true }])
      for (const [name, from, loud] of heardAt(scene, 'summer', now)) {
        expect(existsSync(`src/sounds/${name}.ogg`), name).toBe(true);
        expect(from).toBeGreaterThanOrEqual(0);
        expect(from).toBeLessThanOrEqual(100);
        expect(loud).toBeLessThanOrEqual(1);
      }
});
