"""ECHO BELOW • an original 48-second stereo cue at 120 bpm, synced to src/film.js.
Render with Python 3, NumPy and SciPy. All oscillators, drums and reverb tails are synthesized here.
"""

import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
from functools import lru_cache
import os
import subprocess

RATE, LENGTH = 48000, 48
ROOT = Path(__file__).resolve().parents[1]
ENGLISH = os.environ.get("FILM_LANG") == "en"
OUT = ROOT / ".cache" / ("master-en.wav" if ENGLISH else "master.wav")
OUT.parent.mkdir(exist_ok=True)
rng = np.random.default_rng(78027)
tau = np.pi * 2
mix = np.zeros((LENGTH * RATE, 2), np.float64)
send = np.zeros_like(mix)


def timeline(duration):
    return np.arange(round(RATE * duration)) / RATE


def pitch(key):
    return 440 * 2 ** ((key - 69) / 12)


def envelope(t, a=0.014, r=0.35):
    return np.minimum(np.minimum(t / a, 1), np.maximum(0, (len(t) / RATE - t) / r)) ** 1.4


def add(start, x, gain=1, pan=0, wet=0.16):
    s = int(start * RATE)
    if s >= len(mix):
        return
    if s < 0:
        x = x[-s:]
        s = 0
    x = x[: len(mix) - s]
    theta = (pan + 1) * np.pi / 4
    lr = np.array([np.cos(theta), np.sin(theta)])
    y = gain * lr * (x[:, None] if x.ndim == 1 else x)
    mix[s : s + len(x)] += y
    if wet:
        send[s : s + len(x)] += y * wet


def filter_audio(x, lo, hi, order=2):
    return signal.sosfilt(
        signal.butter(order, [lo, hi], btype="bandpass", fs=RATE, output="sos"), x, axis=0
    )


def wind(t, lo, hi):
    x = filter_audio(rng.standard_normal(len(t)), lo, hi)
    return x / (np.std(x) + 1e-6)


def ambience(start, d, level):
    t = timeline(d)
    for channel in [-1, 1]:
        surf = wind(t, 52, 345) * (0.78 + 0.21 * np.sin(t * 2.7 + channel * 0.4 + np.sin(t * 0.73)))
        hiss = wind(t, 980, 7290) * (0.36 + 0.21 * np.sin(t * 1.74))
        air = wind(t, 212, 480) * (0.12 + 0.083 * np.sin(t * 3.5 + channel * 0.5))
        add(start, (surf + 0.42 * hiss + air) * envelope(t, 0.65, 1.9), level, channel * 0.86, 0.12)


def bell(start, key, vol, pan=0, d=3.41):
    t = timeline(d)
    f = pitch(key)
    x = 0
    for n, v in [(1, 1), (2.002, 0.31), (3.004, 0.115), (4.024, 0.046), (6.071, 0.039), (11.41, 0.011)]:
        x += np.sin(tau * n * f * t + np.sin(t * 5.9) * 0.043 * n) * v * np.exp(-t * (0.82 + 0.41 * n))
    x += wind(t, 320, 4650) * 0.11 * np.exp(-t * 85)
    add(start, x * envelope(t, 0.004, 0.5), vol, pan, 0.72)


def strings(start, notes, d, vol, brass=False):
    t = timeline(d)
    for i, midi in enumerate(notes):
        freq = pitch(midi)
        pan = (i / (len(notes) - 1) - 0.5) * 1.22 if len(notes) > 1 else 0
        for j in range(3):
            vib = 0.026 * np.sin(t * (25.4 + rng.uniform(0, 7)) + rng.uniform(0, tau))
            phase = (
                tau * freq * (t * (1 + 0.0027 * (j - 1)) + 0.00026 * np.sin(t * 3.14 + j))
                + vib
                + rng.uniform(0, tau)
            )
            x = 0
            for n in range(1, 14 if brass else 8):
                strength = n ** (-0.97 if brass else -1.33)
                x += (
                    np.sin(phase * n)
                    * strength
                    * (0.78 + 0.22 * np.sin(t * (2.7 + n * 0.41) + i * 0.5 + j))
                )
            x = filter_audio(x, 42, 1780 if brass else 2850)
            env = envelope(t, 0.113 if brass else 0.73, 0.74)
            if brass:
                env *= 0.91 + 0.18 * np.sin(t * 4) * np.exp(-t)
            add(start + 0.011 * j, env * x, vol / (2.1 if brass else 3), pan + (j - 1) * 0.18, 0.35)


