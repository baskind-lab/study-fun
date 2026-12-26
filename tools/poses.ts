/** Where the pieces of a model (clay.ts) are: how each is turned and moved, as 4×4 matrices, column by column. */
import type { Piece, Vec } from './clay.ts';

/** Where a piece is now: turned around x, y and z, moved and stretched. */
export interface Pose {
  turn?: Vec;
  move?: Vec;
  scale?: Vec;
  /** the same piece on the other side of the body */
  mirror?: boolean;
}

export type Mat = number[];
const times = (a: Mat, b: Mat): Mat =>
  b.map((_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + (i % 4)]! * b[(i >> 2) * 4 + k]!, 0));
const moved = ([x, y, z]: Vec): Mat => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export function place(pose: Pose, p: Vec): Mat {
  const { turn: [x, y, z] = [0, 0, 0], move = [0, 0, 0], scale: s = [1, 1, 1], mirror } = pose;
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)],
    spin = [
      [1, 0, 0, 0, 0, a, b, 0, 0, -b, a, 0, 0, 0, 0, 1],
      [e, f, 0, 0, -f, e, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, 0, 0, 0, 1],
      moved(p.map((q) => -q) as Vec),
    ].reduce(times, [c, 0, -d, 0, 0, 1, 0, 0, d, 0, c, 0, 0, 0, 0, 1]);
  const m = times(moved(p.map((q, i) => q + move[i]!) as Vec), spin);
  return mirror ? m.map((v, i) => (i % 4 ? v : -v)) : m;
}

export type Pieces = Record<string, Piece>;
export type Poses = Record<string, Pose>;
/** The place of every piece, together with those it is on; `whole` moves all of them. */
export function places(pieces: Pieces, poses: Poses, whole: Pose = {}): Record<string, Mat> {
  const all = place(whole, [0, 0, 0]),
    where = (name: string): Mat => {
      const { pivot = [0, 0, 0], on } = pieces[name]!;
      return times(on ? where(on) : all, place(poses[name] ?? {}, pivot));
    };
  return Object.fromEntries(Object.keys(pieces).map((name) => [name, where(name)]));
}
