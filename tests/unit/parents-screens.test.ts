// @vitest-environment happy-dom
/** Who plays, and what is for parents: signing up and in, the dictation, the report and the backup, pressed as they are used. */
import { screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { button, pass, render, seen, tidy, user } = await import('./pressing.ts');
const { newPlayer, played } = await import('./player.ts');
const { S, enter, me, shared } = await import('../../src/core.ts');
const { codeHash } = await import('../../src/secret-code.ts');
const { today } = await import('../../src/util.ts');
const { default: Players } = await import('../../src/ui/Players.svelte');
const { default: Dictation } = await import('../../src/ui/Dictation.svelte');
const { default: Report } = await import('../../src/ui/Report.svelte');
const { default: Backup } = await import('../../src/ui/Backup.svelte');

const press = async (code: string) => {
  for (const k of code) await user.click(button(k));
  await pass(200);
};
/** The parents' lock, which is on the page itself. */
const unlock = async () => {
  const [a, b] = document.querySelector('.gate [dir]')!.textContent.match(/\d+/g)!.map(Number) as [number, number];
  await user.type(screen.getByLabelText('התשובה'), String(a * b));
  await user.click(screen.getByRole('button', { name: 'אישור' }));
  await pass(1);
};
beforeEach(() => void newPlayer());
afterEach(async () => {
  await pass(500);
  tidy();
  document.querySelectorAll('dialog').forEach((d) => d.remove());
});

describe('who plays', () => {
  const done = vi.fn();
  const open = (players: { name: string; code?: string; g?: 'm' | 'f' }[]) => {
    newPlayer();
    const base = S.players[0]!;
    S.players = players.map((p) => ({ ...base, ...p, code: p.code ? codeHash(p.code) : '' }));
    enter();
    done.mockClear();
    render(Players, { done });
  };
  it('signing up: what is missing is said one thing at a time, and then the child is in', async () => {
    open([]);
    const go = () => user.click(button(/יוצאים להרפתקה/)),
      note = () => seen().getByRole('alert').textContent;
    await go();
    expect(note()).toContain('בֵּן');
    await user.click(button(/בַּת/));
    expect(note()).toContain('כִּתָּה');
    await user.click(button('כיתה ג׳'));
    expect(note()).toContain('4 ספרות');
    await user.click(button('דובי דבש'));
    await press('1234');
    expect(note()).toContain('השם');
    await user.type(seen().getByPlaceholderText('השם שלך'), 'תמר{Enter}'); // "go" on the keyboard of a phone
    expect(done).toHaveBeenCalledOnce();
    expect(me()).toMatchObject({ name: 'תמר', g: 'f', gr: 4, avatar: expect.stringMatching(/^h:/), coins: 0 });
    expect(me()!.code).not.toContain('1234');
  });
  it('a code lets in, a wrong one does not, and after five wrong ones even the right one waits', async () => {
    open([{ name: 'א', code: '1234' }]);
    await user.click(seen().getByText('א'));
    await press('1111');
    expect(seen().getByText(/הקוד לא נכון/)).toBeDefined();
    expect(me()).toBeUndefined();
    for (let i = 0; i < 4; i++) await press('1111');
    await press('1234');
    expect(seen().getByText(/מחכים חצי דקה/)).toBeDefined();
    await pass(31_000);
    await press('1234');
    expect(me()?.name).toBe('א');
    expect(done).toHaveBeenCalledOnce();
  });
  it('a player without a code is in at once; an old one is asked if boy or girl', async () => {
    open([{ name: 'ב', g: undefined }]);
    await user.click(seen().getByText('ב'));
    expect(done).not.toHaveBeenCalled();
    await user.click(button(/בֵּן/));
    expect([me()!.g, done.mock.calls.length]).toEqual(['m', 1]);
  });
  it('a guest only picks a grade, and is on no list', async () => {
    open([]);
    await user.click(button(/סיור כאורחים/));
    await user.click(button('גן חובה'));
    expect(me()).toMatchObject({ name: 'אורח', gr: 1 });
    expect(S.players).toEqual([]);
  });
  it('a player is deleted on the second tap, behind the lock', async () => {
    open([{ name: 'א', code: '1234' }, { name: 'ב' }]);
    await user.click(seen().getByText('א'));
    await user.click(button('✕'));
    expect(S.players).toHaveLength(2);
    await user.click(button('למחוק? כן'));
    await unlock();
    expect(S.players.map((p) => p.name)).toEqual(['ב']);
    expect(seen().queryByText('א')).toBeNull();
  });
  it('a forgotten code: behind the lock, a new one is pressed twice', async () => {
    open([{ name: 'א', code: '1234' }]);
    await user.click(seen().getByText('א'));
    await user.click(button(/שכחתי/));
    await unlock();
    const dialog = document.querySelector('#codes')!,
      type = async (code: string) => {
        for (const k of code) await user.click(dialog.querySelector(`[data-k="${k}"]`)!);
        await pass(200);
      };
    await type('5678');
    await type('5679');
    expect(dialog.querySelector('[role=status]')!.textContent).toContain('לא היו אותו דבר');
    await type('5678');
    await type('5678');
    expect(S.players[0]!.code).toBe(codeHash('5678'));
    expect(done).toHaveBeenCalledOnce();
  });
});

describe('the teacher’s message', () => {
  const allow = vi.fn(async () => true);
  const read = async (text: string) => {
    render(Dictation, { allow });
    await user.click(seen().getByLabelText('ההודעה של המורה'));
    await user.paste(text);
    await user.click(button(/מוצאים את המילים/));
  };
  beforeEach(() => void allow.mockResolvedValue(true));
  it('its words are found, one is taken off and one is corrected, and they are kept until the day', async () => {
    await read('הכתבה ביום רביעי:\nחֹרֶף, גֶּשֶׁם, טִפְטוּף');
    const words = () => seen().getAllByLabelText<HTMLInputElement>(/^בלי ניקוד/);
    expect(words()).toHaveLength(3);
    await user.click(button(/להוריד את גֶּשֶׁם/));
    await user.clear(words()[0]!);
    await user.type(words()[0]!, 'חורף');
    await user.click(button(/שמירה/));
    await pass(1);
    expect(me()!.dict!.words.map((w) => w[0])).toEqual(['חורף', 'טפטוף']);
    expect(new Date(`${me()!.dict!.on}T00:00`).getDay()).toBe(3);
    expect(seen().getByText(/2 מילים/)).toBeDefined();
    await user.click(button(/מחיקה/));
    await pass(1);
    expect(me()!.dict).toBeUndefined();
  });
  it('nothing is kept without the parents, nor for a day that has passed', async () => {
    await read('שלום, ילדה');
    allow.mockResolvedValue(false);
    await user.click(button(/שמירה/));
    expect(me()!.dict).toBeUndefined();
    allow.mockResolvedValue(true);
    const day = seen().getByLabelText<HTMLInputElement>(/יום ההכתבה/);
    day.value = '2020-01-01';
    day.dispatchEvent(new Event('input', { bubbles: true }));
    await user.click(button(/שמירה/));
    expect(me()!.dict).toBeUndefined();
  });
  it('a message with no Hebrew is told so', async () => {
    await read('hello 123');
    expect(seen().getByText(/לא מצאתי מילים/)).toBeDefined();
  });
  it('one that was shared into the site opens on its words', async () => {
    shared.text = 'הַכְתָּבָה: בַּיִת, גַּן';
    render(Dictation, { allow });
    await pass(1);
    expect(seen().getAllByLabelText(/^בלי ניקוד/).length).toBeGreaterThanOrEqual(2);
    expect(shared.text).toBe('');
  });
});

describe('the report', () => {
  it('shows the week, and a subject’s detail once it is opened', async () => {
    newPlayer({
      hist: [played('math-addsub', Date.now(), 80), played('math-addsub', Date.now(), 100)],
      gs: { add: { n: 10, ok: 9, r: '1111111110', t: Date.now(), sub: 'math' } },
    });
    const { container } = render(Report);
    expect(seen().getByRole('img', { name: /7 הימים האחרונים: .*2$/ })).toBeDefined();
    expect(container.querySelectorAll('.levels')).toHaveLength(0);
    const math = container.querySelector<HTMLDetailsElement>('details.rsub')!;
    math.open = true;
    math.dispatchEvent(new Event('toggle'));
    await pass(1);
    expect(container.querySelectorAll('.levels')).toHaveLength(1);
    expect(math.querySelector('.rrow')!.textContent).toMatch(/90%\s*10 שאלות/);
  });
  it('is copied as text for the teacher, or says that it could not be', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(Report);
    await user.click(button(/העתקת הדוח/));
    await pass(1);
    expect(writeText.mock.calls[0]![0]).toContain('נועם');
    expect(document.querySelector('.toast')!.textContent).toContain('הועתק');
    writeText.mockRejectedValue(new Error('no'));
    await user.click(button(/העתקת הדוח/));
    await pass(1);
    expect(document.body.textContent).toContain('לא הצלחתי להעתיק');
  });
});

it('the backup is a file named by its day, and a file of something else is turned away', async () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} });
  const { container } = render(Backup),
    before = JSON.stringify(S.players);
  await user.click(button(/שמירת גיבוי/));
  expect((click.mock.contexts[0] as HTMLAnchorElement).download).toMatch(/^lomdim-backup-\d{4}-\d\d-\d\d\.json$/);
  await user.upload(container.querySelector<HTMLInputElement>('input')!, new File(['{"a":1}'], 'x.json'));
  await vi.waitFor(() => expect(document.body.textContent).toContain('⚠️'));
  expect(JSON.stringify(S.players)).toBe(before);
  expect(today()).toMatch(/^\d{4}-/);
  click.mockRestore();
});
