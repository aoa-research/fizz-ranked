#!/usr/bin/env python3
"""Decode a window from the exhibit movie to wav (read in place)."""

from __future__ import annotations

import argparse
import hashlib
import subprocess
from pathlib import Path


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--mov", type=Path, required=True)
    p.add_argument("--t0-ms", type=int, default=0)
    p.add_argument("--duration-ms", type=int, default=12000)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--sample-rate", type=int, default=48000)
    args = p.parse_args()
    if not args.mov.is_file():
        raise SystemExit(f"missing mov: {args.mov}")
    args.out.parent.mkdir(parents=True, exist_ok=True)
    t0 = args.t0_ms / 1000.0
    dur = args.duration_ms / 1000.0
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-ss",
        f"{t0:.3f}",
        "-t",
        f"{dur:.3f}",
        "-i",
        str(args.mov),
        "-vn",
        "-ac",
        "1",
        "-ar",
        str(args.sample_rate),
        "-y",
        str(args.out),
    ]
    subprocess.run(cmd, check=True)
    print(f"sha256:{sha256_file(args.out)} wrote {args.out}")


if __name__ == "__main__":
    main()
