/** 🃏 Memory pairs, offered on topics with `pairs` (the game is ui/Memory.svelte). */
import { me, save } from './core.ts';
import { sWin, tone } from './sounds.ts';
import { go } from './app.ts';
import { ARC } from './arcade.ts';
import { taskDone } from './shop.ts';
import { celebrate } from './cabin/celebrate.ts';
import type { Subject, Topic } from './types.ts';

/** The game being played: its own screen (#memory), so the back arrow returns where the child came from. */
export let MEM: { s: Subject; t: Topic; l: number; back: string } | null = null;

/** All pairs found: the score falls with every extra try. */
export function memoryDone(s: Subject, l: number, n: number, tries: number) {
  me()!.hist.push({ sub: s.id, tp: 'memory', l, s: Math.max(40, 100 - (tries - n) * 10), t: Date.now() });
  save();
  sWin();
  tone([[1046, 0.2]]);
  setTimeout(() => taskDone(n), 900);
  celebrate('מצאתם את כל הזוגות! 🃏', `${tries} ניסיונות`);
}
ARC.memory = {
  start: (s, t, l, back) => {
    MEM = { s, t, l, back };
    go('memory');
  },
  btn: '🃏 זוגות',
  gens: (t) => (t.pairs ? ['pairs'] : []),
};
