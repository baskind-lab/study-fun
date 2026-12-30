/** 🗝️ Stories in which the child is the hero: on every page they help with a question, and then choose what happens next. */
import type { Player, Question } from '../types.ts';
import { SUB } from './subjects.ts';
import { ask } from './games.ts';
import { topicsFor } from '../grades.ts';
import { gx, save } from '../core.ts';
import { lvGet, lvPick } from '../levels.ts';
import { one } from '../util.ts';

type Place = 'winter' | 'summer' | 'autumn' | 'spring' | 'night' | 'cave' | 'sea';
interface Page {
  place: Place;
  /** who and what is there, besides the hero */
  pics: string[];
  /** {to a boy|to a girl} */
  text: string;
  /** the subject of the question on the page; a page without one is an ending */
  ask?: string;
  next?: [pic: string, what: string, page: string][];
}
export interface Adventure {
  id: string;
  t: string;
  ic: string;
  pages: Record<string, Page> & { start: Page };
}
export const ADVENTURES: Adventure[] = [
  {
    id: 'dragon',
    t: 'הַדְּרָקוֹן שֶׁלֹּא נִרְדָּם',
    ic: '🐉',
    pages: {
      start: {
        place: 'autumn',
        pics: ['🐉', '🌲'],
        text: 'רַעַשׁ מוּזָר נִשְׁמָע מֵהַיַּעַר. {אַתָּה הוֹלֵךְ|אַתְּ הוֹלֶכֶת} לִרְאוֹת. דְּרָקוֹן קָטָן וְעָיֵף אוֹמֵר: אֲנִי לֹא מַצְלִיחַ לְהֵרָדֵם!',
        ask: 'math',
        next: [
          ['🎵', 'שָׁרִים לוֹ שִׁיר', 'song'],
          ['🔦', 'בּוֹדְקִים אֶת הַמְּעָרָה', 'cave'],
        ],
      },
      song: {
        place: 'night',
        pics: ['🐉', '🎵'],
        text: '{אַתָּה שָׁר|אַתְּ שָׁרָה} שִׁיר שֶׁקֶט. הַדְּרָקוֹן עוֹצֵם עַיִן אַחַת, אֲבָל אָז הַבֶּטֶן שֶׁלּוֹ מְקַרְקֶרֶת.',
        ask: 'heb',
        next: [
          ['🍎', 'מְחַפְּשִׂים לוֹ אֹכֶל', 'food'],
          ['🔦', 'בּוֹדְקִים אֶת הַמְּעָרָה', 'cave'],
        ],
      },
      cave: {
        place: 'cave',
        pics: ['🔦', '🪨'],
        text: 'בַּמְּעָרָה חָשׁוּךְ. {אַתָּה מַדְלִיק|אַתְּ מַדְלִיקָה} פָּנָס. בְּאֶמְצַע הַמִּטָּה שֶׁל הַדְּרָקוֹן יֵשׁ אֶבֶן גְּדוֹלָה!',
        ask: 'math',
        next: [
          ['💪', 'מְזִיזִים אֶת הָאֶבֶן', 'bed'],
          ['🔎', 'מְחַפְּשִׂים מִתַּחַת לָאֶבֶן', 'under'],
        ],
      },
      food: {
        place: 'autumn',
        pics: ['🌳', '🍎', '🐒'],
        text: '{אַתָּה מוֹצֵא|אַתְּ מוֹצֵאת} עֵץ מָלֵא תַּפּוּחִים. קוֹף קָטָן יוֹשֵׁב לְמַעְלָה, וְרוֹצֶה לַעֲזֹר.',
        ask: 'math',
        next: [
          ['🐒', 'קוֹטְפִים יַחַד עִם הַקּוֹף', 'feast'],
          ['🍎', 'לוֹקְחִים תַּפּוּחַ אֶחָד וְחוֹזְרִים', 'share'],
        ],
      },
      bed: {
        place: 'cave',
        pics: ['🐉', '💤'],
        text: 'עַכְשָׁו הַמִּטָּה נוֹחָה. הַדְּרָקוֹן נִרְדָּם וְנוֹחֵר עָשָׁן. {אַתָּה יוֹצֵא|אַתְּ יוֹצֵאת} עַל קְצוֹת הָאֶצְבָּעוֹת.',
      },
      under: {
        place: 'cave',
        pics: ['🐉', '🪙', '💎'],
        text: 'מִתַּחַת לָאֶבֶן מִסְתַּתֵּר אוֹצָר! הַדְּרָקוֹן שָׂמֵחַ, וּמַטִּיס {אוֹתְךָ|אוֹתָךְ} עַל הַגַּב שֶׁלּוֹ עַד הַבַּיִת.',
      },
      feast: {
        place: 'autumn',
        pics: ['🐉', '🐒', '🎂'],
        text: 'כָּל חַיּוֹת הַיַּעַר בָּאוֹת לַמְּסִבָּה. הַדְּרָקוֹן אוֹכֵל, צוֹחֵק, וְנִרְדָּם עַל הָעוּגָה.',
      },
      share: {
        place: 'night',
        pics: ['🐉', '🍎'],
        text: 'הַדְּרָקוֹן חוֹצֶה אֶת הַתַּפּוּחַ, וְנוֹתֵן {לְךָ|לָךְ} חֲצִי. אַחֲרֵי אֲרוּחָה עִם חָבֵר טוֹב הוּא נִרְדָּם מִיָּד.',
      },
    },
  },
  {
    id: 'penguin',
    t: 'הַפִּינְגְּוִין שֶׁהָלַךְ לְאִבּוּד',
    ic: '🐧',
    pages: {
      start: {
        place: 'winter',
        pics: ['🐧', '❄️'],
        text: 'יוֹרֵד שֶׁלֶג. לְיַד הַבִּקְתָּה עוֹמֵד פִּינְגְּוִין קָטָן וּבוֹכֶה. הוּא הָלַךְ לְאִבּוּד!',
        ask: 'math',
        next: [
          ['👣', 'הוֹלְכִים אַחֲרֵי הָעֲקֵבוֹת', 'lake'],
          ['🗺️', 'פּוֹתְחִים מַפָּה', 'map'],
        ],
      },
      lake: {
        place: 'winter',
        pics: ['🐧', '🌉'],
        text: 'הָעֲקֵבוֹת מַגִּיעִים אֶל אֲגַם קָפוּא. מֵעֵבֶר לָאֲגַם {אַתָּה רוֹאֶה|אַתְּ רוֹאָה} עָשָׁן.',
        ask: 'sci',
        next: [
          ['🌉', 'עוֹבְרִים עַל הַגֶּשֶׁר', 'bridge'],
          ['🛷', 'מַקִּיפִים אֶת הָאֲגַם בְּמִזְחֶלֶת', 'sled'],
        ],
      },
      map: {
        place: 'winter',
        pics: ['🐧', '🗺️'],
        text: 'בַּמַּפָּה יֵשׁ הַר גָּבוֹהַּ, וְיֵשׁ חוֹף יָם. אֵיפֹה גָּרָה הַמִּשְׁפָּחָה שֶׁל הַפִּינְגְּוִין?',
        ask: 'heb',
        next: [
          ['🏔️', 'עוֹלִים לָהָר', 'hill'],
          ['🌊', 'הוֹלְכִים לַיָּם', 'shore'],
        ],
      },
      bridge: {
        place: 'winter',
        pics: ['🐻', '🌉', '🐧'],
        text: 'בְּאֶמְצַע הַגֶּשֶׁר יוֹשֵׁב דֹּב. הוּא לֹא כּוֹעֵס. הוּא רוֹצֶה חָבֵר לְשַׂחֵק!',
        ask: 'math',
        next: [
          ['⛄', 'בּוֹנִים אִתּוֹ אִישׁ שֶׁלֶג', 'snowman'],
          ['👋', 'אוֹמְרִים שָׁלוֹם וּמַמְשִׁיכִים', 'shore'],
        ],
      },
      sled: {
        place: 'winter',
        pics: ['🛷', '🐧', '🍵'],
        text: 'הַמִּזְחֶלֶת דּוֹהֶרֶת בַּשֶּׁלֶג. הֶעָשָׁן בָּא מִבַּיִת קָטָן, וְשָׁם מְחַכָּה כָּל הַמִּשְׁפָּחָה עִם תֵּה חַם.',
      },
      hill: {
        place: 'winter',
        pics: ['🏔️', '🐧', '🐧'],
        text: 'מֵרֹאשׁ הָהָר רוֹאִים הַכֹּל. הִנֵּה אִמָּא פִּינְגְּוִין! {אַתָּה גּוֹלֵשׁ|אַתְּ גּוֹלֶשֶׁת} אֵלֶיהָ, וְהַפִּינְגְּוִין צוֹהֵל.',
      },
      snowman: {
        place: 'winter',
        pics: ['⛄', '🐻', '🐧'],
        text: 'אִישׁ הַשֶּׁלֶג עֲנָקִי. אִמָּא פִּינְגְּוִין רוֹאָה אוֹתוֹ מֵרָחוֹק, וּבָאָה בְּרִיצָה!',
      },
      shore: {
        place: 'sea',
        pics: ['🐧', '🐧', '🐧'],
        text: 'עַל הַחוֹף עוֹמְדִים הֲמוֹן פִּינְגְּוִינִים. אֶחָד קוֹפֵץ מִשִּׂמְחָה: זֶה הָאָח! {אַתָּה מְקַבֵּל|אַתְּ מְקַבֶּלֶת} חִבּוּק קַר וְרָטֹב.',
      },
    },
  },
  {
    id: 'island',
    t: 'הַמַּפָּה שֶׁבַּבַּקְבּוּק',
    ic: '🏝️',
    pages: {
      start: {
        place: 'sea',
        pics: ['🐚', '🗺️'],
        text: 'עַל שְׂפַת הַיָּם {אַתָּה מוֹצֵא|אַתְּ מוֹצֵאת} בַּקְבּוּק, וּבְתוֹכוֹ מַפָּה שֶׁל אִי. אֵיךְ מַגִּיעִים לְשָׁם?',
        ask: 'heb',
        next: [
          ['⛵', 'שָׁטִים בְּסִירָה', 'boat'],
          ['🐳', 'מְבַקְּשִׁים עֶזְרָה מִלִּוְיָתָן', 'whale'],
        ],
      },
      boat: {
        place: 'sea',
        pics: ['⛵', '💨'],
        text: 'הָרוּחַ חֲזָקָה, וְהַסִּירָה מִתְנַדְנֶדֶת. רָחוֹק רָחוֹק מַבְהִיק מִגְדַּלּוֹר.',
        ask: 'math',
        next: [
          ['🔦', 'שָׁטִים אֶל הָאוֹר', 'tower'],
          ['🏝️', 'שָׁטִים אֶל הָאִי', 'island'],
        ],
      },
      whale: {
        place: 'sea',
        pics: ['🐳', '💦'],
        text: 'הַלִּוְיָתָן מַתִּיז מַיִם וְצוֹחֵק. הוּא רוֹצֶה לַעֲזֹר, אֲבָל קֹדֶם הוּא שׁוֹאֵל חִידָה.',
        ask: 'sci',
        next: [
          ['🏝️', 'נוֹסְעִים עַל הַגַּב שֶׁלּוֹ', 'island'],
          ['🐠', 'צוֹלְלִים אִתּוֹ', 'deep'],
        ],
      },
      island: {
        place: 'summer',
        pics: ['🌴', '🐦'],
        text: 'בַּמַּפָּה יֵשׁ סִימָן אָדֹם לְיַד עֵץ עָקֹם. צִפּוֹר צִבְעוֹנִית צוֹעֶקֶת: כָּאן! כָּאן!',
        ask: 'math',
        next: [
          ['⛏️', 'חוֹפְרִים לְיַד הָעֵץ', 'chest'],
          ['🐦', 'הוֹלְכִים אַחֲרֵי הַצִּפּוֹר', 'nest'],
        ],
      },
      tower: {
        place: 'night',
        pics: ['🔦', '👵', '🗺️'],
        text: 'בַּמִּגְדַּלּוֹר גָּרָה מַלָּחִית זְקֵנָה. הִיא צִיְּרָה אֶת הַמַּפָּה כְּשֶׁהָיְתָה יַלְדָּה! הִיא מְסַפֶּרֶת {לְךָ|לָךְ} סִפּוּרִים עַד הַבֹּקֶר.',
      },
      deep: {
        place: 'sea',
        pics: ['🐙', '🥁', '🐠'],
        text: 'בְּקַרְקָעִית הַיָּם יֵשׁ עִיר שֶׁל דָּגִים. הַתְּמָנוּן מְתוֹפֵף בִּשְׁמוֹנֶה תֻּפִּים, וְכֻלָּם רוֹקְדִים {אִתְּךָ|אִתָּךְ}.',
      },
      chest: {
        place: 'summer',
        pics: ['🎁', '📚', '🎨'],
        text: 'בַּתֵּבָה אֵין זָהָב. יֵשׁ בָּהּ סְפָרִים, צְבָעִים וּמִכְתָּב: הָאוֹצָר הָאֲמִתִּי הוּא הַדִּמְיוֹן {שֶׁלְּךָ|שֶׁלָּךְ}.',
      },
      nest: {
        place: 'summer',
        pics: ['🐦', '🐥', '🌴'],
        text: 'גּוֹזָל קָטָן נָפַל מֵהַקֵּן. {אַתָּה מַחֲזִיר|אַתְּ מַחֲזִירָה} אוֹתוֹ לַקֵּן, וְהַצִּפּוֹר שָׁרָה {לְךָ|לָךְ} תּוֹדָה.',
      },
    },
  },
];

