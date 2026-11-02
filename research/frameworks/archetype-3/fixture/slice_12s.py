#!/usr/bin/env python3
"""Write the first 12 s of clean_mix.wav as the P0 S0 excerpt slice."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "fixture/generated/mixes/clean_mix.wav"
OUT_WAV = ROOT / "fixture/generated/slices/s0-12s.wav"
OUT_META = ROOT / "fixture/generated/slices/s0-12s.sha256.json"
DURATION_MS = 12000
EXPECTED_SR = 48000


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    if not SOURCE.is_file():
        raise SystemExit(
            f"missing source wav: {SOURCE}\n"
            "Generate the cassette first: .venv/bin/python fixture/generate.py --out fixture/generated"
        )
    data, sr = sf.read(SOURCE, dtype="float32")
    if sr != EXPECTED_SR:
        raise SystemExit(f"expected {EXPECTED_SR} Hz, got {sr} in {SOURCE}")
    n = int(round(DURATION_MS * sr / 1000.0))
    if data.shape[0] < n:
        raise SystemExit(
            f"{SOURCE} is shorter than {DURATION_MS} ms ({data.shape[0] / sr:.3f} s)"
        )
    excerpt = data[:n]
    OUT_WAV.parent.mkdir(parents=True, exist_ok=True)
    sf.write(OUT_WAV, excerpt, sr)
    meta = {"sha256": sha256_file(OUT_WAV), "duration_ms": DURATION_MS}
    OUT_META.write_text(json.dumps(meta, indent=2) + "\n")
    print(f"wrote {OUT_WAV}")
    print(f"wrote {OUT_META}")


if __name__ == "__main__":
    main()
