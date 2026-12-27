import { one } from '../util.ts';
import { LETTERS, LNAME, WINTER } from './word-banks.ts';
import { G_ } from './games.ts';
import { L_, merged, spk } from './learn-pages.ts';
import { typing } from './spelling.ts';
import type { QGen, Question, TopicsBy } from '../types.ts';
import { drawStrokes, readLetter } from '../device/handwriting.ts';

/** Handwriting letters, as taught from grade 1. */
const SCRIPT_FONT = '"Gveret Levin"';
/** Settles once the letters' fonts are in (or cannot come), so the model letter is drawn right. */
export const fontsReady = (script?: boolean) =>
  Promise.allSettled([
    document.fonts?.load('700 100px "Noto Sans Hebrew"'),
    script && document.fonts?.load(`400 100px ${SCRIPT_FONT}`, 'אב'),
  ]);

/* ===================== pencil & drawing board: trace (checked on device) or free writing (the child checks against the answer) ===================== */
type Point = [x: number, y: number];
type Stroke = Point[];
/** Text drawing style for the template letter. */
type InkStyle = Partial<Pick<CanvasRenderingContext2D, 'fillStyle' | 'strokeStyle' | 'lineWidth'>>;
/** A drawing pad: a lined background canvas and an ink canvas with the child's strokes. */
export interface Pad {
  W: number;
  H: number;
  ink: HTMLCanvasElement;
  strokes: Stroke[];
  lw: number;
  drawTemplate(ctx: CanvasRenderingContext2D, t: string, style: InkStyle): void;
  redraw(): void;
  clear(): void;
  undo(): void;
  /** copy tasks: the computer writes the model letter again */
  demo(): void;
}
/** What the pad needs to know about the task. */
type PadTask = Pick<Question, 'mode' | 'target' | 'script'>;
const ctx2d = (c: HTMLCanvasElement) => c.getContext('2d')!;
const TRACE_WORDS = ['אבא', 'אמא', 'דג', 'יד', 'לב', 'גשם', 'רוח', 'שמש', 'סוס', 'פיל'];
G_.pencil = ((l) => {
  if (l === 1) {
    const t = Math.random() < 0.6 ? one(LETTERS) : one(TRACE_WORDS);
    return {
      type: 'draw',
      mode: 'trace',
      q: `עִבְרוּ עִם הָעִפָּרוֹן עַל ${t.length === 1 ? 'הָאוֹת' : 'הַמִּלָּה'}`,
      target: t,
      say: t.length === 1 ? LNAME[t] : t,
      noAuto: 1,
      ans: t,
    };
  }
  if (l === 2) {
    const L = one(LETTERS);
    return { type: 'draw', mode: 'free', q: `כִּתְבוּ אֶת הָאוֹת ${LNAME[L]}`, say: LNAME[L], target: L, ans: L };
  }
  const w = one(WINTER);
  return {
    type: 'draw',
    mode: 'free',
    nik: true,
    q: 'כִּתְבוּ אֶת הַמִּלָּה שֶׁשְּׁמַעְתֶּם – עִם נִקּוּד',
    say: w[1],
    target: w[1],
    ans: w[1],
    html: `<div class="big" style="font-size:3rem">${w[2]}</div>`,
  };
}) satisfies QGen;
/** Kindergarten and grade 1: the computer writes a letter, the child writes it again. */
G_.kwrite = ((l) => {
  const L = one(l === 1 ? EASY : LETTERS);
  return {
    type: 'draw',
    mode: 'copy',
    q: `כותבים את האות ${LNAME[L]}`,
    say: `כותבים את האות ${LNAME[L]}`,
    target: L,
    ans: L,
  };
}) satisfies QGen;
/** Grades 1–2: the same, in handwriting letters. */
G_.kscript = ((tier, level) => {
  const q = G_.kwrite!(tier, level);
  return { ...q, q: `כותבים בכתב יד את האות ${LNAME[q.target!]}`, script: true };
}) satisfies QGen;
/** Letters with few strokes, for the first steps. */
const EASY = 'בגדהוזכלנרת'.split('');
/** A drawing pad on `pad`'s two canvases. */
export function padSetup(pad: HTMLElement, q: PadTask): Pad {
  const bg = pad.querySelector<HTMLCanvasElement>('#padbg')!,
    ink = pad.querySelector<HTMLCanvasElement>('#padink')!,
    dpr = window.devicePixelRatio || 1;
  const W = pad.clientWidth,
    H = pad.clientHeight;
  for (const c of [bg, ink]) {
    c.width = W * dpr;
    c.height = H * dpr;
    ctx2d(c).scale(dpr, dpr);
  }
  const fit = (ctx: CanvasRenderingContext2D, t: string) => {
    const font = (fs: number) =>
      (ctx.font = q.script ? `400 ${fs}px ${SCRIPT_FONT}` : `700 ${fs}px "Noto Sans Hebrew",sans-serif`);
    let fs = Math.min(H * 0.78, t.length === 1 ? H * 0.78 : W / (t.length * 0.62));
    font(fs);
    const w = ctx.measureText(t).width;
    if (w > W * 0.9) {
      fs *= (W * 0.9) / w;
      font(fs);
    }
    return fs;
  };
  const drawTemplate = (ctx: CanvasRenderingContext2D, t: string, style: InkStyle) => {
    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fit(ctx, t);
    Object.assign(ctx, style);
    if (style.lineWidth) ctx.strokeText(t, W / 2, H * 0.55);
    ctx.fillText(t, W / 2, H * 0.55);
    ctx.restore();
  };
  const b = ctx2d(bg);
  b.fillStyle = '#fffdf5';
  b.fillRect(0, 0, W, H);
  b.strokeStyle = '#bfdbfe';
  b.lineWidth = 2;
  [0.22, 0.82].forEach((y) => {
    b.beginPath();
    b.moveTo(10, H * y);
    b.lineTo(W - 10, H * y);
    b.stroke();
  });
  b.setLineDash([8, 8]);
  b.strokeStyle = '#fecaca';
  b.beginPath();
  b.moveTo(10, H * 0.52);
  b.lineTo(W - 10, H * 0.52);
  b.stroke();
  b.setLineDash([]);
  if (q.mode === 'trace')
    drawTemplate(b, q.target!, {
      fillStyle: 'rgba(142,108,245,.22)',
      strokeStyle: 'rgba(142,108,245,.12)',
      lineWidth: 10,
    });
  const blank = b.getImageData(0, 0, bg.width, bg.height),
    ctx = ctx2d(ink);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const P: Pad = {
    W,
    H,
    ink,
    strokes: [],
    lw: q.mode === 'free' ? 9 : 14,
    drawTemplate,
    redraw() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = '#2b2d42';
      ctx.lineWidth = P.lw;
      drawStrokes(ctx, P.strokes);
    },
    clear() {
      P.strokes = [];
      P.redraw();
    },
    undo() {
      P.strokes.pop();
      P.redraw();
    },
    demo: () => demo(b, blank, W, H, (x) => drawTemplate(x, q.target!, { fillStyle: '#6b3f1d' })),
  };
  if (q.mode === 'copy') P.demo();
  let cur: Stroke | null = null;
  const pt = (e: PointerEvent): Point => {
    const r = ink.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  ink.onpointerdown = (e) => {
    e.preventDefault();
    ink.setPointerCapture(e.pointerId);
    cur = [pt(e)];
    P.strokes.push(cur);
    P.redraw();
  };
  ink.onpointermove = (e) => {
    if (!cur) return;
    cur.push(pt(e));
    P.redraw();
  };
  ink.onpointerup = ink.onpointercancel = () => {
    cur = null;
  };
  return P;
}
/** The computer writes: the letter appears from right to left under a moving pencil, stays a moment, then is wiped off. */
function demo(
  b: CanvasRenderingContext2D,
  blank: ImageData,
  W: number,
  H: number,
  draw: (x: CanvasRenderingContext2D) => void,
) {
  const t0 = performance.now(),
    run = 1400,
    stay = 1300;
  const frame = (now: number) => {
    const k = Math.min(1, (now - t0) / run);
    b.putImageData(blank, 0, 0);
    if (now - t0 < run + stay) {
      b.save();
      b.beginPath();
      b.rect(W * (1 - k), 0, W * k, H);
      b.clip();
      draw(b);
      b.restore();
      if (k < 1) {
        b.font = '34px sans-serif';
        b.fillText('✏️', W * (1 - k) - 10, H * 0.3);
      }
      requestAnimationFrame(frame);
    }
  };
  requestAnimationFrame(frame);
}
/** Renders with `draw` at 1/4 size and returns a 0/1 mask of the inked pixels. */
function gridOf(P: Pad, draw: (x: CanvasRenderingContext2D) => void) {
  const s = 4,
    w = Math.ceil(P.W / s),
    h = Math.ceil(P.H / s),
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = ctx2d(c);
  x.scale(1 / s, 1 / s);
  draw(x);
  const d = x.getImageData(0, 0, w, h).data,
    m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3]! > 60 ? 1 : 0;
  return m;
}
/** How much of the letter the strokes cover (cov), and how much of the strokes stay on it (prec). */
function score(target: string, P: Pad, strokes: Stroke[], wide: number) {
  const T = gridOf(P, (x) => P.drawTemplate(x, target, { fillStyle: '#000' }));
  const TD = gridOf(P, (x) => P.drawTemplate(x, target, { fillStyle: '#000', strokeStyle: '#000', lineWidth: wide }));
  const I = gridOf(P, (x) => {
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.strokeStyle = '#000';
    x.lineWidth = P.lw + 10;
    drawStrokes(x, strokes);
  });
  const I0 = gridOf(P, (x) => {
    x.lineCap = 'round';
    x.strokeStyle = '#000';
    x.lineWidth = P.lw;
    drawStrokes(x, strokes, false);
  });
  let t = 0,
    tc = 0,
    n = 0,
    nin = 0;
  for (let i = 0; i < T.length; i++) {
    if (T[i]) {
      t++;
      if (I[i]) tc++;
    }
    if (I0[i]) {
      n++;
      if (TD[i]) nin++;
    }
  }
  return { cov: t ? tc / t : 0, prec: n ? nin / n : 0, T };
}
/** What a check found, and what to tell the child. */
interface Verdict {
  ok: boolean;
  say: string;
}
/** Trace check: enough of the letter covered and not too much outside it. */
export function checkTrace(target: string, P: Pad): Verdict {
  const { cov, prec } = score(target, P, P.strokes, 26);
  if (prec < 0.75) return { ok: false, say: 'יָצָאתָ קְצָת מֵהַקַּו – נַסּוּ לִכְתֹּב עַל הָאוֹת הַסְּגֻלָּה 🙂' };
  if (cov < 0.6) return { ok: false, say: 'עוֹד לֹא עָבַרְתָּ עַל כָּל הָאוֹת – הַמְשִׁיכוּ! ✏️' };
  return { ok: true, say: `✨ ${Math.round(cov * 100)}% מֵהָאוֹת – יָפֶה מְאוֹד!` };
}
/** The network's chance for the target letter, and its best guess ([] when it could not run). */
async function guess(target: string, P: Pad) {
  const all = await readLetter(P.strokes).catch(() => []);
  return { p: all.find(([l]) => l === target)?.[1] ?? 0, top: all[0] ?? ['', 0] };
}
/**
 * Copy check: the network reads the letter, and the child's letter, wherever and however big, is also stretched
 * onto the model letter and compared. Either may pass it; a clear other letter is named.
 */
