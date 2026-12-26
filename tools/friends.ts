/** 🐻 The friends of the cabin, modelled: one body with a checked shirt and a scarf, what makes each of them who they are, and how they move. Filmed by tools/friends.py. */
import { type Lump, type Piece, type Vec, onFace } from './clay.ts';
import type { Pieces, Poses } from './poses.ts';

type More = Partial<Lump>;
export const ball = (c: string, a: Vec, size: number | Vec, more?: More): Lump => ({
  c,
  a,
  ...(typeof size === 'number' ? { r: size } : { s: size }),
  ...more,
});
export const stick = (c: string, a: Vec, b: Vec, r: number, r2 = r, more?: More): Lump => ({ c, a, b, r, r2, ...more });
/** Sticks one after another through these points, from thick to thin. */
export const chain = (c: string, pts: Vec[], r: number, r2 = r, more?: More): Lump[] =>
  pts.slice(1).map((b, i) => {
    const at = (j: number) => r + ((r2 - r) * j) / (pts.length - 1);
    return stick(c, pts[i]!, b, at(i), at(i + 1), more);
  });
/** A ring lying around the y axis: a scarf, a brim, a hat's band. */
export const ring = (c: string, [x, y, z]: Vec, rx: number, rz: number, r: number, more?: More, n = 18): Lump[] =>
  chain(
    c,
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * 2 * Math.PI;
      return [x + rx * Math.cos(a), y, z + rz * Math.sin(a)];
    }),
    r,
    r,
    more,
  );
const leaf = (c: string, at: Vec, to: Vec): Lump[] => {
  const mid = at.map((v, i) => (v + to[i]!) / 2) as Vec;
  return [stick(c, at, mid, 0.02, 0.06, { k: 0.01 }), stick(c, mid, to, 0.06, 0.012, { k: 0.02 })];
};

const INK = '#2a1810',
  CREAM = '#fff1dc',
  BARK = '#6b4226',
  LEAF = '#6f9a3e',
  TWIN = { twin: true };

interface Friend {
  /** fur or skin, checked shirt, knitted scarf, and the glow in the eyes */
  c: string;
  shirt: string;
  scarf: string;
  eye: string;
  /** more of the head: ears, a muzzle */
  head: Lump[];
  /** colours painted on the head */
  paint?: Lump[];
  /** skin instead of fur */
  skin?: boolean;
  /** what is worn, and other things without fur */
  hat?: Lump[];
  /** hair or a beard */
  hair?: Lump[];
  /** a coat of spines */
  spines?: Lump[];
  tail?: Lump[];
  /** a tail without fur */
  bareTail?: boolean;
  tailPaint?: Lump[];
  nose?: string;
  /** two front teeth */
  teeth?: boolean;
  /** no smile: a beak or a beard */
  shut?: boolean;
  /** more on the face, without fur: a beak, whiskers, glasses */
  face?: (on: (x: number, y: number) => Vec) => Lump[];
}
const muzzle = (c: string): Lump => ball(c, [0, 0.655, 0.36], [0.23, 0.155, 0.17], { k: 0.05 });
/** Pointed ears with a light inside. */
const pointed = (c: string, h = 0.42): Lump =>
  stick(c, [0.28, 1.06, -0.04], [0.42, 1.08 + h, -0.08], 0.17, 0.035, { k: 0.06, ...TWIN });
const inside = (c: string, h = 0.42): Lump => stick(c, [0.3, 1.12, 0.12], [0.41, 1 + h, 0.02], 0.085, 0.03, TWIN);
const roundEar = (c: string): Lump => ball(c, [0.43, 1.12, -0.06], [0.165, 0.165, 0.09], { k: 0.04, ...TWIN });
const roundInside = (c: string): Lump => ball(c, [0.44, 1.12, 0.06], [0.1, 0.1, 0.09], TWIN);
const cap = (c: string): Lump => ball(c, [0, 1.07, -0.04], [0.47, 0.32, 0.45]);

