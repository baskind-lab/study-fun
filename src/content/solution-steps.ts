/** Taking a sum apart, a step at a time, on the chalkboard: tens and ones, groups, jumps on a number line. The last step is the answer. */
/** 12345 → 12,345 */
export const n2 = (n: number) => n.toLocaleString('en-US');

/** A line of maths inside a Hebrew step. */
export const m = (t: string | number) => `<b class="eq">${typeof t === 'number' ? n2(t) : t}</b>`;
const dots = (n: number, cls = '') => `<i class="${cls}"></i>`.repeat(n);
/** Counters on the board: the first colour, the second, and ones taken away. */
const counters = (a: number, b = 0, gone = 0) =>
  `<span class="dots">${dots(a)}${dots(b, 'two')}${dots(gone, 'off')}</span>`;
/** Rows of counters: `rows` groups of `each`. */
const array = (rows: number, each: number) =>
  `<span class="dotrows">${`<span class="dots">${dots(each)}</span>`.repeat(rows)}</span>`;
/** A number line from `from`, jumping by each of `by`. */
function line(from: number, by: number[]) {
  const at = by.reduce((l, d) => [...l, l.at(-1)! + d], [from]),
    lo = Math.min(...at),
    span = Math.max(...at) - lo || 1,
    x = (n: number) => 22 + ((n - lo) / span) * 256;
  const jumps = by
    .map((d, i) => {
      const [a, b] = [x(at[i]!), x(at[i + 1]!)],
        up = 34 - Math.min(24, 8 + Math.abs(b - a) / 6);
      return `<path d="M${a} 40Q${(a + b) / 2} ${up - 10} ${b} 40"/><text x="${(a + b) / 2}" y="${up}">${d > 0 ? '+' : '−'}${Math.abs(d)}</text>`;
    })
    .join('');
  const marks = [...new Set(at)].map((n) => `<path d="M${x(n)} 36v8"/><text x="${x(n)}" y="58">${n}</text>`).join('');
  return `<svg class="nline" viewBox="0 0 300 62" aria-hidden="true"><path d="M8 40h284"/>${jumps}${marks}</svg>`;
}
/** The tens and hundreds of a number, biggest first: 247 → 200, 40, 7. */
const parts = (n: number) =>
  [...String(n)].map((d, i, all) => Number(d) * 10 ** (all.length - 1 - i)).filter((x) => x > 0);

