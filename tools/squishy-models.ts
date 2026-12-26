/** The squishies in 3D, layer by layer, as they are put together in src/cabin/squishy.ts: only for taking their pictures. */
import { type Lump, type Piece, onFace } from './clay.ts';
import { ball, chain, ring, stick } from './friends.ts';
import { KINDS } from '../src/cabin/squishy-kinds.ts';
import { photograph } from './clay-camera.ts';

const INK = '#2b2030',
  TWIN = { twin: true };
/** Soft dough that sits on a table: wide, and flatter below. */
const dough = (c: string): Lump[] => [
  ball(c, [0, 0.04, 0], [0.96, 0.78, 0.8]),
  ball(c, [0, -0.3, 0], [0.99, 0.5, 0.82], { k: 0.3 }),
];
type Model = [lumps: Lump[], paint?: Lump[]];
/** An outline from points around the middle: a star, a heart, a cloud. */
const around = (n: number, r: (t: number) => number, x0 = 0, y0 = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI;
    return [x0 + r(t) * Math.sin(t), y0 + r(t) * Math.cos(t)];
  });
/** A cushion with soft sides, cut along an outline: puffed by a ball inside it. */
const cushion = (c: string, outline: [number, number][], thick = 0.3): Lump => ({ c, a: [0, 0, 0], outline, r: thick });
const box = (w: number, h: number): [number, number][] => [
  [-w, -h],
  [w, -h],
  [w, h],
  [-w, h],
];
const leaf = (c: string, x: number, y: number, dx: number, dy: number, z = 0.1) =>
  stick(c, [x, y, z], [x + dx, y + dy, z], 0.1, 0.03, { k: 0.05 });
const dots = (c: string, at: [number, number, number][], z = 0.75) => at.map(([x, y, r]) => ball(c, [x, y, z], r));
const WHITE = '#fffaf2',
  GREEN = '#6cbf4b',
  BROWN = '#8a5530';
/** Ears of a furry one, and what is pink in them. */
const ears = {
  cat: (c: string, inside: string): Model => [
    [stick(c, [0.55, 0.5, 0], [0.7, 1.08, -0.04], 0.26, 0.06, { k: 0.16, ...TWIN })],
    [stick(inside, [0.58, 0.68, 0.2], [0.68, 0.96, 0.1], 0.12, 0.03, { k: 0.05, ...TWIN })],
  ],
  bear: (c: string, inside: string, r = 0.28): Model => [
    [ball(c, [0.66, 0.68, -0.02], [r, r, 0.2], { k: 0.12, ...TWIN })],
    [ball(inside, [0.67, 0.7, 0.2], [r * 0.54, r * 0.54, 0.14], { k: 0.05, ...TWIN })],
  ],
};
/** A soft animal: dough, and what grows on it. */
const pet = (c: string, [more, paint = []]: Model, ...extra: Lump[]): Model => [
  [...dough(c), ...more, ...extra],
  paint,
];

/** The kinds that stand on something tall are raised, so all of them fits in the picture. */
const RAISED: Record<string, number> = {
  cube: 0.14,
  butter: 0.2,
  popcorn: 0.24,
  jelly: 0.14,
  mushroom: 0.26,
  cactus: 0.16,
  ghost: 0.2,
  cupcake: 0.12,
  icecream: 0.12,
  popsicle: 0.16,
  carrot: 0.08,
};
const raise = (by: number, all: Lump[] = []): Lump[] =>
  all.map((l) => ({ ...l, a: [l.a[0], l.a[1] + by, l.a[2]], ...(l.b && { b: [l.b[0], l.b[1] + by, l.b[2]] }) }));
/** The same colour, darker: a hole. */
const dark = (c: string) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(parseInt(c.slice(i, i + 2), 16) * 0.72)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
/** Flat drops of colour on the front. */
const flat = (l: Lump, z: number): Lump => ball(l.c, l.a, [l.r!, l.r!, z]);

