"""Build one gapless sample bank from the attributed CC BY 3.0 recordings in CREDITS.md."""

from array import array
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from subprocess import check_output, run
from urllib.request import urlopen
from zipfile import ZipFile
import sys

ROOT = Path(__file__).resolve().parents[1]
URL = "https://opengameart.org/sites/default/files/footsteps_0.zip"
SHA256 = "542564e7f6b3a0b89a0d08542438e030e77a46303855fe5bf1644a48185861e9"
RATE = 24000


def read_bank(archive):
    # Fixed half-second slots let a single WebAudio buffer serve all surfaces.
    members = [(kind, i) for kind in ["boots", "metal", "water"] for i in range(1, 5)]
    members.append(("mech", 0))
    pcm = array("f")
    for kind, index in members:
        raw = archive.read(f"footsteps/{kind}/{index}.ogg")
        clip = array(
            "f",
            check_output(
                [
                    "ffmpeg",
                    "-nostdin",
                    "-v",
                    "error",
                    "-i",
                    "pipe:0",
                    "-ar",
                    str(RATE),
                    "-ac",
                    "1",
                    "-f",
                    "f32le",
                    "pipe:1",
                ],
                input=raw,
            ),
        )
        assert 0 < len(clip) < RATE * 0.46
        peak = max(map(abs, clip))
        rms = (sum(x * x for x in clip) / len(clip)) ** 0.5
        scale = min(0.815 / peak, 0.115 / rms)
        pcm.extend(x * scale * min(1, i / 24, (len(clip) - i) / 172) for i, x in enumerate(clip))
        pcm.extend([0.0] * (RATE // 2 - len(clip)))
    return pcm.tobytes()


if __name__ == "__main__":
    data = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urlopen(URL, timeout=35).read()
    if sha256(data).hexdigest() != SHA256:
        raise ValueError("Unexpected source ZIP, check the authors and license before importing")
    with ZipFile(BytesIO(data)) as archive:
        pcm = read_bank(archive)
    run(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(RATE),
            "-ac",
            "1",
            "-i",
            "pipe:0",
            "-map_metadata",
            "-1",
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "96k",
            "-metadata",
            "artist=Eelke, EminYILDIRIM, swuing, Lee Barkovich, congusbongus",
            "-metadata",
            "copyright=CC BY 3.0, see CREDITS.md",
            str(ROOT / "assets/steps.mp3"),
        ],
        input=pcm,
        check=True,
    )
