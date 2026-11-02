# cuts-metrics (EN-CUT / EN-GOLD)

> **Archive notice — 1 November 2026:** `beta-archive`. Frozen media-analysis research; not part of Alpha.

Isolated research stack under this directory only. Python **3.12** venv at `.venv`.

## Pinned versions (`requirements.txt`)

| Package | Version |
|---------|---------|
| scenedetect (PySceneDetect) | 0.7.2 |
| mir_eval | 0.8.2 |
| opencv-python | 5.0.0.93 |
| numpy | 2.5.4 |
| scipy | 1.18.1 |
| click | 8.5.0 |
| decorator | 5.3.1 |
| platformdirs | 4.14.0 |
| tqdm | 4.70.1 |

No torch, SAM, Demucs, or Whisper in this venv.

## Licenses

- **PySceneDetect** — BSD-3-Clause ([scenedetect](https://github.com/Breakthrough/PySceneDetect))
- **mir_eval** — MIT ([mir-evaluation/mir_eval](https://github.com/mir-evaluation/mir_eval))

## Scene cuts → milliseconds

After detection, `SceneManager.get_scene_list()` returns `(start, end)` `FrameTimecode` pairs. Each cut after the first scene starts at the **start** timecode of that scene:

```python
scene_manager.detect_scenes(video)
for i, (start, end) in enumerate(scene_manager.get_scene_list()):
    if i == 0:
        continue
    t_ms = int(round(start.seconds * 1000))
```

Wrapper: `probe.cuts(video_path)`.

## Per-class onset F-measure

One class at a time (speech, sung, music, edits), convert ms → seconds and call:

```python
f, precision, recall = mir_eval.onset.f_measure(
    reference_onsets_sec, estimated_onsets_sec, window=0.05
)
```

Wrapper: `probe.onset_f(reference_ms, estimate_ms)` (default 50 ms window).

Do **not** use a single blended score across classes; run `onset_f` separately per class. A lone F-measure is not a bake-off decision.

## Bake-off rules

- A **scene cut** is a candidate **`edit_cut`** only (visual hard cut from PySceneDetect).
- **Silence** or **sentence** boundaries are **not** scene cuts.
- **mir_eval** is scored **per class** (speech, sung, music, edits), never as one pooled number.
- A single F-measure is **not** sufficient to decide a winner.

## Smoke checks

```bash
source .venv/bin/activate
python -c "from scenedetect import open_video, SceneManager, ContentDetector; import mir_eval"
python probe.py
```

Synthetic onset check (reference 0 & 500 ms, estimate 5 & 510 ms, 50 ms window): precision **1.0**, recall **1.0**, F **1.0**.

Fixture (optional): `fixture_solid_2s.mp4` — 2 s solid-color clip generated with `/opt/homebrew/bin/ffmpeg` in this directory.
