"""Plan hosted renders, assemble the episode and check the encoded delivery."""

import argparse
from fractions import Fraction
import json
from math import ceil, isclose
from pathlib import Path
import re
import shutil
import subprocess


TIMELINE = Path("src/episode/timeline-estimated.json")
METADATA = Path("../inputs/title_hashtags.txt")
OUT = Path("cloud-out")
MIX = OUT / "audio/mix.wav"
DELIVERY = OUT / "delivery"
QA = OUT / "qa"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
SHARD_COUNT = 8
FPS = 30
FRAMES = 1800
PREVIEW_SIZE = (540, 960)
FINAL_SIZE = (1080, 1920)


def need(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def timeline():
    data = read_json(TIMELINE)
    need((data["duration"], data["fps"], data["frameCount"]) == (60, FPS, FRAMES),
         "The episode timeline must contain 1,800 frames at 30 fps.")
    for name in ("scenes", "motion"):
        entries = data[name]
        need(bool(entries), f"Missing timeline {name}.")
        need(len({entry["id"] for entry in entries}) == len(entries), f"Duplicate {name} IDs.")
        for entry in entries:
            need(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]*", entry["id"]),
                 f"Invalid {name} ID: {entry['id']!r}")
            start, end = entry["startFrame"], entry["endFrame"]
            need(type(start) is int and type(end) is int and 0 <= start < end <= FRAMES,
                 f"Invalid exclusive range for {entry['id']}: {start}–{end}")
            if name == "scenes":
                review = entry["reviewFrame"]
                need(type(review) is int and start <= review < end,
                     f"Invalid review frame for {entry['id']}: {review}")
    reviews = [scene["reviewFrame"] for scene in data["scenes"]]
    need(len(set(reviews)) == len(reviews), "Review frames must be unique.")
    return data


def checkpoints(data):
    return sorted((item["reviewFrame"], item["id"]) for item in data["scenes"])


