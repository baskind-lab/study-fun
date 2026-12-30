/** How hard each topic is for this child: a level that follows the answers (1.00 – 10.99 per topic and game). */
import { grOf, me, save, toast } from './core.ts';
import { tone } from './sounds.ts';
import type { Player } from './types.ts';
import { clamp } from './util.ts';

export const MAX_LV = 10;
/** Older children start a new topic a few levels up. */
const START = [1, 1, 1, 1, 3, 5];
export const lvGet = (key: string): number => me()?.lv?.[key] || START[grOf()]!;
/** A parent sets the level by hand: one step up or down. */
export function lvStep(p: Player, key: string, by: 1 | -1) {
  (p.lv ??= {})[key] = clamp(1, Math.floor(lvGet(key)) + by, MAX_LV);
  save();
}
/** Level to play now: the fraction is the chance of the next level up. */
export const lvPick = (x: number): number =>
  Math.min(MAX_LV, Math.floor(x) + (Math.random() < x - Math.floor(x) ? 1 : 0));
/** The level at which a topic earns its sticker. */
export const STICKER_LV = 5;
/** About three right answers in a row climb a level; a mistake slips back half a level. */
export function lvAdj(key: string, ok: boolean) {
  const p = me();
  if (!p || !key) return;
  p.lv ??= {};
  const old = lvGet(key);
  const next = clamp(1, old + (ok ? 0.34 : -0.5), MAX_LV + 0.99);
  p.lv[key] = next;
  // a topic (subject-topic, not a game mode) that reaches it earns a sticker; the level itself is nobody's business
  if (old < STICKER_LV && next >= STICKER_LV && key.split('-').length === 2)
    setTimeout(() => {
      toast('🏅 מדבקה חדשה!', 'fire');
      tone([
        [523, 0.1],
        [784, 0.1],
        [1046, 0.25],
      ]);
    }, 500);
}
