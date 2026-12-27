/** The room behind each subject's door: its photograph, and the same room behind the screens, a little out of focus. Made by tools/rooms.py. */

/** Subjects shown as a card on another's board. Time has no card: the cuckoo clock on the home wall opens it. */
export const PART_OF: Record<string, string> = { fin: 'math', logic: 'math' };

const PICS = import.meta.glob<string>('../images/rooms/*.webp', { eager: true, import: 'default' });
const pic = (id: string) => PICS[`../images/rooms/${id}.webp`];
/** The room of a subject, or of the one it is part of; the time board is in the maths room. */
const roomOf = (id: string) => PART_OF[id] ?? (pic(id) ? id : 'math');
export const roomPic = (id: string) => pic(roomOf(id));
/** The same room out of focus: through the open door, and behind the screens. */
export const roomBehind = (id: string) => `url(${pic(`${roomOf(id)}-blurred`)})`;

/** What is seen behind the screen: a room, the landscape, or the wall of the cabin (effects.css). */
function surround(place: 'inroom' | 'outdoors' | undefined, picture = '') {
  const { style, classList } = document.documentElement;
  classList.toggle('inroom', place === 'inroom');
  classList.toggle('outdoors', place === 'outdoors');
  style.setProperty('--behind', picture);
}
/** Walks into a subject's room, or back to the cabin. */
export const enterRoom = (id?: string) => (id ? surround('inroom', roomBehind(id)) : surround(undefined));
/** Goes out of the cabin: what is in the landscape's picture is all around; until it comes, the blur of it. */
export const goOut = (picture: string, blur: string) => surround('outdoors', `url(${picture}), ${blur}`);
