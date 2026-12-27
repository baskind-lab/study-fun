/** 📜 The Torah stories by grade, from the Creation to the Exodus. */
import { DAYS, type Quiz } from './word-banks.ts';
import { G_ } from './games.ts';
import { byLevel } from './knowledge.ts';
import { note } from './learn-pages.ts';
import { speak } from '../device/voice.ts';
import type { QGen, Topic, TopicsBy } from '../types.ts';
import { pick, wordOpts, shuffle } from '../util.ts';

/** A picture of a story, and what happens in it. */
type Scene = [emoji: string, text: string];
/** A story told in parts, with its questions. */
export interface Story {
  parts: [emoji: string, text: string, scene: string][];
  q: Quiz[];
  /** questions that take thinking, for the higher levels */
  deep: Quiz[];
}
/** The stories by topic id: they arrive with the content (torah-cards.ts). */
export const STORIES: Record<string, Story> = {};

const play =
  (id: string, ic: string): QGen =>
  (_, level) => {
    const { q, deep } = STORIES[id]!,
      [ask, ans, wrong] = byLevel(q, deep, level);
    return { q: ask, html: `<div class="big">${ic}</div>`, opts: wordOpts(ans, wrong), ans };
  };
/** The pictures of a story, mixed up, to put in the order they happened: 3 for the youngest, up to 5. */
const scenesOf =
  (all: () => Scene[]): QGen =>
  (tier) => {
    const scenes = all(),
      inOrder = pick([...scenes.keys()], Math.min(tier + 2, scenes.length))
        .toSorted((a, b) => a - b)
        .map((i) => scenes[i]!),
      told = inOrder.map(([, text]) => text);
    return {
      q: 'מָה קָרָה קֹדֶם, וּמָה אַחַר כָּךְ?',
      type: 'order',
      scenes: Object.fromEntries(inOrder.map(([e, text]) => [text, e])),
      tiles: shuffle(told),
      alts: [told.join(' ')],
      target: told.map((text) => `${text}.`).join(' '),
      how: told.map((text, i) => `${i ? 'אַחַר כָּךְ' : 'קֹדֶם'}: ${text}`),
      ans: told.join(' '),
    };
  };
const learn = (id: string) => (el: HTMLElement) => {
  const { parts } = STORIES[id]!;
  el.innerHTML =
    parts.map(([e, text]) => note(e, text)).join('') +
    `<div><button class="btn2 alt" data-all>🔊 הַקְרִיאוּ לִי אֶת כָּל הַסִּפּוּר</button></div>`;
  el.querySelector<HTMLElement>('[data-all]')!.onclick = () => speak(parts.map((p) => p[1]).join(' '));
};

const TOPIC: Pick<Topic, 'id' | 'gr' | 't' | 'ic' | 'd'>[] = [
  { id: 'eden', gr: [2, 5], t: 'גן עדן', ic: '🌳', d: 'אדם וחוה' },
  { id: 'noah', gr: [0, 5], t: 'נח והתיבה', ic: '🚢', d: 'המבול והקשת' },
  { id: 'babel', gr: [2, 5], t: 'מגדל בבל', ic: '🏗️', d: 'שפה אחת' },
  { id: 'abraham', gr: [3, 5], t: 'אברהם ושרה', ic: '⛺', d: 'לך לך והכנסת אורחים' },
  { id: 'rivka', gr: [3, 5], t: 'יצחק ורבקה', ic: '🐪', d: 'העבד ליד הבאר' },
  { id: 'jacob', gr: [3, 5], t: 'יעקב ועשו', ic: '🍲', d: 'הבכורה, הברכה והסולם' },
  { id: 'joseph', gr: [3, 5], t: 'יוסף ואחיו', ic: '🧥', d: 'הכותונת, החלומות והבור' },
  { id: 'egypt', gr: [3, 5], t: 'יוסף במצרים', ic: '🌾', d: 'החלומות של פרעה והאחים' },
  { id: 'moses', gr: [4, 5], t: 'משה', ic: '🧺', d: 'התיבה ביאור והסנה הבוער' },
  { id: 'exodus', gr: [4, 5], t: 'יציאת מצרים', ic: '🌊', d: 'עשר המכות וקריעת ים סוף' },
];
G_.creation_scenes = scenesOf(() => DAYS.map(({ e, s }) => [e, s]));
export const TOPICS: TopicsBy = {
  tanakh: TOPIC.map((k) => {
    G_[k.id] = play(k.id, k.ic);
    G_[`${k.id}_scenes`] = scenesOf(() => STORIES[k.id]!.parts.map(([e, , scene]) => [e, scene]));
    return { ...k, learn: learn(k.id), g: [k.id, `${k.id}_scenes`] };
  }),
};
