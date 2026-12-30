/**
 * The cabin has depth: when the phone is tilted (or the mouse moves) the wall slides a little behind the signs, and what
 * hangs on a rope stays plumb and swings to rest. Calm mode and the "no animations" setting leave everything still.
 */
import { still } from '../core.ts';
import { app, clamp } from '../util.ts';

const wall = document.getElementById('bg');
/** The furthest the wall slides, in pixels, and the ropes swing, in degrees. */
const SLIDE = 14,
  SWING = 2.5,
  /** and the signs turn to the hand, in degrees. */
  TURN = 9;
/** The angles the phone is usually held at: they follow the hand slowly, so sitting or lying down is "straight" too. */
let rest: { x: number; y: number } | null = null,
  shown = '';

const cut = (v: number) => clamp(-1, v, 1);
/** How far the cabin leans right and down, from −1 to 1. */
export const tilt = { x: 0, y: 0 };
export function lean(x: number, y: number) {
  if (still()) x = y = 0;
  tilt.x = cut(x);
  tilt.y = cut(y);
  const to = `${Math.round(cut(x) * SLIDE)}px ${Math.round(cut(y) * SLIDE)}px`;
  if (to === shown || !wall) return; // whole pixels: a steady hand changes nothing
  shown = to;
  wall.style.translate = to;
  app.style.setProperty('--plumb', `${(-cut(x) * SWING).toFixed(1)}deg`);
  app.style.setProperty('--turn', `${(cut(x) * TURN).toFixed(1)}deg`);
  app.style.setProperty('--nod', `${(-cut(y) * TURN).toFixed(1)}deg`);
}

addEventListener('deviceorientation', ({ beta, gamma }) => {
  if (beta === null || gamma === null) return;
  rest ??= { x: gamma, y: beta };
  rest.x += (gamma - rest.x) * 0.01;
  rest.y += (beta - rest.y) * 0.01;
  lean((gamma - rest.x) / 25, (beta - rest.y) / 25);
});
addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'mouse') lean(1 - (2 * e.clientX) / innerWidth, 1 - (2 * e.clientY) / innerHeight);
  },
  { passive: true },
);
