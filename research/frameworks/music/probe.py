"""Smoke probe for the music research stack (torchcrepe + basic-pitch)."""

from __future__ import annotations

import contextlib
import io
import math
from typing import Any

import numpy as np
import soundfile as sf
import torch
import torchcrepe
from basic_pitch.inference import predict as basic_pitch_predict

PITCH_DETECTOR = "torchcrepe"
NOTES_DETECTOR = "basic-pitch"
CREPE_MODEL = "tiny"
CREPE_SAMPLE_RATE = torchcrepe.SAMPLE_RATE


def _load_mono(path: str) -> tuple[np.ndarray, int]:
    audio, sr = sf.read(path, dtype="float32", always_2d=False)
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    return np.ascontiguousarray(audio), int(sr)


def _pitch_track_hz(audio: np.ndarray, sample_rate: int) -> list[dict[str, float | int]]:
    hop_in = sample_rate // 100  # torchcrepe default: 10 ms at input rate
    hop_16k = int(hop_in * CREPE_SAMPLE_RATE / sample_rate)

    audio_t = torch.from_numpy(audio).float().unsqueeze(0)
    pitch = torchcrepe.predict(
        audio_t,
        sample_rate,
        model=CREPE_MODEL,
        device="cpu",
        batch_size=512,
    )
    pitch_hz = pitch.squeeze(0).cpu().numpy()

    out: list[dict[str, float | int]] = []
    for i, hz in enumerate(pitch_hz):
        t_ms = int(round(i * hop_16k / CREPE_SAMPLE_RATE * 1000))
        if isinstance(hz, float) and (math.isnan(hz) or math.isinf(hz)):
            continue
        out.append({"t_ms": t_ms, "hz": float(hz)})
    return out


def _note_events_ms(wav_path: str) -> list[dict[str, int]]:
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        _model_output, _midi, note_events = basic_pitch_predict(wav_path)

    notes: list[dict[str, int]] = []
    for start_s, end_s, midi, _amp, _bends in note_events:
        notes.append(
            {
                "t0_ms": int(round(float(start_s) * 1000)),
                "t1_ms": int(round(float(end_s) * 1000)),
                "midi": int(midi),
            }
        )
    return notes


def probe(wav_path: str) -> dict[str, Any]:
    audio, sr = _load_mono(wav_path)
    return {
        "stack": "music",
        "pitch_hz": _pitch_track_hz(audio, sr),
        "notes": _note_events_ms(wav_path),
        "models": {
            "pitch": f"{PITCH_DETECTOR}/{CREPE_MODEL}",
            "notes": f"{NOTES_DETECTOR}/coreml",
        },
    }


if __name__ == "__main__":
    import json
    import sys

    path = sys.argv[1] if len(sys.argv) > 1 else "probe_sine.wav"
    result = probe(path)
    print(json.dumps(result, indent=2))