/** Every kind of squishy, in the colour it is asked for (the kinds and their colours are listed in src/cabin/squishy.ts). */
const MODELS: Record<string, (c: string) => Model> = {
  round: (c) => pet(c, [[]]),
  cat: (c) => pet(c, ears.cat(c, '#fff4f6')),
  bunny: (c) =>
    pet(c, [
      [stick(c, [0.36, 0.6, 0], [0.42, 1.36, -0.06], 0.15, 0.18, { k: 0.14, ...TWIN })],
      [stick('#fff4f6', [0.37, 0.84, 0.17], [0.42, 1.32, 0.13], 0.07, 0.09, { k: 0.05, ...TWIN })],
    ]),
  bear: (c) => pet(c, ears.bear(c, '#fff4f6')),

  // from the kitchen
  dumpling: (c) => [
    [
      ball(c, [0, -0.2, 0], [1.02, 0.62, 0.8]),
      ball(c, [0, 0.2, 0], [0.66, 0.6, 0.56], { k: 0.3 }),
      ...Array.from({ length: 11 }, (_, i) => {
        const t = (i / 11) * 2 * Math.PI;
        return stick(
          c,
          [0.62 * Math.cos(t), 0.42, 0.5 * Math.sin(t)],
          [0.07 * Math.cos(t + 0.8), 0.9, 0.07 * Math.sin(t + 0.8)],
          0.13,
          0.08,
          { k: 0.05 },
        );
      }),
      ball(c, [0, 0.96, 0], 0.13, { k: 0.08 }),
    ],
  ],
  bao: (c) => [
    [
      ball(c, [0, -0.1, 0], [0.98, 0.74, 0.82]),
      ...chain(
        c,
        Array.from({ length: 26 }, (_, i) => {
          const t = i * 0.62,
            r = 0.52 * (1 - i / 27);
          return [r * Math.cos(t), 0.52 + i * 0.011, r * Math.sin(t)];
        }),
        0.1,
        0.08,
        { k: 0.05 },
      ),
    ],
  ],
  sponge: (c) => [
    [cushion(c, box(0.72, 0.62), 0.3), { ...cushion('#58b368', box(0.74, 0.08), 0.31), a: [0, 0.74, 0], k: 0.02 }],
    [
      [-0.78, 0.45, 0.1],
      [-0.55, -0.55, 0.12],
      [0.1, -0.72, 0.09],
      [0.62, -0.5, 0.13],
      [0.82, 0.3, 0.1],
      [0.05, 0.52, 0.08],
      [-0.86, -0.12, 0.08],
      [0.5, 0.5, 0.07],
      [-0.3, 0.55, 0.06],
      [0.88, -0.14, 0.07],
    ].map(([x, y, r]) => ball(dark(c), [x!, y!, 0.3], [r!, r! * 0.85, 0.4])),
  ],
  cube: (c) => [[cushion(c, box(0.6, 0.55), 0.55)]],
  toast: (c) => [
    [
      cushion(
        c,
        [
          [-0.62, -0.7],
          [0.62, -0.7],
          [0.62, 0.3],
          [-0.62, 0.3],
        ],
        0.22,
      ),
      ball(c, [-0.42, 0.46, 0], [0.46, 0.36, 0.22], { k: 0.12 }),
      ball(c, [0.42, 0.46, 0], [0.46, 0.36, 0.22], { k: 0.12 }),
    ],
    [ball('#ffe9bd', [0, -0.12, 0.42], [0.72, 0.72, 0.36]), ball('#ffe9bd', [0, 0.42, 0.42], [0.64, 0.24, 0.36])],
  ],
  butter: (c) => [[cushion(c, box(0.78, 0.36), 0.32), ball('#dfeaf7', [0, -0.66, 0], [1.16, 0.12, 0.8])]],
  cheese: (c) => [
    [
      cushion(
        c,
        [
          [-0.8, -0.55],
          [0.85, -0.55],
          [0.85, 0.62],
        ],
        0.32,
      ),
    ],
    [
      [0.7, 0.42, 0.13],
      [0.05, -0.68, 0.12],
      [-0.62, -0.62, 0.1],
      [0.98, -0.5, 0.14],
      [0.42, 0.42, 0.08],
    ].map(([x, y, r]) => ball('#d98e12', [x!, y!, 0.32], [r!, r!, 0.4])),
  ],
  egg: (c) => [
    [
      {
        ...cushion(
          c,
          around(28, (t) => 0.82 + 0.09 * Math.sin(3 * t) + 0.05 * Math.cos(5 * t)),
          0.12,
        ),
        a: [0, 0, -0.1],
      },
      ball('#ffc22e', [0, 0, 0.1], [0.62, 0.6, 0.42]),
    ],
  ],
  burger: (c) => [
    [
      ball(c, [0, -0.62, 0], [0.92, 0.26, 0.78]),
      ball('#7a4526', [0, -0.38, 0], [0.98, 0.17, 0.84]),
      ...ring('#7ccb4f', [0, -0.2, 0], 0.88, 0.74, 0.12),
      ball('#ff5b45', [0, -0.12, 0], [0.92, 0.12, 0.78]),
      ball(c, [0, 0.12, 0], [0.98, 0.72, 0.84], { k: 0.02 }),
      ...[
        [-0.4, 0.66],
        [0, 0.74],
        [0.4, 0.66],
        [-0.2, 0.56],
        [0.22, 0.56],
      ].map(([x, y]) => ball('#fff3cf', [x!, y!, 0.36], [0.06, 0.04, 0.05])),
    ],
  ],
  sushi: (c) => [
    [
      ball(WHITE, [0, -0.24, 0], [0.96, 0.6, 0.74]),
      ball(c, [0, 0.42, 0], [1.04, 0.34, 0.76], { k: 0.03 }),
      ball(c, [0, 0.2, 0], [1.02, 0.24, 0.72], { k: 0.1 }),
    ],
    [-0.6, -0.2, 0.2, 0.6].map((x) => stick('#ffe3d3', [x - 0.12, 0.2, 0.7], [x + 0.12, 0.8, 0.2], 0.05)),
  ],
  onigiri: (c) => [
    [
      cushion(
        c,
        [
          [-0.62, -0.55],
          [0.62, -0.55],
          [0, 0.55],
        ],
        0.34,
      ),
    ],
    [ball('#27402f', [0, -0.95, 0.2], [0.34, 0.5, 0.8])],
  ],
  donut: (c) => [
    [
      ...chain(
        '#e0a55c',
        around(25, () => 0.6).map(([x, y]) => [x, y, -0.06]),
        0.35,
      ),
      ...chain(
        c,
        around(25, () => 0.6).map(([x, y]) => [x, y, 0.06]),
        0.34,
        0.34,
        { k: 0.02 },
      ),
    ],
  ],
  cookie: (c) => [
    [
      ball(c, [0, 0, 0], [0.94, 0.9, 0.36]),
      ...dots(
        '#5b3218',
        [
          [-0.62, 0.42, 0.11],
          [0.1, 0.66, 0.1],
          [0.66, 0.34, 0.1],
          [0.62, -0.42, 0.12],
          [-0.12, -0.66, 0.11],
          [-0.68, -0.3, 0.09],
        ],
        0.2,
      ).map((l) => flat(l, 0.1)),
    ],
  ],
  cupcake: (c) => [
    [
      stick('#c98450', [0, -0.66, 0], [0, -0.16, 0], 0.5, 0.68),
      ball(c, [0, 0.02, 0], [0.9, 0.36, 0.8]),
      ball(c, [0, 0.36, 0], [0.7, 0.32, 0.62], { k: 0.04 }),
      ball(c, [0, 0.68, 0], [0.44, 0.28, 0.4], { k: 0.04 }),
      ball('#e8263f', [0, 0.98, 0], 0.15),
    ],
  ],
  icecream: (c) => [
    [
      stick('#e2a75a', [0, -1, 0], [0, -0.12, 0], 0.1, 0.56),
      ball(c, [0, 0.3, 0], [0.78, 0.7, 0.72]),
      ...[-0.6, -0.3, 0, 0.3, 0.6].map((x, i) =>
        ball(c, [x, -0.12 - (i % 2) * 0.09, 0.42 - Math.abs(x) * 0.4], 0.19, { k: 0.12 }),
      ),
    ],
  ],
  popsicle: (c) => [
    [
      cushion(c, box(0.42, 0.42), 0.34),
      ball(c, [0, 0.5, 0], [0.74, 0.55, 0.34], { k: 0.1 }),
      stick('#e9c48a', [0, -0.8, 0], [0, -1.12, 0], 0.12),
    ],
  ],
  boba: (c) => [
    [
      stick(c, [0, -0.5, 0], [0, 0.3, 0], 0.54, 0.7),
      { ...ball('#f4f7ff', [0, 0.72, 0], [0.8, 0.14, 0.72]) },
      stick('#ff6f91', [0.18, 0.7, 0], [0.34, 1.3, 0], 0.09),
    ],
    dots(
      '#4a2a1a',
      [
        [-0.34, -0.72, 0.13],
        [0, -0.8, 0.13],
        [0.34, -0.72, 0.13],
        [-0.16, -0.56, 0.11],
        [0.18, -0.56, 0.11],
      ],
      0.45,
    ).map((l) => flat(l, 0.4)),
  ],
  popcorn: (c) => [
    [
      stick(WHITE, [0, -0.6, 0], [0, 0.16, 0], 0.52, 0.7),
      ...[
        [-0.5, 0.5, 0.24],
        [-0.16, 0.62, 0.26],
        [0.2, 0.6, 0.26],
        [0.52, 0.48, 0.24],
        [-0.32, 0.8, 0.22],
        [0.04, 0.92, 0.24],
        [0.36, 0.8, 0.22],
      ].map(([x, y, r]) => ball('#fff0b8', [x!, y!, 0.12], r!, { k: 0.04 })),
    ],
    [-0.52, 0, 0.52].map((x) => stick(c, [x * 0.8, -1.2, 0.5], [x * 1.1, 0.42, 0.6], 0.13)),
  ],
  marshmallow: (c) => [[cushion(c, box(0.44, 0.3), 0.42)]],
  jelly: (c) => [
    [
      stick(c, [0, -0.5, 0], [0, 0.3, 0], 0.78, 0.5),
      ...Array.from({ length: 12 }, (_, i) => {
        const t = (i / 12) * 2 * Math.PI;
        return stick(
          c,
          [0.76 * Math.cos(t), -0.6, 0.7 * Math.sin(t)],
          [0.46 * Math.cos(t), 0.5, 0.42 * Math.sin(t)],
          0.2,
          0.14,
          { k: 0.05 },
        );
      }),
    ],
  ],

  // from the garden
  avocado: (c) => [
    [
      ball(c, [0, -0.28, 0], [0.84, 0.72, 0.56]),
      ball(c, [0, 0.42, 0], [0.54, 0.62, 0.42], { k: 0.4 }),
      ball('#8a5a2c', [0, -0.56, 0.4], [0.3, 0.28, 0.24]),
    ],
    [ball('#eef3a8', [0, -0.28, 0.5], [0.72, 0.6, 0.4]), ball('#eef3a8', [0, 0.36, 0.4], [0.44, 0.52, 0.36])],
  ],
  strawberry: (c) => [
    [
      ball(c, [0, 0.12, 0], [0.86, 0.62, 0.7]),
      stick(c, [0, 0, 0], [0, -0.68, 0], 0.62, 0.22, { k: 0.2 }),
      ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) =>
        stick(GREEN, [0, 0.72, 0.1], [x, 0.62 - Math.abs(x) * 0.15, 0.52 - Math.abs(x) * 0.4], 0.11, 0.04),
      ),
      stick(GREEN, [0, 0.7, 0], [0.06, 1, 0], 0.07),
    ],
  ],
  peach: (c) => [
    [
      ball(c, [-0.24, 0, 0], [0.74, 0.8, 0.7]),
      ball(c, [0.24, 0, 0], [0.74, 0.8, 0.7], { k: 0.05 }),
      stick(BROWN, [0, 0.7, 0], [0.04, 1.02, 0], 0.06),
      leaf(GREEN, 0.1, 0.86, 0.42, 0.14),
      leaf(GREEN, -0.04, 0.86, -0.4, 0.1),
    ],
    [ball('#ff8d7a', [0.86, -0.2, 0.3], [0.34, 0.5, 0.5]), ball('#ff8d7a', [-0.86, -0.2, 0.3], [0.34, 0.5, 0.5])],
  ],
  orange: (c) => [
    [
      ball(c, [0, -0.04, 0], [0.9, 0.84, 0.78]),
      stick(BROWN, [0, 0.76, 0], [0, 0.94, 0], 0.06),
      leaf(GREEN, 0.06, 0.86, 0.46, 0.12),
    ],
  ],
  pineapple: (c) => [
    [
      ball(c, [0, -0.18, 0], [0.78, 0.8, 0.68]),
      ...[-0.42, -0.22, 0, 0.22, 0.42].map((x) =>
        stick(GREEN, [x * 0.4, 0.5, 0], [x, 1.24 - Math.abs(x) * 0.7, 0], 0.13, 0.03),
      ),
    ],
    [-0.8, -0.45, -0.1, 0.25, 0.6].flatMap((d) =>
      [1, -1].map((s) => stick('#d48a14', [-0.9, d - 0.18 - 0.5 * s, 0.62], [0.9, d - 0.18 + 0.5 * s, 0.62], 0.025)),
    ),
  ],
  watermelon: (c) => [
    [
      cushion(
        '#3f9b4a',
        around(24, (t) => (Math.cos(t) > 0 ? Math.min(0.92, 0.02 / Math.max(0.0001, Math.cos(t))) : 0.92), 0, 0.42),
        0.26,
      ),
    ],
    [ball('#eafbd9', [0, 0.5, 0.3], [0.94, 1.0, 0.8]), ball(c, [0, 0.52, 0.3], [0.86, 0.92, 0.8])],
  ],
  carrot: (c) => [
    [
      stick(c, [0, 0.12, 0], [0, -0.86, 0], 0.7, 0.16),
      ...[-0.34, 0, 0.34].map((x) => stick(GREEN, [x * 0.3, 0.7, 0], [x, 1.2 - Math.abs(x) * 0.4, 0], 0.1, 0.13)),
    ],
    [
      stick('#d9641a', [-0.8, -0.44, 0.4], [-0.3, -0.48, 0.5], 0.03),
      stick('#d9641a', [0.3, -0.62, 0.5], [0.7, -0.6, 0.4], 0.03),
    ],
  ],
  mushroom: (c) => [
    [
      stick('#fff1da', [0, -0.66, 0], [0, 0, 0], 0.5, 0.46),
      ball(c, [0, 0.3, 0], [1.02, 0.62, 0.86], { k: 0.03 }),
      ...[
        [-0.62, 0.42, 0.16, 0.64],
        [0, 0.7, 0.18, 0.64],
        [0.62, 0.42, 0.16, 0.64],
      ].map(([x, y, r, z]) => ball('#ffffff', [x!, y!, z!], [r!, r! * 0.8, 0.08])),
    ],
  ],
  cactus: (c) => [
    [
      stick(c, [0, -0.4, 0], [0, 0.42, 0], 0.56),
      ...chain(
        c,
        [
          [0.5, -0.1, 0],
          [0.86, -0.04, 0],
          [0.88, 0.34, 0],
        ],
        0.18,
        0.18,
        { k: 0.05 },
      ),
      ...chain(
        c,
        [
          [-0.5, 0.1, 0],
          [-0.86, 0.14, 0],
          [-0.88, 0.46, 0],
        ],
        0.18,
        0.18,
        { k: 0.05 },
      ),
      stick('#d9774a', [0, -0.92, 0], [0, -0.7, 0], 0.5, 0.6),
      ball('#ff7fb0', [0.12, 1.0, 0.1], [0.2, 0.14, 0.18]),
    ],
  ],
  pumpkin: (c) => [
    [
      ...[0.62, -0.62, 0.34, -0.34, 0].map((x) =>
        ball(c, [x, -0.08, Math.abs(x) < 0.1 ? 0.12 : 0], [0.42, 0.74, 0.66], { k: 0.03 }),
      ),
      stick(GREEN, [0, 0.6, 0], [0.12, 0.98, 0], 0.12, 0.09),
    ],
  ],
  flower: (c) => [
    [
      ...Array.from({ length: 7 }, (_, i) => {
        const t = (i / 7) * 2 * Math.PI;
        return ball(c, [0.62 * Math.sin(t), 0.62 * Math.cos(t), -0.05], [0.36, 0.36, 0.24], { k: 0.04 });
      }),
      ball('#ffd84d', [0, 0, 0.1], [0.58, 0.58, 0.34]),
    ],
  ],

  // from the sky
  cloud: (c) => [
    [
      ball(c, [0, -0.2, 0], [1.02, 0.5, 0.6]),
      ball(c, [-0.5, 0.06, 0], [0.48, 0.46, 0.5], { k: 0.12 }),
      ball(c, [0.52, 0.04, 0], [0.46, 0.42, 0.5], { k: 0.12 }),
      ball(c, [0.02, 0.34, 0], [0.58, 0.54, 0.54], { k: 0.12 }),
    ],
  ],
  star: (c) => [
    [
      cushion(
        c,
        around(10, (t) => (Math.round((t / Math.PI) * 5) % 2 ? 0.48 : 0.92)),
        0.26,
      ),
      ball(c, [0, 0, 0.06], [0.6, 0.58, 0.4], { k: 0.2 }),
    ],
  ],
  heart: (c) => [
    [stick(c, [-0.4, 0.26, 0], [0, -0.5, 0], 0.5, 0.3), stick(c, [0.4, 0.26, 0], [0, -0.5, 0], 0.5, 0.3, { k: 0.08 })],
  ],
  moon: (c) => [
    [
      ...chain(
        c,
        Array.from({ length: 15 }, (_, i) => {
          const t = -2.3 + (i / 14) * 4.6;
          return [0.28 - 0.62 * Math.cos(t), 0.72 * Math.sin(t), 0];
        }),
        0.14,
        0.14,
      ),
      ball(c, [-0.24, 0, 0], [0.56, 0.72, 0.42], { k: 0.12 }),
    ],
  ],
  planet: (c) => [
    [
      ball(c, [0, 0, 0], 0.74),
      ...ring('#ffe08a', [0, -0.02, 0], 1.08, 0.98, 0.07).map((l) => ({
        ...l,
        a: [l.a[0], l.a[1] + l.a[0] * 0.28 - l.a[2] * 0.3, l.a[2]] as typeof l.a,
        b: [l.b![0], l.b![1] + l.b![0] * 0.28 - l.b![2] * 0.3, l.b![2]] as typeof l.a,
      })),
    ],
  ],
  drop: (c) => [
    [ball(c, [0, -0.22, 0], [0.82, 0.74, 0.72]), stick(c, [0, 0, 0], [0.06, 1.0, 0], 0.5, 0.05, { k: 0.3 })],
  ],
  ghost: (c) => [
    [
      stick(c, [0, -0.3, 0], [0, 0.34, 0], 0.72, 0.7),
      ...[-0.54, -0.18, 0.18, 0.54].map((x) => ball(c, [x, -0.86, 0], [0.2, 0.24, 0.42], { k: 0.06 })),
      ball(c, [0.8, -0.06, 0.1], [0.24, 0.16, 0.16], { k: 0.1, ...TWIN }),
    ],
  ],

  // animals
  panda: (c) =>
    pet(c, [
      [ball('#33303a', [0.66, 0.68, -0.02], [0.28, 0.28, 0.2], { k: 0.04, ...TWIN })],
      [ball('#33303a', [0.34, 0.1, 0.8], [0.22, 0.25, 0.4], TWIN)],
    ]),
  koala: (c) => pet(c, ears.bear(c, '#ffe3ea', 0.42)),
  fox: (c) => {
    const [up, inside = []] = ears.cat(c, '#4a2b20');
    return pet(c, [up, [...inside, ball(WHITE, [0.55, -0.42, 0.5], [0.56, 0.4, 0.7], TWIN)]]);
  },
  lion: (c) => [
    [
      ...Array.from({ length: 14 }, (_, i) => {
        const t = (i / 14) * 2 * Math.PI;
        return ball('#c8702a', [0.76 * Math.sin(t), 0.02 + 0.72 * Math.cos(t), -0.1], [0.28, 0.28, 0.24], { k: 0.05 });
      }),
      ball(c, [0, 0, 0.08], [0.78, 0.72, 0.68]),
    ],
  ],
  frog: (c) =>
    pet(
      c,
      [
        [ball(c, [0.46, 0.7, 0.06], 0.27, { k: 0.08, ...TWIN })],
        [ball(WHITE, [0.46, 0.74, 0.36], 0.18, TWIN), ball('#d9f5b5', [0, -0.75, 0.6], [0.7, 0.42, 0.6])],
      ],
      ball(INK, [0.46, 0.74, 0.31], 0.075, TWIN),
    ),
  penguin: (c) =>
    pet(
      c,
      [
        [ball(c, [1.0, -0.14, 0], [0.14, 0.38, 0.24], { k: 0.06, ...TWIN })],
        [ball(WHITE, [0.3, 0.08, 0.7], [0.42, 0.42, 0.6], TWIN), ball(WHITE, [0, -0.4, 0.7], [0.66, 0.46, 0.7])],
      ],
      ball('#ffa52e', [0.32, -0.8, 0.34], [0.24, 0.09, 0.26], TWIN),
    ),
  octopus: (c) => [
    [
      ball(c, [0, 0.2, 0], [0.86, 0.78, 0.74]),
      ...[-0.75, -0.38, 0, 0.38, 0.75].flatMap((x) =>
        chain(
          c,
          [
            [x * 0.7, -0.3, 0.1],
            [x, -0.72, 0.26],
            [x * 1.28, -0.78, 0.36],
          ],
          0.19,
          0.12,
          { k: 0.08 },
        ),
      ),
    ],
  ],
  whale: (c) => [
    [
      ball(c, [-0.08, -0.08, 0], [0.94, 0.72, 0.76]),
      ...chain(
        c,
        [
          [0.7, -0.1, -0.1],
          [0.98, 0.2, -0.1],
          [1.0, 0.5, -0.1],
        ],
        0.3,
        0.12,
        { k: 0.15 },
      ),
      stick(c, [1.0, 0.5, -0.1], [0.74, 0.74, -0.1], 0.12, 0.08, { k: 0.05 }),
      stick(c, [1.0, 0.5, -0.1], [1.24, 0.74, -0.1], 0.12, 0.08, { k: 0.05 }),
      stick('#d6f3ff', [-0.1, 0.62, 0], [-0.1, 0.94, 0], 0.07),
      ball('#d6f3ff', [-0.28, 1.0, 0], 0.12, { k: 0.08 }),
      ball('#d6f3ff', [0.08, 1.0, 0], 0.12, { k: 0.08 }),
    ],
    [ball('#e9f8ff', [-0.08, -0.82, 0.4], [0.9, 0.4, 0.8])],
  ],
  axolotl: (c) =>
    pet(c, [
      [0.62, 0.3, -0.02].flatMap((y) => [
        stick('#ff6f9d', [0.84, y * 0.7, -0.1], [1.2, y * 1.1 + 0.08, -0.16], 0.13, 0.06, { k: 0.04, ...TWIN }),
      ]),
    ]),
  dino: (c) =>
    pet(
      c,
      [
        [-0.5, -0.2, 0.1, 0.4].map((x, i) =>
          stick(
            '#ff9d3c',
            [x + 0.05, 0.62 - Math.abs(x) * 0.3, -0.05],
            [x + 0.05, 1.08 - Math.abs(x) * 0.5 - (i % 2) * 0.04, -0.05],
            0.18,
            0.03,
          ),
        ),
      ],
      ball(c, [0.98, -0.5, -0.1], [0.36, 0.17, 0.2], { k: 0.15 }),
    ),
  unicorn: (c) => {
    const [up, inside = []] = ears.cat(c, '#ffd0e4');
    return pet(
      c,
      [[...up, stick('#ffd24a', [0, 0.7, 0.2], [0, 1.3, 0.26], 0.15, 0.03)], inside],
      ...['#ff8fc0', '#b48cff', '#7fd0ff'].map((h, i) =>
        ball(h, [-0.36 + i * 0.13 - 0.02, 0.78 - i * 0.02, 0.2], [0.17, 0.22, 0.2], { k: 0.03 }),
      ),
    );
  },
  bee: (c) =>
    pet(c, [
      [
        ball('#e4f4ff', [0.74, 0.74, -0.24], [0.38, 0.3, 0.08], TWIN),
        ...chain(
          INK,
          [
            [0.2, 0.7, 0.1],
            [0.28, 1.02, 0.14],
          ],
          0.04,
        ),
        ...chain(
          INK,
          [
            [-0.2, 0.7, 0.1],
            [-0.28, 1.02, 0.14],
          ],
          0.04,
        ),
        ball(INK, [0.28, 1.04, 0.14], 0.085, TWIN),
      ],
      [
        stick('#3a2b20', [0.86, 0.6, 0.2], [0.86, -0.9, 0.2], 0.1, 0.1, TWIN),
        stick('#3a2b20', [-1, -0.62, 0.6], [1, -0.62, 0.6], 0.08),
      ],
    ]),
  hedgehog: (c) => [
    [
      ...[0, 1, 2].flatMap((row) =>
        Array.from({ length: 13 }, (_, i) => {
          const t = -1.75 + (i / 12) * 3.5,
            r = 0.7 + row * 0.02;
          return stick(
            '#8a5a3a',
            [r * Math.sin(t), r * Math.cos(t) - 0.05, -0.1 - row * 0.16],
            [
              (1.06 - row * 0.05) * Math.sin(t + row * 0.12),
              (1.02 - row * 0.05) * Math.cos(t + row * 0.12) - 0.05,
              -0.16 - row * 0.2,
            ],
            0.17,
            0.03,
          );
        }),
      ),
      ball(c, [0, -0.1, 0.05], [0.84, 0.72, 0.72]),
      ball(c, [0.6, 0.42, 0.1], 0.15, { k: 0.05, ...TWIN }),
    ],
  ],
  // two visitors from space: he has feelers with lamps, she has a flame for hair
  alien: (c) =>
    pet(
      c,
      [
        [
          ...chain(
            c,
            [
              [0.3, 0.66, 0],
              [0.42, 1.0, 0],
              [0.66, 1.12, 0],
            ],
            0.09,
            0.06,
            { k: 0.08, ...TWIN },
          ),
          stick(c, [0.88, 0.02, 0], [1.16, 0.2, -0.06], 0.14, 0.05, { k: 0.08, ...TWIN }),
        ],
        [
          ball('#7fb82a', [0.74, 0.44, 0.36], 0.15, TWIN),
          ball('#7fb82a', [0, 0.76, 0.3], 0.16),
          ball('#f1ffc4', [0, -0.72, 0.6], [0.5, 0.36, 0.6]),
        ],
      ],
      ball('#ffe04a', [0.7, 1.13, 0], 0.17, TWIN),
    ),
  comet: (c) =>
    pet(c, [
      [
        ...[-0.42, -0.14, 0.14, 0.42].map((x, i) =>
          stick('#ffdc55', [x, 0.6, -0.04], [x * 1.1 + 0.22, 1.02 + (i % 2) * 0.18, -0.08], 0.24, 0.03, { k: 0.08 }),
        ),
        stick('#ffdc55', [0.9, -0.2, -0.1], [1.2, -0.02, -0.14], 0.13, 0.03, { k: 0.06, ...TWIN }),
      ],
      [ball('#ffe9d2', [0, -0.7, 0.6], [0.56, 0.36, 0.6])],
    ]),
  turtle: (c) => [
    [
      ball('#4f9a58', [0, -0.1, -0.2], [1.02, 0.86, 0.5]),
      ball(c, [0, 0.02, 0.18], [0.72, 0.64, 0.6]),
      ball(c, [0.82, -0.68, 0.1], [0.26, 0.17, 0.24], { k: 0.05, ...TWIN }),
    ],
    [
      [-0.86, 0.3],
      [0.86, 0.3],
      [-0.5, 0.72],
      [0.5, 0.72],
      [0, 0.84],
    ].map(([x, y]) => ball('#8fd07a', [x!, y!, 0.1], [0.13, 0.13, 0.5])),
  ],
};

