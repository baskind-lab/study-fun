// @vitest-environment happy-dom
/** 🔍 Finding a topic: by its name, a few letters, another word for it, or what its cards tell. */
import { describe, expect, it } from 'vitest';

await import('./quiet-app.ts');
await (await import('../../src/content/knowledge.ts')).loadContent();
const { search } = await import('../../src/search.ts');
const { SUBJECTS } = await import('../../src/content/subjects.ts');

const ids = (q: string, gr = 3) => search(q, gr).mine.map(([s, t]) => `${s.id}-${t.id}`);

describe('search', () => {
  it.each([
    ['כפל', 'math-mul'],
    ['שעון', 'time-clock'],
    ['פלוס', 'math-addsub'],
    ['עודף', 'fin-money'],
    ['צבעים באנגלית', 'eng-colors'],
    ['נח', 'tanakh-noah'],
    ['מפה', 'mol-map'],
    ['סודוקו', 'logic-sudoku'],
  ])('%s → %s', (q, id) => expect(ids(q).slice(0, 3)).toContain(id));
  it('does not mind nikud, final letters, a leading ה, or only the beginning', () => {
    expect(ids('כֶּפֶל')).toEqual(ids('כפל'));
    expect(ids('חשב')).toContain('math-quick');
    expect(ids('חיות')).toContain('sci-ani');
  });
  it('the best fit comes first: a whole word before a beginning, a name before what a card tells', () => {
    expect(ids('שעון')[0]).toBe('time-clock');
    expect(ids('חיבור')[0]).toBe('math-addsub');
    expect(ids('חיבור')).not.toContain('time-clock');
    expect(ids('הכפל')).toContain('math-mul'); // a leading ה in the question…
    expect(ids('בריאה')).toContain('tanakh-creation'); // …or in the name
  });
  it('a letter in the middle is not a leading one, and a short word has none', () => {
    const top = (q: string) => search(q, 3).mine.map(([, t]) => t.t);
    expect(top('יבור')).not.toContain('חיבור וחיסור'); // ח is not a leading letter
    expect(top('וחיסור')).toContain('חיבור וחיסור');
    expect(top('חיסור')).toContain('חיבור וחיסור');
  });
  it('nothing comes twice: a topic is of the child’s stage or of another', () => {
    const { mine, others } = search('חיבור', 3);
    expect(mine.length * others.length).toBeGreaterThan(0);
    expect(mine.filter((x) => others.some(([, t]) => t === x[1]))).toEqual([]);
  });
  it('every word must fit, and the mixed practice is never offered', () => {
    expect(ids('כפל קשקושבלבוש')).toEqual([]);
    for (const [, t] of Object.values(search('תרגול')).flat()) expect(t.mix).toBeFalsy();
  });
  it('a topic of another grade is offered apart', () => {
    const { mine, others } = search('גימטרייה', 1);
    expect(mine).toEqual([]);
    expect(others.map(([, t]) => t.id)).toContain('gem');
  });
  it('finds every topic by its own name', () => {
    for (const s of SUBJECTS)
      for (const t of s.topics.filter((x) => !x.mix)) {
        const { mine, others } = search(t.t);
        expect(
          [...mine, ...others].map(([, x]) => x.id),
          t.t,
        ).toContain(t.id);
      }
  });
  it('nonsense and an empty box find nothing', () => {
    for (const q of ['', '  ', 'קשקושבלבוש', '!!']) expect(search(q)).toEqual({ mine: [], others: [] });
  });
});
