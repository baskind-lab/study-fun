/** The 2nd grade's Hebrew: singular and plural, boy and girl forms, opposites, rhymes, new words, the dictionary and punctuation. */
import { one, others, shuffle } from '../util.ts';
import { KSKILL, bankOf, kTopic, learn } from './knowledge.ts';
import type { KMeta } from './knowledge.ts';
import type { QGen, TopicsBy } from '../types.ts';
import { plainEnds, stripN } from './nikud.ts';
import { WORDS } from './word-banks.ts';

/* ---------------- Hebrew: words and grammar ---------------- */
const GRAM: [id: string, skill: string][] = [
  ['plural', 'יחיד ורבים'],
  ['gender', 'זכר ונקבה'],
  ['opp', 'הפכים'],
  ['syn', 'מילים נרדפות'],
  ['rhyme', 'חרוזים'],
];
const PUNCT_CARD: [string, string, string] = [
  '✍️',
  'סִימָנֵי פִּסּוּק',
  'נְקֻדָּה בְּסוֹף מִשְׁפָּט רָגִיל, סִימַן שְׁאֵלָה כְּשֶׁשּׁוֹאֲלִים, סִימַן קְרִיאָה כְּשֶׁמִּתְרַגְּשִׁים, וּפְסִיק – הַפְסָקָה קְטַנָּה.',
];
const gramLearn = learn({
  intro: '📝 מִלִּים מִשְׁתַּנּוֹת: אֶחָד אוֹ הַרְבֵּה, בֵּן אוֹ בַּת – וּלְכָל מִלָּה יֵשׁ חֲבֵרָה הֲפוּכָה וַחֲבֵרָה מִתְחָרֶזֶת.',
  cards: [
    ['👦', 'יָחִיד וְרַבִּים', 'יֶלֶד אֶחָד – הַרְבֵּה יְלָדִים. יַלְדָּה אַחַת – הַרְבֵּה יְלָדוֹת. בְּרַבִּים מוֹסִיפִים "ִים" אוֹ "וֹת".'],
    ['👧', 'זָכָר וּנְקֵבָה', 'תַּלְמִיד – תַּלְמִידָה, חָבֵר – חֲבֵרָה. לִנְקֵבָה מוֹסִיפִים לְרֹב "ָה" אוֹ "ֶת".'],
    ['↔️', 'הֲפָכִים', 'מִלִּים שֶׁאוֹמְרוֹת אֶת הַדָּבָר הֶהָפוּךְ: גָּדוֹל – קָטָן, חַם – קַר, יוֹם – לַיְלָה.'],
    ['🟰', 'מִלִּים נִרְדָּפוֹת', 'מִלִּים שׁוֹנוֹת שֶׁאוֹמְרוֹת כִּמְעַט אוֹתוֹ דָּבָר: שָׂמֵחַ – עַלִּיז, יָפֶה – נָאֶה.'],
    ['🎵', 'חֲרוּזִים', 'מִלִּים שֶׁנִּשְׁמָעוֹת אוֹתוֹ דָּבָר בַּסּוֹף: בַּיִת – זַיִת, חַלּוֹן – בָּלוֹן.'],
    PUNCT_CARD,
  ],
});

