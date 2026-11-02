#!/usr/bin/env python3
"""Run BandIt separation into dx/mx/fx stems and write run-manifest.json.

Phase 1 runtime is pinned bandit-infer (v2-multi), not upstream Hydra bandit-v2.
Use --stub for deterministic pipeline testing without torch inference.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import resource
import sys
import time
import traceback
from datetime import datetime, timezone
from pathlib import Path

import jsonschema
import numpy as np
import soundfile as sf
import yaml

ROOT = Path(__file__).resolve().parents[1]
WORKER = Path(__file__).resolve().parent
if str(WORKER) not in sys.path:
    sys.path.insert(0, str(WORKER))
SCHEMA = json.loads((ROOT / "schemas/run-manifest.schema.json").read_text())
VENDOR_LOCK = ROOT / "worker/VENDOR.lock"


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def env_lock_hash() -> str:
    parts = [
        VENDOR_LOCK.read_text(encoding="utf-8"),
        (ROOT / "requirements.txt").read_text(encoding="utf-8"),
    ]
    return f"sha256:{sha256_text(''.join(parts))}"


def parse_vendor_lock() -> dict[str, str]:
    out: dict[str, str] = {}
    for line in VENDOR_LOCK.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if "=" in line:
            key, value = line.split("=", 1)
            out[key.strip()] = value.strip()
    return out


def peak_rss_mb() -> float:
    usage = resource.getrusage(resource.RUSAGE_SELF)
    rss = usage.ru_maxrss
    if sys.platform == "darwin":
        return rss / (1024 * 1024)
    return rss / 1024


def load_profile(path: Path) -> dict:
    data = yaml.safe_load(path.read_text())
    if "extends" in data:
        base = ROOT / "profiles" / data["extends"]
        merged = load_profile(base)
        merged.update({k: v for k, v in data.items() if k != "extends"})
        for key in ("inference", "bandit", "downstream", "implementation", "inputs"):
            if key in data and isinstance(data[key], dict):
                merged[key] = {**merged.get(key, {}), **data[key]}
        return merged
    return data


def probe_input(path: Path) -> tuple[int, int, int, int]:
    info = sf.info(path)
    duration_ms = int(round(info.duration * 1000))
    return duration_ms, info.samplerate, info.channels, info.frames


def resolve_weights_dir(profile: dict, override: str | None) -> Path:
    if override:
        return Path(override)
    env_key = profile.get("implementation", {}).get("weights_env", "BANDIT_INFER_WEIGHTS")
    if os.environ.get(env_key):
        return Path(os.environ[env_key])
    return Path.home() / ".cache/bandit-infer"


def checkpoint_manifest(profile: dict, *, include_sha256: bool) -> dict:
    ckpt = {
        "family": profile["bandit"]["family"],
        "file": profile["bandit"]["checkpoint_file"],
        "md5": profile["bandit"]["checkpoint_md5"],
    }
    if include_sha256:
        ckpt["sha256"] = profile["implementation"]["checkpoint_sha256"]
    return ckpt


def input_block(
    path: Path,
    *,
    duration_ms: int,
    sample_rate: int,
    channels: int,
    variant: str,
    source: str,
) -> dict:
    block = {
        "path": str(path),
        "media_hash": f"sha256:{sha256_file(path)}",
        "duration_ms": duration_ms,
        "sample_rate": sample_rate,
        "channels": channels,
    }
    if variant:
        block["variant"] = variant
    if source:
        block["source"] = source
    return block


def backend_block(profile: dict, *, peak_mb: float, wall: float, duration_ms: int) -> dict:
    audio_seconds = max(duration_ms / 1000.0, 1e-9)
    return {
        "device": profile["inference"]["device"],
        "precision": profile["inference"]["precision"],
        "chunk_seconds": profile["inference"]["chunk_seconds"],
        "peak_rss_mb": round(peak_mb, 3),
        "wall_seconds": round(wall, 6),
        "seconds_per_audio_second": round(wall / audio_seconds, 6),
        "cost_usd_estimate": 0.0,
    }


def implementation_block(profile: dict, *, stub: bool) -> dict:
    if stub:
        return {
            "id": "stub",
            "commit": "",
            "env_lock_hash": env_lock_hash(),
        }
    impl = profile["implementation"]
    vendor = parse_vendor_lock()
    return {
        "id": impl["id"],
        "commit": vendor.get("bandit_infer_commit", impl.get("vendor_commit", "")),
        "env_lock_hash": env_lock_hash(),
    }


def stub_separate(input_wav: Path, out_dir: Path, sr: int) -> dict[str, dict]:
    audio, file_sr = sf.read(input_wav, dtype="float32", always_2d=True)
    if file_sr != sr:
        raise ValueError(f"expected sr {sr}, got {file_sr}")
    channels = int(audio.shape[1])
    n = int(audio.shape[0])
    if channels == 1:
        x = audio[:, 0]
    else:
        x = audio.T
    rng = np.random.default_rng(0)

    def _noise(scale: float) -> np.ndarray:
        shape = n if channels == 1 else (channels, n)
        return (scale * rng.standard_normal(shape)).astype(np.float32)

    outputs = {
        "dx": 0.6 * x + _noise(0.05),
        "mx": 0.25 * x + _noise(0.1),
        "fx": 0.15 * x + _noise(0.08),
    }
    out_dir.mkdir(parents=True, exist_ok=True)
    stems: dict[str, dict] = {}
    for key, arr in outputs.items():
        dest = out_dir / f"{key}.wav"
        if channels == 1:
            sf.write(dest, arr, sr)
            samples = n
        else:
            sf.write(dest, arr.T, sr)
            samples = n
        rel = dest.relative_to(ROOT)
        stems[key] = {
            "path": str(rel),
            "sha256": sha256_file(dest),
            "sample_rate": sr,
            "channels": channels,
            "samples": samples,
        }
    return stems


def write_profile_lock(run_dir: Path, profile: dict) -> None:
    path = run_dir / "profile.lock.yaml"
    path.write_text(yaml.safe_dump(profile, sort_keys=False))


def write_resource_usage(run_dir: Path, payload: dict) -> None:
    path = run_dir / "resource-usage.json"
    path.write_text(json.dumps(payload, indent=2))


def validate_and_write_manifest(run_dir: Path, manifest: dict) -> None:
    jsonschema.validate(manifest, SCHEMA)
    path = run_dir / "run-manifest.json"
    path.write_text(json.dumps(manifest, indent=2))
    print(f"wrote {path}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--profile", type=Path, required=True)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--run-id", type=str, required=True)
    parser.add_argument("--stub", action="store_true", help="pipeline test without bandit-infer")
    parser.add_argument("--force-fail", action="store_true", help="test failure manifest path")
    parser.add_argument("--weights-dir", type=str, default="")
    parser.add_argument("--variant", type=str, default="")
    parser.add_argument("--source", type=str, default="synthetic")
    args = parser.parse_args()

    profile_path = args.profile if args.profile.is_absolute() else ROOT / args.profile
    profile = load_profile(profile_path)
    input_path = args.input if args.input.is_absolute() else ROOT / args.input
    if not input_path.is_file():
        print(f"missing input {input_path}", file=sys.stderr)
        return 2

    run_dir = ROOT / "runs" / args.run_id
    stem_dir = run_dir / "stems"
    run_dir.mkdir(parents=True, exist_ok=True)
    write_profile_lock(run_dir, profile)

    started = datetime.now(timezone.utc).isoformat()
    t0 = time.perf_counter()
    duration_ms, file_sr, file_channels, _frames = probe_input(input_path)
    target_sr = int(profile["bandit"]["sample_rate"])

    base_input = {
        "duration_ms": duration_ms,
        "sample_rate": file_sr,
        "channels": file_channels,
    }

    def finish(
        *,
        status: str,
        refused: bool,
        stems: dict | None = None,
        failure_stage: str = "",
        reason: str = "",
        exception: str = "",
        exit_code: int | None = None,
    ) -> int:
        wall = time.perf_counter() - t0
        peak_mb = peak_rss_mb()
        finished = datetime.now(timezone.utc).isoformat()
        include_ckpt_sha = status == "success"
        manifest: dict = {
            "run_id": args.run_id,
            "profile_id": profile["profile_id"],
            "status": status,
            "checkpoint": checkpoint_manifest(profile, include_sha256=include_ckpt_sha),
            "input": input_block(
                input_path,
                duration_ms=base_input["duration_ms"],
                sample_rate=base_input["sample_rate"],
                channels=base_input["channels"],
                variant=args.variant,
                source=args.source,
            ),
            "backend": backend_block(
                profile,
                peak_mb=peak_mb,
                wall=wall,
                duration_ms=duration_ms,
            ),
            "implementation": implementation_block(profile, stub=args.stub),
            "started_at": started,
            "finished_at": finished,
            "refused": refused,
        }
        if status == "success" and stems is not None:
            manifest["stems"] = stems
        if status in {"failed", "refused"}:
            manifest["failure_stage"] = failure_stage
            manifest["reason"] = reason
            manifest["measurements"] = {
                "peak_rss_mb": round(peak_mb, 3),
                "wall_seconds": round(wall, 6),
            }
            if exception:
                manifest["exception"] = exception
            if exit_code is not None:
                manifest["exit_code"] = exit_code
            for key in ("peak_rss_mb", "wall_seconds", "seconds_per_audio_second", "cost_usd_estimate"):
                manifest["backend"].pop(key, None)

        write_resource_usage(
            run_dir,
            {
                "run_id": args.run_id,
                "status": status,
                "peak_rss_mb": round(peak_mb, 3),
                "wall_seconds": round(wall, 6),
            },
        )
        validate_and_write_manifest(run_dir, manifest)
        return 0 if status == "success" else 1

    max_ms = profile.get("inference", {}).get("max_duration_ms")
    if not args.stub and max_ms is not None and duration_ms > int(max_ms):
        return finish(
            status="refused",
            refused=True,
            failure_stage="preflight",
            reason=f"duration_ms {duration_ms} exceeds profile max_duration_ms {max_ms}",
            exception="DurationLimitExceeded",
        )

    expected_channels = int(profile.get("inference", {}).get("channels", 1))
    if file_channels > 1 and expected_channels == 1:
        return finish(
            status="refused",
            refused=True,
            failure_stage="preflight",
            reason=(
                f"input has {file_channels} channels; profile requires mono; "
                "refusing silent downmix"
            ),
            exception="ChannelPolicyRefused",
        )

    if file_sr != target_sr and not args.stub:
        return finish(
            status="refused",
            refused=True,
            failure_stage="preflight",
            reason=f"input sample_rate {file_sr} != profile bandit sample_rate {target_sr}",
            exception="SampleRateMismatch",
        )

    if args.force_fail:
        return finish(
            status="failed",
            refused=False,
            failure_stage="test",
            reason="--force-fail requested",
            exception="ForcedFailure",
        )

    try:
        if args.stub:
            stems = stub_separate(input_path, stem_dir, target_sr)
            return finish(status="success", refused=False, stems=stems)

        weights_dir = resolve_weights_dir(profile, args.weights_dir or None)
        ckpt_path = weights_dir / profile["bandit"]["checkpoint_file"]
        if not ckpt_path.is_file():
            return finish(
                status="failed",
                refused=False,
                failure_stage="checkpoint",
                reason=f"missing checkpoint file {ckpt_path}",
                exception="FileNotFoundError",
            )

        from adapter import separate_wav

        result = separate_wav(
            input_path,
            stem_dir,
            device=profile["inference"]["device"],
            weights_dir=weights_dir,
            profile=profile,
        )
        rel_stems = {}
        for key, meta in result["stems"].items():
            rel_stems[key] = {
                **meta,
                "path": str((stem_dir / f"{key}.wav").relative_to(ROOT)),
            }
        return finish(status="success", refused=False, stems=rel_stems)
    except Exception as exc:
        return finish(
            status="failed",
            refused=False,
            failure_stage="inference",
            reason=str(exc),
            exception=f"{type(exc).__name__}: {exc}\n{traceback.format_exc()}",
        )


if __name__ == "__main__":
    raise SystemExit(main())
