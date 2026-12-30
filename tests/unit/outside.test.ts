// @vitest-environment happy-dom
/** The first screen: two ways to go, each telling in words what is there. */
import { afterEach, beforeEach, expect, it } from 'vitest';

await import('./quiet-app.ts');
const { goBy, pass, render, seen, tidy, user } = await import('./pressing.ts');
const { newPlayer } = await import('./player.ts');
const { S } = await import('../../src/core.ts');
const { default: Outside } = await import('../../src/ui/Outside.svelte');

beforeEach(async () => {
  newPlayer();
  S.a11y = {};
  await goBy(() => (location.hash = 'outside'));
});
afterEach(async () => {
  await pass(8000);
  tidy();
});

it('asks where to go, and what is read aloud says what is written on each way', () => {
  render(Outside);
  expect(seen().getByRole('heading', { name: 'לְאָן הוֹלְכִים?' })).toBeTruthy();
  for (const way of document.querySelectorAll('.way')) {
    const written = way.textContent.replace(/[\u0591-\u05C7]|[^\u0590-\u05FF ]/g, '').trim();
    expect(way.getAttribute('aria-label')).toContain(written);
  }
});
it.each([
  [/מתרגלים/, ''],
  [/עונים ובונים/, '#journey'],
])('%s: the hero walks there first, and a second tap does not hurry it', async (name, to) => {
  render(Outside);
  const way = seen().getByRole('link', { name });
  await user.click(way);
  await user.click(way);
  expect(location.hash).toBe('#outside');
  await goBy(() => void pass(8000));
  await pass(8000);
  expect(location.hash).toBe(to);
});