const FRIENDS: Record<string, Friend> = {
  bear: {
    c: '#a8703f',
    shirt: '#c0392f',
    scarf: '#e0a63a',
    eye: '#7a4a1e',
    head: [roundEar('#a8703f'), muzzle('#edcda0')],
    paint: [roundInside('#e2b184')],
    hat: [
      cap('#3f6f4f'),
      ...ring('#f0e2c4', [0, 1.1, -0.04], 0.46, 0.44, 0.075, { k: 0.02 }),
      ball('#f0e2c4', [0, 1.44, -0.04], 0.12),
    ],
  },
  fox: {
    c: '#e07b35',
    shirt: '#3f6f4f',
    scarf: '#c8443a',
    eye: '#7c4a1d',
    head: [pointed('#e07b35'), stick(CREAM, [0, 0.68, 0.3], [0, 0.65, 0.52], 0.16, 0.085, { k: 0.08 })],
    paint: [inside('#4a2a1c'), ball(CREAM, [0.27, 0.6, 0.36], [0.27, 0.2, 0.3], { k: 0.03, ...TWIN })],
    tail: chain(
      '#e07b35',
      [
        [0, -0.3, -0.3],
        [0.3, -0.35, -0.55],
        [0.62, -0.1, -0.6],
        [0.72, 0.25, -0.55],
      ],
      0.13,
      0.2,
      { k: 0.1 },
    ).concat(stick('#e07b35', [0.72, 0.25, -0.55], [0.66, 0.55, -0.5], 0.2, 0.04, { k: 0.05 })),
    tailPaint: [ball(CREAM, [0.68, 0.52, -0.5], 0.24, { k: 0.03 })],
  },
  owl: {
    c: '#8d6a4c',
    shirt: '#375a7f',
    scarf: '#e0a63a',
    eye: '#e08a1e',
    head: [stick('#7a5a3f', [0.3, 1.08, 0.02], [0.46, 1.4, 0], 0.13, 0.03, { k: 0.08, ...TWIN })],
    paint: [
      ball('#f3e2c6', [0.2, 0.8, 0.42], [0.27, 0.29, 0.25], { k: 0.03, ...TWIN }),
      ball('#f3e2c6', [0, 0.55, 0.42], [0.2, 0.2, 0.2], { k: 0.04 }),
    ],
    shut: true,
    nose: '',
    face: () => [stick('#eea92f', [0, 0.77, 0.46], [0, 0.63, 0.55], 0.075, 0.02)],
  },
  deer: {
    c: '#c58a55',
    shirt: '#7a5236',
    scarf: '#5f8a4a',
    eye: '#5b3417',
    head: [stick('#c58a55', [0.42, 0.98, -0.04], [0.76, 1.08, -0.06], 0.1, 0.04, { k: 0.06, ...TWIN }), muzzle(CREAM)],
    paint: [
      stick('#f0c4a0', [0.5, 1, 0.06], [0.7, 1.06, 0.02], 0.06, 0.03, TWIN),
      ...(
        [
          [0.36, 1.0, 0.27],
          [0.26, 1.1, 0.27],
          [0.44, 0.88, 0.2],
        ] as Vec[]
      ).map((a) => ball(CREAM, a, 0.045, TWIN)),
    ],
    nose: '#4a2a1c',
    hat: [
      ...chain(
        '#8a5f3a',
        [
          [0.17, 1.15, -0.05],
          [0.26, 1.38, -0.08],
          [0.42, 1.62, -0.08],
        ],
        0.05,
        0.026,
        { k: 0.02, ...TWIN },
      ),
      stick('#8a5f3a', [0.25, 1.36, -0.08], [0.43, 1.42, -0.04], 0.036, 0.022, { k: 0.02, ...TWIN }),
      stick('#8a5f3a', [0.31, 1.47, -0.08], [0.24, 1.66, -0.06], 0.034, 0.02, { k: 0.02, ...TWIN }),
      ...[-0.17, 0, 0.17].flatMap((x) => {
        const y = 1.2 - x * x,
          petals = [0, 1, 2, 3, 4].map((i) =>
            ball(
              '#fffaf0',
              [x + 0.045 * Math.cos(i * 1.257), y + 0.045 * Math.sin(i * 1.257), 0.3],
              [0.036, 0.036, 0.022],
            ),
          );
        return [...petals, ball('#eeb03c', [x, y, 0.32], 0.028)];
      }),
      ...leaf(LEAF, [0.22, 1.17, 0.27], [0.4, 1.12, 0.2]),
      ...leaf(LEAF, [-0.22, 1.17, 0.27], [-0.4, 1.12, 0.2]),
    ],
  },
  raccoon: {
    c: '#9a9793',
    shirt: '#d08a2e',
    scarf: '#4b7f86',
    eye: '#5a3a20',
    head: [
      stick('#8d8a86', [0.32, 1.07, -0.04], [0.42, 1.28, -0.06], 0.16, 0.08, { k: 0.05, ...TWIN }),
      muzzle('#f7f2ea'),
    ],
    paint: [
      stick('#4d4744', [0.34, 1.12, 0.1], [0.41, 1.24, 0.06], 0.08, 0.05, TWIN),
      ball('#f7f2ea', [0, 0.84, 0.4], [0.47, 0.26, 0.3], { k: 0.03 }),
      stick('#3d3735', [0.16, 0.83, 0.42], [0.42, 0.72, 0.28], 0.17, 0.15, { k: 0.02, ...TWIN }),
      stick('#6f6b67', [0, 1.1, 0.4], [0, 0.85, 0.48], 0.045, 0.06, { k: 0.02 }),
    ],
    tail: chain(
      '#8d8a86',
      [
        [0, -0.3, -0.3],
        [0.32, -0.36, -0.55],
        [0.64, -0.1, -0.58],
        [0.72, 0.28, -0.5],
        [0.66, 0.5, -0.45],
      ],
      0.13,
      0.17,
      { k: 0.08 },
    ),
    tailPaint: (
      [
        [0.36, -0.34, -0.56],
        [0.68, -0.02, -0.57],
        [0.71, 0.32, -0.49],
        [0.66, 0.62, -0.45],
      ] as Vec[]
    ).map(([x, y, z], i) =>
      ball('#4d4744', [x, y, z], i ? [0.4, 0.075 + (i === 3 ? 0.07 : 0), 0.4] : [0.075, 0.4, 0.4], { k: 0.02 }),
    ),
  },
  hedgehog: {
    c: '#d99f5c',
    shirt: '#5f8a4a',
    scarf: '#c8443a',
    eye: '#5b3417',
    head: [
      ball('#a8693a', [0.45, 0.98, 0.1], [0.11, 0.11, 0.07], { k: 0.03, ...TWIN }),
      stick('#d99f5c', [0, 0.68, 0.3], [0, 0.68, 0.5], 0.17, 0.08, { k: 0.1 }),
    ],
    spines: [ball('#6b4630', [0, 0.88, -0.1], [0.5, 0.44, 0.45])],
    hat: [
      stick(CREAM, [0.13, 1.2, 0.1], [0.16, 1.4, 0.1], 0.07, 0.06),
      ball('#c8302a', [0.17, 1.46, 0.1], [0.22, 0.14, 0.22]),
      ...(
        [
          [0.1, 1.55, 0.2],
          [0.24, 1.52, 0.23],
          [0.2, 1.59, 0.1],
          [0.05, 1.49, 0.24],
          [0.31, 1.5, 0.1],
        ] as Vec[]
      ).map((a) => ball('#ffffff', a, 0.034)),
    ],
  },
  squirrel: {
    c: '#b0532a',
    shirt: '#e0b04a',
    scarf: '#5f8a4a',
    eye: '#5b2c14',
    head: [pointed('#b0532a', 0.4), ball(CREAM, [0, 0.655, 0.33], [0.2, 0.14, 0.17], { k: 0.05 })],
    paint: [inside('#f3c29b', 0.38), ball(CREAM, [0.23, 0.6, 0.36], [0.24, 0.18, 0.28], { k: 0.03, ...TWIN })],
    nose: '#4a2418',
    teeth: true,
    hat: [
      ball('#9a6f3e', [0, 1.1, -0.04], [0.4, 0.25, 0.4]),
      ...[0.4, 0.33, 0.22].flatMap((r, i) => ring('#7d5730', [0, 1.1 + i * 0.1, -0.04], r, r, 0.045, { k: 0.02 }, 14)),
      stick(BARK, [0, 1.32, -0.04], [0.06, 1.48, -0.04], 0.045, 0.035, { k: 0.02 }),
    ],
    tail: [
      ...chain(
        '#9c4520',
        [
          [0, -0.35, -0.35],
          [0.32, -0.3, -0.6],
          [0.5, 0.1, -0.6],
          [0.53, 0.5, -0.55],
        ],
        0.16,
        0.22,
        { k: 0.12 },
      ),
      ...chain(
        '#9c4520',
        [
          [0.53, 0.5, -0.55],
          [0.6, 0.8, -0.5],
          [0.72, 0.8, -0.48],
        ],
        0.22,
        0.1,
        { k: 0.1 },
      ),
    ],
    tailPaint: [stick('#e58a4c', [0.4, 0.05, -0.34], [0.5, 0.7, -0.3], 0.1, 0.1, { k: 0.06 })],
  },
  beaver: {
    c: '#8a5a38',
    shirt: '#375a7f',
    scarf: '#c8443a',
    eye: '#5b3417',
    head: [muzzle('#d9ae80')],
    teeth: true,
    bareTail: true,
    hat: [cap('#7d3b2a'), ball('#e0a63a', [0, 1.26, 0.37], 0.055)],
    hair: [
      ...ring('#eadbc0', [0, 1.1, -0.04], 0.46, 0.44, 0.075, { k: 0.04 }),
      stick('#eadbc0', [0.5, 1.05, -0.02], [0.53, 0.66, 0], 0.11, 0.13, { k: 0.05, ...TWIN }),
    ],
    tail: [
      ball('#5a3a28', [0.5, -0.32, -0.55], [0.36, 0.22, 0.07]),
      stick('#8a5a38', [0, -0.35, -0.3], [0.3, -0.36, -0.52], 0.12, 0.1, { k: 0.05 }),
    ],
  },
  bunny: {
    c: '#fbf4ea',
    shirt: '#b7536b',
    scarf: '#5b8fb0',
    eye: '#7a3b2a',
    head: [
      ...chain(
        '#fbf4ea',
        [
          [0.2, 1.1, -0.06],
          [0.3, 1.45, -0.08],
          [0.28, 1.74, -0.06],
        ],
        0.11,
        0.075,
        { k: 0.05 },
      ),
      ...chain(
        '#fbf4ea',
        [
          [-0.2, 1.1, -0.06],
          [-0.3, 1.5, -0.08],
          [-0.38, 1.6, -0.02],
          [-0.5, 1.44, 0.08],
        ],
        0.11,
        0.075,
        { k: 0.05 },
      ),
      ball('#ffffff', [0, 0.655, 0.36], [0.19, 0.13, 0.15], { k: 0.05 }),
    ],
    paint: [
      stick('#f0a9a4', [0.24, 1.25, 0.05], [0.29, 1.68, 0.03], 0.06, 0.045, { k: 0.02 }),
      stick('#f0a9a4', [-0.24, 1.25, 0.05], [-0.3, 1.47, 0.03], 0.06, 0.055, { k: 0.02 }),
    ],
    nose: '#d9736f',
    hat: Array.from({ length: 14 }, (_, i) => {
      const at = (j: number): Vec => [
        0.56 * Math.cos((j / 14) * Math.PI),
        0.82 + 0.46 * Math.sin((j / 14) * Math.PI),
        0.02,
      ];
      return stick('#5b8fb0', at(i), at(i + 1), 0.035);
    }),
    hair: [ball('#8fbad6', [0.54, 0.82, 0.02], [0.11, 0.17, 0.17], TWIN)],
  },
  cat: {
    c: '#5a5566',
    shirt: '#c0392f',
    scarf: '#e0a63a',
    eye: '#e0a01c',
    head: [pointed('#5a5566', 0.36), ball('#f6efe6', [0, 0.655, 0.34], [0.2, 0.14, 0.16], { k: 0.04 })],
    paint: [
      inside('#e0a0a0', 0.34),
      stick('#f6efe6', [0, 0.98, 0.44], [0, 0.72, 0.5], 0.035, 0.13, { k: 0.03 }),
      ball('#f6efe6', [0, 0.58, 0.4], [0.27, 0.15, 0.3], { k: 0.03 }),
    ],
    nose: '#d9736f',
    face: () => [
      stick('#fffaf0', [0.18, 0.67, 0.46], [0.62, 0.73, 0.38], 0.011, 0.006, TWIN),
      stick('#fffaf0', [0.18, 0.63, 0.46], [0.6, 0.6, 0.38], 0.011, 0.006, TWIN),
    ],
    tail: chain(
      '#5a5566',
      [
        [0, -0.35, -0.3],
        [0.4, -0.4, -0.5],
        [0.68, -0.15, -0.5],
        [0.66, 0.2, -0.45],
        [0.8, 0.42, -0.42],
      ],
      0.09,
      0.08,
      { k: 0.05 },
    ),
  },
  witch: {
    c: '#f7cfa8',
    shirt: '#8a5a9e',
    scarf: '#e08a3a',
    eye: '#6b4a2a',
    skin: true,
    head: [ball('#f7bf98', [0, 0.73, 0.45], [0.05, 0.045, 0.05], { k: 0.03 })],
    nose: '',
    hair: [
      ball('#b5532a', [0, 0.84, -0.12], [0.55, 0.5, 0.44]),
      ...chain(
        '#b5532a',
        [
          [0.44, 0.95, 0.06],
          [0.53, 0.66, 0.06],
          [0.47, 0.36, 0.12],
        ],
        0.14,
        0.09,
        { k: 0.1, ...TWIN },
      ),
      ...chain(
        '#c96534',
        [
          [0.1, 1.14, 0.3],
          [-0.16, 1.08, 0.37],
          [-0.38, 0.96, 0.27],
        ],
        0.1,
        0.07,
        { k: 0.05 },
      ),
      ...chain(
        '#c96534',
        [
          [0.1, 1.14, 0.3],
          [0.3, 1.06, 0.31],
          [0.43, 0.92, 0.2],
        ],
        0.1,
        0.07,
        { k: 0.05 },
      ),
    ],
    hat: [
      ball('#4a305e', [0, 1.19, 0], [0.68, 0.05, 0.62]),
      ...chain(
        '#5d3f73',
        [
          [0, 1.2, -0.04],
          [0.02, 1.48, -0.06],
          [0.12, 1.68, -0.06],
          [0.3, 1.74, -0.04],
        ],
        0.36,
        0.05,
        { k: 0.06 },
      ),
      ...ring('#e0a63a', [0, 1.26, -0.04], 0.355, 0.355, 0.04, { k: 0.01 }),
      ...leaf(LEAF, [0.2, 1.26, 0.3], [0.36, 1.42, 0.3]),
      ...leaf('#d9542b', [0.2, 1.25, 0.31], [0.42, 1.28, 0.27]),
    ],
    face: (on) => [
      ...[-1, 1].flatMap((side) =>
        Array.from({ length: 16 }, (_, i) => {
          const at = (j: number): Vec => [
            side * 0.2 + 0.172 * Math.cos((j / 8) * Math.PI),
            0.82 + 0.172 * Math.sin((j / 8) * Math.PI),
            0.53 - 0.05 * (side * Math.cos((j / 8) * Math.PI)),
          ];
          return stick(BARK, at(i), at(i + 1), 0.017);
        }),
      ),
      ...[
        [0.33, 0.64],
        [0.4, 0.68],
        [0.36, 0.71],
      ].map(([x, y]) => ball('#c98458', on(x!, y!), 0.014, TWIN)),
    ],
  },
  // not a hero to choose: comes out of the lamp and tells how things work (ui/Genie.svelte)
  genie: {
    c: '#8f7be0',
    shirt: '#e2a63a',
    scarf: '#f0c454',
    eye: '#e59a2a',
    skin: true,
    head: [stick('#8f7be0', [0.46, 0.84, 0], [0.7, 1.02, -0.06], 0.1, 0.035, { k: 0.04, ...TWIN })],
    nose: '#7c67d0',
    hair: [stick('#33225e', [0, 0.4, 0.38], [0.02, 0.24, 0.44], 0.05, 0.01)],
    face: (on) => [
      ball('#ffd45e', [0.6, 0.72, 0.02], 0.055, TWIN),
      stick('#33225e', on(0.03, 0.645), on(0.17, 0.62), 0.034, 0.028, { k: 0.02, ...TWIN }),
      stick('#33225e', on(0.17, 0.62), on(0.3, 0.7), 0.028, 0.01, { k: 0.02, ...TWIN }),
      stick('#33225e', on(0.12, 1.02), on(0.28, 1.03), 0.02, 0.012, TWIN),
    ],
    hat: [
      ...ring('#e8622c', [0, 1.14, -0.02], 0.44, 0.42, 0.12, { k: 0.02 }),
      ...ring('#f58a3c', [0, 1.29, -0.03], 0.33, 0.31, 0.13, { k: 0.02 }),
      ball('#e8622c', [0, 1.4, -0.04], [0.27, 0.2, 0.26], { k: 0.04 }),
      ball('#ffd45e', [0, 1.24, 0.42], [0.1, 0.12, 0.05]),
      ball('#3cc8c0', [0, 1.24, 0.46], [0.06, 0.08, 0.05]),
      ...chain(
        '#fff3d0',
        [
          [0, 1.34, 0.4],
          [0.03, 1.56, 0.36],
          [0.14, 1.7, 0.3],
        ],
        0.06,
        0.02,
        { k: 0.03 },
      ),
    ],
  },
  gnome: {
    c: '#f6c9a0',
    shirt: '#4b7f86',
    scarf: '#5f8a4a',
    eye: '#3f8a9a',
    skin: true,
    shut: true,
    head: [stick('#f6c9a0', [0.46, 0.86, 0], [0.64, 0.95, -0.04], 0.1, 0.05, { k: 0.04, ...TWIN })],
    nose: '',
    hair: [
      ball('#c9783f', [0, 0.5, 0.26], [0.44, 0.24, 0.27]),
      stick('#c9783f', [0, 0.4, 0.38], [0, 0.08, 0.44], 0.25, 0.04, { k: 0.12 }),
      stick('#c9783f', [0.43, 0.8, 0.14], [0.36, 0.52, 0.22], 0.075, 0.13, { k: 0.08, ...TWIN }),
      stick('#d98a4c', [0.04, 0.63, 0.5], [0.3, 0.6, 0.4], 0.075, 0.035, { k: 0.02, ...TWIN }),
      stick('#b5642f', [0.12, 1.03, 0.43], [0.3, 1.02, 0.37], 0.035, 0.03, TWIN),
    ],
    face: () => [ball('#eba57c', [0, 0.71, 0.53], [0.09, 0.075, 0.08])],
    hat: [
      ...ring('#7a5236', [0, 1.1, -0.02], 0.48, 0.46, 0.08, { k: 0.03 }),
      ...chain(
        '#5d7f3a',
        [
          [0, 1.12, -0.04],
          [0, 1.44, -0.06],
          [0.12, 1.7, -0.06],
          [0.34, 1.72, -0.02],
        ],
        0.46,
        0.06,
        { k: 0.08 },
      ),
      ...leaf('#d9542b', [0.24, 1.14, 0.42], [0.36, 1.36, 0.36]),
      ...leaf('#eeb03c', [0.25, 1.13, 0.42], [0.47, 1.22, 0.32]),
    ],
  },
};

