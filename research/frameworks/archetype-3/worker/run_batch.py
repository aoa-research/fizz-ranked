#!/usr/bin/env python3
"""Run separation for all inputs listed in cuda-canonical profile."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--profile", type=Path, default=ROOT / "profiles/cuda-canonical.yaml")
    p.add_argument("--checkpoint", choices=["multi", "eng"], default="multi")
    p.add_argument("--inputs", type=Path, help="pack manifest from upload_pack")
    p.add_argument("--stub", action="store_true")
    args = p.parse_args()
    canon = yaml.safe_load(args.profile.read_text())
    row = next(r for r in canon["checkpoint_tournament"] if r["key"] == args.checkpoint)
    prof = ROOT / "profiles" / Path(row["profile"]).name
    if args.inputs:
        pack = json.loads(args.inputs.read_text())
        items = pack["inputs"]
    else:
        fix = json.loads((ROOT / "fixture/manifest.json").read_text())
        mix_dir = ROOT / "fixture/generated/mixes"
        items = [
            {"path": str(mix_dir / f"{v['id']}_mix.wav"), "variant": v["id"], "source": "synthetic"}
            for v in fix["variants"]
        ]
    for item in items:
        path = Path(item["path"])
        if not path.is_file():
            print(f"skip missing {path}", file=sys.stderr)
            continue
        run_id = f"{args.checkpoint}-{item.get('variant', 'asu')}-{path.stem}"
        cmd = [
            sys.executable,
            str(ROOT / "worker/run_separation.py"),
            "--profile",
            str(prof),
            "--input",
            str(path),
            "--run-id",
            run_id,
            "--variant",
            item.get("variant", ""),
            "--source",
            item.get("source", "synthetic"),
        ]
        if args.stub:
            cmd.append("--stub")
        subprocess.run(cmd, check=True)


if __name__ == "__main__":
    main()
