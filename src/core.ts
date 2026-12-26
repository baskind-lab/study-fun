/** Core services every screen uses: saved data, sounds, levels and small effects. */
import './trusted.ts'; // before anything that draws
import { fingerprint, lightAt, one, rnd, today } from './util.ts';
import type { Player } from './types.ts';

/* ---------------- saved data (localStorage) ---------------- */
interface Store {
  players: Player[];
  mute?: boolean;
  /** text size for the whole site (1 = normal) */
  zoom?: number;
  /** bedtime as chosen for one evening (that evening's date); otherwise it comes on by itself from 19:00 to 6:00 */
  quiet?: { on: boolean; d: string };
  /** the visits from this device are not counted (see visits.ts) */
  uncounted?: boolean;
  /** accessibility settings (see a11y.ts) */
  a11y?: Partial<Record<A11y, boolean>>;
}
export type A11y = 'contrast' | 'still' | 'links' | 'font' | 'slow';

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function store(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // storage full or blocked (private mode)
  }
}

export const S: Store = load('hmf1', { players: [] });
// Players saved by older versions may miss newer fields.
for (const p of S.players) {
  p.hist ??= [];
  p.squishies ??= [];
  if (typeof p.coins !== 'number') p.coins = 0;
  // stars were a second currency: they become coins
  const old = p as typeof p & { stars?: number };
  if (old.stars) p.coins += old.stars;
  delete old.stars;
}
/** Topics that were joined into others: what a child earned in the old one counts in the new one. */
const JOINED: Record<string, string> = {
  'eng-wbody': 'eng-wfood',
  'eng-whome': 'eng-wclothes',
  'mol-home': 'mol-fam',
  'math-symm': 'math-vol',
};
for (const p of S.players) {
  const h = p.hist.at(-1);
  if (h) p.last ??= `${h.sub}-${h.tp}`;
  for (const [was, now] of Object.entries(JOINED)) {
    if (p.lv?.[was]) {
      p.lv[now] = Math.max(p.lv[now] ?? 1, p.lv[was]);
      delete p.lv[was];
    }
    if (p.focus === was) p.focus = now;
    if (p.last === was) p.last = now;
  }
  for (const h of p.hist)
    [h.sub, h.tp] = (JOINED[`${h.sub}-${h.tp}`] ?? `${h.sub}-${h.tp}`).split('-') as [string, string];
}
/** Recently asked questions, so the same one does not come back too soon: their fingerprints, the oldest first. */
const recent = new Set(load<string[]>('hmf_recent', []));
export const askedLately = (key: string) => recent.has(fingerprint(key));
export function noteAsked(key: string) {
  const k = fingerprint(key);
  recent.delete(k);
  recent.add(k);
}

let warned = false;
export function save() {
  if (store('hmf1', S) || warned) return;
  warned = true;
  toast('⚠️ אין מקום לשמור את ההתקדמות במכשיר');
}
/** Asks the browser to keep the saved data even when the phone runs out of space. */
export const keepData = () => void navigator.storage?.persist?.().catch(() => {});
export function saveRecent() {
  store('hmf_recent', [...recent].slice(-400));
}

/* ---------------- who plays now ---------------- */
/** Signed in for this visit only: closing the site, or this long without a touch, signs out – so siblings do not play as each other. */
const IDLE = 15 * 60_000;
const VISIT = 'hmf_in';
let current: Player | undefined, // a player from the list, or a guest: a visitor who is never saved
  touched = Date.now();
/** Kept in the tab's own storage, so a refresh (or a new version) does not sign out. */
function keepVisit() {
  const i = S.players.indexOf(current!);
  try {
    if (i < 0) sessionStorage.removeItem(VISIT);
    else sessionStorage.setItem(VISIT, `${i} ${touched}`);
  } catch {} // storage blocked: signed in until the page closes
}
const away = () => Date.now() - touched > IDLE;
try {
  const [i, t] = (sessionStorage.getItem(VISIT) ?? '-1 0').split(' ').map(Number);
  touched = t!;
  if (!away()) current = S.players[i!];
} catch {}
touched = Date.now();

