"""Fizz adapter over pinned bandit-infer (not upstream Hydra bandit-v2)."""

from __future__ import annotations

import hashlib
import time
from pathlib import Path

import numpy as np
import soundfile as sf

from bandit_infer import separate


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def _frames_and_channels(arr: np.ndarray) -> tuple[np.ndarray, int]:
    """Return soundfile layout: (frames,) or (frames, channels).

    bandit-infer returns (channels, samples). A (1, N) array written as-is
    is N channels of one frame, which libsndfile rejects.
    """
    arr = np.asarray(arr, dtype=np.float32)
    if arr.ndim == 1:
        return arr, 1
    if arr.ndim != 2:
        raise ValueError(f"unexpected stem shape {arr.shape}")
    if arr.shape[0] <= 8 and arr.shape[1] > arr.shape[0]:
        channels = int(arr.shape[0])
        if channels == 1:
            return arr.reshape(-1), 1
        return np.ascontiguousarray(arr.T), channels
    channels = int(arr.shape[1])
    if channels == 1:
        return arr.reshape(-1), 1
    return arr, channels


def separate_wav(
    input_path: Path,
    out_dir: Path,
    *,
    device: str,
    weights_dir: Path,
    profile: dict,
) -> dict:
    """Run v2-multi separation and write dx/mx/fx wav stems under out_dir."""
    impl = profile["implementation"]
    bandit = profile["bandit"]
    inference = profile["inference"]
    expected_channels = int(inference.get("channels", 1))
    target_sr = int(bandit["sample_rate"])

    audio, file_sr = sf.read(input_path, dtype="float32", always_2d=True)
    file_channels = int(audio.shape[1])
    if file_channels > 1 and expected_channels == 1:
        raise ValueError(
            f"input has {file_channels} channels; profile requires mono (channels: 1); "
            "refusing silent downmix"
        )
    if file_sr != target_sr:
        raise ValueError(f"expected sample rate {target_sr}, got {file_sr}")

    if file_channels == 1:
        mixture = audio[:, 0]
    else:
        mixture = audio.T

    ckpt_file = bandit["checkpoint_file"]
    checkpoint_path = weights_dir / ckpt_file
    t0 = time.perf_counter()
    estimates = separate(
        mixture,
        sample_rate=target_sr,
        model=impl["model"],
        device=device,
        weights_dir=weights_dir,
        checkpoint_path=checkpoint_path,
        checkpoint_sha256=impl["checkpoint_sha256"],
    )
    infer_wall = time.perf_counter() - t0

    mapping = (
        ("dx", "speech"),
        ("mx", "music"),
        ("fx", "effects"),
    )
    out_dir.mkdir(parents=True, exist_ok=True)
    stems: dict[str, dict] = {}
    for fizz_key, bandit_key in mapping:
        frames, stem_ch = _frames_and_channels(np.asarray(estimates[bandit_key], dtype=np.float32))
        if stem_ch != file_channels:
            raise ValueError(
                f"stem {fizz_key} has {stem_ch} channels; input had {file_channels}"
            )
        dest = out_dir / f"{fizz_key}.wav"
        sf.write(dest, frames, target_sr)
        samples = int(frames.shape[0])
        stems[fizz_key] = {
            "path": str(dest),
            "sha256": sha256_file(dest),
            "sample_rate": target_sr,
            "channels": stem_ch,
            "samples": samples,
        }

    return {
        "stems": stems,
        "inference_wall_seconds": infer_wall,
    }
