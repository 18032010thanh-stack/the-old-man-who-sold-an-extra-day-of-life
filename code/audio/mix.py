from array import array
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import wave

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent.parent
TIMELINE = json.loads((HERE.parent / "src/episode/timeline-estimated.json").read_text(encoding="utf8"))
SAMPLE_RATE = 48000
DURATION = TIMELINE["duration"]
COUNT = DURATION * SAMPLE_RATE
SCORE_RATE = 24000


def ffmpeg(args, capture=False):
    return subprocess.run(
        ["ffmpeg", "-nostdin", "-hide_banner", "-y", *args],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE if capture else None,
        text=True,
        encoding="utf8",
    ).stderr


def run_ebur(path):
    result = ffmpeg(["-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture=True)
    summary = result.rsplit("Summary:", 1)[1]
    loudness = float(re.search(r"I:\s*(-?[\d.]+) LUFS", summary)[1])
    peak = float(re.search(r"Peak:\s*(-?[\d.]+) dBFS", summary)[1])
    return loudness, peak


def make_voice(out):
    source = (PROJECT / "inputs/script.txt").read_text(encoding="utf-8-sig").split("\n", 1)[1]
    paragraphs = re.split(r"\n[ \t]*\n+", source.strip())
    target_samples = 0
    word_index = 0
    with wave.open(str(out), "wb") as voice:
        voice.setparams((1, 2, SAMPLE_RATE, 0, "NONE", "not compressed"))
        for index, paragraph in enumerate(paragraphs):
            wav = HERE / "voice" / f"{index:02}.wav"
            word_index += len(paragraph.split())
            boundary = round(word_index * COUNT / TIMELINE["wordCount"])
            needed = boundary - target_samples
            with wave.open(str(wav), "rb") as source_audio:
                elapsed = source_audio.getnframes() / source_audio.getframerate()
            ratio = elapsed / (needed / SAMPLE_RATE)
            if not 0.5 <= ratio <= 2:
                raise ValueError(f"Unexpected timing adjustment for narration paragraph {index + 1}: {ratio:.3f}")
            fit = f"atempo={ratio:.9f},aresample={SAMPLE_RATE},apad,atrim=end_sample={needed}"
            result = subprocess.run(
                ["ffmpeg", "-nostdin", "-hide_banner", "-v", "error", "-i", str(wav), "-af", fit,
                 "-ac", "1", "-f", "s16le", "pipe:1"],
                stdout=subprocess.PIPE, check=True,
            )
            if len(result.stdout) != needed * 2:
                raise ValueError(f"Narration paragraph {index + 1} has incorrect frame count")
            voice.writeframesraw(result.stdout)
            target_samples = boundary
    if target_samples != COUNT:
        raise ValueError("Narration length does not match the episode")


def midi(note):
    return 440 * 2 ** ((note - 69) / 12)


def place_tone(bus, start, duration, note, level, pan, decay, bright=0.0, bend=0.0):
    at = round(start * SCORE_RATE)
    steps = min(round(duration * SCORE_RATE), len(bus) // 2 - at)
    freq = midi(note)
    left = math.sqrt((1 - pan) / 2) * level
    right = math.sqrt((1 + pan) / 2) * level
    tau = math.tau
    for i in range(steps):
        t = i / SCORE_RATE
        envelope = min(1.0, t / .012, (duration - t) / .07) * math.exp(-t * decay)
        phase = tau * freq * (t + bend * t * t)
        sample = envelope * (math.sin(phase) + bright * math.sin(2.01 * phase) + bright * .36 * math.sin(3.02 * phase))
        position = 2 * (at + i)
        bus[position] += sample * left
        bus[position + 1] += sample * right


def write_stereo(path, samples):
    pcm = array("h", (max(-32768, min(32767, round(value * 32767))) for value in samples))
    if sys.byteorder != "little":
        pcm.byteswap()
    with wave.open(str(path), "wb") as audio:
        audio.setparams((2, 2, SCORE_RATE, 0, "NONE", "not compressed"))
        audio.writeframes(pcm.tobytes())


def make_score(path):
    bus = array("f", [0.0]) * (2 * DURATION * SCORE_RATE)
    harmony = [
        (45, 52, 57, 60), (41, 48, 53, 57), (48, 55, 60, 64), (43, 50, 55, 59),
        (45, 52, 57, 60), (40, 47, 52, 55), (41, 48, 53, 57), (43, 50, 55, 59),
        (38, 45, 50, 53), (45, 52, 57, 60), (41, 48, 53, 57), (40, 47, 52, 56),
        (48, 55, 60, 64), (43, 50, 55, 59), (45, 52, 57, 60), (48, 55, 60, 64),
        (41, 48, 53, 57), (48, 55, 60, 64), (43, 50, 55, 59), (48, 55, 60, 67),
    ]
    for bar, chord in enumerate(harmony):
        start = bar * 3
        dim = .65 if 7 <= bar <= 11 else 1
        place_tone(bus, start, 2.85, chord[0], .055 * dim, -.18, .9, .14)
        for pulse, voice in enumerate((1, 2, 3, 2)):
            note = chord[voice] + (12 if voice == 3 and bar > 11 else 0)
            pan = (-.29, .21, .39, -.12)[pulse]
            place_tone(bus, start + .15 + pulse * .64, 1.36, note, .028 * dim, pan, 3.8, .23)
    for i in range(2 * SCORE_RATE):
        gain = min(1, i / (.6 * SCORE_RATE))
        bus[i] *= gain
        bus[-1 - i] *= gain
    write_stereo(path, bus)


def cue(phrase):
    needle = phrase.split(" ")
    words = [word["w"] for word in TIMELINE["words"]]
    starts = [i for i in range(len(words)) if words[i:i + len(needle)] == needle]
    if len(starts) != 1:
        raise ValueError(f"Missing or ambiguous sound cue: {phrase}")
    return TIMELINE["words"][starts[0]]["s"]


def make_effects(path):
    bus = array("f", [0.0]) * (2 * DURATION * SCORE_RATE)
    for phrase in ("one coin.", "one coin,", "returns the box"):
        at = cue(phrase) + .33
        place_tone(bus, at, .34, 86, .09, -.1, 15, .62)
        place_tone(bus, at + .04, .28, 92, .04, .25, 19, .37)
    at = cue("turns its hands")
    for tick in range(6):
        place_tone(bus, at + tick * .18, .10, 86, .038, .2, 35, .65)
    at = cue("snatches the")
    place_tone(bus, at + .28, .28, 37, .105, .15, 13, .43, -1.2)
    for step in range(5):
        place_tone(bus, at + .65 + step * .20, .16, 42 + step % 2, .036, .25, 19, .27, -1.6)
    for phrase in ("transfer a day", "willingly gives"):
        at = cue(phrase) + .16
        for i, note in enumerate((69, 72, 76, 81)):
            place_tone(bus, at + .13 * i, 1.0, note, .029, -.30 + .20 * i, 4.2, .08)
    write_stereo(path, bus)


def main(target):
    stems = target / "stems"
    stems.mkdir(parents=True, exist_ok=True)
    voice, score, effects = (stems / name for name in ("narration.wav", "score.wav", "sfx.wav"))
    make_voice(voice)
    make_score(score)
    make_effects(effects)
    voice_lufs, _ = run_ebur(voice)
    premix = target / "premix.wav"
    gain_voice = -16 - voice_lufs
    mix_chain = (
        f"[0:a]highpass=f=75,volume={gain_voice:.3f}dB,pan=stereo|c0=c0|c1=c0[v];"
        "[1:a]aresample=48000,volume=-2dB[m];"
        "[2:a]aresample=48000,volume=-2dB[s];"
        f"[v][m][s]amix=inputs=3:duration=first:normalize=0,atrim=end_sample={COUNT}"
    )
    ffmpeg(["-loglevel", "error", "-i", str(voice), "-i", str(score), "-i", str(effects),
            "-filter_complex", mix_chain, "-c:a", "pcm_f32le", str(premix)])
    measured, _ = run_ebur(premix)
    final = target / "mix.wav"
    ffmpeg(["-loglevel", "error", "-i", str(premix), "-af",
            f"volume={-14.0 - measured:.3f}dB,aresample=192000,"
            "alimiter=limit=0.76:level=false:latency=true,"
            f"aresample=48000,apad,atrim=end_sample={COUNT}",
            "-c:a", "pcm_s24le", str(final)])
    premix.unlink()
    lufs, peak = run_ebur(final)
    (target / "mix-measurements.json").write_text(
        json.dumps({"integrated_lufs": lufs, "true_peak_dbtp": peak, "samples": COUNT}, indent=2) + "\n",
        encoding="utf8",
    )


if __name__ == "__main__":
    main(Path(sys.argv[1]))