const on = (x: number, y: number) => onFace(dough(INK), x, y),
  line = (c: string, pts: [number, number][], r: number) =>
    chain(
      c,
      pts.map(([x, y]) => on(x, y)),
      r,
    ),
  arc = (x: number, y: number, w: number, h: number): [number, number][] =>
    [-1, -0.6, -0.2, 0.2, 0.6, 1].map((t) => [x + w * t, y + h * (1 - t * t)]);
const eyes = (w: number, h: number, light: number): Lump[] =>
  [-0.32, 0.32].flatMap((x) => {
    const [, y, z] = on(x, 0.1);
    return [
      ball(INK, [x, y, z - 0.01], [w, h, 0.06]),
      ball('#ffffff', [x - w * 0.32, y + h * 0.38, z + 0.045], light),
      ball('#ffffff', [x + w * 0.35, y - h * 0.4, z + 0.045], light * 0.45),
    ];
  });
const SPOTS: [number, number][] = [
  [-0.56, 0.4],
  [-0.24, 0.6],
  [0.27, 0.58],
  [0.58, 0.36],
  [0.62, -0.42],
  [-0.62, -0.4],
  [0, -0.6],
  [-0.34, -0.58],
  [0.36, -0.6],
];
const heart = ([x, y]: [number, number]): Lump[] => {
  const [, , z] = on(x, y),
    c = '#ff5c8a';
  return [-1, 1].map((s) => stick(c, [x + 0.035 * s, y + 0.025, z], [x, y - 0.04, z], 0.042, 0.018, { k: 0.01 }));
};

