// @vitest-environment happy-dom
/**
 * Content check for every subject: each question has one right answer, math is computed right,
 * Hebrew nikud follows the spelling rules, English words are real words, emoji draw on phones.
 * `npm run content` prints the same checks as a readable report (plus words pointed two ways).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import ENGLISH from 'an-array-of-english-words' with { type: 'json' };
import { checkWord, textFiles, words } from '../../tools/nikud-check.ts';
import type { Question } from '../../src/types.ts';

await import('./quiet-app.ts');
const { BANK, loadContent } = await import('../../src/content/knowledge.ts');
await loadContent();
const { G_, STATEFUL, ask } = await import('../../src/content/games.ts');
const { ABC, COLORS, NUMS, TEXTS, VOCAB, WORDS } = await import('../../src/content/word-banks.ts');
const { STORIES } = await import('../../src/content/torah.ts');

const RUNS = Number(process.env.QUESTIONS ?? 50); // many more once a week
/** Games that show misspelled or half words on purpose ("which is spelled right?", "which letter is missing?"). */
const ON_PURPOSE = new Set(['spell', 'missing', 'ksyl']);
const DICT = new Set(ENGLISH);

const strip = (h: string) => h.replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;|&#\d+;/g, ' ');
const textOf = (q: Question) =>
  strip([q.q, q.html ?? '', q.say ?? '', ...(q.opts ?? []).map((o) => `${o.l ?? ''} ${o.h ?? ''}`)].join(' '));
const plain = (t: string) => t.replace(/[\u0591-\u05C7]/g, '');
const nikudErrors = (t: string) => words(t).flatMap(checkWord);
const notEnglish = (t: string) =>
  (t.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? []).filter((w) => w.length > 1 && !DICT.has(w));
/** An expression as shown on screen ("34 + 7 × 2"), worked out: × and ÷ before + and −. */
const calc = (e: string): number =>
  e
    .replace(/[−–]/g, '-')
    .replace(/\s|[()]/g, '')
    .split(/(?=[+-])/)
    .reduce((sum, term) => {
      const [first = '', ...rest] = term.split(/(?=[×÷:])/);
      return (
        sum + rest.reduce((v, f) => (f[0] === '×' ? v * +f.slice(1) : v / +f.slice(1)), Number(first.replace('+', '')))
      );
    }, 0);

