/** A practice round: 10 questions (or the few of a journey's task), each right answer adds a part to a new squishy (its screen is ui/Round.svelte). */
import { one } from './util.ts';
import { askedLately, confetti, grOf, me, noteAsked, praise, save, saveRecent, toast } from './core.ts';
import { sNo, sOk, sWin, tone } from './sounds.ts';
import { lvAdj, lvGet, lvPick } from './levels.ts';
import { render } from './app.ts';
import { celebrate } from './cabin/celebrate.ts';
import { restDue } from './cabin/cuckoo.ts';
import { questReward } from './daily.ts';
import { gradeOf, review } from './spaced-review.ts';
import { ask, keyOf } from './content/games.ts';
import { topicsFor } from './grades.ts';
import { mistAdd, mistHit, mistPick, redraw, statAdd } from './progress.ts';
import { taskDone } from './shop.ts';
import { newSquishy, type Squishy } from './cabin/squishy.ts';
import type { Question, Subject, Topic } from './types.ts';

/** A round that is a task of a journey (journey.ts): shorter, at a level of its own, and it ends where the journey goes on. */
export interface Task {
  n: number;
  level: number;
  /** the score, 0 to 100 */
  end: (score: number) => void;
}
interface GameRound {
  s: Subject;
  t: Topic;
  l: number;
  /** question number in the round, and how many there are */
  i: number;
  n: number;
  good: number;
  seen: Set<string>;
  sq: Squishy;
  done: boolean;
  /** true until the finish screen has been counted once */
  fresh?: boolean;
  /** the task of a journey this round is */
  task?: Task;
  /** adaptive-level key */
  key: string;
  back: string;
  q?: Question;
  /** questions not known at the first try: they come back at the end of the round */
  missed: Question[];
  /** wrong tries at this question */
  wrong: number;
  /** right at the first try, in a row */
  streak: number;
  /** the question is answered (or being checked): taps wait */
  busy: boolean;
  /** the round's screen: called after a right answer, and after a wrong one */
  onRight?: () => void;
  onMiss?: () => void;
}
/** The running practice round (null before the first one). */
export let G: GameRound | null = null;

/** Starts a round; `back` is the screen its ✕ returns to. */
export function start(s: Subject, t: Topic, back: string, task?: Task) {
  // mixed practice draws from the topics of the child's stage only
  if (t.mix) t = { ...t, g: [...new Set(topicsFor(s).flatMap((x) => x.g))] };
  const key = `${s.id}-${t.id}`;
  me()!.last = key;
  save();
  G = {
    s,
    t,
    l: task?.level ?? lvPick(lvGet(key)),
    i: 0,
    n: task?.n ?? t.n ?? 10,
    good: 0,
    seen: new Set(),
    sq: newSquishy(),
    done: false,
    key,
    back,
    task,
    missed: [],
    wrong: 0,
    streak: 0,
    busy: false,
  };
  // the "practise" link gives way to the round, so the phone's back button does not start another
  if (location.hash === '#game') render();
  else location.replace('#game');
}

/** A question missed earlier in this round, for its last three places (not twice in a row). */
function missedBefore(r: GameRound) {
  const i = r.i < r.n - 3 ? -1 : r.missed.findIndex((q) => q !== r.q);
  if (i < 0) return null;
  const [q] = r.missed.splice(i, 1);
  return redraw(q!, q!.seed == null ? q : undefined);
}
/** Picks the round's next question: one missed in this round, an older mistake that is due, or a new one at the child's level. */
export function nextQuestion(): Question {
  const r = G!,
    gens = r.t.g;
  r.l = r.task?.level ?? lvPick(lvGet(r.key));
  const again = missedBefore(r);
  let q = again ?? (Math.random() < 0.3 ? mistPick(me(), r.s.id, r.t.mix ? undefined : gens) : null),
    k = q?.mistKey ?? '';
  if (!q || (!again && r.seen.has(k))) {
    let n = 0;
    do {
      q = ask(one(gens), r.l);
      k = keyOf(q);
    } while ((r.seen.has(k) || (n < 20 && askedLately(k))) && n++ < 30);
  }
  r.seen.add(k);
  noteAsked(k);
  // every question can be heard; up to grade 1 it is read out by itself
  if (!q.say) {
    q.say = q.q.replace(/<[^>]*>/g, '').trim();
    if (grOf() > 2) q.noAuto = 1;
  }
  r.q = q;
  r.wrong = 0;
  r.busy = false;
  return q;
}

