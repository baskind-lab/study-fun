/**
 * 🔊 Reading aloud: a recorded voice (public/voice, made by tools/voice.py) for the sentences, Hebrew and English, that
 * come back again and again; sums whose numbers change every time are read by the device's own voice.
 */
import { audio } from '../sounds.ts';
import { fingerprint } from '../util.ts';
import { recording } from './recordings.ts';

/** A text is recorded sentence by sentence. */
export const sentences = (text: string) => text.trim().split(/(?<=[.?!…])\s+/);
/** Each sentence's recording is named by the fingerprint of its text; the list keeps the last five characters of each name. */
const TAIL = 5;
let recorded: Set<string> | undefined;

/** Goes up with every text, so a recording that arrives late, after another was asked for, stays silent. */
let turn = 0,
  playing: AudioBufferSourceNode[] = [];
/** Told when reading begins and when it ends. */
let told: (reads: boolean) => void = () => {};
export const onSpeech = (f: typeof told) => void (told = f);
/** Stops what is being read. */
export function hush() {
  turn++;
  told(false);
  for (const s of playing) s.stop();
  playing = [];
  globalThis.speechSynthesis?.cancel();
}
/** The recordings of a text; none if one of its sentences has no recording, or cannot be fetched. */
async function recordings(text: string, ac: AudioContext): Promise<AudioBuffer[]> {
  recorded ??= new Set((await import('./recorded.json')).default.match(/.{5}/g));
  const keys = sentences(text).map(fingerprint);
  if (!keys.every((k) => recorded!.has(k.slice(-TAIL)))) return [];
  return Promise.all(keys.map((k) => recording(`voice/${k}.ogg`, ac)));
}
function device(text: string, lang: string) {
  if (!('speechSynthesis' in globalThis)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'en' ? 'en-US' : 'he-IL';
  u.rate = 0.8;
  u.onend = () => told(false);
  speechSynthesis.speak(u);
}
/** Reads a text aloud, in Hebrew or in English (lang 'en'). */
export async function speak(text: string, lang = 'he') {
  if (!text) return;
  hush();
  const mine = turn,
    ac = audio(),
    found = ac ? await recordings(text, ac).catch(() => []) : [];
  if (mine !== turn) return;
  told(true);
  if (!ac || !found.length) return device(text, lang);
  let at = ac.currentTime;
  playing = found.map((buffer) => {
    const s = new AudioBufferSourceNode(ac, { buffer });
    s.connect(ac.destination);
    s.start(at);
    at += buffer.duration + 0.25;
    return s;
  });
  playing.at(-1)!.onended = () => mine === turn && told(false);
}
// Any element with data-say="..." reads its text when tapped.
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-say]');
  if (b?.dataset.say) void speak(b.dataset.say, b.dataset.lang);
});
