# Speech research stack (EN-TYPE)

> **Archive notice — 1 November 2026:** `beta-archive`. Frozen speech research; Alpha consumes supplied MIDI.

Isolated venv at `.venv` (Python **3.12.13** via `uv`). CPU inference only on this 8 GB M2 Mac.

## Versions

| Package | Version | License |
|---------|---------|---------|
| silero-vad | 6.2.3 | MIT |
| faster-whisper | 1.2.1 | MIT |
| ctranslate2 | 4.8.4 | MIT |
| onnxruntime | 1.31.1 | MIT |
| torch | 2.15.0 | BSD-style (Silero dep; ONNX path used for VAD) |
| av | 13.1.0 | BSD |

Full pin list: `requirements.txt`.

### Install notes

- **`av==13.1.0`** is pinned manually: `faster-whisper==1.2.1` calls `av.open(..., metadata_errors=...)`, which **PyAV 19** removed. Fresh `uv pip install faster-whisper` may resolve `av==19`; downgrade before probing.
- Silero VAD uses **`load_silero_vad(onnx=True)`** so inference runs through **ONNX Runtime**. `torch` is still installed as a package dependency and for tensor I/O; weights are **not** loaded from the bundled `.jit` when `onnx=True`.
- Do **not** use the harmonic-lane HPSS probe as speech; this stack is for clean speech stems only.

## Model weights

| Model | Location | Size |
|-------|----------|------|
| Silero VAD (ONNX, opset 16) | `.venv/.../silero_vad/data/silero_vad.onnx` | **2.2 MB** (ships in wheel) |
| faster-whisper **tiny** | `~/.cache/huggingface/hub/models--Systran--faster-whisper-tiny/` | **~75 MB** (`model.bin` **72 MB** + tokenizer/config) |

Only **tiny** was downloaded. No base/small/medium/large.

Warmup audio: `silence_1s.wav` (1 s, 16 kHz mono silence, gitignored).

## Detector IDs (`.fizz` events)

| Role | `detector` string |
|------|-------------------|
| Speech / non-speech regions | **`silero`** |
| Word / segment draft | **`faster-whisper`** |

Bake-off candidate id (harness): **`silero-vad-faster-whisper-tiny`**.

PRD-1 also names **`whisperx`** for word times; this stack uses **faster-whisper tiny** instead and records **`faster-whisper`** on word drafts.

## API calls (bake-off)

### Speech regions

```python
import torch
from faster_whisper.audio import decode_audio
from silero_vad import get_speech_timestamps, load_silero_vad

SR = 16000
wav = torch.from_numpy(decode_audio(wav_path, sampling_rate=SR))
model = load_silero_vad(onnx=True)
chunks = get_speech_timestamps(wav, model, sampling_rate=SR)
# chunks[i]["start"], chunks[i]["end"] are sample indices at SR
# t0_ms = int(round(chunks[i]["start"] / SR * 1000))
```

### Word / segment draft

```python
from faster_whisper import WhisperModel

model = WhisperModel("tiny", device="cpu", compute_type="int8")
segments, _info = model.transcribe(wav_path, word_timestamps=True)
for seg in segments:
    for w in seg.words or []:
        # w.start, w.end in seconds; w.word text
        ...
```

## Bake-off rules

1. **Word times are too coarse for a 12 ms snap.** Whisper-family word boundaries are draft timing only; do not treat them as syllable or plosive anchors on the grid.
2. This stack **drafts words and speech regions** only. It is not a meter or snap voter.
3. **Montreal Forced Aligner (MFA)** is the intended **syllable placer** once a transcript exists. MFA is **not installed** on this machine (no conda).
4. Do not label HPSS harmonic onsets as speech.

## Probe

```bash
.venv/bin/python probe.py silence_1s.wav
```

Returns JSON keys: `stack`, `speech_regions`, `words`, `model`.
