// @vitest-environment happy-dom
/**
 * The parts of the screens, each alone, pressed as a child presses them (Testing Library): what is found is what is seen or
 * read aloud – the name of a button, not its class – so a part that looks right and cannot be used fails here.
 */
import { screen, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { asked, button, children, render, said, seen, tidy, user } = await import('./pressing.ts');
const { newPlayer, played } = await import('./player.ts');
const { SUB } = await import('../../src/content/subjects.ts');
const { G_, ask } = await import('../../src/content/games.ts');
const { GRADES, me } = await import('../../src/core.ts');
const { MAX_LV } = await import('../../src/levels.ts');
const round = await import('../../src/round.ts');
const { adultGate } = await import('../../src/parent-lock.ts');
const { topicsFor } = await import('../../src/grades.ts');
const { default: Keypad } = await import('../../src/ui/Keypad.svelte');
const { default: GradePick } = await import('../../src/ui/GradePick.svelte');
const { default: PayWithCoins } = await import('../../src/ui/PayWithCoins.svelte');
const { default: PutInOrder } = await import('../../src/ui/PutInOrder.svelte');
const { default: Memory } = await import('../../src/ui/Memory.svelte');
const { default: Levels } = await import('../../src/ui/Levels.svelte');
const { default: Certificate } = await import('../../src/ui/Certificate.svelte');

beforeEach(() => void newPlayer());
afterEach(tidy);

describe('the keys of the secret code', () => {
  it('four digits open, a fifth is not taken, and the last can be taken back', async () => {
    const full = vi.fn(),
      { container } = render(Keypad, { full });
    const dots = () => container.querySelectorAll('.codedots .on').length;
    for (const k of ['1', '2', '3']) await user.click(button(k));
    await user.click(button('⌫'));
    expect(dots()).toBe(2);
    for (const k of ['4', '5', '6']) await user.click(button(k));
    expect(dots()).toBe(4);
    await vi.advanceTimersByTimeAsync(200);
    expect(full).toHaveBeenCalledOnce();
  });
});

it('the grade that is chosen is said to be chosen', async () => {
  const pick = vi.fn();
  render(GradePick, { cur: 3, pick });
  expect(
    seen()
      .getAllByRole('button')
      .map((b) => b.textContent),
  ).toEqual([...GRADES]);
  expect(seen().getByRole('button', { pressed: true })).toBe(button(GRADES[3]!));
  await user.click(button(GRADES[5]!));
  expect(pick).toHaveBeenCalledExactlyOnceWith(5);
});

describe('paying', () => {
  const pay = async () => {
    const q = await asked('fin-money', 'mPay', { price: 7, ans: 7, denoms: [1, 2, 5, 10] }),
      { container } = render(PayWithCoins, { q, children });
    const purse = within(container.querySelector<HTMLElement>('.purse')!),
      counter = within(container.querySelector<HTMLElement>('.counter')!);
    return {
      put: (v: string) => user.click(purse.getByRole('button', { name: v })),
      take: (v: string) => user.click(counter.getByRole('button', { name: v })),
      sum: () => container.querySelector('.eq')!.textContent,
    };
  };
  it('too little and too much are told apart, and by how much', async () => {
    const { put, take, sum } = await pay();
    await put('5');
    await user.click(button(/משלמים/));
    expect(said()).toContain('חסר עוד 2');
    round.G!.busy = false;
    await put('10');
    await user.click(button(/משלמים/));
    expect(said()).toContain('8 ₪ יותר מדי');
    round.G!.busy = false;
    await take('10');
    expect(sum()).toBe('5 ₪');
  });
  it('the exact price is right, whatever it is paid with', async () => {
    const { put } = await pay();
    for (const v of ['2', '2', '2', '1']) await put(v);
    await user.click(button(/משלמים/));
    expect(round.G!.good).toBe(1);
  });
});

it('a sentence put in order: a wrong order is told, a word goes back, and the right one counts', async () => {
  const q = await asked('heb-sentence', 'sentence'),
    right = q.alts![0]!.split(' ');
  render(PutInOrder, { q, children });
  const press = async (words: string[]) => {
    for (const w of words) await user.click(seen().getAllByRole('button', { name: w }).at(-1)!);
  };
  const wrong = [right.toReversed(), right.with(0, right[1]!).with(1, right[0]!)].find(
    (ws) => !q.alts!.includes(ws.join(' ')),
  )!;
  await press(wrong);
  expect(seen().getByText(/נַסּוּ סֵדֶר אַחֵר/)).toBeDefined();
  expect(round.G!.good).toBe(0);
  round.G!.busy = false;
  await user.click(button(/מֵהַהַתְחָלָה/));
  await press(right);
  expect(round.G!.busy).toBe(true); // answered: the next question is on its way
  expect(
    seen()
      .queryAllByRole('button')
      .filter((b) => b.closest('#tiles')),
  ).toEqual([]);
});

it('memory: a card says what is on it only once it is turned, and a pair stays open', async () => {
  newPlayer({ gr: 0 });
  const [s, t] = Object.values(SUB)
    .flatMap((x) => topicsFor(x).map((y) => [x, y] as const))
    .find(([, y]) => y.pairs && !y.mix)!;
  render(Memory, { s, t, l: 1, back: 'eng' });
  const closed = () => seen().queryAllByRole('button', { name: /^קלף \d+$/ });
  expect(closed()).toHaveLength(6);
  const names: string[] = [];
  const cards = closed();
  for (let i = 0; i < 6; i += 2) {
    await user.click(cards[i]!);
    await user.click(cards[i + 1]!);
    names.push(cards[i]!.getAttribute('aria-label')!, cards[i + 1]!.getAttribute('aria-label')!);
    await vi.advanceTimersByTimeAsync(1200);
  }
  expect(names.filter((n) => n.startsWith('קלף'))).toEqual([]);
  for (const name of new Set(names))
    for (const [i, n] of names.entries())
      if (n === name && cards[i]!.getAttribute('aria-label')!.startsWith('קלף')) await user.click(cards[i]!);
  expect(closed()).toHaveLength(0);
  expect(button(/שוב/)).toBeDefined();
});

describe('the levels a parent sets', () => {
  const s = SUB.math!;
  it('go up and down by one, not past the ends, and only behind the lock', async () => {
    const [first] = topicsFor(s),
      key = `math-${first!.id}`,
      allow = vi.fn(async () => true);
    newPlayer({ lv: { [key]: MAX_LV - 1 } });
    render(Levels, { s, allow });
    const up = button(`להעלות רמה: ${first!.t}`);
    await user.click(up);
    expect(Math.floor(me()!.lv![key]!)).toBe(MAX_LV);
    expect(up.disabled).toBe(true);
    allow.mockResolvedValue(false);
    await user.click(button(`להוריד רמה: ${first!.t}`));
    expect(Math.floor(me()!.lv![key]!)).toBe(MAX_LV);
  });
});

it('the certificate tells the name, the grade and the week', () => {
  newPlayer({ name: 'תמר', gr: 4, hist: [played('math-addsub', Date.now(), 80), played('sci-ani', Date.now(), 100)] });
  render(Certificate);
  expect(seen().getByRole('heading', { name: 'תמר' })).toBeDefined();
  expect(document.querySelector('.cert')!.textContent).toMatch(/כיתה ג׳[\s\S]*2 תרגולים, ציון ממוצע 90/);
});

describe('the parents’ lock', () => {
  const open = () => {
    const answer = adultGate(),
      sum = () => {
        const [a, b] = document.querySelector('.gate [dir]')!.textContent.match(/\d+/g)!.map(Number) as [
          number,
          number,
        ];
        return a * b;
      },
      type = (n: number) => user.type(screen.getByLabelText('התשובה'), String(n));
    return { answer, sum, type };
  };
  it('the right sum opens it', async () => {
    const { answer, sum, type } = open();
    await type(sum());
    await user.click(button('אישור'));
    expect(await answer).toBe(true);
    expect(document.querySelector('.gate')).toBeNull();
  });
  it('a wrong one is told so, and another sum is asked, which opens it', async () => {
    const { answer, sum, type } = open();
    await type(sum() + 1);
    await user.click(button('אישור'));
    expect(screen.getByRole('alert').textContent).toContain('לא נכונה');
    expect(screen.getByLabelText<HTMLInputElement>('התשובה').value).toBe('');
    await type(sum());
    await user.click(button('אישור'));
    expect(await answer).toBe(true);
  });
  it('going back does not open it, whatever is written', async () => {
    const { answer, sum, type } = open();
    await type(sum());
    await user.click(button('ביטול'));
    expect(await answer).toBe(false);
    expect(document.querySelector('.gate')).toBeNull();
  });
});

describe('the example on a lesson page', () => {
  const lesson = (topic: string) => {
    const [s, t] = topic.split('-') as [string, string],
      page = document.createElement('div');
    document.body.append(page);
    SUB[s]!.topics.find((x) => x.id === t)!.learn!(page);
    return page;
  };
  it('"what does not belong?" shows what to choose from, and the answer is one of them', async () => {
    const page = lesson('logic-odd'),
      offered = [...page.querySelectorAll('.kset')].map((x) => x.textContent);
    expect(offered).toHaveLength(4);
    await user.click(within(page).getByRole('button', { name: /מָה הַתְּשׁוּבָה/ }));
    expect(offered).toContain(page.querySelector('.big')!.textContent);
    page.remove();
  });
  it('a sum in the workshop is written as its pictures stand', async () => {
    const page = lesson('math-addsub'),
      pictures = () => page.querySelector('.emojis')!;
    expect(page.querySelector('.lab')!.getAttribute('dir')).toBe('ltr');
    expect(pictures().getAttribute('dir')).toBe('ltr');
    await user.click(page.querySelector('[data-x="a+"]')!);
    expect(pictures().textContent).toBe(`${'🍎'.repeat(5)} ➕ ${'🍏'.repeat(3)}`);
    page.remove();
  });
});

it('what is paid for is named as Hebrew does: "the" goes on the second word of two', () => {
  const said = new Set(Array.from({ length: 300 }, (_, i) => G_.mPay!(1, 3) && ask('mPay', 1, i).q));
  expect([...said].filter((q) => q.includes('ערכת'))).not.toEqual([]);
  for (const q of said) expect(q).not.toContain('הערכת');
  expect([...said].some((q) => q.endsWith('על ערכת הציור'))).toBe(true);
});
