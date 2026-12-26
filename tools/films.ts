/**
 * What tools/friends.py films: every friend and visitor as meshes, and where each piece is in every picture.
 * node tools/films.ts <folder> writes one <name>.json for each.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Vec, mesh, solids } from './clay.ts';
import { DRAGON, DRAGON_EYE, dragonPoses } from './dragon.ts';
import { type Act, eyeOf, pieces, poses } from './friends.ts';
import { type Pieces, type Pose, type Poses, places } from './poses.ts';
import { BALLOON, BROOM, CARPET } from './visitors.ts';

/** One picture: what moves, how all of it is placed, and whether the eyes are shut. */
interface Shot {
  poses: Poses;
  whole?: Pose;
  shut?: boolean;
}
/** Pictures shown one after another, each for so many milliseconds. */
interface Film {
  shots: Shot[];
  ms: number[];
}
/** Things filmed together: their pieces, the right eye, the middle of the view and how much of it is seen, and the films by name. */
interface Scene {
  pieces: Pieces;
  eye: { at: Vec; c: string };
  view: { mid: number; high: number };
  films: Record<string, Film>;
}

const round = (n: number, shot: (t: number) => Shot, ms: number): Film => ({
  shots: Array.from({ length: n }, (_, i) => shot(i / n)),
  ms: Array.from({ length: n }, () => ms),
});
/** A friend at rest looks to one side, blinks, and looks back. */
const REST_SHOTS = 7;
function rest(): Film {
  const shots = Array.from({ length: REST_SHOTS }, (_, i): Shot => {
      const t = i / (REST_SHOTS - 1);
      return { poses: poses(t / 2, { look: -Math.cos(t * Math.PI) }) };
    }),
    blink: Shot = { ...shots.at(-1)!, shut: true },
    there = [...shots, blink, shots.at(-1)!],
    back = shots.slice(1, -1).reverse();
  return { shots: [...there, ...back], ms: [900, ...back.map(() => 90), 900, 130, 700, ...back.map(() => 90)] };
}
const act = (n: number, ms: number, does: Act): Film => round(n, (t) => ({ poses: poses(t, does) }), ms);

/** What a friend does from the chest up, and standing. */
function filmsOf(id: string): Scene['films'] {
  const resting = rest(),
    cheering = act(8, 80, { cheer: 1 });
  if (id === 'genie') return { rest: resting };
  return {
    rest: resting,
    cheer: cheering,
    sad: act(8, 90, { sad: 1 }),
    'standing-rest': resting,
    'standing-cheer': cheering,
    'standing-walk': act(8, 90, { step: 1 }),
  };
}
const FRIEND_VIEW = { mid: 0.46, high: 2.72 };
const friend = (id: string): Scene => ({
  pieces: pieces(id),
  eye: eyeOf(id),
  view: FRIEND_VIEW,
  films: filmsOf(id),
});
/** A friend waving from something that flies. */
const flight = (id: string, on: Pieces, view: Scene['view'], legs: Pose, whole: Pose): Scene => ({
  pieces: { ...pieces(id), ...on },
  eye: eyeOf(id),
  view,
  films: {
    fly: round(
      12,
      (t) => ({
        poses: { ...poses(t, { wave: 1 }), legs },
        whole: { ...whole, turn: [whole.turn![0], whole.turn![1], 0.05 * Math.sin(t * 2 * Math.PI)] },
      }),
      90,
    ),
  },
});
const HEROES = 'bear fox owl deer raccoon hedgehog squirrel beaver bunny cat witch gnome genie'.split(' ');
const SCENES: Record<string, () => Scene> = {
  ...Object.fromEntries(HEROES.map((id) => [id, () => friend(id)])),
  dragon: () => ({
    pieces: DRAGON,
    eye: DRAGON_EYE,
    view: { mid: 0.45, high: 3.75 },
    films: { fly: round(12, (t) => ({ poses: dragonPoses(t) }), 70) },
  }),
  broom: () => flight('witch', BROOM, { mid: 0.35, high: 3 }, { turn: [-0.5, 0, 0] }, { turn: [0.05, -0.5, 0] }),
  carpet: () =>
    flight(
      'fox',
      CARPET,
      { mid: 0.4, high: 2.9 },
      { turn: [-1.35, 0, 0], move: [0, 0.02, 0] },
      { turn: [0.16, 0.35, 0] },
    ),
  balloon: () => flight('raccoon', BALLOON, { mid: 1.5, high: 5.2 }, {}, { turn: [0.04, 0.3, 0] }),
};

const folder = process.argv[2]!;
for (const [name, scene] of Object.entries(SCENES)) {
  const { pieces: all, eye, view, films } = scene(),
    shots = [...new Set(Object.values(films).flatMap((f) => f.shots))];
  writeFileSync(
    join(folder, `${name}.json`),
    JSON.stringify({
      eye,
      view,
      pieces: Object.entries(all).map(([piece, p]) => {
        const { corners, faces } = mesh({ ...p, step: p.step * 0.6 }, solids(p.lumps));
        return { name: piece, made: p.made ?? 'leather', corners: Array.from(corners, (v) => +v.toFixed(4)), faces };
      }),
      shots: shots.map((s) => ({ places: places(all, s.poses, s.whole), shut: !!s.shut })),
      films: Object.fromEntries(
        Object.entries(films).map(([film, f]) => [film, { shots: f.shots.map((s) => shots.indexOf(s)), ms: f.ms }]),
      ),
    }),
  );
}