/* ---------------- Hebrew: how new words are made, and the dictionary ---------------- */
const NEWWORDS: KMeta = {
  gr: [3, 5],
  id: 'make',
  t: 'יוצרים מילים חדשות',
  ic: '🧪',
  d: 'מִלִּים מֻרְכָּבוֹת, הַקְטָנָה וּמִשְׁפְּחוֹת מִלִּים',
  skill: 'יצירת מילים',
};
/** Dictionary order: letters without nikud, final letters counted as plain ones. */
const dkey = (w: string) => plainEnds(stripN(w));
const dicto: QGen = (_, l) => {
  const words = shuffle(WORDS.filter((w) => !/\s/.test(w[1])));
  if (l <= 3) {
    const w = words[0]!,
      first = dkey(w[1])[0]!;
    return {
      q: `בְּאֵיזוֹ אוֹת נְחַפֵּשׂ בַּמִּלּוֹן אֶת הַמִּלָּה "${w[1]}"?`,
      html: `<div class="big">${w[0]}</div>`,
      say: w[1],
      opts: shuffle([first, ...others([...'אבגדהוזחטיכלמנסעפצקרשת'], first)]).map((v) => ({ v, l: v })),
      ans: first,
    };
  }
  // four words with different first letters (or, harder, the same first letter)
  const pool: (typeof WORDS)[number][] = [];
  const same = Math.random() < (l - 4) / 8 ? dkey(words[0]![1])[0] : null;
  for (const w of words) {
    const k = dkey(w[1]);
    if (same ? k[0] === same && !pool.some((p) => dkey(p[1])[1] === k[1]) : !pool.some((p) => dkey(p[1])[0] === k[0]))
      pool.push(w);
    if (pool.length === 4) break;
  }
  if (pool.length < 4) return dicto(2, 4);
  const firstW = pool.toSorted((a, b) => (dkey(a[1]) < dkey(b[1]) ? -1 : 1))[0]!;
  return {
    q: 'אֵיזוֹ מִלָּה תּוֹפִיעַ רִאשׁוֹנָה בַּמִּלּוֹן?',
    html: '<div class="tip">🔤 בּוֹדְקִים אֶת הָאוֹת הָרִאשׁוֹנָה לְפִי הָאָלֶף־בֵּית. אִם הִיא זֵהָה – בּוֹדְקִים אֶת הַשְּׁנִיָּה.</div>',
    opts: pool.map((w) => ({ v: w[1], l: w[1], w: 1 })),
    ans: firstW[1],
    how: [
      'מְסַדְּרִים לְפִי הָאָלֶף־בֵּית. אִם הָאוֹת הָרִאשׁוֹנָה זֵהָה – לְפִי הַשְּׁנִיָּה.',
      pool
        .toSorted((a, b) => (dkey(a[1]) < dkey(b[1]) ? -1 : 1))
        .map((w) => w[1])
        .join(' ← '),
    ],
  };
};

/* ---------------- Hebrew: punctuation ---------------- */
const PUNCT: [text: string, mark: string][] = [
  ['אֵיפֹה הַכַּדּוּר שֶׁלִּי', '?'],
  ['מָתַי נֵצֵא לַטִּיּוּל', '?'],
  ['כַּמָּה עוֹלָה הַגְּלִידָה', '?'],
  ['מִי אָכַל אֶת הָעוּגָה', '?'],
  ['הַאִם יֵרֵד גֶּשֶׁם מָחָר', '?'],
  ['אֵיזֶה יֹפִי', '!'],
  ['זְהִירוּת, אֵשׁ', '!'],
  ['הִצִּילוּ', '!'],
  ['יֵשׁ, נִצַּחְנוּ', '!'],
  ['אֵיזוֹ הַפְתָּעָה', '!'],
  ['הֶחָתוּל יָשֵׁן עַל הַסַּפָּה', '.'],
  ['הַיּוֹם יוֹם רִאשׁוֹן', '.'],
  ['דָּנָה אוֹהֶבֶת לְצַיֵּר', '.'],
  ['בַּחֹרֶף יוֹרֵד גֶּשֶׁם', '.'],
];
const punct: QGen = () => {
  const [text, mark] = one(PUNCT);
  return {
    q: 'אֵיזֶה סִימָן חָסֵר בְּסוֹף הַמִּשְׁפָּט?',
    html: `<div class="passage">${text}<span class="blank">__</span></div>`,
    say: text,
    opts: shuffle(['?', '!', '.', ',']).map((v) => ({ v, l: v })),
    ans: mark,
    how: [
      'קוֹרְאִים בְּקוֹל: שׁוֹאֲלִים מַשֶּׁהוּ? מִתְרַגְּשִׁים? אוֹ פָּשׁוּט מְסַפְּרִים?',
      { '?': 'זוֹ שְׁאֵלָה – סִימַן שְׁאֵלָה', '!': 'זוֹ הִתְרַגְּשׁוּת – סִימַן קְרִיאָה', '.': 'זֶה מִשְׁפָּט רָגִיל – נְקֻדָּה' }[mark]!,
    ],
  };
};

/** Its topics; their generators go into `G_`. */
export function grade2Language(G_: Record<string, QGen>): TopicsBy {
  Object.assign(G_, { punct, dicto });
  for (const [id] of GRAM) G_[id] = bankOf(id);
  Object.assign(KSKILL, { punct: 'סימני פיסוק', dicto: 'סדר מילוני', ...Object.fromEntries(GRAM) });
  return {
    heb: [
      {
        id: 'gram',
        gr: [3, 5],
        t: 'מילים ודקדוק',
        ic: '📝',
        d: 'רבים, נקבה, הפכים, נרדפות ופיסוק',
        learn: gramLearn,
        g: [...GRAM.map(([id]) => id), 'punct'],
      },
      { ...kTopic('heb', NEWWORDS, G_), g: ['heb_make', 'dicto'] },
    ],
  };
}
