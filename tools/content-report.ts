/**
 * `npm run content`: a proofreading report for all the site's Hebrew.
 * 1. Spelling errors in nikud (the same rules the tests enforce).
 * 2. Words written with two or more different nikud: often fine (סֵפֶר / סִפֵּר) but worth a look.
 */
import { readFileSync } from 'node:fs';
import { bare, checkWord, textFiles, words } from './nikud-check.ts';

const files = textFiles();
const problems = new Set<string>();
const forms = new Map<string, Map<string, Set<string>>>();

for (const f of files)
  for (const w of words(readFileSync(f, 'utf8'))) {
    for (const p of checkWord(w)) problems.add(`${p.level === 'error' ? '❌' : '⚠️'} ${w}  ${p.msg}  (${f})`);
    if (!/[\u05B0-\u05BC]/.test(w) || bare(w).length < 2) continue;
    const byForm = forms.get(bare(w)) ?? new Map<string, Set<string>>();
    forms.set(bare(w), byForm.set(w, (byForm.get(w) ?? new Set()).add(f)));
  }

console.log(`\n== שגיאות ניקוד (${problems.size}) ==`);
for (const p of [...problems].toSorted()) console.log(p);

const twoWays = [...forms].filter(([, v]) => v.size > 1);
console.log(`\n== אותה מילה בניקוד שונה (${twoWays.length}) – לבדוק שכל צורה נכונה בהקשר שלה ==`);
for (const [b, v] of twoWays)
  console.log(`${b}: ${[...v].map(([w, fs]) => `${w} (${[...fs].join(', ')})`).join('  |  ')}`);
console.log(`\nנבדקו ${forms.size} מילים מנוקדות ב־${files.length} קבצים.`);