const LAYERS: Record<string, Lump[]> = {
  'eyes-dots': eyes(0.095, 0.1, 0.03),
  'eyes-sparkle': eyes(0.14, 0.15, 0.05),
  'eyes-big': eyes(0.12, 0.18, 0.045),
  'eyes-happy': [-0.32, 0.32].flatMap((x) => line(INK, arc(x, 0.03, 0.13, 0.13), 0.032)),
  'mouth-smile': line(INK, arc(0, -0.1, 0.12, -0.11), 0.025),
  'mouth-cat': [-0.075, 0.075].flatMap((x) => line(INK, arc(x, -0.11, 0.075, -0.075), 0.024)),
  'mouth-open': [ball('#8a1f3c', on(0, -0.17), [0.1, 0.1, 0.03]), ball('#ff7f9c', on(0, -0.21), [0.065, 0.045, 0.045])],
  'mouth-tongue': [
    ...line(INK, arc(0, -0.1, 0.13, -0.1), 0.025),
    stick('#ff6f91', on(0, -0.21), on(0, -0.27), 0.055, 0.05),
  ],
  cheeks: [-0.56, 0.56].map((x) => ball('#ff86ad', on(x, -0.12), [0.13, 0.085, 0.03])),
  'pat-sprinkles': SPOTS.map(([x, y], i) => {
    const [dx, dy] = [Math.cos(i * 0.82) * 0.055, Math.sin(i * 0.82) * 0.055];
    return stick(
      ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7'][i % 5]!,
      on(x - dx, y - dy),
      on(x + dx, y + dy),
      0.03,
    );
  }),
  'pat-spots': SPOTS.map(([x, y], i) =>
    ball('#ffffff', on(x, y), [0.06 + (i % 3) * 0.022, 0.06 + (i % 3) * 0.022, 0.02]),
  ),
  'pat-hearts': SPOTS.flatMap(heart),
};

/** Every picture: its name, and the piece on it. */
export const pictures: [string, Piece][] = [
  ...Object.entries(KINDS).flatMap(([kind, { colors }]) =>
    colors.map((c): [string, Piece] => {
      const [lumps, paint] = MODELS[kind]!(c);
      const by = RAISED[kind] ?? 0;
      return [`${kind}-${c.slice(1)}`, { lumps: raise(by, lumps), paint: raise(by, paint), step: 0.034, gloss: 0.8 }];
    }),
  ),
  ...Object.entries(LAYERS).map(([name, lumps]): [string, Piece] => [name, { lumps, step: 0.011, gloss: 0.85 }]),
];
export const take = (to: HTMLCanvasElement, name: string) =>
  photograph(to, pictures.find(([n]) => n === name)![1], 0.76, { move: [0, -0.3, 0], turn: [0.06, 0, 0] });