function add(a: number, b: number): string[] {
  const [big, small] = a >= b ? [a, b] : [b, a],
    end = m(`${a} + ${b} = ${n2(a + b)}`);
  if (!small) return ['מוסיפים אפס – והמספר לא משתנה.', end];
  if (big + small <= 10) return ['סופרים את כל העיגולים:', `${counters(a, b)} ${end}`];
  if (small < 10) {
    const toTen = (10 - (big % 10)) % 10;
    if (toTen && toTen < small)
      return [
        `מתחילים מהמספר הגדול, ${m(big)}, ומשלימים לעשרת: ${m(`${big} + ${toTen} = ${big + toTen}`)}`,
        `מתוך ה־${small} נשאר להוסיף עוד ${m(small - toTen)}`,
        `${line(big, [toTen, small - toTen])} ${end}`,
      ];
    return [`מתחילים מהמספר הגדול, ${m(big)}, וקופצים קדימה ${m(small)}`, `${line(big, [small])} ${end}`];
  }
  const ps = parts(small),
    out = ps.length > 1 ? [`מפרקים את ${m(small)}: ${m(ps.map(n2).join(' + '))}`] : [];
  let at = big;
  for (const p of ps.slice(0, -1)) out.push(m(`${n2(at)} + ${n2(p)} = ${n2((at += p))}`));
  return [...out, `${line(big, ps)} ${m(`${n2(at)} + ${n2(ps.at(-1)!)} = ${n2(a + b)}`)}`];
}
function sub(a: number, b: number): string[] {
  const end = m(`${a} − ${b} = ${n2(a - b)}`);
  if (!b) return ['לא מורידים כלום – והמספר לא משתנה.', end];
  if (a <= 10) return [`מציירים ${m(a)} ומוחקים ${m(b)}. כמה נשארו?`, `${counters(a - b, 0, b)} ${end}`];
  if (a - b <= 10 && b >= 10)
    return [
      `המספרים קרובים: אפשר לספור כמה חסר מ־${m(b)} עד ${m(a)}`,
      a === b
        ? end
        : `${line(b, a - b > 10 - (b % 10) && b % 10 ? [10 - (b % 10), a - b - (10 - (b % 10))] : [a - b])} ${end}`,
    ];
  if (b < 10) {
    const toTen = a % 10;
    if (toTen && toTen < b)
      return [
        `יורדים קודם לעשרת: ${m(`${a} − ${toTen} = ${a - toTen}`)}`,
        `מתוך ה־${b} נשאר להוריד עוד ${m(b - toTen)}`,
        `${line(a, [-toTen, toTen - b])} ${end}`,
      ];
    return [`מתחילים מ־${m(a)} וקופצים אחורה ${m(b)}`, `${line(a, [-b])} ${end}`];
  }
  const ps = parts(b),
    out = ps.length > 1 ? [`מפרקים את ${m(b)}: ${m(ps.map(n2).join(' + '))}`] : [];
  let at = a;
  for (const p of ps.slice(0, -1)) out.push(m(`${n2(at)} − ${n2(p)} = ${n2((at -= p))}`));
  return [
    ...out,
    `${line(
      a,
      ps.map((p) => -p),
    )} ${m(`${n2(at)} − ${n2(ps.at(-1)!)} = ${n2(a - b)}`)}`,
  ];
}
function mul(a: number, b: number): string[] {
  const end = m(`${a} × ${b} = ${n2(a * b)}`);
  if (!a || !b) return ['אפס קבוצות, או קבוצות ריקות – אין כלום.', end];
  if (a === 1 || b === 1) return ['כפול 1 – המספר נשאר אותו מספר.', end];
  const round = [10, 100, 1000].find((k) => a === k || b === k);
  if (round)
    return [
      `כפול ${m(round)}: כותבים את המספר ומוסיפים ${round === 10 ? 'אפס אחד' : `${String(round).length - 1} אפסים`} בסוף`,
      end,
    ];
  if (a <= 10 && b <= 10) {
    const groups = `${m(`${a} × ${b}`)} זה ${m(a)} קבוצות של ${m(b)}:${array(a, b)}`;
    if (a === 2) return [groups, m(`${b} + ${b}`) + ' – כפול 2 זה פעמיים', end];
    if (a <= 5)
      return [
        groups,
        `קופצים ב־${b}: ${m(Array.from({ length: a }, (_, i) => (i + 1 < a ? b * (i + 1) : '?')).join(', '))}`,
        end,
      ];
    return [
      groups,
      `קודם 5 קבוצות: ${m(`5 × ${b} = ${5 * b}`)}`,
      `ועוד ${a - 5 === 1 ? 'קבוצה אחת' : `${a - 5} קבוצות`}: ${m(`${a - 5} × ${b} = ${(a - 5) * b}`)}`,
      m(`${5 * b} + ${(a - 5) * b} = ${a * b}`),
    ];
  }
  // a big number is taken apart: 72 × 8 = 70 × 8 + 2 × 8
  const [x, y] = parts(a).length > 1 && (parts(b).length === 1 || a <= b) ? [b, a] : [a, b],
    ps = parts(y);
  if (ps.length === 1) {
    const zeros = String(y).length - 1,
      d = y / 10 ** zeros;
    return [
      `קודם בלי האפסים: ${m(`${x} × ${d} = ${n2(x * d)}`)}`,
      `ועכשיו מחזירים ${zeros === 1 ? 'אפס אחד' : `${zeros} אפסים`}: ${end}`,
    ];
  }
  return [
    `מפרקים את ${m(y)}: ${m(ps.map(n2).join(' + '))}`,
    ...ps.map((p) => m(`${x} × ${n2(p)} = ${n2(x * p)}`)),
    `ומחברים: ${m(`${ps.map((p) => n2(x * p)).join(' + ')} = ${n2(a * b)}`)}`,
  ];
}
function div(a: number, b: number): string[] {
  const q = Math.floor(a / b),
    r = a % b,
    end = m(`${n2(a)} : ${b} = ${n2(q)}`) + (r ? ` שארית ${m(r)}` : '');
  if (b === 10) return ['לחלק ב־10: מורידים אפס אחד מהסוף', end];
  const how = [`שואלים: כמה פעמים ${m(b)} נכנס ב־${m(a)}?`];
  if (q <= 10) {
    how.push(`קופצים ב־${b}: ${m([...Array(q + (r ? 1 : 0)).keys()].map((i) => b * (i + 1)).join(', '))}`);
    if (r)
      how.push(
        `${m(b * (q + 1))} כבר גדול מדי, אז עוצרים ב־${m(`${q} × ${b} = ${q * b}`)}. ${m(`${a} − ${q * b} = ${r}`)} – זו השארית`,
      );
    return [...how, end];
  }
  let left = a;
  for (const p of parts(q)) {
    how.push(
      `${m(`${n2(p)} × ${b} = ${n2(p * b)}`)}${left - p * b ? `, ונשאר ${m(`${n2(left)} − ${n2(p * b)} = ${n2(left - p * b)}`)}` : ''}`,
    );
    left -= p * b;
  }
  return [...how, `${parts(q).length > 1 ? `מחברים: ${m(parts(q).map(n2).join(' + '))}. ` : ''}${end}`];
}
/** Decimals (or shekels and agorot): the same sum in tenths or hundredths. */
function decimals(a: string, op: string, b: string): string[] {
  const d = Math.max(...[a, b].map((x) => (x.split('.')[1] ?? '').length)),
    k = 10 ** d,
    name = d === 1 ? 'עשיריות' : 'מאיות',
    [x, y] = [Math.round(Number(a) * k), Math.round(Number(b) * k)],
    r = op === '+' ? x + y : x - y;
  return [
    `כותבים אחד מתחת לשני, נקודה מתחת לנקודה:<span class="col"><b>${a}</b><b>${op} ${b}</b></span>`,
    `חושבים כמו מספרים רגילים, ב${name}: ${m(`${x} ${op} ${y} = ${r}`)}`,
    `ומחזירים את הנקודה למקום: ${m((r / k).toFixed(d))}`,
  ];
}
const OPS: Record<string, (a: number, b: number) => string[]> = { '+': add, '−': sub, '×': mul, ':': div, '÷': div };
/** The places of a number's digits, from the right; and how one of each is said. */
export const PLACE = ['יחידות', 'עשרות', 'מאות', 'אלפים', 'עשרות אלפים', 'מאות אלפים'];
const SINGLE = ['יחידה אחת', 'עשרת אחת', 'מאה אחת', 'אלף אחד', 'עשרת אלפים', 'מאה אלף'];
export const inPlace = (digit: number, place: number) => (digit === 1 ? SINGLE[place]! : `${digit} ${PLACE[place]}`);
/** "3 tens and 5 ones". */
export const tensAndOnes = (n: number) =>
  `${inPlace(Math.floor(n / 10), 1)} ו${n % 10 === 1 ? '' : '־'}${inPlace(n % 10, 0)}`;
