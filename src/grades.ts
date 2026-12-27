/** Which topics each school stage sees (0 pre-K, 1 kindergarten, 2–5 grades 1–4). */
import { grOf, save } from './core.ts';
import type { Player, Subject, Topic } from './types.ts';

/** A topic is for grades 1–4 unless it names its own stages. */
const inGrade = (t: Topic, gr: number) => {
  const [a, b] = t.gr ?? [2, 5];
  return gr >= a && gr <= b;
};
/** The topics of a subject for this child's stage (without the mixed-practice entry). */
export const topicsFor = (s: Subject, gr = grOf()): Topic[] => s.topics.filter((t) => !t.mix && inGrade(t, gr));

/** A parent changes the grade: today's daily path is chosen again from the new grade's topics. */
export function setGrade(p: Player, gr: number) {
  p.gr = gr;
  p.path = undefined;
  save();
}
