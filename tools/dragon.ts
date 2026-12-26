/** 🐉 The little dragon that visits the home screen, modelled. Filmed by tools/friends.py. */
import { type Lump, type Piece, type Vec, onFace } from './clay.ts';
import type { Pieces, Pose, Poses } from './poses.ts';

const GREEN = '#5fae3c',
  DARK = '#3b8636',
  BELLY = '#ffe2a0',
  FIRE = '#f58a26',
  HORN = '#fff0cf',
  INK = '#2a1410';

const skull: Lump[] = [
  { c: GREEN, a: [0, 0.8, 0.08], s: [0.5, 0.43, 0.44] },
  { c: '#7cc34e', a: [0, 0.66, 0.44], s: [0.31, 0.2, 0.25], k: 0.18 }, // snout
  { c: GREEN, a: [0.27, 0.64, 0.28], r: 0.17, k: 0.16, twin: true }, // cheeks
];
const face = (x: number, y: number) => onFace(skull, x, y);
export const DRAGON_EYE = { at: face(0.22, 0.86), c: '#b8651b' };
const smile = [-0.2, -0.13, -0.05, 0.05, 0.13, 0.2].map((x) => face(x, 0.55 + x * x * 1.9));
const head: Lump[] = [
  ...skull,
  { c: DARK, a: face(0.09, 0.77), r: 0.035, k: 0.05, twin: true }, // nostrils
  ...smile.slice(1).map((b, i): Lump => ({ c: INK, a: smile[i]!, b, r: 0.014 })),
  { c: HORN, a: [0.22, 1.12, -0.02], b: [0.34, 1.44, -0.14], r: 0.085, r2: 0.025, k: 0.03, twin: true },
  { c: GREEN, a: [0.4, 0.9, -0.05], b: [0.78, 1.04, -0.16], r: 0.13, r2: 0.03, k: 0.12, twin: true }, // ears
  { c: FIRE, a: [0, 1.16, 0.12], b: [0, 1.36, 0.02], r: 0.085, r2: 0.03, k: 0.04 }, // crest
  { c: FIRE, a: [0, 1.1, -0.14], b: [0, 1.27, -0.32], r: 0.085, r2: 0.03, k: 0.04 },
  { c: FIRE, a: [0, 0.9, -0.33], b: [0, 1, -0.54], r: 0.08, r2: 0.03, k: 0.04 },
];
/** A wing's outline: from the shoulder to the wrist and around the tips, with hollows between them. */
const TIPS: [number, number][] = [
  [0.3, 0.62],
  [1.22, 0.62],
  [1.16, 0.02],
  [0.78, -0.38],
  [0.12, -0.3],
];
const wing: Piece = {
  lumps: [
    {
      c: FIRE,
      a: [0.2, 0.2, -0.38],
      r: 0.024,
      outline: [
        [0, 0],
        ...TIPS.flatMap((p, i) => {
          const q = TIPS[i + 1];
          if (!q || !i) return [p];
          return [0, 0.17, 0.33, 0.5, 0.67, 0.83].map((t): [number, number] => {
            const hollow = 1 - 0.75 * t * (1 - t);
            return [(p[0] + (q[0] - p[0]) * t) * hollow, (p[1] + (q[1] - p[1]) * t) * hollow];
          });
        }),
        TIPS.at(-1)!,
      ],
    },
    ...[[0, 0] as const, ...TIPS.slice(1, 4)].map(([x, y]): Lump => ({
      c: DARK,
      a: [0.5, 0.82, -0.38],
      b: [0.2 + x, 0.2 + y, -0.38],
      r: 0.05,
      r2: x ? 0.022 : 0.075,
      k: 0.03,
    })),
  ],
  pivot: [0.2, 0.2, -0.38],
  on: 'body',
  step: 0.024,
  made: 'scales',
};
const TAIL: Vec[] = [
  [0, -0.22, -0.3],
  [0, -0.36, -0.62],
  [0, -0.34, -0.95],
  [0, -0.14, -1.22],
  [0, 0.14, -1.34],
];
const arm: Piece = {
  lumps: [
    { c: GREEN, a: [0.33, 0.14, 0.12], b: [0.52, -0.04, 0.34], r: 0.105, r2: 0.09 },
    ...[-0.06, 0, 0.06].map((x): Lump => ({
      c: HORN,
      a: [0.54 + x, -0.07, 0.41],
      b: [0.55 + x * 1.2, -0.11, 0.46],
      r: 0.03,
      r2: 0.012,
      k: 0.02,
    })),
  ],
  pivot: [0.33, 0.14, 0.12],
  on: 'body',
  step: 0.024,
  made: 'scales',
};

