/** 🏅 Stickers (one for every topic that reaches level 5) and 📜 a weekly certificate to print. */
import type { Player } from './types.ts';
import { SUBJECTS } from './content/subjects.ts';
import { STICKER_LV } from './levels.ts';
import { STREAK_BADGES } from './streak.ts';

/** The topics with a sticker: [subject, topic]. */
export function earned(p: Player) {
  const lv = p.lv ?? {};
  return SUBJECTS.flatMap((s) =>
    s.topics.filter((t) => !t.mix && (lv[`${s.id}-${t.id}`] ?? 0) >= STICKER_LV).map((t) => [s, t] as const),
  );
}
/** Stickers and streak badges, inside the collection panel: only what was earned, else one line on how to earn them. */
export function stickersHTML(p: Player) {
  const got = earned(p),
    badges = STREAK_BADGES.filter((n) => (p.streak?.best ?? 0) >= n),
    stk = (c: string, ic: string, t: string) =>
      `<span class="stk" style="--c:${c}"><i aria-hidden="true">${ic}</i><small>${t}</small></span>`;
  if (!got.length && !badges.length)
    return `<p class="sub center">🏅 מתרגלים נושא עד שמצליחים בו – ומקבלים מדבקה. 🔥 3 ימים ברצף – תג!</p>`;
  return `<h2>🏅 המדבקות שלי</h2><div class="stickers">${[
    ...got.map(([s, t]) => stk(s.c, t.ic, t.t)),
    ...badges.map((n) => stk('#f97316', '🔥', `${n} ימים ברצף`)),
  ].join('')}</div>`;
}

const DAY = 864e5;
/** This week's numbers: rounds, average score, subjects, and the week before for comparison. */
export function weekStats(p: Player) {
  const now = Date.now(),
    wk = p.hist.filter((h) => h.t > now - 7 * DAY),
    prev = p.hist.filter((h) => h.t <= now - 7 * DAY && h.t > now - 14 * DAY).length,
    avg = wk.length ? Math.round(wk.reduce((a, h) => a + h.s, 0) / wk.length) : null,
    subs = [...new Set(wk.map((h) => SUBJECTS.find((s) => s.id === h.sub)?.t).filter(Boolean))];
  return { n: wk.length, prev, avg, subs };
}
