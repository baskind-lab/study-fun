/**
 * An interactive map of Israel for homeland studies: what is the marked place, where is a place,
 * and which is furthest north or south. Drawn from real longitude and latitude.
 */
import { pick, shuffle } from '../util.ts';
import { G_ } from './games.ts';
import { L_ } from './learn-pages.ts';
import { GL } from '../progress.ts';
import type { QGen, TopicsBy } from '../types.ts';

/** Longitude and latitude to map units: east is right, north is up. */
const xy = (lon: number, lat: number): [number, number] => [
  +((lon - 34.2) * 34).toFixed(1),
  +((33.4 - lat) * 40).toFixed(1),
];
const BORDER: [number, number][] = [
  [35.1, 33.09],
  [35.5, 33.1],
  [35.58, 33.28],
  [35.82, 33.33],
  [35.9, 32.75],
  [35.57, 32.68],
  [35.55, 32.1],
  [35.55, 31.77],
  [35.42, 31.1],
  [35.15, 30.5],
  [35.0, 29.55],
  [34.9, 29.49],
  [34.6, 30.3],
  [34.25, 31.22],
  [34.45, 31.52],
  [34.56, 31.68],
  [34.76, 32.08],
  [34.85, 32.33],
  [34.95, 32.6],
  [34.98, 32.83],
  [35.07, 32.93],
];
/** Places: name, a word about it, longitude, latitude. */
const PLACES: [name: string, about: string, lon: number, lat: number][] = [
  ['ירושלים', 'הבירה', 35.21, 31.78],
  ['תל אביב', 'עיר על חוף הים', 34.78, 32.08],
  ['חיפה', 'עיר נמל ליד הכרמל', 34.99, 32.79],
  ['באר שבע', 'בירת הנגב', 34.79, 31.25],
  ['אילת', 'בדרום, על ים סוף', 34.95, 29.56],
  ['טבריה', 'על שפת הכנרת', 35.53, 32.79],
  ['עכו', 'עיר עתיקה עם חומה', 35.07, 32.93],
  ['אשדוד', 'עיר נמל בדרום', 34.65, 31.8],
  ['נצרת', 'עיר בגליל', 35.3, 32.7],
  ['החרמון', 'ההר הגבוה, יש בו שלג', 35.8, 33.3],
  ['ים המלח', 'המקום הנמוך בעולם', 35.48, 31.5],
  ['מכתש רמון', 'בלב הנגב', 34.85, 30.6],
];
const names = PLACES.map((p) => p[0]);

/** The map, with marks on top: [place index, label]. */
function mapSVG(marks: [number, string][], labels = false) {
  const border = BORDER.map(([lo, la]) => xy(lo, la).join(',')).join(' ');
  // the Mediterranean: the coast from Rafah up to Rosh HaNikra, closed along the west edge
  const coast = BORDER.slice(BORDER.findIndex(([lo]) => lo === 34.25)).concat([BORDER[0]!]);
  const sea = [
    ...coast.map(([lo, la]) => xy(lo, la).join(',')),
    '-22,-6',
    '-22,174',
    `${xy(34.25, 31.22)[0]},174`,
  ].join(' ');
  const [kx, ky] = xy(35.59, 32.82),
    [dx, dy] = xy(35.48, 31.5);
  const dots = marks
    .map(([i, t]) => {
      const [x, y] = xy(PLACES[i]![2], PLACES[i]![3]);
      return `<circle cx="${x}" cy="${y}" r="3.4"/><text x="${x - 5}" y="${y + 1.6}">${t}</text>`;
    })
    .join('');
  const all = labels
    ? PLACES.map(([n, , lo, la]) => {
        const [x, y] = xy(lo, la),
          east = lo > 35.2; // its name goes out over the Jordan, away from the towns of the coast
        return `<circle cx="${x}" cy="${y}" r="1.6"/><text x="${east ? x + 3 : x - 3}" y="${y + 1.4}" class="${east ? 'sm east' : 'sm'}">${n}</text>`;
      }).join('')
    : '';
  return `<svg class="ilmap" viewBox="-22 -6 ${labels ? 112 : 92} 170" role="img" aria-label="מפת ישראל">
  <rect x="-22" y="-6" width="120" height="180" class="near"/><polygon points="${sea}" class="sea"/>
  <polygon points="${border}" class="land"/>
  <ellipse cx="${kx}" cy="${ky}" rx="2" ry="3" class="lake"/><ellipse cx="${dx}" cy="${dy}" rx="1.8" ry="6" class="lake"/>
  <text x="-9" y="40" class="sea-t">הים</text><text x="-9" y="47" class="sea-t">התיכון</text>
  <g class="rose" transform="translate(-12 140)"><path d="M0-8 3 0H-3z"/><text y="-10">צ</text></g>
  ${all}<g class="marks">${dots}</g></svg>`;
}

/** Answer buttons with these words. */
const say = (vs: string[]) => vs.map((v) => ({ v, l: v, w: 1 }));
const ilmap: QGen = (l) => {
  const i = Math.floor(Math.random() * PLACES.length);
  if (l === 1) {
    const four = shuffle([names[i]!, ...shuffle(names.filter((_, k) => k !== i)).slice(0, 3)]);
    return { q: 'מה המקום המסומן במפה?', html: mapSVG([[i, '⭐']]), opts: say(four), ans: names[i]! };
  }
  if (l === 2) {
    const four = shuffle([i, ...shuffle(PLACES.map((_, k) => k).filter((k) => k !== i)).slice(0, 3)]),
      tags = ['א', 'ב', 'ג', 'ד'];
    return {
      q: `איפה במפה ${names[i]}?`,
      html: mapSVG(four.map((k, n) => [k, tags[n]!])),
      opts: say(tags),
      ans: tags[four.indexOf(i)]!,
    };
  }
  const north = Math.random() < 0.5,
    far = (k: number) => PLACES[k]![3];
  let four: number[];
  // from the answer on; Haifa and Tiberias are equally far north, so the first must stand out on the map
  do four = pick([...PLACES.keys()], 4).toSorted((a, b) => (north ? far(b) - far(a) : far(a) - far(b)));
  while (Math.abs(far(four[0]!) - far(four[1]!)) < 0.2);
  return {
    q: `מה הכי ${north ? 'צפוני' : 'דרומי'}?`,
    html: mapSVG([]),
    opts: say(shuffle(four.map((k) => names[k]!))),
    ans: names[four[0]!]!,
    how: [
      'במפה הצפון למעלה והדרום למטה.',
      `${north ? 'מצפון לדרום' : 'מדרום לצפון'}: ${four.map((k) => names[k]).join(', ')}`,
    ],
  };
};

L_.ilmap = (el) => {
  el.innerHTML = `<div class="tip">🧭 במפה הצפון למעלה והדרום למטה. במערב – הים התיכון, ובדרום – אילת וים סוף.</div>
  <div class="center">${mapSVG([], true)}</div>
  <div class="cards">${PLACES.map(([n, a]) => `<div class="wcard"><b>${n}</b><small>${a}</small></div>`).join('')}</div>`;
};

Object.assign(G_, { ilmap });
GL.ilmap = 'מקומות במפת ישראל';

export const TOPICS: TopicsBy = {
  mol: [
    {
      id: 'ilmap',
      t: 'מפת ישראל',
      ic: '🗺️',
      d: 'ערים, ימים והרים על המפה',
      gr: [3, 5],
      g: ['ilmap'],
      learn: L_.ilmap,
    },
  ],
};
