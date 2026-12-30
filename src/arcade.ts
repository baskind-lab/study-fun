/** Bonus games for every topic: the balloon race and the one-minute time challenge (their screens are ui/Balloons.svelte and ui/TimeChallenge.svelte). */
import { one, today } from './util.ts';
import { gx, me, save, saveRecent, slowX, confetti } from './core.ts';
import { sWin } from './sounds.ts';
import { lvGet, lvPick } from './levels.ts';
import { newSquishy, type Squishy } from './cabin/squishy.ts';
import { go, render } from './app.ts';
import { taskDone } from './shop.ts';
import { celebrate } from './cabin/celebrate.ts';
import type { ArcadeGame, QOption, Question, Subject, Topic } from './types.ts';

/** What every arcade round has. */
interface ArcadeRound {
  s: Subject;
  t: Topic;
  l: number;
  key: string;
  gens: string[];
  good: number;
  back: string;
  fin: boolean;
  /** true until the finish screen has been counted once */
  fresh?: boolean;
  sq: Squishy;
  q?: Question;
  raf: number;
  last: number;
}
export interface Balloon {
  el: HTMLButtonElement;
  o: QOption;
  x: number;
  y: number;
  /** rising speed (px/ms) */
  v: number;
  /** sway phase */
  ph: number;
  popped: boolean;
}
interface BalloonRound extends ArcadeRound {
  qn: number;
  hearts: number;
  total: number;
  bals: Balloon[];
  arena?: HTMLElement;
  resolved?: boolean;
}
interface SpeedRound extends ArcadeRound {
  bad: number;
  streak: number;
  /** ms left */
  left: number;
  seen: Set<string>;
  busy?: boolean;
}
export let B: BalloonRound | null = null;
export let SP: SpeedRound | null = null;
export const ARC: Record<string, ArcadeGame> = {
  balloons: {
    start: balStart,
    btn: '🎈 בלונים',
    gens: (t) => balGens(t),
  },
  speed: {
    start: spStart,
    btn: '⏱️ אתגר זמן',
    gens: (t) => spGens(t),
  },
};
const SP_NO = [
    'write',
    'dictate',
    'comp',
    'mPay',
    'pencil',
    'kwrite',
    'kscript',
    'sentence',
    'story',
    'kscale',
    'scale',
    'scaleMul',
    'ktower',
    'tower',
    'towerMul',
    'kcode',
    'code',
  ],
  BAL_OK = ['add', 'sub', 'carry', 'mul', 'ten'];
/** Generators that fit a fast game (no writing, paying, weighing, building, coding, stories to read or to put in order). */
const spGens = (t: Topic) => t.g.filter((g) => !SP_NO.includes(g) && !g.endsWith('_scenes'));
const balGens = (t: Topic) => t.g.filter((g) => BAL_OK.includes(g));

/** Under a finished round: one bonus game, picked at random, once today's path is done (learn first, then play). */
export function bonusOf(s: Subject, t: Topic): { kind: string; label: string } | 'locked' | null {
  const p = me(),
    games = Object.entries(ARC).filter(([, a]) => a.gens(t).length);
  if (!games.length) return null;
  if (p?.quest !== today()) return 'locked';
  const [kind, a] = one(games),
    best = kind === 'speed' ? p.best?.[`speed-${s.id}-${t.id}`] : 0;
  return { kind, label: `🎁 משחק בונוס: ${a.btn}${best ? ` · 🏆 ${best}` : ''}` };
}
/** Start game mode `kind` at the child's own level for it. */
export function startMode(s: Subject, t: Topic, kind: string, back: string) {
  ARC[kind]!.start(s, t, lvPick(lvGet(`${s.id}-${t.id}-${kind}`)), back);
}

/* ---------- balloon race ---------- */
export const BAL_COL = ['#ff5c6c', '#3fa7ff', '#2fc47a', '#ffc933', '#a855f7', '#ff8a3d', '#ff6fae'];
function balStart(s: Subject, t: Topic, l: number, back: string) {
  B = {
    s,
    t,
    l,
    key: `${s.id}-${t.id}-balloons`,
    gens: balGens(t),
    qn: 0,
    good: 0,
    hearts: 3,
    total: 15,
    back,
    fin: false,
    sq: newSquishy(),
    bals: [],
    raf: 0,
    last: 0,
  };
  go('balloons');
}
/** The race is over: show its finish once the last balloon has popped. */
export function balOver() {
  B!.fin = true;
  B!.fresh = true;
  setTimeout(() => location.hash === '#balloons' && render(), 700);
}
/** The race's finish screen; the first time, the race is counted (coins, history, the squishy at 8 balloons). */
export function balFinish() {
  const b = B!,
    p = me()!,
    got = b.good >= 8;
  if (b.fresh) {
    b.fresh = false;
    setTimeout(() => taskDone(b.good), 900);
    celebrate('מֵרוֹץ הַבָּלוֹנִים נִגְמַר! 🎈', `פּוֹצַצְתָּ ${b.good} בָּלוֹנִים`);
    p.hist.push({ sub: b.s.id, tp: 'balloons', l: b.l, s: Math.round((b.good / b.total) * 10) * 10, t: Date.now() });
    if (got) p.squishies.push(b.sq);
    save();
    saveRecent();
    sWin();
    confetti(40);
  }
  return {
    back: b.back,
    title: b.t.t,
    sq: b.sq,
    got,
    msg:
      b.good >= 13
        ? gx('אלוף הבלונים! 🎈🏆', 'אלופת הבלונים! 🎈🏆')
        : b.good >= 8
          ? 'כל הכבוד! 👏'
          : 'יופי! נסו שוב 💪',
    score: `🎈 ${b.good} מתוך ${b.total}`,
    again: () => balStart(b.s, b.t, b.l, b.back),
  };
}

/* ---------- time challenge ---------- */
const SP_TARGET: Record<string, number> = { math: 15, heb: 12, eng: 15 };
function spStart(s: Subject, t: Topic, l: number, back: string) {
  SP = {
    s,
    t,
    l,
    key: `${s.id}-${t.id}-speed`,
    gens: spGens(t),
    good: 0,
    bad: 0,
    streak: 0,
    left: 60000 * slowX(),
    back,
    fin: false,
    sq: newSquishy(),
    seen: new Set(),
    raf: 0,
    last: 0,
  };
  go('speed');
}
/** The minute's finish screen; the first time, it is counted (coins, history, the record, the squishy at 60). */
export function spFinish() {
  const r = SP!,
    p = me()!,
    key = `speed-${r.s.id}-${r.t.id}`,
    old = (p.best ??= {})[key] || 0,
    sc = Math.min(100, Math.round((r.good / (SP_TARGET[r.s.id] || 15)) * 10) * 10),
    got = sc >= 60,
    rec = r.good > old;
  if (r.fresh) {
    r.fresh = false;
    setTimeout(() => taskDone(r.good), 900);
    if (rec) p.best[key] = r.good;
    p.hist.push({ sub: r.s.id, tp: 'speed', l: r.l, s: sc, t: Date.now() });
    if (got) p.squishies.push(r.sq);
    save();
    saveRecent();
    sWin();
    confetti(rec ? 70 : 30);
  }
  return {
    back: r.back,
    title: r.t.t,
    sq: r.sq,
    got,
    msg: rec && r.good ? '🏆 שיא חדש!' : '⏱️ נגמר הזמן!',
    score: `${r.good} בדקה`,
    best: Math.max(old, r.good),
    again: () => spStart(r.s, r.t, r.l, r.back),
  };
}
