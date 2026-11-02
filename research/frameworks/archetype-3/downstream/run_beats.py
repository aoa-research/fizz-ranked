#!/usr/bin/env python3
"""Beat This placeholder: writes probe JSON from gold or stub beats."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--input-wav", type=Path, required=True)
    p.add_argument("--level", choices=["mix", "bandit_mx", "clean_music"], required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--gold-beats", type=Path, help="fixture/gold/beats.json for clean ceiling")
    args = p.parse_args()
    beats_ms: list[int] = []
    if args.level == "clean_music" and args.gold_beats:
        beats_ms = json.loads(args.gold_beats.read_text())["beats_ms"]
    probe = {
        "candidate_id": "beat_this.final0",
        "pipeline_profile": "archetype-3-bracket",
        "seed": 0,
        "refused": args.level != "clean_music" and not beats_ms,
        "reason": "not_wired" if args.level != "clean_music" else "",
        "events": [
            {"t_ms": t, "t1_ms": None, "kind": "music_beat", "conf": 0.9, "detector": "beat_this.final0", "stem": "music"}
            for t in beats_ms
        ],
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(probe, indent=2))
    print(f"wrote {args.out} events={len(probe['events'])}")


if __name__ == "__main__":
    main()
