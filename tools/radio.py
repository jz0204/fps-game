"""Synthesize the two campaign voices (pass --english for English) locally. No model ships with the game.

Run with sherpa-onnx 1.13.8, NumPy, SciPy, ffmpeg and the multilingual Kokoro v1.1 (Mandarin) or v1.0 (English)
model extracted under .cache/voice. See CREDITS.md for the source and license.
"""

from pathlib import Path
from subprocess import check_output, run
import hashlib
import json
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile
import sherpa_onnx as sherpa

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / ".cache/voice"
ENGLISH = "--english" in sys.argv[1:]
MODEL = DATA / ("kokoro-multi-lang-v1_0" if ENGLISH else "kokoro-multi-lang-v1_1")
OUT = ROOT / "assets/radio"
RATE = 24000
OUT.mkdir(exist_ok=True, parents=True)


def f(name):
    return str(MODEL / name)


def engine():
    model = sherpa.OfflineTtsKokoroModelConfig(
        model=f("model.onnx"),
        voices=f("voices.bin"),
        tokens=f("tokens.txt"),
        data_dir=f("espeak-ng-data"),
        lexicon=f("lexicon-us-en.txt" if ENGLISH else "lexicon-zh.txt"),
        lang="en-us" if ENGLISH else "zh",
    )
    config = sherpa.OfflineTtsConfig(
        model=sherpa.OfflineTtsModelConfig(kokoro=model, num_threads=1),
        max_num_sentences=1,
        silence_scale=0.55,
    )
    if not config.validate():
        raise ValueError("Check the Kokoro model directory")
    return sherpa.OfflineTts(config)


def cut_silence(x):
    # Leave breaths intact, reduce long gaps between sentence fragments.
    n = RATE // 100
    full = len(x) // n
    active = np.flatnonzero(np.max(np.abs(x[: full * n].reshape(full, n)), axis=1) > 0.012)
    if len(active) < 10:
        raise ValueError("Silent line")
    first, last = max(0, active[0] - 3), min(full, active[-1] + 7)
    keep = np.ones(full, bool)
    for a, b in zip(active, active[1:]):
        if b - a > 27:
            keep[a + 14 : b - 12] = False
    return x[first * n : last * n].reshape(-1, n)[keep[first:last]].reshape(-1)


def fit(x, seconds):
    ratio = len(x) / RATE / seconds
    if ratio < 1:
        return x
    if ratio > 1.65:
        print("Long delivery, inspect timing", round(ratio, 3))
    raw = check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-nostdin",
            "-f",
            "f32le",
            "-ar",
            str(RATE),
            "-ac",
            "1",
            "-i",
            "pipe:0",
            "-af",
            "atempo=" + str(ratio),
            "-f",
            "f32le",
            "pipe:1",
        ],
        input=x.astype("<f4").tobytes(),
    )
    return np.frombuffer(raw, "<f4")


def radio(x, speaker, seed):
    # Gentle saturation, a midrange boost and a short squelch at each end.
    rng = np.random.default_rng(seed)
    bp = lambda y, lo, hi: signal.sosfilt(
        signal.butter(3, [lo, hi], fs=RATE, btype="bandpass", output="sos"), y
    )
    x = bp(x, 144 if speaker == 0 else 105, 5350)
    x += 0.45 * bp(x, 1150, 3300)
    x = np.tanh(x * 0.195 / max(np.std(x), 0.001))
    x += 0.047 * np.roll(x, 856)
    x = np.pad(x, (2880, 3480))
    t = np.arange(len(x)) / RATE
    u = t[::-1]
    hiss = bp(rng.standard_normal(len(x)), 660, 5400)
    x += hiss * (0.003 + 0.061 * np.exp(-t * 41) + 0.066 * np.exp(-u * 37))
    x += 0.068 * np.sin(2 * np.pi * (880 if speaker == 0 else 740) * t) * np.exp(-t * 37)
    x *= np.minimum(1, np.minimum(t, u) * 230)
    return x * 0.83 / np.max(np.abs(x))


def render():
    tree = (ROOT / "src/route.js").read_text()
    if ENGLISH:
        tree += "\n" + (ROOT / "src/language.js").read_text()
        tree += "\ncommunications.forEach((line, i) => line[1] = englishRadio[i]);"
    lines = json.loads(
        check_output(["node", "-e", tree + "\nconsole.log(JSON.stringify(communications))"])
    )
    for n, (speaker, text) in enumerate(lines):
        yield str(n + 1).zfill(2), speaker, text, 9.12
    if ENGLISH:
        # Leave a quarter second in each subtitle cue for squelch and fades.
        yield "a", 0, "Recovery, do you copy?", 2.50
        yield "b", 0, "That's a live signal. Someone's still down there.", 2.98
        yield "c", 1, "We're running out of air.", 1.77
        yield "d", 0, "Bring them home.", 1.43
        yield "e", 1, "I can see your lights.", 1.56
        return
    # Shorter takes specifically timed to the trailer edit.
    yield "a", 0, "回收员，能听见吗？", 2.67
    yield "b", 0, "那不是录音。有人还活着。", 3.28
    yield "c", 1, "我们的空气，快用完了。", 2.86
    yield "d", 0, "带他们回家。", 1.53
    yield "e", 1, "我看到你们的灯了。", 2.16


if __name__ == "__main__":
    tts = None
    selected = [arg for arg in sys.argv[1:] if arg != "--english"]
    for name, speaker, line, limit in render():
        if selected and name not in selected:
            continue
        if ENGLISH:
            name = "en-" + name
            line = line.replace("Lan,", "Lahn,")  # Pronunciation of 岚
            sid = 16 if speaker else 5
            speed = 1.02
        else:
            sid = 81 if speaker else 28
            speed = 1.13 if speaker else 1.05
        digest = hashlib.sha256((str(sid) + "/" + str(speed) + "/" + line).encode()).hexdigest()[:14]
        cache = DATA / (digest + ".npy")
        if not cache.exists():
            if not tts:
                tts = engine()
            audio = tts.generate(line, sid=sid, speed=speed)
            assert audio.sample_rate == RATE
            np.save(cache, np.array(audio.samples))
        x = cut_silence(np.load(cache))
        y = radio(fit(x, limit), speaker, int(digest[:8], 16))
        print(name, "raw", round(len(x) / RATE, 2), "on air", round(len(y) / RATE, 2), line, flush=True)
        wave = DATA / (name + ".wav")
        wavfile.write(wave, RATE, (y * 32767).astype(np.int16))
        run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-nostdin",
                "-y",
                "-i",
                str(wave),
                "-map_metadata",
                "-1",
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "80k",
                str(OUT / (name + ".mp3")),
            ],
            check=True,
        )