describe.each(Object.keys(G_))('questions: %s', (id) => {
  const qs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((l) => Array.from({ length: RUNS }, () => ask(id, l)));
  it('the same seed builds the same question (the mistakes notebook keeps only the seed)', () => {
    if (!STATEFUL.has(id))
      for (const l of [1, 5, 10]) expect(JSON.stringify(ask(id, l, 7 * l))).toBe(JSON.stringify(ask(id, l, 7 * l)));
  });
  it('multiple choice always offers 4 answers', () => {
    for (const q of qs) if (q.opts) expect(q.opts.length, JSON.stringify(q)).toBe(4);
  });
  it('every answer shows something', () => {
    for (const q of qs) for (const o of q.opts ?? []) expect(String(o.h ?? o.l ?? '').trim(), q.q).not.toBe('');
  });
  it('exactly one right answer, no repeated options', () => {
    for (const q of qs) {
      if (!q.opts) continue;
      expect(
        q.opts.filter((o) => o.v === q.ans),
        JSON.stringify(q),
      ).toHaveLength(1);
      const keys = q.opts.map((o) => JSON.stringify(o.v));
      expect(new Set(keys).size, JSON.stringify(q)).toBe(keys.length);
    }
  });
  it('no broken text (undefined, NaN, [object …])', () => {
    for (const q of qs) expect(textOf(q)).not.toMatch(/undefined|NaN|\[object|null\b/);
  });
  it('math is computed right', () => {
    for (const q of qs) {
      const m = strip(q.html ?? '').match(/^\s*([\d\s+×−\-–÷:]+?)\s*=\s*\?\s*$/);
      if (m && typeof q.ans === 'number') expect(calc(m[1]!), q.html).toBe(q.ans);
    }
  });
  it('every sum in the worked solution is true', () => {
    for (const q of qs)
      for (const step of (q.how ?? []).map(strip))
        for (const [, sum, is] of step.matchAll(
          /(?<![\d.,+×:−(]\s?)(\d[\d,]*(?: [+×:−] \d[\d,]*)+) = (\d[\d,]*)(?! שארית| [+×:−]|[.\d])/g,
        ))
          expect(calc(sum!.replaceAll(',', '')), step).toBe(calc(is!.replaceAll(',', '')));
  });
  it('the biggest, the smallest and the nearest really are', () => {
    for (const q of qs) {
      const values = (q.opts ?? []).map((o) => Number(o.v)),
        about = strip(q.html ?? '').match(/^(.*) ≈ \?/);
      if (values.some(Number.isNaN) || !values.length) continue;
      if (/מספר הכי גדול|הכי חמה/.test(plain(q.q))) expect(Number(q.ans), q.q).toBe(Math.max(...values));
      if (/מספר הכי קטן|הכי קרה/.test(plain(q.q))) expect(Number(q.ans), q.q).toBe(Math.min(...values));
      const far = (v: number) => Math.abs(v - calc(about![1]!));
      if (about) expect(values.toSorted((a, b) => far(a) - far(b))[0], about[1]).toBe(q.ans);
    }
  });
  it.skipIf(ON_PURPOSE.has(id))('the options differ also for a child who reads without nikud', () => {
    for (const q of qs) {
      const shown = (q.opts ?? []).map((o) => plain(String(o.h ?? o.l)));
      expect(new Set(shown).size, shown.join(' | ')).toBe(shown.length);
    }
  });
  it.skipIf(ON_PURPOSE.has(id))('Hebrew nikud is spelled right', () => {
    for (const q of qs) expect(nikudErrors(textOf(q)), textOf(q)).toEqual([]);
  });
  it('picture options are single emoji that phones can draw', () => {
    for (const q of qs) for (const o of q.opts ?? []) if (o.emo) expect(String(o.l), id).toMatch(/^\p{RGI_Emoji}$/v);
  });
  it('English words are real words', () => {
    for (const q of qs) {
      const en = [q.lang === 'en' ? (q.say ?? '') : '', ...(q.opts ?? []).filter((o) => o.en).map((o) => String(o.l))];
      expect(notEnglish(en.join(' '))).toEqual([]);
    }
  });
});

it('a round of ten never runs out of questions: every story and question bank holds at least ten', () => {
  const banks = [
    ...Object.entries(BANK).flatMap(([k, { asks, deep }]) => [
      [k, asks] as const,
      [`${k} (deep)`, deep ?? asks] as const,
    ]),
    ...Object.entries(STORIES).flatMap(([k, { q, deep }]) => [[k, q] as const, [`${k} (deep)`, deep] as const]),
  ];
  expect(banks.length).toBeGreaterThan(30);
  const texts = (b: readonly (readonly unknown[])[]) => new Set(b.map((x) => `${x[0]}${x[1]}${x[2]}`)).size;
  expect(banks.filter(([, b]) => texts(b) < 10).map(([k, b]) => `${k}: ${texts(b)}`)).toEqual([]);
});

describe('word lists', () => {
  it('English ABC, words, colors and numbers are spelled right', () => {
    const all = [...ABC.map((a) => a[1]), ...VOCAB.map((v) => v[0]), ...COLORS.map((c) => c[0]), ...NUMS];
    expect(all.flatMap((w) => notEnglish(w.replace(/-/g, ' ')))).toEqual([]);
  });
  it('each ABC word starts with its letter', () => {
    for (const [L, w] of ABC) expect(w[0]!.toUpperCase()).toBe(L);
  });
  it('each Hebrew picture word starts with its letter', () => {
    for (const [, w, L] of WORDS) expect(plain(w)[0]).toBe(L);
  });
  it('every picture is one emoji that phones can draw', () => {
    const pics = [...ABC.map((a) => a[2]), ...VOCAB.map((v) => v[2]), ...WORDS.map((w) => w[0])];
    for (const e of pics) expect(e, e).toMatch(/^\p{RGI_Emoji}$/v);
  });
  it('reading questions: the answer is not also listed as wrong', () => {
    const quizzes = [...TEXTS.flatMap((t) => t[1]), ...Object.values(STORIES).flatMap((s) => [...s.q, ...s.deep])];
    for (const [q, ans, wrong] of quizzes) {
      expect(wrong, q).not.toContain(ans);
      expect(new Set(wrong).size, q).toBe(wrong.length);
    }
  });
});

describe('all Hebrew text in the site', () => {
  it.each(textFiles())('%s: nikud is spelled right', (f) => {
    expect(nikudErrors(readFileSync(f, 'utf8'))).toEqual([]);
  });
});