def bow(start, key, d, vol, pan):
    t = timeline(d)
    f = pitch(key)
    phase = tau * f * t + 0.035 * np.sin(t * 34)
    x = sum(np.sin(phase * n) * (1 / n) * np.exp(-n * t * 0.46) for n in range(1, 12))
    x += wind(t, 380, 3270) * 0.07 * np.exp(-t * 49)
    add(start, x * envelope(t, 0.026, d * 0.69), vol, pan, 0.32)


def drum(start, base, vol, pan=0, heavy=False):
    t = timeline(3 if heavy else 1.2)
    phase = tau * base * (t + 0.011 * (1 - np.exp(-t * 77)) + 0.08 * (1 - np.exp(-t * 3)))
    tone = (np.sin(phase) + 0.43 * np.sin(phase * 1.489) + 0.27 * np.sin(phase * 2.015)) * np.exp(
        -t * (2.34 if heavy else 6.2)
    )
    skin = wind(t, 124, 524) * np.exp(-t * 13) * 0.39
    stick = wind(t, 830, 5450) * np.exp(-t * 41) * 0.18
    x = np.tanh((tone + skin + stick) * 1.4) * envelope(t, 0.0013, 0.23)
    add(start, x, vol, pan, 0.35 if heavy else 0.23)
    if heavy:
        add(
            start + 0.083,
            wind(t, 28, 135) * np.exp(-t * 1.74) * envelope(t, 0.015, 0.6),
            vol * 0.39,
            0,
            0.31,
        )
        add(
            start + 0.047,
            wind(t, 560, 3700) * np.exp(-t * 3.1) * envelope(t, 0.007, 0.42),
            vol * 0.105,
            -pan,
            0.52,
        )


def sweep(stop, d, vol, direction=1):
    start = stop - d
    t = timeline(d)
    q = t / d
    noise = wind(t, 96, 2290) * 0.62 + wind(t, 1990, 9880) * q * 0.16
    rise = 0.38 * np.sin(tau * (t * 56 + t * q * 36)) + 0.29 * np.sin(tau * (t * 224 + t * q * 144))
    y = (noise + rise) * q**2 * envelope(t, 0.21, 0.087)
    add(start, y * (1 - q), vol, -direction * 0.93, 0.33)
    add(start, y * q, vol, direction * 0.89, 0.35)


def servo(start, d, base, vol, lr):
    t = timeline(d)
    s = t / d
    phase = tau * base * (t + 0.052 * np.sin(t * 3) + 0.021 * np.sin(t * 1.38))
    tone = np.sin(phase) * 0.53 + 0.36 * np.sin(phase * 2.044) + 0.2 * np.sin(phase * 8.04)
    noise = wind(t, 113, 936) * 0.89
    x = (tone + noise) * (0.49 + 0.53 * np.sin(phase * 0.47) ** 4) * envelope(t, 0.27, 0.37)
    add(start, x * (1 - s), vol, -lr, 0.2)
    add(start, x * s, vol, lr, 0.2)


def impulse(start, base, vol, pan):
    t = timeline(0.9)
    x = wind(t, 470, 8820) * 0.42 * np.exp(-t * 35) + wind(t, 170, 1200) * 0.43 * np.exp(-t * 15)
    x += 0.79 * np.sin(tau * base * (t + 0.031 * (1 - np.exp(-65 * t)))) * np.exp(-t * 24)
    x += 0.28 * np.sin(tau * base * 4.5 * (t + 0.031 * (1 - np.exp(-65 * t)))) * np.exp(-t * 31)
    x += 0.23 * wind(t, 64, 270) * np.exp(-t * 9)
    add(start, np.tanh(x * 1.6) * envelope(t, 0.0011, 0.14), vol, pan, 0.2)
    # Delayed bright contact on the machine.
    t = timeline(0.43)
    y = (wind(t, 1800, 10400) * 0.28 + np.sin(tau * t * 2113) * 0.21) * np.exp(-t * 29)
    add(start + 0.047, y, vol * 0.64, -pan, 0.42)


def sonar(start, d, f, vol):
    t = timeline(d)
    phase = tau * f * (t + 0.00014 * np.sin(t * 8.52))
    x = np.sin(phase) + 0.28 * np.sin(phase * 1.991)
    add(start, x * envelope(t, 0.009, min(d * 0.37, 0.4)) * np.exp(-t * 0.53), vol, 0, 0.79)


# Prologue. The radio repeats the six-short / one-long pattern described in the campaign.
ambience(0, 9.6, 0.067)
ambience(8, 31, 0.034)
ambience(39, 9, 0.054)
strings(-0.84, [38, 45, 52, 53], 5.67, 0.15)
strings(3.54, [34, 41, 50, 57], 5.71, 0.14)
bell(0.53, 74, 0.118, -0.32)
bell(2.25, 69, 0.096, 0.31)
for k in range(6):
    sonar(1.18 + k * 0.22, 0.122, 586.88, 0.087)
