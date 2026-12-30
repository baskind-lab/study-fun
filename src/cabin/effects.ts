/** Visual effects: night, particle bursts and the hero "buddy" that cheers in games. */
import { lightAt, one, rnd } from '../util.ts';
import { lookOutside, outside, sky } from './weather.svelte.ts';
import { me, still } from '../core.ts';
import { setFx } from '../sounds.ts';
import { heroPic } from './heroes.ts';
import { addCoins } from '../shop.ts';
import { bringToLife } from './films.ts';
import type { CreateTypes, Options } from 'canvas-confetti';

const GAME_HASHES = ['#game', '#speed', '#balloons'];

/** Last tap position: bursts start where the child tapped. */
export let PX = innerWidth / 2;
export let PY = innerHeight / 2;
addEventListener('pointerdown', (e) => ((PX = e.clientX), (PY = e.clientY)), true);

/* ---------------- the light of the hour, and snow on the roof in winter ---------------- */
const light = () => {
  const root = document.documentElement.classList;
  root.remove(sky.light);
  root.add((sky.light = lightAt()));
  root.toggle('winter', outside().looks === 'winter');
};
light();
setInterval(light, 60_000);
void lookOutside().then(light);
setInterval(() => void lookOutside(), 60 * 60_000);

/* ---------------- what flies over the page ---------------- */
const COLORS = ['#ffc933', '#ff6fae', '#3fa7ff', '#2fc47a', '#a855f7', '#ff8a3d', '#ffffff'];
/** It comes when something first flies; without a worker, which the site's security policy would not let start. */
let paper: Promise<CreateTypes> | undefined;
const bringPaper = () =>
  (paper ??= import('canvas-confetti').then((m) => m.default.create(undefined, { resize: true, useWorker: false })));

/** Stars and circles fly to all sides from a place on the screen. */
export async function burst(x: number, y: number, more?: Options) {
  if (still()) return;
  const fly = await bringPaper().catch(() => {}); // without it, nothing flies
  void fly?.({
    origin: { x: x / innerWidth, y: y / innerHeight },
    particleCount: 28,
    spread: 360,
    startVelocity: 24,
    ticks: 70,
    scalar: 1.4,
    shapes: ['star', 'circle'],
    colors: COLORS,
    zIndex: 40,
    ...more,
  });
}

export function fireworks(k = 5) {
  for (let i = 0; i < k; i++)
    setTimeout(
      () =>
        burst((rnd(12, 88) * innerWidth) / 100, (rnd(12, 45) * innerHeight) / 100, {
          particleCount: 42,
          startVelocity: 32,
          shapes: ['star', 'circle', 'square'],
        }),
      i * 280,
    );
}

/* ---------------- hero buddy ---------------- */
type Mood = 'ok' | 'no' | 'win' | 'tap' | 'think';
const MOODS: Mood[] = ['ok', 'no', 'win', 'tap', 'think'];
const SAY: Record<Exclude<Mood, 'win'>, string[]> = {
  ok: ['יש!', 'מדהים!', 'וואו!', 'כל הכבוד!', 'בול!', '🔥 על האש!', 'סופר!'],
  no: ['כמעט!', 'עוד ניסיון 💪', 'לא נורא!', 'חושבים שוב 🤔', 'טעויות עוזרות ללמוד 🌱', 'אני מאמין בך! 💛'],
  tap: ['היי! 👋', 'אני איתך!', 'קדימה! 🚀'],
  think: ['לוקחים את הזמן 🙂', 'חושבים... 🤔', 'אני כאן איתך 💛', 'אפשר לנסות! 💪'],
};
let bud: HTMLElement | null = null;
let budTimer = 0;
/** Right answers in a row: the buddy celebrates every third one. */
let run = 0;

/** The buddy's place in a round: on the squishy's board, where it covers nothing the child needs. */
export function buddySeat(board: HTMLElement) {
  const avatar = me()?.avatar;
  bud = document.createElement('div');
  bud.id = 'buddy';
  bud.innerHTML = `<div class="bb"></div><div class="bh">${heroPic(avatar?.startsWith('h:') ? avatar.slice(2) : 'bear')}</div>`;
  bud.addEventListener('click', () => buddy('tap'));
  board.append(bud);
  bringToLife(bud);
  return () => {
    bud?.remove();
    bud = null;
  };
}

function buddy(now: Mood) {
  if (!bud) return;
  const bubble = bud.querySelector<HTMLElement>('.bb')!;
  bud.classList.remove(...MOODS);
  void bud.offsetWidth; // restart the CSS animation
  bud.classList.add(now);
  bringToLife(bud, now === 'no' ? 'sad' : now === 'think' ? 'rest' : 'cheer');
  bubble.textContent = now === 'win' ? `🔥 ${run} ברצף!` : one(SAY[now]);
  bubble.classList.add('show');
  clearTimeout(budTimer);
  budTimer = window.setTimeout(() => {
    if (!bud) return;
    bud.classList.remove(...MOODS);
    bringToLife(bud);
    bubble.classList.remove('show');
  }, 1400);
}

/* after a quiet while the buddy says a kind word */
let quietSince = Date.now(),
  spoke = false;
addEventListener(
  'pointerdown',
  () => {
    quietSince = Date.now();
    spoke = false;
  },
  true,
);
setInterval(() => {
  if (bud && !spoke && !still() && Date.now() - quietSince > 15_000) {
    spoke = true;
    buddy('think');
  }
}, 2000);

setFx({
  ok() {
    void burst(PX, PY);
    run++;
    buddy(run % 3 ? 'ok' : 'win');
    if (GAME_HASHES.includes(location.hash)) addCoins(1, '');
  },
  no() {
    run = 0;
    buddy('no');
  },
  win() {
    fireworks();
    run = 0;
  },
});
