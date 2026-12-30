/** Small helpers shared by every module. */
import type { QOption } from './types.ts';

/** The page's screen area: every screen is drawn into it. */
export const app = document.getElementById('app')!;
/** querySelector for elements the screen just rendered (typed as present; check the result where it may be absent). */
export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T =>
  root.querySelector<T>(sel)!;

/** The same hour, days ago (a day is not always 24 hours: the clock changes twice a year). */
export function ago(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}
/** A local date as YYYY-MM-DD (daily rewards change at the child's midnight, not UTC's). */
export const today = (daysAgo = 0): string => ago(daysAgo).toLocaleDateString('sv');

/** `v`, but not under `min` nor over `max`. */
export const clamp = (min: number, v: number, max: number): number => Math.max(min, Math.min(max, v));
/** Random integer in [a, b]. */
export const rnd = (a: number, b: number): number => a + Math.floor(Math.random() * (b - a + 1));

/** Shuffled copy (Fisher–Yates). */
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export const pick = <T>(a: readonly T[], n: number): T[] => shuffle(a).slice(0, n);
/** `n` random items of the list, other than `not` (a question's wrong answers). */
export const others = <T>(a: readonly T[], not: T, n = 3): T[] =>
  pick(
    a.filter((x) => x !== not),
    n,
  );
export const one = <T>(a: readonly T[]): T => a[rnd(0, a.length - 1)]!;
/** What is `from` at level 1 and `to` at level 10, and on its way between them. */
export const grow = (level: number, from: number, to: number): number =>
  Math.round(from + ((to - from) * (level - 1)) / 9);

/** The part of a list, written from the easy to the hard, that a level asks from: half of it (or `size`), moving on from level to level. */
export const forLevel = <T>(
  list: readonly T[],
  level: number,
  size = Math.max(12, Math.ceil(list.length / 2)),
): readonly T[] => {
  const from = grow(level, 0, Math.max(0, list.length - size));
  return list.slice(from, from + size);
};

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape text for safe use inside HTML. */
export const esc = (s: unknown): string => String(s).replace(/[&<>"']/g, (c) => ENTITIES[c]!);

/** A big math expression line (left-to-right even in the RTL page). */
export const eq = (t: string | number): string => `<div class="big eq">${t}</div>`;

/** `n` shuffled number options around `ans` (never below `min`). */
export function numOpts(ans: number, n = 4, min = 0): QOption[] {
  const s = new Set([ans]);
  const spread = Math.max(3, Math.round(ans * 0.3) || 3);
  for (let tries = 0; s.size < n && tries < 80; tries++) {
    const v = ans + rnd(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    if (v >= min) s.add(v);
  }
  return shuffle([...s]).map((v) => ({ v, l: v }));
}

/** Word options: the answer and 3 of the wrong answers, shuffled. */
export const wordOpts = (ans: string, wrong: readonly string[], extra: Partial<QOption> = {}): QOption[] =>
  shuffle([ans, ...pick(wrong, 3)]).map((v) => ({ v, l: v, w: 1, ...extra }));

/** A repeatable random sequence in [0, 1) from a 32-bit seed (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A learn page of a few explanations, one under the other. */
export const tips =
  (...ts: string[]) =>
  (el: HTMLElement) => {
    el.innerHTML = ts.map((t) => `<div class="tip">${t}</div>`).join('');
  };
/** A learn page with a few more lines at its end. */
export const addTo = (learn: (el: HTMLElement) => void, html: string) => (el: HTMLElement) => {
  learn(el);
  el.insertAdjacentHTML('beforeend', html);
};
/** "Not that": the element shakes (again, if it already did). */
export function shake(el: HTMLElement) {
  el.classList.remove('shk');
  void el.offsetWidth;
  el.classList.add('shk');
}
/** The season outside, in Israel's part of the world: winter from December, spring from March. */
export const season = (now = new Date()) =>
  (['winter', 'spring', 'summer', 'autumn'] as const)[Math.floor(((now.getMonth() + 1) % 12) / 3)]!;
/** The light of an hour; the lamp in the room goes out at night. */
export const lightAt = (h = new Date().getHours()) =>
  h >= 19 || h < 6 ? 'night' : h < 9 ? 'dawn' : h >= 16 ? 'dusk' : 'day';
/** Later, when the phone has nothing better to do. */
export const idle = (work: () => void): void => void (globalThis.requestIdleCallback ?? setTimeout)(() => work());
/** When the page gets wider or narrower; not when a scroll hides the address bar, which only makes it taller. */
export function onNewWidth(work: () => void) {
  let was = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === was) return;
    was = innerWidth;
    work();
  });
}

/** A short name for a text: its 53-bit hash (cyrb53). */
export function fingerprint(text: string) {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
