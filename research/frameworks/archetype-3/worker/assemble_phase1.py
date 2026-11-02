#!/usr/bin/env python3
"""Assemble the Phase 1 delivery pack from a run directory."""

from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "schemas/run-manifest.schema.json"
STEM_NAMES = ("dx.wav", "mx.wav", "fx.wav")
COPY_IF_PRESENT = (
    "run-manifest.json",
    "profile.lock.yaml",
    "sanity.json",
    "resource-usage.json",
)
DECISION_NOTE_FAILURE = (
    "Run did not produce stems (failed or refused). A person must choose one of: "
    "approve_gpu_phase_2, continue_local_investigation, blocked_environment, "
    "refute_bandit_for_now."
)
LISTENING_TEMPLATE = """\
audible_separation:

notes:

decision:

filled_by:
"""


def resolve_under_root(path: Path) -> Path:
    return path if path.is_absolute() else ROOT / path


def validate_manifest(manifest_path: Path, data: dict) -> None:
    try:
        import jsonschema
    except ImportError:
        return
    schema = json.loads(SCHEMA_PATH.read_text())
    try:
        jsonschema.validate(data, schema)
    except jsonschema.ValidationError as exc:
        raise SystemExit(f"run-manifest.json failed schema validation: {exc.message}") from exc


def run_is_failure(manifest: dict) -> bool:
    if manifest.get("refused") is True:
        return True
    status = manifest.get("status")
    if status in ("failed", "refused"):
        return True
    return False


def main() -> None:
    p = argparse.ArgumentParser(description="Assemble Phase 1 pack from a run directory.")
    p.add_argument("--run-dir", type=Path, required=True, help="e.g. runs/<id>")
    p.add_argument("--out", type=Path, required=True, help="e.g. phase-1")
    args = p.parse_args()

    run_dir = resolve_under_root(args.run_dir)
    out_dir = resolve_under_root(args.out)
    manifest_path = run_dir / "run-manifest.json"
    if not manifest_path.is_file():
        raise SystemExit(f"missing {manifest_path}")

    manifest = json.loads(manifest_path.read_text())
    validate_manifest(manifest_path, manifest)
    failed = run_is_failure(manifest)

    out_dir.mkdir(parents=True, exist_ok=True)
    for name in COPY_IF_PRESENT:
        src = run_dir / name
        if src.is_file():
            shutil.copy2(src, out_dir / name)

    if not failed:
        stem_out = out_dir / "stems"
        stem_out.mkdir(parents=True, exist_ok=True)
        run_stems = run_dir / "stems"
        for name in STEM_NAMES:
            src = run_stems / name
            if src.is_file():
                shutil.copy2(src, stem_out / name)

    decision: dict = {"decision": None}
    if failed:
        decision["note"] = DECISION_NOTE_FAILURE
    (out_dir / "decision.json").write_text(json.dumps(decision, indent=2) + "\n")
    (out_dir / "listening.md").write_text(LISTENING_TEMPLATE)
    print(f"wrote Phase 1 pack under {out_dir}")


if __name__ == "__main__":
    main()
