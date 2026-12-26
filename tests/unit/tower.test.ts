// @vitest-environment happy-dom
/** The tower: every question can be built, and the physics tells what stands from what fell. */
import physics from '@dimforge/rapier3d-compat'; // the same engine, for Node
import { describe, expect, it } from 'vitest';
import type { Physics } from '../../src/cabin/tower.ts';

await import('./quiet-app.ts');
await physics.init();
const { newTower, TALL } = await import('../../src/cabin/tower.ts');
const { loadContent } = await import('../../src/content/knowledge.ts');
await loadContent();
const { ask } = await import('../../src/content/games.ts');

/** Every sum that some of the blocks make. */
const sums = (ns: number[]) => ns.reduce((all, n) => new Set([...all, ...[...all].map((x) => x + n)]), new Set([0]));

it.each(['ktower', 'tower', 'towerMul'])('%s: the blocks can reach the flag, and none is too thin to see', (g) => {
  for (let seed = 0; seed < 600; seed++) {
    const { ans, tower } = ask(g, 1 + (seed % 10), seed);
    expect(sums(tower!.stock).has(tower!.goal), `${seed}`).toBe(true);
    expect(ans).toBe(tower!.goal);
    expect(new Set(tower!.stock).size, `${seed}`).toBe(tower!.stock.length);
    expect((Math.min(...tower!.stock) / tower!.goal) * TALL).toBeGreaterThan(0.29);
  }
});
describe('what falls', () => {
  /** Steps until all is at rest, and says what fell. */
  function rest(tower: ReturnType<typeof newTower>) {
    for (let i = 0; i < 1200; i++) {
      const fallen = tower.step();
      if (fallen) return fallen;
    }
    throw new Error('never rests');
  }
  it('blocks let go over the tower stand on it, as high as their numbers', () => {
    const tower = newTower(physics as unknown as Physics, 10, 0);
    [5, 3, 2].forEach((v, id) => {
      tower.hang(id, v);
      tower.drop();
      expect(rest(tower)).toEqual([]);
    });
    expect(tower.top()).toBeCloseTo(TALL, 1);
    tower.take(1);
    expect(rest(tower)).toEqual([]);
    expect(tower.top() / tower.unit).toBeCloseTo(7, 0);
    tower.free();
  });
  it('a block let go at the end of a wide swing falls to the grass, and the rest stays', () => {
    const tower = newTower(physics as unknown as Physics, 10, 1.4);
    tower.hang(0, 6);
    tower.drop(); // in the middle
    expect(rest(tower)).toEqual([]);
    tower.hang(1, 2);
    while (Math.abs(tower.hanging()!.x) < 1.35) tower.step();
    tower.drop();
    expect(rest(tower)).toEqual([1]);
    tower.free();
  });
});
