// @vitest-environment happy-dom
/** The picture above a question sets the scene; it may not be the answer ("who was once a tadpole?" under a frog). */
import { expect, it } from 'vitest';

await import('./quiet-app.ts');
const { BANK, loadContent } = await import('../../src/content/knowledge.ts');
await loadContent();
const { VOCAB, WORDS } = await import('../../src/content/word-banks.ts');

/** Letters alone; a word with nikud is written shorter, without the vowels' letters. */
const plain = (t: string) => t.replace(/[\u0591-\u05C7]/g, '');
const bare = (t: string) => plain(t).replace(/[וי]/g, '');
/** What each picture is called: the site's own word lists, and the names they do not have. */
const NAMES = new Map<string, string[]>();
const call = (pic: string, name: string) => NAMES.set(pic, [...(NAMES.get(pic) ?? []), bare(name)]);
for (const [pic, name] of WORDS) call(pic, name);
for (const [, name, pic] of VOCAB) call(pic, name);
for (const [pic, name] of Object.entries({
  '🍐': 'אגס',
  '🥕': 'גזר',
  '🥔': 'תפוח אדמה',
  '🥛': 'חלב',
  '🦇': 'עטלף',
  '🐢': 'צב',
  '🌵': 'קקטוס',
  '🌴': 'דקל',
  '🧠': 'מוח',
  '🫀': 'לב',
  '🫁': 'ריאות',
  '🧲': 'מגנט',
  '🧽': 'ספוג',
  '🌡️': 'מדחום',
  '🧭': 'מצפן',
  '🔭': 'טלסקופ',
  '🩺': 'סטטוסקופ',
  '🎸': 'גיטרה',
  '🚲': 'אופניים',
  '🌻': 'חמנייה',
  '🏺': 'כד חרס',
  '📏': 'סרגל',
  '⚖️': 'מאזניים',
  '🪶': 'נוצה',
  '🧾': 'קבלה',
  '🦎': 'זיקית',
  '🍄': 'פטריות',
  '🦊': 'שועל',
  '🦁': 'אריה',
  '🐄': 'פרה',
  '🎈': 'בלון',
  '🧊': 'קרח',
  '🫒': 'זית',
  '⚡': 'ברק',
  '💡': 'נורה',
}))
  call(pic, name);
/** The same word, also after a letter of use (ה, ב, ל, מ, ש). */
const says = (text: string, name: string) =>
  bare(text)
    .split(/[^א-ת׳״]+/)
    .some((w) => w === name || (w.length === name.length + 1 && 'הבלמש'.includes(w[0]!) && w.endsWith(name)));

/** Here the word is known, and its other form is asked: its picture helps. */
const OTHER_FORM = ['plural', 'gender'];

it('no picture gives the answer away', () => {
  const told = Object.entries(BANK).flatMap(([topic, { asks, deep = [] }]) =>
    [...asks, ...deep].flatMap(([q, pic, answer]) => {
      const asked = `${pic} ${plain(q)}`,
        gives = NAMES.get(pic)?.some((name) => name.length > 1 && says(answer, name) && !says(q, name));
      return gives && !OTHER_FORM.includes(topic) ? [`${topic}: ${asked} = ${plain(answer)}`] : [];
    }),
  );
  expect(told).toEqual([]);
});
it('the names above are of pictures: a frog is known', () => {
  expect(NAMES.get('🐸')).toContain(bare('צפרדע'));
  expect(says('הַצְּפַרְדֵּעַ', bare('צפרדע'))).toBe(true);
  expect(says('כַּדּוּר', bare('דוב'))).toBe(false);
});