export const DRAGON: Pieces = {
  body: {
    lumps: [
      { c: GREEN, a: [0, -0.06, 0], s: [0.4, 0.47, 0.4] },
      { c: GREEN, a: [0, 0.3, 0.02], b: [0, 0.55, 0.04], r: 0.24, k: 0.15 }, // neck
      { c: GREEN, a: [0.23, -0.36, 0.1], s: [0.19, 0.22, 0.24], k: 0.1, twin: true }, // legs
      { c: GREEN, a: [0.25, -0.57, 0.2], s: [0.14, 0.09, 0.2], k: 0.08, twin: true },
      ...[-0.08, 0, 0.08].map((x): Lump => ({
        c: HORN,
        a: [0.25 + x, -0.58, 0.37],
        b: [0.25 + x * 1.2, -0.6, 0.43],
        r: 0.035,
        r2: 0.015,
        k: 0.02,
        twin: true,
      })),
      { c: FIRE, a: [0, 0.3, -0.24], b: [0, 0.38, -0.48], r: 0.08, r2: 0.03, k: 0.04 }, // back
      { c: FIRE, a: [0, 0.02, -0.36], b: [0, 0.08, -0.62], r: 0.08, r2: 0.03, k: 0.04 },
    ],
    paint: [{ c: BELLY, a: [0, 0, 0.42], s: [0.29, 0.44, 0.3], k: 0.04 }],
    step: 0.032,
    made: 'scales',
  },
  tail: {
    lumps: [
      ...TAIL.slice(1).map((b, i): Lump => ({
        c: GREEN,
        a: TAIL[i]!,
        b,
        r: 0.2 - i * 0.042,
        r2: 0.158 - i * 0.042,
        k: 0.05,
      })),
      { c: FIRE, a: [0, 0.12, -1.33], b: [0, 0.42, -1.4], r: 0.13, r2: 0.02, k: 0.04 },
      { c: FIRE, a: [0, -0.2, -0.64], b: [0, -0.04, -0.76], r: 0.07, r2: 0.025, k: 0.04 },
      { c: FIRE, a: [0, -0.2, -0.95], b: [0, -0.04, -0.98], r: 0.06, r2: 0.022, k: 0.04 },
    ],
    pivot: TAIL[0]!,
    on: 'body',
    step: 0.032,
    made: 'scales',
  },
  head: { lumps: head, pivot: [0, 0.42, 0], on: 'body', step: 0.03, made: 'scales' },
  armL: arm,
  armR: arm,
  wingL: wing,
  wingR: wing,
};

/** The dragon hovers and waves; `t` is a share of one round of it, two beats of its wings. */
export function dragonPoses(t: number): Poses {
  const swing = (times: number) => Math.sin(t * times * 2 * Math.PI),
    flap: Pose = { turn: [0, 0.35 - swing(2) * 0.15, 0.12 + swing(2) * 0.55] };
  return {
    body: { turn: [0, 0.3, 0.05 * swing(1)], move: [0, 0.1 - swing(2) * 0.05, 0] },
    head: { turn: [0.06 * swing(1), 0, 0.1 * swing(1)] },
    tail: { turn: [0.1 * swing(1), 0.3 * swing(1), 0] },
    armL: { turn: [-0.5, 0, 1.5 + 0.35 * swing(2)] },
    armR: { mirror: true },
    wingL: flap,
    wingR: { ...flap, mirror: true },
  };
}
