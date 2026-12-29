// @vitest-environment happy-dom
/** The bonus games played through: the minute's challenge, the balloon race, and the screen at the end of a round. */
import { screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { button, goBy, pass, render, seen, tidy, user } = await import('./pressing.ts');
const { newPlayer } = await import('./player.ts');
const { S, me } = await import('../../src/core.ts');
const { SUB } = await import('../../src/content/subjects.ts');
const arcade = await import('../../src/arcade.ts');
const { today } = await import('../../src/util.ts');
const { newSquishy } = await import('../../src/cabin/squishy.ts');
const { show } = await import('../../src/ui/screen.ts');
const { default: VisitCount } = await import('../../src/ui/VisitCount.svelte');
const { default: Finish } = await import('../../src/ui/Finish.svelte');

const math = SUB.math!,
  addsub = math.topics.find((t) => t.id === 'addsub')!;
const text = (sel: string) => document.querySelector(sel)!.textContent.replace(/\s+/g, ' ').trim();
beforeEach(() => {
  newPlayer({ quest: today() });
  S.a11y = {};
});
afterEach(async () => {
  await goBy(() => (location.hash = ''));
  await pass(3000);
  tidy();
  show(VisitCount, {}); // nothing of the last game stays on the screen
});

describe('the time challenge', () => {
  const start = async () => {
    await goBy(() => arcade.startMode(math, addsub, 'speed', 'math'));
    await pass(3 * 800 + 50);
  };
  const answer = async (right: boolean) => {
    const q = arcade.SP!.q!,
      i = q.opts!.findIndex((o) => (o.v === q.ans) === right);
    await user.click(document.querySelector(`.opt[data-k="${i}"]`)!);
  };
  it('counts down, then right answers add up and a wrong one costs three seconds and shows the right one', async () => {
    await goBy(() => arcade.startMode(math, addsub, 'speed', 'math'));
    await pass(20);
    expect(text('.count')).toBe('3');
    await pass(3 * 800 + 50);
    await answer(true);
    expect(arcade.SP).toMatchObject({ good: 1, streak: 1 });
    await pass(300);
    const left = arcade.SP!.left;
    await answer(false);
    expect(left - arcade.SP!.left).toBeGreaterThanOrEqual(3000);
    expect(document.querySelectorAll('.opt.ok')).toHaveLength(1);
    expect(arcade.SP).toMatchObject({ good: 1, bad: 1, streak: 0 });
    expect(me()!.mist).toHaveLength(1);
  });
  it('ends when the minute is over: the score is kept, and it is a record only when it is better', async () => {
    await start();
    for (let i = 0; i < 9; i++) {
      await answer(true);
      await pass(300);
    }
    await pass(62_000);
    expect(arcade.SP!.fin).toBe(true);
    expect(text('.score')).toBe('9 בדקה');
    expect(me()!.best).toEqual({ 'speed-math-addsub': 9 });
    expect(me()!.hist.at(-1)).toMatchObject({ sub: 'math', tp: 'speed', s: 60 });
    expect(me()!.squishies).toHaveLength(1);
    await user.click(document.querySelector('#again')!);
    await pass(3 * 800 + 62_000);
    expect(me()!.best).toEqual({ 'speed-math-addsub': 9 });
    expect(text('.q')).toContain('9');
  });
  it('lasts twice as long for who asked for more time', async () => {
    S.a11y = { slow: true };
    await start();
    await pass(70_000);
    expect(arcade.SP!.fin).toBe(false);
    await pass(55_000);
    expect(arcade.SP!.fin).toBe(true);
  });
});

describe('the balloon race', () => {
  const pop = async (right: boolean) => {
    const b = arcade.B!.bals.find((x) => !x.popped && (x.o.v === arcade.B!.q!.ans) === right)!;
    b.el.dispatchEvent(new Event('pointerdown', { cancelable: true }));
    await pass(1);
  };
  beforeEach(async () => {
    await goBy(() => arcade.startMode(math, addsub, 'balloons', 'math'));
    await pass(20);
  });
  it('fifteen right balloons win it', async () => {
    for (let i = 0; i < 15; i++) {
      await pop(true);
      await pass(850);
    }
    await pass(800);
    expect(text('.score')).toBe('🎈 15 מתוך 15');
    expect(me()!.hist.at(-1)).toMatchObject({ tp: 'balloons', s: 100 });
    expect(me()!.squishies).toHaveLength(1);
  });
  it('three wrong ones take the hearts, and the race is over without a prize', async () => {
    for (let i = 0; i < 3; i++) await pop(false);
    expect(text('.counts')).toContain('🤍🤍🤍');
    await pass(2000);
    expect(text('.score')).toBe('🎈 0 מתוך 15');
    expect(me()!.squishies).toHaveLength(0);
  });
  it('the right answer that flies away costs a heart, and another question comes', async () => {
    const first = arcade.B!.qn;
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(10);
    arcade.B!.bals.forEach((b) => (b.y = -200));
    await pass(1500);
    expect(arcade.B!.hearts).toBe(2);
    expect(arcade.B!.qn).toBe(first + 1);
    vi.restoreAllMocks();
  });
});

describe('the end of a round', () => {
  const again = vi.fn(),
    sq = newSquishy(),
    props = { back: 'math', title: 'חיבור', sq, msg: 'כל הכבוד! 👏', score: '⭐ 7 מתוך 10', again };
  it('offers another round, and the bonus game only after the daily path', async () => {
    newPlayer();
    render(Finish, { ...props, bonus: { s: math, t: addsub } });
    expect(seen().getByText(/נפתח כאן משחק בונוס/)).toBeDefined();
    await user.click(button(/שוב/));
    expect(again).toHaveBeenCalledOnce();
    tidy();
    newPlayer({ quest: today() });
    render(Finish, { ...props, bonus: { s: math, t: addsub } });
    expect(button(/משחק בונוס/).dataset.mode).toMatch(/^(balloons|speed|memory)$/);
  });
  it('after a hard round the way leads to the lesson, otherwise home', () => {
    render(Finish, { ...props, learn: 'math-addsub', note: 'הפסקה' });
    expect(
      seen()
        .getByRole('link', { name: /לומדים/ })
        .getAttribute('href'),
    ).toBe('#math-addsub-learn');
    expect(seen().getByText('הפסקה')).toBeDefined();
    tidy();
    render(Finish, { ...props, got: false, best: 12 });
    expect(seen().getByRole('link', { name: /ראשי/ }).getAttribute('href')).toBe('#');
    expect(screen.getByText(/עוד קצת וזוכים/)).toBeDefined();
  });
  it('a squishy that is won can be squeezed', async () => {
    me()!.squishies.push(sq);
    render(Finish, props);
    expect(seen().getAllByText(sq.name)[0]).toBeDefined();
    await user.click(button('למעוך את הסקווישי'));
    expect(document.querySelector('.squish')).not.toBeNull();
  });
});
