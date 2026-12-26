/** Recorded sounds: each is fetched once, and one that did not come is asked for again the next time. */
const have = new Map<string, Promise<AudioBuffer>>();

export async function recording(file: string, ac: AudioContext): Promise<AudioBuffer> {
  const r = await fetch(file);
  if (!r.ok) throw new Error(r.statusText);
  return ac.decodeAudioData(await r.arrayBuffer());
}
/** A sound that is heard again and again: it stays in memory. */
export function keptRecording(file: string, ac: AudioContext): Promise<AudioBuffer> {
  let sound = have.get(file);
  if (!sound) {
    have.set(file, (sound = recording(file, ac)));
    sound.catch(() => have.delete(file));
  }
  return sound;
}
