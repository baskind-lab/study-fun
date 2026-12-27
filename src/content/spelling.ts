/** Spelling and typing: choosing the right spelling, the missing letter, typing with nikud, and the dictation. */
import { DICT_TITLE, LETTERS, OWN_WORDS, SENT, WINTER, WORDS } from './word-banks.ts';
import { G_ } from './games.ts';
import { L_, merged, spk } from './learn-pages.ts';
import { NIKUD, nikudMistakes, parseW, stripN } from './nikud.ts';
import type { Topic, TopicsBy, Word } from '../types.ts';
import { esc, forLevel, one, pick, shuffle } from '../util.ts';

/** A picture word as a dictation word. */
const picWord = (x: (typeof WORDS)[number]): Word => [stripN(x[1]), x[1], x[0]];
G_.spell = (l, level) => {
  let w: Word,
    M: ReturnType<typeof nikudMistakes>,
    n0 = 0;
  do {
    w = Math.random() < (OWN_WORDS ? +(n0++ < 20) : 0.65) ? one(WINTER) : picWord(one(forLevel(WORDS, level)));
    M = nikudMistakes(w[1]);
    // few mistakes to make in it: make two at once
    if (M.length < 3)
      M = M.concat(M.flatMap((a) => nikudMistakes(a.w).map((b) => ({ ...a, w: b.w })))).filter(
        (a, i, all) => a.w !== w[1].normalize('NFC') && all.findIndex((b) => b.w === a.w) === i,
      );
  } while (M.length < 3); // a word with too few look-alike spellings cannot fill 4 options
  const T = w[1].normalize('NFC');
  // letters first when it is easy, nikud first when it is hard
  const first = shuffle(M).toSorted((a, b) => (l === 2 ? 0 : (+(b.t === 'L') - +(a.t === 'L')) * (2 - l))),
    ds = first.slice(0, 3);
  return {
    q: l === 3 ? 'איזה ניקוד נכון?' : 'איך כותבים נכון?',
    say: w[1],
    html: l === 1 ? `<div class="big">${w[2]}</div>` : '<div class="big">👂</div>',
    opts: shuffle([{ v: T, l: T, w: 1 }, ...ds.map((d) => ({ v: d.w, l: d.w, w: 1, why: d.why }))]),
    ans: T,
  };
};
L_.dict = (el) => {
  el.innerHTML = `<div class="tip">📝 מִלִּים לַהַכְתָּבָה: <b>${esc(DICT_TITLE)}</b>. לַחֲצוּ 🔊 לִשְׁמֹעַ.</div>
  ${WINTER.map((w) => `<div class="wl"><span>${w[2]}</span><b>${esc(w[1])}</b>${spk(w[1])}</div>`).join('')}
  ${SENT.map((s) => `<div class="wl"><b style="font-size:1.35rem">${esc(s)}</b>${spk(s)}</div>`).join('')}
  <h3>✏️ טִיפִּים לִכְתִיבָה נְכוֹנָה</h3>
  <div class="tip"><b>אוֹתִיּוֹת שֶׁנִּשְׁמָעוֹת אוֹתוֹ דָּבָר</b> – צָרִיךְ לִזְכֹּר אֵיךְ כּוֹתְבִים:<br>ח / כ: <b>חֹרֶף</b>, <b>רוּחַ</b> – עִם ח. &nbsp; <b>כֶּלֶב</b> – עִם כ.<br>ט / ת: <b>טִפְטוּף</b> – עִם ט. &nbsp; ב / ו: <b>סְוֶדֶר</b> – עִם ו. &nbsp; א / ע.</div>
  <div class="tip"><b>נִקּוּד שֶׁנִּשְׁמָע אוֹתוֹ דָּבָר</b>: קָמַץ ( ָ ) וּפַתָּח ( ַ ) נִשְׁמָעִים "אַ". צֵירֵי ( ֵ ) וְסֶגּוֹל ( ֶ ) נִשְׁמָעִים "אֶ".</div>
  <div class="tip"><b>פַּתָּח גְּנוּבָה</b>: כְּשֶׁמִּלָּה נִגְמֶרֶת בְּ־ח אוֹ בְּ־ע, הַפַּתָּח שֶׁמִּתַּחְתֶּיהָ נִשְׁמָע <b>לִפְנֵי</b> הָאוֹת: <b>תַּפּוּחַ</b> (תַּפּוּ־אַח), <b>רוּחַ</b>, <b>יָרֵחַ</b>, <b>צְפַרְדֵּעַ</b>.</div>
  <div class="tip"><b>כְּתִיב חָסֵר וּכְתִיב מָלֵא</b>:<br>עִם נִקּוּד כּוֹתְבִים <b>כְּתִיב חָסֵר</b>: <b>חֹרֶף</b>, <b>סְוֶדֶר</b>.<br>בְּלִי נִקּוּד כּוֹתְבִים <b>כְּתִיב מָלֵא</b> – מוֹסִיפִים ו אוֹ י כְּדֵי שֶׁיִּהְיֶה קַל לִקְרֹא: <b>חורף</b>, <b>סוודר</b>.<br>אֶת הַצְּלִיל "אוּ" כּוֹתְבִים בְּשׁוּרוּק <b>וּ</b> (מַבּוּל) אוֹ בְּקֻבּוּץ <b>ֻ</b> (שֻׁלְחָן).</div>`;
};
/* ===================== missing letter ===================== */
const SOUND: Record<string, string[]> = {
  ח: ['כ'],
  כ: ['ח', 'ק'],
  ק: ['כ'],
  ט: ['ת'],
  ת: ['ט'],
  א: ['ע', 'ה'],
  ע: ['א'],
  ה: ['א'],
  ב: ['ו', 'פ'],
  ו: ['ב', 'י'],
  ס: ['ש', 'צ'],
  ש: ['ס'],
  צ: ['ס', 'ז'],
  ג: ['ז'],
  ז: ['ג', 'צ'],
  ד: ['ר'],
  ר: ['ד'],
  י: ['ו'],
  מ: ['נ'],
  נ: ['מ', 'ל'],
  ל: ['נ'],
  פ: ['ב'],
};
G_.missing = (l, level) => {
  const w = OWN_WORDS || Math.random() < 0.5 ? one(WINTER) : picWord(one(forLevel(WORDS, level)));
  const C = parseW(w[1]);
  const idx = C.map((_, i) => i).filter((i) => i < C.length - 1 && SOUND[C[i]!.b]);
  const i = idx.length ? one(idx) : 0;
  const ans = C[i]!.b;
  const shown = C.map((c, k) => (k === i ? `<span class="gap">◌${c.m.join('')}</span>` : c.b + c.m.join(''))).join('');
  const n = 4;
  const ds = [...new Set([...(SOUND[ans] || []), ...shuffle(LETTERS)])].filter((x) => x !== ans).slice(0, n - 1);
  return {
    q: 'איזו אות חסרה?',
    say: w[1],
    html: `${l === 1 ? `<div class="big">${w[2]}</div>` : ''}<div class="big nk missw">${shown}</div>`,
    opts: shuffle([ans, ...ds]).map((v) => ({
      v,
      l: v,
      why: (SOUND[ans] || []).includes(v) ? `${v} דומה ל־${ans}, אבל במילה הזאת כותבים ${ans}` : 'מקשיבים שוב למילה 🔊',
    })),
    ans,
  };
};
L_.missing = (el) => {
  el.innerHTML = `<div class="tip">🔍 בַּמִּשְׂחָק הַזֶּה חֲסֵרָה אוֹת אַחַת בַּמִּלָּה. הַנִּקּוּד שֶׁל הָאוֹת הַחֲסֵרָה נִשְׁאָר עַל הָעִגּוּל ◌ – הוּא עוֹזֵר לִשְׁמֹעַ אֶת הַצְּלִיל.<br>1. קוֹרְאִים אֶת הַמִּלָּה (אֶפְשָׁר לִלְחֹץ 🔊).<br>2. חוֹשְׁבִים אֵיזֶה צְלִיל חָסֵר.<br>3. בּוֹחֲרִים אֶת הָאוֹת. זְהִירוּת מֵאוֹתִיּוֹת שֶׁנִּשְׁמָעוֹת אוֹתוֹ דָּבָר: ח/כ, ט/ת, א/ע, ב/ו, ס/שׂ!</div>
 <h3>דֻּגְמָה</h3><div class="big nk missw">חֹרֶ<span class="gap">◌</span></div><div class="tip center">הַתְּשׁוּבָה: <b>ף</b> – <span class="nk">חֹרֶף</span> ${spk('חֹרֶף')}</div>
 <h3>מִלִּים לְתִרְגּוּל</h3><div class="cards">${WINTER.map((w) => `<button class="wcard" data-say="${esc(w[1])}" data-lang="he"><span>${w[2]}</span>${esc(w[1])}</button>`).join('')}</div>`;
};
const KB = [
  'א',
  'ב',
  'ג',
  'ד',
  'ה',
  'ו',
  'ז',
  'ח',
  'ט',
  'י',
  'כ',
  'ך',
  'ל',
  'מ',
  'ם',
  'נ',
  'ן',
  'ס',
  'ע',
  'פ',
  'ף',
  'צ',
  'ץ',
  'ק',
  'ר',
  'ש',
  'ת',
];
G_.write = (l, level) => {
  const W1 = WINTER.filter((x) => !/\s/.test(x[0]));
  const w =
    (OWN_WORDS || Math.random() < 0.6) && W1.length
      ? one(W1)
      : (() => {
          const x = one(forLevel(WORDS, level));
          return [stripN(x[1]), x[1], x[0]] as const;
        })();
  const nik = l === 3 && w[1] !== stripN(w[1]), // a teacher's list may come without nikud
    target = nik ? w[1] : w[0];
  const plain = stripN(target);
  const keys =
    l === 1
      ? shuffle([
          ...new Set([
            ...plain,
            ...pick(
              KB.filter((k) => !plain.includes(k)),
              3,
            ),
          ]),
        ])
      : plain.includes('׳')
        ? [...KB, '׳']
        : KB;
  return {
    type: 'write',
    q: nik ? 'כתבו את המילה עם ניקוד' : 'כתבו בלי ניקוד (כתיב מלא)',
    say: w[1],
    html: `<div class="big">${w[2]}</div>`,
    target,
    nik,
    keys,
    ans: target,
  };
};
L_.write = (el) => {
  el.innerHTML = `<div class="tip">✍️ שׁוֹמְעִים מִלָּה וְכוֹתְבִים אוֹתָהּ בַּמִּקְלֶדֶת. בָּרָמָה הַמְּאַתְגֶּרֶת כּוֹתְבִים גַּם <b>נִקּוּד</b>:<br>👆 גּוֹרְרִים אֶת סִימַן הַנִּקּוּד אֶל הָאוֹת,<br>אוֹ לוֹחֲצִים עַל הָאוֹת וְאַחַר כָּךְ עַל הַסִּימָן.<br>🧽 הַמַּחַק מוֹרִיד אֶת הַנִּקּוּד מֵהָאוֹת.</div>
 <h3>סִימָנֵי הַנִּקּוּד</h3><div class="cards">${NIKUD.map((n) => `<div class="wcard"><span class="nkbig">${n[2]}</span><b>${n[1]}</b></div>`).join('')}</div>
 <div class="tip">💡 <b>וּ</b> (שׁוּרוּק) = ו + דָּגֵשׁ. &nbsp; <b>וֹ</b> (חוֹלָם מָלֵא) = ו + חוֹלָם.</div>`;
};
/** Dictation: the word is only heard, with no picture to lean on. */
G_.dictate = (tier, level) => ({
  ...G_.write!(tier, level),
  q: 'הכתבה: שומעים וכותבים',
  html: '<div class="big">👂</div>',
});
/** Typing with nikud; it joins handwriting in one topic (letter-tracing.ts). */
export const typing: Topic = {
  id: 'write',
  t: 'כותבים לבד',
  ic: '⌨️',
  d: 'כתיבה – גם עם ניקוד',
  learn: L_.write,
  g: ['write'],
};

export const TOPICS: TopicsBy = {
  heb: [
    merged({ id: 'dict', gr: [2, 4], t: 'הכתבה', ic: '✏️', d: 'מילות השבוע + האות החסרה' }, [
      { id: 'dict', t: 'הכתבה', ic: '✏️', learn: L_.dict, g: ['spell', 'missing', 'dictate'] },
      { id: 'miss', t: 'האות החסרה', ic: '🔍', learn: L_.missing, g: ['missing'] },
    ]),
  ],
};
