import sack from '../images/textures/hessian.webp'; // hessian (CC0, Poly Haven)
import { one, rnd } from '../util.ts';
import { me, save, toast } from '../core.ts';
import { tone } from '../sounds.ts';
import { burst } from './effects.ts';
import { KINDS, LOOKS } from './squishy-kinds.ts';

/** Its layers, taken from the 3D models of tools/squishy-models.ts by tools/squishies.mjs. */
const PICTURES = import.meta.glob<string>('../images/squishies/*.webp', { eager: true, import: 'default' });

/** The middle of the pictures, and how many of their dots one step of the models is. */
const MID = 118,
  SCALE = 66;
/** An emoji drawn at (x, y) inside an SVG. */
const E = (x: number, y: number, s: number, ch: string) =>
  `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" dominant-baseline="central">${ch}</text>`;

/* Squishies: a random squishy is built part by part, one part per right answer. */
const SQ_NAMES = [
  'מוצ׳י',
  'פופי',
  'ג׳לי',
  'בובו',
  'לולי',
  'צ׳יקי',
  'מרשי',
  'פיצי',
  'טופי',
  'דאמפי',
  'קוקו',
  'נוני',
  'בלובי',
  'שוגי',
];
export const SQ_STEPS = ['צורה', 'צבע', 'עיניים', 'פה', 'לחיים', 'קישוטים', 'אביזר', 'ברק', 'חבר קטן', 'שם!'];
/** A squishy toy: random kind, colour and face. */
export type Squishy = ReturnType<typeof newSquishy>;
export function newSquishy(shape = one(Object.keys(KINDS))) {
  const { he, colors } = KINDS[shape]!;
  return {
    id: 's' + Date.now() + rnd(0, 999),
    shape,
    color: one(colors),
    eyes: one(LOOKS.eyes),
    mouth: one(LOOKS.mouth),
    pat: one(LOOKS.pat),
    acc: one(LOOKS.acc),
    item: one(LOOKS.item),
    name: `${one(SQ_NAMES)} ${he}`,
  };
}
export function squishySVG(s: Squishy, stage = 10) {
  if (stage < 1)
    // a linen pouch, sewn shut: what grows in it is a surprise
    return `<svg viewBox="0 0 200 200" class="sqsvg"><defs><pattern id="sack" width="110" height="110" patternUnits="userSpaceOnUse"><image href="${sack}" width="110" height="110"/></pattern></defs><path d="M34 74q-22 62 6 104 60 22 120 0 28-42 6-104-66-20-132 0z" fill="url(#sack)"/><path d="M40 82q-14 52 6 90 54 16 108 0 20-38 6-90" fill="none" stroke="#8a6238" stroke-width="3" stroke-dasharray="9 7"/><path d="M34 74q8-26 28-40 38 14 76 0 20 14 28 40-66 20-132 0z" fill="url(#sack)"/><path d="M34 74q8-26 28-40 38 14 76 0 20 14 28 40-66 20-132 0z" fill="#5a3414" opacity=".22"/><path d="M52 66q48 16 96 0" fill="none" stroke="#a8442f" stroke-width="7" stroke-linecap="round"/><path d="M100 72q-20 14-26 34M100 72q18 12 24 30" fill="none" stroke="#a8442f" stroke-width="5" stroke-linecap="round"/><text x="100" y="158" font-size="58" font-weight="800" text-anchor="middle" fill="#6b4222" font-family="Fredoka Variable,sans-serif">?</text></svg>`;
  const layer = (from: number, name: string, cls = '') =>
      stage >= from
        ? `<image href="${PICTURES[`../images/squishies/${name}.webp`]}" width="200" height="200"${cls}/>`
        : '',
    from = (n: number, html: string) => (stage < n ? '' : html),
    [x, y, size] = KINDS[s.shape]!.face ?? [0, 0, 1],
    // the face is drawn for a big round squishy; here it is moved to where this kind has its face
    face = `translate(${100 + x * SCALE - 100 * size} ${MID - y * SCALE - MID * size}) scale(${size})`,
    // a colour comes with the second right answer
    body = layer(1, `${s.shape}-${s.color.slice(1)}`, stage < 2 ? ' class="pale"' : '');
  return `<svg viewBox="0 0 200 200" class="sqsvg" data-c="${s.color}">${from(10, E(22, 38, 22, '✨') + E(178, 40, 22, '✨') + E(26, 178, 18, '💫') + E(180, 175, 18, '✨'))}${body}<g transform="${face}">${layer(6, `pat-${s.pat}`)}${layer(3, `eyes-${s.eyes}`)}${layer(4, `mouth-${s.mouth}`)}${layer(5, 'cheeks')}</g>${from(8, E(44, 84, 20, '✨'))}${from(7, s.shape === 'round' ? E(100, 52, 36, s.acc) : E(140, 64, 34, s.acc))}${from(9, E(162, 166, 34, s.item))}</svg>`;
}
/* ---------- squishing ---------- */
/** So many presses in a row, and it bursts. */
const LIMIT = 10,
  /** From this press on, a small sign on it warns. */
  WARN = 7;
/** The presses of each one, forgotten after a short rest. */
const presses = new WeakMap<HTMLElement, { n: number; rest: ReturnType<typeof setTimeout> }>();
/** It wobbles like jelly (after a burst, this is a new one). */
export function wobble(el: HTMLElement) {
  el.classList.remove('squish', 'burst');
  void el.offsetWidth;
  el.classList.add('squish');
}
/** A finger presses a squishy: it gives way where it was pressed, swells a little each time, and in the end bursts:
 * then it is gone from the child's collection for good, and `gone` tells the screen. */
export function squish(e: MouseEvent & { currentTarget: HTMLElement }, sq: Squishy, gone?: () => void) {
  const el = e.currentTarget;
  if (el.classList.contains('burst')) return;
  const box = el.querySelector('svg')!.getBoundingClientRect(),
    n = (presses.get(el)?.n ?? 0) + 1,
    swell = (by: number) => {
      el.style.setProperty('--swell', String(1 + by * 0.035));
      el.classList.toggle('full', by >= WARN);
    };
  clearTimeout(presses.get(el)?.rest);
  if (n >= LIMIT) {
    presses.delete(el);
    swell(0);
    el.classList.replace('squish', 'burst');
    void burst(box.x + box.width / 2, box.y + box.height / 2, {
      particleCount: 46,
      startVelocity: 34,
      shapes: ['circle'],
      colors: [el.querySelector('svg')!.dataset.c!, '#ffffff'],
    });
    tone([
      [180, 0.05, 'square'],
      [90, 0.16, 'triangle'],
    ]);
    const p = me();
    if (p?.squishies.some((s) => s.id === sq.id)) {
      p.squishies = p.squishies.filter((s) => s.id !== sq.id);
      save();
    }
    gone?.();
    return toast('פּוּף! 💥');
  }
  const rest = setTimeout(() => {
    presses.delete(el);
    swell(0);
  }, 2500);
  presses.set(el, { n, rest });
  swell(n);
  // by keyboard there is no finger: straight down
  el.style.setProperty('--lean', `${e.detail ? ((e.clientX - box.x) / box.width - 0.5) * 24 : 0}deg`);
  wobble(el);
  // higher and higher, as it fills up
  tone([
    [420 + n * 45, 0.07],
    [640 + n * 60, 0.09],
    [360 + n * 40, 0.12],
  ]);
}
