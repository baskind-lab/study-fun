/** 📖 The learn pages that are drawn and played with (the others are cards and tips), and what learn pages are made of. */
import type { Topic } from '../types.ts';
import { $, eq, esc, rnd } from '../util.ts';
import { speak } from '../device/voice.ts';
import type { Pos } from './word-banks.ts';
import {
  ABC,
  ADJ,
  COLORS,
  DAYS,
  LETTERS,
  LNAME,
  NOUN,
  NUMS,
  ORD,
  POSN,
  TEXTS,
  VERB,
  VOCAB,
  WORDS,
} from './word-banks.ts';
import { clockSVG, fmt, timeWords } from './clock.ts';
import { m, tensAndOnes } from './solution-steps.ts';

/** What the page's buttons do, each by its name. */
export const onButtons = (el: HTMLElement, press: (name: string) => void) => {
  for (const b of el.querySelectorAll<HTMLElement>('[data-x]')) b.onclick = () => press(b.dataset.x!);
};

/** Tens and ones to see. */
export const blocks = (n: number) =>
  `<div class="blocks">${'<span class="ten"></span>'.repeat(Math.floor(n / 10))}${'<span class="one"></span>'.repeat(n % 10)}</div>`;
/** An addition (or a×b+c at level 3) that needs carrying. */
export function carryEx(l: number): { t: string; s: number; a: number; b: number } {
  let a: number, b: number;
  if (l === 1) {
    const u = rnd(1, 9);
    a = rnd(1, 8) * 10 + u;
    b = rnd(10 - u, 9);
    return { t: `${a} + ${b}`, s: a + b, a, b };
  }
  if (l === 2) {
    for (;;) {
      a = rnd(11, 89);
      b = rnd(11, 89);
      if ((a % 10) + (b % 10) >= 10 && a + b <= 100) return { t: `${a} + ${b}`, s: a + b, a, b };
    }
  }
  for (;;) {
    a = rnd(2, 9);
    b = rnd(3, 9);
    const c = rnd(11, 60);
    if (a * b <= 80 && ((a * b) % 10) + (c % 10) >= 10 && a * b + c <= 100)
      return { t: `${a} × ${b} + ${c}`, s: a * b + c, a: a * b, b: c };
  }
}
/** An English word to tap and hear: its picture, the word, and the Hebrew. */
export const engCard = ([en, he, pic]: readonly string[]) =>
  `<button class="wcard" data-say="${en}" data-lang="en"><span>${pic}</span><b class="en">${en}</b><small>${he}</small></button>`;
export const spk = (t: string, lang = 'he', cls = 'say') =>
  `<button class="${cls}" data-say="${esc(t.replace(/<[^>]*>/g, ''))}" data-lang="${lang}">🔊</button>`;
/** A note on a learn page: a picture, a title, the text, and a button that reads it aloud. */
export const note = (pic: string, text: string, title = '') =>
  `<div class="story"><span>${pic}</span><div>${spk(title ? `${title}. ${text}` : text)}${title && `<b>${title}</b>`}<p>${text}</p></div></div>`;
