"""Tape-1 local picture-cut probes with the installed PySceneDetect.

Reads the source movie in place. Does not copy media, install packages,
or touch LEDGER.md.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

VIDEO = Path("/Users/gallagher/Downloads/v15044gf0000dbhbbt7og65nf0rvfm8g.mov")
MEDIA_HASH = "sha256:54961554c0b61957b7b2e38b678e1c04f658ae8dd5c01ceb9e7f403f12bba5b2"
OUT_DIR = Path(__file__).resolve().parent

PROBES = (
    {
        "file": "R07-pyscenedetect.json",
        "candidate_id": "pyscenedetect-content",
        "row_id": "R07",
        "detector": "pyscenedetect",
        "class_name": "ContentDetector",
    },
    {
        "file": "R07b-pyscenedetect-adaptive.json",
        "candidate_id": "pyscenedetect-adaptive",
        "row_id": "R07b",
        "detector": "pyscenedetect-adaptive",
        "class_name": "AdaptiveDetector",
    },
    {
        "file": "R07c-pyscenedetect-threshold.json",
        "candidate_id": "pyscenedetect-threshold",
        "row_id": "R07c",
        "detector": "pyscenedetect-threshold",
        "class_name": "ThresholdDetector",
    },
)


def envelope(spec: dict, *, refused: bool, reason: str, events: list[dict]) -> dict:
    return {
        "candidate_id": spec["candidate_id"],
        "row_id": spec["row_id"],
        "media_hash": MEDIA_HASH,
        "pipeline_profile": "tape-1-local",
        "seed": 0,
        "input": "picture",
        "refused": refused,
        "reason": reason,
        "events": events,
    }


def detector_class(class_name: str):
    import scenedetect

    cls = getattr(scenedetect, class_name, None)
    if cls is None:
        from scenedetect import detectors

        cls = getattr(detectors, class_name, None)
    return cls


def picture_cuts(cls, detector_name: str) -> list[dict]:
    """Scene starts after the first scene. Picture only; detector defaults."""
    from scenedetect import SceneManager, open_video

    video = open_video(str(VIDEO))
    scene_manager = SceneManager()
    scene_manager.add_detector(cls())
    scene_manager.detect_scenes(video, show_progress=False)
    events: list[dict] = []
    for index, (start, _end) in enumerate(scene_manager.get_scene_list()):
        if index == 0:
            continue
        events.append(
            {
                "t_ms": int(round(start.seconds * 1000)),
                "t1_ms": None,
                "kind": "edit_cut",
                "conf": 1.0,
                "detector": detector_name,
                "stem": "mixture",
            }
        )
    return events


def write_probe(spec: dict) -> dict:
    path = OUT_DIR / spec["file"]
    cls = detector_class(spec["class_name"])
    if cls is None:
        payload = envelope(spec, refused=True, reason="detector_missing", events=[])
    else:
        try:
            events = picture_cuts(cls, spec["detector"])
            payload = envelope(spec, refused=False, reason="", events=events)
        except Exception as exc:
            print(
                f"{spec['row_id']} probe_error {type(exc).__name__}: {exc}",
                file=sys.stderr,
            )
            payload = envelope(spec, refused=True, reason="probe_error", events=[])
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    times = [event["t_ms"] for event in payload["events"]]
    summary = {
        "file": spec["file"],
        "row_id": spec["row_id"],
        "count": len(times),
        "t_ms": times,
        "refused": payload["refused"],
        "reason": payload["reason"],
    }
    print(json.dumps(summary), flush=True)
    return summary


def main() -> None:
    if not VIDEO.is_file():
        raise SystemExit(f"missing video: {VIDEO}")
    for spec in PROBES:
        write_probe(spec)


if __name__ == "__main__":
    main()
