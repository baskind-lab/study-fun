/** The weather outside the cabin: it follows the calendar and the clock of the phone, and nobody is asked for it. */
import { lightAt, season } from '../util.ts';

/** The light of the hour; effects.ts keeps it. */
export const sky = $state({ light: lightAt() });

/** What is seen through the window: the season, and what falls. */
export function outside(now = new Date()) {
  const looks = season(now);
  return { looks, snow: looks === 'winter', rain: looks === 'autumn' && now.getDate() % 3 === 0 }; // some autumn days are wet
}
