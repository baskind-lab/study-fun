// @vitest-environment happy-dom
/** 🪙 Coins: given, saved and shown; and 🏅 stickers for what was learned. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Player } from '../../src/types.ts';

await import('./quiet-app.ts');
const { newPlayer, played, saved } = await import('./player.ts');
const { enter } = await import('../../src/core.ts');
const { addCoins, coinsOf, taskDone } = await import('../../src/shop.ts');
const { earned, stickersHTML, weekStats } = await import('../../src/stickers.ts');

const toasts = () => [...document.querySelectorAll('.toast')].map((x) => x.textContent);
let p: Player;
beforeEach(() => {
  vi.runOnlyPendingTimers();
  document.querySelectorAll('.toast, .coinfly, .coins').forEach((x) => x.remove());
  p = newPlayer({ coins: 10 });
});

describe('coins', () => {
  it('are added, saved, shown everywhere, and fly for a moment', () => {
    document.body.insertAdjacentHTML('beforeend', '<b class="coins">10</b><b class="coins">10</b>');
    addCoins(7, 'כל הכבוד');
    expect([p.coins, saved()!.coins]).toEqual([17, 17]);
    expect([...document.querySelectorAll('.coins')].map((x) => x.textContent)).toEqual(['17', '17']);
    expect(document.querySelector('.coinfly')!.textContent).toBe('+7 🪙');
    expect(toasts()).toEqual(['כל הכבוד']);
    vi.advanceTimersByTime(1200);
    expect(document.querySelector('.coinfly')).toBeNull();
  });
  it('say nothing without a reason, and nothing flies for no coins or no child', () => {
    addCoins(1);
    expect(toasts()).toEqual([]);
    vi.advanceTimersByTime(1200);
    addCoins(0, 'x');
    enter(undefined);
    addCoins(5, 'x');
    taskDone(3);
    expect(document.querySelector('.coinfly')).toBeNull();
    expect([toasts(), p.coins]).toEqual([[], 11]);
  });
  it('none yet is 0', () => expect([coinsOf(undefined), coinsOf({} as Player), coinsOf(p)]).toEqual([0, 0, 10]));
  it('a finished task pays 5 and one for each right answer, tells it, and counts the day', () => {
    taskDone(8);
    expect(toasts()).toEqual(['🪙 +13 על סיום המשימה!']);
    expect(saved()).toMatchObject({ coins: 23, streak: { n: 1 } });
    taskDone();
    expect(p.coins).toBe(28);
  });
});

describe('stickers', () => {
  it('one for each topic at level 5, none for the mixed practice', () => {
    p.lv = { 'math-addsub': 5, 'math-mul': 4.99, 'heb-letters': 9, 'math-mix': 10, balloons: 10 };
    expect(earned(p).map(([s, t]) => `${s.id}-${t.id}`)).toEqual(
      expect.arrayContaining(['math-addsub', 'heb-letters']),
    );
    expect(earned(p)).toHaveLength(2);
    expect(earned(newPlayer())).toEqual([]);
  });
  it('are shown with the badges of the best streak; with none, how to get one', () => {
    expect(stickersHTML(p)).toContain('ומקבלים מדבקה');
    p.streak = { d: '', n: 1, best: 7 };
    const el = document.createElement('div'),
      names = () => {
        el.innerHTML = stickersHTML(p);
        return [...el.querySelectorAll('.stk small')].map((x) => x.textContent);
      };
    expect(names()).toEqual(['3 ימים ברצף', '7 ימים ברצף']);
    p.lv = { 'math-addsub': 5 };
    expect(names()).toEqual(['חיבור וחיסור', '3 ימים ברצף', '7 ימים ברצף']);
    expect(el.querySelector('.stk i')!.textContent).toBe('➕');
    p.streak = undefined;
    expect(names()).toEqual(['חיבור וחיסור']);
  });
});

it('the certificate counts the last seven days, and the seven before them', () => {
  const now = Date.now(),
    DAY = 864e5;
  p.hist = [
    played('math-mul', now - 14 * DAY),
    played('math-mul', now - 14 * DAY + 1),
    played('math-mul', now - 7 * DAY),
    played('heb-read', now - 7 * DAY + 1, 70),
    played('math-mul', now, 85),
    played('math-addsub', now, 85),
    played('gone-x', now, 80),
  ];
  expect(weekStats(p)).toEqual({ n: 4, prev: 2, avg: 80, subs: ['שפה', 'מתמטיקה'] });
  expect(weekStats(newPlayer())).toEqual({ n: 0, prev: 0, avg: null, subs: [] });
});