const skullOf = (f: Friend): Lump[] => [
  ball(f.c, [0, 0.8, 0], [0.52, 0.45, 0.46]),
  ball(f.c, [0.24, 0.64, 0.12], [0.24, 0.2, 0.24], { k: 0.12, ...TWIN }),
  ...f.head,
];
const sleeve = (f: Friend): Piece => ({
  lumps: [stick(f.shirt, [0.3, 0.24, 0.02], [0.46, -0.04, 0.16], 0.12, 0.115)],
  pivot: [0.3, 0.24, 0.02],
  on: 'body',
  step: 0.028,
  made: 'checks',
});
const legOf = (f: Friend): Piece => ({
  lumps: [
    stick(f.skin ? '#3a4152' : f.c, [0.17, -0.28, 0], [0.19, -0.5, 0.03], 0.15, 0.13),
    ball(f.skin ? '#4a2c1a' : f.c, [0.2, -0.58, 0.12], [0.14, 0.1, 0.2], { k: 0.06 }),
  ],
  pivot: [0.17, -0.2, 0],
  on: 'body',
  step: 0.03,
  made: f.skin ? 'wool' : 'fur',
});
/** The front of a friend's head: the right eye (the left is its mirror) and its colour. */
export const eyeOf = (id: string) => ({ at: onFace(skullOf(FRIENDS[id]!), 0.2, 0.82), c: FRIENDS[id]!.eye });
/** Everything a friend is made of, but the eyes. */
export function pieces(id: string): Pieces {
  const f = FRIENDS[id]!,
    made = f.skin ? 'skin' : 'fur',
    // the mouth sits on top of the fur
    above = f.skin ? 0 : 0.036,
    skull = skullOf(f),
    on = (x: number, y: number) => {
      const [, , z] = onFace(skull, x, y);
      return [x, y, z + above] as Vec;
    },
    // a smile, a little in front of the fur
    smile = [-0.13, -0.09, -0.04, 0, 0.04, 0.09, 0.13].map((x) => {
      const [, y, z] = on(x, 0.55 + x * x * 3.4);
      return [x, y, z + above] as Vec;
    }),
    arm = sleeve(f),
    leg = legOf(f),
    hand: Piece = { lumps: [ball(f.c, [0.485, -0.12, 0.2], 0.105)], on: 'armL', step: 0.026, made };
  return {
    body: {
      lumps: [
        ball(f.shirt, [0, -0.02, 0], [0.36, 0.42, 0.31]),
        ball(f.shirt, [0, 0.24, 0], [0.31, 0.2, 0.25], { k: 0.1 }),
      ],
      step: 0.03,
      made: 'checks',
    },
    buttons: {
      lumps: [
        ball('#f3dcae', [0, 0.1, 0.33], [0.035, 0.035, 0.02]),
        ball('#f3dcae', [0, -0.08, 0.325], [0.035, 0.035, 0.02]),
      ],
      on: 'body',
      step: 0.012,
      made: 'leather',
    },
    legL: leg,
    legR: leg,
    scarf: {
      lumps: ring(f.scarf, [0, 0.36, 0.02], 0.27, 0.24, 0.1, { k: 0.015 }, 13),
      on: 'body',
      step: 0.028,
      made: 'wool',
    },
    end: {
      lumps: [
        ...chain(
          f.scarf,
          [
            [0.13, 0.32, 0.28],
            [0.16, 0.18, 0.36],
            [0.17, 0.02, 0.37],
          ],
          0.075,
          0.085,
          { k: 0.015 },
        ),
        ...[0.12, 0.17, 0.22].map((x) => stick(f.scarf, [x, -0.04, 0.38], [x, -0.12, 0.38], 0.022)),
      ],
      pivot: [0.13, 0.32, 0.26],
      on: 'body',
      step: 0.022,
      made: 'wool',
    },
    armL: arm,
    armR: arm,
    handL: hand,
    handR: { ...hand, on: 'armR' },
    head: {
      lumps: skull,
      paint: [
        ...(f.paint ?? []),
        ...(f.skin ? [ball('#f0a283', [0.33, 0.67, 0.36], [0.1, 0.07, 0.12], { k: 0.09, ...TWIN })] : []),
      ],
      pivot: [0, 0.42, 0],
      on: 'body',
      step: 0.028,
      made,
    },
    face: {
      lumps: [
        ...(f.nose === '' ? [] : [ball(f.nose ?? INK, on(0, 0.725), [0.066, 0.048, 0.045])]),
        ...(f.shut ? [] : chain('#5a2018', smile, 0.02)),
        ...(f.teeth
          ? [-0.028, 0.028].map((x) => ball('#fffdf6', [x, 0.515, on(0, 0.54)[2] + 0.03], [0.03, 0.045, 0.018]))
          : []),
        ...(f.face?.(on) ?? []),
      ],
      on: 'head',
      step: 0.012,
      made: 'leather',
    },
    ...(f.hat && { hat: { lumps: f.hat, on: 'head', step: 0.027, made: 'wool' } }),
    ...(f.hair && { hair: { lumps: f.hair, on: 'head', step: 0.03, made: 'fur' } }),
    ...(f.spines && { spines: { lumps: f.spines, on: 'head', step: 0.03, made: 'spines' } }),
    ...(f.tail && {
      tail: {
        lumps: f.tail,
        paint: f.tailPaint ?? [],
        pivot: [0, -0.3, -0.3] as Vec,
        on: 'body',
        step: 0.032,
        made: f.bareTail ? 'leather' : 'fur',
      },
    }),
  };
}

