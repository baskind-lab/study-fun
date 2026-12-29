// @vitest-environment happy-dom
/** The child's own stories read to every end, the solids that turn under a finger, the search, and the lesson page. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { button, pass, render, seen, tidy, user } = await import('./pressing.ts');
const { newPlayer } = await import('./player.ts');
const { S, me } = await import('../../src/core.ts');
const { SUB } = await import('../../src/content/subjects.ts');
const { ADVENTURES, endings, found } = await import('../../src/content/adventures.ts');
const { hydrateSolids, solidSlot } = await import('../../src/content/solids.ts');
const { default: Adventure } = await import('../../src/ui/Adventure.svelte');
const { default: Search } = await import('../../src/ui/Search.svelte');
const { default: Learn } = await import('../../src/ui/Learn.svelte');

beforeEach(() => {
  newPlayer();
  S.a11y = {};
});
afterEach(async () => {
  tidy();
  await pass(1000);
});

describe('a story', () => {
  /** The ways from the first page to each end, as the pages say. */
  const ways = (a: (typeof ADVENTURES)[number]) => {
    const to: Record<string, number[]> = {},
      go = (page: string, way: number[], been: string[]) => {
        const { next } = a.pages[page]!;
        if (!next) return void (to[page] ??= way);
        for (const [i, [, , then]] of next.entries()) if (!been.includes(then)) go(then, [...way, i], [...been, then]);
      };
    go('start', [], ['start']);
    return to;
  };
  /** Finds the right answer by trying: the wrong ones are marked, and the page waits. */
  const answer = async (container: Element) => {
    const buttons = () => [...container.querySelectorAll<HTMLElement>('.opts .opt')];
    for (let i = 0; i < 4 && !container.querySelector('.opt.ok'); i++) await user.click(buttons()[i]!);
    await pass(950);
  };
  it.each(ADVENTURES.map((a) => [a.id, a] as const))(
    '%s: every end can be reached, and is found once',
    async (id, a) => {
      const all = ways(a);
      expect(Object.keys(all).toSorted()).toEqual(endings(a).toSorted());
      const { container } = render(Adventure, { id });
      for (const [n, way] of Object.values(all).entries()) {
        for (const choice of way) {
          if (container.querySelector('.opts')) await answer(container);
          await user.click(container.querySelectorAll<HTMLElement>('.ways .opt')[choice]!);
        }
        if (container.querySelector('.opts')) await answer(container);
        expect(found(me()!, a)).toHaveLength(n + 1);
        expect(me()!.coins).toBe(10 * (n + 1));
        await user.click(button(/מהתחלה/));
      }
    },
  );
  it('the shelf tells how many ends were found in each book', () => {
    newPlayer({ tales: [`${ADVENTURES[0]!.id}-${endings(ADVENTURES[0]!)[0]}`] });
    render(Adventure);
    const books = seen().getAllByRole('link', { name: /סופים שמצאתם/ });
    expect(books.map((b) => b.getAttribute('href'))).toEqual(ADVENTURES.map((a) => `#story-${a.id}`));
    expect(books.map((b) => b.textContent.match(/שמצאתם: (\d)/)![1])).toEqual(['1', '0', '0']);
  });
});

describe('a solid', () => {
  const fill = vi.fn(),
    arc = vi.fn();
  let slot: HTMLElement;
  const put = (kind: Parameters<typeof solidSlot>[0]) => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({ fill, arc }, { get: (own: Record<string, unknown>, k: string) => own[k] ?? (() => {}) }) as never,
    );
    HTMLCanvasElement.prototype.setPointerCapture = () => {};
    slot = document.createElement('div');
    slot.innerHTML = solidSlot(kind);
    document.body.append(slot);
    hydrateSolids(slot);
    return slot.querySelector('canvas')!;
  };
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    slot.remove();
    vi.restoreAllMocks();
  });
  it.each([
    ['cube', 3],
    ['box', 3],
    ['pyramid', 2],
  ] as const)('%s: only the faces turned to the child are painted', (kind, most) => {
    S.a11y = { still: true };
    put(kind);
    const faces = fill.mock.calls.length - arc.mock.calls.length;
    expect(faces).toBeGreaterThan(0);
    expect(faces).toBeLessThanOrEqual(most + 1);
  });
  it.each(['cylinder', 'cone', 'sphere'] as const)('%s is painted too', (kind) => {
    S.a11y = { still: true };
    put(kind);
    expect(fill.mock.calls.length).toBeGreaterThan(20);
  });
  it('turns by itself, but not for who asked for no movement: there only under a finger', async () => {
    S.a11y = { still: true };
    const c = put('cube'),
      once = fill.mock.calls.length;
    await pass(200);
    expect(fill.mock.calls.length).toBe(once);
    const finger = (type: string, clientX: number) =>
      c.dispatchEvent(Object.assign(new MouseEvent(type, { clientX }), { pointerId: 1 }));
    finger('pointermove', 5); // nothing is held yet
    expect(fill.mock.calls.length).toBe(once);
    finger('pointerdown', 0);
    finger('pointermove', 40);
    expect(fill.mock.calls.length).toBeGreaterThan(once);
    finger('pointerup', 40);
    slot.remove();
    S.a11y = {};
    vi.clearAllMocks();
    put('cube');
    const first = fill.mock.calls.length;
    await pass(200);
    expect(fill.mock.calls.length).toBeGreaterThan(first);
    slot.remove();
    await pass(50);
    const gone = fill.mock.calls.length;
    await pass(200);
    expect(fill.mock.calls.length).toBe(gone); // it left the page, and rests
  });
});

describe('the search', () => {
  it('finds a topic of the child’s grade, one of another grade, or says that there is none', async () => {
    render(Search);
    const box = seen().getByLabelText('חיפוש נושא');
    expect(document.activeElement).toBe(box);
    await user.type(box, 'שעון');
    expect(
      seen()
        .getAllByRole('link')
        .some((a) => a.getAttribute('href') === '#time-clock-learn'),
    ).toBe(true);
    await user.clear(box);
    await user.type(box, 'שליליים');
    expect(seen().getByText(/בכיתות אחרות/)).toBeDefined();
    await user.clear(box);
    await user.type(box, 'קקקקק');
    expect(seen().getByText(/לא מצאתי\. אפשר לנסות/)).toBeDefined();
  });
});

it('a lesson has its name, its explanation, and the way to practise', () => {
  const s = SUB.math!,
    t = s.topics.find((x) => x.id === 'shapes')!;
  const { container } = render(Learn, { s, t });
  expect(seen().getByRole('heading', { name: t.t })).toBeDefined();
  expect(container.querySelector('#lp')!.textContent.length).toBeGreaterThan(50);
  expect(container.querySelectorAll('.solid3d:empty')).toHaveLength(0);
  expect(
    seen()
      .getByRole('link', { name: /מְתַרְגְּלִים/ })
      .getAttribute('href'),
  ).toBe('#math-shapes-play');
});
