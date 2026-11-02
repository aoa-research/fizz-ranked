#!/usr/bin/env python3
"""Operational sanity checks for a separation run."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent


def analyze_run(run_dir: Path) -> dict:
    manifest = json.loads((run_dir / "run-manifest.json").read_text())
    mix_path = Path(manifest["input"]["path"])
    mix, sr = sf.read(mix_path, dtype="float32")
    if mix.ndim > 1:
        mix = mix.mean(axis=1)
    stems = []
    recon = np.zeros_like(mix)
    for key in ("dx", "mx", "fx"):
        p = run_dir / "stems" / f"{key}.wav"
        s, s_sr = sf.read(p, dtype="float32")
        if s.ndim > 1:
            s = s.mean(axis=1)
        if s_sr != sr or len(s) != len(mix):
            raise ValueError(f"stem {key} length/rate mismatch")
        stems.append({"key": key, "peak": float(np.max(np.abs(s))), "rms": float(np.sqrt(np.mean(s**2)))})
        recon += s
    err = mix - recon
    return {
        "mix_peak": float(np.max(np.abs(mix))),
        "recon_peak": float(np.max(np.abs(recon))),
        "recon_rms_error": float(np.sqrt(np.mean(err**2))),
        "recon_relative_rms": float(np.sqrt(np.mean(err**2)) / (np.sqrt(np.mean(mix**2)) + 1e-9)),
        "nan_any": bool(np.isnan(recon).any()),
        "stems": stems,
    }


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("run_dir", type=Path)
    args = p.parse_args()
    out = analyze_run(args.run_dir)
    path = args.run_dir / "sanity.json"
    path.write_text(json.dumps(out, indent=2))
    print(f"wrote {path}")


if __name__ == "__main__":
    main()