sonar(2.52, 0.75, 586.88, 0.105)
sweep(4, 0.91, 0.129)
drum(4, 40, 0.51, heavy=True)
servo(4.22, 4.21, 66, 0.091, 0.7)
servo(5.28, 2.66, 101, 0.075, -0.83)
for i in range(6):
    drum(5.23 + 0.32 * i, 118, 0.062 + i * 0.011, -0.41)
sweep(8, 1.64, 0.207, -1)
sonar(8.018, 1.83, 292.6, 0.141)
bell(8.035, 81, 0.073, 0.33)
# Emerge from the quiet pressure interlock into the first encounter.
chords = [
    (9.48, 4.91, [38, 45, 50, 53, 64]),
    (13.6, 2.92, [34, 41, 50, 57]),
    (15.68, 4.7, [38, 45, 53, 57, 65]),
    (19.6, 3.88, [34, 41, 53, 62, 65]),
    (22.7, 3.88, [36, 43, 52, 55, 64]),
    (27.7, 3.95, [38, 45, 50, 53, 57]),
    (30.6, 3.9, [34, 41, 50, 53, 65]),
    (33.59, 3.02, [36, 43, 48, 52, 55, 64]),
    (35.55, 3.49, [33, 40, 49, 55, 64]),
]
for start, d, chord in chords:
    strings(start, chord, d, 0.156 if start < 26 else 0.188)
for at, key in [
    (10, 38),
    (14, 34),
    (16, 38),
    (20, 34),
    (23, 36),
    (28, 38),
    (31, 34),
    (34, 36),
    (36, 33),
    (37, 33),
]:
    drum(at, pitch(key) * 0.61, 0.46 if at < 26 else 0.59, heavy=True)
    if at in [16, 20, 28, 31, 34, 37]:
        strings(at, [key, key + 7, key + 12], 2.43, 0.24, True)
for j in range(24):
    i = 10 + j * 0.25
    n = ([50, 57, 62, 57, 53, 57, 65, 57] if i < 14 else [46, 53, 58, 53, 50, 53, 62, 53])[j % 8]
    bow(i, n, 0.32, 0.062 + 0.006 * j, (-1) ** j * 0.53)
servo(10, 3.87, 177, 0.063, -0.38)
servo(13.88, 2.58, 65, 0.125, 0.78)
for at in [10.04, 11.97, 12.52, 13.07, 14.02, 14.53, 15.02, 15.5, 15.75]:
    drum(at + 0.014, 96, 0.133 if at < 14 else 0.21, 0.42)
sweep(16, 3.32, 0.248)
for start, length, interval, key in [
    (16, 3.38, 0.129, 112),
    (23, 2.34, 0.64, 77),
    (31, 2.41, 0.54, 138),
    (36, 0.67, 0.34, 73),
    (37, 1.78, 0.12, 101),
]:
    for at in np.arange(start + interval, start + length, interval):
        impulse(at, key, 0.52 if interval > 0.21 else 0.34, 0.13)
    drum(start + length, 49, 0.73, -0.12, True)
for at, duration in [(16, 9.91), (28, 10.81)]:
    for i in np.arange(at, at + duration, 0.25):
        if abs(i - round(i)) < 0.01:
            drum(i + 0.017, 83, 0.242, 0.26)
        if i % 1 == 0.5:
            drum(i, 103, 0.174, -0.36)
        if i > 34:
            drum(i + 0.08, 156, 0.125, 0.52)
        root = 38 if i < 20 or 28 <= i < 31 else 34 if i < 23 or 31 <= i < 34 else 36 if i < 36 else 33
        n = root + [12, 19, 24, 19, 15, 19, 27, 19][int(i * 4) % 8]
        bow(i, n, 0.26, 0.149, (-1) ** int(i * 4) * 0.53)
for at, key, pan in [
    (16, 74, -0.35),
    (17.5, 69, 0.16),
    (19, 65, 0.35),
    (20, 74, -0.29),
    (21, 77, 0.23),
    (22, 81, 0.26),
    (23, 79, -0.26),
    (24.5, 76, 0.33),
]:
    bell(at, key, 0.149, pan)
