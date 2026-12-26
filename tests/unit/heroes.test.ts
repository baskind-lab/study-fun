// @vitest-environment happy-dom
/** Every hero is modelled, photographed and filmed; and a child who chose one of the older heroes still has a friend. */
import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { pieces, poses } from '../../tools/friends.ts';
import { places } from '../../tools/poses.ts';

await import('./quiet-app.ts');
const { GENIE, HEROES, avHTML, heroOf } = await import('../../src/cabin/heroes.ts');
const taken = (name: string) => existsSync(`src/images/friends/${name}`);

it.each(HEROES)('$id is photographed and filmed by tools/friends.py', ({ id, n }) => {
  for (const kind of [id, `${id}-standing`])
    for (const file of ['.webp', '-rest.avif', '-cheer.avif']) expect(taken(kind + file), kind + file).toBe(true);
  expect(taken(`${id}-sad.avif`)).toBe(true);
  for (const walk of ['walk', 'away']) expect(taken(`${id}-standing-${walk}.avif`), walk).toBe(true);
  expect(avHTML(`h:${id}`)).toContain(`alt="${n}"`);
});
it.each([...HEROES, GENIE])('every piece of $id has its place, and a film ends where it began', ({ id }) => {
  const at = (t: number) => Object.values(places(pieces(id), poses(t, { look: 1, step: 1, cheer: 1 }))).flat();
  const [from, to] = [at(0), at(1)];
  expect(from.every(Number.isFinite)).toBe(true);
  from.forEach((v, i) => expect(to[i]).toBeCloseTo(v, 6));
});
it('older heroes became friends from the woods', () => {
  for (const id of ['dragon', 'robot', 'unicorn', 'alien', 'wizard', 'dino', 'mermaid', 'bat'])
    expect(avHTML(`h:${id}`)).toContain(`alt="${heroOf(id).n}"`);
  expect(heroOf('unicorn').id).toBe('deer');
});