/** A wrong try (or a hint, without the sound): the first one at a question lowers the level a little. */
export function miss(sound = true) {
  const r = G!;
  if (sound) sNo();
  r.onMiss?.();
  if (r.wrong++) return;
  if (r.l <= Math.ceil(lvGet(r.key))) lvAdj(r.key, false); // a task above the child's level does not take from it
  save();
}
/** The question is answered right: count it, cheer, and let the screen go on. */
export function correct() {
  const r = G!,
    q = r.q!,
    p = me();
  r.busy = true;
  sOk();
  statAdd(p, q.g, !r.wrong, q.tag);
  if (r.wrong) {
    r.streak = 0;
    mistAdd(p, q);
    if (q.type !== 'draw') r.missed.push(q);
  } else {
    r.good++;
    r.streak++;
    lvAdj(r.key, true);
    if (p && q.mistKey) mistHit(p, q.mistKey);
  }
  if (r.streak >= 3) {
    toast(`🔥 ${r.streak} ברצף!`, 'fire');
    tone([
      [784, 0.08],
      [988, 0.08],
      [1319, 0.2],
    ]);
  } else toast(praise() + ' ' + one(['⭐', '🎉', '💖', '🌟', '🚀']));
  r.i++;
  confetti(r.wrong ? 6 : 16);
  r.onRight?.();
}

const score = (r: GameRound) => Math.round((r.good / r.n) * 100);
/** What a round leaves behind: coins, history and memory. */
function count(r: GameRound) {
  const p = me()!;
  setTimeout(() => taskDone(r.good), 900);
  p.hist.push({ sub: r.s.id, tp: r.t.id, l: r.l, s: score(r), t: Date.now() });
  p.hist = p.hist.slice(-150);
  (p.mem ??= {})[r.key] = review(p.mem[r.key], gradeOf(score(r)));
  questReward(p);
  save();
  saveRecent();
}
/** The last question is answered: the finish screen, or on with the journey. */
export function end() {
  const r = G!;
  r.done = true;
  if (r.task) {
    count(r);
    r.task.end(score(r));
    location.replace(`#${r.back}`);
  } else {
    r.fresh = true;
    render();
  }
}
/** The round's finish screen; the first time, the round is counted and its squishy is won. */
export function roundFinish() {
  const r = G!,
    all = r.good === r.n,
    sc = score(r);
  let note = '';
  if (r.fresh) {
    r.fresh = false;
    me()!.squishies.push(r.sq);
    count(r);
    celebrate(all ? 'מֻשְׁלָם! 🌟' : sc >= 70 ? 'כׇּל הַכָּבוֹד! 👏' : 'יֹפִי שֶׁל עֲבוֹדָה! 💪', `${r.good} מִתּוֹךְ ${r.n} נְכוֹנוֹת`);
    sWin();
    confetti(r.good >= 6 ? 60 : 25);
    if (restDue()) note = '🐦 קוקו! שיחקת עשרים דקות – זה זמן טוב להפסקה: לשתות מים, לקפוץ קצת ולחזור 😊';
  }
  return {
    back: r.back,
    title: r.t.t,
    sq: r.sq,
    msg: all
      ? 'מושלם! 🌟'
      : sc >= 70
        ? 'כל הכבוד! 👏'
        : sc >= 40
          ? 'יפה מאוד, ממשיכים לתרגל! 💪'
          : 'לא נורא, בפעם הבאה יהיה עוד יותר טוב! 🌱',
    score: `⭐ ${r.good} מתוך ${r.n}`,
    note,
    bonus: { s: r.s, t: r.t },
    learn: sc < 70 && r.t.learn && !r.t.mix ? r.key : undefined,
    again: () => start(r.s, r.t, r.back),
  };
}
