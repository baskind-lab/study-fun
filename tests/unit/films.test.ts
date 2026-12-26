// @vitest-environment happy-dom
/** A film takes the place of a friend's picture only when it can be shown, and only if it is still the one wanted. */
import { beforeEach, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { bringToLife, filmOf } = await import('../../src/cabin/films.ts');
const { heroPic } = await import('../../src/cabin/heroes.ts');

/** The films on their way, by what they show; each comes when the test says so. */
const coming = new Map<string, { come: () => void; fail: () => void }>();
HTMLImageElement.prototype.decode = function () {
  return new Promise((come, fail) => coming.set(/-(\w+)\.avif/.exec(this.src)![1]!, { come, fail }));
};
let box: HTMLElement;
const picture = () => box.querySelector('img')!.getAttribute('src')!;
beforeEach(() => {
  coming.clear();
  box = document.createElement('div');
  box.innerHTML = heroPic('fox');
});

it('the picture stays until the film has come', async () => {
  bringToLife(box);
  expect(picture()).toMatch(/fox\.webp/);
  coming.get('rest')!.come();
  await vi.waitFor(() => expect(picture()).toMatch(/fox-rest\.avif/));
});
it('a film that comes late does not take the place of a newer one', async () => {
  bringToLife(box, 'cheer');
  bringToLife(box, 'sad');
  coming.get('sad')!.come();
  await vi.waitFor(() => expect(picture()).toMatch(/fox-sad/));
  coming.get('cheer')!.come();
  await Promise.resolve();
  expect(picture()).toMatch(/fox-sad/);
});
it('without the film the picture stays', async () => {
  const film = filmOf('friends/fox-rest');
  coming.get('rest')!.fail();
  expect(await film).toBeUndefined();
  expect(await filmOf('friends/nobody-rest')).toBeUndefined();
});
