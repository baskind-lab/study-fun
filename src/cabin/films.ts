/** The friends and the visitors move: films of them, taken by tools/friends.py, in place of their still pictures. */
import { still } from '../core.ts';

export type Doing = 'rest' | 'cheer' | 'sad' | 'walk' | 'away';
const FILMS = import.meta.glob<string>('../images/{friends,visitors}/*.avif', { eager: true, import: 'default' });

/** The film called `name` (friends/bear-cheer), once it can be shown; none when motion is off or it did not come. */
export async function filmOf(name: string): Promise<string | undefined> {
  const src = FILMS[`../images/${name}.avif`];
  if (still() || !src) return;
  const film = new Image();
  film.src = src;
  return film.decode().then(
    () => src,
    () => undefined, // without it, the picture stays
  );
}
/** The friend in `picture` starts doing something, unless told to do something else before the film came. */
export async function play(picture: HTMLImageElement, friend: string, doing: Doing) {
  picture.dataset.doing = doing;
  const film = await filmOf(`friends/${friend}-${doing}`);
  if (!film || picture.dataset.doing !== doing) return;
  picture.decoding = 'sync'; // or the friend is gone for a blink between the two
  picture.src = film;
}
/** The friend whose picture (friendPic) is in `box` starts to move. */
export function bringToLife(box: Element, doing: Doing = 'rest') {
  const friend = box.querySelector<HTMLElement>('.hpic');
  if (friend) void play(friend.querySelector('img')!, friend.dataset.hero!, doing);
}
