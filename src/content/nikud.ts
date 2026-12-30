/** Hebrew letters with their nikud: taking words apart, putting them together, and the mistakes people make in them. */
export const NIKUD = [
  ['ָ', 'קָמַץ', 'אָ'],
  ['ַ', 'פַּתָּח', 'אַ'],
  ['ֵ', 'צֵירֵי', 'אֵ'],
  ['ֶ', 'סֶגּוֹל', 'אֶ'],
  ['ִ', 'חִירִיק', 'אִ'],
  ['ֹ', 'חוֹלָם', 'אֹ'],
  ['ֻ', 'קֻבּוּץ', 'אֻ'],
  ['ְ', 'שְׁוָא', 'אְ'],
  ['ּ', 'דָּגֵשׁ', 'בּ'],
  ['ׁ', 'שִׁין יְמָנִית', 'שׁ'],
  ['ׂ', 'שִׂין שְׂמָאלִית', 'שׂ'],
];
export const stripN = (s: string) => s.replace(/[\u0591-\u05C7]/g, '');
const FINAL: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
/** Letters at the end of a word as they are inside one: ם is מ. */
export const plainEnds = (s: string) => s.replace(/[ךםןףץ]/g, (c) => FINAL[c]!);
export const normN = (s: string) => s.normalize('NFD');
const DG = '\u05BC',
  SIN = '\u05C2',
  HOLAM = '\u05B9',
  HIRIK = '\u05B4',
  KUBUTZ = '\u05BB',
  KAMATZ = '\u05B8',
  SHEVA = '\u05B0',
  PATACH = '\u05B7',
  TZERE = '\u05B5',
  SEGOL = '\u05B6';
const VNAME: Record<string, string> = { [KAMATZ]: 'קָמַץ', [PATACH]: 'פַּתָּח', [TZERE]: 'צֵירֵי', [SEGOL]: 'סֶגּוֹל' };
/** A letter with its nikud marks. */
export interface Glyph {
  b: string;
  m: string[];
}
/** Splits a nikud word into letters with their marks. */
export const parseW = (w: string) => {
  const o: Glyph[] = [];
  for (const ch of w.normalize('NFD')) {
    if (/[\u0591-\u05C7]/.test(ch) && o.length) o.at(-1)!.m.push(ch);
    else o.push({ b: ch, m: [] });
  }
  return o;
};
export const joinW = (cs: Glyph[]) =>
  cs
    .map((c) => c.b + c.m.join(''))
    .join('')
    .normalize('NFC');
/** Likely misspellings of a nikud word: sound-alike letters (L), vowels (V) or a missing ו or י (K). Adding one is no mistake: that is the full spelling. */
export function nikudMistakes(w: string) {
  const C = parseW(w),
    W = w.normalize('NFC'),
    res = new Map<string, { w: string; t: 'L' | 'V' | 'K'; why: string }>();
  const add = (x: Glyph[], t: 'L' | 'V' | 'K', why: string) => {
    const s = joinW(x);
    if (s !== W && !res.has(s)) res.set(s, { w: s, t, why });
  };
  const cl = () => C.map((c) => ({ b: c.b, m: [...c.m] }));
  C.forEach((c, i) => {
    const has = (m: string) => c.m.includes(m),
      opens = !i || C[i - 1]!.m.includes(SHEVA), // where ת takes a dagesh and ט does not
      last = i === C.length - 1,
      next = C[i + 1];
    const sw = (nb: string, fix?: (g: Glyph) => unknown) => {
      const x = cl();
      x[i]!.b = nb;
      fix?.(x[i]!);
      add(x, 'L', `שימו לב: כותבים ${c.b} ולא ${nb}`);
    };
    if (!last) {
      if (c.b === 'ח') sw('כ');
      if (c.b === 'כ' && !has(DG)) sw('ח');
      if (c.b === 'כ' && has(DG)) sw('ק', (x) => (x.m = x.m.filter((m) => m !== DG)));
      if (c.b === 'ק') sw('כ', (x) => x.m.push(DG));
      if (c.b === 'ט') sw('ת', (x) => opens && x.m.push(DG));
      if (c.b === 'ת') sw('ט', (x) => opens && (x.m = x.m.filter((m) => m !== DG)));
      if (c.b === 'א') sw('ע');
      if (c.b === 'ע') sw('א');
      if (c.b === 'ב' && !has(DG)) sw('ו');
      if (c.b === 'ו' && c.m.some((m) => /[\u05B0-\u05B8\u05BA\u05BB]/.test(m))) sw('ב');
      if (c.b === 'ס') sw('ש', (x) => x.m.push(SIN));
      if (c.b === 'ש' && has(SIN)) sw('ס', (x) => (x.m = x.m.filter((m) => m !== SIN)));
    }
    const vs = (a: string, b: string) => {
      if (has(a)) {
        const x = cl();
        x[i]!.m = x[i]!.m.map((m) => (m === a ? b : m));
        add(
          x,
          'V',
          last && a === PATACH
            ? `בסוף מילה כותבים מתחת ל־${c.b} פַּתָּח, ושומעים אותו לפניה (פתח גנובה)`
            : `שימו לב לניקוד: ${VNAME[a]} ולא ${VNAME[b]}`,
        );
      }
    };
    vs(KAMATZ, PATACH);
    vs(PATACH, KAMATZ);
    vs(TZERE, SEGOL);
    vs(SEGOL, TZERE);
    if (c.b === 'ו' && has(HOLAM) && i > 0) {
      const x = cl();
      x.splice(i, 1);
      x[i - 1]!.m.push(HOLAM);
      add(x, 'K', 'כאן כותבים חוֹלָם מָלֵא – וֹ');
    }
    if (c.b === 'ו' && c.m.length === 1 && has(DG) && i > 0) {
      const x = cl();
      x.splice(i, 1);
      x[i - 1]!.m.push(KUBUTZ);
      add(x, 'K', 'כאן כותבים שׁוּרוּק – וּ, ולא קֻבּוּץ');
    }
    if (has(HIRIK) && next && next.b === 'י' && !next.m.length) {
      const x = cl();
      x.splice(i + 1, 1);
      add(x, 'K', 'כאן צריך י אחרי החִירִיק');
    }
  });
  return [...res.values()];
}
