#!/usr/bin/env python3
"""Build synthetic diagnostic cassette + clean stems for the BandIt bracket.

Writes wavs under --out (gitignored). Commits hashes via manifest.sha256.json.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent
FIXTURE_MANIFEST = ROOT / "manifest.json"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _t(ms: float, sr: int) -> int:
    return int(round(ms * sr / 1000.0))


def speech_envelope(n: int, sr: int, syllable_hz: float = 2.5) -> np.ndarray:
    t = np.arange(n) / sr
    env = 0.5 * (1 + np.sin(2 * math.pi * syllable_hz * t))
    env *= np.exp(-((t - t[-1] / 2) ** 2) / (2 * (0.15**2)))
    return env.astype(np.float32)


def synth_speech(duration_s: float, sr: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(duration_s * sr)
    carrier = 180 + 40 * np.sin(2 * math.pi * 0.7 * np.arange(n) / sr)
    phase = np.cumsum(2 * math.pi * carrier / sr)
    tone = 0.25 * np.sin(phase).astype(np.float32)
    noise = 0.02 * rng.standard_normal(n).astype(np.float32)
    return (tone * speech_envelope(n, sr) + noise).astype(np.float32)


def synth_music(duration_s: float, sr: int, bpm: float, seed: int) -> tuple[np.ndarray, list[int]]:
    rng = np.random.default_rng(seed + 1)
    n = int(duration_s * sr)
    beat_period = 60.0 / bpm
    t = np.arange(n) / sr
    clicks = np.zeros(n, dtype=np.float32)
    beat_ms: list[int] = []
    k = 0
    while True:
        ti = k * beat_period
        if ti >= duration_s:
            break
        idx = _t(ti * 1000, sr)
        if idx < n:
            clicks[idx : min(idx + int(0.002 * sr), n)] += 0.9
            beat_ms.append(int(round(ti * 1000)))
        k += 1
    bass = 0.15 * np.sin(2 * math.pi * 55 * t).astype(np.float32)
    bed = 0.08 * rng.standard_normal(n).astype(np.float32)
    bed = np.convolve(bed, np.ones(int(0.05 * sr)) / int(0.05 * sr), mode="same")
    return (clicks + bass + bed).astype(np.float32), beat_ms


def synth_fx(duration_s: float, sr: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed + 2)
    n = int(duration_s * sr)
    out = np.zeros(n, dtype=np.float32)
    for _ in range(max(3, int(duration_s * 0.8))):
        idx = rng.integers(0, n - int(0.05 * sr))
        out[idx : idx + int(0.01 * sr)] += rng.uniform(0.3, 0.7)
    return out


def apply_reverb(x: np.ndarray, sr: int) -> np.ndarray:
    delay = int(0.03 * sr)
    wet = np.zeros_like(x)
    wet[delay:] = 0.35 * x[:-delay]
    return (x + wet).astype(np.float32)


def apply_duck(mix: np.ndarray, speech: np.ndarray, sr: int, threshold: float = 0.08) -> np.ndarray:
    frame = int(0.02 * sr)
    out = mix.copy()
    for i in range(0, len(mix), frame):
        sl = speech[i : i + frame]
        if sl.size and np.max(np.abs(sl)) > threshold:
            out[i : i + frame] *= 0.35
    return out


def apply_aac_sim(x: np.ndarray, sr: int) -> np.ndarray:
    """Band-limit + soft clip as a cheap social-codec stand-in (not a real AAC encoder)."""
    from scipy.signal import butter, sosfilt

    sos = butter(4, 12000, btype="low", fs=sr, output="sos")
    y = sosfilt(sos, x).astype(np.float32)
    return np.tanh(1.4 * y).astype(np.float32)


def build_stems(manifest: dict, out: Path) -> dict:
    sr = manifest["sample_rate"]
    dur_s = manifest["duration_ms"] / 1000.0
    seed = manifest["seed"]
    bpm = manifest["music_bpm"]
    stem_dir = out / manifest["outputs"]["stem_dir"]
    stem_dir.mkdir(parents=True, exist_ok=True)
    dx = synth_speech(dur_s, sr, seed)
    mx, beat_ms = synth_music(dur_s, sr, bpm, seed)
    fx = synth_fx(dur_s, sr, seed)
    sf.write(stem_dir / "clean_speech.wav", dx, sr)
    sf.write(stem_dir / "clean_music.wav", mx, sr)
    sf.write(stem_dir / "clean_fx.wav", fx, sr)
    nuclei_ms = []
    for seg in manifest["segments_ms"]:
        if not seg.get("dx"):
            continue
        t0, t1 = seg["t0"], seg["t1"]
        span = (t1 - t0) / 1000.0
        count = max(2, int(span * 2.5))
        for i in range(count):
            nuclei_ms.append(int(t0 + (i + 0.5) * (t1 - t0) / count))
    gold_dir = out / manifest["outputs"]["gold_dir"]
    gold_dir.mkdir(parents=True, exist_ok=True)
    (gold_dir / "beats.json").write_text(
        json.dumps({"bpm": bpm, "beats_ms": beat_ms, "downbeats_ms": [b for i, b in enumerate(beat_ms) if i % 4 == 0]}, indent=2)
    )
    (gold_dir / "nuclei.json").write_text(json.dumps({"speech_nuclei_ms": nuclei_ms}, indent=2))
    return {"dx": dx, "mx": mx, "fx": fx, "beat_ms": beat_ms, "nuclei_ms": nuclei_ms}


def compose_mix(stems: dict, manifest: dict, variant: dict, sr: int) -> np.ndarray:
    dx, mx, fx = stems["dx"], stems["mx"], stems["fx"]
    gain = 10 ** (variant.get("music_gain_db", 0) / 20.0)
    mx_scaled = mx * gain
    mix = np.zeros_like(dx)
    for seg in manifest["segments_ms"]:
        i0, i1 = _t(seg["t0"], sr), _t(seg["t1"], sr)
        mix[i0:i1] += seg.get("dx", 0) * dx[i0:i1]
        mix[i0:i1] += seg.get("mx", 0) * mx_scaled[i0:i1]
        mix[i0:i1] += seg.get("fx", 0) * fx[i0:i1]
    if variant.get("duck"):
        mix = apply_duck(mix, dx, sr)
    if variant.get("reverb"):
        mix = apply_reverb(mix, sr)
    if variant.get("aac_sim"):
        mix = apply_aac_sim(mix, sr)
    peak = np.max(np.abs(mix)) or 1.0
    if peak > 0.99:
        mix = (mix / peak * 0.99).astype(np.float32)
    return mix.astype(np.float32)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=ROOT / "generated")
    parser.add_argument("--manifest", type=Path, default=FIXTURE_MANIFEST)
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text())
    out = args.out
    stems = build_stems(manifest, out)
    sr = manifest["sample_rate"]
    mix_dir = out / manifest["outputs"]["mix_dir"]
    mix_dir.mkdir(parents=True, exist_ok=True)
    hashes: dict[str, str] = {}
    for variant in manifest["variants"]:
        mix = compose_mix(stems, manifest, variant, sr)
        path = mix_dir / f"{variant['id']}_mix.wav"
        sf.write(path, mix, sr)
        hashes[str(path.relative_to(out))] = sha256_file(path)
    for name in ("clean_speech.wav", "clean_music.wav", "clean_fx.wav"):
        p = out / manifest["outputs"]["stem_dir"] / name
        hashes[str(p.relative_to(out))] = sha256_file(p)
    (out / "manifest.sha256.json").write_text(json.dumps({"files": hashes, "seed": manifest["seed"]}, indent=2))
    print(f"wrote fixture under {out}")


if __name__ == "__main__":
    main()
