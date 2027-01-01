// @vitest-environment happy-dom
/** The home screen as a room: four windows with shutters, two doors on the floor, a stove, and two menus on top. */
import { readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { S, enter, me } = await import('../../src/core.ts');
const { render } = await import('../../src/app.ts');
const { newPlayer } = await import('./player.ts');
const { loadContent } = await import('../../src/content/knowledge.ts');
const { addCoins } = await import('../../src/shop.ts');
const { DOORS, FLOOR_DOORS } = await import('../../src/cabin/home-doors.ts');

const all = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];
const show = (hash = '') => {
  location.hash = hash;
  render();
};
beforeEach(async () => {
  newPlayer({ gr: 2 });
  S.a11y = {};
  show();
  await vi.advanceTimersByTimeAsync(10); // the address of the test before has arrived: no second render
});

it.each([0, 1, 2, 3, 4, 5])('stage %i: every subject has its place on the wall', (gr) => {
  newPlayer({ gr });
  show();
  expect(all('.door').map((d) => d.getAttribute('href'))).toEqual(DOORS.map((id) => `#${id}`));
});
it('windows have a pair of shutters, doors one leaf, and each says its name once', () => {
  for (const door of all('.door')) {
    const floor = FLOOR_DOORS.includes(door.getAttribute('href')!.slice(1));
    expect(door.classList.contains('win')).toBe(!floor);
    expect(door.querySelectorAll('.dleaf')).toHaveLength(floor ? 1 : 2);
    expect(door.querySelectorAll('.plaque')).toHaveLength(1);
  }
});
it('the clock and the sign hang in front of the window, and the search is in the menu', () => {
  for (const sel of ['.window', '.cuckoo', '.sign']) expect(all(`.lobby ${sel}`), sel).toHaveLength(1);
  expect(all('#menu a[href="#search"]')).toHaveLength(1);
});
it('a board under the greeting leads back to the topic that was started last, finished or not', async () => {
  expect(all('.again')).toHaveLength(0); // a new child has nowhere to go back to
  await loadContent();
  show('math-addsub-play');
  await vi.advanceTimersByTimeAsync(10);
  show();
  expect(all('.again').map((a) => a.getAttribute('href'))).toEqual(['#math-addsub-play']);
  newPlayer({ gr: 2, last: 'math-gone' });
  show();
  expect(all('.again')).toHaveLength(0);
});
it('the buttons on top are in the same order on every screen', () => {
  for (const screen of ['', 'search', 'outside', 'math', 'shop']) {
    show(screen);
    const order = [...all('.top')[0]!.querySelectorAll(':scope > :not(nav, .corner), .back')].map(
      (x) => x.getAttribute('popovertarget') ?? x.classList[0],
    );
    // the first screen has nowhere to go back to
    expect(order, screen).toEqual([...(screen === 'outside' ? [] : ['back']), 'plank', 'mine', 'menu']);
  }
});
it('a child who leaves before the journey was fetched does no harm', async () => {
  show('outside');
  enter();
  await vi.advanceTimersByTimeAsync(100); // an error here fails the test
  expect(me()).toBeUndefined();
});
it('a candle for each night, and the one that lights them', () => {
  const now = new Date();
  vi.setSystemTime(new Date(2026, 11, 6, 18));
  show();
  expect(all('.sill.hanukkah .candle')).toHaveLength(4);
  vi.setSystemTime(now);
});
it('a tapped window opens, its things jump out, and then the subject comes', async () => {
  all('.door')[0]!.click();
  await vi.advanceTimersByTimeAsync(100);
  expect(all('.door.open')).toHaveLength(1);
  expect(all('.dpop').length).toBeGreaterThan(5);
  await vi.advanceTimersByTimeAsync(800);
  expect(location.hash, 'not before the door is open').toBe('');
  await vi.advanceTimersByTimeAsync(300);
  expect(location.hash).toBe('#math');
});
it('two menus on every screen: what belongs to the player, and what belongs to the site', () => {
  const inside = (menu: string) =>
    all(`${menu} > :is(a, button)`).map((b) => b.id || b.getAttribute('href') || b.textContent.trim());
  for (const hash of ['', 'math', 'shop', 'report']) {
    show(hash);
    expect(inside('#mine'), hash).toEqual([
      '#daily',
      '#shop',
      '#story',
      '#draw',
      '#report',
      'grade',
      'newcode',
      'החלפת שחקן',
    ]);
    expect(inside('#menu'), hash).toEqual(['#search', 'צלילים', 'עזרה', 'מצאתי טעות', '#a11y', '#privacy']);
  }
  enter();
  show('players');
  expect(all('#mine')).toHaveLength(0);
  expect(inside('#menu'), 'nobody plays: nothing to look for yet').toEqual([
    'צלילים',
    'עזרה',
    'מצאתי טעות',
    '#a11y',
    '#privacy',
  ]);
});
it('coins are counted in the menu, and in the shop too', () => {
  show('shop');
  addCoins(7);
  expect(all('.coins').map((c) => c.textContent)).toEqual(['7', '7']);
});
it('the way out of the menu leads to "who plays"', async () => {
  all('#mine [data-exit]')[0]!.click();
  await vi.advanceTimersByTimeAsync(10);
  expect(me()).toBeUndefined();
  expect(all('.door')).toHaveLength(0);
  expect(all('.reg, .who').length).toBeGreaterThan(0);
});
it('every paint of the drawings is in index.html, where it is never hidden', () => {
  const page = readFileSync('index.html', 'utf8'),
    used = readFileSync('src/cabin/drawings.ts', 'utf8').matchAll(/url\(#([\w-]+)\)/g);
  for (const id of new Set([...used].map((m) => m[1]))) expect(page, id).toContain(`id="${id}"`);
});
it('the bell in the menu mutes, and it is remembered', async () => {
  const bell = all('#menu [data-mute]')[0]!,
    before = !!S.mute;
  bell.click();
  await vi.advanceTimersByTimeAsync(10);
  expect(!!S.mute).toBe(!before);
  expect(bell.getAttribute('aria-pressed')).toBe(String(before));
  bell.click();
  await vi.advanceTimersByTimeAsync(10);
  expect(!!S.mute).toBe(before);
});
