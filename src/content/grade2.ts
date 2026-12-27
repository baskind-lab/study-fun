/**
 * More of the 2nd-grade curriculum: shapes and solids, division, halves and quarters, measuring,
 * picture charts and even/odd numbers (math); singular/plural, boy/girl forms, opposites, rhymes
 * and punctuation (Hebrew). `grade2()` adds the topics before each subject's mixed practice is built.
 */
import { sticks } from '../cabin/drawings.ts';
import { addTo, grow, numOpts, one, others, pick, rnd, shuffle } from '../util.ts';
import { KSKILL, bankOf, kTopic, learn } from './knowledge.ts';
import type { KMeta } from './knowledge.ts';
import type { QGen, TopicsBy } from '../types.ts';
import { WORDS } from './word-banks.ts';
import { byFives, chain, inOrder, m, oneByOne, solve } from './solution-steps.ts';

/* ---------------- shapes ---------------- */
type Shape = [name: string, sides: number, svg: string];
const INK = 'stroke="#3a2414" stroke-width="3" stroke-linejoin="round"';
/** A painted wooden block, its corners a little rounded. */
const block = (paint: string, shape: string) =>
  `<g fill="${paint}" stroke="${paint}" stroke-width="5" stroke-linejoin="round">${shape}</g>`;
