/**
 * 🧭 The journey, one from its start to its end: the friends want to bake cookies, and there is no flour. A bridge is built on the way to
 * the mill, the mill grinds, and a boat or a sled goes back home. At each place ten tasks, each a short round in a subject the child
 * chooses, and each a little harder. A task passed puts one more part in its place. The screen is ui/Journey.svelte; the pictures are
 * made by tools/outdoors.py.
 */
import { clamp, one } from './util.ts';
import { me, save } from './core.ts';
import { MAX_LV, lvGet } from './levels.ts';
import { outside } from './cabin/weather.svelte.ts';
import { choosePath, topicKeys, topicOf } from './daily.ts';
import { SUB } from './content/subjects.ts';
import { start } from './round.ts';
import { addCoins } from './shop.ts';
import type { Player, Season } from './types.ts';

export const TASKS = 10;
/** Questions in a task, and the score it takes to pass: four of the six. */
export const QUESTIONS = 6;
const PASS = 60;
export const NEEDED = Math.floor((QUESTIONS * PASS) / 100) + 1;
/** Coins for a thing built, and for coming home. */
const REWARD = 50;
export const HOME_REWARD = 150;
/** How long a part takes to be built, in milliseconds. */
export const BUILDING = 1600;

interface Build {
  /** on the way, small */
  icon: string;
  /** what is missing here */
  ask: string;
  /** its ten parts */
  parts: string[];
  done: string;
}
export const BUILDS: Record<string, Build> = {
  bridge: {
    icon: '🌉',
    ask: 'הַחֲבֵרִים רוֹצִים לֶאֱפוֹת עוּגִיּוֹת, אֲבָל אֵין קֶמַח! יוֹצְאִים אֶל הַטַּחֲנָה. אֵין דֶּרֶךְ לַעֲבֹר אֶת הַנַּחַל. בּוֹאוּ נִבְנֶה גֶּשֶׁר!',
    parts: [
      'אֲבָנִים',
      'עוֹד אֲבָנִים',
      'קוֹרָה אֲרֻכָּה',
      'עוֹד קוֹרָה',
      'קוֹרוֹת רֹחַב',
      'תְּמִיכוֹת',
      'קְרָשִׁים',
      'עוֹד קְרָשִׁים',
      'מַעֲקֶה',
      'פָּנָסִים',
    ],
    done: 'הַגֶּשֶׁר מוּכָן! אֶפְשָׁר לַעֲבֹר לַצַּד הַשֵּׁנִי.',
  },
  mill: {
    icon: '🌾',
    ask: 'הָרוּחַ חֲזָקָה כָּאן! בּוֹאוּ נִבְנֶה טַחֲנַת רוּחַ.',
    parts: ['אֲבָנִים', 'דֶּלֶת', 'קִירוֹת', 'עוֹד קִירוֹת', 'חַלּוֹן', 'עוֹד חַלּוֹן', 'גַּג', 'צִיר', 'שְׁתֵּי כְּנָפַיִם', 'עוֹד שְׁתֵּי כְּנָפַיִם'],
    done: 'הַכְּנָפַיִם מִסְתּוֹבְבוֹת! יֵשׁ קֶמַח לְעוּגִיּוֹת.',
  },
  boat: {
    icon: '⛵',
    ask: 'חוֹזְרִים הַבַּיְתָה עִם הַקֶּמַח. בּוֹאוּ נִבְנֶה סִירָה וְנָשׁוּט בָּאֲגַם!',
    parts: ['מַעֲמָד', 'שִׁדְרִית', 'צְלָעוֹת', 'תַּחְתִּית', 'דֹּפֶן', 'עוֹד דֹּפֶן', 'סַפְסָלִים', 'תֹּרֶן', 'מִפְרָשִׂים', 'דֶּגֶל'],
    done: 'הַסִּירָה מוּכָנָה! יוֹצְאִים לָשׁוּט.',
  },
  sled: {
    icon: '🛷',
    ask: 'חוֹזְרִים הַבַּיְתָה עִם הַקֶּמַח. הַכֹּל מְכֻסֶּה שֶׁלֶג. בּוֹאוּ נִבְנֶה מִזְחֶלֶת!',
    parts: ['מַגְלֵשׁ', 'עוֹד מַגְלֵשׁ', 'רַגְלַיִם', 'קוֹרוֹת', 'קְרָשִׁים', 'מִשְׁעֶנֶת', 'מוֹשָׁב רַךְ', 'חֶבֶל', 'פַּעֲמוֹנִים', 'פָּנָס'],
    done: 'הַמִּזְחֶלֶת מוּכָנָה! יוֹצְאִים לַדֶּרֶךְ.',
  },
};
export const HOME_ICON = '🍪';
/** What is built on the way, in its order: in winter the lake is frozen. */
export const buildsIn = (season: Season) => ['bridge', 'mill', season === 'winter' ? 'sled' : 'boat'];

