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
/** The coast goes on: from Rafah west along Sinai, and from Rosh HaNikra north along Lebanon. */
const SINAI: [number, number][] = [
    [33.5, 31.08],
    [33.8, 31.14],
  ],
  LEBANON: [number, number][] = [
    [35.19, 33.27],
    [35.36, 33.56],
  ],
  GULF: [number, number][] = [
    [34.93, 29.53],
    [34.99, 29.54],
    [34.94, 29.1],
    [34.72, 29.1],
  ],
  KINNERET: [number, number][] = [
    [35.59, 32.9],
    [35.64, 32.86],
    [35.64, 32.79],
    [35.59, 32.71],
    [35.54, 32.77],
    [35.53, 32.86],
  ],
  DEAD_SEA: [number, number][] = [
    [35.55, 31.76],
    [35.58, 31.62],
    [35.55, 31.42],
    [35.52, 31.3],
    [35.44, 31.28],
    [35.45, 31.45],
    [35.48, 31.62],
  ],
  JORDAN: [number, number][] = [
    [35.64, 33.22],
    [35.6, 33.05],
    [35.6, 32.9],
    [35.58, 32.71],
    [35.55, 32.5],
    [35.57, 32.3],
    [35.53, 32.05],
    [35.55, 31.76],
  ];
/** Places: name, a word about it, longitude, latitude, and where its name stands: west of it, east or under it. */
const PLACES: [name: string, about: string, lon: number, lat: number, side: 'w' | 'e' | 'under'][] = [
  ['ירושלים', 'הבירה', 35.21, 31.78, 'under'],
  ['תל אביב', 'עיר על חוף הים', 34.78, 32.08, 'w'],
  ['חיפה', 'עיר נמל ליד הכרמל', 34.99, 32.79, 'w'],
  ['באר שבע', 'בירת הנגב', 34.79, 31.25, 'under'],
  ['אילת', 'בדרום, על ים סוף', 34.95, 29.56, 'w'],
  ['טבריה', 'על שפת הכנרת', 35.53, 32.79, 'e'],
  ['עכו', 'עיר עתיקה עם חומה', 35.07, 32.93, 'w'],
  ['אשדוד', 'עיר נמל בדרום', 34.65, 31.8, 'w'],
  ['נצרת', 'עיר בגליל', 35.3, 32.7, 'under'],
  ['החרמון', 'ההר הגבוה, יש בו שלג', 35.8, 33.3, 'e'],
  ['ים המלח', 'המקום הנמוך בעולם', 35.48, 31.5, 'e'],
  ['מכתש רמון', 'בלב הנגב', 34.85, 30.6, 'under'],
];
const names = PLACES.map((p) => p[0]);

const points = (line: [number, number][]) => line.map(([lo, la]) => xy(lo, la).join(',')).join(' ');
/** Where a name starts from its place: [across, down, class]. */
const BESIDE = { w: [-3, 1.6, 'sm'], e: [3, 1.6, 'sm east'], under: [0, 6.4, 'sm under'] } as const;

/** The map, with marks on top: [place index, label]. */
function mapSVG(marks: [number, string][], labels = false) {
  // the Mediterranean: from Sinai along the coast up to Lebanon, closed along the west edge
  const rafah = BORDER.findIndex(([lo]) => lo === 34.25),
    sea = `${points([...SINAI, ...BORDER.slice(rafah), BORDER[0]!, ...LEBANON])} 40,-12 -30,-12 -30,90`;
  const dots = marks
    .map(([i, t]) => {
      const [x, y] = xy(PLACES[i]![2], PLACES[i]![3]);
      return `<circle cx="${x}" cy="${y}" r="3.4"/><text x="${x - 5}" y="${y + 1.6}">${t}</text>`;
    })
    .join('');
  const all = labels
    ? PLACES.map(([n, , lo, la, side]) => {
        const [x, y] = xy(lo, la),
          [across, down, cls] = BESIDE[side];
        return `<circle cx="${x}" cy="${y}" r="1.6"/><text x="${x + across}" y="${y + down}" class="${cls}">${n}</text>`;
      }).join('')
    : '';
  // green in the Galilee, sand in the Negev
  return `<svg class="ilmap${labels ? ' named' : ''}" viewBox="-22 -6 ${labels ? 112 : 92} 172" role="img" aria-label="מפת ישראל">
  <defs><linearGradient id="il-land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9dbb63"/><stop offset=".38" stop-color="#c9cc80"/><stop offset=".6" stop-color="#ecca82"/><stop offset="1" stop-color="#e2ac68"/></linearGradient></defs>
  <rect x="-22" y="-6" width="120" height="180" class="near"/><polygon points="${sea}" class="sea"/><polygon points="${points(GULF)}" class="sea"/>
  <polygon points="${points(BORDER)}" class="land" fill="url(#il-land)"/>
  <polyline points="${points(JORDAN)}" class="river"/><polygon points="${points(KINNERET)}" class="lake"/><polygon points="${points(DEAD_SEA)}" class="lake"/>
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
