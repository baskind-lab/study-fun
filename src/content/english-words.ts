/** 🇬🇧 English words by theme: food and the body; clothes, home and school; actions; family; the city; nature. */
import type { QGen, TopicsBy } from '../types.ts';
import type { EngWord } from './word-banks.ts';
import { G_, hearWord, nameWord } from './games.ts';
import { engCard } from './learn-pages.ts';
import { tip } from './early-years.ts';

const THEMES: { id: string; t: string; ic: string; gr: [number, number]; words: EngWord[] }[] = [
  {
    id: 'food',
    t: 'אוכל והגוף',
    ic: '🍎',
    gr: [1, 3],
    words: [
      ['apple', 'תפוח', '🍎'],
      ['banana', 'בננה', '🍌'],
      ['grapes', 'ענבים', '🍇'],
      ['carrot', 'גזר', '🥕'],
      ['egg', 'ביצה', '🥚'],
      ['cheese', 'גבינה', '🧀'],
      ['bread', 'לחם', '🍞'],
      ['milk', 'חלב', '🥛'],
      ['water', 'מים', '💧'],
      ['pizza', 'פיצה', '🍕'],
      ['cake', 'עוגה', '🍰'],
      ['corn', 'תירס', '🌽'],
      ['tomato', 'עגבנייה', '🍅'],
      ['ice cream', 'גלידה', '🍦'],
      ['eye', 'עין', '👁️'],
      ['ear', 'אוזן', '👂'],
      ['nose', 'אף', '👃'],
      ['mouth', 'פה', '👄'],
      ['hand', 'יד', '✋'],
      ['foot', 'כף רגל', '🦶'],
      ['leg', 'רגל', '🦵'],
      ['arm', 'זרוע', '💪'],
      ['tooth', 'שן', '🦷'],
      ['tongue', 'לשון', '👅'],
    ],
  },
  {
    id: 'clothes',
    t: 'בגדים, בית וכיתה',
    ic: '👕',
    gr: [2, 4],
    words: [
      ['shirt', 'חולצה', '👕'],
      ['dress', 'שמלה', '👗'],
      ['hat', 'כובע', '🎩'],
      ['ring', 'טבעת', '💍'],
      ['shoes', 'נעליים', '👟'],
      ['socks', 'גרביים', '🧦'],
      ['coat', 'מעיל', '🧥'],
      ['pants', 'מכנסיים', '👖'],
      ['scarf', 'צעיף', '🧣'],
      ['glasses', 'משקפיים', '👓'],
      ['gloves', 'כפפות', '🧤'],
      ['boots', 'מגפיים', '👢'],
      ['bed', 'מיטה', '🛏️'],
      ['chair', 'כיסא', '🪑'],
      ['door', 'דלת', '🚪'],
      ['window', 'חלון', '🪟'],
      ['pencil', 'עיפרון', '✏️'],
      ['bag', 'תיק', '🎒'],
      ['clock', 'שעון', '⏰'],
      ['phone', 'טלפון', '📱'],
      ['key', 'מפתח', '🔑'],
      ['cup', 'כוס', '☕'],
      ['scissors', 'מספריים', '✂️'],
    ],
  },
  {
    id: 'verbs',
    t: 'מה עושים?',
    ic: '🏃',
    gr: [3, 5],
    words: [
      ['run', 'רץ', '🏃'],
      ['swim', 'שוחה', '🏊'],
      ['eat', 'אוכל', '🍽️'],
      ['drink', 'שותה', '🥤'],
      ['sleep', 'ישן', '😴'],
      ['read', 'קורא', '📖'],
      ['write', 'כותב', '✍️'],
      ['sing', 'שר', '🎤'],
      ['dance', 'רוקד', '💃'],
      ['cry', 'בוכה', '😢'],
      ['laugh', 'צוחק', '😂'],
      ['cook', 'מבשל', '🍳'],
      ['climb', 'מטפס', '🧗'],
      ['ride', 'רוכב', '🚴'],
      ['walk', 'הולך', '🚶'],
      ['think', 'חושב', '🤔'],
    ],
  },
  {
    id: 'family',
    t: 'משפחה ואנשים',
    ic: '👨‍👩‍👧',
    gr: [2, 5],
    words: [
      ['mother', 'אימא', '👩‍👧'],
      ['father', 'אבא', '👨‍👦'],
      ['boy', 'ילד', '👦'],
      ['girl', 'ילדה', '👧'],
      ['baby', 'תינוק', '👶'],
      ['grandmother', 'סבתא', '👵'],
      ['grandfather', 'סבא', '👴'],
      ['teacher', 'מורה', '👩‍🏫'],
      ['doctor', 'רופאה', '👩‍⚕️'],
      ['clown', 'ליצן', '🤡'],
      ['king', 'מלך', '🤴'],
      ['queen', 'מלכה', '👸'],
    ],
  },
  {
    id: 'city',
    t: 'בעיר ובדרכים',
    ic: '🏙️',
    gr: [4, 5],
    words: [
      ['house', 'בית', '🏠'],
      ['school', 'בית ספר', '🏫'],
      ['hospital', 'בית חולים', '🏥'],
      ['bank', 'בנק', '🏦'],
      ['park', 'פארק', '🏞️'],
      ['bridge', 'גשר', '🌉'],
      ['bus', 'אוטובוס', '🚌'],
      ['train', 'רכבת', '🚆'],
      ['taxi', 'מונית', '🚕'],
      ['plane', 'מטוס', '✈️'],
      ['boat', 'סירה', '⛵'],
      ['bicycle', 'אופניים', '🚲'],
    ],
  },
  {
    id: 'nature',
    t: 'ים, ספארי ומזג אוויר',
    ic: '🏖️',
    gr: [4, 5],
    words: [
      ['beach', 'חוף', '🏖️'],
      ['wave', 'גל', '🌊'],
      ['shell', 'צדף', '🐚'],
      ['crab', 'סרטן', '🦀'],
      ['shark', 'כריש', '🦈'],
      ['giraffe', 'ג׳ירפה', '🦒'],
      ['zebra', 'זברה', '🦓'],
      ['elephant', 'פיל', '🐘'],
      ['monkey', 'קוף', '🐒'],
      ['crocodile', 'תנין', '🐊'],
      ['mountain', 'הר', '⛰️'],
      ['rain', 'גשם', '🌧️'],
      ['snow', 'שלג', '❄️'],
      ['rainbow', 'קשת', '🌈'],
    ],
  },
];

/** Three ways to ask, from easy to hard: hear the word and tap its picture, name the picture, or say the Hebrew in English. */
const askWords =
  (words: EngWord[]): QGen =>
  (l) =>
    l === 1 ? hearWord(words) : nameWord(words, l > 2);

export const TOPICS: TopicsBy = {
  eng: THEMES.map((th) => {
    const g = `ew_${th.id}`;
    G_[g] = askWords(th.words);
    return {
      id: `w${th.id}`,
      t: th.t,
      ic: th.ic,
      d: th.words
        .slice(0, 3)
        .map((w) => w[0])
        .join(', '),
      gr: th.gr,
      g: [g],
      learn: tip(
        'לוחצים על כרטיס ושומעים את המילה באנגלית.',
        `<div class="cards">${th.words.map(engCard).join('')}</div>`,
      ),
    };
  }),
};
