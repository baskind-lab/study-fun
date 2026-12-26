#!/usr/bin/env python3
"""What is heard outside the cabin: pieces of real recordings (CC0, from Freesound), made to go round and round.

Run after a change here:  pip install numpy scipy soundfile && python3 tools/nature_sounds.py <loops> <steps>
<loops>: the folder sounds/ of github.com/funcoder/omarchy-ambient, which names every recording and who made it.
<steps>: Kenney's "Impact Sounds". Writes src/sounds/*.ogg (needs ffmpeg).
"""
import subprocess, sys
from pathlib import Path

import numpy as np
import soundfile
from scipy.signal import butter, sosfilt

OUT = Path(__file__).parent.parent / 'src/sounds'
RATE = 48_000
FADE = 2  # seconds in which the end of a loop turns into its beginning
LOUD = 0.05  # how loud every recording is, on average
LOOPS = {  # where the piece starts, its length in seconds, and the rumble (Hz) that is taken off
    'birds': (0, 46, 400), 'crickets': (0, 24, 1000), 'wind': (0, 40, 60), 'waves': (28, 40, 60), 'stream': (20, 24, 100), 'rain': (4, 24, 100),
}
STEPS, PACE = 5, 0.8  # recorded steps, and the seconds each has in the file


def write(name, sound):
    level = min(LOUD / np.sqrt((sound ** 2).mean()), 0.9 / np.abs(sound).max())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1',
                    '-c:a', 'libopus', '-b:a', '40k', OUT / f'{name}.ogg'], input=(sound * level).astype(np.float32).tobytes(), check=True)


def loop(file, start, length, rumble):
    sound, rate = soundfile.read(file)
    assert rate == RATE, f'{file}: {rate} Hz'
    sound = sosfilt(butter(2, rumble, 'highpass', fs=RATE, output='sos'), sound.mean(1))[start * RATE: (start + length + FADE) * RATE]
    seam, turn = FADE * RATE, np.linspace(0, np.pi / 2, FADE * RATE)
    sound[:seam] = sound[:seam] * np.sin(turn) + sound[-seam:] * np.cos(turn)
    return sound[:-seam]


def steps(folder, ground):
    row = np.zeros(int(STEPS * PACE * RATE))
    for i in range(STEPS):
        sound, rate = soundfile.read(folder / f'footstep_{ground}_{i:03}.ogg')
        sound = np.interp(np.arange(0, len(sound), rate / RATE), np.arange(len(sound)), sound.mean(1))
        at = int(i * PACE * RATE)
        row[at: at + len(sound)] = sound[:int(PACE * RATE)]
    return row


if __name__ == '__main__':
    loops, walks = map(Path, sys.argv[1:3])
    for name, piece in LOOPS.items():
        write(name, loop(loops / f'{name}.ogg', *piece))
    for ground in ('snow', 'grass'):
        write(f'steps-{ground}', steps(walks, ground))
