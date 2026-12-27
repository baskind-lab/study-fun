/**
 * The router: location.hash → a screen. "Who plays?" opens first and alone, so a slow phone shows it soon;
 * the screens of a child who is in (screens.ts) follow it. Data modules never import a screen.
 */
import type { Component } from 'svelte';
import { me } from './core.ts';
import { show } from './ui/screen.ts';
import PlayersPage from './ui/Players.svelte';
import './cabin/effects.ts';
import './cabin/visitors.ts';
import { enterRoom } from './cabin/rooms.ts';
import { hush } from './device/voice.ts';
import { countVisit } from './visits.ts';

let ready: typeof import('./screens.ts') | undefined;
export const screens = async () => (ready ??= await import('./screens.ts'));

/** Pages for everyone, also before sign-in. */
const OPEN_TO_ALL: Record<string, () => Promise<{ default: Component }>> = {
  a11y: () => import('./ui/Accessibility.svelte'),
  privacy: () => import('./ui/Privacy.svelte'),
};

/** The screen asked for before sign-in: opened once the player is in. */
let PENDING = '';
export function go(h: string) {
  if (location.hash.slice(1) === h) render();
  else location.hash = h;
}
// No view transitions here: while one runs the page is a snapshot and taps (like "back") are lost.
/** The screen before this one. */
let FROM = '';
addEventListener('hashchange', (e) => {
  FROM = new URL(e.oldURL).hash.slice(1);
  render();
});
function players() {
  enterRoom();
  show(PlayersPage, {
    done: () => {
      const h = PENDING || 'outside';
      PENDING = '';
      go(h);
    },
  });
}
export function render() {
  hush();
  try {
    window.scrollTo(0, 0);
  } catch {}
  const h = location.hash.slice(1);
  countVisit(h);
  const page = OPEN_TO_ALL[h];
  if (page) {
    enterRoom();
    return void page().then(({ default: Page }) => location.hash.slice(1) === h && show(Page, {}));
  }
  if (me() && h !== 'players') return ready ? ready.open(h, FROM) : void screens().then(render);
  if (h !== 'players') PENDING ||= h;
  players();
}