export const me = (): Player | undefined => current;
/** This player plays now; without one, the site asks who it is again. */
export function enter(p?: Player) {
  current = p;
  touched = Date.now();
  keepVisit();
}
/** Signs out whoever has gone, and calls `gone`. */
export function watchIdle(gone: () => void) {
  const check = () => {
    if (!current || !away()) return;
    enter();
    gone();
  };
  for (const e of ['pointerdown', 'keydown'])
    addEventListener(
      e,
      () => {
        check(); // the phone slept: this touch may be another child's
        touched = Date.now();
      },
      { capture: true, passive: true },
    );
  addEventListener('pagehide', keepVisit);
  addEventListener('visibilitychange', () => (document.hidden ? keepVisit() : check()));
  setInterval(check, 30_000);
}

/** The light is out: dim, no sound effects, no motion. By itself from 19:00 to 6:00, or with the lamp (ui/Lamp.svelte). */
const isNight = () => lightAt() === 'night';
/** This day or this night: what the lamp was told by day does not count for the night. */
const watch = () => (isNight() ? 'night ' : 'day ') + today(new Date().getHours() < 6 ? 1 : 0);
export const isQuiet = (): boolean => (S.quiet?.d === watch() ? S.quiet.on : isNight());
/** Put the light out or on until the day or the night ends (or just apply the current state). */
export function setQuiet(on?: boolean) {
  if (on != null) S.quiet = { on, d: watch() };
  document.documentElement.classList.toggle('quiet', isQuiet());
}
export const isMuted = (): boolean => !!S.mute || isQuiet();
/** Timed games run twice as long with the "more time" setting. */
export const slowX = () => (S.a11y?.slow ? 2 : 1);
/** Nothing may move: the "stop animations" setting or the device's reduce-motion setting. */
const frozen = () => !!S.a11y?.still || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** No moving effects: also when the light is out (only the fire burns on). */
export const still = () => frozen() || isQuiet();
/** Apply the saved text size (the whole page scales, layout included). */
export function applyZoom(z = S.zoom ?? 1) {
  S.zoom = z;
  document.documentElement.style.zoom = String(z);
  // the top bar keeps to what matters, also when the browser's own text is large
  const text = (z * parseFloat(getComputedStyle(document.documentElement).fontSize)) / 16;
  document.documentElement.classList.toggle('tight', innerWidth / text < 345);
}

/* ---------------- grades ---------------- */
/** Average score of the last 10 rounds (in one subject, or all). */
export function grade(p: Player, sub?: string): number | null {
  const h = p.hist.filter((x) => !sub || x.sub === sub).slice(-10);
  return h.length ? Math.round(h.reduce((a, x) => a + x.s, 0) / h.length) : null;
}

/* ---------------- sounds ---------------- */
let ac: AudioContext | undefined;
type Note = [freq: number, dur: number, type?: OscillatorType];
/** The device's audio, awake; none on a device without it. */
export function audio() {
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') void ac.resume();
    return ac;
  } catch {}
}
/** Make a sound (silent when muted, and on a device without audio). */
export function play(sound: (ac: AudioContext) => void) {
  if (isMuted()) return;
  const a = audio();
  if (a) sound(a);
}
/** Play a short melody of synthesized notes. */
export const tone = (seq: Note[]) =>
  play((ac) => {
    let t = ac.currentTime;
    for (const [f, d, type] of seq) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type ?? 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + d);
      t += d * 0.85;
    }
  });

/** Visual effects for right / wrong / win; effects.ts registers them (keeps core free of upward imports). */
type Fx = Record<'ok' | 'no' | 'win', () => void>;
let fx: Fx | null = null;
export const setFx = (f: Fx) => void (fx = f);

export const sOk = () => (
  tone([
    [660, 0.12],
    [880, 0.12],
    [1175, 0.22],
  ]),
  fx?.ok()
);
export const sNo = () => (
  tone([
    [300, 0.15, 'triangle'],
    [220, 0.25, 'triangle'],
  ]),
  fx?.no()
);
export const sWin = () => (
  tone([
    [523, 0.12],
    [659, 0.12],
    [784, 0.12],
    [1046, 0.35],
  ]),
  fx?.win()
);
export const sPop = () =>
  tone([
    [900, 0.06],
    [1300, 0.08],
  ]);

