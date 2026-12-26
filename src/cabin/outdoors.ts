/** The world outside the cabin, in every season: its pictures and where things are in them, both made by tools/outdoors.py. */
import type { Season } from '../types.ts';
import { outside, sky } from './weather.svelte.ts';
import PLACES from './outdoors.json';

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
  /** where the hero stands: at another of these after every part */
  stops: Spot[];
  /** where the hero goes when all is built, and what is in front of them there */
  end: Spot;
  front?: Rect;
  /** the turning sails: left, middle and width */
  sails?: Spot;
}
const PICS = import.meta.glob<string>('../images/outdoors/*.webp', { eager: true, import: 'default' });

export const pictureOf = (season: Season, scene: string) => PICS[`../images/outdoors/${season}-${scene}.webp`];
/** The cabin on an upright screen and on a wide one. */
export const WIDE = '(min-aspect-ratio: 1/1)';
export const cabinScene = (wide: boolean) => (wide ? 'cabin-wide' : 'cabin-tall');
/** Brings the first view, and its stars, while the child still signs in; and what is seen through the window, for when they go in. */
export const bringCabin = () => {
  const scene = cabinScene(matchMedia(WIDE).matches);
  for (const name of sky.light === 'night' ? [scene, `${scene}-night`, 'window', 'window-night'] : [scene, 'window'])
    new Image().src = pictureOf(outside().looks, name)!;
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
    ms: Math.min(2600, Math.max(700, (Math.hypot(right, inward) / ((tall + toTall) / 2)) * 1500)),
    toRight: right > 0,
    away: inward > Math.abs(right) / 2,
  };
}
