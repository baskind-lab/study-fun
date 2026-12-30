import { numOpts, one, pick, rnd, shuffle } from '../util.ts';
import { confetti, gx } from '../core.ts';
import { sNo, sOk, tone } from '../sounds.ts';
import { G_ } from './games.ts';
import { L_ } from './learn-pages.ts';
import type { QGen, TopicsBy } from '../types.ts';
import { chain, m, m as eqm, solve } from './solution-steps.ts';

/** [emoji, Hebrew name] and, once priced, [emoji, name, price]. */
type Item = readonly [emoji: string, name: string];
type Priced = readonly [emoji: string, name: string, price: number];

/* Money & shopping (math): prices, change, what can I afford, counting and exchanging money. */
const ITEMS: Item[] = [
  ['🍦', 'גלידה'],
  ['🧃', 'מיץ'],
  ['🍫', 'שוקולד'],
  ['📒', 'מחברת'],
  ['✏️', 'עיפרון'],
  ['🧸', 'דובי'],
  ['⚽', 'כדור'],
  ['🍎', 'תפוח'],
  ['🥐', 'מאפה'],
  ['🎈', 'בלון'],
  ['🪀', 'יו־יו'],
  ['📚', 'ספר'],
  ['🧁', 'קאפקייק'],
  ['🖍️', 'צבעים'],
  ['🍭', 'סוכרייה'],
  ['🎨', 'ערכת ציור'],
];
/** With "the": of two words, it goes on the second (עֶרְכַּת הַצִּיּוּר). */
const the = (name: string) => name.replace(/(\S+)$/, 'ה$1');
const sh = (n: number) => `<span class="eq">${n} ₪</span>`;
const DENOMS = [200, 100, 50, 20, 10, 5, 2, 1];
/** A coin (under 20 ₪) or a bank note, as HTML. */
const isBill = (v: number) => v >= 20;
/** The look of a coin or a note (its classes), and what is written on it. */
export const moneyClass = (v: number) => (isBill(v) ? `bill b${v}` : `coin c${v}`);
export const moneyFace = (v: number) => `<i>${v}</i>${isBill(v) ? ' ₪' : ''}`;
const moneyEl = (v: number, tag = 'span', attrs = '') =>
  `<${tag} class="${moneyClass(v)}" ${attrs}>${moneyFace(v)}</${tag}>`;
const cash = (list: (number | '?')[]) =>
  `<div class="cash">${list.map((v) => (v === '?' ? '<span class="coin cq"><i>?</i></span>' : moneyEl(v))).join('')}</div>`;
const priced = (l: number, n = 1): Priced[] =>
  pick(ITEMS, n).map((it) => [it[0], it[1], l === 1 ? rnd(1, 10) : l === 2 ? rnd(5, 30) : rnd(10, 45)] as const);
function shopScene(items: readonly Priced[], extra = '') {
  return `<div class="shop"><div class="awning"></div><div class="stall">החנות</div>
  <div class="shelf">${items.map((it, i) => `<div class="item" style="animation-delay:${0.2 + i * 0.18}s"><span>${it[0]}</span><b class="tag">${sh(it[2])}</b></div>`).join('')}</div>
  <div class="kid">🧒</div>${extra}</div>`;
}
const names = (its: readonly Priced[]) => its.map((x) => x[1]).join(' ו');
const total = (its: readonly Priced[]) => its.reduce((a, x) => a + x[2], 0);
const shekels = (s: number) => numOpts(s, 4, 1).map((o) => ({ v: o.v, l: `${o.v} ₪` }));

