// @vitest-environment happy-dom
/** The rules every topic keeps, so a new one cannot be added half way. */
import { describe, expect, it } from 'vitest';

await import('./quiet-app.ts');
await (await import('../../src/content/knowledge.ts')).loadContent();
const { SUBJECTS, SUB } = await import('../../src/content/subjects.ts');
const { PART_OF } = await import('../../src/cabin/rooms.ts');
const { topicsFor } = await import('../../src/grades.ts');
const { G_, ask } = await import('../../src/content/games.ts');
const { ARC } = await import('../../src/arcade.ts');
const { reportOf } = await import('../../src/report.ts');
const { newPlayer } = await import('./player.ts');
const { TONES } = await import('../../src/cabin/drawings.ts');
const { GRADES } = await import('../../src/core.ts');

const all = SUBJECTS.flatMap((s) => s.topics.map((t) => [`${s.id}-${t.id}`, s, t] as const));

describe.each(all)('%s', (_, _s, t) => {
  it('has a name, an icon, and questions that exist', () => {
    expect(t.t.trim()).not.toBe('');
    expect(t.ic).not.toBe('');
    expect(t.g.length).toBeGreaterThan(0);
    expect(t.g.filter((g) => !G_[g])).toEqual([]);
  });
  it('is for real school stages', () => {
    const [a, b] = t.gr ?? [2, 5];
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBeLessThan(GRADES.length);
    expect(a).toBeLessThanOrEqual(b);
  });
  it.skipIf(t.mix || t.book)('explains before it practises', async () => {
    const page = document.createElement('div');
    document.body.append(page);
    t.learn!(page);
    for (let i = 0; i < 9 && !page.innerHTML; i++) await Promise.resolve(); // the pencil waits for its fonts
    expect(page.textContent.trim().length).toBeGreaterThan(20);
    page.remove();
  });
});

describe('fast games', () => {
  it.each(Object.entries(ARC))('%s: every question has answers to tap', (_, a) => {
    for (const [, , t] of all)
      for (const g of a.gens(t).filter((x) => x !== 'pairs'))
        for (const l of [1, 5, 10]) expect(ask(g, l).opts, g).toHaveLength(4);
  });
});

describe('subjects', () => {
  it('a Torah story once opened stays open in every later grade', () => {
    const seen = GRADES.map((_, gr) => topicsFor(SUB.tanakh!, gr).map((t) => t.id));
    for (const [i, ids] of seen.entries()) if (i) expect(ids).toEqual(expect.arrayContaining(seen[i - 1]!));
    expect(seen.at(-1)).toHaveLength(SUB.tanakh!.topics.length);
  });
  it('a kind of question is practised in one topic only', () => {
    const gs = all.filter(([, , t]) => !t.mix && !t.book).flatMap(([k, , t]) => t.g.map((g) => [k, g] as const));
    expect(gs.filter(([, g], i) => gs.findIndex(([, x]) => x === g) !== i)).toEqual([]);
  });
  it('ids can be part of an address (subject-topic), and none repeats', () => {
    const ids = all.map(([k]) => k);
    expect(new Set(ids).size).toBe(ids.length);
    for (const k of ids) expect(k).toMatch(/^[a-z]+-[a-z0-9]+$/);
  });
  it.each(SUBJECTS)('$t has its colours', (s) => expect(TONES[s.id]).toBeDefined());
  it('a board shown inside another sits in a real subject', () => {
    for (const [part, whole] of Object.entries(PART_OF)) expect([SUB[part], SUB[whole]]).not.toContain(undefined);
  });
  it('every stage has topics in at least five subjects', () => {
    for (const gr of GRADES.keys())
      expect(SUBJECTS.filter((s) => topicsFor(s, gr).length).length, GRADES[gr]).toBeGreaterThanOrEqual(5);
  });
  it('every kind of question has a Hebrew name in the parent report', () => {
    const p = newPlayer({ gs: Object.fromEntries(Object.keys(G_).map((g) => [g, { n: 6, ok: 6 }])) });
    const names = reportOf(p).subs.flatMap((r) => [...r.skills, ...r.rows].map(([n]) => n));
    expect(names.filter((n) => !/[א-ת]/.test(n))).toEqual([]);
  });
});

describe('a harder level asks something else', () => {
  const asked = (g: string, level: number) =>
    new Set(Array.from({ length: 300 }, (_, seed) => ask(g, level, seed * 7e6).q));
  it.each(['eden', 'exodus', 'sci_life', 'mol_isr', 'sci_elec', 'mol_gov'])('%s', (g) => {
    const [easy, hard] = [asked(g, 1), asked(g, 10)];
    expect([...hard].filter((q) => !easy.has(q)).length).toBeGreaterThanOrEqual(8);
  });
  it('English words: heard, then read, then translated', () => {
    expect(ask('ew_food', 1).q).toBe('מה שמעתם?');
    expect(ask('ew_food', 5).q).toBe('איך אומרים באנגלית?');
    expect(ask('ew_food', 10).q).toContain('<b>');
  });
});