const poly = (n: number, fill: string) => {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    return `${(50 + 42 * Math.cos(a)).toFixed(1)},${(52 + 42 * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return block(fill, `<polygon points="${pts}"/>`);
};
const SHAPES: Shape[] = [
  ['מְשֻׁלָּשׁ', 3, poly(3, '#d8402f')],
  ['רִבּוּעַ', 4, block('#2a78c2', '<rect x="16" y="16" width="68" height="68"/>')],
  ['מַלְבֵּן', 4, block('#3f9a3a', '<rect x="6" y="28" width="88" height="46"/>')],
  ['מְחֻמָּשׁ', 5, poly(5, '#f0b01e')],
  ['מְשֻׁשֶּׁה', 6, poly(6, '#8a4fb0')],
  ['עִגּוּל', 0, block('#e0559a', '<circle cx="50" cy="50" r="41"/>')],
];
const svg = (inner: string, size = 110) =>
  `<svg class="shp" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`;

const shape: QGen = (l, level) => {
  const polys = SHAPES.filter((s) => s[1]);
  if (Math.random() < (level - 4) / 8) {
    const all = Array.from({ length: level < 9 ? 2 : 3 }, () => one(polys)),
      sides = all.map((s) => s[1]);
    return {
      q: 'כַּמָּה צְלָעוֹת יֵשׁ לְכָל הַצּוּרוֹת בְּיַחַד?',
      html: `<div class="big">${all.map((s) => svg(s[2], 84)).join(' ')}</div>`,
      opts: numOpts(
        sides.reduce((sum, n) => sum + n, 0),
        4,
        3,
      ),
      ans: sides.reduce((sum, n) => sum + n, 0),
      how: ['סוֹפְרִים אֶת הַצְּלָעוֹת שֶׁל כָּל צוּרָה, וּמְחַבְּרִים.', ...chain(sides)],
    };
  }
  if (l >= 2 && Math.random() < 0.5) {
    const [, n, pic] = one(polys),
      corners = Math.random() < 0.5;
    return {
      q: `כַּמָּה ${corners ? 'קָדְקוֹדִים' : 'צְלָעוֹת'} יֵשׁ לַצּוּרָה?`,
      html: `<div class="big">${svg(pic, 130)}</div>`,
      opts: shuffle([3, 4, 5, 6]).map((v) => ({ v, l: v })),
      ans: n,
      how: [
        corners ? 'קָדְקוֹד הוּא פִּנָּה. מְסַמְּנִים פִּנָּה אַחַת וְסוֹפְרִים סָבִיב.' : 'צֶלַע הִיא קַו יָשָׁר. מְסַמְּנִים אַחַת וְסוֹפְרִים סָבִיב.',
        oneByOne(n),
      ],
    };
  }
  if (l === 3) {
    const n = one([3, 4, 5, 6]),
      right = one(polys.filter((s) => s[1] === n)),
      wrong = pick(
        polys.filter((s) => s[1] !== n),
        3,
      );
    return {
      q: `לְאֵיזוֹ צוּרָה יֵשׁ ${n} צְלָעוֹת?`,
      html: '',
      opts: shuffle([right, ...wrong]).map((s) => ({ v: s[0], h: svg(s[2], 70), why: `לְ${s[0]} יֵשׁ ${s[1]} צְלָעוֹת` })),
      ans: right[0],
    };
  }
  const right = one(SHAPES);
  return {
    q: 'אֵיךְ קוֹרְאִים לַצּוּרָה?',
    html: `<div class="big">${svg(right[2], 130)}</div>`,
    opts: shuffle([right, ...others(SHAPES, right)]).map((s) => ({ v: s[0], l: s[0], w: 1 })),
    ans: right[0],
    how: [
      'סוֹפְרִים אֶת הַצְּלָעוֹת שֶׁל הַצּוּרָה.',
      right[1] ? `${right[1]} צְלָעוֹת – ${right[0]}` : `אֵין צְלָעוֹת וְאֵין פִּנּוֹת – ${right[0]}`,
    ],
  };
};

/* ---------------- right angles ---------------- */
const angleSVG = (deg: number, rot: number) =>
  `<svg viewBox="0 0 100 100" width="100" height="100" aria-hidden="true">${sticks(50, 50, 40, deg, rot)}</svg>`;
const RIGHTS: [name: string, n: number][] = [
  ['רִבּוּעַ', 4],
  ['מַלְבֵּן', 4],
  ['מְשֻׁלָּשׁ', 0],
  ['מְשֻׁשֶּׁה', 0],
];
const angle: QGen = (l, level) => {
  if (l >= 2 && Math.random() < 0.5) {
    const [name, n] = one(RIGHTS),
      pic = SHAPES.find((s) => s[0] === name)![2];
    return {
      q: 'כַּמָּה זָוִיּוֹת יְשָׁרוֹת יֵשׁ בַּצּוּרָה הַזֹּאת?',
      html: `<div class="big">${svg(pic, 120)}</div>`,
      opts: [0, 1, 2, 4].map((v) => ({ v, l: v })),
      ans: n,
      how: ['מַשְׁוִים כָּל פִּנָּה שֶׁל הַצּוּרָה לְפִנָּה שֶׁל דַּף. מַתְאִימָה בְּדִיּוּק? זוֹ זָוִית יְשָׁרָה.', `${name}: ${m(n)}`],
    };
  }
  const rot = rnd(0, 7) * 45,
    // from far away to close by, where the eye alone is not enough
    off = grow(level, 50, 22),
    degs = shuffle([90, ...pick([90 - off, 90 - off - 14, 90 + off, 90 + off + 14], 3)]);
  return {
    q: 'אֵיזוֹ זָוִית הִיא זָוִית יְשָׁרָה?',
    html: '<div class="tip">📐 זָוִית יְשָׁרָה הִיא כְּמוֹ הַפִּנָּה שֶׁל דַּף אוֹ שֶׁל רִבּוּעַ.</div>',
    opts: degs.map((d) => ({
      v: d,
      h: angleSVG(d, rot),
      why: d < 90 ? 'זוֹ זָוִית חַדָּה: צָרָה מִפִּנָּה שֶׁל דַּף' : 'זוֹ זָוִית קֵהָה: רְחָבָה מִפִּנָּה שֶׁל דַּף',
    })),
    ans: 90,
  };
};

export const shapesLearn = (el: HTMLElement) => {
  el.innerHTML = `<div class="tip">🔺 לְכָל צוּרָה יֵשׁ <b>צְלָעוֹת</b> (הַקַּוִּים) וְ<b>קָדְקוֹדִים</b> (הַפִּנּוֹת). סוֹפְרִים אוֹתָם – וְיוֹדְעִים אֵיךְ קוֹרְאִים לַצּוּרָה.</div>
  <div class="cards">${SHAPES.map(([n, s, p]) => `<div class="wcard">${svg(p, 72)}<b>${n}</b><small>${s ? `${s} צְלָעוֹת` : 'בְּלִי פִּנּוֹת'}</small></div>`).join('')}</div>
  <div class="tip">📦 <b>גּוּפִים</b> הֵם צוּרוֹת שֶׁאֶפְשָׁר לְהַחְזִיק בַּיָּד: 🎲 קֻבִּיָּה • ⚽ כַּדּוּר • 🥫 גָּלִיל • 📦 תֵּבָה • 🍦 חָרוּט</div>
  <div class="tip">📐 <b>זָוִית יְשָׁרָה</b> הִיא כְּמוֹ הַפִּנָּה שֶׁל דַּף. לְרִבּוּעַ וּלְמַלְבֵּן יֵשׁ 4 זָוִיּוֹת יְשָׁרוֹת.</div>
  <div class="cards"><div class="wcard">${angleSVG(90, 0)}<b>יְשָׁרָה</b></div><div class="wcard">${angleSVG(45, 0)}<b>חַדָּה</b><small>קְטַנָּה מִישָׁרָה</small></div><div class="wcard">${angleSVG(135, 0)}<b>קֵהָה</b><small>גְּדוֹלָה מִישָׁרָה</small></div></div>`;
};

/* ---------------- division ---------------- */
const SHARE: [what: string, pic: string][] = [
  ['עוּגִיּוֹת', '🍪'],
  ['תַּפּוּחִים', '🍎'],
  ['מַדְבֵּקוֹת', '⭐'],
  ['סֻכָּרִיּוֹת', '🍬'],
  ['בָּלוֹנִים', '🎈'],
];
const div: QGen = (l) => {
  const k = rnd(2, l === 1 ? 4 : l === 2 ? 6 : 10),
    each = rnd(1, l === 1 ? 5 : 10),
    n = k * each;
  if (l >= 2 && Math.random() < 0.4)
    return { q: 'כַּמָּה זֶה?', html: `<div class="big eq">${n} : ${k} = ?</div>`, opts: numOpts(each, 4, 1), ans: each };
  const [what, e] = one(SHARE);
  return {
    q: `מְחַלְּקִים ${n} ${what} שָׁוֶה בְּשָׁוֶה בֵּין ${k} יְלָדִים. כַּמָּה מְקַבֵּל כָּל יֶלֶד?`,
    html: n <= 24 ? `<div class="emojis">${e.repeat(n)}</div>` : '',
    opts: numOpts(each, 4, 1),
    ans: each,
    how: ['מְחַלְּקִים שָׁוֶה בְּשָׁוֶה – זֶה תַּרְגִּיל חִלּוּק.', ...solve(n, ':', k)],
  };
};

/* ---------------- halves and quarters ---------------- */
const pie = (k: number, m: number, size = 130) =>
  svg(
    Array.from({ length: k }, (_, i) => {
      const a = (j: number) => (j / k) * 2 * Math.PI - Math.PI / 2,
        p = (j: number) => `${(50 + 44 * Math.cos(a(j))).toFixed(1)} ${(50 + 44 * Math.sin(a(j))).toFixed(1)}`;
      return `<path d="M50 50 L${p(i)} A44 44 0 0 1 ${p(i + 1)} Z" fill="${i < m ? '#f59e0b' : '#fff'}" ${INK}/>`;
    }).join(''),
    size,
  );
/** From the easy to the hard: each level adds one. */
const PARTS: [k: number, m: number, name: string][] = [
  [2, 1, 'חֲצִי'],
  [4, 1, 'רֶבַע'],
  [4, 4, 'שָׁלֵם'],
  [3, 1, 'שְׁלִישׁ'],
  [4, 3, 'שְׁלוֹשָׁה רְבָעִים'],
  [4, 2, 'חֲצִי'],
  [3, 2, 'שְׁנֵי שְׁלִישִׁים'],
  [6, 3, 'חֲצִי'],
  [5, 1, 'חֲמִישִׁית'],
  [6, 1, 'שִׁשִּׁית'],
  [8, 1, 'שְׁמִינִית'],
];
const SHARES: [parts: number, name: string, into: string][] = [
  [2, 'חֲצִי', 'לִשְׁתֵּי'],
  [4, 'רֶבַע', 'לְאַרְבַּע'],
  [3, 'שְׁלִישׁ', 'לְשָׁלוֹשׁ'],
];
const frac: QGen = (_, l) => {
  if (Math.random() < 0.4) {
    const [k, m, name] = one(PARTS.slice(0, l + 1)),
      others = [...new Set(PARTS.map((p) => p[2]))].filter((x) => x !== name);
    return {
      q: 'אֵיזֶה חֵלֶק מֵהָעִגּוּל צָבוּעַ?',
      html: `<div class="big">${pie(k, m)}</div>`,
      opts: shuffle([name, ...pick(others, 3)]).map((v) => ({ v, l: v, w: 1 })),
      ans: name,
      how: [`לְכַמָּה חֲלָקִים שָׁוִים מְחֻלָּק הָעִגּוּל? ${k}. כַּמָּה צְבוּעִים? ${m}.`, `${m} מִתּוֹךְ ${k} – ${name}`],
    };
  }
  const [d, name, into] = one(SHARES.slice(0, l < 3 ? 1 : l < 6 ? 2 : 3)),
    n = d * rnd(grow(l, 1, 4), grow(l, 9, 16));
  return {
    q: `כַּמָּה זֶה ${name} מִ־${n}?`,
    html: n <= 24 ? `<div class="emojis">${'🍓'.repeat(n)}</div>` : '',
    opts: numOpts(n / d, 4, 1),
    ans: n / d,
    how: [`${name} – מְחַלְּקִים ${into} קְבוּצוֹת שָׁווֹת`, ...solve(n, ':', d).slice(1)],
  };
};
const fracLearn = (el: HTMLElement) => {
  el.innerHTML = `<div class="tip">🍕 כְּשֶׁמְּחַלְּקִים מַשֶּׁהוּ לַחֲלָקִים <b>שָׁוִים</b>: לִשְׁנַיִם – כָּל חֵלֶק הוּא <b>חֲצִי</b>, לְאַרְבָּעָה – כָּל חֵלֶק הוּא <b>רֶבַע</b>.</div>
  <div class="cards">${PARTS.slice(0, 5)
    .map(([k, m, n]) => `<div class="wcard">${pie(k, m, 72)}<b>${n}</b></div>`)
    .join('')}</div>
  <div class="tip">🍓 <b>חֲצִי מִ־8</b>: מְחַלְּקִים 8 לִשְׁתֵּי קְבוּצוֹת שָׁווֹת – בְּכָל אַחַת <b>4</b>.<br>🍓 <b>רֶבַע מִ־8</b>: מְחַלְּקִים לְאַרְבַּע קְבוּצוֹת – בְּכָל אַחַת <b>2</b>.</div>`;
};

/* ---------------- measuring, the calendar, smart money (cards and questions in grade2-cards.ts) ---------------- */
const MEASURE: KMeta = { id: 'meas', gr: [3, 5], t: 'מדידות', ic: '📏', d: 'אֹרֶךְ, מִשְׁקָל וְנֶפַח', skill: 'מדידות' };
const CALENDAR: KMeta = { id: 'cal', t: 'לוח שנה', ic: '📅', d: 'יָמִים, חֳדָשִׁים וְעוֹנוֹת', skill: 'לוח שנה' };
const SMART: KMeta = { id: 'smart', t: 'קונים בחוכמה', ic: '🐷', d: 'חוֹסְכִים, צָרִיךְ אוֹ רוֹצֶה', skill: 'צרכנות נבונה' };

/** A length in words: whole metres, or centimetres. */
const long = (cm: number) => (cm === 100 ? 'מֶטֶר אֶחָד' : cm % 100 ? `${cm} סַנְטִימֶטְרִים` : `${cm / 100} מֶטְרִים`);
/** Metres among centimetres, more and more of them. */
const lengths: QGen = (_, l) => {
  if (Math.random() < 0.4) {
    const n = rnd(2, grow(l, 5, 20));
    return {
      q: `כַּמָּה סַנְטִימֶטְרִים יֵשׁ בְּ־${n} מֶטְרִים?`,
      html: '<div class="big">📐</div>',
      opts: shuffle([n * 100, n * 10, n + 100, (n + 1) * 100]).map((v) => ({ v, l: v })),
      ans: n * 100,
      how: ['בְּמֶטֶר אֶחָד יֵשׁ 100 סַנְטִימֶטְרִים.', m(`${n} × 100 = ${n * 100}`)],
    };
  }
  const all = new Set<number>(),
    metres = grow(l, 0, 3);
  while (all.size < metres) all.add(rnd(1, grow(l, 2, 5)) * 100);
  while (all.size < 4) all.add(rnd(2, grow(l, 8, 45)) * 10 + 5);
  const longest = Math.random() < 0.5,
    ans = Math[longest ? 'max' : 'min'](...all);
  return {
    q: `מָה הֲכִי ${longest ? 'אָרֹךְ' : 'קָצָר'}?`,
    html: '<div class="big">📏</div>',
    opts: shuffle([...all]).map((cm) => ({ v: cm, l: long(cm), w: 1 })),
    ans,
    how: ['מֶטֶר אֶחָד הוּא 100 סַנְטִימֶטְרִים. הוֹפְכִים הַכֹּל לְסַנְטִימֶטְרִים וּמַשְׁוִים.', inOrder([...all])],
  };
};
const WEEK = ['יוֹם רִאשׁוֹן', 'יוֹם שֵׁנִי', 'יוֹם שְׁלִישִׁי', 'יוֹם רְבִיעִי', 'יוֹם חֲמִישִׁי', 'יוֹם שִׁשִּׁי', 'שַׁבָּת'];
/** Days ahead and days ago; days in weeks, and hours in days. */
const days: QGen = (_, l) => {
  if (Math.random() < 0.3) {
    const n = rnd(3, grow(l, 5, 12)),
      [q, each] = one([
        [`כַּמָּה יָמִים יֵשׁ בְּ־${n} שָׁבוּעוֹת?`, 7],
        [`כַּמָּה חֳדָשִׁים יֵשׁ בְּ־${n} שָׁנִים?`, 12],
      ] as const);
    return {
      q,
      html: '<div class="big">🗓️</div>',
      opts: numOpts(n * each, 4, 1),
      ans: n * each,
      how: solve(n, '×', each),
    };
  }
  const today = rnd(0, 6),
    n = rnd(2, grow(l, 3, 13)),
    ahead = Math.random() < 0.5,
    day = (((today + (ahead ? n : -n)) % 7) + 7) % 7,
    ans = WEEK[day]!;
  return {
    q: `הַיּוֹם ${WEEK[today]}. אֵיזֶה יוֹם ${ahead ? 'יִהְיֶה בְּעוֹד' : 'הָיָה לִפְנֵי'} ${n} יָמִים?`,
    html: `<div class="big">${ahead ? '⏩' : '⏪'}</div>`,
    opts: shuffle([ans, ...others(WEEK, ans)]).map((v) => ({ v, l: v, w: 1 })),
    ans,
    how: [`סוֹפְרִים ${n} יָמִים ${ahead ? 'קָדִימָה' : 'אֲחוֹרָה'}.`, ...(n >= 7 ? ['אַחֲרֵי 7 יָמִים חוֹזְרִים לְאוֹתוֹ יוֹם.'] : []), ans],
  };
};
/** Saving week by week, what is still missing, and where it is cheaper. */
const saving: QGen = (_, l) => {
  const kind = rnd(0, 2);
  if (kind === 0) {
    const each = rnd(2, grow(l, 5, 15)),
      n = rnd(2, grow(l, 5, 10));
    return {
      q: `חוֹסְכִים ${each} ₪ בְּכָל שָׁבוּעַ. כַּמָּה יִהְיֶה אַחֲרֵי ${n} שָׁבוּעוֹת?`,
      html: '<div class="big">🐷</div>',
      opts: numOpts(each * n, 4, 1),
      ans: each * n,
      how: solve(each, '×', n),
    };
  }
  if (kind === 1) {
    const price = rnd(12, grow(l, 20, 150)),
      has = rnd(3, price - 2);
    return {
      q: `בַּקֻּפָּה יֵשׁ ${has} ₪, וְהַמִּשְׂחָק עוֹלֶה ${price} ₪. כַּמָּה עוֹד צָרִיךְ לַחְסֹךְ?`,
      html: '<div class="big">🎲</div>',
      opts: numOpts(price - has, 4, 1),
      ans: price - has,
      how: solve(price, '−', has),
    };
  }
  const from = rnd(5, grow(l, 20, 150)),
    prices = pick(
      Array.from({ length: grow(l, 16, 8) }, (__, i) => from + i),
      4,
    );
  return {
    q: 'אוֹתוֹ כַּדּוּר בְּאַרְבַּע חֲנֻיּוֹת. אֵיפֹה הֲכִי זוֹל?',
    html: '<div class="big">⚽</div>',
    opts: prices.map((v) => ({ v, l: `${v} ₪` })),
    ans: Math.min(...prices),
    how: ['מַשְׁוִים אֶת הַמְּחִירִים. הֲכִי זוֹל – הַמִּסְפָּר הֲכִי קָטָן.', inOrder(prices)],
  };
};

/* ---------------- picture charts ---------------- */
const FRUIT: [pic: string, name: string][] = [
  ['🍎', 'תַּפּוּחִים'],
  ['🍌', 'בָּנָנוֹת'],
  ['🍇', 'אֶשְׁכּוֹלוֹת עֲנָבִים'],
  ['🍓', 'תּוּתִים'],
];
const chart: QGen = (l, level) => {
  const max = grow(level, 5, 10),
    n = shuffle(Array.from({ length: max }, (_, i) => i + 1)).slice(0, 4),
    html = `<div class="chart">${FRUIT.map(([e], i) => `<div><span>${e.repeat(n[i]!)}</span><b class="eq">${l === 1 ? '' : n[i]}</b></div>`).join('')}</div>`,
    names = FRUIT.map((f) => f[1]),
    kind = rnd(0, l === 1 ? 2 : 4),
    most = n.indexOf(Math.max(...n)),
    least = n.indexOf(Math.min(...n));
  const base = { html };
  if (kind === 1 || kind === 2) {
    const ans = names[kind === 1 ? most : least]!;
    return {
      ...base,
      q: `בַּסַּל יֵשׁ פֵּרוֹת. מִמָּה יֵשׁ הֲכִי ${kind === 1 ? 'הַרְבֵּה' : 'מְעַט'}?`,
      opts: shuffle(names).map((v) => ({ v, l: v, w: 1 })),
      ans,
      how: ['סוֹפְרִים כַּמָּה יֵשׁ מִכָּל פְּרִי, וּמַשְׁוִים.', FRUIT.map(([e], i) => `${e} ${n[i]}`).join(' &nbsp; ')],
    };
  }
  if (kind === 3) {
    const [a, b] = shuffle([0, 1, 2, 3])
      .slice(0, 2)
      .toSorted((x, y) => n[y]! - n[x]!) as [number, number];
    const d = n[a]! - n[b]!;
    return {
      ...base,
      q: `בְּכַמָּה יֵשׁ יוֹתֵר ${names[a]} מִ${names[b]}?`,
      opts: numOpts(d, 4, 0),
      ans: d,
      how: ['"בְּכַמָּה יוֹתֵר" – מוֹרִידִים אֶת הַקָּטָן מֵהַגָּדוֹל.', ...solve(n[a]!, '−', n[b]!)],
    };
  }
  if (kind === 4) {
    const sum = n.reduce((s, v) => s + v, 0);
    return {
      ...base,
      q: 'כַּמָּה פֵּרוֹת יֵשׁ בַּסַּל בְּסַךְ הַכֹּל?',
      opts: numOpts(sum, 4, 1),
      ans: sum,
      how: ['"בְּסַךְ הַכֹּל" – מְחַבְּרִים אֶת כֻּלָּם.', ...chain(n)],
    };
  }
  const i = rnd(0, 3);
  return {
    ...base,
    q: `כַּמָּה ${names[i]} יֵשׁ בַּסַּל?`,
    opts: numOpts(n[i]!, 4, 1),
    ans: n[i],
    how: [`מוֹצְאִים אֶת הַשּׁוּרָה שֶׁל ${FRUIT[i]![0]} וְסוֹפְרִים רַק אוֹתָהּ.`, byFives(n[i]!)],
  };
};
const CHART_TIP = `<h3>📊 דִּיאַגְרָמָה</h3><div class="tip">📊 <b>דִּיאַגְרָמָה</b> מַרְאָה כַּמָּה יֵשׁ מִכָּל דָּבָר. כָּל צִיּוּר הוּא פְּרִי אֶחָד. הַשּׁוּרָה הֲכִי אֲרֻכָּה – מִמֶּנָּה יֵשׁ הֲכִי הַרְבֵּה.</div>
  <div class="chart"><div><span>🍎🍎🍎</span><b class="eq">3</b></div><div><span>🍌🍌🍌🍌🍌</span><b class="eq">5</b></div><div><span>🍓🍓</span><b class="eq">2</b></div></div>
  <div class="tip">הֲכִי הַרְבֵּה: 🍌 בָּנָנוֹת • הֲכִי מְעַט: 🍓 תּוּתִים • בָּנָנוֹת יֵשׁ יוֹתֵר מִתַּפּוּחִים בְּ־<span class="eq">5 − 3 = 2</span></div>`;

/* ---------------- even and odd ---------------- */
const even: QGen = (_, l) => {
  const from = grow(l, 1, 60),
    top = grow(l, 20, 120),
    want = Math.random() < 0.5 ? 0 : 1,
    pickOf = (par: number) => {
      let v;
      do v = rnd(from, top);
      while (v % 2 !== par);
      return v;
    };
  const wrong = new Set<number>();
  while (wrong.size < 3) wrong.add(pickOf(1 - want));
  const ans = pickOf(want);
  return {
    q: `אֵיזֶה מִסְפָּר ${want ? 'אִי־זוּגִי' : 'זוּגִי'}?`,
    html: '',
    opts: shuffle([ans, ...wrong]).map((v) => ({ v, l: v })),
    ans,
    how: [
      'מִסְתַּכְּלִים רַק עַל הַסִּפְרָה הָאַחֲרוֹנָה. 0, 2, 4, 6, 8 – זוּגִי. 1, 3, 5, 7, 9 – אִי־זוּגִי.',
      `${m(ans)} נִגְמָר בְּ־${ans % 10}`,
    ],
  };
};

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
const FINAL: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const dkey = (w: string) => w.replace(/[\u0591-\u05C7]/g, '').replace(/[ךםןףץ]/g, (c) => FINAL[c]!);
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

/** The grade-2 topics; their generators go into `G_`. */
export function grade2(G_: Record<string, QGen>): TopicsBy {
  Object.assign(G_, { shape, div, frac, chart, even, punct, angle, dicto });
  for (const id of ['solid', ...GRAM.map(([id]) => id)]) G_[id] = bankOf(id);
  Object.assign(KSKILL, {
    shape: 'צורות',
    solid: 'גופים',
    div: 'חילוק',
    frac: 'חצי ורבע',
    chart: 'קריאת דיאגרמה',
    even: 'זוגי ואי־זוגי',
    punct: 'סימני פיסוק',
    angle: 'זוויות ישרות',
    dicto: 'סדר מילוני',
    ...Object.fromEntries(GRAM.map(([id, skill]) => [id, skill])),
  });

  const meas = kTopic('math', MEASURE, G_, lengths);
  return {
    time: [kTopic('time', CALENDAR, G_, days)],
    fin: [kTopic('fin', SMART, G_, saving)],
    math: [
      { id: 'frac', gr: [3, 3], t: 'חצי ורבע', ic: '🍕', d: 'חלקים שווים', learn: fracLearn, g: ['frac'] },
      { ...meas, g: ['math_meas', 'chart'], learn: addTo(meas.learn!, CHART_TIP) },
    ],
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
