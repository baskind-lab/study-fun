/** 🔍 Finding a topic by a few letters: its name, what it practises, its subject, and what its learn cards talk about. */
import { grOf } from './core.ts';
import { stripN } from './content/nikud.ts';
import { topicsFor } from './grades.ts';
import { KSKILL, cardsOf } from './content/knowledge.ts';
import { GL } from './progress.ts';
import { SUBJECTS } from './content/subjects.ts';
import type { Subject, Topic } from './types.ts';

export type Hit = readonly [Subject, Topic];
/** Other words people use for a topic. */
const ALSO: Record<string, string> = {
  'math-addsub': 'פלוס מינוס ועוד פחות',
  'math-mul': 'כפול לוח הכפל לחלק',
  'math-quick': 'מהיר בראש',
  'math-story': 'בעיות מילוליות',
  'math-gem': 'גימטריה',
  'time-clock': 'שעה דקות מחוגים',
  'time-cal': 'חודשים ימים עונות תאריך',
  'fin-money': 'שקלים מטבעות שטרות עודף',
  'heb-comp': 'קריאה אנסין',
  'heb-write': 'כתיבה הכתבה',
  'heb-dict': 'הכתבה איות',
  'eng-abc': 'אותיות abc',
  'sci-ani': 'חיות',
  'sci-kani': 'חיות',
  'heb-letters': 'אלף בית',
  'math-frac': 'שברים פיצה',
  'math-frac2': 'שברים',
};
const FINAL: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
/** Words as they are compared: no nikud, no final letters, no punctuation. */
const wordsOf = (t: string) =>
  stripN(t.replace(/[־\-–/]/g, ' '))
    .toLowerCase()
    .replace(/[ךםןףץ]/g, (c) => FINAL[c]!)
    .match(/[א-תa-z0-9]+/g) ?? [];
/** How well a word fits: whole, its beginning, or either after a leading ה/ו/ב/ל/כ/מ/ש. */
const fits = (word: string, q: string) =>
  word === q
    ? 3
    : word.startsWith(q)
      ? 2
      : /^[הובלכמש]/.test(word) && word.length > 3 && word.slice(1).startsWith(q)
        ? 1
        : 0;

/** Each topic with its words, the telling ones first. */
const entry = (s: Subject, t: Topic) => ({
  hit: [s, t] as Hit,
  fields: [
    [6, wordsOf(t.t)],
    [4, wordsOf(ALSO[`${s.id}-${t.id}`] ?? '')],
    [3, wordsOf(t.g.map((g) => GL[g] ?? KSKILL[g] ?? '').join(' '))],
    [2, wordsOf(`${t.d ?? ''} ${s.t}`)],
    [1, wordsOf(t.g.flatMap(cardsOf).join(' '))],
  ] as [weight: number, words: string[]][],
});

/** The topics that fit every word of the query, best first: the child's own stage, then the others. */
export function search(query: string, gr = grOf()): { mine: Hit[]; others: Hit[] } {
  const qs = wordsOf(query);
  if (!qs.length) return { mine: [], others: [] };
  const scored = SUBJECTS.flatMap((s) => s.topics.filter((t) => !t.mix).map((t) => entry(s, t)))
    .map(({ hit, fields }) => {
      const each = qs.map((q) => Math.max(...fields.map(([w, ws]) => w * Math.max(0, ...ws.map((x) => fits(x, q))))));
      return [each.every(Boolean) ? each.reduce((a, b) => a + b, 0) : 0, hit] as const;
    })
    .filter(([n]) => n)
    .toSorted((a, b) => b[0] - a[0]);
  // when names fit, topics that only mention the word on a card stay out
  const top = scored[0]?.[0] ?? 0,
    hits = scored.filter(([n]) => n * 4 >= top).map(([, h]) => h),
    mine = new Set(SUBJECTS.flatMap((s) => topicsFor(s, gr)));
  return { mine: hits.filter(([, t]) => mine.has(t)), others: hits.filter(([, t]) => !mine.has(t)) };
}
