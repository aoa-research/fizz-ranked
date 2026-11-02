"""EN-CUT / EN-GOLD probes: PySceneDetect cuts and mir_eval onset F-measure."""

from __future__ import annotations

import numpy as np
import mir_eval
from scenedetect import ContentDetector, SceneManager, open_video


def cuts(video_path: str) -> list[dict]:
    """Return scene-cut candidates as milliseconds from PySceneDetect ContentDetector."""
    video = open_video(video_path)
    scene_manager = SceneManager()
    scene_manager.add_detector(ContentDetector())
    scene_manager.detect_scenes(video)
    scene_list = scene_manager.get_scene_list()
    out: list[dict] = []
    for index, (start, _end) in enumerate(scene_list):
        if index == 0:
            continue
        t_ms = int(round(start.seconds * 1000))
        out.append({"t_ms": t_ms, "detector": "pyscenedetect"})
    return out


def onset_f(
    reference_ms: list[float] | np.ndarray,
    estimate_ms: list[float] | np.ndarray,
    *,
    window_ms: float = 50.0,
) -> dict:
    """Onset F-measure for one event class (times in milliseconds)."""
    ref_s = np.asarray(reference_ms, dtype=float) / 1000.0
    est_s = np.asarray(estimate_ms, dtype=float) / 1000.0
    f, precision, recall = mir_eval.onset.f_measure(
        ref_s, est_s, window=window_ms / 1000.0
    )
    return {"precision": float(precision), "recall": float(recall), "f": float(f)}


if __name__ == "__main__":
    import json
    import sys
    from pathlib import Path

    root = Path(__file__).resolve().parent
    fixture = root / "fixture_solid_2s.mp4"
    if fixture.is_file():
        print(json.dumps({"cuts": cuts(str(fixture))}, indent=2))
    demo = onset_f([0, 500], [5, 510])
    print(json.dumps({"synthetic_onset_f": demo}, indent=2))
    sys.exit(0)
