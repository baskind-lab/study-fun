// @vitest-environment happy-dom
/** Every picture of the site is there, and none is left that nothing shows. */
import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

await import('./quiet-app.ts');
const { GENIE, HEROES } = await import('../../src/cabin/heroes.ts');
const { KINDS, LOOKS } = await import('../../src/cabin/squishy-kinds.ts');
const { default: PLACES } = await import('../../src/cabin/outdoors.json');

/** Names made of a start and each of the ends. */
const each = (start: string, ends: readonly (string | number)[]) => ends.map((end) => `${start}${end}`);
const WINDOWS = Object.fromEntries(['winter', 'spring', 'summer', 'autumn'].map((season) => [`${season}-window`, {}]));
const USED = {
  friends: [
    ...HEROES.flatMap(({ id }) => [
      ...each(id, ['.webp', '-rest.avif', '-cheer.avif', '-sad.avif']),
      ...each(`${id}-standing`, ['.webp', '-rest.avif', '-cheer.avif', '-walk.avif', '-away.avif']),
    ]),
    ...each(GENIE.id, ['.webp', '-rest.avif']),
  ],
  squishies: [
    ...Object.entries(KINDS).flatMap(([kind, { colors }]) =>
      each(
        `${kind}-`,
        colors.map((c) => `${c.slice(1)}.webp`),
      ),
    ),
    ...(['eyes', 'mouth', 'pat'] as const).flatMap((part) =>
      each(
        `${part}-`,
        LOOKS[part].map((x) => `${x}.webp`),
      ),
    ),
    'cheeks.webp',
  ],
  outdoors: Object.entries({ ...PLACES, ...WINDOWS })
    .flatMap(([scene, view]) => [
      ...each(scene, ['.webp', '-night.webp', '-depth.webp']),
      ...('parts' in view ? each(`${scene}-`, ['lit.webp', ...view.parts.map((_, i) => `${i + 1}.webp`)]) : []),
      ...(['front', 'sails'] as const).filter((x) => x in view).map((x) => `${scene}-${x}.webp`),
    ])
    .concat('lantern.webp'),
};
it.each(Object.entries(USED))('%s: the pictures that are shown, and no other', (folder, names) => {
  expect(readdirSync(`src/images/${folder}`).toSorted()).toEqual([...new Set(names)].toSorted());
});
