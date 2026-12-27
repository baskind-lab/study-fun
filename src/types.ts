/** Shapes of the app's main data (players, questions, topics). */
import type { Trail } from './program.ts';
import type { Load } from './cabin/scales.ts';
import type { Squishy } from './cabin/squishy.ts';
import type { Mem } from './spaced-review.ts';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

/** A mistake in the notebook; the memory model decides when it comes back. */
/** A question answered wrong. It is kept as its recipe (generator, level, seed) and built again when due; `q` only for a question that has no recipe. */
export interface Mistake {
  k: string;
  sub: string;
  m?: Mem;
  g?: string;
  lv?: number;
  seed?: number;
  q?: Question;
}
/** Right/total counters (per generator or per skill tag). */
export interface Stat {
  n: number;
  ok: number;
  /** the last 10 answers, oldest first: "1" right, "0" wrong */
  r?: string;
  /** last answered (ms) */
  t?: number;
  sub?: string;
}
/** A squishy in the collection; shop ones carry their catalogue id. */
export interface OwnedSquishy extends Squishy {
  shopId?: string;
}
/** A drawing of the child's that lives in the cabin: the picture, and its eyes (parts of its width and height). */
export interface Drawing {
  src: string;
  eyes: [x: number, y: number][];
}
export interface Player {
  name: string;
  /** "h:<heroId>" or an emoji */
  avatar: string;
  /** hash of the 4-digit code */
  code: string;
  coins: number;
  hist: { sub: string; tp: string; l: number; s: number; t: number }[];
  squishies: OwnedSquishy[];
  /** boy or girl, for how the site speaks to the child */
  g?: 'm' | 'f';
  /** the endings found in the child's own stories: "story-page" */
  tales?: string[];
  /** the journey the child is on: what is built, the season it began in, and how many of its tasks are done */
  trip?: { build: string; season: Season; n: number };
  /** journeys finished */
  trips?: number;
  pals?: Drawing[];
  /** the day today's quest was last done (YYYY-MM-DD) */
  quest?: string;
  /** today's daily path: three stops, each [why it was chosen, "subject-topic"] */
  path?: { d: string; stops: [kind: 'focus' | 'new' | 'weak' | 'review', key: string][] };
  /** the topic of the week a parent chose: "subject-topic" */
  focus?: string;
  /** the topic practised last, finished or not: "subject-topic" */
  last?: string;
  /** the next dictation */
  dict?: Dictation;
  /** school stage: 0 pre-K, 1 kindergarten, 2–5 grades 1–4 (missing = grade 2) */
  gr?: number;
  /** adaptive level per topic/game key */
  lv?: Record<string, number>;
  /** best scores (time challenge) */
  best?: Record<string, number>;
  mist?: Mistake[];
  /** memory of each topic practised ("subject-topic"), for the daily review */
  mem?: Record<string, Mem>;
  gs?: Record<string, Stat>;
  tags?: Record<string, Stat>;
  /** days in a row with a finished task */
  streak?: { d: string; n: number; best: number };
}
export interface QOption {
  l?: string | number;
  v: unknown;
  h?: string;
  w?: boolean | number;
  emo?: boolean | number;
  /** clock picture option */
  clk?: number;
  /** English text (left-to-right) */
  en?: number;
  /** why this wrong answer is wrong */
  why?: string;
}
export interface Question {
  /** the question text (may hold HTML) */
  q: string;
  opts?: QOption[];
  ans: unknown;
  /** text read aloud */
  say?: string;
  html?: string;
  lang?: string;
  noAuto?: boolean | number;
  /** skill tag for the parent report */
  tag?: string;
  /** generator id, level and random seed (set when asked): enough to build the same question again */
  g?: string;
  lv?: number;
  seed?: number;
  /** the options can also be said aloud, in this language */
  talk?: string;
  /** answer kind when there are no options */
  type?: 'pay' | 'write' | 'order' | 'draw' | 'say' | 'tower' | 'weigh' | 'code';
  /** expected text (write / draw / order) */
  target?: string;
  /** writing must include nikud */
  nik?: boolean;
  /** pencil: trace a model or write freely */
  mode?: 'trace' | 'free' | 'copy';
  /** Write in handwriting (script) letters. */
  script?: boolean;
  price?: number;
  denoms?: number[];
  /** what is on the scales, what may be put on the left pan, and how many fall at a tap */
  weigh?: { left: Load[]; right: Load[]; stock: Load[]; times?: number };
  /** how high to build, and the blocks to build with, by their heights */
  tower?: { goal: number; stock: number[] };
  /** the trail that a program of blocks leads along */
  code?: Trail;
  /** sentence building: shuffled words, accepted sentences */
  tiles?: string[];
  /** the picture of each tile, when a story is put in order */
  scenes?: Record<string, string>;
  alts?: string[];
  /** answered wrong once (balloons) */
  bad?: number;
  keys?: string[];
  mistKey?: string;
  /** the way to the answer, step by step; the last step is the answer (see explain.ts) */
  how?: string[];
}
/** Builds a question: how hard it is (1 easy, 2 middle, 3 hard) and, finer, the level (1–10), with which its numbers grow. */
export type QGen = (tier: number, level: number) => Question;
export interface Topic {
  mix?: boolean;
  /** practice for one schoolbook: reached from the book list, not shown on the board */
  book?: boolean;
  id: string;
  t: string;
  ic: string;
  d?: string;
  g: string[];
  learn?: (el: HTMLElement) => void;
  /** how many questions a round has, if not ten */
  n?: number;
  /** school stages the topic is for, [from, to] (see grades.ts) */
  gr?: [number, number];
  /** cards for the memory game: a picture and the word it says */
  pairs?: () => { h: string; say: string; lang: string }[];
  [key: string]: unknown;
}
/** Topics a module defines, by subject id; subjects.ts puts them in order. */
export type TopicsBy = Partial<Record<string, Topic[]>>;
export interface Subject {
  id: string;
  t: string;
  ic: string;
  c: string;
  topics: Topic[];
}
/** A game mode offered on a topic's practice screen (balloons, time challenge). */
export interface ArcadeGame {
  /** button label */
  btn: string;
  /** the topic's generators that fit this game (none = not offered) */
  gens: (t: Topic) => string[];
  /** `back`: the screen the child came from, where ✕ and the back arrow return */
  start: (s: Subject, t: Topic, level: number, back: string) => void;
}
/** A dictation word: [plain spelling, with nikud, emoji]. */
export type Word = [plain: string, nikud: string, emoji: string];
/** A child's own list, from the teacher's message, and the day of the dictation (YYYY-MM-DD). */
interface Dictation extends WordList {
  on: string;
}
/** The weekly word list (public/words.json). */
export interface WordList {
  title: string;
  words: Word[];
  sents: string[];
}
