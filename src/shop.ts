/** Coins, and the shop's squishies (the screen is ui/Shop.svelte). */
import { me, save, toast } from './core.ts';
import { PX, PY } from './cabin/effects.ts';
import type { OwnedSquishy, Player } from './types.ts';
import { KINDS, LOOKS } from './cabin/squishy-kinds.ts';
import { streakTouch } from './streak.ts';

export const coinsOf = (p: Player | undefined): number => p?.coins || 0;
/** Give coins: updates every count on the screen and flies "+n 🪙" from the last tap. */
export function addCoins(n: number, why = '') {
  const p = me();
  if (!p || !n) return;
  p.coins = coinsOf(p) + n;
  save();
  for (const c of document.querySelectorAll('.coins')) c.textContent = String(p.coins);
  document.querySelector('.menub')?.animate({ scale: [1, 1.25, 1] }, 400); // that is where they go
  const f = document.createElement('div');
  f.className = 'coinfly';
  f.textContent = `+${n} 🪙`;
  f.style.left = PX + 'px';
  f.style.top = PY + 'px';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1100);
  if (why) toast(why);
}
/* squishy catalogue (fixed, so the shop looks the same every visit) */
/** shape, colour, eyes, mouth, pattern, accessory, item, name, price, rare */
type SquishyRow = [string, string, string, string, string, string, string, string, number, number?];
const FIRST = (
  [
    ['round', '#ffb3d1', 'sparkle', 'smile', 'sprinkles', '🎀', '🍓', 'מוצ׳י', 15],
    ['cat', '#b5e8ff', 'big', 'cat', 'spots', '⭐', '🧁', 'פופי', 20],
    ['bunny', '#e2c9ff', 'happy', 'tongue', 'hearts', '🌸', '🍭', 'לולי', 25],
    ['bear', '#ffd2a8', 'dots', 'open', 'spots', '🍃', '🍩', 'בובו', 25],
    ['cat', '#fff0a8', 'sparkle', 'tongue', 'sprinkles', '👑', '🌟', 'מרשי', 30],
    ['round', '#a8f0e6', 'big', 'smile', 'hearts', '🌈', '🍦', 'מנטי', 30],
    ['bunny', '#ffc4c4', 'sparkle', 'cat', 'sprinkles', '🎀', '💖', 'צ׳יקי', 35],
    ['bear', '#c9f7c1', 'happy', 'smile', 'hearts', '⭐', '🍓', 'טופי', 40],
    ['cat', '#ffb3d1', 'sparkle', 'open', 'hearts', '👑', '🧁', 'קוקו המלכה', 60, 1],
    ['round', '#e2c9ff', 'big', 'tongue', 'sprinkles', '🌈', '🌟', 'קשתי הנדירה', 75, 1],
  ] as SquishyRow[]
).map(([shape, color, eyes, mouth, pat, acc, item, name, price, rare], i): ShopSquishy => ({
  id: `sq${i}`,
  shape,
  color,
  eyes,
  mouth,
  pat,
  acc,
  item,
  name,
  p: price * 3,
  rare,
}));
/** One of every other kind; each has its own face, the same one on every visit. */
const MORE = Object.entries(KINDS)
  .filter(([, k]) => k.price)
  .map(([shape, { he, colors, price }], i): ShopSquishy => {
    const at = (list: readonly string[], n: number) => list[(i * n + (i >> 2)) % list.length]!;
    return {
      id: `sq-${shape}`,
      shape,
      color: colors[0]!,
      eyes: at(LOOKS.eyes, 1),
      mouth: at(LOOKS.mouth, 3),
      pat: at(LOOKS.pat, 1),
      acc: at(LOOKS.acc, 1),
      item: at(LOOKS.item, 1),
      name: he.replace(/^ה/, ''),
      p: price! * 3,
      rare: price! >= 40 ? 1 : undefined,
    };
  });
/** The cheapest first. */
export const SQ_SHOP = [...FIRST, ...MORE].toSorted((a, b) => a.p - b.p);
export type ShopSquishy = OwnedSquishy & { p: number; rare?: number };

/* ---------- a finished task: coins (5, and one for every right answer) and the day streak ---------- */
export function taskDone(right = 0) {
  const p = me();
  if (!p) return;
  streakTouch(p);
  addCoins(5 + right, `🪙 +${5 + right} על סיום המשימה!`);
  save();
}
