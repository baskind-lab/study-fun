/** 🌲 The heroes a child can be: the friends of the cabin in the woods. Here are their pictures; films.ts makes them move. */
import { esc } from '../util.ts';

/** Each hero's name, and the colour behind it in the avatar. */
export const HEROES = [
  { id: 'bear', n: 'דובי דבש', bg: '#f3cf8a' },
  { id: 'fox', n: 'שועל ערמוני', bg: '#cfe0b0' },
  { id: 'owl', n: 'ינשופה לילי', bg: '#8fa6d6' },
  { id: 'deer', n: 'אייל אלון', bg: '#f6d5b5' },
  { id: 'raccoon', n: 'דביבון רימון', bg: '#bfdcd6' },
  { id: 'hedgehog', n: 'קיפי קוצי', bg: '#d9e7b6' },
  { id: 'squirrel', n: 'סנאית אגוזה', bg: '#fbd9a0' },
  { id: 'beaver', n: 'בונה בני', bg: '#b9dbe6' },
  { id: 'bunny', n: 'ארנבת שלגית', bg: '#c9def0' },
  { id: 'cat', n: 'חתול פחמי', bg: '#f7c98f' },
  { id: 'witch', n: 'מאגי', bg: '#d9c2e6' },
  { id: 'gnome', n: 'גמדון אורן', bg: '#f3dca8' },
];
/** Taken by tools/friends.py. */
const PICTURES = import.meta.glob<string>('../images/friends/*.webp', { eager: true, import: 'default' });

/** Players who chose a hero from before the woods get a friend much like it. */
const BEFORE: Record<string, string> = {
  dragon: 'gnome',
  robot: 'raccoon',
  unicorn: 'deer',
  alien: 'hedgehog',
  wizard: 'witch',
  dino: 'beaver',
  panda: 'bear',
  mermaid: 'squirrel',
  bat: 'owl',
};

export const heroOf = (id: string) => HEROES.find((h) => h.id === (BEFORE[id] ?? id)) ?? HEROES[0]!;
const pictureOf = (h: { id: string }) => PICTURES[`../images/friends/${h.id}.webp`]!;
/** A hero from head to foot. */
export const standingPic = (id: string) => PICTURES[`../images/friends/${id}-standing.webp`]!;
/** The pictures of everyone but this hero, who is playing. */
export const others = (id: string) => HEROES.filter((h) => h !== heroOf(id)).map(pictureOf);
/** Comes out of the lamp to explain (ui/Genie.svelte). */
export const GENIE = { id: 'genie', n: 'ג׳יני' };
/** A friend's picture; bringToLife (films.ts) makes it move. */
export const friendPic = (h: { id: string; n: string }) =>
  `<span class="hpic" data-hero="${h.id}"><img src="${pictureOf(h)}" alt="${h.n}" draggable="false"></span>`;
export const heroPic = (id: string) => friendPic(heroOf(id));
/** In a slice of a log: bark, a pale ring, and the hero in the middle. */
export const heroBadge = (id: string) => `<span class="hbadge" style="--bg:${heroOf(id).bg}">${heroPic(id)}</span>`;
/** Avatar: a hero ("h:<id>") or an emoji, s pixels wide. */
export const avHTML = (a: string | undefined, s = 30) =>
  a?.startsWith('h:')
    ? `<span class="hav" style="width:${s}px;height:${s}px">${heroBadge(a.slice(2))}</span>`
    : esc(a || '🙂');
/** Hash of the 4-digit code, so it is not stored as plain text. */
export const codeHash = (c: string) => {
  let h = 5381;
  for (const ch of 'hmf:' + c) h = ((h << 5) + h + ch.charCodeAt(0)) | 0;
  return h.toString(36);
};
