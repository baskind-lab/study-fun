/** 🔔 The short melodies of the site, played by the device itself: right, wrong, a win. */
import { isMuted } from './core.ts';

let ac: AudioContext | undefined;
type Note = [freq: number, dur: number, type?: OscillatorType];
/** The device's audio, awake; none on a device without it. */
export function audio() {
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') void ac.resume();
    return ac;
  } catch {
    return undefined;
  }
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