/* ---------------- small effects ---------------- */
export function confetti(n = 24) {
  if (still()) return;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.textContent = one(['🎉', '⭐', '✨', '💖', '🌈', '🎈']);
    c.style.left = `${rnd(0, 95)}vw`;
    c.style.animationDelay = `${Math.random() * 0.5}s`;
    c.style.fontSize = `${rnd(16, 34)}px`;
    document.body.append(c);
    setTimeout(() => c.remove(), 2400);
  }
}
export function toast(text: string, cls = '') {
  document.querySelector('.toast')?.remove(); // one at a time: they share one place
  const d = document.createElement('div');
  d.className = `toast ${cls}`;
  d.textContent = text;
  d.setAttribute('aria-hidden', 'true'); // read through the live region instead
  const live = document.getElementById('live');
  if (live) live.textContent = text;
  document.body.append(d);
  setTimeout(() => d.remove(), 1300);
}
/** Pick the word that fits the child: boy or girl. */
export const gx = (m: string, f: string, p = me()): string => (p?.g === 'f' ? f : m);
export const praise = (): string =>
  one([
    'מעולה!',
    'וואו!',
    'כל הכבוד!',
    gx('אלוף!', 'אלופה!'),
    gx('גאון!', 'גאונה!'),
    'מדהים!',
    'יש!',
    'סופר!',
    'מושלם!',
  ]);

/** A message shared into the app, until the dictation panel takes it. */
export const shared = { text: '' };

/* ---------------- school stage ---------------- */
export const GRADES = ['טרום חובה', 'גן חובה', 'כיתה א׳', 'כיתה ב׳', 'כיתה ג׳', 'כיתה ד׳'];
/** The child's school stage (0 pre-K … 5 grade 4); players from before stages are in grade 2. */
export const grOf = (p = me()): number => p?.gr ?? 3;

/* ---------------- adaptive level (1.00 – 10.99 per topic and game) ---------------- */
export const MAX_LV = 10;
/** Older children start a new topic a few levels up. */
const START = [1, 1, 1, 1, 3, 5];
export const lvGet = (key: string): number => me()?.lv?.[key] || START[grOf()]!;
/** A parent sets the level by hand: one step up or down. */
export function lvStep(p: Player, key: string, by: 1 | -1) {
  (p.lv ??= {})[key] = Math.max(1, Math.min(MAX_LV, Math.floor(lvGet(key)) + by));
  save();
}
/** Level to play now: the fraction is the chance of the next level up. */
export const lvPick = (x: number): number =>
  Math.min(MAX_LV, Math.floor(x) + (Math.random() < x - Math.floor(x) ? 1 : 0));
/** About three right answers in a row climb a level; a mistake slips back half a level. */
export function lvAdj(key: string, ok: boolean) {
  const p = me();
  if (!p || !key) return;
  p.lv ??= {};
  const old = lvGet(key);
  const next = Math.max(1, Math.min(MAX_LV + 0.99, old + (ok ? 0.34 : -0.5)));
  p.lv[key] = next;
  if (Math.floor(next) > Math.floor(old))
    setTimeout(() => {
      // a topic (subject-topic, not a game mode) that reaches level 5 earns a sticker
      const sticker = Math.floor(next) === 5 && key.split('-').length === 2 ? ' 🏅 מדבקה חדשה!' : '';
      toast(
        `⬆️ ${gx('עָלִיתָ', 'עָלִית')} לְשָׁלָב ${Math.floor(next)} ${STAGES[Math.min(MAX_LV, Math.floor(next)) - 1]}${sticker}`,
        'fire',
      );
      tone([
        [523, 0.1],
        [784, 0.1],
        [1046, 0.25],
      ]);
    }, 500);
}
/** Ten stages, each an animal that grows stronger, so children see more than a bare number. */
const STAGES = '🐣 🐰 🦊 🐼 🐬 🐯 🦁 🦅 🐉 🦄'.split(' ');