export const solve = (a: number, op: string, b: number) => OPS[op]!(a, b);

/** The steps for a sum as it is written on the screen, if it is one. */
export function ofSum(text: string): string[] | null {
  const t = text.replace(/\s+/g, ' ').trim(),
    N = '(\\d+)',
    at = (re: string) => new RegExp(`^${re}$`).exec(t)?.slice(1);
  let x = at(`${N} ([+−×:÷]) ${N} = \\?`);
  if (x) return solve(Number(x[0]), x[1]!, Number(x[2]));
  if ((x = at(`(\\d+\\.\\d+) ([+−]) (\\d+\\.\\d+) = \\?`))) return decimals(x[0]!, x[1]!, x[2]!);
  // multiplication (or brackets) comes first, then the rest
  if ((x = at(`${N} ([+−]) ${N} × ${N} = \\?`))) {
    const [a, , b, c] = x.map(Number) as [number, number, number, number];
    return [
      `קודם הכפל: ${m(`${b} × ${c} = ${b * c}`)}`,
      `עכשיו נשאר: ${m(`${a} ${x[1]} ${b * c}`)}`,
      ...solve(a, x[1]!, b * c),
    ];
  }
  if ((x = at(`${N} × ${N} \\+ ${N} = \\?`))) {
    const [a, b, c] = x.map(Number) as [number, number, number];
    return [`קודם הכפל: ${m(`${a} × ${b} = ${a * b}`)}`, ...add(a * b, c)];
  }
  if ((x = at(`\\(${N} \\+ ${N}\\) × ${N}`))) {
    const [a, b, c] = x.map(Number) as [number, number, number];
    return [`קודם מה שבסוגריים: ${m(`${a} + ${b} = ${a + b}`)}`, ...mul(a + b, c)];
  }
  // the missing number
  if ((x = at(`(?:${N}|\\?) \\+ (?:${N}|\\?) = ${N}`))) {
    const have = Number(x[0] ?? x[1]),
      all = Number(x[2]);
    return [`כמה צריך להוסיף ל־${m(have)} כדי להגיע ל־${m(all)}? זה כמו ${m(`${all} − ${have}`)}`, ...sub(all, have)];
  }
  if ((x = at(`${N} − \\? = ${N}`))) {
    const [a, r] = x.map(Number) as [number, number];
    return [`היו ${m(a)} ונשארו ${m(r)}. כמה הורידו? זה כמו ${m(`${a} − ${r}`)}`, ...sub(a, r)];
  }
  if ((x = at(`\\? × ${N} = ${N}`))) {
    const [b, all] = x.map(Number) as [number, number];
    return [`הפעולה ההפוכה לכפל היא חילוק: ${m(`${all} : ${b}`)}`, ...div(all, b)];
  }
  if ((x = at(`\\? : ${N} = ${N}`))) {
    const [b, r] = x.map(Number) as [number, number];
    return [`הפעולה ההפוכה לחילוק היא כפל: ${m(`${r} × ${b}`)}`, ...mul(r, b)];
  }
  if ((x = at(`${N}((?: \\+ ${N})+)(?: = \\?)?`)) && new Set(t.match(/\d+/g)).size === 1) {
    const b = Number(x[0]),
      a = t.match(/\d+/g)!.length;
    return [`כמה פעמים מופיע ${m(b)}? ${m(a)} פעמים. אז זה ${m(`${a} × ${b}`)}`, ...(t.includes('?') ? mul(a, b) : [])];
  }
  return null;
}