export async function checkCopy(target: string, P: Pad): Promise<Verdict> {
  const read = await guess(target, P);
  const box = (pts: Point[]) => {
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
  };
  const { T } = score(target, P, [], 0),
    w = Math.ceil(P.W / 4),
    on: Point[] = [];
  T.forEach((v, i) => v && on.push([(i % w) * 4, Math.floor(i / w) * 4]));
  const [ax, ay, bx, by] = box(on),
    [cx, cy, dx, dy] = box(P.strokes.flat()),
    // same scale both ways, centred on the model letter: a circle stays a circle, so it cannot pass for a ו
    k = Math.min((bx - ax) / Math.max(dx - cx, 1), (by - ay) / Math.max(dy - cy, 1)),
    moved = P.strokes.map((st) =>
      st.map(([x, y]): Point => [(ax + bx) / 2 + (x - (cx + dx) / 2) * k, (ay + by) / 2 + (y - (cy + dy) / 2) * k]),
    );
  const { cov, prec } = score(target, P, moved, 30);
  if (read.top[0] === target || read.p >= 0.25 || (cov >= 0.55 && prec >= 0.7 && read.p >= 0.02))
    return { ok: true, say: 'כתבת יפה מאוד! ✨' };
  return {
    ok: false,
    say:
      read.top[1] >= 0.6 && read.p < 0.05
        ? `זה נראה כמו ${LNAME[read.top[0]] ?? read.top[0]} – לחצו 👀 שוב, הסתכלו ונסו עוד פעם ✏️`
        : 'עוד לא דומה לאות – לחצו 👀 שוב, הסתכלו ונסו עוד פעם ✏️',
  };
}
/** Free writing of one letter: well done if the network reads it; null when it does not, and the child compares. */
export async function readsAs(target: string, P: Pad): Promise<Verdict | null> {
  const read = await guess(target, P);
  return read.top[0] === target || read.p >= 0.25 ? { ok: true, say: 'קראתי את האות – כתבת נכון! ✨' } : null;
}
L_.pencil = (el) => {
  let t = one(LETTERS);
  const draw = () => {
    el.innerHTML = `<div class="tip">✏️ כּוֹתְבִים עִם הָאֶצְבַּע (אוֹ עִם עֵט לְטַאבְּלֶט) עַל הַלּוּחַ.<br>⭐ בָּרָמָה הַקַּלָּה עוֹבְרִים עַל אוֹת סְגֻלָּה – וְהַמַּחְשֵׁב בּוֹדֵק אִם עָבַרְתֶּם עַל כֻּלָּהּ.<br>⭐⭐ ⭐⭐⭐ כּוֹתְבִים לְבַד, וּבוֹדְקִים מוּל הַתְּשׁוּבָה.</div>
  <h3>לוּחַ אִמּוּן – עִבְרוּ עַל הָאוֹת ${LNAME[t]} ${spk(LNAME[t]!)}</h3><div class="pad" id="pad"><canvas id="padbg"></canvas><canvas id="padink"></canvas></div>
  <div class="center"><button class="btn2 alt" data-c>🧽 נַקֵּה</button><button class="btn2" data-n>🔄 אוֹת אַחֶרֶת</button></div>`;
    const P = padSetup(el.querySelector<HTMLElement>('#pad')!, { mode: 'trace', target: t });
    el.querySelector<HTMLElement>('[data-c]')!.onclick = P.clear;
    el.querySelector<HTMLElement>('[data-n]')!.onclick = () => {
      t = one(LETTERS);
      draw();
    };
  };
  void fontsReady().then(draw);
};
/** Learn handwriting: every letter in print and in script, and a board to trace on. */
L_.kscript = (el) => {
  el.innerHTML = `<div class="tip">✍️ בכתב יד כותבים מהר ובלי להרים הרבה את העיפרון. הנה כל האותיות – בדפוס ובכתב יד:</div>
  <div class="abc">${LETTERS.map((t) => `<div class="wcard"><b class="scr">${t}</b><small>${t}</small></div>`).join('')}</div>`;
};

export const TOPICS: TopicsBy = {
  heb: [
    merged({ id: 'write', t: 'כותבים', ic: '🖍️', d: 'בעיפרון ובמקלדת עם ניקוד' }, [
      { id: 'pencil', t: 'כותבים בעיפרון', ic: '✏️', learn: L_.pencil, g: ['pencil'] },
      typing,
    ]),
    {
      id: 'kwrite',
      t: 'כותבים אותיות',
      ic: '✍️',
      d: 'המחשב כותב – ואני אחריו',
      gr: [1, 2],
      g: ['kwrite'],
      learn: L_.pencil,
    },
    {
      id: 'kscript',
      t: 'כתב יד',
      ic: '🖋️',
      d: 'אותיות כתב – המחשב כותב ואני אחריו',
      gr: [2, 3],
      g: ['kscript'],
      learn: L_.kscript,
    },
  ],
};