/** "Learn" pages by topic id: fill the element with an explanation and examples. */
export const L_: Record<string, (el: HTMLElement) => void> = {
  addsub(el) {
    let a = 4,
      b = 3,
      op = '+';
    const draw = () => {
      if (op === '−' && b > a) b = a;
      const r = op === '+' ? a + b : a - b;
      el.innerHTML = `<div class="tip">➕ <b>חיבור</b> – מוסיפים ומקבלים יותר.<br>➖ <b>חיסור</b> – מורידים ומקבלים פחות.<br>💡 טיפ: בחיבור מתחילים מהמספר הגדול וסופרים קדימה.</div>
  <h3>🧪 מעבדת חשבון – שחקו עם המספרים</h3>
  <div class="lab sum" dir="ltr"><div class="step"><button data-x="a-">−</button><b>${a}</b><button data-x="a+">+</button></div>
  <button class="opbtn" data-x="op">${op === '+' ? '➕' : '➖'}</button>
  <div class="step"><button data-x="b-">−</button><b>${b}</b><button data-x="b+">+</button></div></div>
  <div class="emojis" dir="ltr">${op === '+' ? '🍎'.repeat(a) + ' ➕ ' + '🍏'.repeat(b) : '🍎'.repeat(a - b) + `<span class="gone">${'🍎'.repeat(b)}</span>`}</div>${eq(`${a} ${op} ${b} = ${r}`)}`;
      onButtons(el, (k) => {
        if (k === 'op') op = op === '+' ? '−' : '+';
        if (k === 'a+' && a < 10) a++;
        if (k === 'a-' && a > 0) a--;
        if (k === 'b+' && b < 10) b++;
        if (k === 'b-' && b > 0) b--;
        draw();
      });
    };
    draw();
  },
  carry(el) {
    let ex = carryEx(2),
      st = 0;
    const nw = () => {
      ex = carryEx(2);
      st = 0;
      draw();
    };
    const draw = () => {
      const { a, b, s } = ex,
        ua = a % 10,
        ub = b % 10,
        ta = Math.floor(a / 10),
        tb = Math.floor(b / 10);
      const S = [
        `נחבר ${m(`${a} + ${b}`)}. קודם כותבים אחד מתחת לשני: עשרות מתחת לעשרות, יחידות מתחת ליחידות.`,
        `מחברים את היחידות: ${m(`${ua} + ${ub} = ${ua + ub}`)}`,
        `${ua + ub} יחידות = עשרת אחת ו־${(ua + ub) % 10} יחידות. כותבים ${(ua + ub) % 10} ומעבירים את העשרת למעלה, לטור העשרות. זו ההמרה! 🔁`,
        `מחברים את העשרות, ועוד 1 מההמרה: ${m(`${ta} + ${tb} + 1 = ${ta + tb + 1}`)}`,
        `התשובה: ${s} 🎉`,
      ];
      el.innerHTML = `<div class="tip">🔁 <b>המרה</b> – כשיש 10 יחידות או יותר, מחליפים 10 יחידות בעשרת אחת ומעבירים אותה לטור העשרות.</div>
   <div class="vert eq"><div class="c">${st >= 2 ? '<span class="cy">1</span>' : ''}</div><div class="c"></div>
   <div class="r"> </div><div class="r">${ta}</div><div class="r">${ua}</div>
   <div class="r">+</div><div class="r">${tb}</div><div class="r">${ub}</div>
   <div class="r line"></div><div class="r line">${st >= 3 ? Math.floor(s / 10) : ''}</div><div class="r line">${st >= 2 ? s % 10 : ''}</div></div>
   <div class="tip big2">${S[st]}</div>${st >= 1 ? blocks(st >= 4 ? s : ua + ub) : blocks(a) + '<b>+</b>' + blocks(b)}
   <div><button class="btn2" data-n>${st < 4 ? 'הצעד הבא ⬅️' : 'דוגמה חדשה 🔄'}</button></div>`;
      el.querySelector<HTMLElement>('[data-n]')!.onclick = () => {
        if (st < 4) {
          st++;
          draw();
        } else nw();
      };
    };
    nw();
  },
  mul(el) {
    let r = 3,
      c = 4,
      sel: number[] | null = null;
    const draw = () => {
      el.innerHTML = `<div class="tip">✖️ <b>כפל</b> הוא חיבור חוזר של קבוצות שוות.<br>${r} קבוצות של ${c}: ${m(`${Array(r).fill(c).join(' + ')} = ${r} × ${c} = ${r * c}`)}</div>
  <div class="lab"><div class="step"><button data-x="r-">−</button><b>${r} קבוצות</b><button data-x="r+">+</button></div>
  <div class="step"><button data-x="c-">−</button><b>${c} בכל קבוצה</b><button data-x="c+">+</button></div></div>
  <div class="dotgrid">${Array(r)
    .fill(`<div>${'<i></i>'.repeat(c)}</div>`)
    .join('')}</div>
  <h3>📋 לוח הכפל – לחצו על משבצת</h3><div class="ttable eq">${[...Array(10)].map((_, i) => [...Array(10)].map((_, j) => `<button class="${sel && (sel[0] === i + 1 || sel[1] === j + 1) ? (sel[0] === i + 1 && sel[1] === j + 1 ? 'hit' : 'hl') : ''}" data-t="${i + 1},${j + 1}">${(i + 1) * (j + 1)}</button>`).join('')).join('')}</div>
  ${sel ? eq(`${sel[0]} × ${sel[1]} = ${sel[0]! * sel[1]!}`) : ''}`;
      onButtons(el, (k) => {
        if (k === 'r+' && r < 10) r++;
        if (k === 'r-' && r > 1) r--;
        if (k === 'c+' && c < 10) c++;
        if (k === 'c-' && c > 1) c--;
        draw();
      });
      el.querySelectorAll<HTMLElement>('[data-t]').forEach(
        (x) =>
          (x.onclick = () => {
            sel = x.dataset.t!.split(',').map(Number);
            draw();
          }),
      );
    };
    draw();
  },
  numbers(el) {
    let n = 47;
    const draw = () => {
      el.innerHTML = `<div class="tip">🔟 כל מספר דו־ספרתי בנוי מ<b>עשרות</b> ו<b>יחידות</b>.<br>🐊 התנין תמיד פותח את הפה למספר <b>הגדול</b>: <span class="eq">47 &gt; 23</span></div>
  <div class="tip big2"><span class="eq">${n}</span> = ${tensAndOnes(n)} ${spk(String(n))}</div>${blocks(n)}
  <h3>💯 לוח המאה – לחצו על מספר</h3><div class="hundred eq">${[...Array(100)].map((_, i) => `<button class="${i + 1 === n ? 'hit' : ''}" data-n="${i + 1}">${i + 1}</button>`).join('')}</div>`;
      el.querySelectorAll<HTMLElement>('[data-n]').forEach(
        (x) =>
          (x.onclick = () => {
            n = Number(x.dataset.n);
            draw();
            void speak(String(n));
          }),
      );
    };
    draw();
  },
  clock(el) {
    let h = 3,
      m = 0;
    const draw = () => {
      el.innerHTML = `<div class="tip">🕒 <b>המחוג הקצר</b> מראה את השעה. <b style="color:#a8442f">המחוג הארוך</b> מראה את הדקות.<br>כשהארוך על 12 – שעה עגולה. על 6 – וחצי. על 3 – ורבע. על 9 – רבע ל...</div>
  ${clockSVG(h, m)}${eq(fmt(h, m))}<div class="tip big2">${timeWords(h, m)} ${spk(timeWords(h, m))}</div>
  <div class="lab"><button class="btn2 alt" data-x="h-">⏪ שעה</button><button class="btn2 alt" data-x="m-">◀ 5 דקות</button><button class="btn2" data-x="m+">5 דקות ▶</button><button class="btn2" data-x="h+">שעה ⏩</button></div>`;
      onButtons(el, (k) => {
        if (k === 'h+') h = (h % 12) + 1;
        if (k === 'h-') h = h === 1 ? 12 : h - 1;
        if (k === 'm+') {
          m += 5;
          if (m === 60) {
            m = 0;
            h = (h % 12) + 1;
          }
        }
        if (k === 'm-') {
          m -= 5;
          if (m < 0) {
            m = 55;
            h = h === 1 ? 12 : h - 1;
          }
        }
        draw();
      });
    };
    draw();
  },
  letters(el) {
    let s = '';
    const draw = () => {
      const w = s && WORDS.find((x) => x[2] === s);
      el.innerHTML = `<div class="tip">לַחֲצוּ עַל אוֹת כְּדֵי לִשְׁמֹעַ אֶת הַשֵּׁם שֶׁלָּהּ וְלִרְאוֹת מִלָּה שֶׁמַּתְחִילָה בָּהּ.</div>
  ${s ? `<div class="tip big2"><span class="big">${s}</span> ${LNAME[s]} ${w ? `– ${w[0]} ${w[1]}` : ''} ${spk(LNAME[s]!)}</div>` : ''}
  <div class="abc">${LETTERS.map((x) => `<button class="${x === s ? 'hit' : ''}" data-l="${x}">${x}</button>`).join('')}</div>`;
      el.querySelectorAll<HTMLElement>('[data-l]').forEach(
        (x) =>
          (x.onclick = () => {
            s = x.dataset.l!;
            draw();
            void speak(LNAME[s]!);
          }),
      );
    };
    draw();
  },
  words(el) {
    el.innerHTML = `<div class="tip">לַחֲצוּ עַל כַּרְטִיס כְּדֵי לִשְׁמֹעַ אֶת הַמִּלָּה.</div><div class="cards">${WORDS.map((w) => `<button class="wcard" data-say="${w[1]}" data-lang="he"><span>${w[0]}</span>${w[1]}</button>`).join('')}</div>`;
  },
  pos(el) {
    const box = (k: Pos, c: string, d: string, ex: string[]) =>
      `<div class="pbox" style="border-color:${c}"><h3 style="color:${c}">${POSN[k]}</h3><p>${d}</p><div>${ex
        .slice(0, 6)
        .map((w) => `<button class="chipw" data-say="${w}" data-lang="he">${w}</button>`)
        .join('')}</div></div>`;
    el.innerHTML =
      box('n', '#3b82f6', 'שֵׁם שֶׁל דָּבָר, אָדָם, חַיָּה אוֹ מָקוֹם. אֶפְשָׁר לִשְׁאֹל: <b>מִי? מָה?</b>', NOUN) +
      box('v', '#ef4444', 'מָה עוֹשִׂים – פְּעֻלָּה. אֶפְשָׁר לִשְׁאֹל: <b>מָה הוּא עוֹשֶׂה?</b>', VERB) +
      box('a', '#22c55e', 'מְתָאֵר אֵיךְ מַשֶּׁהוּ נִרְאֶה אוֹ מַרְגִּישׁ. אֶפְשָׁר לִשְׁאֹל: <b>אֵיךְ? אֵיזֶה?</b>', ADJ) +
      `<div class="tip">דֻּגְמָה: <b style="color:#1f4f9a">הַכֶּלֶב</b> <b style="color:#2f6b1f">הַגָּדוֹל</b> <b style="color:#b0262a">רָץ</b>.</div>`;
  },
  comp(el) {
    el.innerHTML = `<div class="tip">📚 טִיפִּים לַהֲבָנַת הַנִּקְרָא:<br>1. קוֹרְאִים אֶת הַסִּפּוּר לְאַט.<br>2. קוֹרְאִים אֶת הַשְּׁאֵלָה.<br>3. מְחַפְּשִׂים אֶת הַתְּשׁוּבָה בְּתוֹךְ הַסִּפּוּר.</div>${TEXTS.map((t) => `<div class="passage">${t[0]} ${spk(t[0])}</div>`).join('')}`;
  },
  abc(el) {
    el.innerHTML = `<div class="tip">לחצו על אות כדי לשמוע אותה ומילה שמתחילה בה.</div><div class="cards en">${ABC.map((x) => `<button class="wcard" data-say="${x[0]}. ${x[1]}" data-lang="en"><span>${x[2]}</span><b>${x[0]}${x[0].toLowerCase()}</b><small>${x[1]}</small></button>`).join('')}</div>`;
  },
  vocab(el) {
    el.innerHTML = `<div class="tip">לחצו על כרטיס כדי לשמוע את המילה באנגלית.</div><div class="cards">${VOCAB.map(engCard).join('')}</div>`;
  },
  colors(el) {
    el.innerHTML = `<div class="cards">${COLORS.map((x) => `<button class="wcard" data-say="${x[0]}" data-lang="en"><span class="dot" style="--c:${x[2]}"></span><b class="en">${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div>`;
  },
  nums(el) {
    el.innerHTML = `<div class="cards">${NUMS.slice(1)
      .map(
        (x, i) =>
          `<button class="wcard" data-say="${x}" data-lang="en"><span class="eq">${i + 1}</span><b class="en">${x}</b><small>${'⭐'.repeat(i + 1)}</small></button>`,
      )
      .join('')}</div>`;
  },
  creation(el) {
    el.innerHTML = `<div class="tip big2">"בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ" ${spk('בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ')}</div>
  ${DAYS.map((d, i) => note(d.e, d.txt, `הַיּוֹם ${ORD[i]}: ${d.s}`)).join('')}`;
  },
};
/** Topics that share a page and a practice: each part keeps its own section on the learn page. */
export function merged(nt: Pick<Topic, 'id' | 't' | 'ic' | 'd' | 'gr'>, parts: Topic[]): Topic {
  return {
    ...nt,
    g: [...new Set(parts.flatMap((p) => p.g))],
    learn: (el) => {
      el.innerHTML = parts
        .map((p, i) => `<div class="lsec"><h2>${p.ic} ${p.t}</h2><div id="lsec${i}"></div></div>`)
        .join('<hr class="lhr">');
      parts.forEach((p, i) => p.learn?.($(`#lsec${i}`)));
    },
  };
}
