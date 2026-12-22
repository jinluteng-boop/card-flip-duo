#!/usr/bin/env python3
"""Build the original shell-crackle effect offline; runtime only plays the MP3."""

from pathlib import Path
import subprocess

import numpy as np


RATE = 44100
DURATION = 0.52
SEED = 20261221
OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "crack.mp3"


def soft_band_noise(count, rng, low, high):
    """Broad papery noise with smooth roll-offs, without piercing top-end hiss."""
    samples = rng.standard_normal(count)
    frequencies = np.fft.rfftfreq(count, 1 / RATE)
    high_pass = 1 - np.exp(-((frequencies / low) ** 4))
    low_pass = np.exp(-((frequencies / high) ** 4))
    shaped = np.fft.irfft(np.fft.rfft(samples) * high_pass * low_pass, n=count)
    return shaped / max(np.sqrt(np.mean(shaped * shaped)), 1e-9)


def generate():
    rng = np.random.default_rng(SEED)
    signal = np.zeros(round(DURATION * RATE), dtype=np.float64)
    # A firm initial shell split followed by small, softer fragments.
    events = [
        (0.010, 1.00), (0.034, 0.64), (0.069, 0.48), (0.103, 0.40),
        (0.143, 0.32), (0.181, 0.28), (0.225, 0.22), (0.274, 0.17),
        (0.330, 0.12), (0.390, 0.07)
    ]
    for index, (start, gain) in enumerate(events):
        length = round((0.067 if index < 2 else 0.050) * RATE)
        t = np.arange(length) / RATE
        attack = 1 - np.exp(-t / 0.0007)
        noise = soft_band_noise(length, rng, 650, 5700)
        grain = noise * attack * np.exp(-t / (0.008 + rng.uniform(0, 0.005)))
        # Short, inharmonic shell resonances add a clear crack without a bell tone.
        shell = np.zeros(length)
        for frequency, weight in [(960, 0.34), (1730, 0.24), (2810, 0.15)]:
            pitch = frequency * rng.uniform(0.93, 1.07)
            shell += weight * np.sin(2 * np.pi * pitch * t) * np.exp(-t / 0.011)
        pulse = gain * attack * (0.70 * grain + 0.30 * shell)
        pulse *= np.minimum(1, np.maximum(0, (length - 1 - np.arange(length)) / 120))
        offset = round((start + (rng.uniform(-0.0015, 0.0015) if index else 0)) * RATE)
        usable = min(length, len(signal) - offset)
        signal[offset:offset + usable] += pulse[:usable]

    # A faint crumb tail joins the individual cracks without sustaining a hiss.
    t = np.arange(len(signal)) / RATE
    tail = soft_band_noise(len(signal), rng, 1000, 4200)
    signal += 0.016 * tail * (1 - np.exp(-t / 0.020)) * np.exp(-t / 0.090)
    signal *= np.minimum(1, t / 0.006) * np.minimum(1, (DURATION - t) / 0.025)
    signal -= signal.mean()
    signal *= 0.56 / max(np.max(np.abs(signal)), 1e-9)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
        "-codec:a", "libmp3lame", "-b:a", "96k", "-ar", str(RATE),
        "-map_metadata", "-1",
        "-metadata", "title=Original soft-shell crackle",
        "-metadata", "comment=Original deterministic offline synthesis for Squishy Lab",
        str(OUTPUT)
    ], input=signal.astype("<f4").tobytes(), check=True)
    rms = np.sqrt(np.mean(signal * signal))
    print("Created", OUTPUT)
    print("Source: mono, 44100 Hz, %.2f s; peak %.2f dBFS, RMS %.2f dBFS" % (
        DURATION, 20 * np.log10(np.max(np.abs(signal))), 20 * np.log10(rms)
    ))


if __name__ == "__main__":
    generate()
