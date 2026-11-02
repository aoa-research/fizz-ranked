#!/usr/bin/env python3
"""Build pack/manifest.json and optional tar of input wavs."""

from __future__ import annotations

import argparse
import json
import subprocess
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--tar", action="store_true")
    args = p.parse_args()
    pack = ROOT / "pack"
    pack.mkdir(parents=True, exist_ok=True)
    fix = json.loads((ROOT / "fixture/manifest.json").read_text())
    inputs: list[dict] = []
    mix_dir = ROOT / "fixture/generated/mixes"
    for v in fix["variants"]:
        path = mix_dir / f"{v['id']}_mix.wav"
        if path.is_file():
            inputs.append({"path": str(path), "variant": v["id"], "source": "synthetic"})
    asu = ROOT / "runs/smoke-asu/input.wav"
    if asu.is_file():
        inputs.append({"path": str(asu), "variant": "asu_excerpt", "source": "asu_excerpt"})
    manifest_path = pack / "manifest.json"
    manifest_path.write_text(json.dumps({"inputs": inputs}, indent=2))
    print(f"wrote {manifest_path} ({len(inputs)} inputs)")
    if args.tar and inputs:
        tar_path = pack / "archetype3-inputs.tgz"
        with tarfile.open(tar_path, "w:gz") as tar:
            for item in inputs:
                path = Path(item["path"])
                tar.add(path, arcname=path.name)
        print(f"wrote {tar_path}")


if __name__ == "__main__":
    main()
