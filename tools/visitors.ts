/** 🎈 What the friends come on when they visit the home screen, modelled. Filmed by tools/friends.py. */
import type { Lump, Vec } from './clay.ts';
import { ring, stick } from './friends.ts';
import type { Pieces } from './poses.ts';

const WOOD = '#a06a3c',
  STRAW = '#e2b75a';
export const BROOM: Pieces = {
  broom: {
    lumps: [
      stick(WOOD, [0, -0.36, 1.15], [0, -0.42, -0.75], 0.04, 0.05),
      ...Array.from({ length: 22 }, (_, i): Lump => {
        const a = i * 2.4,
          r = 0.24 * Math.sqrt((i + 0.5) / 22);
        return stick(
          i % 3 ? STRAW : '#c9963c',
          [r * 0.25 * Math.cos(a), -0.42 + r * 0.25 * Math.sin(a), -0.7],
          [r * Math.cos(a), -0.44 + r * Math.sin(a), -1.4 - (i % 4) * 0.05],
          0.035,
          0.014,
          { k: 0.01 },
        );
      }),
      stick('#8a3424', [0, -0.42, -0.72], [0, -0.42, -0.8], 0.1, 0.11),
    ],
    step: 0.026,
    made: 'wood',
  },
};
export const CARPET: Pieces = {
  carpet: {
    lumps: Array.from({ length: 21 }, (_, i): Lump => {
      const z = (i / 20 - 0.5) * 2.1,
        y = -0.5 + 0.07 * Math.sin(i * 0.75),
        edge = i < 2 || i > 18;
      return stick(
        edge ? '#f0c65c' : ['#a8302f', '#a8302f', '#2c6e86', '#e8b54a'][i % 4]!,
        [-0.72, y, z],
        [0.72, y, z],
        0.062,
        0.062,
        { k: 0.04 },
      );
    }).concat(
      [-1.1, 1.1].flatMap((z) =>
        Array.from({ length: 11 }, (_, i): Lump =>
          stick('#f7e6bd', [-0.7 + i * 0.14, -0.5, z], [-0.7 + i * 0.14, -0.54, z * 1.13], 0.026, 0.018),
        ),
      ),
    ),
    step: 0.032,
    made: 'wool',
  },
};
const GORES = ['#d6453d', '#fff1d2', '#2f86b8', '#fff1d2'];
export const BALLOON: Pieces = {
  cloth: {
    lumps: Array.from({ length: 12 }, (_, i): Lump[] => {
      const a = (i / 12) * 2 * Math.PI,
        at = (r: number, y: number): Vec => [r * Math.cos(a), y, r * Math.sin(a)],
        c = GORES[i % 4]!;
      return [
        { c, a: at(0.62, 2.75), s: [0.52, 1.02, 0.52], k: 0.03 },
        stick(c, at(0.72, 2.35), at(0.24, 1.55), 0.32, 0.09, { k: 0.03 }),
      ];
    }).flat(),
    step: 0.04,
    made: 'linen',
  },
  basket: {
    lumps: [
      ...[-0.72, -0.6, -0.48, -0.36, -0.24].flatMap((y, i) =>
        ring(i % 2 ? '#9c6530' : '#c08848', [0, y, 0], 0.5 + i * 0.02, 0.5 + i * 0.02, 0.072, { k: 0.01 }, 14),
      ),
      ...ring('#7d4a22', [0, -0.13, 0], 0.6, 0.6, 0.07, { k: 0.01 }, 14),
      ...ring('#7d4a22', [0, 1.5, 0], 0.3, 0.3, 0.05, { k: 0.01 }, 14),
      ...[0.8, 2.35, 3.93, 5.5].map((a) =>
        stick(
          '#e9cf9c',
          [0.6 * Math.cos(a), -0.13, 0.6 * Math.sin(a)],
          [0.3 * Math.cos(a), 1.5, 0.3 * Math.sin(a)],
          0.022,
        ),
      ),
    ],
    step: 0.034,
    made: 'wood',
  },
};
