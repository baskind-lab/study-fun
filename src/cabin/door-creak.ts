/** 🚪 An old barn door: the latch, then the hinges. Made from Kenney's "RPG Audio" recordings (CC0). */
import { play } from '../sounds.ts';
import { keptRecording } from '../device/recordings.ts';
import file from '../sounds/door-creak.mp3';

export const creak = () =>
  play((ac) => {
    keptRecording(file, ac)
      .then((buffer) => {
        // no two doors are alike
        const door = new AudioBufferSourceNode(ac, { buffer, playbackRate: 0.92 + Math.random() * 0.16 });
        door.connect(ac.destination);
        door.start();
      })
      .catch(() => {}); // not heard this time
  });