/** Numbers in order, small to big: which is the biggest is seen at once. */
export const inOrder = (ns: number[]) =>
  `מסדרים מהקטן לגדול: ${m(
    ns
      .toSorted((a, b) => a - b)
      .map(n2)
      .join(' &lt; '),
  )}`;
/** Counting in fives: 14 → 5, 10, 14. */
export const byFives = (n: number) =>
  m(
    [...Array(Math.floor(n / 5)).keys()]
      .map((i) => 5 * (i + 1))
      .concat(n % 5 ? n : [])
      .join(', '),
  );
/** Counting one by one: 1, 2, 3… */
export const oneByOne = (n: number) => m([...Array(n).keys()].map((i) => i + 1).join(', '));
/** Adding a few numbers, one after the other. */
export function chain(ns: number[]) {
  let at = ns[0]!;
  return ns.slice(1).map((n) => m(`${n2(at)} + ${n2(n)} = ${n2((at += n))}`));
}
/** A step as it is read aloud: signs become words. */
export const spoken = (step: string) =>
  step
    .replace(/<span[^>]*aria-label="([^"]*)"[\s\S]*?<\/span>/g, '$1')
    .replace(/<(svg|span)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]*>|&nbsp;/g, ' ')
    .replace(/(\d),(?=\d{3})/g, '$1')
    .replace(/ &lt; /g, ', ')
    .replace(/[+×−÷=](?=\s)|(?<=\s):(?=\s)/g, (c) => SAID[c]!)
    .replace(/\s+/g, ' ')
    .trim();
const SAID: Record<string, string> = {
  '+': 'ועוד',
  '×': 'כפול',
  '−': 'פחות',
  ':': 'לחלק ל',
  '÷': 'לחלק ל',
  '=': 'שווה',
};