/** What it looks like there: as through the window, unless this cannot be built then. */
export const seasonOf = ({ build, season }: NonNullable<Player['trip']>) => {
  const { looks } = outside();
  return buildsIn(looks).includes(build) ? looks : season;
};

/** The journey the child is on; the first time a new one begins. */
export function journeyOf(p: Player) {
  if (!p.trip) goTo(p, 0);
  return p.trip!;
}
function goTo(p: Player, place: number) {
  const season = outside().looks;
  p.trip = { build: buildsIn(season)[place]!, season, n: 0 };
  save();
}
/** All is built at the last place: the next stop is home. */
export const isLast = ({ build }: { build: string }) => build === 'boat' || build === 'sled';
/** From a place where all is built to the next one, and after the last to the start of a new journey. */
export function goOn(p: Player) {
  goTo(p, isLast(p.trip!) ? 0 : buildsIn(p.trip!.season).indexOf(p.trip!.build) + 1);
  return p.trip!;
}
/** How a task ended, until the journey's screen has shown it. */
export let ended: 'passed' | 'failed' | undefined;
export const shown = () => (ended = undefined);

/** The level of a task: it starts one below the child's own and ends two above it. */
export const levelOf = (n: number, own: number) => clamp(1, Math.floor(own) - 1 + Math.round(n / 3), MAX_LV);

/** A topic of the subject to be asked about: a new one, a weak one or one to go over, as on the daily path. */
export const topicIn = (p: Player, subject: string) =>
  one(
    choosePath(
      p,
      topicKeys().filter((k) => k.startsWith(`${subject}-`)),
    ),
  )[1];
/** The next task, in the subject the child chose. */
export function setOut(subject: string) {
  const p = me()!,
    trip = journeyOf(p),
    key = topicIn(p, subject);
  start(SUB[subject]!, topicOf(key)!, 'journey', {
    n: QUESTIONS,
    level: levelOf(trip.n, lvGet(key)),
    end(score) {
      ended = score > PASS ? 'passed' : 'failed';
      if (ended === 'failed') return;
      if (++trip.n === TASKS) {
        const home = isLast(trip);
        if (home) p.trips = (p.trips ?? 0) + 1;
        addCoins(home ? HOME_REWARD : REWARD);
      }
      save();
    },
  });
}
/** At night the first task passed gives a lantern, which the hero carries from there on. */
const LANTERN = ['חָשׁוּךְ בַּחוּץ. בַּמְּשִׂימָה הָרִאשׁוֹנָה מְקַבְּלִים עֲשָׁשִׁית!', 'הִנֵּה הָעֲשָׁשִׁית, וְעַכְשָׁו יֵשׁ אוֹר!'];
/** What is said on the way: what to build, what comes next, or that all is done. */
export const says = ({ build, n }: { build: string; n: number }, night = false) => {
  const { ask, parts, done } = BUILDS[build]!,
    said = n === TASKS ? done : n ? `עַכְשָׁו בּוֹנִים ${parts[n]}!` : ask;
  return night && LANTERN[n] ? `${LANTERN[n]} ${said}` : said;
};
export const ARRIVED = 'הִגַּעְנוּ הַבַּיְתָה עִם הַקֶּמַח! הַחֲבֵרִים אוֹפִים עוּגִיּוֹת לְכֻלָּם.';
export const FAILED = 'הַחֵלֶק נִשְׁבַּר. לֹא נוֹרָא, מְנַסִּים שׁוּב!';
export const CHOOSE = 'בַּחֲרוּ נוֹשֵׂא וַעֲנוּ נָכוֹן, וְהַחֵלֶק יִבָּנֶה!';
