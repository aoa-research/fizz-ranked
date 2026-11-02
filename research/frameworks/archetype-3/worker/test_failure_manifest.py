#!/usr/bin/env python3
"""Assert failure runs emit schema-valid manifests without stems."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import jsonschema

ROOT = Path(__file__).resolve().parents[1]
PYTHON = ROOT / ".venv/bin/python"
RUNNER = ROOT / "worker/run_separation.py"
SCHEMA = json.loads((ROOT / "schemas/run-manifest.schema.json").read_text())
FIXTURE = ROOT / "fixture/generated/mixes/clean_mix.wav"


def _run(run_id: str, extra: list[str]) -> subprocess.CompletedProcess[str]:
    cmd = [
        str(PYTHON),
        str(RUNNER),
        "--profile",
        str(ROOT / "profiles/local-cpu-smoke.yaml"),
        "--input",
        str(FIXTURE),
        "--run-id",
        run_id,
        *extra,
    ]
    return subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)


def assert_failure_manifest(run_id: str) -> None:
    manifest_path = ROOT / "runs" / run_id / "run-manifest.json"
    assert manifest_path.is_file(), manifest_path
    manifest = json.loads(manifest_path.read_text())
    jsonschema.validate(manifest, SCHEMA)
    assert manifest["status"] in {"failed", "refused"}
    assert "stems" not in manifest
    assert manifest["measurements"]["wall_seconds"] >= 0


def main() -> None:
    if not FIXTURE.is_file():
        print(f"skip: missing fixture {FIXTURE}", file=sys.stderr)
        raise SystemExit(0)
    if not PYTHON.is_file():
        raise SystemExit(f"missing venv python at {PYTHON}")

    run_id = "test-failure-force"
    proc = _run(run_id, ["--force-fail"])
    assert proc.returncode != 0, proc.stdout + proc.stderr
    assert_failure_manifest(run_id)

    with tempfile.TemporaryDirectory() as tmp:
        run_id = "test-failure-missing-ckpt"
        proc = _run(run_id, ["--weights-dir", tmp])
        assert proc.returncode != 0, proc.stdout + proc.stderr
        assert_failure_manifest(run_id)

    print("ok failure manifests")


if __name__ == "__main__":
    main()