/** The words of a page, as they are said to this child. */
export const told = (text: string) => text.replace(/\{(.*?)\|(.*?)\}/g, (_, m: string, f: string) => gx(m, f));
/** What can be done next, as it is said. */
export const choices = ({ next = [] }: Page) => next.map(([, what]) => `${what}.`).join(' ');
export const endings = (a: Adventure) => Object.keys(a.pages).filter((k) => !a.pages[k]!.next);
/** The endings this child has found. */
export const found = (p: Player, a: Adventure) => endings(a).filter((k) => p.tales?.includes(`${a.id}-${k}`));
/** Remembers an ending; true the first time it is found. */
export function finish(p: Player, a: Adventure, page: string) {
  const key = `${a.id}-${page}`;
  if (p.tales?.includes(key)) return false;
  (p.tales ??= []).push(key);
  save();
  return true;
}
/** A short question for a page: from a topic of the child's stage in this subject, at the child's level in it. */
export function riddle(subject: string): Question {
  const topics = topicsFor(SUB[subject]!).filter((t) => !t.mix);
  for (let i = 0; i < 60; i++) {
    const t = one(topics),
      q = ask(one(t.g), lvPick(lvGet(`${subject}-${t.id}`)));
    if (q.opts && !q.type && !/passage/.test(q.html ?? '')) return q;
  }
  return ask('kcount', 1);
}
