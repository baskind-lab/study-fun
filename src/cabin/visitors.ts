/** Visitors on the home screen: now and then someone flies past, hangs from the roof or peeks in from the side. */
import { me, still } from '../core.ts';
import { one, rnd, shuffle } from '../util.ts';
import { filmOf } from './films.ts';
import { HEROES } from './heroes.ts';

/** Someone from the woods, not the one the child plays as. */
const anyone = () => one(HEROES.filter((h) => me()?.avatar !== `h:${h.id}`)).id;
/** Each visit: the way they come, the side they go to, and their film. */
const VISITS: [way: string, to: 'west' | 'east', film: () => string][] = [
  ['flies', 'west', () => 'visitors/dragon'],
  ['flies', 'west', () => 'visitors/broom'],
  ['flies', 'east', () => 'visitors/carpet'],
  ['flies', 'east', () => 'visitors/balloon'],
  ['roof', 'west', () => `friends/${anyone()}-cheer`],
  ['side', 'west', () => `friends/${anyone()}-cheer`],
  ['side', 'east', () => `friends/${anyone()}-cheer`],
];
let queue: typeof VISITS = [],
  guest: HTMLElement | undefined;
const free = () => !guest && !document.hidden && !still() && !!document.querySelector('.doors');

/** Everyone comes once before anyone comes again. */
async function visit() {
  setTimeout(visit, rnd(18, 28) * 1000);
  if (!free()) return;
  if (!queue.length) queue = shuffle(VISITS);
  const [way, to, film] = queue.pop()!,
    src = await filmOf(film());
  if (!src || !free()) return;
  guest = document.createElement('div');
  guest.id = 'visitor';
  guest.className = `${way} ${to}`;
  guest.setAttribute('aria-hidden', 'true');
  guest.innerHTML = `<img src="${src}" alt="">`;
  guest.addEventListener('animationend', leave);
  document.getElementById('app')!.append(guest); // below the bar on top
}
function leave() {
  guest?.remove();
  guest = undefined;
}
addEventListener('hashchange', leave);
setTimeout(visit, 4000);
