#!/usr/bin/env python3
"""Windowed leakage metrics using fixture segment bounds."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent
FIXTURE = ROOT / "fixture/manifest.json"


def _slice(x: np.ndarray, sr: int, t0_ms: int, t1_ms: int) -> np.ndarray:
    i0 = int(round(t0_ms * sr / 1000))
    i1 = int(round(t1_ms * sr / 1000))
    return x[i0:i1]


def rms(x: np.ndarray) -> float:
    if x.size == 0:
        return 0.0
    return float(np.sqrt(np.mean(x.astype(np.float64) ** 2)))


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("run_dir", type=Path)
    p.add_argument("--fixture", type=Path, default=FIXTURE)
    args = p.parse_args()
    segments = json.loads(args.fixture.read_text())["segments_ms"]
    run = args.run_dir
    dx, sr = sf.read(run / "stems/dx.wav", dtype="float32")
    mx, _ = sf.read(run / "stems/mx.wav", dtype="float32")
    fx, _ = sf.read(run / "stems/fx.wav", dtype="float32")
    if dx.ndim > 1:
        dx = dx.mean(axis=1)
    if mx.ndim > 1:
        mx = mx.mean(axis=1)
    if fx.ndim > 1:
        fx = fx.mean(axis=1)
    windows = []
    for seg in segments:
        dx_w = _slice(dx, sr, seg["t0"], seg["t1"])
        mx_w = _slice(mx, sr, seg["t0"], seg["t1"])
        fx_w = _slice(fx, sr, seg["t0"], seg["t1"])
        windows.append(
            {
                "id": seg["id"],
                "t0_ms": seg["t0"],
                "t1_ms": seg["t1"],
                "dx_rms": rms(dx_w),
                "mx_rms": rms(mx_w),
                "fx_rms": rms(fx_w),
                "speech_in_mx_ratio": rms(mx_w) / (rms(dx_w) + 1e-9) if seg.get("dx") else None,
                "music_in_dx_ratio": rms(dx_w) / (rms(mx_w) + 1e-9) if seg.get("mx") else None,
            }
        )
    out = {"windows": windows}
    path = run / "leakage.json"
    path.write_text(json.dumps(out, indent=2))
    print(f"wrote {path}")


if __name__ == "__main__":
    main()
