"""Synthesize the original narration with a local Piper voice."""

import argparse
from pathlib import Path
import re
import wave

from piper_tts import PiperVoice, SynthesisConfig


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()

    script = Path(__file__).resolve().parents[2] / "inputs/script.txt"
    _, body = script.read_text(encoding="utf-8-sig").split("\n", 1)
    paragraphs = re.split(r"\n[ \t]*\n+", body.strip())
    voice = PiperVoice.load(args.model)
    config = SynthesisConfig(length_scale=0.87, sentence_silence=0.10, normalize_audio=False)
    args.output.mkdir(parents=True, exist_ok=True)
    for index, paragraph in enumerate(paragraphs):
        with wave.open(str(args.output / f"{index:02}.wav"), "wb") as audio:
            voice.synthesize_wav(paragraph, audio, syn_config=config)
        print(f"Paragraph {index + 1}/{len(paragraphs)}", flush=True)


if __name__ == "__main__":
    main()