sweep(20, 1.53, 0.195)
sweep(23, 1.03, 0.14, -1)
sweep(26, 1.23, 0.23)
servo(20, 3, 109, 0.096, 0.74)
sonar(26.07, 1.54, 440, 0.148)
bell(26.01, 74, 0.17, 0.16)
sweep(28, 1.19, 0.257)
servo(28, 3.27, 48, 0.168, 0.28)
servo(29.1, 1.88, 121, 0.089, -0.51)
for at in [31, 34, 36, 37]:
    sweep(at, 0.57, 0.17, (-1) ** at)
for j in range(12):
    at = 36 + j * 0.25
    drum(at + 0.127, 146, 0.11 + j * 0.01, (-1) ** j * 0.66)
sweep(39, 3.25, 0.339, -1)
# Cut to silence, then a final, unresolved D minor add 9 chord.
mix[int(RATE * 38.92) : int(RATE * 39.5)] *= np.linspace(1, 0, int(RATE * 39.5) - int(RATE * 38.92))[
    :, None
]
sonar(39.48, 2.3, 586.88, 0.11)
bell(39.69, 74, 0.147, -0.32)
bell(40.67, 69, 0.115, 0.34)
sweep(42, 1.66, 0.204)
drum(42, 42, 0.754, heavy=True)
strings(41.98, [38, 45, 50, 53, 64, 69], 5.71, 0.193)
strings(42, [38, 45, 50], 2.53, 0.218, True)
bell(42.03, 77, 0.212, 0.24)
bell(43.05, 76, 0.153, -0.21)
bell(44.54, 74, 0.134, 0)
sonar(45.74, 0.93, 292.6, 0.076)
# Anchor five short radio lines in the centre. Make room in the music before
# each entrance and restore the score slowly after the transmission.
for mark, at, level in [
    ("a", 3.39, 0.174),
    ("b", 7.23, 0.181),
    ("c", 12.61, 0.18),
    ("d", 26.18, 0.177),
    ("e", 39.85, 0.129),
]:
    if ENGLISH:
        mark = "en-" + mark
    audio = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-nostdin",
            "-i",
            str(ROOT / "assets/radio" / (mark + ".mp3")),
            "-ar",
            str(RATE),
            "-ac",
            "1",
            "-f",
            "f32le",
            "pipe:1",
        ]
    )
    voice = np.frombuffer(audio, "<f4").astype(np.float64)
    voice /= np.std(voice) + 1e-6
    start = round((at - 0.17) * RATE)
    t = np.arange(len(voice) + int(0.55 * RATE)) / RATE
    dip = 1 - 0.51 * np.minimum(np.minimum(t / 0.155, np.maximum(0, (len(t) / RATE - t) / 0.38)), 1)
    mix[start : start + len(t)] *= dip[:, None]
    send[start : start + len(t)] *= dip[:, None]
    add(at, voice, level * 1.41, 0, 0.081)
# A damped stereo impulse response, with early metal reflections and a decorrelated tail.
t = timeline(3.36)
for i in range(2):
    ir = wind(t, 115, 4830) * np.exp(-t * 3.15) + wind(t, 83, 1070) * np.exp(-t * 1.91)
    ir *= envelope(t, 0.06, 0.44)
    ir *= 0.48 / np.linalg.norm(ir)
    for seconds, weight in [(0.041, 0.38), (0.076, 0.247), (0.193, 0.19), (0.267, 0.13), (0.36, 0.08)]:
        ir[round((seconds + 0.0028 * i) * RATE)] += weight
    fx = signal.oaconvolve(send[:, i] + 0.28 * send[:, 1 - i], ir)
    mix[:, i] += fx[: len(mix)]
mix = filter_audio(mix, 27, 17500)
# Keep the bass centred and leave the last few frames silent.
bass = signal.sosfilt(signal.butter(2, 96, fs=RATE, output="sos"), mix, axis=0)
mix += bass.mean(axis=1, keepdims=True) - bass
mix = np.tanh(mix * 0.78) * 0.84
mix *= envelope(timeline(LENGTH), 0.027, 1.79)[:, None]
print("Peak", float(np.abs(mix).max()), "RMS", float(np.sqrt(np.mean(mix**2))))
wavfile.write(OUT, RATE, (mix * 32767).astype(np.int16))
print(OUT)
# Compressed copy for the realtime menu preview and offline standalone bundle.
subprocess.run(
    [
        "ffmpeg",
        "-v",
        "error",
        "-nostdin",
        "-y",
        "-i",
        str(OUT),
        "-map_metadata",
        "-1",
        "-codec:a",
        "libmp3lame",
        "-b:a",
        "192k",
        str(ROOT / "assets" / ("echo-below-en.mp3" if ENGLISH else "echo-below.mp3")),
    ],
    check=True,
)
