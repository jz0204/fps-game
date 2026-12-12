"""Validate the playable bundle and both mastered movies, then assemble an offline release."""

import argparse
import hashlib
import json
from pathlib import Path
from subprocess import check_output, run
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

ROOT = Path(__file__).resolve().parents[1]
MOVIE = ROOT / "dist/Echo-Below-Trailer.mp4"
ENGLISH_MOVIE = ROOT / "dist/Echo-Below-Trailer-EN.mp4"
GAME = ROOT / "dist/Echo-Below.html"
SUBTITLES = [ROOT / "tools" / (x + ".srt") for x in ("zh-Hans", "en")]
MEMBERS = {
    "PLAY.txt": ROOT / "PLAY.txt",
    GAME.name: GAME,
    MOVIE.name: MOVIE,
    ENGLISH_MOVIE.name: ENGLISH_MOVIE,
    "LICENSE": ROOT / "LICENSE",
    "Subtitles/Echo-Below-Trailer.zh-Hans.srt": SUBTITLES[0],
    "Subtitles/Echo-Below-Trailer.en.srt": SUBTITLES[1],
    "CREDITS.md": ROOT / "CREDITS.md",
    "cover.jpg": ROOT / "docs/cover.jpg",
}


def require(value, reason):
    if not value:
        raise RuntimeError(reason)


def check_release():
    html = GAME.read_text("utf-8")
    require(f'data-movie="{MOVIE.name}"' in html, "Movie location is not relative to the game")
    require(f'data-movie-en="{ENGLISH_MOVIE.name}"' in html, "English movie path is not relative")
    require(
        "<script src=" not in html and 'href="style.css"' not in html, "Missing inline source files"
    )
    for tag in [
        "data:image/jpeg",
        "data:image/png",
        "data:audio/mpeg",
        "data:application/octet-stream",
    ]:
        require(tag in html, f"Expected embedded {tag}")
    check_movie(MOVIE, "zho")
    check_movie(ENGLISH_MOVIE, "eng")


def check_movie(path, language):
    info = json.loads(
        check_output(
            ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)]
        )
    )
    video, audio, zh, en = info["streams"]
    require(int(info["format"]["size"]) < 100 * 1024**2, "MP4 exceeds repository file limit")
    require(abs(float(info["format"]["duration"]) - 48) < 0.002, "Unexpected movie duration")
    require(
        (
            video["codec_name"],
            video["width"],
            video["height"],
            video["avg_frame_rate"],
            video["pix_fmt"],
            video["color_space"],
            int(video["nb_frames"]),
        )
        == ("h264", 1920, 1080, "24/1", "yuv420p", "bt709", 1152),
        "Unexpected video format",
    )
    require(
        (audio["codec_name"], audio["channels"], audio["sample_rate"]) == ("aac", 2, "48000"),
        "Expected 48 kHz stereo AAC",
    )
    require(audio["tags"]["language"] == language, f"Wrong audio language in {path.name}")
    for track in (audio, video):
        require(abs(float(track["duration"]) - 48) < 0.025, "A/V duration mismatch")
    for i, (track, code, source) in enumerate(zip((zh, en), ("zho", "eng"), SUBTITLES)):
        require(
            track["codec_name"] == "mov_text" and track["tags"]["language"] == code,
            "Bad subtitle track",
        )
        data = (
            check_output(
                [
                    "ffmpeg",
                    "-v",
                    "error",
                    "-nostdin",
                    "-i",
                    str(path),
                    "-map",
                    f"0:s:{i}",
                    "-f",
                    "srt",
                    "-",
                ]
            )
            .decode("utf-8")
            .replace("\r\n", "\n")
        )
        require(
            source.read_text("utf-8").strip() == data.strip(), f"{code} subtitle time or text differs"
        )
    run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-xerror",
            "-nostdin",
            "-i",
            str(path),
            "-map",
            "0:v",
            "-map",
            "0:a",
            "-f",
            "null",
            "-",
        ],
        check=True,
    )
    print(f"Decoded {path.name} and checked the audio language and both subtitle tracks.")


def digest(file):
    hasher = hashlib.sha256()
    while chunk := file.read(512 * 1024):
        hasher.update(chunk)
    return hasher.hexdigest()


def package(dest):
    require(dest.suffix.lower() == ".zip", "Please provide a .zip destination")
    dest.parent.mkdir(exist_ok=True, parents=True)
    with NamedTemporaryFile(dir=dest.parent, suffix=".zip.part", delete=False) as f:
        tmp = Path(f.name)
    try:
        with ZipFile(tmp, "w") as out:
            for name, path in MEMBERS.items():
                # Stable entry names, permissions and dates allow clean reproducible rebuilds.
                member = ZipInfo("Echo-Below/" + name, (2026, 12, 11, 0, 0, 0))
                member.external_attr = 0o100644 << 16
                method = ZIP_STORED if path.suffix in (".mp4", ".jpg") else ZIP_DEFLATED
                out.writestr(member, path.read_bytes(), compress_type=method)
        with ZipFile(tmp) as archive:
            require(archive.testzip() is None, "Archive integrity failure")
            for name, path in MEMBERS.items():
                with path.open("rb") as original, archive.open("Echo-Below/" + name) as packed:
                    require(digest(original) == digest(packed), f"Checksum differs for {name}")
        tmp.replace(dest)
    finally:
        tmp.unlink(missing_ok=True)
    print(f"Verified {len(MEMBERS)} files in {dest} ({dest.stat().st_size:,} bytes)")
    for path in (GAME, MOVIE, ENGLISH_MOVIE, dest):
        with path.open("rb") as f:
            print(digest(f), path.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, nargs="?", default=ROOT / "dist/Echo-Below.zip")
    args = parser.parse_args()
    check_release()
    package(args.archive.resolve())
