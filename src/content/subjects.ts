/**
 * The table of contents: every subject and its topics, in the order a child sees them.
 * A topic is defined once, in the module that holds its questions (its `TOPICS` export);
 * here it only takes its place. Adding a topic = defining it there + writing its id here.
 */
import { PART_OF } from '../cabin/rooms.ts';
import type { Subject, Topic, TopicsBy } from '../types.ts';
import { G_, TOPICS as base } from './games.ts';
import { grade2 } from './grade2.ts';
import { grade2Language } from './grade2-language.ts';
import { kTopic } from './knowledge.ts';
import { SCIENCE } from './science.ts';
import { HOMELAND } from './homeland.ts';
import { logicTopics } from './logic.ts';
import { TOPICS as young } from './early-years.ts';
import { TOPICS as hear } from './listening.ts';
import { TOPICS as reading } from './reading.ts';
import { TOPICS as spelling } from './spelling.ts';
import { TOPICS as pencil } from './letter-tracing.ts';
import { TOPICS as extra } from './word-problems.ts';
import { TOPICS as quick } from './mental-math.ts';
import { TOPICS as weighing } from './scales.ts';
import { TOPICS as building } from './tower.ts';
import { TOPICS as coding } from './coding.ts';
import { TOPICS as money } from './money.ts';
import { TOPICS as mathPlus } from './shapes-numbers-math.ts';
import { TOPICS as math34 } from './grades34-math.ts';
import { TOPICS as upper } from './grades34.ts';
import { TOPICS as upperLanguage } from './grades34-language.ts';
import { TOPICS as ilmap } from './israel-map.ts';
import { TOPICS as engWords } from './english-words.ts';
import { TOPICS as torah } from './torah.ts';
import { TOPICS as grammar } from './grammar.ts';
import { TOPICS as mathMore } from './places-cubes-math.ts';

/** Each subject: its look, and its topics by importance (kindergarten to grade 4; each child sees only its stage's part). */
const TOC: [Omit<Subject, 'topics'>, order: string][] = [
  [
    { id: 'math', t: 'מתמטיקה', ic: '🔢', c: '#3fa7ff' },
    'kcount kmore kten kadd kscale ktower kshape where addsub numbers balance tower quick mul story shapes meas frac big muldiv divr unknown scalemul towermul mul2 frac2 dec neg area units word2 angles data cubes vol prime gem',
  ],
  [{ id: 'time', t: 'זמן', ic: '⏰', c: '#0ea5e9' }, 'clock cal'],
  [{ id: 'fin', t: 'חינוך פיננסי', ic: '💰', c: '#eab308' }, 'money smart'],
  [
    { id: 'heb', t: 'שפה', ic: '📝', c: '#ff6fae' },
    'letters ksound ksyl kwrite khear ksay kpaint comp write kscript dict sentence gram verbs howmany pos make link compx roots plain',
  ],
  [
    { id: 'eng', t: 'אנגלית', ic: '🔠', c: '#22c55e' },
    'abc khear vocab colors wfood wfamily wclothes wverbs wcity wnature esay ephon esent',
  ],
  [
    { id: 'tanakh', t: 'תורה', ic: '📜', c: '#f59e0b' },
    'creation eden noah babel abraham rivka jacob joseph egypt moses exodus',
  ],
  [
    { id: 'sci', t: 'מדע', ic: '🔬', c: '#14b8a6' },
    'kani kbody kweather kfood ani plant body eat grow life water mat sky env sys adapt matmix energy elec space',
  ],
  [
    { id: 'mol', t: 'מולדת', ic: '🗺️', c: '#ef4444' },
    'kfam khelp kroad khol isr ilmap map hol fam road class beny world regions state town water2 past gov people',
  ],
  [{ id: 'logic', t: 'חשיבה', ic: '🧠', c: '#8b5cf6' }, 'odd kcode code pattern sym sudoku'],
];

/** Every module's topics, by subject. */
const POOL: TopicsBy[] = [
  base,
  spelling,
  grade2(G_),
  grade2Language(G_),
  { sci: SCIENCE.map((k) => kTopic('sci', k, G_)), mol: HOMELAND.map((k) => kTopic('mol', k, G_)) },
  { logic: logicTopics(G_) },
  young,
  hear,
  reading,
  pencil,
  extra,
  quick,
  money,
  mathPlus,
  math34,
  upper,
  upperLanguage,
  ilmap,
  engWords,
  torah,
  mathMore,
  weighing,
  building,
  coding,
  grammar,
];

/** Put a subject's topics in the order of its list; a topic missing from the list, or listed twice, stops the build. */
function ordered(id: string, order: string): Topic[] {
  const all = POOL.flatMap((p) => p[id] ?? []),
    ids = order.split(' ');
  const byId = new Map(all.map((t) => [t.id, t]));
  const bad = [
    ...all.filter((t) => !ids.includes(t.id)).map((t) => `${t.id} is not in the list`),
    ...ids.filter((x) => !byId.has(x)).map((x) => `${x} is listed but not defined`),
    ...ids.filter((x, i) => ids.indexOf(x) !== i).map((x) => `${x} is listed twice`),
    ...all.filter((t, i) => all.findIndex((u) => u.id === t.id) !== i).map((t) => `${t.id} is defined twice`),
  ];
  if (bad.length) throw new Error(`${id}: ${bad.join(', ')}`);
  return ids.map((x) => byId.get(x)!);
}

export const SUBJECTS: Subject[] = TOC.map(([s, order]) => {
  const topics = ordered(s.id, order);
  return {
    ...s,
    topics: [
      ...topics,
      // a board inside another has one round of all its topics (for the child's stage, see round.ts)
      ...(s.id in PART_OF
        ? [{ id: 'mix', t: 'הכול מעורבב', ic: '🎲', mix: true, g: [...new Set(topics.flatMap((t) => t.g))] }]
        : []),
    ],
  };
});
export const SUB: Record<string, Subject> = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));
