"""Compose the original, seamless Card Club background loop.

All instruments are synthesized here. No samples or third-party music are used.
Requires numpy and ffmpeg. The MP3 is the only generated repository asset.
"""
from pathlib import Path
import json
import math
import subprocess
import tempfile
import wave

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RATE = 44100
BPM = 100
BEAT = 60 / BPM
BARS = 8
DURATION = BARS * 4 * BEAT
SIZE = round(RATE * DURATION)
RNG = np.random.default_rng(71426)
MIX = np.zeros((SIZE, 2), dtype=np.float64)


def frequency(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def envelope(t, attack, decay, duration):
    # The final fade removes discontinuities without truncating each note early.
    return np.minimum(1, t / attack) * np.exp(-t / decay) * np.minimum(1, np.maximum(0, duration - t) / .045)


def add(signal, beat, amplitude=1, pan=0):
    indices = (round(beat * BEAT * RATE) + np.arange(len(signal))) % SIZE
    angle = (pan + 1) * math.pi / 4
    # Circular summing carries note and room tails naturally over the loop seam.
    np.add.at(MIX[:, 0], indices, signal * amplitude * math.cos(angle))
    np.add.at(MIX[:, 1], indices, signal * amplitude * math.sin(angle))


def wood(midi, length=.8):
    t = np.arange(round(length * RATE)) / RATE
    f = frequency(midi)
    body = np.sin(2 * math.pi * f * t) * envelope(t, .007, .24, length)
    body += .23 * np.sin(2 * math.pi * f * 2.01 * t) * envelope(t, .004, .075, length)
    body += .075 * np.sin(2 * math.pi * f * 3.95 * t) * envelope(t, .003, .035, length)
    return body


def pluck(midi, length=.75):
    t = np.arange(round(length * RATE)) / RATE
    f = frequency(midi)
    body = sum(np.sin(2 * math.pi * f * n * t) / n ** 2.3 for n in range(1, 6))
    return body * envelope(t, .014, .22, length)


def bass(midi, length=.82):
    t = np.arange(round(length * RATE)) / RATE
    f = frequency(midi)
    body = np.sin(2 * math.pi * f * t) + .14 * np.sin(2 * math.pi * f * 2 * t)
    return body * envelope(t, .025, .37, length)


def brush(length=.085):
    t = np.arange(round(length * RATE)) / RATE
    noise = RNG.standard_normal(len(t))
    # Gentle band-limited texture, avoiding a sharp high-frequency hiss.
    smooth = np.convolve(noise, np.ones(7) / 7, mode='same')
    body = smooth - np.convolve(smooth, np.ones(41) / 41, mode='same')
    return body * envelope(t, .004, .018, length)


def soft_kick(length=.22):
    t = np.arange(round(length * RATE)) / RATE
    phase = 2 * math.pi * (62 * t + 22 * .035 * (1 - np.exp(-t / .035)))
    return np.sin(phase) * envelope(t, .005, .065, length)


# Cmaj7 / Am7 / Fmaj9 / G6 / Cmaj7-E / Am7 / Dm7 / G7.
# Two different four-bar phrases leave room around the player's foreground taps.
chords = [
    (48, [60, 64, 67, 71]), (45, [57, 60, 64, 67]),
    (41, [57, 60, 64, 67]), (43, [59, 62, 67, 69]),
    (40, [60, 64, 67, 71]), (45, [57, 60, 64, 67]),
    (38, [57, 60, 62, 65]), (43, [59, 62, 65, 67]),
]
melody = [
    [(0, 72), (.75, 76), (1.5, 79), (2.5, 76), (3.25, 74)],
    [(.25, 72), (1.25, 69), (2, 72), (3, 76)],
    [(0, 77), (1, 76), (1.75, 72), (3, 74)],
    [(.25, 71), (1.25, 74), (2, 79), (3.25, 74)],
    [(0, 76), (.75, 79), (1.5, 81), (2.5, 79), (3.25, 76)],
    [(.25, 72), (1.25, 76), (2.25, 72), (3, 69)],
    [(0, 74), (1, 77), (1.75, 76), (2.75, 74)],
    [(.25, 71), (1.25, 74), (2.25, 71), (3.25, 67)],
]

for bar, (root, tones) in enumerate(chords):
    base = bar * 4
    for step, tone in enumerate(tones):
        add(pluck(tone), base + step + .42, .045, -.30 if step % 2 else .30)
    add(bass(root), base, .073, -.08)
    add(bass(root + 7), base + 2.25, .052, .08)
    for beat in [0, 2]:
        add(soft_kick(), base + beat, .037)
    for step in range(8):
        add(brush(), base + step * .5 + (.035 if step % 2 else 0), .055 if step % 2 else .034, .32 if step % 2 else -.32)
    for i, (offset, note) in enumerate(melody[bar]):
        add(wood(note), base + offset, .17 if i == 0 else .146, .12 * math.sin(bar + i))

dry = MIX.copy()
for delay, amount in [(0.105, .075), (.225, .045), (.36, .026)]:
    MIX += np.roll(dry[:, ::-1], round(delay * RATE), axis=0) * amount
MIX -= MIX.mean(axis=0, keepdims=True)
MIX = np.tanh(MIX * 1.05)
MIX *= .82 / max(.001, np.max(np.abs(MIX)))
pcm = np.rint(MIX * 32767).astype('<i2')
target = ROOT / 'assets' / 'bgm.mp3'
target.parent.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix='card-club-music-') as tmp:
    wav = Path(tmp) / 'bgm.wav'
    with wave.open(str(wav), 'wb') as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(RATE)
        output.writeframes(pcm.tobytes())
    subprocess.run([
        'ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav),
        '-codec:a', 'libmp3lame', '-b:a', '80k', '-write_xing', '1',
        '-metadata', 'title=Little Card Club', '-metadata', 'artist=Original game soundtrack',
        str(target),
    ], check=True)

peak = float(np.max(np.abs(MIX)))
rms = float(np.sqrt(np.mean(MIX ** 2)))
print(json.dumps({
    'output': str(target), 'bpm': BPM, 'bars': BARS,
    'loop_seconds': DURATION, 'bytes': target.stat().st_size,
    'pcm_peak_dbfs': 20 * math.log10(peak), 'pcm_rms_dbfs': 20 * math.log10(rms),
    'seam_sample_delta': float(np.max(np.abs(MIX[0] - MIX[-1]))),
    'original_synthesis': True,
}, indent=2))