/** What a friend is doing, each from 0 to 1: looking to the side (-1 to 1), waving one hand, cheering with both, sad, and how far into a step. */
export interface Act {
  look?: number;
  wave?: number;
  cheer?: number;
  sad?: number;
  step?: number;
}
/** How everything stands at `t`, a share of one round of the movement: it ends as it began. */
export function poses(t: number, { look = 0, wave = 0, cheer = 0, sad = 0, step = 0 }: Act = {}): Poses {
  const swing = (times: number) => Math.sin(t * times * 2 * Math.PI),
    arm = (up: number, back = 0) => ({
      turn: [-0.35 * up - back, 0, up * (2.1 + 0.3 * swing(2)) + 0.04 * swing(1)] as Vec,
    }),
    walk = step * swing(1),
    /** A foot comes forward in the air, and goes back on the ground. */
    leg = (side: number) => ({
      turn: [side * 0.62 * walk, 0, 0] as Vec,
      move: [0, 0.09 * step * Math.max(0, -side * Math.cos(t * 2 * Math.PI)), 0] as Vec,
    });
  return {
    // lowest when the feet are far apart; the shoulders turn against the hips
    body: {
      move: [0, 0.012 * swing(1) * (1 - step) - 0.05 * Math.abs(walk), 0],
      turn: [0.07 * step, 0.16 * (1 - step) + 0.05 * look - 0.12 * walk, 0.05 * walk],
    },
    head: {
      turn: [sad * 0.35, look * 0.45 + sad * 0.25 * swing(2), 0.04 * look + cheer * 0.1 * swing(2)],
      scale: [0.84, 0.84, 0.84],
    },
    end: { turn: [0.08, 0, 0.1 * swing(1)] },
    tail: { turn: [0, 0, 0.12 * swing(1)] },
    armL: arm(Math.max(wave, cheer), 0.7 * walk),
    armR: { ...arm(cheer, -0.7 * walk), mirror: true },
    legL: leg(1),
    legR: { ...leg(-1), mirror: true },
  };
}
