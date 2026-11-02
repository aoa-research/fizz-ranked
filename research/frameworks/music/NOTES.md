# Music research stack (EN-TYPE)

> **Archive notice — 1 November 2026:** `beta-archive`. Frozen music-analysis research; Alpha consumes supplied MIDI.

Isolated venv at `.venv` (Python **3.12.13** via `uv`). Apple Silicon uses the default **macOS** PyTorch wheel (`torch==2.15.0`); no CUDA.

## Versions

| Package | Version | License |
|---------|---------|---------|
| torchcrepe | 0.0.24 | MIT |
| basic-pitch | 0.4.0 | Apache-2.0 |
| torch | 2.15.0 | BSD-style |
| coremltools | 9.0 | BSD |

Full pin list: `requirements.txt`.

### Install notes

- `basic-pitch` on Python 3.12 + macOS would pull **tensorflow-macos** (~multi‑GB). Installed with `uv pip install --no-deps basic-pitch==0.4.0` and CoreML/runtime deps only (~**1.0 GB** total for `.venv`, no TensorFlow).
- `setuptools==69.5.1` is pinned because `resampy==0.4.2` (basic-pitch constraint) needs `pkg_resources`.

## Model weights (bundled in site-packages)

| Model | Path | Size |
|-------|------|------|
| CREPE tiny | `.venv/.../torchcrepe/assets/tiny.pth` | **1.9 MB** |
| CREPE full (not used) | `.venv/.../torchcrepe/assets/full.pth` | 85 MB |
| Basic Pitch (CoreML) | `.venv/.../basic_pitch/saved_models/icassp_2022/nmp.mlpackage` | **~272 KB** tree (`weight.bin` 143 KB) |

Weights ship inside the wheels; warmup runs load them from those paths (no separate download cache).

Warmup audio: `probe_sine.wav` (1 s, 440 Hz sine, gitignored).

## Detector IDs

- Pitch hold: **`torchcrepe`**
- Note attacks: **`basic-pitch`**

## API calls (bake-off)

### Pitch track (Hz)

```python
import torch
import torchcrepe

audio = torch.tensor(waveform, dtype=torch.float32).unsqueeze(0)  # (1, time)
pitch_hz = torchcrepe.predict(audio, sample_rate, model="tiny", device="cpu")
# pitch_hz: torch.Tensor shape (1, frames); NaN = unvoiced
```

Frame times: default hop is **10 ms** after internal resample to 16 kHz (`hop_length = sample_rate // 100`, scaled in `torchcrepe.core.preprocess`).

### Note onsets / segments (milliseconds)

```python
from basic_pitch.inference import predict

_model_output, _midi, note_events = predict(wav_path)
# note_events: list of (start_time_s, end_time_s, pitch_midi, amplitude, pitch_bends)
# Onset ms: int(round(start_time_s * 1000)); end ms: int(round(end_time_s * 1000))
```

Runtime on macOS without TensorFlow: **CoreML** (`ICASSP_2022_MODEL_PATH` → `nmp.mlpackage`).

## Bake-off rules

1. **Pitch hold (`torchcrepe`)** — Use to tell a **sung vowel** from **speech** only **after** a vocal stem exists. Operates on sustained pitch / voicing in the stem, not on raw mixed audio semantics alone.
2. **Note attacks (`basic-pitch`)** — Use on an **instrumental** stem (note onsets, plucks, keys). **Not** for syllable or word boundaries in vocals.

## Probe

```bash
.venv/bin/python probe.py probe_sine.wav
```

Returns JSON with keys: `stack`, `pitch_hz`, `notes`, `models`.