const MONEY_GENS: Record<string, QGen> = {
  mTotal: (l) => {
    let its: Priced[];
    do {
      its = priced(l, l === 3 ? 3 : 2);
    } while (l === 3 && total(its) > 100);
    const s = total(its);
    return {
      q: `כמה צריך לשלם על ${names(its)}?`,
      html: shopScene(its),
      opts: shekels(s),
      ans: s,
      how: [
        'מחברים את המחירים.',
        ...(its.length === 2 ? solve(its[0]![2], '+', its[1]![2]) : chain(its.map((x) => x[2]))),
      ],
    };
  },
  mChange: (l) => {
    let pay: number;
    let its: Priced[];
    if (l === 1) {
      pay = one([10, 20]);
      its = [[...one(ITEMS), rnd(1, pay - 1)]];
    } else if (l === 2) {
      pay = 50;
      its = [[...one(ITEMS), rnd(5, 45)]];
    } else {
      pay = 100;
      do {
        its = priced(3, 2);
      } while (total(its) >= 100);
    }
    const ch = pay - total(its);
    return {
      q: `יש לך ${pay} ₪. קנית ${names(its)}. כמה עודף ${gx('תקבל', 'תקבלי')}?`,
      html: shopScene(its, `<div class="payanim">${cash([pay])}</div>`),
      opts: numOpts(ch, 4, 0).map((o) => ({ v: o.v, l: `${o.v} ₪` })),
      ans: ch,
      how: [
        ...(its.length > 1 ? [`כמה עלה הכול? ${m(`${its.map((x) => x[2]).join(' + ')} = ${total(its)}`)}`] : []),
        'עודף – מה שנשאר אחרי שמשלמים. מחסרים.',
        ...solve(pay, '−', total(its)),
      ],
    };
  },
  mAfford: (l) => {
    const m = l === 1 ? 10 : l === 2 ? one([20, 30]) : one([40, 50]);
    const its = pick(ITEMS, 4);
    const ok = rnd(Math.max(1, Math.floor(m / 3)), m);
    const P = [ok, ...its.slice(1).map(() => rnd(m + 1, m + (l === 1 ? 10 : 25)))];
    const all = its.map((it, i): Priced => [it[0], it[1], P[i]!]);
    return {
      q: `יש לך ${m} ₪. מה אפשר לקנות?`,
      html: `<div class="center">${cash(breakDown(m))}</div>`,
      opts: shuffle(all).map((x) => ({ v: x[1], l: `${x[0]} ${x[1]} – ${x[2]} ₪`, w: 1 })),
      ans: its[0]![1],
      how: [`מחפשים מחיר שהוא ${eqm(m)} ₪ או פחות`, `${its[0]![0]} ${its[0]![1]} – ${eqm(ok)} ₪`],
    };
  },
  mCount: (l) => {
    const D = l === 1 ? [1, 2, 5, 10] : l === 2 ? [1, 2, 5, 10, 20, 50] : [1, 2, 5, 10, 20, 50, 100];
    const max = [20, 60, 150][l - 1]!;
    let list: number[];
    let s: number;
    do {
      list = Array.from({ length: rnd(2, l === 1 ? 4 : 6) }, () => one(D)).toSorted((a, b) => b - a);
      s = list.reduce((a, b) => a + b, 0);
    } while (s > max);
    return {
      q: 'כמה כסף יש כאן?',
      html: cash(list),
      opts: shekels(s),
      ans: s,
      how: ['מתחילים מהגדולים, ומוסיפים כל פעם עוד אחד.', ...chain(list)],
    };
  },
  mExchange: (l) => {
    const P = (
      [
        [
          [10, 1],
          [10, 2],
          [10, 5],
          [20, 10],
          [5, 1],
        ],
        [
          [20, 2],
          [50, 10],
          [50, 5],
          [20, 5],
          [100, 50],
        ],
        [
          [100, 20],
          [100, 10],
          [100, 5],
          [200, 50],
          [200, 100],
          [50, 2],
        ],
      ] as [big: number, small: number][][]
    )[l - 1]!;
    const [b, s] = one(P);
    const n = b / s;
    const what = s >= 20 ? `שטרות של ${s} ₪` : `מטבעות של ${s} ₪`;
    return {
      q: `פורטים ${b} ₪ ל${what}. כמה ${s >= 20 ? 'שטרות' : 'מטבעות'} נקבל?`,
      html: `<div class="xchg">${cash([b])}<span class="arrow">⬅️</span>${cash([s, '?'])}</div>`,
      opts: numOpts(n, 4, 1),
      ans: n,
      how: [`כמה פעמים ${m(s)} נכנס ב־${m(b)}?`, ...solve(b, ':', s).slice(1)],
    };
  },
  mPay: (l) => {
    const it = one(ITEMS),
      price = l === 1 ? rnd(3, 15) : l === 2 ? rnd(11, 40) : rnd(25, 90);
    return {
      type: 'pay',
      q: `שלמו בדיוק ${price} ₪ על ${the(it[1])}`,
      html: shopScene([[it[0], it[1], price]]),
      price,
      ans: price,
      how: [
        'מתחילים מהמטבע או השטר הגדול ביותר שלא עובר את המחיר, וממשיכים כך.',
        m(
          breakDown(price)
            .filter((d) => d <= 50)
            .join(' + '),
        ),
      ],
      denoms: l === 1 ? [1, 2, 5, 10] : l === 2 ? [1, 2, 5, 10, 20] : [1, 2, 5, 10, 20, 50],
    };
  },
};
Object.assign(G_, MONEY_GENS);

