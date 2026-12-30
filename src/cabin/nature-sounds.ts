/** What is heard outside the cabin: real recordings (tools/nature_sounds.py), each from its own side of the picture. */
import { isMuted } from '../core.ts';
import { audio, play } from '../sounds.ts';
import { keptRecording } from '../device/recordings.ts';
import { onSpeech } from '../device/voice.ts';
import type { Season } from '../types.ts';
import { clamp } from '../util.ts';

type Sound = 'birds' | 'crickets' | 'wind' | 'waves' | 'stream' | 'rain';
/** A sound, where it comes from (0 the left of the picture, 100 the right) and how loud it is. */
export type Heard = [sound: Sound, from: number, loud: number];
const FILES = import.meta.glob<string>('../sounds/*.ogg', { eager: true, import: 'default' });
const file = (name: string) => FILES[`../sounds/${name}.ogg`]!;

/** The water of each place; the hill of the mill, and the cabin, have none. */
const WATER: Partial<Record<string, Heard>> = { bridge: ['stream', 50, 0.5], boat: ['waves', 50, 0.35] };

export function heardAt(scene: string, season: Season, { night = false, rain = false }): Heard[] {
  const heard: Heard[] = [['wind', 15, season === 'winter' ? 0.6 : 0.3]],
    water = WATER[scene];
  if (water) heard.push(water);
  if (rain) heard.push(['rain', 50, 0.6]);
  else if (season !== 'winter') heard.push(night ? ['crickets', 85, 0.2] : ['birds', 85, 0.5]);
  return heard;
}

/** Sides are felt, but nothing is heard in one ear alone. */
const side = (from: number) => (clamp(0, from, 100) - 50) / 70;
const FADE = 0.6;
/** All of the outside goes through here: softer while something is read aloud, and silent when sounds are off. */
let all: GainNode | undefined,
  speech = false;
function tune() {
  if (!all) return;
  all.gain.setTargetAtTime(isMuted() ? 0 : speech ? 0.25 : 1, all.context.currentTime, 0.2);
}
onSpeech((on) => {
  speech = on;
  tune();
});

/** Plays what is heard here, until the returned function is called. */
export function hearNature(heard: Heard[]) {
  const here = new AbortController();
  function start() {
    // a device lets sound out only after a tap; and a tap is what turns the sounds on
    if (isMuted() || navigator.userActivation?.hasBeenActive === false) return; // older browsers do not say
    const ac = audio();
    if (!ac) return;
    removeEventListener('click', start);
    all ??= new GainNode(ac, { gain: 1 });
    all.connect(ac.destination);
    tune();
    for (const [name, from, loud] of heard)
      keptRecording(file(name), ac)
        .then((buffer) => {
          if (here.signal.aborted) return;
          const source = new AudioBufferSourceNode(ac, { buffer, loop: true }),
            volume = new GainNode(ac, { gain: 0 });
          source
            .connect(volume)
            .connect(new StereoPannerNode(ac, { pan: side(from) }))
            .connect(all!);
          source.start(0, Math.random() * buffer.duration); // not the same bird at every visit
          volume.gain.setTargetAtTime(loud, ac.currentTime, FADE);
          here.signal.addEventListener('abort', () => {
            volume.gain.setTargetAtTime(0, ac.currentTime, FADE / 2);
            source.stop(ac.currentTime + FADE * 3);
          });
        })
        .catch(() => {}); // the rest is heard without it
  }
  start();
  addEventListener('click', start, { signal: here.signal });
  addEventListener('click', tune, { signal: here.signal });
  // not from a phone that was put away
  document.addEventListener(
    'visibilitychange',
    () => void (document.hidden ? (all?.context as AudioContext)?.suspend() : all && audio()),
    { signal: here.signal },
  );
  return () => here.abort();
}

/** The film of a walk (tools/films.ts) has two steps in 780 ms; five steps are recorded, 0.8 seconds each. */
const STEP = 0.39;
/** The steps of a walk that takes `ms`, going along with who walks. */
export const hearSteps = (from: number, to: number, ms: number, snow: boolean) =>
  play((ac) => {
    keptRecording(file(snow ? 'steps-snow' : 'steps-grass'), ac)
      .then((buffer) => {
        const start = ac.currentTime,
          pan = new StereoPannerNode(ac, { pan: side(from) }),
          volume = new GainNode(ac, { gain: snow ? 0.5 : 0.8 });
        pan.pan.linearRampToValueAtTime(side(to), start + ms / 1000);
        pan.connect(volume).connect(ac.destination);
        for (let i = 0; (i + 0.5) * STEP * 1000 < ms; i++) {
          const step = new AudioBufferSourceNode(ac, { buffer });
          step.connect(pan);
          step.start(start + i * STEP, (i % 5) * 0.8, 0.8);
        }
      })
      .catch(() => {});
  });