def shards():
    return [
        {"part": f"{i:02}", "start": i * FRAMES // SHARD_COUNT,
         "end": (i + 1) * FRAMES // SHARD_COUNT - 1}
        for i in range(SHARD_COUNT)
    ]


def selected_shards(quality, source_run, rerender):
    need(not source_run or re.fullmatch(r"[1-9][0-9]*", source_run),
         "source_run must be a GitHub Actions run ID.")
    need(not rerender or source_run, "rerender_parts requires source_run.")
    if quality == "preview":
        need(not source_run and not rerender, "Shard reuse is available only for final.")
        return []
    if not source_run:
        return shards()
    if not rerender:
        return []
    requested = [item.strip() for item in rerender.split(",")]
    known = {row["part"] for row in shards()}
    need(len(set(requested)) == len(requested) and set(requested) <= known,
         "rerender_parts must contain unique IDs from 00 through 07.")
    return [row for row in shards() if row["part"] in requested]


def run(*args, capture=False):
    return subprocess.run([str(arg) for arg in args], check=True,
                          capture_output=capture, text=True, encoding="utf-8")


def validate_streams(path, size, count, *, audio):
    result = run("ffprobe", "-v", "error", "-count_frames", "-show_streams",
                 "-show_format", "-of", "json", path, capture=True)
    if result.stderr:
        raise ValueError(f"{path.name} decode errors: {result.stderr.strip()}")
    probe = json.loads(result.stdout)
    streams = probe["streams"]
    expected = ["video", "audio"] if audio else ["video"]
    need([stream["codec_type"] for stream in streams] == expected,
         f"{path.name} expected streams {expected}.")
    video = streams[0]
    duration = count / FPS
    need((video["width"], video["height"]) == size and video["codec_name"] == "h264",
         f"{path.name} has wrong dimensions or video codec.")
    need(int(video["nb_read_frames"]) == int(video["nb_frames"]) == count,
         f"{path.name} expected {count} frames, decoded {video.get('nb_read_frames')}.")
    need(Fraction(video["avg_frame_rate"]) == Fraction(video["r_frame_rate"]) == FPS,
         f"{path.name} expected {FPS} fps.")
    need(isclose(float(video["duration"]), duration, abs_tol=0.002),
         f"{path.name} has wrong video duration.")
    need(isclose(float(probe["format"]["duration"]), duration, abs_tol=1 / FPS),
         f"{path.name} has wrong container duration.")
    if audio:
        sound = streams[1]
        need(sound["codec_name"] == "aac" and isclose(float(sound["duration"]), duration, abs_tol=0.05),
             f"{path.name} has wrong audio codec or duration.")
        need(isclose(float(video["start_time"]), float(sound["start_time"]), abs_tol=1 / FPS),
             f"{path.name} audio and video start times differ.")
    return probe


def check_encoded(path, size, count, *, final):
    result = {"file": path.name, "status": "FAIL"}
    target = QA / f"{path.stem}-technical-checks.json"
    try:
        probe = validate_streams(path, size, count, audio=True)
        write_json(QA / f"{path.stem}-ffprobe.json", probe)
        decoded = run("ffmpeg", "-hide_banner", "-nostats", "-xerror", "-i", path,
                      "-vf", "blackdetect=d=0.001:pix_th=0.10:pic_th=0.98",
                      "-af", "ebur128=peak=true:framelog=verbose", "-f", "null", "-",
                      capture=True).stderr
        (QA / f"{path.stem}-ffmpeg.log").write_text(decoded, encoding="utf-8")
        black = re.findall(r"black_start:[^\r\n]+", decoded)
        loudness = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", decoded)[-1])
        peaks = re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", decoded)
        true_peak = None if peaks[-1] == "-inf" else float(peaks[-1])
        result.update(
            timing="ESTIMATED", frames=count, fps=FPS, width=size[0], height=size[1],
            duration=count / FPS, loudness_lufs=loudness, true_peak_dbtp=true_peak,
            black_intervals=black,
        )
        need(not black, f"{path.name} contains black frames.")
        need(true_peak is None or true_peak <= -1, f"{path.name} exceeds -1 dBTP after AAC encoding.")
        if final:
            need(-15 <= loudness <= -13, f"{path.name} expected loudness between -15 and -13 LUFS.")
        result["status"] = "PASS"
    except (ValueError, IndexError, KeyError, subprocess.CalledProcessError) as error:
        result["failure"] = str(error)
        raise
    finally:
        write_json(target, result)


def metadata_args():
    lines = [line.strip() for line in METADATA.read_text(encoding="utf-8-sig").splitlines() if line.strip()]
    need(bool(lines), "Missing title metadata.")
    return ["-metadata", f"title={lines[0]}", "-metadata", f"comment={' '.join(lines[1:])}"]


def copy_sidecars():
    shutil.copyfile(METADATA, DELIVERY / METADATA.name)
    shutil.copyfile(TIMELINE, DELIVERY / TIMELINE.name)


def mux(picture_args, output, *, start=0, duration=None):
    audio_args = ["-ss", f"{start:.9f}"] if start else []
    duration_args = ["-t", f"{duration:.9f}"] if duration is not None else []
    run("ffmpeg", "-hide_banner", "-v", "error", "-y", *picture_args, *audio_args, "-i", MIX,
        "-map", "0:v:0", "-map", "1:a:0", *duration_args,
        "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
        *metadata_args(), "-movflags", "+faststart", output)


def write_contact_sheet(output, points, input_args):
    work = OUT / "sheet-work" / output.stem
    work.mkdir(parents=True, exist_ok=True)
    for index, (frame, scene) in enumerate(points):
        label = f"{frame / FPS:05.2f}s {scene}"
        filters = (f"scale=180:320:flags=lanczos,drawtext=fontfile={FONT}:text='{label}':"
                   "fontsize=10:fontcolor=white:box=1:boxcolor=black@0.85:boxborderw=3:x=4:y=h-th-6")
        run("ffmpeg", "-v", "error", "-y", *input_args(index, frame), "-filter_threads", "1",
            "-vf", filters, "-frames:v", "1", "-threads", "1", "-update", "1",
            work / f"{index:03}.png")
    cols = min(4, len(points))
    rows = ceil(len(points) / cols)
    run("ffmpeg", "-v", "error", "-y", "-framerate", "1", "-i", work / "%03d.png",
        "-filter_threads", "1", "-vf", f"tile={cols}x{rows}:padding=7:margin=8:color=0x182029",
        "-frames:v", "1", "-threads", "1", "-update", "1", output)


def preview(data):
    sample = OUT / "sample"
    images = sorted((sample / "stills").glob("element-*.png"), key=lambda path: int(path.stem.split("-")[-1]))
    points = checkpoints(data)
    need(len(images) == len(points),
         f"Expected {len(points)} rendered preview stills, received {len(images)}.")
    write_contact_sheet(DELIVERY / "contact-sheet.png", points,
                        lambda index, _frame: ["-i", images[index]])
    for clip in data["motion"]:
        start = clip["startFrame"]
        count = clip["endFrame"] - start
        name = f"{clip['id']}.mp4"
        path = DELIVERY / name
        mux(["-i", sample / "clips" / name], path, start=start / FPS, duration=count / FPS)
        check_encoded(path, PREVIEW_SIZE, count, final=False)
    copy_sidecars()


def final(data, source_run, rerender):
    fresh = {row["part"] for row in selected_shards("final", source_run, rerender)}
    audit = []
    inputs = []
    for row in shards():
        part = row["part"]
        use_fresh = part in fresh
        folder = OUT / ("fresh-parts" if use_fresh else "source-parts")
        path = folder / f"{part}.mp4"
        manifest = read_json(folder / f"{part}.json")
        need(all(manifest[key] == value for key, value in row.items()),
             f"Shard {part} does not match the render plan.")
        need(re.fullmatch(r"[a-f0-9]{40}", manifest["commit"]), f"Invalid commit for shard {part}.")
        validate_streams(path, FINAL_SIZE, row["end"] - row["start"] + 1, audio=False)
        audit.append({**manifest, "source_run": None if use_fresh else source_run})
        inputs.append(path.resolve())
    write_json(QA / "shards.json", audit)
    concat = OUT / "concat.txt"
    concat.write_text("".join(f"file '{path.as_posix()}'\n" for path in inputs), encoding="utf-8")
    output = DELIVERY / "The-Old-Man-Who-Sold-An-Extra-Day-of-Life.mp4"
    mux(["-f", "concat", "-safe", "0", "-i", concat], output)
    check_encoded(output, FINAL_SIZE, FRAMES, final=True)
    for name, points in (
        ("contact-sheet-scenes.png", checkpoints(data)),
        ("contact-sheet-sequence.png", [(frame, "") for frame in range(0, FRAMES, 2 * FPS)]),
    ):
        write_contact_sheet(QA / name, points,
                            lambda _index, frame: ["-ss", f"{frame / FPS:.9f}", "-i", output])
    copy_sidecars()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    plan = commands.add_parser("plan")
    plan.add_argument("quality", choices=["preview", "final"])
    commands.add_parser("frames")
    commands.add_parser("motion")
    commands.add_parser("preview")
    stamp = commands.add_parser("stamp")
    stamp.add_argument("part")
    stamp.add_argument("start", type=int)
    stamp.add_argument("end", type=int)
    stamp.add_argument("commit")
    stamp.add_argument("output", type=Path)
    release = commands.add_parser("final")
    for command in (plan, release):
        command.add_argument("source_run")
        command.add_argument("rerender")
    args = parser.parse_args()
    if args.command == "stamp":
        write_json(args.output, {"part": args.part, "start": args.start,
                                 "end": args.end, "commit": args.commit})
        return
    data = timeline()
    if args.command == "plan":
        matrix = selected_shards(args.quality, args.source_run, args.rerender)
        print("matrix=" + json.dumps(matrix))
        print("render_needed=" + ("true" if args.quality == "preview" or matrix else "false"))
    elif args.command == "frames":
        print(",".join(str(frame) for frame, _scene in checkpoints(data)))
    elif args.command == "motion":
        for clip in data["motion"]:
            print(clip["id"], clip["startFrame"], clip["endFrame"] - 1, sep="\t")
    else:
        DELIVERY.mkdir(parents=True, exist_ok=True)
        QA.mkdir(parents=True, exist_ok=True)
        if args.command == "preview":
            preview(data)
        else:
            final(data, args.source_run, args.rerender)


if __name__ == "__main__":
    main()
