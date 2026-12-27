// @vitest-environment happy-dom
/** A sum inside a Hebrew sentence is read from left to right only when it is marked (class "eq"): without it "15 − 8 = 7" is drawn backwards. */
import { expect, it } from 'vitest';

await import('./quiet-app.ts');
const { newPlayer } = await import('./player.ts');
const { loadContent } = await import('../../src/content/knowledge.ts');
await loadContent();
const { G_, ask } = await import('../../src/content/games.ts');
const { explain } = await import('../../src/content/explain.ts');
const { SUBJECTS } = await import('../../src/content/subjects.ts');

/** The sums in this markup that would be drawn backwards: not marked, or marked with Hebrew words in them. */
function backwards(html: string) {
  const el = document.createElement('div');
  el.innerHTML = html;
  for (const words of el.querySelectorAll('[dir="rtl"], svg')) words.remove();
  for (const fraction of el.querySelectorAll('.fr')) fraction.replaceWith('1');
  const found: string[] = [];
  for (const marked of el.querySelectorAll('.eq, .col, [dir="ltr"]')) {
    if (/\d.*[א-ת]|[א-ת].*\d/.test(marked.textContent)) found.push(marked.textContent);
    marked.replaceWith('|');
  }
  const sums = el.textContent.matchAll(/[\d?]+ ?[-−–+×÷:=<>→] ?[\d?]+/g);
  return [...found, ...Array.from(sums, ([sum]) => sum)];
}

it('in the lessons', () => {
  const found = new Set<string>();
  for (const gr of [0, 1, 2, 3, 4, 5]) {
    newPlayer({ gr });
    for (const s of SUBJECTS)
      for (const t of s.topics) {
        document.body.innerHTML = '<div id="lp"></div>';
        const page = document.getElementById('lp')!;
        t.learn?.(page);
        for (const sum of backwards(page.innerHTML)) found.add(`${s.id}-${t.id}: ${sum}`);
      }
  }
  expect([...found]).toEqual([]);
});
it.each(Object.keys(G_))('in the questions, the answers and the ways to solve: %s', (id) => {
  newPlayer();
  for (const level of [1, 3, 5, 7, 10])
    for (let i = 0; i < 10; i++) {
      const q = ask(id, level),
        // as Options.svelte draws them
        answers = (q.opts ?? []).map((o) => o.h ?? (o.w || o.emo ? '' : `<span class="eq">${o.l}</span>`));
      for (const text of [q.q, q.html ?? '', ...answers, ...explain(q)]) expect(backwards(text), text).toEqual([]);
    }
});
