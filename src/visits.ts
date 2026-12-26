/** Counts how many come to each screen, with GoatCounter. It is told the name of the screen and the width of the display: no name, no answer, no mark; and none of its code runs here. */
import { S } from './core.ts';
import { COUNTER } from './visit-counter.ts';

let last: string | undefined;
/** The screen `name` (its address in the site) was opened; opened again at once, it is still the same visit. */
export function countVisit(name: string, counter = COUNTER) {
  if (!counter || S.uncounted || navigator.webdriver || location.hostname === 'localhost') return;
  if (name === last || !/^[a-z0-9-]*$/.test(name)) return;
  last = name;
  const said = new URLSearchParams({ p: `/${name}`, s: String(screen.width), rnd: String(Math.random()) });
  navigator.sendBeacon(`${counter}/count?${said}`);
}
