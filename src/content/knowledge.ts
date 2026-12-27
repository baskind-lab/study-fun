/**
 * Knowledge subjects (science, homeland): each topic is a set of learn cards and a bank of questions.
 * A topic becomes a "learn" page (cards read aloud) and a question generator (more options at higher levels).
 */
import { forLevel, grow, one, pick, shuffle } from '../util.ts';
import { note } from './learn-pages.ts';
import type { QGen, Topic } from '../types.ts';

/** A learn card: picture, title, text. */
type Card = [emoji: string, title: string, text: string];
/** A question: text, picture, right answer, wrong answers. */
export type Ask = [q: string, emoji: string, ans: string, wrong: string[]];
/** What every screen needs to know about a topic (menus, doors, the parent report). */
export interface KMeta {
  id: string;
  t: string;
  ic: string;
  d: string;
  /** label for the parent report */
  skill: string;
  /** school stages, as on Topic */
  gr?: [number, number];
}
/** A topic's learn cards and question bank: loaded with the content chunk, after the first screen. */
export interface KBody {
  intro: string;
  cards: Card[];
  asks: Ask[];
  /** questions that take thinking, for the higher levels */
  deep?: Ask[];
}

const PIC = /^\p{Extended_Pictographic}/u;
/** What was learned, and what follows from it and takes thinking: with every level less of the first and more of the second. */
export const byLevel = <T>(known: T[], deep: T[] = [], level: number): T => one(forLevel([...known, ...deep], level));
/** A question from a bank: the answer and three wrong ones. */
const fromBank = ([q, e, ans, wrong]: Ask): ReturnType<QGen> => {
  return {
    q,
    html: `<div class="big">${e}</div>`,
    say: q,
    // picture answers (for the youngest, who do not read yet) show big; word answers as words
    opts: shuffle([ans, ...pick(wrong, 3)]).map((v) => (PIC.test(v) ? { v, l: v, emo: 1 } : { v, l: v, w: 1 })),
    ans,
  };
};

export const learn = (k: Pick<KBody, 'intro' | 'cards'>) => (el: HTMLElement) => {
  el.innerHTML = `<div class="tip">${k.intro}</div>${k.cards.map(([e, t, x]) => note(e, x, t)).join('')}`;
};

/* ---------- content that loads later: banks and learn cards, by generator id ---------- */
const BODY: Record<string, KBody> = {};
export const BANK: Record<string, Pick<KBody, 'asks' | 'deep'>> = {};
export const addBody = (g: string, b: KBody) => void (BODY[g] = BANK[g] = b);
export const addBank = (g: string, asks: Ask[]) => void (BANK[g] = { asks });
/** What the learn cards of a generator's topic say. */
export const cardsOf = (g: string) => (BODY[g]?.cards ?? []).map(([, title, x]) => `${title}: ${x}`);
let loading: Promise<void> | null = null,
  loaded = false;
/** Load the cards and question banks once (learn-content.ts). Subject screens wait for it; home starts it when idle. */
export const loadContent = () =>
  (loading ??= import('./learn-content.ts').then(() => {
    loaded = true;
  }));
export const contentReady = () => loaded;
/** A generator that asks from bank `g` (the content has loaded by the time a round starts). */
export const bankOf =
  (g: string): QGen =>
  (_, level) =>
    fromBank(byLevel(BANK[g]!.asks, BANK[g]!.deep, level));
/** Asks from bank `g` or, more and more, questions that are worked out, with numbers that grow. */
const bankAnd =
  (g: string, workedOut: QGen): QGen =>
  (tier, level) =>
    (Math.random() < grow(level, 30, 80) / 100 ? workedOut : bankOf(g))(tier, level);

/** Skill names of the knowledge generators, for the parent report. */
export const KSKILL: Record<string, string> = {};

/** A topic whose cards and bank arrive with the content; its generator goes into `gens` as `<prefix>_<id>`. */
export function kTopic(prefix: string, k: KMeta, gens: Record<string, QGen>, workedOut?: QGen): Topic {
  const g = `${prefix}_${k.id}`;
  gens[g] = workedOut ? bankAnd(g, workedOut) : bankOf(g);
  KSKILL[g] = k.skill;
  return { id: k.id, t: k.t, ic: k.ic, d: k.d, gr: k.gr, learn: (el) => learn(BODY[g]!)(el), g: [g] };
}
