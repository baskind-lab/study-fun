/** The clay of the 3D characters: a smooth closed surface, looking outwards, in the right colours. */
import { expect, it } from 'vitest';
import { type Piece, SIZE, mesh, onFace, solids } from '../../tools/clay.ts';

const ball: Piece = {
  lumps: [{ c: '#ff0000', a: [0, 0, 0], r: 0.5 }],
  paint: [{ c: '#0000ff', a: [0, 0.5, 0], r: 0.2 }],
  step: 0.06,
};

it('a ball is round, closed and painted', () => {
  const { corners, faces } = mesh(ball, solids(ball.lumps)),
    sides = new Map<string, number>();
  for (let i = 0; i < corners.length; i += SIZE) {
    const [x, y, z, nx, ny, nz, red, , blue] = corners.subarray(i, i + SIZE) as unknown as number[];
    expect(Math.hypot(x!, y!, z!)).toBeCloseTo(0.5, 2);
    expect(x! * nx! + y! * ny! + z! * nz!).toBeGreaterThan(0.49);
    expect(blue! > red!).toBe(Math.hypot(x!, y! - 0.5, z!) < 0.2);
  }
  for (let i = 0; i < faces.length; i++) {
    const side = [faces[i]!, faces[i % 3 === 2 ? i - 2 : i + 1]!].toSorted((a, b) => a - b).join();
    sides.set(side, (sides.get(side) ?? 0) + 1);
  }
  expect([...sides.values()].every((n) => n === 2)).toBe(true);
});
it('finds the front of a face', () => {
  expect(onFace(ball.lumps, 0.3, 0)[2]).toBeCloseTo(0.4, 2);
});