/** Smallest set of coins and notes for an amount. */
function breakDown(n: number) {
  const o: number[] = [];
  for (const d of DENOMS)
    while (n >= d) {
      o.push(d);
      n -= d;
    }
  return o;
}
/** Learn page: the coins and notes, change, exchange, and a "fill the purse" mini game. */
L_.money = (el) => {
  let paid: number[] = [];
  let target = rnd(12, 87);
  const draw = (msg = '') => {
    const tot = paid.reduce((a, b) => a + b, 0);
    el.innerHTML = `<div class="tip">💰 <b>הכסף שלנו</b>: מטבעות של 1, 2, 5 ו־10 ₪ ושטרות של 20, 50, 100 ו־200 ₪.</div>${cash([1, 2, 5, 10, 20, 50, 100, 200])}
  <div class="tip">🧾 <b>עודף</b> = כמה ששילמנו פחות כמה שעלה. דוגמה: שילמנו 20 ₪ על גלידה של 12 ₪ ← העודף: <span class="eq">20 − 12 = 8 ₪</span>.<br>🔁 <b>פריטה</b> = מחליפים כסף גדול בכסף קטן באותו סכום: שטר של 50 ₪ = 5 מטבעות של 10 ₪.</div>
  <h3>👛 משחק הארנק – שימו בארנק בדיוק <span class="eq">${target} ₪</span></h3>
  <div class="purse">${[1, 2, 5, 10, 20, 50].map((v) => moneyEl(v, 'button', `data-add="${v}"`)).join('')}</div>
  <div class="counter">${paid.length ? paid.map((v, i) => moneyEl(v, 'button', `data-rm="${i}"`)).join('') : '<span class="ph">לחצו על כסף כדי להכניס לארנק</span>'}</div>
  <div class="q">בארנק: <b class="eq">${tot} ₪</b> ${msg}</div>
  <div class="center"><button class="btn2" data-chk>✔ בדיקה</button><button class="btn2 alt" data-new>🎯 סכום חדש</button></div>`;
    el.querySelectorAll<HTMLElement>('[data-add]').forEach(
      (b) =>
        (b.onclick = () => {
          paid.push(Number(b.dataset.add));
          paid.sort((a, b) => b - a);
          tone([[900, 0.05]]);
          draw();
        }),
    );
    el.querySelectorAll<HTMLElement>('[data-rm]').forEach(
      (b) =>
        (b.onclick = () => {
          paid.splice(Number(b.dataset.rm), 1);
          draw();
        }),
    );
    el.querySelector<HTMLElement>('[data-chk]')!.onclick = () => {
      if (tot === target) {
        sOk();
        confetti(20);
        draw('🎉 בדיוק!');
      } else {
        sNo();
        draw(tot > target ? '😮 יותר מדי' : '🤏 חסר עוד ' + (target - tot) + ' ₪');
      }
    };
    el.querySelector<HTMLElement>('[data-new]')!.onclick = () => {
      paid = [];
      target = rnd(12, 87);
      draw();
    };
  };
  draw();
};

export const TOPICS: TopicsBy = {
  fin: [
    {
      id: 'money',
      t: 'כסף וקניות',
      ic: '🛒',
      d: 'מחירים, עודף ופריטה',
      learn: L_.money,
      g: ['mTotal', 'mChange', 'mAfford', 'mCount', 'mExchange', 'mPay'],
    },
  ],
};
