/** The world outside the cabin, in every season: its pictures and where things are in them, both made by tools/outdoors.py. */
import type { Season } from '../types.ts';
import { outside, sky } from './weather.svelte.ts';
import PLACES from './outdoors.json';
import { clamp } from '../util.ts';

/** Left, top, width and height, in percents of the picture. */
export type Rect = [left: number, top: number, width: number, height: number];
/** Where someone stands: from the left, the feet from the top, and how tall; in percents of the picture. */
export type Spot = [left: number, feet: number, tall: number];
/** Where the sun throws a shadow: how far to the right and down for every step from the feet up to the head. */
export type Shadow = [right: number, down: number];
export interface CabinView {
  shadow: Shadow;
  enter: Rect;
  leave: Rect;
  hero: Spot;
  door: Spot;
  away: Spot;
  /** the top of the chimney */
  smoke: [left: number, top: number];
}
export interface BuildView {
  /** the piece of the picture that each part changes */
  parts: Rect[];
  shadow: Shadow;
  /** where the hero goes once so many parts stand */
  stops: [parts: number, Spot][];
  /** once so many stand, there is something in front of the hero */
  fenced?: number;
  /** where the hero goes when all is built, and what is in front of them there, or already before */
  end: Spot;
  front?: Rect;
  /** the turning sails: left, middle and width */
  sails?: Spot;
}
const PICS = import.meta.glob<string>('../images/outdoors/*-*.{avif,webp}', { eager: true, import: 'default' });

const file = (season: Season, scene: string) => `../images/outdoors/${season}-${scene}`;
export const pictureOf = (season: Season, scene: string) => PICS[`${file(season, scene)}.avif`];
/** How near, how windy and how wet every place in it is (living-view.ts). */
export const depthOf = (season: Season, scene: string) => PICS[`${file(season, scene)}-depth.webp`];
/** The same out of focus, which is there at once. */
export const blurOf = (season: Season, scene: string) => `url(${viewOf<{ blur: string }>(season, scene).blur})`;

/** Pictures that have come already. */
const here = new Set<string>();
export const areHere = (pictures: string[]) => pictures.every((src) => here.has(src));
/** Brings pictures, ready to be shown; those that do not come are not waited for any more. */
export const bring = (pictures: string[]) =>
  Promise.allSettled(
    pictures
      .filter((src) => !here.has(src))
      .map((src) =>
        Object.assign(new Image(), { src })
          .decode()
          .then(() => here.add(src)),
      ),
  );
/** All that is seen of a thing being built once `n` parts stand, with the one to come. */
export const buildPictures = (season: Season, build: string, n: number) =>
  [
    '',
    ...viewOf(season, build)
      .parts.slice(0, n + 1)
      .map((_, i) => `-${i + 1}`),
  ].map((x) => pictureOf(season, build + x)!);

/** The cabin on an upright screen and on a wide one. */
export const WIDE = '(min-aspect-ratio: 1/1)';
export const cabinScene = (wide: boolean) => (wide ? 'cabin-wide' : 'cabin-tall');
/** Brings the first view, and its stars, while the child still signs in; and what is seen through the window, for when they go in. */
export const bringCabin = () => {
  const scene = cabinScene(matchMedia(WIDE).matches);
  for (const name of sky.light === 'night' ? [scene, `${scene}-night`, 'window', 'window-night'] : [scene, 'window'])
    void bring([pictureOf(outside().looks, name)!]);
};
export const viewOf = <V = BuildView>(season: Season, scene: string) =>
  (PLACES as unknown as Record<string, V>)[`${season}-${scene}`]!;
export const at = ([x, y, w, h]: Rect) => `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;

/** A walk from one place in the picture (`wide` for its height) to another: how long it takes, which way it goes, and whether into the picture. */
export function walkTo([x, y, tall]: Spot, [toX, toY, toTall]: Spot, wide = 0.75) {
  const right = (toX - x) * wide,
    // the ground is seen from low down: a step into the picture is a short way up on it
    inward = (y - toY) * 3;
  return {
    ms: clamp(700, (Math.hypot(right, inward) / ((tall + toTall) / 2)) * 1500, 2600),
    toRight: right > 0,
    away: inward > Math.abs(right) / 2,
  };
}
