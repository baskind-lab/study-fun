// @vitest-environment happy-dom
/** The shop, the drawing that wakes up, the task of a journey, and the small notes: pressed as a child presses them. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { button, goBy, pass, render, seen, tidy, user } = await import('./pressing.ts');
const { SQ_SHOP } = await import('../../src/shop.ts');
const { newPlayer } = await import('./player.ts');
const { S, me } = await import('../../src/core.ts');
const { today } = await import('../../src/util.ts');
const { NEEDED, QUESTIONS, journeyOf } = await import('../../src/journey.ts');
const { memoryDone } = await import('../../src/memory.ts');
const { SUB } = await import('../../src/content/subjects.ts');
const { default: Shop } = await import('../../src/ui/Shop.svelte');
const { default: DrawFriend } = await import('../../src/ui/DrawFriend.svelte');
const { default: TaskBoard } = await import('../../src/ui/TaskBoard.svelte');
const { default: DictationNote } = await import('../../src/ui/DictationNote.svelte');
const { default: Privacy } = await import('../../src/ui/Privacy.svelte');

beforeEach(() => {
  newPlayer();
  S.a11y = { still: true };
});
afterEach(async () => {
  await pass(4000);
  tidy();
  document.querySelectorAll('dialog, .toast').forEach((d) => d.remove());
});

describe('the shop', () => {
  const cheap = SQ_SHOP[0]!;
  const shelf = () => seen().getByText(cheap.name).closest('.shopi')!;
  const buy = async () => {
    await user.click(shelf().querySelector('button')!);
    await pass(750);
  };
  it('what is too dear stays on the shelf, and how much is missing is said', async () => {
    newPlayer({ coins: cheap.p - 4 });
    render(Shop);
    await buy();
    expect(document.body.textContent).toContain('חסרים עוד 4');
    expect(me()).toMatchObject({ coins: cheap.p - 4, squishies: [] });
  });
  it.each([
    ['the right change gives three coins more', 0, 23],
    ['a wrong one gives nothing, and says what was left', 1, 20],
  ])('buying: %s', async (_, off, after) => {
    newPlayer({ coins: cheap.p + 20 });
    render(Shop);
    await buy();
    expect(me()!.squishies).toMatchObject([{ name: cheap.name, shopId: cheap.id }]);
    expect(shelf().textContent).toContain('שלי');
    const answers = [...document.querySelectorAll<HTMLButtonElement>('dialog .row button')];
    expect(answers).toHaveLength(4);
    await user.click(answers.find((b) => (b.value === '20') === !off)!);
    await pass(1);
    expect(me()!.coins).toBe(after);
  });
  it('before grade 1 nobody is asked about the change', async () => {
    newPlayer({ coins: 200, gr: 1 });
    render(Shop);
    await buy();
    expect(document.querySelector('dialog[aria-label="שאלת בונוס"]')).toBeNull();
  });
  it('the collection is empty at first, and then holds what was bought', async () => {
    newPlayer({ coins: 200, gr: 0 });
    render(Shop);
    await user.click(button(/האוסף שלי/));
    expect(seen().getByText(/אין לך כלום באוסף/)).toBeDefined();
    await user.click(button(/סקווישים/));
    await buy();
    await user.click(button(/האוסף שלי/));
    expect(document.querySelectorAll('.mineg button')).toHaveLength(1);
  });
});

describe('a drawing', () => {
  const pen = {
    sheet: 0,
    createRadialGradient: () => ({ addColorStop() {} }),
    stroke: vi.fn(),
    putImageData: vi.fn(),
    getImageData: () => ({ n: ++pen.sheet }),
  };
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy(pen, { get: (own: Record<string, unknown>, k: string) => own[k] ?? (() => {}) }) as never,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/webp;x');
    vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100));
    HTMLCanvasElement.prototype.setPointerCapture = () => {};
  });
  afterEach(() => vi.restoreAllMocks());
  const finger = (type: string, x: number, y: number) =>
    seen()
      .getByLabelText('דף ציור')
      .dispatchEvent(Object.assign(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }), { pointerId: 1 }));
  const stroke = () => {
    finger('pointerdown', 10, 10);
    finger('pointermove', 60, 60);
    finger('pointerup', 60, 60);
  };
  it('an empty sheet does not wake up, also one whose only line was taken back', async () => {
    render(DrawFriend);
    await user.click(button(/מְעִירִים/));
    expect(me()!.pals).toBeUndefined();
    stroke();
    await user.click(button('צעד אחורה'));
    expect(pen.putImageData).toHaveBeenCalledOnce();
    await user.click(button(/מְעִירִים/));
    expect(me()!.pals).toBeUndefined();
  });
  it('wakes up with the eyes where they were put, and goes to the cabin, which has room for three', async () => {
    const pal = (src: string) => ({ src, eyes: [] }),
      [older, old] = [pal('b'), pal('c')];
    newPlayer({ pals: [pal('a'), older, old] });
    await goBy(() => (location.hash = 'draw'));
    render(DrawFriend);
    await user.click(button('אדום'));
    expect(button('אדום').getAttribute('aria-pressed')).toBe('true');
    stroke();
    finger('pointermove', 90, 90); // the finger is up: no line
    expect(pen.stroke).toHaveBeenCalledTimes(2);
    await user.click(button('עיניים'));
    finger('pointerdown', 40, 20);
    await user.click(button(/מְעִירִים/));
    expect(me()!.pals).toEqual([older, old, { src: 'data:image/webp;x', eyes: [[0.4, 0.2]] }]);
    await pass(3200);
    expect(location.hash).toBe('');
  });
  it('without eyes it gets a pair', async () => {
    render(DrawFriend);
    stroke();
    await user.click(button(/מְעִירִים/));
    expect(me()!.pals![0]!.eyes).toHaveLength(2);
  });
});

it('the board of a journey’s task counts what is right at the first try', () => {
  journeyOf(me()!);
  const open = (right: number) => {
    render(TaskBoard, { good: [false, ...Array.from({ length: right }, () => true)], n: QUESTIONS });
    const words = [
      seen()
        .getByRole('img', { name: /תשובות נכונות/ })
        .getAttribute('aria-label'),
      document.body.textContent,
    ];
    tidy();
    return words.join(' ');
  };
  expect(open(1)).toContain(`1 תשובות נכונות מתוך ${NEEDED}`);
  expect(open(1)).toContain(`צריך עוד ${NEEDED - 1}`);
  expect(open(NEEDED)).toContain('החלק ייבנה');
});

describe('the note about the dictation', () => {
  const day = (plus: number) => new Date(Date.now() + plus * 864e5).toLocaleDateString('sv');
  it.each([
    [3, /הכתבה ביום .* עוד 3 ימים/],
    [1, /מחר!/],
    [0, /היום ההכתבה!.*בהצלחה/],
  ])('%i days before', (plus, says) => {
    newPlayer({ dict: { title: 'x', words: [], sents: [], on: day(plus) } });
    render(DictationNote);
    expect(seen().getByRole('link').textContent.replace(/\s+/g, ' ')).toMatch(says);
  });
  it('is gone once the day has passed, or when there is none', () => {
    newPlayer({ dict: { title: 'x', words: [], sents: [], on: day(-1) } });
    render(DictationNote);
    expect(seen().queryByRole('link')).toBeNull();
    expect(day(0)).toBe(today());
  });
});

it('memory: extra tries take from the score, but not below 40', () => {
  memoryDone(SUB.heb!, 1, 3, 3);
  memoryDone(SUB.heb!, 1, 3, 5);
  memoryDone(SUB.heb!, 1, 3, 50);
  expect(me()!.hist.map((h) => h.s)).toEqual([100, 80, 40]);
});

it('every link out of the privacy page opens beside the site, and tells it nothing', () => {
  render(Privacy);
  const out = seen()
    .getAllByRole<HTMLAnchorElement>('link')
    .filter((a) => /^https?:/.test(a.getAttribute('href')!));
  expect(out.length).toBeGreaterThan(0);
  for (const a of out) expect([a.target, a.rel, a.href.startsWith('https:')]).toEqual(['_blank', 'noopener', true]);
});
