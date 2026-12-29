/** 🕒 The clock: its drawing, a time in words, and how to read it. */
import { one, rnd } from '../util.ts';
import { grOf } from '../core.ts';
import { m } from './solution-steps.ts';
export type Time = [h: number, m: number];
export function clockSVG(h: number, m: number, num = true) {
  const P = (a: number, r: number) => [(100 + r * Math.sin(a)).toFixed(1), (100 - r * Math.cos(a)).toFixed(1)];
  let s = `<svg viewBox="0 0 200 200" class="clock" role="img" aria-label="שעון"><circle cx="100" cy="100" r="93" fill="#fbf3df" stroke="#5a3519" stroke-width="8"/>`;
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30,
      p = P(a, i % 5 ? 88 : 81),
      q = P(a, 92);
    s += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#3a2414" stroke-width="${i % 5 ? 1 : 3}"/>`;
  }
  if (num)
    for (let n = 1; n <= 12; n++) {
      const p = P((n * Math.PI) / 6, 65);
      s += `<text x="${p[0]}" y="${+p[1]! + 7}" text-anchor="middle" font-size="22" font-weight="800" fill="#3a2414" font-family="Rubik Variable,sans-serif">${n}</text>`;
    }
  const hand = (a: number, r: number, w: number, c: string) => {
    const p = P(a, r);
    return `<line class="hand" x1="100" y1="100" x2="${p[0]}" y2="${p[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  };
  return (
    s +
    hand((((h % 12) + m / 60) * Math.PI) / 6, 46, 8, '#2e1a0b') +
    hand((m * Math.PI) / 30, 78, 4, '#a8442f') +
    `<circle cx="100" cy="100" r="7" fill="#c99a3a" stroke="#2e1a0b" stroke-width="2"/><path class="glass" d="M24 88A78 78 0 0 1 120 25C80 44 52 62 24 88Z"/></svg>`
  );
}
export const fmt = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
const HN = ['', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר', 'אחת עשרה', 'שתים עשרה'];
export function timeWords(h: number, m: number) {
  const nx = (h % 12) + 1;
  if (m === 0) return `השעה ${HN[h]}`;
  if (m === 15) return `${HN[h]} ורבע`;
  if (m === 30) return `${HN[h]} וחצי`;
  if (m === 45) return `רבע ל${HN[nx]}`;
  return m < 30 ? `${HN[h]} ו־${m} דקות` : `${60 - m} דקות ל${HN[nx]}`;
}
/** The minutes to read, from easy to hard: a whole hour, a half, quarters, five by five, any minute. */
const MINUTES = [1, 2, 4, 12, 60].map((parts) => Array.from({ length: parts }, (_, i) => (i * 60) / parts));
/** A time to read: whole hours in kindergarten, up to quarters in grades 1–2, any minute from grade 3. */
export const randTime = (level: number): Time => {
  const g = grOf(),
    hardest = g <= 1 ? 0 : g <= 3 ? 2 : 4;
  return [rnd(1, 12), one(MINUTES[Math.min(hardest, Math.floor(level / 2))]!)];
};
export function timeSet(l: number, ans: Time) {
  const set = new Map([[fmt(...ans), ans]]);
  let g = 0;
  while (set.size < 4 && g++ < 80) {
    const r = Math.random();
    const t: Time =
      r < 0.35 ? [((ans[0] + rnd(0, 2)) % 12) + 1, ans[1]] : r < 0.6 ? [ans[0], randTime(l)[1]] : randTime(l);
    set.set(fmt(...t), t);
  }
  return [...set.values()];
}

/** Reading a clock: the short hand first, then the long one. */
export const clockHow = ([h, mm]: Time) => [
  `המחוג הקצר מראה את השעה: הוא ${mm ? `עבר את ${m(h)} ועוד לא הגיע ל־${m((h % 12) + 1)}` : `בדיוק על ${m(h)}`}`,
  mm
    ? `המחוג הארוך מראה את הדקות: ${mm % 5 ? '' : `הוא על ${m(mm / 5)}, וכל מספר הוא 5 דקות: `}${m(mm)} דקות`
    : 'המחוג הארוך על 12: שעה שלמה, 0 דקות',
  `השעה היא ${m(fmt(h, mm))}`,
];
