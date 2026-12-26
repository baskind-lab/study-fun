// @vitest-environment happy-dom
/** What the counter of visits is told, and when it is told nothing. */
import { beforeEach, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { S } = await import('../../src/core.ts');
const { countVisit } = await import('../../src/visits.ts');
const COUNTER = 'https://someone.goatcounter.com';
const sent = vi.fn<(url: string) => boolean>(() => true);

beforeEach(() => {
  sent.mockClear();
  S.uncounted = false;
  Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true });
  navigator.sendBeacon = sent as never;
  window.location.href = 'https://example.org/';
});

it('the name of the screen is told, and nothing of the child', () => {
  countVisit('math-addsub-play', COUNTER);
  const url = new URL(sent.mock.calls[0]![0]);
  expect(url.origin + url.pathname).toBe(`${COUNTER}/count`);
  expect(url.searchParams.get('p')).toBe('/math-addsub-play');
  expect([...url.searchParams.keys()].toSorted()).toEqual(['p', 'rnd', 's']);
});
it('a screen drawn again is counted once, and coming back to it once more', () => {
  for (const name of ['shop', 'shop', 'math', 'shop']) countVisit(name, COUNTER);
  expect(sent).toHaveBeenCalledTimes(3);
});
it('nothing is sent from a device left out, from a test, from an address that is no screen, or without an account', () => {
  countVisit('a@b.c', COUNTER);
  countVisit('eng', '');
  S.uncounted = true;
  countVisit('eng', COUNTER);
  S.uncounted = false;
  Object.defineProperty(navigator, 'webdriver', { value: true, configurable: true });
  countVisit('eng', COUNTER);
  expect(sent).not.toHaveBeenCalled();
});
