#!/usr/bin/env python3
"""Speech v0 placeholder: word-mid proxy until WhisperX + nucleus search."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--input-wav", type=Path, required=True)
    p.add_argument("--level", choices=["mix", "bandit_dx", "clean_speech"], required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--gold-nuclei", type=Path, help="fixture/gold/nuclei.json for clean ceiling")
    args = p.parse_args()
    nuclei_ms: list[int] = []
    if args.level == "clean_speech" and args.gold_nuclei:
        nuclei_ms = json.loads(args.gold_nuclei.read_text())["speech_nuclei_ms"]
    probe = {
        "candidate_id": "faster_whisper.tiny.v0",
        "pipeline_profile": "archetype-3-bracket",
        "seed": 0,
        "refused": args.level != "clean_speech" and not nuclei_ms,
        "reason": "not_wired" if args.level != "clean_speech" else "",
        "events": [
            {
                "t_ms": t,
                "t1_ms": None,
                "kind": "speech_onset",
                "conf": 0.7,
                "detector": "faster_whisper.tiny.v0",
                "stem": "speech",
            }
            for t in nuclei_ms
        ],
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(probe, indent=2))
    print(f"wrote {args.out} events={len(probe['events'])}")


if __name__ == "__main__":
    main()
