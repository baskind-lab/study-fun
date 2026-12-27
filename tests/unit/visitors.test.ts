// @vitest-environment happy-dom
/** Visitors come to the home screen only, one at a time, and leave when their visit ends or the screen changes. */
import { beforeAll, expect, it, vi } from 'vitest';

const guests = () => document.querySelectorAll('#visitor').length;
beforeAll(async () => {
  vi.useFakeTimers({ now: new Date().setHours(12) }); // at 19:00 the light goes out, and nobody comes
  HTMLImageElement.prototype.decode = () => Promise.resolve(); // every film comes at once
  await import('../../src/cabin/visitors.ts');
});

it('nobody comes outside the home screen', async () => {
  await vi.advanceTimersByTimeAsync(60_000);
  expect(guests()).toBe(0);
});
it('seven different visits, one at a time', async () => {
  document.body.innerHTML = '<main id="app"><nav class="doors"></nav></main>';
  const seen = new Set<string>();
  for (let i = 0; i < 7; i++) {
    await vi.advanceTimersByTimeAsync(29_000);
    expect(guests()).toBe(1);
    const el = document.getElementById('visitor')!;
    seen.add(el.className.startsWith('flies') ? el.innerHTML : el.className);
    el.dispatchEvent(new Event('animationend'));
    expect(guests()).toBe(0);
  }
  expect(seen.size).toBe(7);
});
it('a visitor leaves with the screen', async () => {
  await vi.advanceTimersByTimeAsync(29_000);
  expect(guests()).toBe(1);
  dispatchEvent(new Event('hashchange'));
  expect(guests()).toBe(0);
});
