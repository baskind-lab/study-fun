// @vitest-environment happy-dom
/** Who lives in the cabin: the child's drawing that walks, the genie of the menus, and the friends who wait for the hero. */
import { createRawSnippet } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { button, pass, render, tidy, user } = await import('./pressing.ts');
const { newPlayer } = await import('./player.ts');
const { S } = await import('../../src/core.ts');
const { heroNow } = await import('../../src/cabin/heroes.ts');
const { default: Genie } = await import('../../src/ui/Genie.svelte');
const { default: Homecoming } = await import('../../src/ui/Homecoming.svelte');
const { default: Pal } = await import('../../src/ui/Pal.svelte');

beforeEach(() => {
  newPlayer();
  S.a11y = {};
  HTMLImageElement.prototype.decode = () => Promise.resolve();
});
afterEach(() => {
  vi.restoreAllMocks();
  tidy();
});

describe('a drawing that came alive', () => {
  const drawing = { src: 'data:image/webp;base64,AAAA', eyes: [[0.4, 0.2]] as [number, number][] },
    pal = () => button('הציור שלי');
  /** Where it was seen along the floor in half a minute. */
  async function seenAt() {
    const places = new Set<string>();
    for (let i = 0; i < 60; i++) {
      await pass(500);
      places.add(pal().style.translate);
    }
    return places;
  }
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('pal') ? 100 : 900;
    });
  });
  it('strolls along the floor, and never off it', async () => {
    render(Pal, { d: drawing });
    const places = [...(await seenAt())].map(parseFloat);
    expect(places.length).toBeGreaterThan(5);
    for (const x of places) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(800);
    }
  });
  it('stands where it is for who asked for no movement', async () => {
    S.a11y = { still: true };
    render(Pal, { d: drawing });
    expect((await seenAt()).size).toBe(1);
  });
  it('jumps when it is tapped', async () => {
    render(Pal, { d: drawing });
    const jump = vi.fn();
    pal().animate = jump;
    await user.click(pal());
    expect(jump).toHaveBeenCalledOnce();
  });
});

it('the genie is drawn only while its page is open', async () => {
  const children = createRawSnippet(() => ({ render: () => '<p>שלום</p>' })),
    { container } = render(Genie, { id: 'told', children }),
    page = container.querySelector('#told')!,
    turn = async (newState: string) => {
      page.dispatchEvent(Object.assign(new Event('toggle'), { newState }));
      await pass(1);
      return container.querySelector('.gpic');
    };
  expect(container.querySelector('.gpic')).toBeNull();
  expect(await turn('open')).not.toBeNull();
  expect(page.textContent).toContain('שלום');
  expect(await turn('closed')).toBeNull();
});

it('home from the journey: four friends wait, none of them the hero, who comes to stand among them', async () => {
  const { container } = render(Homecoming),
    walkers = () => [...container.querySelectorAll<HTMLElement>('.walker')],
    before = walkers().at(-1)!.getAttribute('style');
  expect(walkers()).toHaveLength(5);
  for (const friend of walkers().slice(0, 4)) expect(friend.innerHTML).not.toContain(`/${heroNow()}-`);
  await pass(3000);
  expect(container.querySelector('.soil')!.classList).toContain('whole');
  expect(walkers().at(-1)!.getAttribute('style')).not.toBe(before);
});
