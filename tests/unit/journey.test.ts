// @vitest-environment happy-dom
/** The journey: ten tasks that get harder, each in a subject the child chooses, build one thing in the season's landscape. */
import { expect, it } from 'vitest';
import { checkWord, words } from '../../tools/nikud-check.ts';
import type { Season } from '../../src/types.ts';

document.body.innerHTML = '<main id="app"></main>';
const { BUILDS, CHOOSE, FAILED, NEEDED, QUESTIONS, TASKS, buildsIn, journeyOf, levelOf, says, topicIn } =
  await import('../../src/journey.ts');
const { pictureOf, viewOf } = await import('../../src/cabin/outdoors.ts');
const { DOORS } = await import('../../src/cabin/home-doors.ts');
const { SUB } = await import('../../src/content/subjects.ts');
const { topicsFor } = await import('../../src/grades.ts');
const { topicOf } = await import('../../src/daily.ts');
const { HEROES, standingPic } = await import('../../src/cabin/heroes.ts');
const { newPlayer } = await import('./player.ts');
const SEASONS: Season[] = ['winter', 'spring', 'summer', 'autumn'];

it('everything said on the way is written correctly, and each thing has ten parts', () => {
  for (const [build, { parts }] of Object.entries(BUILDS)) {
    expect(parts).toHaveLength(TASKS);
    const all = (night: boolean) => Array.from({ length: TASKS + 1 }, (_, n) => says({ build, n }, night)),
      said = all(false),
      inTheDark = all(true);
    expect(new Set(said).size, 'every step says something else').toBe(TASKS + 1);
    expect(
      inTheDark.filter((s) => s.includes('עֲשָׁשִׁית')),
      'at night a lantern is promised, and given',
    ).toEqual(inTheDark.slice(0, 2));
    expect(inTheDark.slice(2)).toEqual(said.slice(2));
    expect(words([...inTheDark, CHOOSE, FAILED].join(' ')).flatMap(checkWord)).toEqual([]);
  }
});
it.each(SEASONS)('%s: the cabin and all that is built there have their pictures and places', (season) => {
  const day = (scene: string) => expect(pictureOf(season, scene), scene).toBeDefined(),
    dayAndNight = (scene: string) => [scene, `${scene}-night`].forEach(day);
  dayAndNight('window');
  for (const scene of ['cabin-tall', 'cabin-wide']) {
    dayAndNight(scene);
    expect(viewOf(season, scene)).toHaveProperty('leave');
  }
  for (const build of buildsIn(season)) {
    const view = viewOf(season, build);
    expect(BUILDS).toHaveProperty(build);
    dayAndNight(build);
    day(`${build}-lit`);
    expect(view.parts).toHaveLength(TASKS);
    for (let n = 1; n <= TASKS; n++) day(`${build}-${n}`);
    if (view.front) day(`${build}-front`);
    if (view.sails) day(`${build}-sails`);
  }
});
it('every hero stands outside', () => {
  for (const { id } of HEROES) expect(standingPic(id), id).toBeDefined();
});
it('at every school stage each subject has something to ask about', () => {
  for (let gr = 0; gr <= 5; gr++) {
    const p = newPlayer({ gr });
    for (const id of DOORS.filter((d) => topicsFor(SUB[d]!).length)) {
      const key = topicIn(p, id);
      expect(key.split('-')[0]).toBe(id);
      expect(topicOf(key)).toBeDefined();
    }
  }
});
it('the tasks climb from just below the level of the child to two above it, within 1 to 10', () => {
  const climb = (own: number) => Array.from({ length: TASKS }, (_, n) => levelOf(n, own));
  expect(climb(4.6)).toEqual([3, 3, 4, 4, 4, 5, 5, 5, 6, 6]);
  expect(climb(1)[0]).toBe(1);
  expect(climb(10.9).at(-1)).toBe(10);
});
it('more than 60% passes', () => {
  expect((NEEDED / QUESTIONS) * 100).toBeGreaterThan(60);
  expect(((NEEDED - 1) / QUESTIONS) * 100).toBeLessThanOrEqual(60);
});
it('a journey is kept until its end, and the next one builds something else', () => {
  const p = newPlayer(),
    trip = journeyOf(p);
  expect(trip.n).toBe(0);
  trip.n = 4;
  expect(journeyOf(p)).toBe(trip);
  p.trips = 1;
  expect(journeyOf(p, true)).toMatchObject({ n: 0 });
  expect(p.trip!.build).not.toBe(trip.build);
});
